// Era palettes for reconstructions. The Archive itself is always navy.
// Amber (#F2A93B) is never in a palette: it is reserved for the one clue.

export type Era = '1970s' | '1950s' | 'modern' | 'unverified' | 'thriller';

export type Palette = {
  skyTop: string; skyBottom: string;
  far: string; mid: string; near: string;
  light: string; // lit windows, moon, paper labels
  wall: string; trim: string; floor: string;
};

export const PALETTES: Record<Era, Palette> = {
  '1970s': {
    skyTop: '#17120F', skyBottom: '#3A2B1F', far: '#4A3A2C', mid: '#2E271F', near: '#1F1A15',
    light: '#E2D6BC', wall: '#5A4A3A', trim: '#3E3226', floor: '#2A211A',
  },
  '1950s': {
    skyTop: '#101718', skyBottom: '#2B3A3A', far: '#3F5552', mid: '#2B3B39', near: '#1C2727',
    light: '#E8E0C8', wall: '#4F5F5A', trim: '#33403D', floor: '#222B2A',
  },
  modern: {
    skyTop: '#0E121D', skyBottom: '#232C3E', far: '#3A4660', mid: '#283149', near: '#1A2033',
    light: '#DCE3F0', wall: '#3C465E', trim: '#2A3247', floor: '#1E2436',
  },
  unverified: {
    skyTop: '#0B0910', skyBottom: '#1F1830', far: '#2A2338', mid: '#1E1829', near: '#15111D',
    light: '#CFC6D8', wall: '#2C2540', trim: '#1E1829', floor: '#120E1C',
  },
  // noxbit-thriller house palette: zero daylight. Silhouettes (near layer,
  // trim, floor) stay in #050811-#0B1220; the sky is a moonlit navy haze so
  // those silhouettes read; the only light is cold moonlight (desaturated
  // steel). Checked by tools/gates.mjs.
  thriller: {
    skyTop: '#0B1220', skyBottom: '#2A3A5C', far: '#1D2A45', mid: '#121B30', near: '#0B1220',
    light: '#C3CAD6', wall: '#1A2338', trim: '#0B1220', floor: '#080C16',
  },
};

export const CLUE = '#F2A93B';
