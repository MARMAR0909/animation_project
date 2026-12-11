// ENGINE render/cinematic post effects (postprocessing Effects). Deterministic: grain is seeded from the frame the caller passes in
// (never the EffectPass `time`, which accumulates real deltas).
import * as THREE from 'three';
import {BlendFunction, Effect} from 'postprocessing';

/** pre-tone-map exposure (linear multiply) */
export class ExposureEffect extends Effect {
  constructor(exposure = 1) {
    super('CineExposure', `uniform float uExp; void mainImage(const in vec4 c, const in vec2 uv, out vec4 o) { o = vec4(c.rgb * uExp, c.a); }`,
      {blendFunction: BlendFunction.SRC, uniforms: new Map([['uExp', new THREE.Uniform(exposure)]])});
  }
  set exposure(v: number) { this.uniforms.get('uExp')!.value = v; }
}

/** a grade tint: linear RGB multipliers (may exceed 1) or a hex colour (read as linear after sRGB decode) */
export type Tint = string | [number, number, number];
/** default split-tone colours (= the round-1 look): warm highlight and barely cool shadow multipliers */
const HI0: [number, number, number] = [1.10, 1.02, 0.88];
const LO0: [number, number, number] = [0.95, 1.0, 1.06];
/** after tone mapping: split tone (warm highlights, neutral-to-slightly-cool shadows), saturation, a light vignette (corners = 1 - vig of
 *  the centre), and film grain from a per-frame seed (pure function of the frame). */
