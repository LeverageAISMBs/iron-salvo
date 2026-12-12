import { HERO_CONFIGS } from './heroes';
import type { HeroId } from '../types/game';

export type PaletteMap = Record<string, string>;

export interface PixelSpriteDef {
  width: number;
  height: number;
  rows: readonly string[];
  palette: PaletteMap;
}

export function buildHeroPalette(heroId: HeroId): PaletteMap {
  const p = HERO_CONFIGS[heroId].palette;
  return {
    '.': '',
    K: '#090D16',
    S: p.skin,
    s: p.skinShade,
    P: p.primary,
    p: p.primaryShade,
    B: p.secondary,
    A: p.accent,
    H: p.hair,
    M: p.metal,
    W: '#F8FAFC',
    E: '#F97316', // cigar ember / muzzle spark
    D: '#1E293B',
  };
}

// 16x22 Hero Sprites (facing right)
const ROOK_IDLE: readonly string[] = [
  '.....KKKKKK.....',
  '....KPPPPPPK....',
  '...KPPPPPpPPPK..',
  '..KPKSSSSSSKK...',
  '..KK.SWKSSsK....',
  '.....SSSSEEK....',
  '....KBBBBBBK....',
  '...KBBABBBBBK...',
  '..KBBBABBMMMK...',
  '..KSSABBBMMMMMK.',
  '..KssBBBBKK..K..',
  '...KKABBBK......',
  '....KABBBK......',
  '....KDDDDDK.....',
  '....KDD.DDK.....',
  '....KDD.DDK.....',
  '....KBB.BBK.....',
  '....KBB.BBK.....',
  '....KDD.DDK.....',
  '...KDDK.KDDK....',
  '...KKKK.KKKK....',
  '................',
];

const ROOK_RUN_FRAMES: readonly (readonly string[])[] = [
  [
    '.....KKKKKK.....',
    '....KPPPPPPK....',
    '..KKPPPPPPpPK...',
    '..K.KSSSSSSK....',
    '....KSWKSSsK....',
    '....KSSSSEEK....',
    '...KBBBBBBBK....',
    '..KBBABBBBBK....',
    '..KSSABBBMMMK...',
    '..KssABBBMMMMMK.',
    '...KKBBBBKK.....',
    '....KABBBK......',
    '....KDDDDDK.....',
    '...KDDK.KDDK....',
    '..KDDK...KDDK...',
    '..KBBK....KBBK..',
    '.KDDK......KDDK.',
    '.KKKK......KKKK.',
    '................',
    '................',
    '................',
    '................',
  ],
  [
    '.....KKKKKK.....',
    '....KPPPPPPK....',
    '...KPPPPPPpPK...',
    '..K.KSSSSSSK....',
    '....KSWKSSsK....',
    '....KSSSSEEK....',
    '....KBBBBBBK....',
    '...KBBABBBBBK...',
    '..KSSABBBMMMK...',
    '..KssABBBMMMMMK.',
    '...KKBBBBKK.....',
    '....KABBBK......',
    '....KDDDDDK.....',
    '....KDDKDDK.....',
    '...KDDK.KDDK....',
    '...KBBK.KBBK....',
    '..KDDK...KDDK...',
    '..KKKK...KKKK...',
    '................',
    '................',
    '................',
    '................',
  ],
  [
    '.....KKKKKK.....',
    '....KPPPPPPK....',
    '...KPPPPPPpPK...',
    '....KSSSSSSK....',
    '....KSWKSSsK....',
    '....KSSSSEEK....',
    '....KBBBBBBK....',
    '....KBBABBBK....',
    '...KSSABBMMMK...',
    '...KssABBMMMMMK.',
    '....KKBBBKK.....',
    '....KABBBK......',
    '....KDDDDDK.....',
    '....KDDDDDK.....',
    '....KBB.BBK.....',
    '....KDD.DDK.....',
    '....KDD.DDK.....',
    '....KKKKKKK.....',
    '................',
    '................',
    '................',
    '................',
  ],
  [
    '.....KKKKKK.....',
    '....KPPPPPPK....',
    '..KKPPPPPPpPK...',
    '..K.KSSSSSSK....',
    '....KSWKSSsK....',
    '....KSSSSEEK....',
    '...KBBBBBBBK....',
    '..KBBABBBBBK....',
    '..KSSABBBMMMK...',
    '..KssABBBMMMMMK.',
    '...KKBBBBKK.....',
    '....KABBBK......',
    '....KDDDDDK.....',
    '...KDDK.KDDK....',
    '..KDDK...KDDK...',
    '..KBBK....KBBK..',
    '..KKKK...KDDK...',
    '.........KKKK...',
    '................',
    '................',
    '................',
    '................',
  ],
  [
    '.....KKKKKK.....',
    '....KPPPPPPK....',
    '...KPPPPPPpPK...',
    '....KSSSSSSK....',
    '....KSWKSSsK....',
    '....KSSSSEEK....',
    '....KBBBBBBK....',
    '...KBBABBBBBK...',
    '..KSSABBBMMMK...',
    '..KssABBBMMMMMK.',
    '...KKBBBBKK.....',
    '....KABBBK......',
    '....KDDDDDK.....',
    '....KDDKDDK.....',
    '...KDDK.KDDK....',
    '...KBBK.KBBK....',
    '...KKKK..KDDK...',
    '.........KKKK...',
    '................',
    '................',
    '................',
    '................',
  ],
  [
    '.....KKKKKK.....',
    '....KPPPPPPK....',
    '...KPPPPPPpPK...',
    '....KSSSSSSK....',
    '....KSWKSSsK....',
    '....KSSSSEEK....',
    '....KBBBBBBK....',
    '....KBBABBBK....',
    '...KSSABBMMMK...',
    '...KssABBMMMMMK.',
    '....KKBBBKK.....',
    '....KABBBK......',
    '....KDDDDDK.....',
    '....KDDDDK......',
    '....KBB.BBK.....',
    '....KDD.DDK.....',
    '...KDDK.KDDK....',
    '...KKKK.KKKK....',
    '................',
    '................',
    '................',
    '................',
  ],
];

