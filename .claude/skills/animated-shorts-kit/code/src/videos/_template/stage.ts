// TEMPLATE staging: who / what is where per frame. Every value is a pure function of `f` (no Math.random, Date, clocks).
// 20 shots s01-s20 with the Noxbit slots pre-wired (search "SLOT"):
//   SLOT 1  frame 0   VISUAL SHOCK thumbnail (own staging, captions are empty before word 0)
//   SLOT 2  s01-s02   0:00-0:08 hook
//   SLOT 3  s05       hidden dark-blue cat (BLUE_CAT)
//   SLOT 4  s14-s15   ~0:35 visual analogy cutaway (ANALOGY)
//   SLOT 5  s16+      the turn: new set + light (layout.ts KIT_OF) and the reveal reaction
// STAGING RULES (CLAUDE.md s13, gates TALK / ALIVE / EMOTE): dialogue partners turn ~3/4 toward each other (gaze = the other's face);
// every character does something at least every 2 s; a prop held out gets taken or reacted to; the face matches the line.
import {TOTAL, shotAt, type V3} from '../../engine/core/clock';
import {autoGaze, autoListen} from '../../engine/core/staging';
import {PersonP} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {HERO, SIDE, HERO_FIT, SIDE_FIT} from './cast';
import {add, spotOf, partnerOf, kitOf, TALK_YAW} from './layout';
import {BLUE_CAT, LIGHT_SHIFT, SHOT_START, WORDS} from './timeline';
// DIRECTING KIT (CLAUDE.md s15): the face changes on stressed words (~every second), picked from the shot's mood palette
import {faceTrack, mergeFaces, type FaceMood} from '../../engine/chars/faceTrack';
// pose-to-pose acting: beats(f - lf, [[frame, pose, opts?], ...]) = keys in frames after the shot start; REACT.* = ready phrases.
import {REACT, type Beat} from '../../engine/chars/acting';
// FLAT CARTOON LOOK (CLAUDE.md s14): livelyBeats = beats() + hold drift + slow weight shifts between far-apart keys (no statues)
import {livelyBeats as beats} from '../../engine/chars/lively';
export {TOTAL, shotAt};
/** DIRECTING KIT: per-shot mood of the [hero, side] faces (missing shot = 'smug' / 'smug'). A reveal shot gets 'shock'. */
const FACE_MOOD: Record<string, [FaceMood, FaceMood]> = {};
const SHOTS = Object.entries(SHOT_START as Record<string, number>).sort((a, b) => a[1] - b[1]);
const shotEndF = (n: string) => { const i = SHOTS.findIndex(([k]) => k === n); return i >= 0 && i + 1 < SHOTS.length ? SHOTS[i + 1][1] : TOTAL; };
export type Story = {thumb?: boolean; analogy?: boolean; cat?: boolean; shifted?: boolean; offer?: boolean};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; story: Story};
export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [], Mt: MeterP[] = [], S: Story = {};
  const here = spotOf(s.name), there = partnerOf(s.name), outdoors = !(kitOf(s.name) === 'cosyInterior');
  // the hero always wears the scarf: light wind outdoors, drapes indoors
  const hero = (rest: Partial<PersonP>): PersonP => ({who: HERO, ...HERO_FIT, p: here, view: 'front', seed: 1,
    scarf: {side: -1, wind: outdoors ? {dir: [0.64, -0.77], strength: 0.25, gust: 0.3} : undefined}, ...rest});
  const side = (rest: Partial<PersonP>): PersonP => ({who: SIDE, ...SIDE_FIT, model: 'clerk', p: there, view: 'front', seed: 2, ...rest});
  const faceH: V3 = [here[0], 1.6, here[2]], faceS: V3 = [there[0], 1.8, there[2]];
  if (f < 0.5) {                                              // SLOT 1: frame 0 thumbnail: hero mid-reaction beside the absurd prop (set.tsx ShockProp)
    S.thumb = true;
    P.push(hero({p: spotOf('s01'), act: 'present', expr: 'surprised', lf: 30, gaze: 'cam'}));
  } else switch (s.name) {
    case 's01': case 's02':                                   // SLOT 2: pure stakes, a camera move inside 3 s (takes.ts whip-zoom on s01)
      P.push(hero({act: 'idle', beats: beats(f - lf, s.name === 's01' ? [...REACT.shock(2), [34, 'pointAt', {expr: 'smug'}]] : REACT.explain(0, 3, 27)), talk: s.name === 's02', gaze: 'cam'})); break;
    case 's04':                                               // SLOT 6: hero turned to -x points at the key prop on its stand; takes.ts povProp films it over the shoulder
      S.offer = true;
      P.push(hero({view: 'side', dir: -1, act: 'point', expr: 'smug', lf, gaze: undefined, beats: beats(f - lf, [[0, 'pointAt', {expr: 'smug'}], [40, 'chin', {expr: 'worried'}]])})); break;
    case 's06':                                               // 'stride' = the Noodle walk (keep act 'walk' through the stop: the feet settle by themselves)
      P.push(hero({p: add(here, [Math.min(lf, 55) * 0.022, 0, 0]), act: 'walk', walkStyle: 'stride', turn: 0.45, expr: 'happy', gaze: undefined})); break;
    case 's09': case 's10': case 's11': case 's12': {         // DIALOGUE example: s09 / s11 the hero speaks, s10 / s12 the tall coat answers
      const heroSpeaks = s.name === 's09' || s.name === 's11';
      // TWO-SHOT ARMS: elbows in, hands at belly / chest height. Wide poses (palmsOut, shrug, hanging arms) reach into the partner or
      // out of frame, and hanging hands drop behind the caption. [shoulder, elbow, wrist] angles, + = outward.
      // Noodle's arms hang from lower shoulders: his rest is tighter and higher than the tall coat's
      const NR: [number, number, number] = [0.18, -2.5, 0], CR: [number, number, number] = [0.35, -2.1, 0], OUT: [number, number, number] = [0.3, 2.25 - 2 * Math.PI, 0.2];
      // OUT = one open hand toward the partner (hero's aR = screen right, tall coat's aL = screen left). The elbow is written as angle - 2 PI
      // (same pose) so the forearm swings there through UP; written as a plain + angle it swings through straight-down, low and wide, mid-move
      const nr = {arms: NR, hands: 'fist' as const}, cr = {arms: CR, hands: 'fist' as const};
      // the opening key sits at -8: arm channels lag the key by a few frames, so a key at 0 would show hanging arms on the first frames
      // ONE track per character over the whole scene (frames after s09 starts), so a pose carries across the line breaks
      const at = SHOT_START.s09, L2 = SHOT_START.s10 - at, L3 = SHOT_START.s11 - at, L4 = SHOT_START.s12 - at;
      const asks = (t: number): Beat[] => [[t || -8, 'neutral', {...nr, expr: 'worried'}], [t + 16, 'leanIn', {expr: 'worried'}], [t + 50, 'neutral', {aR: OUT, hR: 'open', aL: NR, hL: 'fist', expr: 'surprised'}]];
      const hears = (t: number): Beat[] => [[t, 'neutral', {...nr, expr: 'neutral'}], [t + 30, 'chin', {aL: NR, expr: 'worried'}], [t + 64, 'neutral', {...nr, expr: 'surprised'}]];
      const waits = (t: number): Beat[] => [[t || -8, 'neutral', {...cr, expr: 'neutral'}], [t + 34, 'armsCrossed', {expr: 'neutral'}], [t + 66, 'neutral', {...cr, expr: 'smirk'}]];
      const answers = (t: number): Beat[] => [[t, 'neutral', {...cr, expr: 'neutral'}], [t + 18, 'shrug', {aL: OUT, aR: CR, hL: 'open', hR: 'fist', expr: 'neutral'}], [t + 52, 'handOnChest', {aL: CR, expr: 'smug'}]];
      // bodyYaw = both bodies turned ~30 deg toward each other (hero screen left, tall coat right); gaze adds the head turn + eyes
      // the scarf drapes still here: the indoor draught blows its tail out of the left frame edge in this framing
      P.push(hero({act: 'idle', talk: heroSpeaks, gaze: faceS, bodyYaw: TALK_YAW, scarf: {side: -1, wind: {strength: 0}}, beats: beats(at, [...asks(0), ...hears(L2), ...asks(L3), ...hears(L4)])}));
      P.push(side({act: 'idle', talk: !heroSpeaks, gaze: faceH, bodyYaw: -TALK_YAW, beats: beats(at, [...waits(0), ...answers(L2), ...waits(L3), ...answers(L4)])}));
      break;
    }
    case 's14': case 's15':                                   // SLOT 4: the analogy picture (set.tsx AnalogyProp) with the hero reacting to it
      S.analogy = true;
      P.push(hero({act: 'idle', expr: 'happy', beats: beats(f - lf, [[0, 'neutral', {expr: 'happy'}], [30, 'pointAt', {expr: 'smug'}], [62, 'thumbsUp', {expr: 'happy'}]]), gaze: 'cam'})); break;
    case 's16':                                               // SLOT 7: the twist / REVEAL: shock + reactionPunch, synced with takes.ts PUNCH.twist + set.tsx starburst
      P.push(hero({act: 'idle', beats: beats(f - lf, [...REACT.ohNo(4), [52, 'handsUp', {expr: 'surprised'}]]), punch: f - lf + 4, fx: {k: 'shockLines', at: f - lf + 4, dur: 30}, gaze: 'cam'})); break;
    default: {
      if (s.name === BLUE_CAT.shot) S.cat = true;             // SLOT 3: the cat is only drawn in this one shot (set.tsx BlueCat)
      P.push(hero({act: 'idle', expr: 'happy', beats: beats(f - lf, REACT.explain(0, 3, 27, parseInt(s.name.slice(1), 10))), gaze: 'cam'}));
    }
  }
  if (f >= LIGHT_SHIFT.frame) S.shifted = true;               // SLOT 5 (mirror of LIGHT_SHIFT, for set props that change after the turn)
  if (f >= 0.5) {   // never on the frame-0 thumbnail
    const mood = FACE_MOOD[s.name] ?? ['smug', 'smug'], st = SHOT_START[s.name] ?? 0;
    for (const q of P) if (q.beats && (q.who === HERO || q.who === SIDE)) {
      const tr = q.beats, ft = faceTrack(WORDS, st, shotEndF(s.name), q.who === HERO ? mood[0] : mood[1]).map(([t, k, o]): Beat => [t + st - tr.at, k, o]);
      q.beats = {...tr, keys: mergeFaces(tr.keys, ft)};
    }
  }
  autoListen(P);   // whoever stands near a talk: true character looks at them, nods after each phrase, glances away now and then
  autoGaze(P, Mt);
  return {people: P, carts: [], extra: [], cars: [], meters: Mt, things: {}, clock: 21 + f / 30 / 120, nStoryCars: 0, story: S};
}
