import type { BossId, EnemyKind } from '../types/entities';

export interface EnemyArchetypeConfig {
  kind: EnemyKind;
  name: string;
  width: number;
  height: number;
  hp: number;
  speed: number;
  scoreValue: number;
  attackCooldownFrames: number;
  telegraphFrames: number;
  shieldFront?: boolean;
  flying?: boolean;
}

export const ENEMY_CONFIGS: Record<EnemyKind, EnemyArchetypeConfig> = {
  RIFLEMAN: {
    kind: 'RIFLEMAN',
    name: 'Cartel Rifleman',
    width: 14,
    height: 22,
    hp: 3,
    speed: 0.75,
    scoreValue: 150,
    attackCooldownFrames: 95,
    telegraphFrames: 24,
  },
  SHIELD_TROOPER: {
    kind: 'SHIELD_TROOPER',
    name: 'Shield Trooper',
    width: 16,
    height: 24,
    hp: 6,
    speed: 0.45,
    scoreValue: 250,
    attackCooldownFrames: 110,
    telegraphFrames: 28,
    shieldFront: true,
  },
  JETPACK_RAIDER: {
    kind: 'JETPACK_RAIDER',
    name: 'Jetpack Raider',
    width: 16,
    height: 20,
    hp: 4,
    speed: 1.15,
    scoreValue: 220,
    attackCooldownFrames: 85,
    telegraphFrames: 20,
    flying: true,
  },
  MORTAR_CREW: {
    kind: 'MORTAR_CREW',
    name: 'Mortar Crew',
    width: 18,
    height: 20,
    hp: 4,
    speed: 0,
    scoreValue: 240,
    attackCooldownFrames: 135,
    telegraphFrames: 36,
  },
  HOUND_DRONE: {
    kind: 'HOUND_DRONE',
    name: 'Hound Drone',
    width: 18,
    height: 12,
    hp: 2,
    speed: 1.95,
    scoreValue: 160,
    attackCooldownFrames: 55,
    telegraphFrames: 15,
  },
  NINJA_SABOTEUR: {
    kind: 'NINJA_SABOTEUR',
    name: 'Ninja Saboteur',
    width: 14,
    height: 20,
    hp: 3,
    speed: 1.45,
    scoreValue: 260,
    attackCooldownFrames: 75,
    telegraphFrames: 18,
  },
  TURRET_NEST: {
    kind: 'TURRET_NEST',
    name: 'Turret Nest',
    width: 16,
    height: 14,
    hp: 6,
    speed: 0,
    scoreValue: 200,
    attackCooldownFrames: 85,
    telegraphFrames: 22,
  },
  CARRIER_DRONE: {
    kind: 'CARRIER_DRONE',
    name: 'Supply Carrier',
    width: 22,
    height: 14,
    hp: 2,
    speed: 1.1,
    scoreValue: 180,
    attackCooldownFrames: 999,
    telegraphFrames: 0,
    flying: true,
  },
  MINI_HALFTRACK: {
    kind: 'MINI_HALFTRACK',
    name: 'Armored Half-Track',
    width: 44,
    height: 26,
    hp: 34,
    speed: 0.6,
    scoreValue: 1200,
    attackCooldownFrames: 90,
    telegraphFrames: 30,
  },
  MINI_GUNSHIP: {
    kind: 'MINI_GUNSHIP',
    name: 'Syndicate Gunship',
    width: 46,
    height: 24,
    hp: 36,
    speed: 1.0,
    scoreValue: 1400,
    attackCooldownFrames: 80,
    telegraphFrames: 28,
    flying: true,
  },
  MINI_WALKER: {
    kind: 'MINI_WALKER',
    name: 'Bipedal Walker Mech',
    width: 34,
    height: 38,
    hp: 42,
    speed: 0.7,
    scoreValue: 1600,
    attackCooldownFrames: 85,
    telegraphFrames: 30,
  },
  ACOLYTE_BOMBER: {
    kind: 'ACOLYTE_BOMBER',
    name: 'Explosive Acolyte',
    width: 14,
    height: 20,
    hp: 2,
    speed: 1.3,
    scoreValue: 120,
    attackCooldownFrames: 90,
    telegraphFrames: 20,
  },
};