const VEGA_IDLE: readonly string[] = [
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '...KHHAAAHHHK...',
  '...KSSSSAAASK...',
  '...KSWKSSSSsK...',
  '....KSSSSSSK....',
  '....KPPPPPPK....',
  '...KPPpPPPPPK...',
  '..KMMAAPPMMMK...',
  '..KMMAPPPMMMMMK.',
  '...KKPPPPKK..K..',
  '....KPPPPK......',
  '....KDDDDDK.....',
  '....KDD.DDK.....',
  '....KDD.DDK.....',
  '....Kpp.ppK.....',
  '....Kpp.ppK.....',
  '....KDD.DDK.....',
  '...KDDK.KDDK....',
  '...KKKK.KKKK....',
  '................',
  '................',
];

const VEGA_RUN_FRAMES: readonly (readonly string[])[] = ROOK_RUN_FRAMES.map((frame) =>
  frame.map((row, idx) => {
    if (idx === 1) return '....KHHHHHHK....';
    if (idx === 2) return '...KHHAAAHHHK...';
    if (idx === 5) return '....KSSSSSSK....';
    return row
      .replace(/B/g, 'P')
      .replace(/E/g, 'S');
  })
);

const HERO_JUMP: readonly string[] = [
  '.....KKKKKK.....',
  '....KPPPPPPK....',
  '...KPPPPPpPPK...',
  '....KSSSSSSK....',
  '....KSWKSSsK....',
  '....KSSSSSSK....',
  '...KBBBBBBBK....',
  '..KSSABBBMMMK...',
  '..KssABBBMMMMMK.',
  '...KKBBBBKK.....',
  '....KDDDDDK.....',
  '...KDDK.KDDK....',
  '..KDDK...KDDK...',
  '..KBBK...KBBK...',
  '..KKKK...KKKK...',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
];

const VEGA_JUMP: readonly string[] = [
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '...KHHAAAHHHK...',
  '....KSSSSAAK....',
  '....KSWKSSsK....',
  '....KSSSSSSK....',
  '...KPPPPPPPK....',
  '..KMMAAPPMMMK...',
  '..KMMAPPPMMMMMK.',
  '...KKPPPPKK.....',
  '....KDDDDDK.....',
  '...KDDK.KDDK....',
  '..KDDK...KDDK...',
  '..KppK...KppK...',
  '..KKKK...KKKK...',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
];

