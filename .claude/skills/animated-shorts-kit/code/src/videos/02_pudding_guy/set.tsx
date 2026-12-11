// STORY set: the reused grocery + downtown kits, and the story props of the current frame (stage.ts `story`).
import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {useMats, Set, Cart, type Mats} from '../../engine/kits/grocery/store';
import {Town, StreetClock} from '../../engine/kits/downtown/town';
import {Car} from '../../engine/kits/downtown/street';
import {CART_K} from '../../engine/chars/charparts';
import {PuddingCup, PuddingStack, PuddingTag, OfferSign, WallClock, DeadlineCalendar, BarcodeLabel, BarcodePile, VolunteerSign, GlobePlane, GoldCard, TaxForm} from './props';
import {TOWER, TABLE, TABLE_TOP, SIGN, SIGN_TOP, SIGN_S, RACK, RACK_Y, MID_TAG, TOP_TAG, TAG_S, ROOF_Y,
  HOUSE, HOUSE_MID, CLOCK_P, CAL_P, VTABLE, VTABLE_TOP, VSIGN, VSIGN_S, REG, TOTAL_TAG, GLOBE, CARD, ONE, FORM} from './layout';
import {SHELF_CUPS, type Stage} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '02_pudding_guy/voice.wav', bed: null};
export const useSetData = () => useMats();
type P = {d: Mats; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};

const box = new THREE.BoxGeometry(1, 1, 1);
const Bx: React.FC<{m: THREE.Material; p: [number, number, number]; s: [number, number, number]}> = ({m, p, s}) =>
  <mesh geometry={box} material={m} position={p} scale={s} castShadow receiveShadow />;
/** small wooden table / stand of height h (top surface at y = h) */
const Stand: React.FC<{d: Mats; p: [number, number, number]; h: number; w: number; z: number}> = ({d, p, h, w, z}) => (
  <group position={p}>
    <Bx m={d.wood} p={[0, h - 0.025, 0]} s={[w, 0.05, z]} />
    {[-1, 1].map((a) => [-1, 1].map((b) => <Bx key={a + ':' + b} m={d.woodD} p={[a * (w / 2 - 0.04), (h - 0.05) / 2, b * (z / 2 - 0.04)]} s={[0.05, h - 0.05, 0.05]} />))}
  </group>
);
/** the pudding display shelf. count = cups left (the top board empties first) */
const Rack: React.FC<{d: Mats; count: number}> = ({d, count}) => (
  <>
    <group position={RACK}>
      <Bx m={d.shelf} p={[0, 0.72, -0.17]} s={[1.3, 1.36, 0.03]} />
      {[-0.64, 0.64].map((x) => <Bx key={x} m={d.woodD} p={[x, 0.72, 0]} s={[0.05, 1.44, 0.38]} />)}
      {RACK_Y.map((y) => <Bx key={y} m={d.shelfBoard} p={[0, y - 0.02, 0]} s={[1.26, 0.04, 0.38]} />)}
    </group>
    {RACK_Y.map((y, i) => <PuddingStack key={i} p={[RACK[0], y, RACK[2] + 0.02]} nx={8} ny={2} nz={2} seed={11 + i * 5} lift={1.6} count={Math.max(0, Math.min(SHELF_CUPS, count - i * SHELF_CUPS))} />)}
    {/* soft fill from the front, so the cups on the boards are not lost in the shelf shade */}
    <pointLight position={[RACK[0] - 0.2, 1.05, RACK[2] + 0.95]} intensity={4.6} distance={3.2} decay={1.4} color={'#ffe6c4'} />
    <PuddingTag p={MID_TAG} s={TAG_S} text="25¢" />
    <PuddingTag p={TOP_TAG} s={1.1} text="25¢" />
  </>
);

