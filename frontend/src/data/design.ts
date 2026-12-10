export interface CoverDesign {
  id: string;
  name: string;
  /** CSS background for the cover face. */
  css: string;
  /** Ink colour used for the embossed title on the cover. */
  ink: string;
  /** Accent colour for the label patch. */
  accent: string;
  texture?: 'linen' | 'grain' | 'none';
}

export const COVERS: CoverDesign[] = [
  {
    id: 'olive-linen',
    name: 'Olive Linen',
    css: 'linear-gradient(145deg, #7d8268 0%, #616853 60%, #4c5342 100%)',
    ink: '#f4efe2',
    accent: '#d9cdb4',
    texture: 'linen',
  },
  {
    id: 'terracotta',
    name: 'Terracotta',
    css: 'linear-gradient(150deg, #b58068 0%, #96624d 55%, #7a4d3b 100%)',
    ink: '#fdf6ec',
    accent: '#f0dccb',
    texture: 'grain',
  },
  {
    id: 'ink-navy',
    name: 'Ink Navy',
    css: 'linear-gradient(150deg, #4c566b 0%, #3a4255 55%, #2c3343 100%)',
    ink: '#f2eee6',
    accent: '#c8c3b6',
    texture: 'linen',
  },
  {
    id: 'dusty-rose',
    name: 'Dusty Rose',
    css: 'linear-gradient(150deg, #cca396 0%, #b7877a 55%, #9d6f63 100%)',
    ink: '#fdf7f1',
    accent: '#f4e3d9',
    texture: 'grain',
  },
  {
    id: 'ochre',
    name: 'Ochre',
    css: 'linear-gradient(150deg, #c9a166 0%, #ab8449 55%, #8e6c38 100%)',
    ink: '#fdf8ee',
    accent: '#f6e7c9',
    texture: 'linen',
  },
  {
    id: 'forest',
    name: 'Forest',
    css: 'linear-gradient(150deg, #566a5a 0%, #3f5145 55%, #2f3d34 100%)',
    ink: '#f1ede2',
    accent: '#cdd6c6',
    texture: 'grain',
  },
  {
    id: 'plum',
    name: 'Plum',
    css: 'linear-gradient(150deg, #6d545f 0%, #553f49 55%, #43313a 100%)',
    ink: '#f7f0ec',
    accent: '#e2cbd1',
    texture: 'linen',
  },
  {
    id: 'sand-cloth',
    name: 'Sand Cloth',
    css: 'linear-gradient(150deg, #dfd2bd 0%, #c9b9a0 55%, #b3a189 100%)',
    ink: '#4a4034',
    accent: '#7c6a54',
    texture: 'linen',
  },
  {
    id: 'slate',
    name: 'River Slate',
    css: 'linear-gradient(150deg, #8b9297 0%, #6f7a80 55%, #59656b 100%)',
    ink: '#f6f3ee',
    accent: '#dfe3e2',
    texture: 'grain',
  },
  {
    id: 'butter',
    name: 'Butter Paper',
    css: 'linear-gradient(150deg, #f0e2b8 0%, #dfcb95 55%, #c9b47c 100%)',
    ink: '#4b4231',
    accent: '#8a7a56',
    texture: 'grain',
  },
];

export function getCover(id: string): CoverDesign {
  return COVERS.find((c) => c.id === id) ?? COVERS[0];
}

export interface ThemeDesign {
  id: string;
  name: string;
  paper: string;
  ink: string;
  ruling: string;
  accent: string;
  defaultBackground: 'lined' | 'dotted' | 'grid' | 'blank' | 'graph';
  defaultFont: string;
}

