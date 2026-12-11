// One pose shape for every character, so scenes can drive any of them the
// same way. Fields a character doesn't have are ignored.

export type Mouth = 'closed' | 'open' | 'wide' | 'o' | 'crooked' | 'wavy';

export type Pose = {
  lean: number; // whole-body lean around the feet (radians)
  headTilt: number; // head rotation around the neck
  armL: number; // screen-left arm around the shoulder
  armR: number; // screen-right arm around the shoulder (the Archivist's lamp arm)
  pupils: number; // 0 = blank eyes (the default), 1 = pupils in. The eye rule.
  pupilSize: number; // pupil radius in SVG px when shown (small = fear)
  lids: number; // 0 = open, 1 = half-closed deadpan lids
  brows: number; // 0 = rest, 1 = raised (big reactions)
  mouth: Mouth;
  glint: number | null; // Archivist only: glasses glint offset, null = none
  lamp: number; // Archivist only: lamp brightness multiplier
};

export const neutral: Pose = {
  lean: 0, headTilt: 0, armL: 0, armR: 0,
  pupils: 0, pupilSize: 4.5, lids: 0, brows: 0, mouth: 'closed',
  glint: null, lamp: 1,
};

export const pose = (p: Partial<Pose>): Pose => ({ ...neutral, ...p });

/** Ready-made expressions; spread into a pose. */
export const EXPR = {
  neutral: { pupils: 0, lids: 0, brows: 0, mouth: 'closed' as Mouth },
  reveal: { pupils: 1, pupilSize: 4.5, lids: 0, brows: 1, mouth: 'o' as Mouth },
  deadpan: { pupils: 0, lids: 1, brows: 0, mouth: 'crooked' as Mouth },
  fear: { pupils: 1, pupilSize: 2, lids: 0, brows: 1, mouth: 'wavy' as Mouth },
  suspicious: { pupils: 1, pupilSize: 3.5, lids: 0.6, brows: 0, mouth: 'closed' as Mouth },
};