const HERO_CROUCH: readonly string[] = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '.....KKKKKK.....',
  '....KPPPPPPK....',
  '...KPPPPPpPPK...',
  '....KSSSSSSK....',
  '....KSWKSSsK....',
  '...KBBBBBBBK....',
  '..KSSABBBMMMK...',
  '..KssABBBMMMMMK.',
  '...KKDDDDDKK....',
  '..KDDK.KDDDK....',
  '..KBBK..KBBK....',
  '..KDDK..KDDK....',
  '..KKKK..KKKK....',
  '................',
  '................',
];

const VEGA_CROUCH: readonly string[] = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '...KHHAAAHHHK...',
  '....KSSSSAAK....',
  '....KSWKSSsK....',
  '...KPPPPPPPK....',
  '..KMMAAPPMMMK...',
  '..KMMAPPPMMMMMK.',
  '...KKDDDDDKK....',
  '..KDDK.KDDDK....',
  '..KppK..KppK....',
  '..KDDK..KDDK....',
  '..KKKK..KKKK....',
  '................',
  '................',
];

const HERO_SLIDE: readonly string[] = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '..KKKKKK........',
  '.KPPPPPPK.......',
  '.KSSSSSSK.......',
  '.KSWKSSsK.......',
  '.KBBBBBBKKKKK...',
  'KSSABBBDDDDDDKK.',
  'KssABBBDDDDKDDDK',
  '.KKKKKKK...KKKKK',
  '................',
  '................',
  '................',
  '................',
];

const VEGA_SLIDE: readonly string[] = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '..KKKKKK........',
  '.KHHHHHHK.......',
  '.KSSAAAAK.......',
  '.KSWKSSsK.......',
  '.KPPPPPPKKKKK...',
  'KMMAPPPDDDDDDKK.',
  'KMMAPPPDDDDKDDDK',
  '.KKKKKKK...KKKKK',
  '................',
  '................',
  '................',
  '................',
];

const HERO_DEAD: readonly string[] = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '.KKKK.KKKKKK....',
  'KPPPPKSSSSSSK...',
  'KPPPPKBBBBBBKKKK',
  '.KKKKKKKKDDDDDDK',
  '........KKKKKKKK',
  '................',
  '................',
  '................',
];

const VEGA_DEAD: readonly string[] = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '.KKKK.KKKKKK....',
  'KHHHHKSSSSAAK...',
  'KHHAAKPPPPPPKKKK',
  '.KKKKKKMMDDDDDDK',
  '........KKKKKKKK',
  '................',
  '................',
  '................',
];

const HERO_VICTORY: readonly string[] = [
  '..........KKKK..',
  '..........KMMK..',
  '.....KKKKKKMMK..',
  '....KPPPPPPSSK..',
  '...KPPPPPpPSSK..',
  '....KSSSSSSBBK..',
  '....KSWKSSsBBK..',
  '....KSSSSSSKK...',
  '...KBBBBBBBK....',
  '..KSSABBBBBK....',
  '..KssABBBBK.....',
  '...KKDDDDDK.....',
  '....KDD.DDK.....',
  '....KDD.DDK.....',
  '....KBB.BBK.....',
  '....KDD.DDK.....',
  '...KDDK.KDDK....',
  '...KKKK.KKKK....',
  '................',
  '................',
  '................',
  '................',
];

const VEGA_VICTORY: readonly string[] = [
  '..........KKKK..',
  '..........KMMK..',
  '.....KKKKKKMMK..',
  '....KHHHHHHMMK..',
  '...KHHAAAHHMMK..',
  '....KSSSSAApPK..',
  '....KSWKSSspPK..',
  '....KSSSSSSKK...',
  '...KPPPPPPPK....',
  '..KMMAAPPPPK....',
  '..KMMAPPPPK.....',
  '...KKDDDDDK.....',
  '....KDD.DDK.....',
  '....KDD.DDK.....',
  '....Kpp.ppK.....',
  '....KDD.DDK.....',
  '...KDDK.KDDK....',
  '...KKKK.KKKK....',
  '................',
  '................',
  '................',
  '................',
];