export class FinishEffect extends Effect {
  constructor() {
    super('CineFinish', `
      uniform float uSeed; uniform float uGrain; uniform float uVig; uniform float uWarm; uniform float uCool; uniform float uSat;
      uniform vec3 uHi; uniform vec3 uLo; uniform float uLift; uniform float uLoSat; uniform float uVib;
      uniform sampler2D uMask; uniform vec3 uOut; uniform float uOutOn;
      vec3 fHsv(vec3 c) { float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), d = mx - mn, h = 0.0;
        if (d > 1e-5) { if (mx == c.r) h = mod((c.g - c.b) / d, 6.0); else if (mx == c.g) h = (c.b - c.r) / d + 2.0; else h = (c.r - c.g) / d + 4.0; }
        return vec3(h / 6.0, mx > 1e-5 ? d / mx : 0.0, mx); }
      vec3 fRgb(vec3 c) { vec3 k = clamp(abs(mod(c.x * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); return c.z * mix(vec3(1.0), k, c.y); }
      float gHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = max(inputColor.rgb, 0.0);
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float hi = smoothstep(0.18, 0.85, l), lo = 1.0 - smoothstep(0.0, 0.22, l);
        c *= mix(vec3(1.0), mix(vec3(1.0), uHi, uWarm), hi);   // warm highlights (uHi = the highlight colour multiplier)
        c = mix(c, mix(vec3(l), c, uLoSat), lo);                 // shadows lose some of their own colour (brown wood / brick) ...
        c = mix(c, c * mix(vec3(1.0), uLo, uCool), lo);         // ... so the cool tint reads (uLo = the shadow colour multiplier)
        c += uLift * uLo * (1.0 - smoothstep(0.0, 0.16, l));    // a cool floor under the deepest shadows (no mud, no grey)
        float l2 = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l2), c, uSat);
        { float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), cs = (mx - mn) / max(mx, 1e-4);   // round 3: saturate the LIT colours only
          float k = uVib * smoothstep(0.02, 0.12, l2) * (1.0 - 0.5 * smoothstep(0.7, 0.98, cs)) * smoothstep(0.03, 0.2, cs)
            * (1.0 - smoothstep(0.28, 0.5, l2) * (1.0 - smoothstep(0.55, 0.8, cs)));   // shadows, near-neutrals and bright pale colours (faces) stay
          c = max(mix(vec3(l2), c, 1.0 + k), 0.0); }
        // round 5 OUTFIT CLAMP (Noodle torso cards, CardRimEffect mask b): after the grade, the outfit keeps its own colour within +-10 %
        // saturation and brightness (display values; the hem band keeps its darker share) and +-12 deg hue, so the warm lamps + vibrance
        // cannot turn coral into pure red. b = 0.25 + 0.75 x the texel's linear brightness vs the outfit colour; r = ink
        if (uOutOn > 0.5) { vec4 mk = texture2D(uMask, uv); float on = smoothstep(0.2, 0.35, mk.b) * (1.0 - smoothstep(0.3, 0.6, mk.r));
          if (on > 0.0) {
            vec3 h = fHsv(pow(max(c, 0.0), vec3(1.0 / 2.2))), t = uOut;
            float bf = pow(clamp((mk.b - 0.25) / 0.75, 0.05, 1.0), 1.0 / 2.2), dh = h.x - t.x; dh -= floor(dh + 0.5);
            vec3 o = vec3(fract(t.x + clamp(dh, -0.0333, 0.0333)), clamp(h.y, t.y * 0.9, t.y * 1.1), clamp(h.z, t.z * bf * 0.9, t.z * bf * 1.1));
            c = mix(c, pow(fRgb(o), vec3(2.2)), on); } }
        float r = length(uv - 0.5) / 0.7071;
        c *= 1.0 - uVig * smoothstep(0.25, 1.0, r);
        vec2 px = floor(uv * resolution);
        float n = gHash(px + uSeed * 37.17) + gHash(px * 1.37 + uSeed * 11.91) - 1.0;   // triangular noise, -1..1
        c += n * uGrain * (0.35 + 0.65 * (1.0 - l2)) * (0.4 + 0.6 * sqrt(max(l2, 0.0)) );
        outputColor = vec4(c, inputColor.a);
      }`,
    {blendFunction: BlendFunction.SRC, uniforms: new Map<string, THREE.Uniform>([['uSeed', new THREE.Uniform(0)], ['uGrain', new THREE.Uniform(0.03)], ['uVig', new THREE.Uniform(0.22)],
      ['uWarm', new THREE.Uniform(1)], ['uCool', new THREE.Uniform(1)], ['uSat', new THREE.Uniform(1)],
      ['uHi', new THREE.Uniform(new THREE.Vector3(...HI0))], ['uLo', new THREE.Uniform(new THREE.Vector3(...LO0))], ['uLift', new THREE.Uniform(0)], ['uLoSat', new THREE.Uniform(1)], ['uVib', new THREE.Uniform(0)],
      ['uMask', new THREE.Uniform(null)], ['uOut', new THREE.Uniform(new THREE.Vector3())], ['uOutOn', new THREE.Uniform(0)]])});
  }
  /** round 5: clamp the Noodle outfit (torso) pixels to col (+-10 % S / V, +-12 deg hue); mask = CardRimEffect.mask (null = off) */
  outfit(mask: THREE.Texture | null, col: string) {
    const c = new THREE.Color(col), r = c.r ** (1 / 2.2), g = c.g ** (1 / 2.2), b = c.b ** (1 / 2.2);   // THREE.Color holds linear: back to the hex values
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0; if (d > 1e-5) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h / 6 + 1) % 1; }
    this.uniforms.get('uMask')!.value = mask; this.uniforms.get('uOut')!.value.set(h, mx > 0 ? d / mx : 0, mx); this.uniforms.get('uOutOn')!.value = mask ? 1 : 0;
  }
  set(o: {seed: number; grain?: number; vignette?: number; warm?: number; cool?: number; sat?: number; hiTint?: Tint; shadowTint?: Tint; lift?: number; shadowSat?: number; vib?: number}) {
    this.uniforms.get('uVib')!.value = o.vib ?? 0;
    this.uniforms.get('uLoSat')!.value = o.shadowSat ?? 1;
    const U = this.uniforms; U.get('uSeed')!.value = o.seed % 997; if (o.grain !== undefined) U.get('uGrain')!.value = o.grain; if (o.vignette !== undefined) U.get('uVig')!.value = o.vignette;
    if (o.warm !== undefined) U.get('uWarm')!.value = o.warm; if (o.cool !== undefined) U.get('uCool')!.value = o.cool; if (o.sat !== undefined) U.get('uSat')!.value = o.sat;
    const col = (s: Tint | undefined, d: [number, number, number]) => { if (!s) return d; if (Array.isArray(s)) return s; const c = new THREE.Color(s); return [c.r, c.g, c.b] as [number, number, number]; };
    U.get('uHi')!.value.set(...col(o.hiTint, HI0)); U.get('uLo')!.value.set(...col(o.shadowTint, LO0)); U.get('uLift')!.value = o.lift ?? 0;
  }
}

