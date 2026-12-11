// TEMPLATE staging: who / what is where per frame. Every value is a pure function of `f` (no Math.random, Date, clocks).
// 20 shots s01-s20 with the Noxbit slots pre-wired (search "SLOT"):
//   SLOT 1  frame 0   VISUAL SHOCK thumbnail (own staging, captions are empty before word 0)
//   SLOT 2  s01-s02   0:00-0:08 hook
//   SLOT 3  s05       hidden dark-blue cat (BLUE_CAT)
//   SLOT 4  s14-s15   ~0:35 visual analogy cutaway (ANALOGY)
//   SLOT 5  s16+      mid-video lighting shift (look.ts TOD / MOOD at LIGHT_SHIFT.frame)
import {TOTAL, shotAt} from '../../engine/core/clock';
import {autoGaze, autoListen} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {HERO, SIDE, HERO_FIT, SIDE_FIT} from './cast';
import {HERO_P, SIDE_P} from './layout';
import {BLUE_CAT, LIGHT_SHIFT} from './timeline';
// Studio v5 pose-to-pose acting: reactions are KEY POSES that snap in (anticipation + overshoot) and HOLD; never 'panic' / 'tremble'.
// beats(f - lf, [[frame, pose, opts?], ...]) = keys in frames after the shot start; REACT.* = ready phrases (ohNo, shock, gasp, doubleTake,
// nervous, facepalm, defeated, determined, smug, idea, scheme, explain). Pose list: engine/chars/acting.ts POSES (gate V5).
import {beats, REACT} from '../../engine/chars/acting';
export {TOTAL, shotAt};
export type Story = {thumb?: boolean; analogy?: boolean; cat?: boolean; shifted?: boolean; offer?: boolean};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; story: Story};
const hero = (rest: Partial<PersonP>): PersonP => ({who: HERO, ...HERO_FIT, p: HERO_P, view: 'front', seed: 1, ...rest});
const side = (rest: Partial<PersonP>): PersonP => ({who: SIDE, ...SIDE_FIT, p: SIDE_P, view: 'front', dir: -1, seed: 2, ...rest});
export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [], K: CarP[] = [], Mt: MeterP[] = [], S: Story = {};
  if (s.name !== 's04') K.push({p: [6.75, 0, 9.45], ry: Math.PI, col: '#2f4f6a'}, {p: [-6.75, 0, 9.45], ry: Math.PI, col: '#a8443a'});   // s04 OTS looks down the street
  if (f < 0.5) {                                              // SLOT 1: frame 0 thumbnail: hero mid-reaction beside the absurd prop (set.tsx ShockProp)
    S.thumb = true;
    P.push(hero({act: 'present', expr: 'surprised', lf: 30, gaze: 'cam'}));
  } else switch (s.name) {
    case 's01': case 's02':                                   // SLOT 2: pure stakes, a camera move inside 3 s (takes.ts whip-zoom on s01)
      P.push(hero({act: 'idle', beats: beats(f - lf, s.name === 's01' ? [...REACT.shock(2), [30, 'pointAt', {expr: 'smug'}]] : REACT.explain(0, 3, 27)), talk: s.name === 's02', gaze: 'cam'})); break;   // s02: the hero SAYS the line (lip sync)
    case 's04':                                               // SLOT 6 (Studio v3): hero turned to -x points at the key prop on its stand; takes.ts povProp films it over the shoulder
      S.offer = true;
      P.push(hero({view: 'side', dir: -1, act: 'point', expr: 'smug', lf, gaze: undefined})); break;
    case 's14': case 's15':                                   // SLOT 4: the analogy picture (set.tsx AnalogyProp) with the hero reacting to it
      S.analogy = true;
      P.push(hero({act: 'idle', expr: 'happy', beats: beats(f - lf, [[30, 'pointAt', {expr: 'smug'}]]), gaze: 'cam'})); break;
    case 's06':                                               // Studio v3: 'walk' = hopWalk by default (never walkStyle: 'classic' in a new Short)
      P.push(hero({p: [HERO_P[0] - 1.2 + Math.min(lf, 60) * 0.02, 0, HERO_P[2]], view: 'side', dir: 1, ...seq(lf, [[0, 'walk', 'happy'], [60, 'idle', 'proud']]), pace: 1.2, gaze: undefined})); break;
    case 's16':                                               // SLOT 7: the twist: reactionPunch pop on the hero, synced with takes.ts PUNCH.twist (crashZoom) + set.tsx starburst
      P.push(hero({act: 'idle', beats: beats(f - lf, REACT.ohNo(4)), punch: f - lf + 4, fx: {k: 'shockLines', at: f - lf + 4, dur: 30}, gaze: 'cam'})); break;
    default: {
      if (s.name === BLUE_CAT.shot) S.cat = true;             // SLOT 3: the cat is only drawn in this one shot (set.tsx BlueCat)
      P.push(hero({act: 'idle', expr: 'happy', beats: beats(f - lf, REACT.explain(0, 3, 27, parseInt(s.name.slice(1), 10))), gaze: 'cam'}));
      if (['s03', 's07', 's09', 's11', 's17', 's19'].includes(s.name)) P.push(side({act: 'idle', expr: 'worried'}));   // add / remove cast per shot
    }
  }
  if (f >= LIGHT_SHIFT.frame) S.shifted = true;                       // SLOT 5 (mirror of LIGHT_SHIFT, for set props that change colour after the turn)
  autoListen(P);   // Studio v5: whoever stands near a talk: true character looks at them, nods after each phrase, glances away now and then
  autoGaze(P, Mt);
  return {people: P, carts: [], extra: [], cars: K, meters: Mt, things: {}, clock: 9 + f / 30 / 120, nStoryCars: K.length, story: S};
}
