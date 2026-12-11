// ENGINE kits/cine/data: plain numbers of the cinematic set kits (no 3D imports: safe for stage / takes / solids / gates).
import type {V3} from '../../core/clock';
import {ROOM, ROOM_O, HERO1_P, HERO2_P, HERO3_FROM, ALLEY_O, FACADE_N, FACADE_S} from './layout';

export type KitId = 'wetStreetNight' | 'cosyInterior' | 'autumnPark' | 'backStreetNight';
type Box = [number, number, number, number, number, number, string];
const [rx, , rz] = ROOM_O, hw = ROOM.w / 2, back = rz - ROOM.d / 2, front = rz + ROOM.front, t = 0.2;
export const KIT_DATA: Record<KitId, {/** hero feet position the kit is lit for */ spot: V3; /** camera azimuth (deg from +z) that looks the right way */ az: number; interior: boolean; solids: Box[]}> = {
  wetStreetNight: {spot: HERO1_P, az: -70, interior: false, solids: [[-34, 54, 0, 12, FACADE_N, FACADE_N + 8, 'bldg north'], [-34, 54, 0, 12, FACADE_S - 8, FACADE_S, 'bldg south']]},
  cosyInterior: {spot: [HERO2_P[0] - 0.9, 0.013, HERO2_P[2] + 0.9], az: 12, interior: true, solids: [
    [rx - hw - t, rx - hw, 0, ROOM.h, back, front, 'wall left'], [rx + hw, rx + hw + t, 0, ROOM.h, back, front, 'wall right'],
    [rx - hw, rx + hw, 0, ROOM.h, back - t, back, 'wall back'], [rx - hw, rx + hw, 0, ROOM.h, front, front + t, 'wall front'],
    [rx - hw, rx + hw, ROOM.h, ROOM.h + t, back, front, 'ceiling']]},
  autumnPark: {spot: HERO3_FROM, az: 8, interior: false, solids: []},
  backStreetNight: {spot: [ALLEY_O[0] + 0.6, 0, ALLEY_O[2] - 3], az: -15, interior: false, solids: [
    [ALLEY_O[0] - 10.5, ALLEY_O[0] - 4.5, 0, 8, ALLEY_O[2] - 30, ALLEY_O[2] + 10, 'bldg left'], [ALLEY_O[0] + 4.5, ALLEY_O[0] + 10.5, 0, 9, ALLEY_O[2] - 30, ALLEY_O[2] + 10, 'bldg right']]},
};
