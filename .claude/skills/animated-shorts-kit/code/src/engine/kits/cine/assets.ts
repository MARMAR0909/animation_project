// ENGINE kits/cine/assets: every file the four set kits use, in one list. render/cinematic/CineVideo loads ALL of it before the first frame
// is drawn (assets.ts usePreload), so a cut to another kit never meets a half-loaded set. sets.tsx takes its paths from here (PHM / KEN only
// accept listed ids); looks.ts HDRIs must be in HDRIS. A file used but not listed still blocks its frame, with a "not preloaded" warning.
import type {PBRSet} from '../../render/cinematic/WetGround';
const T = 'assets/textures/', M = 'assets/models/';
const ph = (id: string): PBRSet => ({color: `${T}${id}/${id}_diff_1k.jpg`, normal: `${T}${id}/${id}_nor_gl_1k.jpg`, rough: `${T}${id}/${id}_rough_1k.jpg`});
export const PBR = {
  ASPHALT: {color: T + 'Asphalt026C/Asphalt026C_1K-JPG_Color.jpg', normal: T + 'Asphalt026C/Asphalt026C_1K-JPG_NormalGL.jpg', rough: T + 'Asphalt026C/Asphalt026C_1K-JPG_Roughness.jpg'} as PBRSet,
  COBBLE: {color: T + 'PavingStones070/PavingStones070_1K-JPG_Color.jpg', normal: T + 'PavingStones070/PavingStones070_1K-JPG_NormalGL.jpg', rough: T + 'PavingStones070/PavingStones070_1K-JPG_Roughness.jpg', ao: T + 'PavingStones070/PavingStones070_1K-JPG_AmbientOcclusion.jpg'} as PBRSet,
  BRICK: ph('red_brick_03'), PLASTER: ph('plastered_wall_02'), WOODFLOOR: ph('wood_floor_worn'), PLANKS: ph('brown_planks_05'),
  GRASS: ph('leafy_grass'), ROOF_TILES: ph('clay_roof_tiles_02'), LEAF_GROUND: ph('dry_decay_leaves'),
};
const POLY = ['street_lamp_01', 'street_lamp_02', 'metal_trash_can', 'fire_hydrant', 'painted_wooden_bench', 'wooden_crate_01', 'planter_box_01', 'Barrel_01',
  'WoodenTable_01', 'book_encyclopedia_set_01', 'painted_wooden_chair_01', 'wooden_bookshelf_worn', 'ArmChair_01', 'ClassicNightstand_01', 'potted_plant_01', 'potted_plant_02',
  'hanging_picture_frame_01', 'hanging_picture_frame_03', 'shrub_02'] as const;
const KENNEY = ['city-kit-commercial/building-e', 'city-kit-commercial/building-h', 'city-kit-commercial/building-k'] as const;
export const PHM = (id: (typeof POLY)[number]) => `${M}polyhaven/${id}/${id}_1k.gltf`;
export const KEN = (id: (typeof KENNEY)[number]) => `${M}kenney/${id}.glb`;
export const HDRIS = {moon: 'assets/hdri/moonlit_golf_2k.hdr', sunset: 'assets/hdri/venice_sunset_2k.hdr'};
/** everything above, as paths under public/ */
export const KIT_ASSETS: string[] = [...Object.values(HDRIS), ...POLY.map(PHM), ...KENNEY.map(KEN), ...Object.values(PBR).flatMap((s) => Object.values(s) as string[])];
