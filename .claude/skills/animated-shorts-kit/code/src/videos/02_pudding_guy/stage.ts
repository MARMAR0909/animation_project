// STORY staging: who / what is where per frame (old frame = real frame for identity timelines).
// All shots s01..s20 are staged.
// Every cue comes from the voice: T(shot, word) = real start time of that word (timeline.ts, generated from words.json).
import {TOTAL, shotAt, T, cl, ease, pop, SHOT_REAL, type V3} from '../../engine/core/clock';
import {CART_K} from '../../engine/chars/charparts';
import {autoGaze, carOn} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {BAKER, NURSE, BANKER} from './cast';
import {TABLE, TABLE_TOP, SIGN, RACK, RACK_Y, CLOCK_P, PILE, VTABLE, VTABLE_TOP, GLOBE, CARD, FORM} from './layout';
export {TOTAL, shotAt};

/** story props of the current frame (drawn by set.tsx) */
export type Story = {
  tower?: boolean;
  cup?: V3;                                   // the table + the cup on it (cup base position)
  sign?: {flip: number};
  rack?: {count: number};                     // cups left on the shelf, 0..RACK_FULL
  heaps?: {cart: number; count: number}[];    // pudding heaped in a cart, 0..HEAP_FULL
  fly?: {p: V3; tilt: number; flavour: number}[];
  cargo?: number;                             // car index that carries pudding
  house?: boolean;                            // stacks filling the workshop
  full?: boolean;                             // s12 only: extra stacks in the middle of the floor
  wall?: {hours: number; day: number};        // wall clock + deadline calendar
  pile?: {p: V3; r: number; h: number; n: number};   // heap of barcode labels
  labels?: {p: V3; rx: number; ry: number; rz: number}[];
  volsign?: boolean;
  vtable?: boolean;
  register?: {total: number; drawer: number}; // total flag scale 0..1, cash drawer 0..1
  globe?: {spin: number; orbit: number; miles: boolean};
  card?: {p: V3; s: number; glint: number; tilt: number};
  one?: {text: string; pop: number; hop: number};
  tax?: {stamp: number};
};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; story: Story};