export interface BossConfig {
  id: BossId;
  name: string;
  title: string;
  width: number;
  height: number;
  hp: number;
  scoreValue: number;
  parts: readonly {
    id: string;
    name: string;
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
    hp: number;
    scoreValue: number;
  }[];
}

export const BOSS_CONFIGS: Record<BossId, BossConfig> = {
  VOSS: {
    id: 'VOSS',
    name: 'COMMANDANT VOSS',
    title: 'SYNDICATE WARLORD',
    width: 36,
    height: 46,
    hp: 110,
    scoreValue: 5000,
    parts: [
      { id: 'GATLING', name: 'Gatling Arm', offsetX: -12, offsetY: 14, width: 14, height: 12, hp: 32, scoreValue: 800 },
      { id: 'REACTOR', name: 'Shoulder Core', offsetX: 10, offsetY: 4, width: 12, height: 12, hp: 32, scoreValue: 900 },
    ],
  },
  KESTREL: {
    id: 'KESTREL',
    name: 'MADAME KESTREL',
    title: 'ARISTOCRAT AERIAL ACE',
    width: 40,
    height: 30,
    hp: 125,
    scoreValue: 6500,
    parts: [
      { id: 'LEFT_WING', name: 'Port Thruster', offsetX: -14, offsetY: 6, width: 14, height: 14, hp: 34, scoreValue: 950 },
      { id: 'RIGHT_WING', name: 'Starboard Thruster', offsetX: 30, offsetY: 6, width: 14, height: 14, hp: 34, scoreValue: 950 },
    ],
  },
  TALLOW: {
    id: 'TALLOW',
    name: 'BROTHER TALLOW',
    title: 'SEVENTH SUN DEMOLITIONIST',
    width: 32,
    height: 40,
    hp: 140,
    scoreValue: 8000,
    parts: [
      { id: 'MORTAR_PACK', name: 'Censer Mortar', offsetX: 6, offsetY: -6, width: 18, height: 12, hp: 38, scoreValue: 1100 },
      { id: 'RELIC_SHIELD', name: 'Blast Buckler', offsetX: -6, offsetY: 12, width: 10, height: 20, hp: 38, scoreValue: 1100 },
    ],
  },
  ISHIKAWA: {
    id: 'ISHIKAWA',
    name: 'DR. ISHIKAWA SOL',
    title: 'SYNDICATE BIO-ENGINEER',
    width: 56,
    height: 44,
    hp: 165,
    scoreValue: 10000,
    parts: [
      { id: 'ACID_SAC', name: 'Mutagen Tank', offsetX: 6, offsetY: 16, width: 16, height: 16, hp: 42, scoreValue: 1200 },
      { id: 'BIO_CLAW', name: 'Crusher Maw', offsetX: -10, offsetY: 22, width: 16, height: 16, hp: 42, scoreValue: 1200 },
      { id: 'PILOT_POD', name: 'Canopy Turret', offsetX: 18, offsetY: -4, width: 18, height: 14, hp: 45, scoreValue: 1500 },
    ],
  },
  SEVENTH_SUN: {
    id: 'SEVENTH_SUN',
    name: 'THE SEVENTH SUN',
    title: 'SYNDICATE AI FORTRESS CORE',
    width: 64,
    height: 72,
    hp: 220,
    scoreValue: 15000,
    parts: [
      { id: 'UPPER_NODE', name: 'Solar Array', offsetX: 16, offsetY: 2, width: 32, height: 14, hp: 50, scoreValue: 1500 },
      { id: 'LEFT_LASER', name: 'Port Emitter', offsetX: -6, offsetY: 28, width: 14, height: 18, hp: 50, scoreValue: 1500 },
      { id: 'RIGHT_LASER', name: 'Starboard Emitter', offsetX: 56, offsetY: 28, width: 14, height: 18, hp: 50, scoreValue: 1500 },
    ],
  },
};
