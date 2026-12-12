// 13_garbage_barge STAGING: who / what is where per frame. Every value is a pure function of `f` (no Math.random, Date, clocks).
// 13 shots s01-s13 (+ frame 0). Rules (CLAUDE.md s13, gates TALK / ALIVE / EMOTE / LINE): the only dialogue is s07 (Noodle's quoted line at the party
// door, a 3/4 two-shot); every character does something at least every 2 s; the reveal (s11) gets a double take; faces match the lines.
import {TOTAL, shotAt, type V3} from '../../engine/core/clock';
import {autoGaze, autoListen} from '../../engine/core/staging';
import {PersonP} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {HERO, SIDE, HOST, HERO_FIT, SIDE_FIT, HOST_FIT, GUESTS, DOCKERS, WALKER, EXTRA_FIT} from './cast';
import {parkWalk, HELI_C, BAG_DROP_H, add, spotOf, partnerOf, kitOf, TALK_YAW, TOP_H, TOP_S, HALL_GUESTS, OFFICIAL_P, QUAY_NOODLE_P, QUAY_TALK_P, DECK_NOODLE_S, BOARD_NOODLE_S, SHIRT_S, PARTY_HERO, INCINERATOR_HERO, LANDFILL_HERO, HARBOUR_O, SEA_O} from './layout';
import {SHOT_START, WORDS} from './timeline';
import {wordF, shotEnd} from './cues';
// DIRECTING KIT face track: the face changes on the stressed words (about once a second), the mood per shot [hero, official]
import {faceTrack, mergeFaces, type FaceMood} from '../../engine/chars/faceTrack';
const FACE_MOOD: Record<string, [FaceMood, FaceMood]> = {s01: ['smug', 'smug'], s02: ['worried', 'smug'], s03: ['happy', 'smug'], s04: ['worried', 'smug'],
  s05: ['shock', 'smug'], s06: ['shock', 'smug'], s07: ['worried', 'smug'], s08: ['tired', 'smug'], s09: ['smug', 'smug'], s10: ['worried', 'smug'],
  s11: ['shock', 'smug'], s12: ['smug', 'smug'], s13: ['smug', 'smug']};
import {beats, REACT, type Beat} from '../../engine/chars/acting';
export {TOTAL, shotAt};
export type Story = {thumb?: boolean; analogy?: boolean; cat?: boolean; shifted?: boolean};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; story: Story};

/** scarf wind per shot (CLAUDE.md plan): sea 0.6-0.8, harbour / outdoors 0.3, interior = the indoor draught (unset) */
const WIND: Record<string, number | undefined> = {s01: 0.3, s02: 0.3, s03: 0.3, s04: 0.8, s05: 0.3, s06: 0.8, s07: undefined, s08: 0.6, s09: 0.6, s10: 0.3, s11: 0.3, s12: 0.3, s13: 0.3};
void WIND;
/** LIVELINESS: story-side only. Every key drifts a little more in its hold (drift 3) and snaps with a bit more anticipation; and wherever two keys
 *  sit > 40 frames apart a small weight-shift (tilt + lean, smooth) is inserted halfway, alternating sides, so nobody freezes like a statue. */
