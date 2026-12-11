// Noxbit camera library. Each preset returns the props a <Stage> needs:
//
//   <Stage dur={90} {...pushIn({ x: 0, height: HEIGHT.archivist }, 'close')}>
//
// Rules the presets follow (see the noxbit-animation skill):
// - one move per shot, eased in and out by Stage
// - slow: a few world units over 3–6 seconds
// - shake only on reveal cuts
// - close-ups for the Archivist, wide shots for reconstructions

type V3 = [number, number, number];
export type CameraProps = { from: V3; to: V3; look: V3; lookTo: V3; shake?: number };

/** Character heights in world units (feet at y = 0). */
export const HEIGHT = { archivist: 8.7, investigator: 7.6, witness: 5.9, culprit: 8.0 };

export type Framing = 'close' | 'medium' | 'wide' | 'two';

/** What the camera is looking at: a character at x (and optional feet y), or a point. */
export type Target = { x: number; y?: number; height?: number };

// Distance from subject for each framing (fov 30). 'two' fits two characters ~5 units apart.
const DIST: Record<Framing, number> = { close: 7.8, medium: 19, wide: 26, two: 30 };

function aim(t: Target, framing: Framing) {
  const feet = t.y ?? 0;
  const h = t.height ?? HEIGHT.archivist;
  const y = framing === 'close' ? feet + h * 0.81 : feet + h * (framing === 'medium' ? 0.58 : 0.52);
  return { x: t.x, y, d: DIST[framing] };
}

/** Slow push toward the subject. The default move for narration. */
export function pushIn(t: Target, framing: Framing = 'medium', amount = 0.14): CameraProps {
  const a = aim(t, framing);
  return {
    from: [a.x + 0.35, a.y + 0.15, a.d * (1 + amount)],
    to: [a.x + 0.2, a.y + 0.05, a.d * (1 - amount * 0.3)],
    look: [a.x, a.y, 0],
    lookTo: [a.x, a.y, 0],
  };
}

/** Slow pull back: reveals what's around the subject, or leaves them alone at the end. */
export function pullBack(t: Target, framing: Framing = 'medium', amount = 0.22): CameraProps {
  const p = pushIn(t, framing, amount);
  return { from: p.to, to: p.from, look: p.look, lookTo: p.lookTo };
}

/** Sideways slide past the scene. Shows the paper layers' parallax; use when arriving somewhere new. */
export function slide(t: Target, framing: Framing = 'wide', dir: 1 | -1 = 1, dist = 2.4): CameraProps {
  const a = aim(t, framing);
  return {
    from: [a.x - dir * dist, a.y, a.d],
    to: [a.x + dir * dist, a.y, a.d * 0.97],
    look: [a.x - dir * dist * 0.4, a.y, 0],
    lookTo: [a.x + dir * dist * 0.4, a.y, 0],
  };
}

/** Tilt from one height to another (falls, heights, following something down or up). */
export function tilt(t: Target, fromY: number, toY: number, framing: Framing = 'wide'): CameraProps {
  const a = aim(t, framing);
  return {
    from: [a.x, fromY, a.d],
    to: [a.x, toY, a.d * 0.95],
    look: [a.x, fromY, 0],
    lookTo: [a.x, toY, 0],
  };
}

/** The reveal: hard cut to a close-up with a short shake, then a tiny push. Pair with pupils + stinger. */
export function revealCut(t: Target, shake = 0.06): CameraProps {
  const a = aim(t, 'close');
  return {
    from: [a.x + 0.35, a.y + 0.1, a.d + 0.6],
    to: [a.x + 0.3, a.y, a.d - 0.4],
    look: [a.x, a.y - 0.1, 0],
    lookTo: [a.x, a.y - 0.1, 0],
    shake,
  };
}

/** No movement. Rare: stillness as the punchline of a deadpan joke. */
export function locked(t: Target, framing: Framing = 'close'): CameraProps {
  const a = aim(t, framing);
  const p: V3 = [a.x + 0.3, a.y, a.d];
  const l: V3 = [a.x, a.y, 0];
  return { from: p, to: p, look: l, lookTo: l };
}

/** Pan the look from one subject to another without moving much (e.g. witness → culprit). */
export function rack(a: Target, b: Target, framing: Framing = 'two'): CameraProps {
  const A = aim(a, framing);
  const B = aim(b, framing);
  const mid = (A.x + B.x) / 2;
  return {
    from: [mid - 0.6, A.y, A.d],
    to: [mid + 0.6, B.y, A.d * 0.96],
    look: [A.x * 0.6 + mid * 0.4, A.y, 0],
    lookTo: [B.x * 0.6 + mid * 0.4, B.y, 0],
  };
}
