import type { HeroConfig, HeroId } from '../types/game';

export const HERO_CONFIGS: Record<HeroId, HeroConfig> = {
  ROOK: {
    id: 'ROOK',
    firstName: 'ROOK',
    lastName: 'DELGADO',
    fullName: '"ROOK" DELGADO',
    codename: 'IRON BREAKER',
    role: 'Heavy Demolitions Veteran',
    passiveTitle: 'BLAST OVERSIZE',
    passiveDesc: 'Grenades deal +50% larger blast radius and heavier shock.',
    moveSpeed: 1.65,
    weaponSwitchFrames: 12,
    grenadeRadiusMult: 1.5,
    stats: {
      firepower: 4,
      mobility: 3,
      explosives: 5,
    },
    palette: {
      skin: '#D99B72',
      skinShade: '#A96B45',
      primary: '#DC2626', // red bandana & trim
      primaryShade: '#991B1B',
      secondary: '#4B5563', // tactical flak vest
      accent: '#F59E0B', // brass bandolier
      hair: '#292524',
      metal: '#9CA3AF',
    },
  },
  VEGA: {
    id: 'VEGA',
    firstName: 'VEGA',
    lastName: 'OKAFOR',
    fullName: '"VEGA" OKAFOR',
    codename: 'GHOST OPTIC',
    role: 'Ex-Recon Cyber Sniper',
    passiveTitle: 'NEURAL REFLEX',
    passiveDesc: '+15% faster movement speed and instant weapon swap.',
    moveSpeed: 1.9, // ~15% faster than 1.65
    weaponSwitchFrames: 4,
    grenadeRadiusMult: 1.0,
    stats: {
      firepower: 4,
      mobility: 5,
      explosives: 3,
    },
    palette: {
      skin: '#8D5534',
      skinShade: '#5C341D',
      primary: '#16A34A', // green camo
      primaryShade: '#14532D',
      secondary: '#1F2937',
      accent: '#38BDF8', // cybernetic optic & arm glow
      hair: '#111827',
      metal: '#CBD5E1',
    },
  },
};

export const HERO_LIST: readonly HeroConfig[] = [HERO_CONFIGS.ROOK, HERO_CONFIGS.VEGA];