const sorted = (b: Beat[]): Beat[] => {
  const k = [...b].sort((x, y) => x[0] - y[0]).map(([t, p, o]): Beat => [t, p, {drift: 3, ...(typeof p === 'string' && o?.ant === undefined ? {ant: 0.17} : {}), ...o}]);
  const out: Beat[] = []; let side = 1;
  k.forEach((e, i) => {
    out.push(e);
    const nx = k[i + 1];
    if (nx && nx[0] - e[0] > 40 && e[0] > 0) {
      const gap = nx[0] - e[0], n = gap > 90 ? 2 : 1;
      for (let j = 1; j <= n; j++) { side = -side; out.push([e[0] + Math.round((gap * j) / (n + 1)) - 6, {tilt: 0.12 * side, lean: 0.07 * side, hy: 0.035 * side} as any, {ease: 'smooth', d: 22, drift: 2}]); }
    }
  });
  return out;
};

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [], Mt: MeterP[] = [], S: Story = {};
  const rel = (abs: number) => abs - SHOT_START[s.name];                 // an absolute story frame -> frames after this shot's start
  // TOON CAST hero (cast.ts setToon): no scarf (that was Noodle's); WIND stays for a later cloth prop
  const hero = (rest: Partial<PersonP>): PersonP => ({who: HERO, ...HERO_FIT, p: spotOf(s.name), view: 'front', seed: 1, ...rest});
  const official = (rest: Partial<PersonP>): PersonP => ({who: SIDE, ...SIDE_FIT, p: OFFICIAL_P, view: 'front', seed: 2, ...rest});
  const host = (rest: Partial<PersonP>): PersonP => ({who: HOST, ...HOST_FIT, p: partnerOf('s07'), view: 'front', seed: 3, ...rest});
  const b = (keys: Beat[]) => beats(f - lf, sorted(keys));
  // ACTION PASS: every line gets a physical action (jump / impact / walk), not just an arm pose. A(t) = absolute frame of a shot-relative t
  const A = (t: number) => f - lf + t;
  /** walk in: position slides from `from` to `to` over frames [t0, t1] of the shot with the stride walk; after t1 the person stands */
  const walkIn = (from: V3, to: V3, t0: number, t1: number): Partial<PersonP> => { const k = Math.min(1, Math.max(0, (lf - t0) / (t1 - t0))), e = k * k * (3 - 2 * k);
    return {p: [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e, from[2] + (to[2] - from[2]) * e], ...(k > 0 && k < 1 ? {act: 'walk' as const, walkStyle: 'stride' as const, lf: lf - t0} : {})}; };

  if (f < 0.5) {                                              // frame 0 THUMBNAIL: Noodle standing on top of the trash pile, mid-reaction
    S.thumb = true;
    P.push(hero({p: TOP_H, act: 'present', expr: 'surprised', lf: 30, gaze: 'cam'}));
  } else switch (s.name) {
    case 's01':                                               // HOOK (loop frame 1): Noodle on the pile; the gull lands ~1.8 s, the pile shifts, "nobody" shrug
      P.push(hero({p: TOP_H, act: 'idle', expr: 'neutral', jump: A(48), brows: {k: 'raised', at: A(52), from: 'flat'}, beats: b([[-30, 'handsOnHips', {expr: 'smug', d: 1}], [52, 'recoil', {expr: 'surprised', d: 5, ant: 0.2}], [96, 'armsWide', {expr: 'worried', d: 8}]])})); break;
    case 's02':                                               // landfills are full, the businessman (the harbour official) hands over the rent paper to the deckhand
      P.push(hero({p: QUAY_TALK_P, act: 'idle', view: 'front', bodyYaw: TALK_YAW, gaze: add(OFFICIAL_P, [0, 1.7, 0]), jump: A(40), brows: {k: 'worried', at: A(44)}, beats: b([[-8, 'armsCrossed', {expr: 'worried'}], [44, 'scratchHead', {expr: 'worried'}], [92, 'handOnChest', {expr: 'neutral'}], [128, 'neutral', {expr: 'worried'}], [160, 'chin', {expr: 'worried'}]])}));
      P.push(official({gaze: add(QUAY_TALK_P, [0, 1.4, 0]), bodyYaw: -TALK_YAW, ...walkIn(add(OFFICIAL_P, [1.4, 0, 0.5]), OFFICIAL_P, 0, 30), beats: b([[-8, 'neutral', {expr: 'neutral'}], [36, 'presentProp', {expr: 'smug'}], [84, 'pointAt', {expr: 'smirk'}], [124, 'armsCrossed', {expr: 'smug'}], [152, 'presentProp', {expr: 'smirk'}], [178, 'neutral', {expr: 'smug'}]])})); break;
    case 's03':                                               // loaded with Long Island trash by crane, sent south: Noodle waves the tug off
      P.push(hero({p: QUAY_NOODLE_P, act: 'idle', turn: -0.3, jump: [A(28), A(62)], brows: 'happy', beats: b([[-8, 'neutral', {expr: 'smug'}], [30, 'wave', {expr: 'happy'}], [66, 'thumbsUp', {expr: 'smug'}], [96, 'neutral', {expr: 'happy'}]])})); break;
    case 's04':                                               // open sea, storm gathering: "Easy, right?" then the rumour
      P.push(hero({p: DECK_NOODLE_S, act: 'idle', turn: 0.15, impact: A(wordF('s04', 'rumour') - SHOT_START.s04 + 2), fx: {k: 'sweatDrop', at: A(80), dur: 50}, brows: {k: 'worried', at: A(wordF('s04', 'rumour') - SHOT_START.s04)}, beats: b([[-8, 'thumbsUp', {expr: 'smug'}], [30, 'neutral', {expr: 'smug'}], [wordF('s04', 'rumour') - SHOT_START.s04, 'rubNeck', {expr: 'worried'}], [82, 'clutchHead', {expr: 'worried'}]])})); break;
    case 's05': {                                             // the official stamps NO twice; reporters + helicopters; Noodle watches from the deck
      const n0 = rel(wordF('s05', 'no', 0)), n1 = rel(wordF('s05', 'no', 1)), hf = rel(wordF('s05', 'helicopters'));
      P.push(official({view: 'front', bodyYaw: -TALK_YAW, gaze: lf < hf ? add(QUAY_TALK_P, [0, 1.4, 0]) : HELI_C, expr: 'neutral', impact: [A(n0), A(n1)], brows: {k: 'furrow', at: A(n0 - 4)}, beats: b([[-8, 'neutral', {expr: 'neutral'}], [n0 - 18, 'presentProp', {expr: 'neutral', d: 8}], [n0 - 2, 'handOnChest', {expr: 'smug', d: 4, ant: 0.15}], [n1 - 18, 'presentProp', {expr: 'neutral', d: 8}], [n1 - 2, 'handOnChest', {expr: 'smug', d: 4, ant: 0.15}], [Math.round((n1 + hf) / 2), 'pointAt', {expr: 'smug'}], [hf, 'stop', {expr: 'surprised'}], [hf + 40, 'armsCrossed', {expr: 'smirk'}], [hf + 74, 'handOnChest', {expr: 'smug'}], [hf + 104, 'neutral', {expr: 'smirk'}]])}));
      P.push(hero({p: QUAY_TALK_P, act: 'idle', bodyYaw: TALK_YAW, gaze: lf < hf ? add(OFFICIAL_P, [0, 1.4, 0]) : HELI_C, impact: [A(n0), A(n1)], jump: A(hf), fx: [{k: 'bang', at: A(n0), dur: 18}, {k: 'question', at: A(hf + 50), dur: 40}], beats: b([[-8, 'neutral', {expr: 'worried'}], [n0, 'recoil', {expr: 'surprised', d: 5}], [n1 + 6, 'scratchHead', {expr: 'worried'}], [hf + 6, 'coverMouth', {expr: 'surprised'}], [hf + 60, 'clutchHead', {expr: 'worried'}]])})); break;
    }
    case 's06': {                                             // "Six states. Three countries. Even Belize said no." the board ticks to 9
      const bz = rel(wordF('s06', 'belize'));
      P.push(hero({p: BOARD_NOODLE_S, act: 'idle', turn: 0.1, punch: SHOT_START.s06 + bz + 2, jump: A(rel(wordF('s06', 'states')) - 4), impact: [A(rel(wordF('s06', 'countries'))), A(bz + 2)], fx: {k: 'sweatDrop', at: A(bz + 10), dur: 40}, beats: b([[-8, 'neutral', {expr: 'worried'}], [rel(wordF('s06', 'states')), 'recoil', {expr: 'surprised', d: 5}], [rel(wordF('s06', 'countries')) + 6, 'clutchHead', {expr: 'worried'}], [bz + 4, 'slumped', {expr: 'tired', ease: 'smooth', d: 14}]])})); break;
    }
    case 's07': {                                             // ANALOGY: a house party door, a leaky trash bag, "Mind if I leave this on your couch?"
      S.analogy = true;
      const at = SHOT_START.s07, mind = wordF('s07', 'mind') - at, couch = wordF('s07', 'couch') - at;
      const NR: [number, number, number] = [0.18, -2.5, 0], CR: [number, number, number] = [0.35, -2.1, 0];
      const nr = {arms: NR, hands: 'fist' as const}, cr = {arms: CR, hands: 'fist' as const};
      const heroKeys: Beat[] = [[-8, 'neutral', {...nr, expr: 'happy'}], [34, 'leanIn', {expr: 'happy'}], [76, 'handOnChest', {expr: 'happy'}], [mind - 6, 'neutral', {...nr, expr: 'worried'}], [mind + 26, 'chin', {aL: NR, expr: 'worried'}], [couch + 2, 'neutral', {...nr, expr: 'worried'}]];
      const hostKeys: Beat[] = [[-8, 'neutral', {...cr, expr: 'smirk'}], [38, 'armsCrossed', {expr: 'smirk'}], [78, 'neutral', {...cr, expr: 'smirk'}], [mind - 12, 'handOnChest', {expr: 'neutral'}], [mind + 18, 'neutral', {...cr, expr: 'neutral'}], ...REACT.doubleTake(couch - 10, 1, [7, 11])];
      // the host's gaze: on Noodle, flicks away for the double take, snaps back
      const faceH: V3 = [PARTY_HERO[0], 1.6, PARTY_HERO[2]], away: V3 = [PARTY_HERO[0] + 2.4, 1.6, PARTY_HERO[2] + 1.2];
      const hf = f - at, hostGaze = hf >= couch - 10 && hf < couch - 3 ? away : faceH;
      P.push(hero({p: PARTY_HERO, act: 'idle', talk: hf >= mind - 2, gaze: add(partnerOf('s07'), [0, 0.1, 0]), bodyYaw: TALK_YAW, expr: 'worried', beats: beats(at, sorted(heroKeys))}));
      P.push(host({gaze: hostGaze, bodyYaw: -TALK_YAW, impact: at + couch - 2, fx: {k: 'redFace', at: at + couch + 4, dur: 40}, brows: {k: 'furrow', at: at + couch}, beats: beats(at, sorted(hostKeys))})); break;
    }
    case 's08': {                                             // five months, six thousand miles (route map), the garbage cooks in the sun (the cat watches from the pile)
      S.cat = true;
      const sun = rel(wordF('s08', 'garbage'));
      P.push(hero({p: add(SEA_O, [4.0, 0, -1.6]), act: 'idle', view: 'front', turn: -0.2, fx: [{k: 'sweatDrop', at: f - lf + sun + 10, dur: 60}], impact: A(sun + 6), beats: b([[-8, 'pointAt', {expr: 'neutral'}], [34, 'chin', {expr: 'worried'}], [Math.round((34 + sun) / 2), 'handOnChest', {expr: 'worried'}], [sun, 'rubNeck', {expr: 'tired'}], [sun + 44, 'slumped', {expr: 'tired', ease: 'smooth', d: 16}]])})); break;
    }
    case 's09':                                               // the souvenir T-shirt (povProp)
      P.push(hero({p: add(SEA_O, [3.2, 0, -0.9]), act: 'idle', turn: -0.15, jump: A(rel(wordF('s09', 'shirts')) - 6), brows: 'happy', punch: SHOT_START.s09 + rel(wordF('s09', 'shirts')), beats: b([[-8, 'neutral', {expr: 'neutral'}], ...REACT.grab(8, SHIRT_S).map(([t, p, o]) => [t, p, o] as Beat), [48, {look: 0.4}, {d: 8, expr: 'smug'}], [74, 'neutral', {expr: 'smug'}]])})); break;
    case 's10':                                               // Brooklyn: the trash goes into the incinerator
      P.push(hero({p: INCINERATOR_HERO, act: 'idle', turn: 0.35, ...walkIn(add(INCINERATOR_HERO, [-0.3, 0, 0.5]), add(INCINERATOR_HERO, [0.95, 0, 0.3]), 0, 28), impact: A(60), fx: {k: 'sweatDrop', at: A(62), dur: 30}, beats: b([[-8, 'armsCrossed', {expr: 'neutral'}], [34, 'rubNeck', {expr: 'worried'}], [62, 'handOnChest', {expr: 'worried'}]])})); break;
    case 's11': {                                             // Islip: the ash is buried "the exact landfill it left" = REVEAL (double take), then "nowhere"
      const ex = rel(wordF('s11', 'exact')), mi = rel(wordF('s11', 'miles')), nw = rel(wordF('s11', 'nowhere'));
      P.push(hero({p: LANDFILL_HERO, act: 'idle', turn: 0.2, punch: SHOT_START.s11 + ex + 10, jump: A(ex + 8), impact: A(nw), fx: [{k: 'shockLines', at: f - lf + ex + 14, dur: 30}, {k: 'bang', at: A(ex + 10), dur: 16}], beats: b([[-8, 'neutral', {expr: 'neutral'}], [ex - 56, 'chin', {expr: 'worried'}], ...REACT.doubleTake(ex - 8, 1, [8, 14]), [ex + 36, 'handsUp', {expr: 'surprised'}], [mi, 'facepalm', {expr: 'tired'}], [nw, 'slumped', {expr: 'tired', ease: 'smooth', d: 16}]])})); break;
    }
    case 's12': {                                             // "there is no away": a deliberate aside to the camera, the can flicked over the shoulder
      const th = rel(wordF('s12', 'throw'));
      P.push(hero({p: LANDFILL_HERO, act: 'idle', gaze: 'cam', jump: A(th - 4), brows: {k: 'skeptic', at: A(th + 40)}, beats: b([[-8, 'handOnChest', {expr: 'smug'}], [30, 'presentProp', {expr: 'neutral'}], [th - 6, 'pointUp', {expr: 'smug'}], [th + 22, 'armsWide', {expr: 'neutral'}], [th + 64, 'shrug', {expr: 'smug'}]])})); break;
    }
    default: {                                                // s13: back on the pile at the harbour = the s01 frame-1 pose (LOOP); the camera ends on s01's first key
      P.push(hero({p: TOP_H, act: 'idle', expr: 'smug', jump: A(30), beats: b([[-8, 'neutral', {expr: 'surprised'}], [34, 'recoil', {expr: 'surprised', d: 6}], [66, 'handsOnHips', {expr: 'smug', d: 14, ease: 'smooth'}]])}));
    }
  }
  // ---- EXTRAS (competitor review: their scenes always have people behind the leads). bg: true = no dialogue / ALIVE rules, culled far away;
  // each still acts on beats (pose snaps + held drift) and looks at something, so nobody is a statue.
  const ext = (who: string, p: V3, seed: number, keys: Beat[], gaze: PersonP['gaze'], rest: Partial<PersonP> = {}): PersonP =>
    ({who: who as any, ...EXTRA_FIT, p, view: 'front', seed, bg: true, act: 'idle', gaze, beats: b(keys), ...rest});
  const face = (q: V3, h = 1.55): V3 => [q[0], h, q[2]];
  if (f >= 0.5) {
    const H0 = HARBOUR_O, Hp = (x: number, z: number): V3 => [H0[0] + x, 0, H0[2] + z];
    if (s.name === 's02') {       // the dock workers behind the talk: one stacks crates, one coils a rope and watches the official
      P.push(ext(DOCKERS[0], Hp(-3.4, 1.15), 21, [[-8, 'crouch', {expr: 'tired'}], [46, 'neutral', {expr: 'neutral'}], [92, 'crouch', {expr: 'tired'}], [140, 'rubNeck', {expr: 'tired'}]], face(Hp(-4.7, 1.45), 0.4)));
      P.push(ext(DOCKERS[1], Hp(0.4, 1.55), 22, [[-8, 'handsOnHips', {expr: 'neutral'}], [60, 'scratchHead', {expr: 'worried'}], [120, 'armsCrossed', {expr: 'smirk'}]], face(OFFICIAL_P, 1.6)));
    } else if (s.name === 's03' && lf >= 38) {   // after the deck-level bag insert (first 1.25 s): a worker waves the barge off with the hero
      P.push(ext(DOCKERS[0], Hp(0.55, 0.95), 21, [[-8, 'neutral', {expr: 'neutral'}], [40, 'wave', {expr: 'happy'}], [86, 'handsOnHips', {expr: 'smug'}]], face(BAG_DROP_H, 0.6)));   // right of the hero, out of the deck-level insert
    } else if (s.name === 's05') {   // they watch the stamps, then the helicopters
      const hf = rel(wordF('s05', 'helicopters'));
      P.push(ext(DOCKERS[0], Hp(-3.4, 1.15), 21, [[-8, 'armsCrossed', {expr: 'neutral'}], [hf, 'pointUp', {expr: 'surprised'}], [hf + 50, 'handsOnHips', {expr: 'worried'}]], lf < hf ? face(OFFICIAL_P, 1.4) : HELI_C));
      P.push(ext(DOCKERS[1], Hp(0.4, 1.55), 22, [[-8, 'chin', {expr: 'neutral'}], [hf + 6, 'coverMouth', {expr: 'surprised'}], [hf + 60, 'scratchHead', {expr: 'worried'}]], lf < hf ? face(OFFICIAL_P, 1.4) : HELI_C));
    } else if (s.name === 's07') {   // party guests chatting behind the door gag; they turn to the hero on "couch"
      const couch = wordF('s07', 'couch') - SHOT_START.s07, see = lf >= couch - 10;
      const atHero = face(PARTY_HERO, 1.5), mid = face(add(PARTY_HERO, [0.43, 0, 0]), 1.5);
      // the reference face-off: the guests line both walls of the hall, chat with each other, then all turn to the hero on "couch"
      const keys: Beat[][] = [[[-8, 'pointAt', {expr: 'happy'}], [52, 'laughing', {expr: 'grin'}], [104, 'neutral', {expr: 'happy'}], [couch - 6, 'recoil', {expr: 'surprised'}]],
        [[-8, 'handOnChest', {expr: 'happy'}], [60, 'neutral', {expr: 'neutral'}], [couch - 8, 'handsUp', {expr: 'surprised'}]],
        [[-8, 'armsCrossed', {expr: 'smug'}], [40, 'laughing', {expr: 'grin'}], [90, 'chin', {expr: 'neutral'}], [couch - 4, 'coverMouth', {expr: 'surprised'}]],
        [[-8, 'handsOnHips', {expr: 'happy'}], [70, 'laughing', {expr: 'grin'}], [couch - 5, 'recoil', {expr: 'surprised'}]],
        [[-8, 'chin', {expr: 'neutral'}], [48, 'pointAt', {expr: 'happy'}], [100, 'armsCrossed', {expr: 'smirk'}], [couch - 7, 'coverMouth', {expr: 'surprised'}]],
        [[-8, 'neutral', {expr: 'happy'}], [56, 'wave', {expr: 'happy'}], [couch - 3, 'handsUp', {expr: 'surprised'}]]];
      HALL_GUESTS.forEach((q, i) => { const across = HALL_GUESTS[i % 2 ? i - 1 : i + 1];   // chat with the one across the runner
        P.push(ext(GUESTS[i], q, 31 + i, keys[i], see ? atHero : i < 2 ? mid : face(across, 1.5))); });
    } else if (s.name === 's11' || s.name === 's12') {   // the dog walker on the park path
      const w = parkWalk(f, SHOT_START.s11);
      P.push({who: WALKER, ...EXTRA_FIT, p: w.p, view: 'front', seed: 41, bg: true, act: 'walk', walkStyle: 'stride', lf: f - SHOT_START.s11, gaze: add(w.p, [w.dir[0] * 2, 0.4, w.dir[1] * 2]), expr: 'happy'});
    }
  }
  const mood = f >= 0.5 ? FACE_MOOD[s.name] : undefined;
  if (mood) for (const q of P) if (q.beats && (q.who === HERO || q.who === SIDE)) {
    const st = SHOT_START[s.name], tr = q.beats;
    const ft = faceTrack(WORDS, st, shotEnd(s.name), q.who === HERO ? mood[0] : mood[1]).map(([t, k, o]): Beat => [t + st - tr.at, k, o]);
    q.beats = {...tr, keys: mergeFaces(tr.keys, ft)};
  }
  if (f >= SHOT_START.s07) S.shifted = true;
  void TOP_S;
  autoListen(P);   // whoever stands near a talk: true character looks at them, nods after each phrase, glances away now and then
  autoGaze(P, Mt);
  return {people: P, carts: [], extra: [], cars: [], meters: Mt, things: {}, clock: 21 + f / 30 / 120, nStoryCars: 0, story: S};
}
void kitOf;

