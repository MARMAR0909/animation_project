// The cast is the cut-paper puppets drawn in set.tsx / scenes.tsx, so the engine rig list stays empty.
import {TOTAL, shotAt} from '../../engine/core/clock';
import type {PersonP} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {BLUE_CAT} from './timeline';
export {TOTAL, shotAt};
export type Story = {thumb?: boolean; cat?: boolean};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; story: Story};
export function stage(f: number): Stage {
  const story: Story = {thumb: f < 0.5, cat: shotAt(f).name === BLUE_CAT.shot};
  return {people: [], carts: [], extra: [], cars: [], meters: [], things: {}, clock: 9, nStoryCars: 0, story};
}