// 24x24 Procedural Portraits for Character Select
const ROOK_PORTRAIT: readonly string[] = [
  'KKKKKKKKKKKKKKKKKKKKKKKK',
  'KDDDDDDDDDDDDDDDDDDDDDDK',
  'KDDDDDDDDKKKKKKKKDDDDDDK',
  'KDDDDDDKKPPPPPPPPKKDDDDK',
  'KDDDDDKPPPPPPPPPPPPKDDDK',
  'KPPPPKPPPPPPpPPPPPPPKDDK',
  'KPPPKPPPPPPPPPPPPPPPPKDK',
  'KDDKPPPPpPPPPPPPPPPpPKDK',
  'KDDKSSSSSSSSSSSSSSSSSKDK',
  'KDDKSSKKKSSSSSSKKKSSsKDK',
  'KDDKSSWKKSSSSSSWKKSSsKDK',
  'KDDKSSSSSSSSSSSSSSSSsKDK',
  'KDDKSSSSsSSSSSSsSSSSsKDK',
  'KDDKssssssKKKKssssssEKDK',
  'KDDKssssssKEEEssssssEKDK',
  'KDDDKssssssssssssssKKDDK',
  'KDDDDKKssssssssssKKDDDDK',
  'KDDDKKBBAAABBBBAAABKKDDK',
  'KDDKBBBBAAABBBBAAABBBKDK',
  'KDKBBBBBBAAABBBBAAABBBKD',
  'KDKBBBBBBBBAAABBBBBBBBKD',
  'KDKBBBBBBBBBBAAABBBBBBKD',
  'KDDDDDDDDDDDDDDDDDDDDDDK',
  'KKKKKKKKKKKKKKKKKKKKKKKK',
];

const VEGA_PORTRAIT: readonly string[] = [
  'KKKKKKKKKKKKKKKKKKKKKKKK',
  'KDDDDDDDDDDDDDDDDDDDDDDK',
  'KDDDDDDDDKKKKKKKKDDDDDDK',
  'KDDDDDDKKHHHHHHHHKKDDDDK',
  'KDDDDDKHHHHHHHHHHHHKDDDK',
  'KDDDDKHHHHHHAAHHHHHHKDDK',
  'KDDDKHHHHHHAAAAHHHHHHKDK',
  'KDDDKSSSSSSSSSSSSSSHHKDK',
  'KDDDKSSKKKSSSSAAAAASKKDK',
  'KDDDKSSWKKSSSSAWWWASKKDK',
  'KDDDKSSSSSSSSSAAAAAsKKDK',
  'KDDDKSSSSsSSSSsSSSSsKKDK',
  'KDDDKsssssssssssssssKKDK',
  'KDDDDKsssssKKKKssssKDDDK',
  'KDDDDDKsssssssssssKDDDDK',
  'KDDDDDDKKsssssssKKDDDDDK',
  'KDDDDKKPPPPPpPPPPPKKDDDK',
  'KDDDKPPPPPPPPPPPPPPPKDDK',
  'KDDKMMAAPPPPPPPPPPPPPKDK',
  'KDKMMMMAPPPPPPPPPPPPPPKD',
  'KDKMMMMAAPPPPPPPPPPPPPKD',
  'KDKMMMMAPPPPPPPPPPPPPPKD',
  'KDDDDDDDDDDDDDDDDDDDDDDK',
  'KKKKKKKKKKKKKKKKKKKKKKKK',
];

export function getHeroSprites(heroId: HeroId): {
  idle: PixelSpriteDef;
  run: PixelSpriteDef[];
  jump: PixelSpriteDef;
  crouch: PixelSpriteDef;
  slide: PixelSpriteDef;
  dead: PixelSpriteDef;
  victory: PixelSpriteDef;
  portrait: PixelSpriteDef;
} {
  const pal = buildHeroPalette(heroId);
  const isRook = heroId === 'ROOK';
  const idleRows = isRook ? ROOK_IDLE : VEGA_IDLE;
  const runRows = isRook ? ROOK_RUN_FRAMES : VEGA_RUN_FRAMES;
  const jumpRows = isRook ? HERO_JUMP : VEGA_JUMP;
  const crouchRows = isRook ? HERO_CROUCH : VEGA_CROUCH;
  const slideRows = isRook ? HERO_SLIDE : VEGA_SLIDE;
  const deadRows = isRook ? HERO_DEAD : VEGA_DEAD;
  const victoryRows = isRook ? HERO_VICTORY : VEGA_VICTORY;
  const portraitRows = isRook ? ROOK_PORTRAIT : VEGA_PORTRAIT;

  const make = (rows: readonly string[], w: number, h: number): PixelSpriteDef => ({
    width: w,
    height: h,
    rows,
    palette: pal,
  });

  return {
    idle: make(idleRows, 16, 22),
    run: runRows.map((r) => make(r, 16, 22)),
    jump: make(jumpRows, 16, 22),
    crouch: make(crouchRows, 16, 22),
    slide: make(slideRows, 16, 22),
    dead: make(deadRows, 16, 22),
    victory: make(victoryRows, 16, 22),
    portrait: make(portraitRows, 24, 24),
  };
}

