export type GameScreenState =
  | 'TITLE'
  | 'MODE_SELECT'
  | 'CHAR_SELECT'
  | 'CONTROLS'
  | 'OPTIONS'
  | 'HIGH_SCORES'
  | 'STAGE_INTRO'
  | 'PLAYING'
  | 'PAUSED'
  | 'CONTINUE'
  | 'STAGE_CLEAR'
  | 'GAME_OVER'
  | 'VICTORY';

export type Difficulty = 'EASY' | 'ARCADE' | 'HARD';

export type ControlLayoutId = 'ARROWS_SPACE' | 'WASD_SPACE' | 'CLASSIC_ARCADE';

export type HeroId = 'ROOK' | 'VEGA';

export type WeaponId =
  | 'WARDOG'
  | 'HELLFAN'
  | 'ARC_LANCE'
  | 'BUZZSAW'
  | 'HORNET'
  | 'MAGMA'
  | 'WIDOWMAKER';

export type AimDir =
  | 'RIGHT'
  | 'UP_RIGHT'
  | 'UP'
  | 'UP_LEFT'
  | 'LEFT'
  | 'DOWN_LEFT'
  | 'DOWN'
  | 'DOWN_RIGHT';

export interface WeaponSlot {
  id: WeaponId;
  level: 1 | 2 | 3;
}

export interface PlayerInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  shoot: boolean;
  shootJustPressed: boolean;
  jump: boolean;
  jumpJustPressed: boolean;
  jumpJustReleased: boolean;
  switchWeaponJustPressed: boolean;
  aimLock: boolean;
  grenadeJustPressed: boolean;
  startJustPressed: boolean;
}

export interface GameSettings {
  volume: number; // 0.0 to 1.0
  muted: boolean;
  crtEnabled: boolean;
  difficulty: Difficulty;
  controlLayout: ControlLayoutId;
}

export interface HighScoreEntry {
  initials: string;
  score: number;
  stage: number;
  hero: HeroId;
  difficulty: Difficulty;
  date: string;
}

export interface StageTally {
  stageIndex: number;
  stageName: string;
  kills: number;
  shotsFired: number;
  shotsHit: number;
  accuracyPct: number;
  clearTimeSec: number;
  timeBonus: number;
  noDeathBonus: number;
  totalStageBonus: number;
  deathsThisStage: number;
}

export interface HudSnapshot {
  screen: GameScreenState;
  campaignRunId: number;
  playerCount: 1 | 2;
  stageIndex: number;
  stageName: string;
  credits: number;
  continueTimer: number;
  p1: PlayerHudState;
  p2: PlayerHudState | null;
  boss: BossHudState | null;
  announcerText: string;
  announcerSubtext: string;
  announcerTimer: number;
  attractMode: boolean;
  tally: StageTally | null;
  finalScore: number;
  qualifiesHighScore: boolean;
}

export interface PlayerHudState {
  active: boolean;
  hero: HeroId;
  lives: number;
  score: number;
  combo: number;
  comboTimer: number;
  grenades: number;
  weapons: WeaponSlot[];
  activeWeaponIndex: number;
  chargeRatio: number;
  dead: boolean;
}

export interface BossHudState {
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  phase: number;
  partsAlive: number;
  partsTotal: number;
}

export interface WeaponConfig {
  id: WeaponId;
  name: string;
  shortTag: string;
  letter: string;
  color: string;
  accentColor: string;
  description: string;
  damageByLevel: readonly [number, number, number];
  fireRateFramesByLevel: readonly [number, number, number];
  speedByLevel: readonly [number, number, number];
  spreadRadByLevel: readonly [number, number, number];
  pelletCountByLevel: readonly [number, number, number];
  pierceByLevel: readonly [number, number, number];
  maxRangePx: number;
  isChargeWeapon?: boolean | undefined;
  isBeam?: boolean | undefined;
  isRicochet?: boolean | undefined;
  isHoming?: boolean | undefined;
  isFlame?: boolean | undefined;
}

export interface HeroConfig {
  id: HeroId;
  firstName: string;
  lastName: string;
  fullName: string;
  codename: string;
  role: string;
  passiveTitle: string;
  passiveDesc: string;
  moveSpeed: number;
  weaponSwitchFrames: number;
  grenadeRadiusMult: number;
  stats: {
    firepower: number; // 1..5
    mobility: number; // 1..5
    explosives: number; // 1..5
  };
  palette: {
    skin: string;
    skinShade: string;
    primary: string;
    primaryShade: string;
    secondary: string;
    accent: string;
    hair: string;
    metal: string;
  };
}
