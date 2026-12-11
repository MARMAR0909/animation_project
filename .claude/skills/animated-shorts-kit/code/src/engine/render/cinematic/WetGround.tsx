// ENGINE render/cinematic: wet PBR ground with a real planar reflection (characters on the NOINK layer included), puddles, and rain
// ripple rings driven by the frame. The mirror is rendered in the mesh's onBeforeRender (three.js Reflector technique), so it needs
// no useFrame and no clock; ripples read `frame` (pass the story frame). Puddle mask = world-space value noise (seeded) and, when the
// texture set has an AO map, the low gaps between cobbles / paving stones.
import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useAssets} from './assets';
import {CARD_U} from './cine';   // round 5: the characters' ground points (cinePeople) for the soft reflection + contact pool under them

export type PBRSet = {color: string; normal?: string; rough?: string; ao?: string};
/** loads a PBR texture set from public/ (paths relative to public), tiled `repeat` times; albedo in sRGB, data maps linear */
export function usePBR(set: PBRSet, repeat: [number, number], anisotropy = 8): {map: THREE.Texture; normalMap?: THREE.Texture; roughnessMap?: THREE.Texture; aoMap?: THREE.Texture} {
  const keys = (['color', 'normal', 'rough', 'ao'] as const).filter((k) => set[k]);
  const tex = useAssets<THREE.Texture>(keys.map((k) => set[k]!));
  return useMemo(() => {
    const out: any = {};
    keys.forEach((k, i) => {
      const t = tex[i].clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); t.anisotropy = anisotropy;
      t.colorSpace = k === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      out[k === 'color' ? 'map' : k === 'normal' ? 'normalMap' : k === 'rough' ? 'roughnessMap' : 'aoMap'] = t;
    });
    return out;
  }, [tex, repeat[0], repeat[1]]);   // eslint-disable-line react-hooks/exhaustive-deps
}

export type WetOpts = {
  /** overall wetness 0..1 (darkens + glosses everything a little), puddle coverage 0..1, puddle noise scale (m) */
  wet?: number; puddles?: number; puddleScale?: number; seed?: number;
  /** reflection strength off dry-ish ground / in puddles (before Fresnel), mip blur on dry ground / in puddles */
  reflDry?: number; reflWet?: number; blurDry?: number; blurWet?: number;
  /** rain ripple rings in puddles: rings per m^2 per second (0 = off) */
  rain?: number;
  /** puddles prefer the dark AO gaps (cobbles): 0..1 */
  gapBias?: number;
  /** reflection render target resolution (long side, px) */
  res?: number; normalScale?: number; envIntensity?: number; tint?: string; roughness?: number;
  /** round 5, UNDER CHARACTERS (default on): within ~0.3 x the character height of each person's ground point the mirror is kept at
   *  keep (0.4 = 40 % opacity), blurred by lur more mip levels and roughened to at least ough, and a soft contact pool darkens
   *  the ground by contact under them, so the shoes do not read doubled on a wet street. false = the old full mirror */
  under?: {keep?: number; blur?: number; rough?: number; contact?: number} | false;
};

const VERT_PARS = 'uniform mat4 uReflTM; varying vec4 vRefl; varying vec3 vWPos;';
const VERT_MAIN = 'vRefl = uReflTM * vec4(transformed, 1.0); vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;';
const FRAG_PARS = `
uniform sampler2D tRefl; uniform vec4 uWet; uniform vec4 uRefl; uniform vec4 uRain; uniform float uGapBias; uniform float uHasAO;
uniform vec4 cinePeople[4]; uniform vec4 uUnder;
varying vec4 vRefl; varying vec3 vWPos;
// round 5: 1 near a character's ground point (fades out at 0.3 x its height), and a tighter core for the contact pool
float uNear = 0.0, uCore = 0.0;
// the zone reaches 4x further toward the camera: that is where the mirror shows the feet / legs (a reflection lands between the
// camera and the thing reflected)
void wUnder() { for (int i = 0; i < 4; i++) { vec4 P = cinePeople[i]; vec2 v = vWPos.xz - P.xz, cd = normalize(cameraPosition.xz - P.xz + 1e-4);
  float al = dot(v, cd), lt = v.x * cd.y - v.y * cd.x, d = distance(vWPos.xz, P.xz), dz = length(vec2(lt, al > 0.0 ? al * 0.25 : al));
  uNear = max(uNear, 1.0 - smoothstep(0.05 * P.w, 0.3 * P.w, dz)); uCore = max(uCore, 1.0 - smoothstep(0.0, 0.2 * P.w, d)); } }
float wHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float wNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wHash(i), wHash(i + vec2(1, 0)), f.x), mix(wHash(i + vec2(0, 1)), wHash(i + vec2(1, 1)), f.x), f.y); }
float wFbm(vec2 p) { return 0.55 * wNoise(p) + 0.3 * wNoise(p * 2.13 + 7.1) + 0.15 * wNoise(p * 4.7 + 3.3); }
// rain rings: one drop per grid cell per cycle, random phase / centre; returns (ring height, gradient xy)
vec3 wRipples(vec2 p, float t) {
  vec3 acc = vec3(0.0); vec2 c0 = floor(p);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = c0 + vec2(float(i), float(j)), ctr = c + 0.15 + 0.7 * vec2(wHash(c + 3.1), wHash(c + 9.7));
    float ph = fract(t * (0.55 + 0.5 * wHash(c + 1.3)) + wHash(c + 5.5)), r = ph * 0.55;
    vec2 d = p - ctr; float L = length(d) + 1e-4, q = (L - r) / 0.045, w = exp(-q * q) * (1.0 - ph) * (1.0 - ph);
    acc += vec3(w, (d / L) * w);
  }
  return acc;
}
float wetM = 0.0; vec2 wRip = vec2(0.0); float wRing = 0.0;`;

