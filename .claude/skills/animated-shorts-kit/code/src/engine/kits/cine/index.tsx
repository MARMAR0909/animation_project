// ENGINE kits/cine: the four cinematic set kits of the locked look (Short #13+). Needs look.ts LOOK_PRESET = 'cinematic'.
//   set.tsx:   const K = CINE_KITS[kit]; <K.Set f={f} cam={cam} />
//   look.ts:   export const CINE = (shot, f) => CINE_KITS[kitOf(shot)].look();
//   layout.ts: stand the cast at K.spot (the lights are aimed there); takes.ts: camera azimuth K.az (+- ~30 deg) keeps the lens
//              inside the set; solids.ts: add K.solids (interiors bring their ceiling).
// kits/cine/data.ts holds the plain numbers (spot / az / solids) so staging and gates never load the 3D code.
import React from 'react';
import * as THREE from 'three';
import type {V3} from '../../core/clock';
import type {CineLook} from '../../render/cinematic/cine';
import {StreetSet, RoomSet, GoldSet, AlleySet} from './sets';
import {wetStreetNightLook, cosyInteriorLook, cosyTalkLook, autumnParkLook, backStreetNightLook} from './looks';
import {KIT_DATA, type KitId} from './data';
export {KIT_DATA, type KitId};
export {cosyTalkLook};

type SetProps = {f: number; cam: THREE.Vector3; /** cosyInterior: dialogue dressing (desk chair moved away) */ talk?: boolean; /** cosyInterior: the old fridge */ fridge?: boolean};
export type CineKit = (typeof KIT_DATA)[KitId] & {Set: React.FC<SetProps>; look: () => CineLook};
export const CINE_KITS: Record<KitId, CineKit> = {
  wetStreetNight: {...KIT_DATA.wetStreetNight, Set: ({f, cam}) => <StreetSet f={f} cam={cam} />, look: wetStreetNightLook},
  cosyInterior: {...KIT_DATA.cosyInterior, Set: (p) => <RoomSet {...p} />, look: cosyInteriorLook},
  autumnPark: {...KIT_DATA.autumnPark, Set: ({f, cam}) => <GoldSet f={f} cam={cam} />, look: autumnParkLook},
  backStreetNight: {...KIT_DATA.backStreetNight, Set: ({f, cam}) => <AlleySet f={f} cam={cam} />, look: backStreetNightLook},
};
export type {V3};