export const SetBefore: React.FC<P> = ({d, f, st, tod}) => {
  const S = st.story;
  return (<>
    <Set m={d} f={f} /><Town tod={tod} /><StreetClock hours={st.clock} />
    {st.cars.map((c, i) => <Car key={i} c={c} />)}
    {st.carts.map((c, i) => <Cart key={i} m={d} c={c} f={f} />)}
    {S.heaps?.map((h) => { const c = st.carts[h.cart]; return (
      <group key={h.cart} position={c.p} rotation={[0, c.ry ?? 0, 0]} scale={(c.sc ?? 1) * CART_K}>
        <PuddingStack p={[0, 0.645, 0]} s={1.15} nx={3} ny={4} nz={2} taper={0.25} seed={23 + h.cart} count={h.count} />
      </group>); })}
    {S.tower && <><PuddingStack p={TOWER} nx={7} ny={13} nz={5} taper={0.2} />
      <PuddingTag p={[TOWER[0] - 0.17, 1.1, TOWER[2] + 0.26]} s={1.3} text="25¢" /></>}
    {S.cup && <><Stand d={d} p={TABLE} h={TABLE_TOP} w={0.62} z={0.3} /><PuddingCup p={S.cup} s={1.4} /></>}
    {S.sign && <><Stand d={d} p={SIGN} h={SIGN_TOP} w={0.62} z={0.36} /><OfferSign p={[SIGN[0], SIGN_TOP, SIGN[2]]} s={SIGN_S} flip={S.sign.flip} /></>}
    {S.rack && <Rack d={d} count={S.rack.count} />}
    {S.fly?.map((q) => <PuddingCup key={q.flavour} p={q.p} s={1.1} flavour={q.flavour} tilt={q.tilt} />)}
    {S.house && HOUSE.map(([x, y, z, nx, ny, nz], i) => <PuddingStack key={'h' + i} p={[x, y, z]} nx={nx} ny={ny} nz={nz} taper={y === 0 ? 0.18 : 0.1} seed={61 + i * 7} />)}
    {S.full && HOUSE_MID.map(([x, y, z, nx, ny, nz], i) => <PuddingStack key={'m' + i} p={[x, y, z]} nx={nx} ny={ny} nz={nz} taper={0.15} seed={131 + i * 9} />)}
    {S.wall && <><WallClock p={CLOCK_P} hours={S.wall.hours} /><DeadlineCalendar p={CAL_P} day={S.wall.day} /></>}
    {S.pile && <BarcodePile p={S.pile.p} r={S.pile.r} h={S.pile.h} n={S.pile.n} />}
    {S.labels?.map((q, i) => <BarcodeLabel key={'l' + i} p={q.p} rx={q.rx} ry={q.ry} rz={q.rz} />)}
    {S.volsign && <VolunteerSign p={VSIGN} s={VSIGN_S} />}
    {S.vtable && <><Stand d={d} p={VTABLE} h={VTABLE_TOP} w={1.5} z={0.4} />
      {[-0.5, 0, 0.5].map((x, i) => <BarcodePile key={x} p={[VTABLE[0] + x + 0.22, VTABLE_TOP, VTABLE[2] + 0.05]} n={28} r={0.13} h={0.05} seed={9 + i} />)}</>}
    {S.register && <>
      {/* cash drawer slides out of the kit's register, and the total pops up on top */}
      <Bx m={d.woodD} p={[REG[0], REG[1] + 0.045, REG[2] + 0.1 + 0.22 * S.register.drawer]} s={[0.42, 0.06, 0.24]} />
      {S.register.total > 0 && <><Bx m={d.brass} p={[TOTAL_TAG[0], TOTAL_TAG[1] - 0.03, TOTAL_TAG[2] - 0.02]} s={[0.025, 0.09, 0.012]} />
        <PuddingTag p={TOTAL_TAG} s={2.5 * S.register.total} text="$3,140" /></>}</>}
    {S.globe && <><Stand d={d} p={[GLOBE[0], 0, GLOBE[2]]} h={GLOBE[1]} w={0.56} z={0.46} />
      <GlobePlane p={GLOBE} spin={S.globe.spin} orbit={S.globe.orbit} />
      {S.globe.miles && <PuddingTag p={[GLOBE[0], 0.36, GLOBE[2] + 0.25]} s={1.9} text="1.25M MILES" />}</>}
    {S.card && <GoldCard p={S.card.p} s={S.card.s} glint={S.card.glint} tilt={S.card.tilt} />}
    {S.one && <><Stand d={d} p={[ONE[0], 0, ONE[2]]} h={ONE[1]} w={0.66} z={0.4} />
      <PuddingCup p={[ONE[0], ONE[1] + S.one.hop, ONE[2]]} s={2.3} />
      {S.one.pop > 0 && <PuddingTag p={[ONE[0], ONE[1] - 0.2, ONE[2] + 0.23]} s={1.7 * S.one.pop} text={S.one.text} />}
      <pointLight position={[ONE[0] - 0.3, 1.35, ONE[2] + 0.9]} intensity={2.4} distance={3} decay={1.4} color={'#ffe6c4'} /></>}
    {S.tax && <><Stand d={d} p={[FORM[0], 0, FORM[2]]} h={0.54} w={0.5} z={0.36} />
      <Bx m={d.woodD} p={[FORM[0], 0.62, FORM[2] - 0.05]} s={[0.1, 0.16, 0.06]} />
      <TaxForm p={FORM} s={0.8} tilt={0.75} stamp={S.tax.stamp} /></>}
    {S.cargo !== undefined && (() => { const c = st.cars[S.cargo]; return (
      <group position={c.p} rotation={[0, c.ry ?? 0, 0]}>
        {/* roof rack: two rails and a load of cups, plus a second load on the tail */}
        {[-0.62, 0.62].map((z) => <Bx key={z} m={d.woodD} p={[-0.35, ROOF_Y - 0.025, z]} s={[1.35, 0.05, 0.06]} />)}
        <Bx m={d.wood} p={[-0.35, ROOF_Y, 0]} s={[1.3, 0.03, 1.3]} />
        <PuddingStack p={[-0.35, ROOF_Y + 0.015, 0]} s={1.15} nx={7} ny={4} nz={7} taper={0.4} seed={31} />
        <Bx m={d.wood} p={[-1.76, 1.1, 0]} s={[0.5, 0.04, 1.1]} />
        <PuddingStack p={[-1.76, 1.12, 0]} s={1.15} nx={3} ny={3} nz={6} taper={0.25} seed={47} />
        <PuddingTag p={[-0.35, ROOF_Y + 0.04, 0.68]} s={1.8} text="25¢" />
      </group>); })()}
  </>);
};
export const SetAfter: React.FC<P> = () => null;
