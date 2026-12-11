// ENGINE noxbit/environments: INDEX of every reusable 3D set (Reuse Days, CLAUDE.md s7.6). Pure data, no imports of video code.
// Use: `import {ENVIRONMENTS, envBounds} from '../../engine/noxbit/environments'` for the bounds / props, then import the component named in
// `source` (relative to src/videos) into your set.tsx and re-skin it. All coordinates are WORLD metres of the ORIGINAL layout (a reused set
// keeps its own pocket of the world; slide it with a <group position> and shift your layout.ts by the same offset).
// RULES when reusing (CLAUDE.md s4): a solid roof / ceiling is mandatory; sets marked `open: true` have NO front wall / ceiling and need one added.
export type EnvId = 'mint' | 'bank' | 'cabin' | 'atm' | 'pub' | 'penthouse' | 'interview' | 'factory' | 'hq' | 'gate' | 'dirt1904';
export type Env = {
  id: EnvId; name: string;
  source: string;                 // file (relative to src/videos) + exported component
  layout: string;                 // file whose constants hold the exact coordinates
  bounds: {x0: number; x1: number; back: number; front: number; h: number};   // inner box: x range, back / front z, ceiling height
  open?: boolean;                 // true = no front wall / ceiling (add them before using it for a shot)
  props: string[];                // reusable props that belong to the set (component names; file in `propsFile`)
  propsFile?: string;
  anchors: Record<string, [number, number, number]>;   // named spots (hero stand, counter, ...)
  look: string;                   // palette / mood in one line
};
export const ENVIRONMENTS: Record<EnvId, Env> = {
  mint: {id: 'mint', name: 'U.S. Mint hall', source: '03_dollar_coin/sets.tsx: MintHall', layout: '03_dollar_coin/layout.ts', open: true,
    bounds: {x0: -5.5, x1: 5.5, back: -59.5, front: -51.5, h: 4.4}, props: ['MintBox', 'MintBoxStack', 'MintSign'], propsFile: '03_dollar_coin/props.tsx',
    anchors: {hall_centre: [0, 0, -55.5]}, look: 'steel-grey hall, warm work lamps, stacked sealed boxes'},
  bank: {id: 'bank', name: 'Marble bank lobby + vault', source: '03_dollar_coin/sets.tsx: BankLobby', layout: '03_dollar_coin/layout.ts', open: true,
    bounds: {x0: 6.9, x1: 14.1, back: -21.8, front: -12.8, h: 3.8}, props: ['BankCounter'], propsFile: '03_dollar_coin/props.tsx',
    anchors: {counter: [10.5, 0, -19.0]}, look: 'marble, coffered ceiling, checker floor, brass vault door'},
  cabin: {id: 'cabin', name: 'Luxury first-class cabin (curved)', source: '03_dollar_coin/sets.tsx: FirstClassCabin (enclosed wrapper: 06_infinite_ticket/sets.tsx: Cabin)', layout: '03_dollar_coin/layout.ts',
    open: true, bounds: {x0: -15.3, x1: -8.7, back: -25.6, front: -17.6, h: 3.0}, props: ['SEAT_YAW 3/4 seats'], propsFile: '03_dollar_coin/layout.ts',
    anchors: {}, look: 'cream leather, warm cabin light, curved windows (06 Cabin adds a front wall behind the camera)'},
  atm: {id: 'atm', name: 'ATM vestibule + street', source: '04_atm_glitch/sets.tsx: SetA', layout: '04_atm_glitch/layout.ts',
    bounds: {x0: -37.5, x1: -28.5, back: 0, front: 17, h: 3.3}, props: ['Atm', 'BoothFurniture'], propsFile: '04_atm_glitch/props.tsx',
    anchors: {atm: [-33, 0, 0.33], hero: [-33, 0, 1.55], cash_tray: [-31.05, 0, 0.35]}, look: 'night street, cool booth light, painted sky dome'},
  pub: {id: 'pub', name: 'Pub / bar', source: '04_atm_glitch/sets.tsx: SetB', layout: '04_atm_glitch/layout.ts',
    bounds: {x0: -15.5, x1: -6.5, back: 0, front: 17, h: 4.3}, props: ['Barstool'], propsFile: '04_atm_glitch/props.tsx',
    anchors: {bar_top_z: [-11, 0.92, 3.2], clock: [-9.2, 2.95, 0.02]}, look: 'dark wood, amber pendants, taps along the back wall'},
  penthouse: {id: 'penthouse', name: 'Luxury penthouse', source: '04_atm_glitch/sets.tsx: SetC', layout: '04_atm_glitch/layout.ts',
    bounds: {x0: 6.5, x1: 15.5, back: 0, front: 17, h: 3.7}, props: ['sofa (SOFA_RY 0.55)', 'sideboard'], propsFile: '04_atm_glitch/layout.ts',
    anchors: {sofa: [9.4, 0, 5.0], table: [11.9, 0, 4.9], sideboard: [11.2, 0, 1.1]}, look: 'night skyline window, cream sofa, warm lamps (siren flag 0|1|2)'},
  interview: {id: 'interview', name: 'Police interview room', source: '04_atm_glitch/sets.tsx: SetD', layout: '04_atm_glitch/layout.ts',
    bounds: {x0: 28.5, x1: 37.5, back: 0, front: 17, h: 3.1}, props: ['steel table', 'one-way mirror', 'wall clock'], propsFile: '04_atm_glitch/layout.ts',
    anchors: {table: [33, 0, 4.4], mirror: [31.6, 1.75, 0.06], clock: [34.6, 2.3, 0]}, look: 'grey-green walls, cone lamp, acoustic ceiling'},
  factory: {id: 'factory', name: 'Factory floor (B-17 line) + roof', source: '05_fake_suburb/sets.tsx: Factory, FactoryShell, RoofShell', layout: '05_fake_suburb/layout.ts',
    bounds: {x0: 6, x1: 34, back: -14, front: 18, h: 9}, props: ['B17', 'RivetBench', 'Sparks', 'StatBoard3D'], propsFile: '05_fake_suburb/props.tsx',
    anchors: {hero: [23, 0, 9], board: [23.4, 0, 6.4], riveter: [19.25, 0, 5.75]}, look: 'steel trusses, amber lamps; FactoryShell goes inside <XRayCutaway>'},
  hq: {id: 'hq', name: 'Corporate HQ / executive office', source: '06_infinite_ticket/sets.tsx: AirlineHQ', layout: '06_infinite_ticket/layout.ts',
    bounds: {x0: 8.6, x1: 15.8, back: 2, front: 12, h: 3.8}, props: ['executive desk', 'filing cabinets', 'ticket counter (counter flag)'], propsFile: '06_infinite_ticket/chunk2.tsx',
    anchors: {desk: [12.2, 0, 6.0], counter_slide: [22.2, 0, 6.0]}, look: 'bank room reskinned: airfield windows, navy sign (flags counter | war | cold change the dressing)'},
  gate: {id: 'gate', name: 'Airport gate counter', source: '06_infinite_ticket/sets.tsx: AirlineHQ gate={true}', layout: '06_infinite_ticket/layout.ts',
    bounds: {x0: 28.6, x1: 35.8, back: 2, front: 12, h: 3.8}, props: ['GateKit', 'GatePasses', 'podium (GPOD)'], propsFile: '06_infinite_ticket/chunk3.tsx',
    anchors: {podium: [33, 0, 5.9], stand: [32.84, 0.66, 6.12]}, look: 'carpeted gate hall, GATE 4 sign, podium + pass stand'},
  dirt1904: {id: 'dirt1904', name: '1904 Dirt Track & Orchard', source: '07_olympic_marathon/set.tsx: SetBefore (Ground, Fence, Orchard, WaterStation, FinishBanner)', layout: '07_olympic_marathon/layout.ts',
    bounds: {x0: -22, x1: 22, back: -10, front: 11.4, h: 8}, props: ['PaceCar', 'PoisonBottle', 'BrandyFlask', 'EggBowl', 'RottenApples', 'WildDog', 'GoldMedal', 'Lawnmower'], propsFile: '07_olympic_marathon/props.tsx',
    anchors: {hero: [-0.6, 0, 7.4], table: [-5.2, 0, 5.9], finish_arch: [8.6, 0, 5.0]}, look: 'open exterior, bright sun, dirt track, wooden fence, apple orchard (no roof: outdoor set)'},
};
export const ENV_IDS = Object.keys(ENVIRONMENTS) as EnvId[];
/** STUDIO V3 Chunk 4: sets whose component takes `v3` (ProceduralMaterials walls / floors + VolumetricSunbeam shafts; table in noxbit/reuseSkins.tsx).
 *  ALWAYS pass `v3` when a NEW Short reuses one of these (`<BankLobby v3 />`, `<AirlineHQ gate v3 />`); omitted = the original flat look (old Shorts).
 *  Not retrofitted: factory (05, already a steel/X-ray set), dirt1904 (07, outdoor). There is no courtroom set yet. */
