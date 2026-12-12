import type { PaletteId } from '../types';

// Ordered performance sets. The first 20 positions also map to 1…0 and q…p.
export const PACKS = new Map<string, string[]>([
  ['encore', ['b30', 'c14', 'a02']],
  ['spring', [
    'tate_yoko', 'momo', 'typecase', 'ogi', 'hana_poem', 'kasane', 'register', 'kaiawase', 'fold', 'bonbori',
    'asymmetry', 'arare', 'hiragana', 'temari', 'ribbon_type', 'nagashi', 'moire', 'flipbook', 'halftone', 'colophon',
  ]],
  ['meme', Array.from({ length: 10 }, (_, i) => 'meme_' + String(i + 1).padStart(2, '0'))],
  ['depth', [
    'turbine', 'nautilus', 'koi', 'torii', 'cathedral', 'armillary', 'geode', 'expressway', 'luna', 'singularity',
  ]],
  ['tunnels', ['bonbori', 'turbine', 'nautilus', 'cathedral', 'expressway', 'torii', 'geode']],
]);

// Colours for silent auditions and the reel. During playback Jev chooses the palette.
const inks = new Map<string, PaletteId>([
  ['turbine', 'cold'], ['nautilus', 'cold'], ['cathedral', 'cold'], ['nagashi', 'cold'],
  ['meme_08', 'cold'], ['halftone', 'cold'], ['moire', 'cold'],
  ['singularity', 'warm'], ['armillary', 'warm'], ['koi', 'warm'], ['torii', 'warm'],
  ['meme_03', 'warm'], ['asymmetry', 'warm'], ['expressway', 'neon'], ['meme_10', 'neon'],
  ['geode', 'acid'],
]);

export function previewPalette(id: string): PaletteId {
  return inks.get(id) ?? 'hina';
}
