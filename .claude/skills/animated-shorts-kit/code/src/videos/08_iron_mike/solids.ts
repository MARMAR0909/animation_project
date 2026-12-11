// Short #8 solids for the checkers: the two reused enclosed rooms (04 SetB pub, SetD interview room) = walls, ceiling slab, bar, back bar, table.
// One-shot small props (shot glasses, policy, card, jug, cat) are not listed. Every waiver needs a reason the user accepted.
import {SOLIDS as ALL04} from '../04_atm_glitch/solids';
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = (ALL04 as Box[]).filter((b) => b[6].startsWith('pub') || b[6].startsWith('police') || b[6] === 'steel table' || b[6] === 'filing cabinet');
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0 && !b[6].includes('ceiling'));
/** all 16 shots are indoors (pub s01-s15, interview room s16): the ROOF gate raycasts up from each */
export const INTERIOR_SHOTS: string[] = Array.from({length: 16}, (_, i) => 's' + String(i + 1).padStart(2, '0'));
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