export const THEMES: ThemeDesign[] = [
  {
    id: 'morning-milk',
    name: 'Morning Milk',
    paper: '#FBF8F2',
    ink: '#40372F',
    ruling: 'rgba(139,125,110,0.2)',
    accent: '#80664F',
    defaultBackground: 'lined',
    defaultFont: 'Caveat',
  },
  {
    id: 'rose-letter',
    name: 'Rose Letter',
    paper: '#FCF6F1',
    ink: '#4A3B33',
    ruling: 'rgba(195,154,136,0.34)',
    accent: '#B7877A',
    defaultBackground: 'lined',
    defaultFont: 'Kalam',
  },
  {
    id: 'sage-field',
    name: 'Sage Field',
    paper: '#F8F7EF',
    ink: '#3C4237',
    ruling: 'rgba(118,129,106,0.24)',
    accent: '#76816A',
    defaultBackground: 'dotted',
    defaultFont: 'Patrick Hand',
  },
  {
    id: 'cream-grid',
    name: 'Cream Grid',
    paper: '#FBF7EC',
    ink: '#413A31',
    ruling: 'rgba(139,125,110,0.18)',
    accent: '#9C8A6E',
    defaultBackground: 'grid',
    defaultFont: 'Architects Daughter',
  },
  {
    id: 'midnight-ink',
    name: 'Midnight Ink',
    paper: '#F4F1EA',
    ink: '#2E2A26',
    ruling: 'rgba(64,55,47,0.16)',
    accent: '#4C566B',
    defaultBackground: 'blank',
    defaultFont: 'Shadows Into Light',
  },
];

export function getTheme(id: string): ThemeDesign {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export interface HandwritingFont {
  id: string;
  family: string;
  label: string;
  category: string;
  size: string;
}

export const HANDWRITING_FONTS: HandwritingFont[] = [
  { id: 'caveat', family: 'Caveat', label: 'Caveat', category: 'Natural handwriting', size: '24px' },
  { id: 'patrick-hand', family: 'Patrick Hand', label: 'Patrick Hand', category: 'Neat handwriting', size: '21px' },
  { id: 'kalam', family: 'Kalam', label: 'Kalam', category: 'Vintage handwriting', size: '20px' },
  {
    id: 'architects-daughter',
    family: 'Architects Daughter',
    label: 'Architects Daughter',
    category: 'Minimal handwriting',
    size: '20px',
  },
  { id: 'indie-flower', family: 'Indie Flower', label: 'Indie Flower', category: 'Casual handwriting', size: '21px' },
  {
    id: 'shadows-into-light',
    family: 'Shadows Into Light',
    label: 'Shadows Into Light',
    category: 'Cursive',
    size: '23px',
  },
  { id: 'permanent-marker', family: 'Permanent Marker', label: 'Permanent Marker', category: 'Marker', size: '19px' },
  { id: 'la-belle-aurore', family: 'La Belle Aurore', label: 'La Belle Aurore', category: 'Calligraphy', size: '23px' },
  { id: 'lora', family: 'Lora', label: 'Lora', category: 'Printed serif', size: '19px' },
  { id: 'dm-sans', family: 'DM Sans', label: 'DM Sans', category: 'Printed sans', size: '17px' },
];

export function getFont(family: string): HandwritingFont {
  return HANDWRITING_FONTS.find((f) => f.family === family) ?? HANDWRITING_FONTS[0];
}

export const INK_COLORS = [
  '#332C26',
  '#5B4A3C',
  '#80664F',
  '#76816A',
  '#4C566B',
  '#9D6F63',
  '#B7877A',
  '#C9A166',
  '#8A7A56',
  '#A0403A',
];

export const HIGHLIGHTER_COLORS = [
  'rgba(240, 214, 132, 0.55)',
  'rgba(195, 154, 136, 0.45)',
  'rgba(160, 186, 146, 0.45)',
  'rgba(150, 178, 208, 0.4)',
  'rgba(214, 168, 200, 0.4)',
];

export const STICKERS = ['🌿', '🌼', '☕', '📎', '✉️', '🕯️', '🍂', '🌙', '⭐', '🪶', '📷', '🧵', '🎧', '🎞️'];

export const PAGE_BACKGROUNDS = [
  { id: 'lined', label: 'Ruled' },
  { id: 'dotted', label: 'Dotted' },
  { id: 'grid', label: 'Grid' },
  { id: 'graph', label: 'Graph' },
  { id: 'blank', label: 'Blank' },
] as const;
