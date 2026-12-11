// Flat paper scenes at the origin: the only solid the gates need is the cabin ceiling (s03-s05 are interiors).
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [[-4, 4, 2.2, 2.4, -1.0, -0.8, 'cabin ceiling']];
export const LOGIC_SOLIDS: Box[] = [];
export const INTERIOR_SHOTS = ['s03', 's04', 's05'];
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