/** round 3: a thin soft rim light on the characters' silhouette. The visible cards (their own layer) are rendered into a coverage
 *  mask; a pixel inside the mask whose neighbour toward the light is outside it gets the rim colour. No inner card edges. */
export class CardRimEffect extends Effect {
  private rt = new THREE.WebGLRenderTarget(4, 4, {samples: 4, depthBuffer: true});
  private mats = new Map<THREE.Texture, THREE.MeshBasicMaterial>();
  constructor(private scene: THREE.Scene, private cam: THREE.Camera, private layer: number) {
    super('CineCardRim', `
      uniform sampler2D uMask; uniform vec2 uOff; uniform vec3 uCol; uniform float uI;
      // mask: a = coverage, r = Noodle 2.0 INK, g = a Noodle pixel. Other characters: r = g = 0 = the original effect.
      // Noodle (round 3): the WHOLE silhouette counts (ink included), so the lit-side outer edge of the navy limbs, the cowlick and the head
      // outline gets a thin light line (capped at 1.5 px at 540 wide = 3 px at 1080) that separates them from a dark background; inner
      // edges (an arm over the torso) stay dark because both sides are covered. On the ink it is boosted (x1.7) so it reads on navy.
      float cov(vec2 p) { vec4 s = texture2D(uMask, p); return s.a * (1.0 - s.r); }
      float covN(vec2 p) { return texture2D(uMask, p).a; }
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec4 here = texture2D(uMask, uv);
        bool nd = here.g > 0.5;
        float m = nd ? here.a : here.a * (1.0 - here.r), e = 0.0;
        if (m > 0.01 && uI > 0.0) {
          vec2 off = uOff;
          if (nd) { float px = length(uOff * resolution); off *= min(1.0, (1.5 * resolution.x / 540.0) / max(px, 1e-3)); }
          vec2 t = vec2(-off.y * resolution.y / resolution.x, off.x * resolution.x / resolution.y) * 0.5;
          if (nd) {
            for (int i = 1; i <= 4; i++) { float k = float(i) / 4.0; e += (1.0 - covN(uv + off * k)) + 0.25 * (1.0 - covN(uv + off * k + t)) + 0.25 * (1.0 - covN(uv + off * k - t)); }
            e /= 6.0;
            float thin = 0.5 * ((1.0 - covN(uv - off * 0.5)) + (1.0 - covN(uv - off)));   // only a 1-2 px stroke tip fades a little
            e *= (1.0 - 0.4 * thin) * (here.r > 0.5 ? 1.7 : 1.0);
          } else {
            for (int i = 1; i <= 4; i++) { float k = float(i) / 4.0; e += (1.0 - cov(uv + off * k)) + 0.25 * (1.0 - cov(uv + off * k + t)) + 0.25 * (1.0 - cov(uv + off * k - t)); }
            e /= 6.0;
            // thin strokes are edge on both sides: a full rim turned thin ink strokes lamp-orange. Fade it there.
            float thin = 0.5 * ((1.0 - cov(uv - off * 0.5)) + (1.0 - cov(uv - off)));
            e *= 1.0 - 0.8 * thin;
          }
        }
        outputColor = vec4(inputColor.rgb + uCol * uI * m * e, inputColor.a);
      }`,
    {blendFunction: BlendFunction.SRC, uniforms: new Map<string, THREE.Uniform>([['uMask', new THREE.Uniform(null)], ['uOff', new THREE.Uniform(new THREE.Vector2())],
      ['uCol', new THREE.Uniform(new THREE.Color())], ['uI', new THREE.Uniform(0)]])});
    this.uniforms.get('uMask')!.value = this.rt.texture;
  }
  /** coverage material of one card texture: a = the texture alpha (alpha-tested, as before); for a Noodle card (map.userData.inkLum)
   *  r = 1 on its navy ink, g = 1 everywhere (see the shader) */
  /** round 5: the coverage mask (r = Noodle ink, g = Noodle, b = Noodle OUTFIT texel brightness, see FinishEffect.outfit) */
  get mask(): THREE.Texture { return this.rt.texture; }
  private maskMat(map: THREE.Texture): THREE.MeshBasicMaterial {
    const noodle = (map.userData as any)?.inkLum !== undefined, out = (map.userData as any)?.outfit as string | undefined;
    const m = new THREE.MeshBasicMaterial({map, alphaTest: 0.5, side: THREE.DoubleSide, fog: false, toneMapped: false}); m.userData.cine = true;
    if (noodle) {
      const oc = out ? new THREE.Color(out) : null, oL = oc ? Math.max(1e-3, 0.2126 * oc.r + 0.7152 * oc.g + 0.0722 * oc.b) : 1;
      m.onBeforeCompile = (sh) => { sh.uniforms.uOutL = {value: oL}; sh.uniforms.uIsOut = {value: oc ? 1 : 0};
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOutL; uniform float uIsOut;').replace('#include <opaque_fragment>',
        `{ float il = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), ink = 1.0 - smoothstep(0.035, 0.08, il);
            outgoingLight = vec3(ink, 1.0, uIsOut * (1.0 - ink) * (0.25 + 0.75 * clamp(il / uOutL, 0.0, 1.0))); }
        #include <opaque_fragment>`); };
      m.customProgramCacheKey = () => 'rimMaskNoodle2';
    } else { m.color.setRGB(0, 0, 0); }   // r = g = 0 (only a was read before)
    return m;
  }
  private flats = new Map<string, THREE.MeshBasicMaterial>();
  private flat(kind: 'ink' | 'fill') { let m = this.flats.get(kind);
    if (!m) { m = new THREE.MeshBasicMaterial({color: kind === 'ink' ? new THREE.Color(1, 1, 0) : new THREE.Color(0, 1, 0), side: THREE.DoubleSide, fog: false, toneMapped: false}); m.userData.cine = true; this.flats.set(kind, m); }
    return m; }
  /** dir = screen direction toward the light (x right, y up); width = fraction of the frame width; aspect = width / height */
  set(dir: THREE.Vector2, width: number, aspect: number, color: THREE.Color, i: number) {
    this.uniforms.get('uOff')!.value.set(dir.x * width, dir.y * width * aspect); this.uniforms.get('uCol')!.value.copy(color); this.uniforms.get('uI')!.value = i;
  }
  update(renderer: THREE.WebGLRenderer, input: THREE.WebGLRenderTarget) {
    if (this.rt.width !== input.width || this.rt.height !== input.height) this.rt.setSize(input.width, input.height);
    const scene: any = this.scene, cam = this.cam as any, swapped: [any, any][] = [];
    const prev = {t: renderer.getRenderTarget(), c: renderer.getClearColor(new THREE.Color()), a: renderer.getClearAlpha(), l: cam.layers.mask, bg: scene.background, sh: renderer.shadowMap.autoUpdate, need: renderer.shadowMap.needsUpdate};
    scene.traverse((o: any) => {
      if (!o.isMesh || !(o.layers.mask & (1 << this.layer)) || !o.material) return;
      const map: THREE.Texture | undefined = o.material.map ?? undefined;
      if (!map) {   // the scarf on the card layer (a Noodle prop): navy ink strips = ink, cloth = Noodle fill; anything else as before
        const kind = o.material.isMeshBasicMaterial ? 'ink' : o.material.isMeshStandardMaterial ? 'fill' : null; if (!kind) return;
        swapped.push([o, o.material]); o.material = this.flat(kind); return;
      }
      let m = this.mats.get(map);
      if (!m) { m = this.maskMat(map); this.mats.set(map, m); }
      swapped.push([o, o.material]); o.material = m;
    });
    scene.background = null; cam.layers.set(this.layer); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(this.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
    for (const [o, m] of swapped) o.material = m;
    scene.background = prev.bg; cam.layers.mask = prev.l; renderer.shadowMap.autoUpdate = prev.sh; renderer.shadowMap.needsUpdate = prev.need;
    renderer.setRenderTarget(prev.t); renderer.setClearColor(prev.c, prev.a);
  }
}
