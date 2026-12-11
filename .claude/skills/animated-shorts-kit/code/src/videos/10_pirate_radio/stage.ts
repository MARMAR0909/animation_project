// Short #10 staging: who / where per frame (pure function of `f`). s01-s08 are staged (Chunk 1); s09-s20 are placeholders on the real
// sets (Chunks 2-3). Cast: bureau (B.B.C. bureaucrat), dj (pirate radio DJ, headphones), admiral (Royal Navy).
import {TOTAL, shotAt} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {BUREAU, DJ, ADMIRAL, TEEN, COP_A, COP_B, FIT} from './cast';
import {BUREAU_P, QUOTA_VIEWER_P, DECK_DJ_P, DECK_ADMIRAL_P, CABIN_DJ_P, TEEN_P, DEMAND_BUREAU_P, DEMAND_ADMIRAL_P, OPS_ADMIRAL_P, CHART, FISH_P, COP_L_P, COP_R_P, NAVY, LOOP_CUT} from './layout';
import {BLUE_CAT, LIGHT_SHIFT, WORDS_REAL} from './timeline';
/** story frame of a spoken word */
const said = (w: string) => Math.round(WORDS_REAL.find((x) => x[0] === w)![1] * 30);
/** both arms up to the binoculars. [out, elbow, wrist, forward] */
const SPY: Partial<PersonP> = {held: 'binoculars', armR: [0.5, -1.55, 0, 1.75], armL: [0.5, -1.55, 0, 1.75]};
export {TOTAL, shotAt};
export type Loc = 'office' | 'sea' | 'cabin' | 'bedroom' | 'ops' | 'standoff' | 'void' | 'navy';
export type Story = {loc: Loc; thumb?: boolean; quota?: boolean; buoy?: boolean; analogy?: boolean; cat?: boolean; shifted?: boolean; demand?: boolean; warship?: boolean; party?: boolean; gunEl?: number};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; story: Story};

/** right arm with the stamp: raise 0..1 (0 = struck on the record, 1 = wound up). [out, elbow, wrist, forward] */
const slam = (raise: number): Partial<PersonP> => ({held: 'stamp', armR: [0.55 + 0.25 * raise, 0.1, 0, 1.8 + 0.7 * raise]});
const HIT = 17;
const bureau = (rest: Partial<PersonP>): PersonP => ({who: BUREAU, ...FIT, p: BUREAU_P, view: 'front', seed: 1, ...rest});
const dj = (rest: Partial<PersonP>): PersonP => ({who: DJ, ...FIT, p: DECK_DJ_P, view: 'front', seed: 2, ...rest});
const admiral = (rest: Partial<PersonP>): PersonP => ({who: ADMIRAL, ...FIT, p: DECK_ADMIRAL_P, view: 'front', dir: -1, seed: 3, ...rest});

