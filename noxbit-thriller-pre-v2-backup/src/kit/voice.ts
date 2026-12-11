import type { Mouth } from '../characters/types';

// Word timings drive captions AND mouth shapes, so nothing is synced by hand.
// Make a timing file from a recorded voiceover with tools/transcribe.py, or a
// rough one from plain text with tools/fake_timing.py (for animatics).

export type Word = { word: string; start: number; end: number }; // seconds
export type Timing = { words: Word[] };

/** The word being spoken at time t (seconds), or null between words. */
export function wordAt(words: Word[], t: number): Word | null {
  for (const w of words) {
    if (t >= w.start && t < w.end) return w;
    if (w.start > t) break;
  }
  return null;
}

/**
 * Group words into short caption chunks (Shorts style): up to `max` words,
 * broken early at punctuation or a pause longer than `gap` seconds.
 */
export function chunks(words: Word[], max = 3, gap = 0.35): Word[][] {
  const out: Word[][] = [];
  let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    const punct = /[.,!?;:…]$/.test(w.word);
    const pause = next ? next.start - w.end > gap : true;
    if (cur.length >= max || punct || pause) {
      out.push(cur);
      cur = [];
    }
  });
  if (cur.length) out.push(cur);
  return out;
}

/**
 * Mouth shape at time t. Within a word, steps through its vowel sounds
 * (a/e/i → open or wide, o/u → o, m/b/p → closed). Between words: closed.
 * Combine with onTwos() timing so mouths change on twos like everything else.
 */
export function mouthAt(words: Word[], t: number): Mouth {
  const w = wordAt(words, t);
  if (!w) return 'closed';
  const letters = w.word.toLowerCase().replace(/[^a-z]/g, '');
  if (!letters) return 'closed';
  const shapes: Mouth[] = [];
  for (const ch of letters) {
    if ('ai'.includes(ch)) shapes.push('wide');
    else if ('e'.includes(ch)) shapes.push('open');
    else if ('ouw'.includes(ch)) shapes.push('o');
    else if ('mbp'.includes(ch)) shapes.push('closed');
  }
  if (!shapes.length) shapes.push('open');
  // collapse repeats so a long word doesn't flap
  const seq = shapes.filter((s, i) => i === 0 || s !== shapes[i - 1]);
  const p = (t - w.start) / Math.max(0.01, w.end - w.start);
  return seq[Math.min(seq.length - 1, Math.floor(p * seq.length))];
}

/** Offset every word (e.g. when a voice clip starts 1.5 s into a scene). */
export const shift = (words: Word[], by: number): Word[] =>
  words.map((w) => ({ ...w, start: w.start + by, end: w.end + by }));
