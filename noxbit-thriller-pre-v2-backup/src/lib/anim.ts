// Animation helpers for the "limited animation" look.

/** Character time: advances every 2nd frame ("on twos"). */
export const onTwos = (frame: number) => Math.floor(frame / 2) * 2;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Hold-then-snap keyframes. Each key is [frame, value]. The value holds,
 * then snaps to the next key over `dur` frames (with frames on twos,
 * dur = 4 gives a single in-between drawing).
 */
export function snap(f: number, keys: [number, number][], dur = 4): number {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [, a] = keys[i];
    const [tb, b] = keys[i + 1];
    if (f < tb) {
      const start = tb - dur;
      if (f < start) return a;
      return a + (b - a) * easeOut((f - start) / dur);
    }
  }
  return keys[keys.length - 1][1];
}

/** On/off switch between two frames (inclusive start, exclusive end). */
export const between = (f: number, start: number, end: number) =>
  f >= start && f < end;