/** frame 0, and the last frames of s20: one definition, so the loop lands on the identical picture */
const struck = (): PersonP => bureau({...slam(0.06), act: 'idle', expr: 'angry', brows: 'furrow', lf: 30, gaze: 'cam', clock: 0});
/** the deck party: dancing DJ, headphones bouncing on the beat */
const partying = (f: number, rest: Partial<PersonP>): PersonP => dj({act: 'bounce', expr: 'happy', brows: 'happy', gaze: 'cam', phonesHop: 0.055 * Math.abs(Math.sin(f * Math.PI / 12)), ...rest});
const ease = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [], Mt: MeterP[] = [], S: Story = {loc: 'sea'};
  if (f < 0.5) {                                   // frame 0: the stamp has just landed
    S.loc = 'office'; S.thumb = true;
    P.push(struck());
  } else switch (s.name) {
    case 's01':                                    // slams BANNED on the record (PUNCH.hook)
      S.loc = 'office';
      P.push(bureau({...seq(lf, [[0, 'idle', 'angry'], [44, 'idle', 'smug']]), ...slam(lf < HIT - 6 ? 1 : lf < HIT ? 1 - ((lf - HIT + 6) / 6) ** 2 : Math.min(0.6, (lf - HIT) * 0.04)), brows: 'furrow', punch: f - lf + HIT, gaze: 'cam'})); break;
    case 's02':                                    // over his shoulder: the under-1-hour-a-day quota board
      S.loc = 'office'; S.quota = true;
      P.push(bureau({p: QUOTA_VIEWER_P, view: 'back', act: 'idle', expr: 'smug', lf, gaze: undefined})); break;
    case 's03':                                    // the ship, wide on the swell; the new owner waves from the deck
      P.push(dj({act: 'wave', expr: 'happy', lf})); break;
    case 's04':                                    // the mast
      P.push(dj({act: 'present', expr: 'proud', lf})); break;
    case 's05':                                    // 3 miles offshore: the buoy
      S.buoy = true;
      P.push(dj({act: 'point', expr: 'smug', lf})); break;
    case 's06':                                    // international waters: party on deck above "NOT BRITAIN :)"
      P.push(dj({...seq(lf, [[0, 'present', 'happy'], [46, 'cheer', 'happy']]), jump: f - lf + 90, gaze: 'cam'})); break;
    case 's07': case 's08':                        // radio cabin
      S.loc = 'cabin';
      if (s.name === BLUE_CAT.shot) S.cat = true;
      P.push(dj({p: CABIN_DJ_P, ...(s.name === 's07' ? seq(lf, [[0, 'idle', 'worried'], [40, 'talk', 'happy']]) : seq(lf, [[0, 'talk', 'happy'], [64, 'cheer', 'proud']])), gaze: 'cam'})); break;
    case 's09':                                    // a teenager secretly tuned in, radio under the pillow
      S.loc = 'bedroom';
      P.push({who: TEEN, ...FIT, p: TEEN_P, view: 'front', seed: 4, ...seq(lf, [[0, 'idle', 'worried'], [40, 'idle', 'happy']]), brows: 'happy', gaze: lf < 40 ? 'cam' : [17.8, 0.6, 8.6]}); break;
    case 's10':                                    // "demanded military action": the light turns gunmetal
      S.loc = 'office'; S.demand = true;
      P.push(bureau({p: DEMAND_BUREAU_P, ...seq(lf, [[0, 'point', 'angry'], [said('military') - (f - lf), 'cheer', 'angry']]), brows: 'furrow', punch: said('military'), gaze: 'cam'}));
      P.push(admiral({p: DEMAND_ADMIRAL_P, act: 'idle', expr: 'worried', lf, dir: -1})); break;
    case 's11': {                                  // binoculars, then down to the chart
      S.loc = 'ops';
      const down = said('charts,') - (f - lf) - 8;
      P.push(admiral({p: OPS_ADMIRAL_P, dir: 1, brows: 'furrow', ...(lf < down
        ? {act: 'idle', expr: 'angry', lf, ...SPY, gaze: 'cam'}
        : {...seq(lf - down, [[0, 'present', 'angry']]), gaze: CHART.p})})); break;
    }
    case 's12': {                                  // determination -> "realized"
      S.loc = 'ops';
      const hit = said('realized') - (f - lf);
      P.push(admiral({p: OPS_ADMIRAL_P, dir: 1, ...seq(lf, [[0, 'idle', 'angry'], [hit, 'idle', 'surprised']]), brows: {k: 'raised', at: said('realized'), from: 'furrow'},
        gaze: lf < hit ? CHART.p : 'cam', ...(lf >= hit ? {punch: said('realized'), fx: {k: 'sweatDrop' as const, at: said('realized')}} : {})})); break;
    }
    case 's13':                                    // the brutal legal truth: wide-eyed
      S.loc = 'ops';
      P.push(admiral({p: OPS_ADMIRAL_P, dir: 1, act: 'panic', expr: 'surprised', brows: 'raised', lf, gaze: 'cam', fx: [{k: 'shockLines', at: f - lf + 4}, {k: 'sweatDrop', at: said('realized')}]})); break;
    case 's14':                                    // the warship vs the tiny ship, 100 yards out
      S.loc = 'standoff'; break;
    case 's15': {                                  // analogy: arrest a fish for having no passport
      S.loc = 'void'; S.analogy = true;
      const cop = {...FIT, view: 'front' as const, act: 'idle' as const, lf, gaze: FISH_P};
      P.push({who: COP_A, ...cop, p: COP_L_P, seed: 5, dir: -1, expr: 'worried', brows: 'furrow', held: 'cuffs', armR: [0.75, 0.5, 0, 0.7], fx: {k: 'question', at: said('fish')}});
      P.push({who: COP_B, ...cop, p: COP_R_P, seed: 6, dir: 1, expr: 'surprised', brows: 'skeptic', held: 'cuffs', armR: [0.75, 0.5, 0, 0.7], fx: {k: 'question', at: said('without')}}); break;
    }
    case 's16':                                    // unarmed ship, the navy holding off behind
      S.warship = true;
      P.push(dj({...seq(lf, [[0, 'wave', 'smug'], [34, 'cheer', 'happy']]), gaze: 'cam', punch: f - lf + 4})); break;
    case 's17': {                                  // on HIS side of the line: guns stand down, telescope snaps shut
      S.loc = 'navy';
      const snap = said('crisis.') - (f - lf), k = ease((lf - snap) / 4);
      S.gunEl = 0.48 - 0.6 * ease((lf - 4) / (snap - 4));
      const hold = [0.95 - 0.6 * k, -1.5 - 0.15 * k, 0, 1.05] as [number, number, number, number];
      P.push(admiral({p: NAVY.admiral, act: 'idle', expr: lf < snap ? 'worried' : 'angry', brows: lf < snap ? 'worried' : 'furrow', lf, gaze: 'cam',
        held: 'telescope', heldK: k, armR: hold, armL: hold, ...(lf >= snap ? {impact: f - lf + snap} : {})})); break;
    }
    case 's18':                                    // powerless against a rock party
      S.warship = true; S.party = true;
      P.push(partying(f, {...seq(lf, [[0, 'bounce', 'happy'], [said('rock') - (f - lf), 'cheer', 'happy']]), lf, jump: said('rock') - 4})); break;
    case 's19':                                    // the scoreboard
      S.warship = true; S.party = true;
      P.push(partying(f, {act: 'cheer', lf})); break;
    default:                                       // s20: whip off the party, land on frame 0
      if (f < LOOP_CUT) { S.warship = true; S.party = true; P.push(partying(f, {act: 'cheer', lf})); }
      else { S.loc = 'office'; S.thumb = true; P.push(struck()); }
  }
  if (f >= LIGHT_SHIFT.frame) S.shifted = true;
  autoGaze(P, Mt);
  return {people: P, carts: [], extra: [], cars: [], meters: Mt, things: {}, clock: 9 + f / 30 / 120, nStoryCars: 0, story: S};
}
