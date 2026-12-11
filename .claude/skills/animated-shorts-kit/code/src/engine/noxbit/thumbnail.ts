// ENGINE noxbit/thumbnail: PURE (no react / three) geometry for the frame-0 thumbnail, so takes.ts / gates can import it in node.
// The JSX half (lights, prop, badge) is makeThumbnail() in NoxbitFX.tsx and uses the same function.
type V3 = [number, number, number];
export type ThumbnailSpec = {
  hero: {p: V3; height?: number};                    // the character's feet position (+ body height, default 1.7)
  prop: {p: V3; size?: V3; node?: unknown};          // the absurd hero prop: centre + [w,h,d] box it occupies (default 1.6 x 1.2 x 0.8) + optional 3D node
  badge?: string;                                    // 2-4 bold words (top safe zone)
};
/** the centre-left 65 % safe box (CLAUDE.md s7.5 / s8): key subjects must stay inside (fractions of the frame) */
export const SAFE_BOX = {x: [0, 0.65] as const, y: [0.05, 0.78] as const};
/** hero + prop union box, padded 1.3x, as a takes.ts PROPS entry [centre, half]: the solved framing then keeps both inside the safe box */
export const thumbnailCamera = ({hero, prop}: ThumbnailSpec): [V3, V3] => {
  const hh = hero.height ?? 1.7, ps = prop.size ?? [1.6, 1.2, 0.8];
  const lo: V3 = [Math.min(hero.p[0] - 0.45, prop.p[0] - ps[0] / 2), 0, Math.min(hero.p[2], prop.p[2]) - 0.4];
  const hi: V3 = [Math.max(hero.p[0] + 0.45, prop.p[0] + ps[0] / 2), Math.max(hh, prop.p[1] + ps[1] / 2), Math.max(hero.p[2], prop.p[2]) + 0.4];
  return [[(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], [(hi[0] - lo[0]) / 2 * 1.3, (hi[1] - lo[1]) / 2 * 1.3, (hi[2] - lo[2]) / 2]];
};