/** a horizontal wet ground plane (centre `position`, `size` [x, z] m) with the PBR `set` tiled every `tile` metres */
export const WetGround: React.FC<{set: PBRSet; size: [number, number]; tile: number; position?: [number, number, number]; frame: number; opts?: WetOpts; receiveShadow?: boolean}> = ({set, size, tile, position = [0, 0, 0], frame, opts = {}, receiveShadow = true}) => {
  const O = {wet: 0.55, puddles: 0.45, puddleScale: 2.2, seed: 1, reflDry: 0.35, reflWet: 1.0, blurDry: 4.5, blurWet: 0.8, rain: 0.9, gapBias: 0, res: 1024, normalScale: 1, envIntensity: 0.35, tint: '#ffffff', roughness: 1, under: {} as WetOpts['under'], ...opts};
  const T = usePBR(set, [size[0] / tile, size[1] / tile]);
  const UN = O.under || {};
  const {mesh, rt, mat} = useMemo(() => {
    const geo = new THREE.PlaneGeometry(size[0], size[1]);
    geo.setAttribute('uv1', geo.attributes.uv.clone());   // aoMap channel
    const rt = new THREE.WebGLRenderTarget(O.res, O.res, {type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, samples: 0});
    const mat = new THREE.MeshStandardMaterial({map: T.map, normalMap: T.normalMap ?? null, roughnessMap: T.roughnessMap ?? null, aoMap: T.aoMap ?? null, aoMapIntensity: 1, roughness: O.roughness, metalness: 0, color: new THREE.Color(O.tint), envMapIntensity: O.envIntensity});
    if (T.normalMap) mat.normalScale.set(O.normalScale, O.normalScale);
    const U = {tRefl: {value: rt.texture}, uReflTM: {value: new THREE.Matrix4()}, uWet: {value: new THREE.Vector4(O.wet, O.puddles, 1 / O.puddleScale, O.seed * 17.3)},
      uRefl: {value: new THREE.Vector4(O.reflDry, O.reflWet, O.blurDry, O.blurWet)}, uRain: {value: new THREE.Vector4(O.rain, 0, 0, 0)}, uGapBias: {value: O.gapBias}, uHasAO: {value: T.aoMap ? 1 : 0},
      cinePeople: CARD_U.cinePeople, uUnder: {value: O.under === false ? new THREE.Vector4(1, 0, 0, 0) : new THREE.Vector4(UN.keep ?? 0.4, UN.blur ?? 3.5, UN.rough ?? 0.14, UN.contact ?? 0.45)}};
    mat.userData.U = U;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS).replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT_MAIN);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_PARS)
        // puddle mask after the albedo is known; wet = darker albedo
        .replace('#include <map_fragment>', `#include <map_fragment>
          if (uUnder.x < 1.0) wUnder();
          { vec2 q = vWPos.xz * uWet.z + uWet.w; float n = wFbm(q);
            float gap = 0.0;
            #ifdef USE_AOMAP
              gap = 1.0 - texture2D(aoMap, vAoMapUv).r;
            #endif
            float thr = 1.0 - uWet.y; wetM = smoothstep(thr - 0.06, thr + 0.06, n + uGapBias * gap * 0.6);
            if (uRain.x > 0.0) { vec3 r = wRipples(vWPos.xz * 2.4, uRain.y); wRing = r.x * wetM; wRip = r.yz * wetM; }
            diffuseColor.rgb *= mix(1.0 - 0.35 * uWet.x, 0.22, wetM); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor * mix(1.0, 0.55, uWet.x), 0.04, wetM); roughnessFactor = mix(roughnessFactor, max(roughnessFactor, uUnder.z), uNear);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, wetM * 0.92));')
        .replace('#include <opaque_fragment>', `{ vec2 ruv = vRefl.xy / vRefl.w;
            vec2 dist = (normal - nonPerturbedNormal).xy * mix(0.05, 0.012, wetM) + wRip * 0.012;
            float lod = mix(uRefl.z, uRefl.w, wetM) + uUnder.y * uNear;
            vec3 refl = textureLod(tRefl, ruv + dist, lod).rgb;
            vec3 V = normalize(cameraPosition - vWPos); float ct = clamp(V.y, 0.0, 1.0);
            float fr = 0.04 + 0.96 * pow(clamp(1.0 - ct, 1e-4, 1.0), 5.0);
            float k = clamp(fr * mix(uRefl.x * uWet.x, uRefl.y, wetM), 0.0, 0.97) * mix(1.0, uUnder.x, uNear);
            refl = min(refl, mix(refl, vec3(1.2), uNear));   // no blown-out lamp smear inside the softened patch
            outgoingLight = mix(outgoingLight, refl, k) + refl * wRing * 0.35 * mix(1.0, uUnder.x, uNear);
            outgoingLight *= 1.0 - uUnder.w * uCore; }
          #include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => 'cineWet2' + (T.aoMap ? 'ao' : '');
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2; mesh.receiveShadow = receiveShadow;
    // ---- planar mirror (three.js Reflector math), rendered right before the ground itself is drawn
    const plane = new THREE.Plane(), nrm = new THREE.Vector3(), rwp = new THREE.Vector3(), cwp = new THREE.Vector3(), rot = new THREE.Matrix4(), look = new THREE.Vector3(),
      clip = new THREE.Vector4(), view = new THREE.Vector3(), tgt = new THREE.Vector3(), q = new THREE.Vector4(), vcam = new THREE.PerspectiveCamera();
    mesh.onBeforeRender = (renderer, scene, camera: any) => {
      if (!camera.isPerspectiveCamera || mesh.userData.mirroring) return;
      rwp.setFromMatrixPosition(mesh.matrixWorld); cwp.setFromMatrixPosition(camera.matrixWorld);
      rot.extractRotation(mesh.matrixWorld); nrm.set(0, 0, 1).applyMatrix4(rot);
      view.subVectors(rwp, cwp); if (view.dot(nrm) > 0) return;
      view.reflect(nrm).negate().add(rwp);
      rot.extractRotation(camera.matrixWorld); look.set(0, 0, -1).applyMatrix4(rot).add(cwp);
      tgt.subVectors(rwp, look).reflect(nrm).negate().add(rwp);
      vcam.position.copy(view); vcam.up.set(0, 1, 0).applyMatrix4(rot).reflect(nrm); vcam.lookAt(tgt);
      vcam.near = camera.near; vcam.far = camera.far; vcam.layers.mask = camera.layers.mask;
      vcam.updateMatrixWorld(); vcam.projectionMatrix.copy(camera.projectionMatrix);
      const TM = U.uReflTM.value; TM.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
      TM.multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse).multiply(mesh.matrixWorld);
      plane.setFromNormalAndCoplanarPoint(nrm, rwp).applyMatrix4(vcam.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const P = vcam.projectionMatrix.elements;
      q.set((Math.sign(clip.x) + P[8]) / P[0], (Math.sign(clip.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
      clip.multiplyScalar(2 / clip.dot(q));
      P[2] = clip.x; P[6] = clip.y; P[10] = clip.z + 1 - 0.003; P[14] = clip.w;
      const aspect = (camera.aspect ?? 1), W = aspect >= 1 ? O.res : Math.round(O.res * aspect), H = aspect >= 1 ? Math.round(O.res / aspect) : O.res;
      if (rt.width !== W || rt.height !== H) rt.setSize(W, H);
      mesh.visible = false; mesh.userData.mirroring = true;
      const cur = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate, xr = renderer.xr.enabled;
      renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(rt); renderer.state.buffers.depth.setMask(true); renderer.clear();
      renderer.render(scene, vcam);
      renderer.xr.enabled = xr; renderer.shadowMap.autoUpdate = sh; renderer.setRenderTarget(cur);
      mesh.visible = true; mesh.userData.mirroring = false;
    };
    return {mesh, rt, mat};
  }, [T]);   // eslint-disable-line react-hooks/exhaustive-deps
  (mat.userData.U as any).uRain.value.y = frame / 30;   // ripples are a pure function of the story frame
  useEffect(() => () => { rt.dispose(); mat.dispose(); mesh.geometry.dispose(); }, [rt, mat, mesh]);
  return <primitive object={mesh} position={position} />;
};

/** dry PBR ground / wall material (no mirror): useful for floors, sidewalks, walls */
export function usePBRMaterial(set: PBRSet, repeat: [number, number], o: {roughness?: number; tint?: string; envIntensity?: number; normalScale?: number} = {}) {
  const T = usePBR(set, repeat);
  return useMemo(() => {
    const m = new THREE.MeshStandardMaterial({map: T.map, normalMap: T.normalMap ?? null, roughnessMap: T.roughnessMap ?? null, aoMap: T.aoMap ?? null, roughness: o.roughness ?? 1, metalness: 0, color: new THREE.Color(o.tint ?? '#ffffff'), envMapIntensity: o.envIntensity ?? 0.6});
    if (T.normalMap) m.normalScale.set(o.normalScale ?? 1, o.normalScale ?? 1);
    return m;
  }, [T, o.roughness, o.tint, o.envIntensity, o.normalScale]);
}
