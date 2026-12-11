// STORY set for Short #2: the reused grocery + downtown kits, the two new sets (bank lobby, first-class cabin) and the story props
// of the current frame (stage.ts `story`). Nothing here reads a clock: every pose is a parameter computed from the frame.
import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {useMats, Set, type Mats} from '../../engine/kits/grocery/store';
import {Town, StreetClock} from '../../engine/kits/downtown/town';
import {Car} from '../../engine/kits/downtown/street';
import {CoinStacks, CoinPile, BigCoin, MintBox, MintBoxStack, Flag, RewardsCard, Laptop, HandTruck, Statement, MintSign, Flute, CarGlass, ShadowCtx} from './props';
import {BankLobby, FirstClassCabin, HomeDen, MintHall} from './sets';
import {NO_SHADOW_SHOTS} from './look';
import {shotAt} from '../../engine/core/clock';
import {BOX_STACKS, DESK, DESK_TOP, LAPTOP, BOXD, BOXD_TOP, PAIR, PAIR_TOP, MINT, MINT_S, COIN_TABLE, COIN_TABLE_TOP, BK_BOX, BK_COINS, BK_PAPER, SEAT_L, SEAT_R, SEAT_YAW, TRAY_Y, CONSOLE_X, CONSOLE_Z} from './layout';
import {BANK_COINS, type Stage} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '03_dollar_coin/voice.wav', bed: null};
export const useSetData = () => useMats();
type P = {d: Mats; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};

const box = new THREE.BoxGeometry(1, 1, 1);
const Bx: React.FC<{m: THREE.Material; p: [number, number, number]; s: [number, number, number]}> = ({m, p, s}) => {
  const on = React.useContext(ShadowCtx);
  return <mesh geometry={box} material={m} position={p} scale={s} castShadow={on} receiveShadow={on} />;
};
/** small wooden table / stand of height h (top surface at y = h) */
const Stand: React.FC<{d: Mats; p: [number, number, number]; h: number; w: number; z: number}> = ({d, p, h, w, z}) => (
  <group position={p}>
    <Bx m={d.wood} p={[0, h - 0.025, 0]} s={[w, 0.05, z]} />
    {[-1, 1].map((a) => [-1, 1].map((b) => <Bx key={a + ':' + b} m={d.woodD} p={[a * (w / 2 - 0.04), (h - 0.05) / 2, b * (z / 2 - 0.04)]} s={[0.05, h - 0.05, 0.05]} />))}
  </group>
);
const ROOF_Y = 1.77;