export const V3_READY: Partial<Record<EnvId, string>> = {
  bank: 'plaster walls + plank wainscot, plaster ceiling, plank bench; clerestory sunbeam (marble floor kept)',
  mint: 'limestone ashlar (brickWall tile 2.4), plaster ceiling, plank tables / crates, carpet runner; 2 side-window sunbeams (marble floor kept)',
  cabin: 'carpetPattern floor, plaster fuselage + ceiling, plank dado; 2 low window shafts (also 06 Cabin v3)',
  atm: 'cobblestone pavements, brickWall buildings, riveted booth walls + roofs; streetlamp cone',
  pub: 'plank floor + ceiling, brick walls, vertical-plank bar front (night set: no sunbeam)',
  penthouse: 'vertical walnut planks, plaster ceiling, carpet rug (night set: no sunbeam; marble floor kept)',
  interview: 'grey-green plaster walls, concrete floor, riveted door; cone-lamp shaft over the table',
  hq: 'office: plaster walls + plank wainscot, parquet floor, plaster ceiling, riveted cabinets, plank desk; 2 apron-window sunbeams (off when cold / war)',
  gate: 'AirlineHQ gate v3: cool plaster, riveted navy wainscot, navy carpet; window sunbeams unless cold',
};
/** inner-box centre + half sizes: use for camera PROPS entries and solids */
export const envBounds = (id: EnvId) => { const b = ENVIRONMENTS[id].bounds; return {centre: [(b.x0 + b.x1) / 2, b.h / 2, (b.back + b.front) / 2] as [number, number, number], half: [(b.x1 - b.x0) / 2, b.h / 2, (b.front - b.back) / 2] as [number, number, number]}; };


