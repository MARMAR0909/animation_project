// v3.5 showcase staging (pure function of f).
import {TOTAL, shotAt} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {HERO, SIDE, FIT} from './cast';
import {HERO_P, SIDE_P, SIDE_FROM_X} from './layout';
import {PUNCH} from './takes';
export {TOTAL, shotAt};
export type Story = {thumb?: boolean; cat?: boolean};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; story: Story};
const banker = (rest: Partial<PersonP>): PersonP => ({who: HERO, ...FIT, p: HERO_P, view: 'front', seed: 1, ...rest});
const detective = (rest: Partial<PersonP>): PersonP => ({who: SIDE, ...FIT, p: SIDE_P, view: 'front', dir: -1, seed: 2, ...rest});
const WALK = 66;   // frames of the detective's hop-walk into the two-shot
export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [], S: Story = {cat: s.name === 's02'};
  if (f < 0.5) {
    S.thumb = true;
    P.push(banker({act: 'present', expr: 'surprised', lf: 30, gaze: 'cam'}));
  } else if (s.name === 's01') {
    P.push(banker({act: 'present', expr: 'grin', lf, gaze: 'cam'}));
    const u = Math.min(1, f / WALK);
    P.push(u < 1
      ? detective({p: [SIDE_FROM_X + (SIDE_P[0] - SIDE_FROM_X) * u, 0, SIDE_P[2]], view: 'side', act: 'walk', expr: 'happy', lf, pace: 1.2})
      : detective({act: 'idle', expr: 'smug', lf, gaze: 'cam'}));
  } else {
    P.push(banker({act: 'idle', expr: 'surprised', lf, punch: PUNCH.react, fx: {k: 'shockLines', at: PUNCH.react, dur: 24}, gaze: 'cam'}));
    P.push(detective({act: 'present', expr: 'grin', lf, punch: PUNCH.stamp, gaze: 'cam'}));
  }
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 9, nStoryCars: 0, story: S};
}