// Enemy Palettes & Pixel Grids
const ENEMY_PALETTE: PaletteMap = {
  '.': '',
  K: '#090D16',
  R: '#DC2626', // Seven Suns crimson
  r: '#7F1D1D',
  G: '#475569', // armor grey
  g: '#1E293B',
  Y: '#FACC15', // visor / hazard gold
  O: '#F97316',
  M: '#94A3B8',
  W: '#F8FAFC',
  S: '#D1A07C',
  C: '#38BDF8',
  P: '#A855F7',
  L: '#84CC16',
};

export const ENEMY_SPRITES: Record<string, PixelSpriteDef> = {
  RIFLEMAN: {
    width: 14,
    height: 22,
    palette: ENEMY_PALETTE,
    rows: [
      '....KKKKKK....',
      '...KRRRRRRK...',
      '...KRRRRrRK...',
      '...KYYYYYYK...',
      '...KSSKKSSK...',
      '....KRRRRK....',
      '...KGGGGGGK...',
      '..KGGGGGGGGK..',
      '..KSSGMMMMMMK.',
      '...KKGGGGKK...',
      '....KggggK....',
      '....Kgg.ggK...',
      '....Kgg.ggK...',
      '....KRR.RRK...',
      '....Kgg.ggK...',
      '...KggK.KggK..',
      '...KKKK.KKKK..',
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
    ],
  },
  SHIELD_TROOPER: {
    width: 16,
    height: 24,
    palette: ENEMY_PALETTE,
    rows: [
      '.....KKKKKK.....',
      '....KGGGGGGK....',
      '....KGRYYRGK....',
      '....KGGGGGGK....',
      '...KRRRRRRRRK...',
      '..KGGMMMMMMMGK..',
      '..KGGMKKKKMMGK..',
      '..KGGMKKKKMMGK..',
      '..KGGMMMMMMMGK..',
      '..KGGMMYYMMMGK..',
      '..KGGMMMMMMMGK..',
      '..KGGMMMMMMMGK..',
      '..KGGMMMMMMMGK..',
      '..KGGMMMMMMMGK..',
      '..KGGgGGGGGGgK..',
      '...KKKGGGGKKKK..',
      '....Kgg.ggK.....',
      '....Kgg.ggK.....',
      '...KggK.KggK....',
      '...KKKK.KKKK....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  JETPACK_RAIDER: {
    width: 16,
    height: 20,
    palette: ENEMY_PALETTE,
    rows: [
      '....KKKKKK......',
      '...KMMMMMMK.....',
      '...KMYYYYMK.....',
      '..KKKGGGGKK.....',
      '.KMMKRRRRRRK....',
      '.KMMKRRGGRRMK...',
      '.KggKGGGGGMMMK..',
      '.KOO.KGGGGK.....',
      '.KYY.Kgg.ggK....',
      '..O..Kgg.ggK....',
      '.....KRR.RRK....',
      '....KggK.KggK...',
      '....KKKK.KKKK...',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  MORTAR_CREW: {
    width: 18,
    height: 20,
    palette: ENEMY_PALETTE,
    rows: [
      '.........KKKK.....',
      '........KMMMK.....',
      '.......KMMMK......',
      '..KKKKKKMMK.......',
      '.KRRRRRKMMK.......',
      '.KYYYYYKMMMK......',
      '.KGGGGGKMMMMK.....',
      'KGGGGGGKMMMMMK....',
      'KSSGGGGKMMYYMK....',
      '.KKGGGGKMMMMMK....',
      '..KggggKgggggK....',
      '..Kgg.gKgggggK....',
      '.KggK.KKKKKKKK....',
      '.KKKK.............',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
    ],
  },
  HOUND_DRONE: {
    width: 18,
    height: 12,
    palette: ENEMY_PALETTE,
    rows: [
      '...........KKKK...',
      '..KKK....KKMMMK...',
      '.KMMKKKKKMMMYYK...',
      'KRRRRMMMMMMRRRK...',
      'KggggMMMMMMMMMK...',
      '.KKKKMMggggMMK....',
      '..KMK..KMK..KMK...',
      '.KMK...KMK...KMK..',
      '.KK....KK.....KK..',
      '..................',
      '..................',
      '..................',
    ],
  },
  NINJA_SABOTEUR: {
    width: 14,
    height: 20,
    palette: ENEMY_PALETTE,
    rows: [
      '....KKKKKK....',
      '...KggggggK...',
      '..KPKgYYgKK...',
      '.KP.KggggggK..',
      '....KggggggK..',
      '...KgPPggPPK..',
      '..KSSgPPgMMK..',
      '...KKggggKK...',
      '....KggggK....',
      '...Kgg.KggK...',
      '..KggK..KggK..',
      '..KPPK...KPPK.',
      '.KggK.....KggK',
      '.KKKK.....KKKK',
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
    ],
  },
  TURRET_NEST: {
    width: 16,
    height: 14,
    palette: ENEMY_PALETTE,
    rows: [
      '...KKKKKKKKKK...',
      '..KMMMMMMMMMMK..',
      '.KMGGGGGGGGGGMK.',
      '.KMGRRRRRRRRRMK.',
      'KMMGYYYYYYYYGMMK',
      'KMMGGGGGGGGGGMMK',
      'KMMMMMMMMMMMMMMK',
      '.KKKKKKKKKKKKKK.',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  CARRIER_DRONE: {
    width: 22,
    height: 14,
    palette: ENEMY_PALETTE,
    rows: [
      '..KKKK..........KKKK..',
      '.KYYYYK........KYYYYK.',
      'KCCCCCCKKKKKKKKCCCCCCK',
      '.KKKKKKKKMMMMKKKKKKKK.',
      '....KMMMMMMMMMMMMK....',
      '...KMYYYYMMMMYYYYMK...',
      '..KMMGGGGGGGGGGGGMMK..',
      '..KMMMMMMMMMMMMMMMMK..',
      '...KKKKKKKKKKKKKKKK...',
      '.......KYYYYYYK.......',
      '.......KRRRRRRK.......',
      '........KKKKKK........',
      '......................',
      '......................',
    ],
  },
  ACOLYTE_BOMBER: {
    width: 14,
    height: 20,
    palette: ENEMY_PALETTE,
    rows: [
      '....KKKKKK....',
      '...KPPPPPPK...',
      '...KPPYYPPK...',
      '...KPrYYrPK...',
      '..KRRRRRRRRK..',
      '.KRRROOOORRRK.',
      '.KRROYYYYORRK.',
      '..KKROOOORKK..',
      '....KPPPPK....',
      '....KPP.PPK...',
      '...KPPK.KPPK..',
      '...KKKK.KKKK..',
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
    ],
  },
};

function makeBoxGrid(
  width: number,
  height: number,
  rects: readonly (readonly [number, number, number, number, string])[]
): readonly string[] {
  const buf: string[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => '.')
  );
  for (const [rx, ry, rw, rh, ch] of rects) {
    for (let y = Math.max(0, ry); y < Math.min(height, ry + rh); y++) {
      const row = buf[y];
      if (!row) continue;
      for (let x = Math.max(0, rx); x < Math.min(width, rx + rw); x++) {
        row[x] = ch;
      }
    }
  }
  return buf.map((r) => r.join(''));
}

export const MINI_BOSS_GRIDS = {
  MINI_HALFTRACK: {
    palette: ENEMY_PALETTE,
    rows: makeBoxGrid(44, 26, [
      // Turret & barrel (faces right by default; SpriteBank flips when facing -1)
      [12, 1, 18, 2, 'K'],
      [10, 3, 22, 6, 'R'],
      [13, 4, 8, 3, 'M'],
      [28, 4, 15, 3, 'K'],
      [29, 5, 13, 1, 'G'],
      // Armored hull
      [2, 8, 40, 11, 'K'],
      [3, 9, 38, 9, 'M'],
      [5, 11, 10, 4, 'C'],
      [18, 11, 16, 4, 'G'],
      [36, 11, 4, 3, 'Y'],
      // Front tire & rear treads
      [30, 18, 12, 8, 'K'],
      [32, 20, 8, 4, 'G'],
      [2, 18, 26, 8, 'K'],
      [4, 20, 22, 4, 'G'],
      [6, 21, 4, 2, 'M'],
      [13, 21, 4, 2, 'M'],
      [20, 21, 4, 2, 'M'],
    ]),
  },
  MINI_GUNSHIP_A: {
    palette: ENEMY_PALETTE,
    rows: makeBoxGrid(46, 24, [
      // Spinning main rotor (wide frame)
      [1, 1, 44, 2, 'G'],
      [21, 0, 4, 5, 'K'],
      // Fuselage & tail boom
      [12, 4, 24, 6, 'R'],
      [4, 6, 36, 12, 'K'],
      [6, 7, 32, 10, 'M'],
      [0, 5, 6, 8, 'R'],
      // Cockpit canopy
      [26, 8, 11, 6, 'C'],
      [28, 9, 5, 2, 'W'],
      // Chin turret & skids
      [32, 17, 8, 3, 'K'],
      [12, 18, 2, 4, 'G'],
      [28, 18, 2, 4, 'G'],
      [8, 21, 26, 2, 'K'],
    ]),
  },
  MINI_GUNSHIP_B: {
    palette: ENEMY_PALETTE,
    rows: makeBoxGrid(46, 24, [
      // Spinning main rotor (compressed frame)
      [12, 1, 22, 2, 'W'],
      [21, 0, 4, 5, 'K'],
      // Fuselage & tail boom
      [12, 4, 24, 6, 'R'],
      [4, 6, 36, 12, 'K'],
      [6, 7, 32, 10, 'M'],
      [0, 5, 6, 8, 'R'],
      // Cockpit canopy
      [26, 8, 11, 6, 'C'],
      [28, 9, 5, 2, 'W'],
      // Chin turret & skids
      [32, 17, 8, 3, 'K'],
      [12, 18, 2, 4, 'G'],
      [28, 18, 2, 4, 'G'],
      [8, 21, 26, 2, 'K'],
    ]),
  },
  MINI_WALKER_A: {
    palette: ENEMY_PALETTE,
    rows: makeBoxGrid(34, 38, [
      // Armored torso & crimson visor
      [7, 1, 20, 18, 'K'],
      [8, 2, 18, 16, 'M'],
      [11, 5, 13, 5, 'R'],
      [14, 6, 7, 2, 'Y'],
      // Forward cannon barrel
      [23, 10, 10, 5, 'K'],
      [24, 11, 8, 3, 'G'],
      // Pelvis & stride A
      [9, 19, 16, 4, 'G'],
      [8, 23, 7, 11, 'K'],
      [9, 24, 5, 9, 'M'],
      [6, 34, 10, 4, 'K'],
      [19, 23, 7, 13, 'K'],
      [20, 24, 5, 11, 'G'],
      [18, 35, 10, 3, 'K'],
    ]),
  },
  MINI_WALKER_B: {
    palette: ENEMY_PALETTE,
    rows: makeBoxGrid(34, 38, [
      // Armored torso & crimson visor
      [7, 2, 20, 18, 'K'],
      [8, 3, 18, 16, 'M'],
      [11, 6, 13, 5, 'R'],
      [14, 7, 7, 2, 'Y'],
      // Forward cannon barrel
      [23, 11, 10, 5, 'K'],
      [24, 12, 8, 3, 'G'],
      // Pelvis & stride B
      [9, 20, 16, 4, 'G'],
      [8, 24, 7, 12, 'K'],
      [9, 25, 5, 10, 'G'],
      [6, 35, 10, 3, 'K'],
      [19, 24, 7, 10, 'K'],
      [20, 25, 5, 8, 'M'],
      [18, 33, 10, 4, 'K'],
    ]),
  },
} as const;

export const BOSS_PALETTE: PaletteMap = {
  ...ENEMY_PALETTE,
  O: '#F97316',
  N: '#FDBA74',
  E: '#EC4899',
  L: '#84CC16',
  B: '#1E1B4B',
  S: '#0F172A',
};

export const BOSS_GRIDS = {
  VOSS: {
    palette: BOSS_PALETTE,
    rows: makeBoxGrid(36, 46, [
      // Cyborg warlord helmet & visor
      [10, 0, 16, 11, 'K'],
      [11, 1, 14, 9, 'M'],
      [14, 3, 10, 3, 'Y'],
      // Hulking power-armor chest & red pauldrons
      [4, 10, 28, 25, 'K'],
      [5, 11, 26, 23, 'G'],
      [7, 13, 22, 13, 'R'],
      [12, 16, 12, 6, 'O'],
      [15, 18, 6, 2, 'Y'],
      // Hydraulic legs & armored boots
      [6, 35, 9, 11, 'K'],
      [7, 36, 7, 8, 'M'],
      [21, 35, 9, 11, 'K'],
      [22, 36, 7, 8, 'M'],
    ]),
  },
  KESTREL: {
    palette: BOSS_PALETTE,
    rows: makeBoxGrid(40, 30, [
      // Jet-pack winged harness & aristocratic crest
      [2, 5, 36, 12, 'K'],
      [4, 7, 32, 8, 'B'],
      [15, 0, 10, 7, 'R'],
      [17, 2, 6, 3, 'W'],
      // Cockpit torso & cyan thrusters
      [11, 6, 18, 19, 'K'],
      [13, 8, 14, 14, 'C'],
      [15, 10, 10, 6, 'W'],
      [14, 24, 12, 5, 'R'],
    ]),
  },
  TALLOW: {
    palette: BOSS_PALETTE,
    rows: makeBoxGrid(32, 40, [
      // Demolitionist mitre hood & glowing visor
      [10, 0, 12, 12, 'K'],
      [11, 1, 10, 10, 'P'],
      [13, 4, 7, 3, 'Y'],
      // Cultist blast coat & bandolier
      [4, 11, 24, 22, 'K'],
      [5, 12, 22, 20, 'P'],
      [7, 15, 18, 4, 'O'],
      [10, 22, 12, 6, 'R'],
      // Boots
      [6, 33, 8, 7, 'K'],
      [18, 33, 8, 7, 'K'],
    ]),
  },
  ISHIKAWA: {
    palette: BOSS_PALETTE,
    rows: makeBoxGrid(56, 44, [
      // Pilot canopy rider (Dr. Ishikawa)
      [19, 1, 18, 13, 'K'],
      [21, 2, 14, 10, 'E'],
      [23, 4, 10, 4, 'W'],
      // Mutated bio-tank chassis
      [3, 12, 50, 26, 'K'],
      [5, 14, 46, 22, 'L'],
      [9, 18, 38, 14, 'G'],
      [14, 21, 8, 6, 'R'],
      [28, 20, 12, 8, 'Y'],
      // Bio treads
      [4, 37, 48, 7, 'K'],
      [7, 39, 42, 3, 'M'],
    ]),
  },
  SEVENTH_SUN_P1: {
    palette: BOSS_PALETTE,
    rows: makeBoxGrid(64, 72, [
      [0, 6, 64, 60, 'K'],
      [3, 9, 58, 54, 'S'],
      [8, 14, 48, 44, 'G'],
      [18, 22, 28, 28, 'K'],
      [20, 24, 24, 24, 'C'],
      [26, 30, 12, 12, 'Y'],
      [30, 34, 4, 4, 'W'],
    ]),
  },
  SEVENTH_SUN_P2: {
    palette: BOSS_PALETTE,
    rows: makeBoxGrid(64, 72, [
      [0, 6, 64, 60, 'K'],
      [3, 9, 58, 54, 'S'],
      [8, 14, 48, 44, 'G'],
      [18, 22, 28, 28, 'K'],
      [20, 24, 24, 24, 'O'],
      [26, 30, 12, 12, 'Y'],
      [30, 34, 4, 4, 'W'],
    ]),
  },
  SEVENTH_SUN_P3: {
    palette: BOSS_PALETTE,
    rows: makeBoxGrid(64, 72, [
      [0, 6, 64, 60, 'K'],
      [3, 9, 58, 54, 'S'],
      [8, 14, 48, 44, 'R'],
      [18, 22, 28, 28, 'K'],
      [20, 24, 24, 24, 'R'],
      [26, 30, 12, 12, 'Y'],
      [30, 34, 4, 4, 'W'],
    ]),
  },
} as const;

