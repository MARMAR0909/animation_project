// ENGINE render/cinematic/assets: the ONLY way files get into the cinematic scene (glTF models, textures, HDRIs). Every load blocks the
// render by name until the file is usable AND a frame that can use it has been drawn (DrawGate in CineVideo.tsx).
//   - request() takes one delayRender() hold per file ("cinematic model: assets/models/..."), so a stuck render names the file;
//   - a load is retried twice (a busy static server sometimes drops one), a glTF whose own texture / buffer failed counts as failed
//     (GLTFLoader alone only logs that and returns a grey model);
//   - a file that still fails, or is not there after ASSET_TIMEOUT, stops the render with its name (cancelRender): never a black frame;
//   - holds are released by releaseLoaded(), which only DrawGate calls, after the draw.
// Why not drei's useGLTF / useTexture / <Environment files>: their cache cannot retry or time out, and nothing tells Remotion that the
// scene was drawn AFTER the last one arrived. Same loaders (three-stdlib / three), so the picture is the same.
// No React state here: useAsset() suspends (throws the load's promise) and the <Suspense> in render/Video.tsx waits.
import {useMemo} from 'react';
import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader, MeshoptDecoder, RGBELoader} from 'three-stdlib';

export type AssetKind = 'model' | 'texture' | 'hdri';
type Entry = {kind: AssetKind; path: string; state: 'loading' | 'ready' | 'failed'; promise: Promise<void>; value?: any; error?: Error; hold: number | null; tries: number};

/** a file must be usable this many ms after it was asked for (capped a little under Remotion's own --timeout, whose message is less clear) */
const ASSET_TIMEOUT = 90000, TRIES = 3;
/** files loaded at the same time per render tab: low on purpose (many parallel loads x many tabs made the static server drop buffers) */
const PARALLEL = 6;
const cache = new Map<string, Entry>();
let active = 0; const queue: (() => void)[] = [];
const slot = () => new Promise<void>((ok) => { const go = () => { active++; ok(); }; if (active < PARALLEL) go(); else queue.push(go); });
const free = () => { active--; queue.shift()?.(); };
const budget = () => Math.min(ASSET_TIMEOUT, Math.max(5000, ((typeof window !== 'undefined' && (window as any).remotion_puppeteerTimeout) || 120000) - 8000));
const wait = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

export const kindOf = (path: string): AssetKind => (/\.(gltf|glb)$/i.test(path) ? 'model' : /\.hdr$/i.test(path) ? 'hdri' : 'texture');

/** one attempt; rejects if the file, or anything the file pulls in, did not load */
function loadOnce(kind: AssetKind, path: string): Promise<any> {
  const failed: string[] = [], manager = new THREE.LoadingManager(undefined, undefined, (u) => { failed.push(u.startsWith('blob:') ? 'an embedded texture' : u.replace(/^.*\/public\//, '')); });
  return new Promise<any>((ok, no) => {
    const bad = (e: unknown) => no(new Error(failed.length ? `could not load ${failed.join(', ')}` : String((e as Error)?.message ?? e ?? 'unknown error').slice(0, 200)));
    const done = (v: any) => (failed.length ? bad(null) : ok(v));
    const url = staticFile(path);
    if (kind === 'model') {
      const l = new GLTFLoader(manager); l.setMeshoptDecoder(typeof MeshoptDecoder === 'function' ? (MeshoptDecoder as any)() : MeshoptDecoder);
      l.load(url, done, undefined, bad);
    } else if (kind === 'hdri') {
      new RGBELoader(manager).load(url, (t) => { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; done(t); }, undefined, bad);
    } else new THREE.TextureLoader(manager).load(url, done, undefined, bad);
  });
}

/** starts (or finds) a load. Safe to call in render: one load and one hold per file, whatever React does with the render. */
function request(path: string, why: 'preload' | 'use'): Entry {
  const known = cache.get(path); if (known) return known;
  const kind = kindOf(path), e: Entry = {kind, path, state: 'loading', promise: Promise.resolve(), hold: delayRender(`cinematic ${kind}: ${path}`), tries: 0};
  cache.set(path, e);
  if (why === 'use') console.warn(`cinematic ${kind} not preloaded: ${path} (kit file: add it to kits/cine/assets.ts; story file: set.tsx export const ASSETS)`);
  const ms = budget();
  let late: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, no) => { late = setTimeout(() => no(new Error(`not loaded after ${Math.round(ms / 1000)} s (try ${e.tries || 'not started'})`)), ms); });
  const tries = (async () => {
    await slot();
    try {
      for (;;) {
        e.tries++;
        try { return await loadOnce(kind, path); }
        catch (err) { if (e.tries >= TRIES) throw new Error(`${(err as Error).message} (${e.tries} tries)`); console.warn(`cinematic ${kind} retry ${e.tries}: ${path}: ${(err as Error).message}`); await wait(300 * e.tries); }
      }
    } finally { free(); }
  })();
  tries.catch(() => undefined);   // after a timeout the late failure is no longer interesting
  e.promise = Promise.race([tries, timeout]).then((v) => { e.value = v; e.state = 'ready'; }, (err: Error) => {
    e.state = 'failed';
    const others = [...cache.values()].filter((o) => o !== e && o.state === 'loading').length;
    e.error = new Error(`CINEMATIC ASSET FAILED: ${kind} "${path}" ${err.message}${others ? ` (${others} other file(s) still loading)` : ''}`);
    try { cancelRender(e.error); } catch { /* cancelRender throws by design: the render is already stopped with this message */ }
  }).finally(() => clearTimeout(late));
  return e;
}

/** the loaded file (glTF object / THREE.Texture); suspends until it is there */
export function useAsset<T = any>(path: string): T {
  const e = request(path, 'use');
  if (e.state === 'failed') throw e.error;
  if (e.state === 'loading') throw e.promise;
  return e.value as T;
}
/** several files, loaded together (one stable array per path list) */
export function useAssets<T = any>(paths: string[]): T[] {
  const es = paths.map((p) => request(p, 'use')), bad = es.find((e) => e.state === 'failed'), wait = es.filter((e) => e.state === 'loading');
  if (bad) throw bad.error;
  if (wait.length) throw Promise.all(wait.map((e) => e.promise));
  return useMemo(() => es.map((e) => e.value as T), [paths.join('|')]);   // eslint-disable-line react-hooks/exhaustive-deps
}
/** ask for everything at once, then suspend until all of it is there: the scene below mounts complete, in one commit */
export function usePreload(paths: string[]) {
  const es = paths.map((p) => request(p, 'preload')), bad = es.find((e) => e.state === 'failed'), wait = es.filter((e) => e.state === 'loading');
  if (bad) throw bad.error;
  if (wait.length) throw Promise.all(wait.map((e) => e.promise));
}
/** DrawGate only: the scene has been drawn with every loaded file, let go of their holds */
export function releaseLoaded() {
  for (const e of cache.values()) if (e.state === 'ready' && e.hold !== null) { continueRender(e.hold); e.hold = null; }
}