/** cups per shelf board stack (nx 8, ny 2, nz 2) and per cart heap (nx 3, ny 4, nz 2, tapered) */
export const SHELF_CUPS = 32, RACK_FULL = SHELF_CUPS * 3, HEAP_FULL = 16;
const CART_SC = 1.2;
/** seconds after the start of `shot` at which `word` is spoken */
const cue = (shot: string, word: string) => T(shot, word) - SHOT_REAL[shot];
const fr = (shot: string, word: string) => Math.round(cue(shot, word) * 30);
const mix = (a: number, b: number, u: number) => a + (b - a) * u;

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, t = f / 30, P: PersonP[] = [], K: CarP[] = [], C: CartP[] = [], Mt: MeterP[] = [], story: Story = {};
  // two cars parked at the curb, behind the camera side of the sidewalk shots
  const parked = () => K.push({p: [6.75, 0, 9.45], ry: Math.PI, col: '#2f4f6a'}, {p: [-6.75, 0, 9.45], ry: Math.PI, col: '#a8443a'});
  switch (s.name) {
    case 's01':   // workshop: the hero beside the pudding tower
      story.tower = true;
      P.push({who: 'youngman', p: [11.8, 0, 0.55], ...seq(lf, [[0, 'idle', 'happy'], [fr('s01', '12,150'), 'present', 'proud']]), gaze: 'cam'});
      break;
    case 's02': { // he pushes a cup away on "eat"
      const eat = T('s02', 'eat'), u = ease((t - eat + 0.1) / 0.45);
      story.tower = true;
      story.cup = [mix(TABLE[0] - 0.13, TABLE[0] + 0.2, u), TABLE_TOP, TABLE[2] + 0.02];
      P.push({who: 'youngman', p: [11.8, 0, 0.65], ...seq(lf, [[0, 'idle', 'worried'], [fr('s02', 'want'), 'point', 'tired']]), gaze: t < eat + 0.25 ? [TABLE[0] + 0.3, 1, TABLE[2]] : 'cam'});
      break; }
    case 's03': { // walks the aisle with an empty cart, toward the camera
      const z = -5.9 + lf / 30 * 0.55;
      C.push({p: [0, 0, z], ry: -Math.PI / 2, sc: CART_SC, spin: -lf / 30 * 0.55 / 0.043});
      P.push({who: 'youngman', p: [0, 0, z - 0.5], act: 'push', expr: 'happy', view: 'front', hold: {p: [0, 0, z], ry: -Math.PI / 2, sc: CART_SC, id: 0}, gaze: 'cam'});
      break; }
    case 's04':
    case 's05': { // he spots the offer; the sign flips on "double"
      const dbl = T('s05', 'double'), flip = ease((t - (dbl - 0.3)) / 0.35), seen = fr('s04', 'offer');
      story.sign = {flip};
      const act = s.name === 's04' ? seq(lf, [[0, 'idle', 'neutral'], [seen - 4, 'point', 'surprised'], [seen + 16, 'idle', 'happy']])
        : seq(lf, [[0, 'idle', 'happy'], [Math.round((dbl - SHOT_REAL.s05) * 30), 'eureka', 'grin']]);
      P.push({who: 'youngman', p: [-0.68, 0, -1.4], ...act, gaze: [SIGN[0], 1.1, SIGN[2]]});
      break; }
    case 's06': { // wheels the cart up to the pudding shelf
      const u = ease(lf / 30 / 0.95), x = mix(-0.7, -0.2, u);
      story.rack = {count: RACK_FULL};
      C.push({p: [x, 0, -1.0], ry: 0, sc: CART_SC, spin: -(x + 0.7) / 0.043});
      P.push({who: 'youngman', p: [x - 0.5, 0, -1.0], act: u < 0.98 ? 'push' : 'idle', expr: t < T('s06', '25') ? 'surprised' : 'grin', view: 'side', dir: 1,
        hold: {p: [x, 0, -1.0], ry: 0, sc: CART_SC, id: 0, k: 1 - ease((lf / 30 - 0.95) / 0.3)}, gaze: [RACK[0], 0.7, RACK[2]]});
      break; }
    case 's07': { // the shelf empties into the cart: done just after "shelf"
      const a = SHOT_REAL.s07 + 0.1, b = T('s07', 'shelf') + 0.4, u = cl((t - a) / (b - a)), cart: V3 = [0.0, 0, -0.9];
      story.rack = {count: Math.round(RACK_FULL * (1 - u))};
      story.heaps = [{cart: 0, count: Math.round(HEAP_FULL * u)}];
      // cartoon magic: cups hop from the shelf into the basket
      story.fly = Array.from({length: 12}, (_, i) => {
        const v = (t - a - i * (b - a - 0.3) / 11) / 0.3; if (v <= 0 || v >= 1) return null;
        const from: V3 = [RACK[0] - 0.4 + (i % 5) * 0.2, RACK_Y[2 - Math.floor(i / 4)] + 0.1, RACK[2] + 0.2];
        return {p: [mix(from[0], cart[0] + (i % 3 - 1) * 0.1, v), mix(from[1], 0.74, v) + 0.35 * Math.sin(Math.PI * v), mix(from[2], cart[2], v)] as V3, tilt: v * 5 + i, flavour: i};
      }).filter((q): q is NonNullable<typeof q> => !!q);
      C.push({p: cart, ry: 0, sc: CART_SC});
      P.push({who: 'youngman', p: [-0.35, 0, -1.35], ...seq(lf, [[0, 'idle', 'happy'], [3, 'cheer', 'grin']]), gaze: 'cam'});
      break; }
    case 's08': { // three full carts at the storefront
      [-0.85, 0, 0.85].forEach((x) => C.push({p: [x, 0, 6.15], ry: -Math.PI / 2, sc: CART_SC}));
      story.heaps = [0, 1, 2].map((cart) => ({cart, count: HEAP_FULL}));
      P.push({who: 'youngman', p: [0, 0, 5.5], act: 'proud', expr: 'grin', gaze: 'cam'});
      break; }
    case 's09': { // the loaded car drives past the shop fronts (nose +x)
      const car = carOn([[0, -4.6, 10.4], [s.len, 3.4, 10.4]], lf, '#3c5456', 0, '#e8c878');   // muted slate teal
      // constant speed over the whole shot (pathAt eases the last segment)
      car.p = [mix(-4.6, 3.4, lf / s.len), 0, 10.4]; car.spin = (car.p[0] + 4.6) / 0.36;
      K.push(car); story.cargo = 0;
      break; }
    case 's10': { // both clerks stare; the hero grins behind his full cart; the shelf is bare
      story.rack = {count: 0};
      C.push({p: [0.68, 0, 0.4], ry: -Math.PI / 2, sc: CART_SC});
      story.heaps = [{cart: 0, count: HEAP_FULL}];
      const ask = fr('s10', 'You'), all = fr('s10', 'all'), hero: V3 = [0.68, 0, -0.1];
      P.push({who: 'goldman', p: [-0.62, 0, -0.65], ...seq(lf, [[0, 'idle', 'shock'], [ask, 'shrug', 'surprised']]), talk: lf >= ask && t < T('s10', 'it') + 0.15, gaze: [hero[0], 1, hero[2]]});
      P.push({who: BAKER, p: [-0.08, 0, -1.05], act: 'idle', expr: 'shock', gaze: [hero[0], 1, hero[2]]});
      P.push({who: 'youngman', p: hero, ...seq(lf, [[0, 'idle', 'smirk'], [all, 'proud', 'grin']]), gaze: 'cam'});
      break; }
    case 's11': { // onlookers whisper; on "lost" they decide he has lost it
      const lost = fr('s11', 'lost'), aisle: V3 = [1.6, 1, 0.6];
      P.push({who: 'woman', p: [-0.55, 0, -0.55], ...seq(lf, [[0, 'talk', 'worried'], [lost, 'shrug', 'surprised']]), talk: lf < lost, gaze: [0.1, 1, -0.75]});
      P.push({who: 'shopper2', p: [0.1, 0, -0.8], ...seq(lf, [[0, 'think', 'smirk'], [lost, 'shrug', 'worried']]), gaze: [-0.55, 1, -0.55]});
      P.push({who: 'kid', p: [0.55, 0, -0.25], ...seq(lf, [[0, 'idle', 'surprised'], [lost - 4, 'point', 'shock']]), gaze: lf < lost ? aisle : 'cam'});
      break; }
    case 's12': // stacks fill the room (no people: the pan is about the pudding)
      story.house = story.full = true;
      break;
    case 's13': { // clock + calendar on "deadline"; then buried in labels
      const due = T('s13', 'deadline'), and = fr('s13', 'and'), lab = T('s13', 'labels');
      story.house = true;
      // the hands race round once the deadline is named
      story.wall = {hours: 9 + (t - SHOT_REAL.s13) * 0.4 + Math.max(0, t - due + 0.2) * 3.2, day: t < T('s13', 'close') ? 0 : 1};
      story.pile = {p: PILE, r: 0.62, h: 0.52, n: 750};
      // loose labels keep raining down
      story.labels = Array.from({length: 16}, (_, i) => {
        const v = ((t * 0.55 + i * 0.137) % 1), a = i * 2.4;
        return {p: [PILE[0] + Math.cos(a) * (0.35 + (i % 3) * 0.14), 1.75 - v * 1.55, PILE[2] + Math.sin(a) * 0.3 - 0.1] as V3, rx: v * 5 + i, ry: i, rz: v * 3};
      }).filter(() => t > lab - 1.2);
      P.push({who: 'youngman', p: [PILE[0], 0, PILE[2] - 0.12], ...seq(lf, [[0, 'idle', 'worried'], [fr('s13', 'deadline'), 'think', 'worried'], [and, 'tired', 'tired']]),
        sweat: lf >= and, gaze: t < due - 0.3 || lf >= and ? 'cam' : [CLOCK_P[0], CLOCK_P[1], CLOCK_P[2]]});
      break; }
    case 's14': { // hero meets the volunteers under their sign
      const sal = fr('s14', 'Salvation'), deal = fr('s14', 'deal');
      story.volsign = true;
      parked();
      P.push({who: 'preacher', p: [-0.92, 0, 6.35], ...seq(lf, [[0, 'idle', 'neutral'], [deal, 'think', 'neutral']]), gaze: [0.75, 1, 6.45]});
      P.push({who: NURSE, p: [-0.42, 0, 6.35], ...seq(lf, [[0, 'idle', 'happy'], [sal, 'wave', 'happy']]), gaze: 'cam'});
      P.push({who: 'grandma', p: [0.08, 0, 6.35], act: 'idle', expr: 'happy', gaze: [0.75, 1, 6.45]});
      P.push({who: 'youngman', p: [0.72, 0, 6.45], ...seq(lf, [[0, 'idle', 'happy'], [sal, 'present', 'happy'], [deal, 'eureka', 'grin']]), gaze: [-0.4, 1, 6.35]});
      break; }
    case 's15': { // volunteers peel; a cup passes to them on "keep"
      const peel = T('s15', 'peel'), keep = T('s15', 'keep'), xs = [11.55, 12.05, 12.55];
      story.house = true;
      story.vtable = true;
      story.fly = [];
      story.labels = [];
      xs.forEach((x, i) => {
        // each cup is turned in the hands; its label lifts off and drops onto the table
        const v = ((t - peel + 0.45 - i * 0.2) / 0.9) % 1, on = t > peel - 0.45 + i * 0.2;
        story.fly!.push({p: [x - 0.02, VTABLE_TOP + 0.02 + 0.035 * Math.abs(Math.sin(t * 7 + i * 2)), VTABLE[2] + 0.04], tilt: 0.18 * Math.sin(t * 9 + i), flavour: i});
        if (on) story.labels!.push({p: [x + v * 0.24, VTABLE_TOP + 0.19 + 0.22 * Math.sin(Math.PI * v) - 0.17 * v, VTABLE[2] + 0.11], rx: -v * 1.5, ry: 0, rz: v * 2.2});
      });
      const u = ease((t - keep + 0.1) / 0.55);   // the pudding slides over from the hero to grandma
      if (t > keep - 0.45) story.fly.push({p: [mix(13.0, 12.74, u), mix(0.62, VTABLE_TOP, u) + 0.28 * Math.sin(Math.PI * u), mix(0.36, VTABLE[2] + 0.1, u)], tilt: u * Math.PI * 2, flavour: 3});
      P.push({who: 'preacher', p: [xs[0], 0, -0.3], act: 'push', expr: 'neutral', view: 'front', gaze: [xs[0], 0.6, 0.5]});
      P.push({who: NURSE, p: [xs[1], 0, -0.3], act: 'push', expr: 'happy', view: 'front', gaze: t < keep ? [xs[1], 0.6, 0.5] : 'cam'});
      P.push({who: 'grandma', p: [xs[2], 0, -0.3], act: 'push', expr: t < keep ? 'happy' : 'grin', view: 'front', gaze: t < keep ? [xs[2], 0.6, 0.5] : [13.1, 1, 0.2]});
      P.push({who: 'youngman', p: [13.14, 0, 0.18], ...seq(lf, [[0, 'idle', 'happy'], [fr('s15', 'you') , 'present', 'grin']]), gaze: [12.4, 0.9, -0.2]});
      break; }
    case 's16': { // handshake on "yes": both hands meet on one grip point
      const yes = T('s16', 'yes'), k = ease((t - yes + 0.55) / 0.4), shake = t > yes ? Math.sin((t - yes) * 18) * 0.035 : 0;
      const sc = 0.9 + shake, grip = {p: [12.15 + 0.3 * sc * CART_K, 0, 0.2] as V3, ry: 0, sc, k};
      story.house = true;
      P.push({who: 'preacher', p: [11.8, 0, 0.2], act: 'idle', expr: t < yes ? 'neutral' : 'happy', view: 'side', dir: 1, hold: grip, gaze: [12.5, 1, 0.2]});
      P.push({who: 'youngman', p: [12.52, 0, 0.2], act: 'idle', expr: t < yes ? 'happy' : 'grin', view: 'side', dir: -1, hold: grip, gaze: [11.8, 1, 0.2]});
      break; }
    case 's17': { // the register rings up the total on "$3,140"
      const ring = T('s17', '3,140');
      story.register = {total: t < ring - 0.05 ? 0 : pop((t - ring + 0.05) / 0.3), drawer: ease((t - ring) / 0.2)};
      break; }
    case 's18': { // the plane circles the globe; pull back to the gold card
      const circle = T('s18', 'circle'), plus = T('s18', 'plus'), rt = t - SHOT_REAL.s18;
      story.globe = {spin: rt * 0.7, orbit: 0.1 + rt * 0.28 + Math.max(0, t - circle) * 0.35, miles: t >= T('s18', '1.25')};
      const u = ease((t - plus + 0.1) / 0.5);
      if (u > 0) story.card = {p: [CARD[0], mix(0.45, CARD[1], u), CARD[2]], s: 0.4 + 0.8 * u, glint: cl((t - T('s18', 'status')) / 0.7), tilt: 0.06 * Math.sin(t * 2.4)};
      parked();
      P.push({who: 'youngman', p: [-0.78, 0, 6.5], ...seq(lf, [[0, 'idle', 'surprised'], [fr('s18', 'reward'), 'present', 'grin'], [fr('s18', 'plus'), 'eureka', 'grin'], [fr('s18', 'for'), 'proud', 'proud']]),
        gaze: t < plus ? [GLOBE[0], 1.2, GLOBE[2]] : 'cam'});
      break; }
    case 's19': { // one cup: 25 cents buys about 100 miles
      const hundred = T('s19', '100'), cup = T('s19', '25-cent');
      story.one = {text: t < hundred - 0.05 ? '25¢' : '≈100 MILES', pop: t < cup - 0.05 ? 0 : t < hundred - 0.05 ? pop((t - cup + 0.05) / 0.3) : pop((t - hundred + 0.05) / 0.3),
        hop: 0.07 * Math.sin(Math.PI * cl((t - hundred) / 0.35))};
      break; }
    case 's20': { // the banker stamps the tax form on "taxes"; the hero winks
      const hit = T('s20', 'taxes');
      // the stamp comes down just before the word, then leaves the frame; the red mark stays
      story.tax = {stamp: t < hit - 0.3 ? -1 : cl(0.5 + (t - hit) / 0.55, 0, 1)};
      parked();
      P.push({who: BANKER, p: [-0.34, 0, 6.12], ...seq(lf, [[0, 'idle', 'neutral'], [fr('s20', 'taxes') - 8, 'point', 'smirk'], [fr('s20', 'taxes') + 9, 'idle', 'smug']]), gaze: t < hit + 0.3 ? [FORM[0], 0.8, FORM[2]] : 'cam'});
      P.push({who: 'youngman', p: [0.52, 0, 6.2], ...seq(lf, [[0, 'idle', 'happy'], [fr('s20', 'taxes') + 7, 'wink', 'wink']]), gaze: 'cam'});
      break; }
  }
  autoGaze(P, Mt);
  return {people: P, carts: C, extra: [], cars: K, meters: Mt, things: {}, clock: 9 + f / 30 / 120, nStoryCars: K.length, story};
}
