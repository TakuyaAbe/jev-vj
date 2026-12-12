import type { PaletteId } from '../types';

// Ordered performance sets. The first 20 positions also map to 1…0 and q…p.
const printFiles=[
  'quicklook','file_tags','airdrop','column_view','cat_zip',
  'paper_shadows','first_light','condensation','redlines','screen_eye',
  'ink_dog','hill_mark','floral_calendar','tea_box','misalign',
  'lake_book','spring_wrap','vessel','kanji_parts','group_dance',
];
const screenFiles=[
  'turntable_ui','last_train','sakura_inn','escape_btn','master_hina',
  'film_title','crease','spring_matte','spectral_flower','roto_bird',
  'braided_cord','celadon','spiral_stairs','wind_screen','metal_flower',
  'peach_print','mochi_print','line_beats','folded_zine','bass_press',
];
const studioFiles=[
  'meet_grid','meet_share','meet_react','meet_mute','meet_hands',
  'type_window','type_lens','darkroom','type_space','type_spec',
  'ff_glass','ff_ufo','ff_cat','ff_melt','ff_sea',
  'lr_silver','lr_sakura','lr_red','lr_leak','lr_negative',
];
const apps=['finder','ps','ai','id','figma','ae','blender','riso','meet','type','ff','lr'];
const pizzaFiles=apps.map(id=>'club_'+id);
const hinaFiles=apps.map(id=>'tiers_'+id);
const lampFiles=apps.map(id=>'lamps_'+id);
export const PACKS = new Map<string, string[]>([
  ['festival',['festival',...hinaFiles,...lampFiles]],
  ['hinaFiles',hinaFiles],
  ['lampFiles',lampFiles],
  ['club',['club',...studioFiles,...pizzaFiles]],
  ['studioFiles',studioFiles],
  ['pizzaFiles',pizzaFiles],
  ['files',['files',...printFiles,...screenFiles]],
  ['printFiles',printFiles],
  ['screenFiles',screenFiles],
  ['macvj', [
    'macvj', 'finder_depth', 'tidy_up', 'empty_trash', 'coedit', 'autolayout',
    'prototype_links', 'motion_keys', 'speed_graph', 'last_second',
  ]],
  ['nyuko', [
    'nyuko', 'layers128', 'marching_ants', 'transparency', 'layer_eyes', 'undo_history',
    'bezier', 'align_hina', 'blend256', 'wire_view', 'pathfinder',
    'overset', 'reflow', 'baseline', 'foldout', 'preflight',
  ]],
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