export const SetBefore: React.FC<P> = ({d, f, st, tod}) => {
  const S = st.story;
  const stacks = S.stacks ?? 0;
  let left = stacks;
  const shadowsOn = !NO_SHADOW_SHOTS.includes(shotAt(f).name);   // s16: no cast / receive shadows anywhere (the sun light is switched off too, see look.ts LIGHT_FX)
  return (<ShadowCtx.Provider value={shadowsOn}>
    <Set m={d} f={f} /><Town tod={tod} /><StreetClock hours={st.clock} />
    {st.cars.map((c, i) => <React.Fragment key={i}><Car c={c} /><CarGlass p={c.p} ry={c.ry} col={c.col} /></React.Fragment>)}
    {/* ---- the hacker's den (home) ---- */}
    {S.home && <HomeDen />}
    {S.desk && <><Stand d={d} p={[DESK[0], 0, DESK[2]]} h={DESK_TOP} w={0.95} z={0.45} /><Laptop p={LAPTOP} s={1.15} page={S.laptop ?? 0} /></>}
    {stacks > 0 && BOX_STACKS.map(([x, z, nx, ny, nz], i) => {
      const n = nx * ny * nz, c = Math.max(0, Math.min(n, left)); left -= c;
      return c > 0 ? <MintBoxStack key={i} p={[x, 0, z]} nx={nx} ny={ny} nz={nz} count={c} seed={5 + i * 3} /> : null; })}
    {S.box && <><Stand d={d} p={[BOXD[0], 0, BOXD[2]]} h={BOXD_TOP} w={0.62} z={0.4} /><MintBox p={[BOXD[0], BOXD_TOP, BOXD[2]]} s={1.45} open={S.box.open} />
      {S.box.tag > 0 && <Flag p={[BOXD[0] - 0.02, BOXD_TOP + 0.34, BOXD[2] + 0.12]} s={2.2 * S.box.tag} text={S.box.text} fg={S.box.text === 'SEALED' ? '#b2391f' : '#2f8a53'} />}</>}
    {S.pair && <>
      <Stand d={d} p={[PAIR[0], 0, PAIR[2]]} h={PAIR_TOP} w={1.0} z={0.4} />
      {S.pair.card > 0 && <><Bx m={d.woodD} p={[PAIR[0] - 0.33, PAIR_TOP + 0.02, PAIR[2]]} s={[0.32, 0.04, 0.12]} />
        <RewardsCard p={[PAIR[0] - 0.33, PAIR_TOP + 0.04 + 0.16 * S.pair.card, PAIR[2]]} s={0.95 * S.pair.card} tilt={0.05} /></>}
      {S.pair.coin > 0 && <BigCoin p={[PAIR[0] + 0.33, PAIR_TOP + 0.03 + 0.14 * S.pair.coin, PAIR[2]]} s={1.15 * S.pair.coin} />}
    </>}
    {/* ---- U.S. Mint hall (own set, not the grocery store) ---- */}
    {S.mintHall && <MintHall />}
    {S.mint &&<MintSign p={MINT} s={MINT_S} banned={S.mint.banned} />}
    {S.coinTable && <><Stand d={d} p={COIN_TABLE} h={COIN_TABLE_TOP} w={0.9} z={0.5} />
      {S.coinTable.pop > 0 && <><CoinStacks p={[COIN_TABLE[0], COIN_TABLE_TOP, COIN_TABLE[2]]} cols={6} rows={3} n={16} s={S.coinTable.pop} seed={7} />
        <Flag p={[COIN_TABLE[0] + 0.5, COIN_TABLE_TOP + 0.22, COIN_TABLE[2] + 0.1]} s={2.0 * S.coinTable.pop} text="UNSOLD" fg="#b2391f" /></>}</>}
    {S.cargo !== undefined && (() => { const c = st.cars[S.cargo]; return (
      <group position={c.p} rotation={[0, c.ry ?? 0, 0]}>
        {[-0.62, 0.62].map((z) => <Bx key={z} m={d.woodD} p={[-0.35, ROOF_Y - 0.025, z]} s={[1.35, 0.05, 0.06]} />)}
        <Bx m={d.wood} p={[-0.35, ROOF_Y, 0]} s={[1.3, 0.03, 1.3]} />
        <MintBoxStack p={[-0.35, ROOF_Y + 0.015, 0]} nx={3} ny={3} nz={4} seed={31} />
        <Bx m={d.wood} p={[-1.76, 1.1, 0]} s={[0.5, 0.04, 1.1]} />
        <MintBoxStack p={[-1.76, 1.12, 0]} ry={Math.PI / 2} nx={1} ny={3} nz={3} seed={47} />
      </group>); })()}
    {S.truck && <HandTruck p={S.truck.p} spin={S.truck.spin} boxes={S.truck.boxes} s={1.1} />}
    {/* ---- bank lobby ---- */}
    {S.bank && <BankLobby />}
    {S.bankBox && <>
      <MintBox p={BK_BOX} s={1.5} open={S.bankBox.open} />
      <CoinPile p={BK_COINS} n={BANK_COINS} count={S.bankBox.coins} r={0.3} h={0.16} seed={21} />
    </>}
    {S.statement && <Statement p={BK_PAPER} s={1.35} paid={S.statement.paid} />}
    {/* ---- first-class cabin ---- */}
    {S.cabin && <FirstClassCabin />}
    {S.trays?.map((t, i) => { const sp = i ? SEAT_R : SEAT_L; return (
      <group key={'t' + i} position={[sp[0], 0, sp[2]]} rotation={[0, SEAT_YAW, 0]}><Flute p={[CONSOLE_X, TRAY_Y + 0.003, CONSOLE_Z + 0.2]} s={1.5} fill={t.fill} /></group>); })}
    {S.bigCoin && <BigCoin p={S.bigCoin.p} s={S.bigCoin.s} spin={S.bigCoin.spin} />}
    {/* ---- floating story cards ---- */}
    {S.card && S.card.s > 0.01 && <RewardsCard p={S.card.p} s={S.card.s} glint={S.card.glint} tilt={S.card.tilt} />}
    {S.flag?.map((q, i) => q.pop > 0.01 ? <Flag key={'f' + i} p={q.p} s={1.5 * q.pop} text={q.text} bg={q.bg} fg={q.fg} w={q.w} /> : null)}
  </ShadowCtx.Provider>);
};
export const SetAfter: React.FC<P> = () => null;
