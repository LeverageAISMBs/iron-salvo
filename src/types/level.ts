import type { BossId, EnemyKind } from './entities';
import type { WeaponId } from './game';

export const INTERNAL_WIDTH = 384;
export const INTERNAL_HEIGHT = 216;
export const TILE_SIZE = 16;

export type TileKind =
  | 0 // Empty
  | 1 // Solid ground / stone / steel
  | 2 // One-way platform (can jump up through, drop down with Down+Jump)
  | 3 // Conveyor right
  | 4 // Conveyor left
  | 5 // Hazard spikes / lava / electric pit
  | 6 // Climbable rope / ladder
  | 7; // Destructible crate / barricade

export interface TriggerSpawn {
  id: string;
  triggerX: number;
  kind: EnemyKind;
  x: number;
  y: number;
  facing?: 1 | -1 | undefined;
  dropWeapon?: WeaponId | undefined;
  dropGrenade?: boolean | undefined;
  wallAttached?: 'CEILING' | 'WALL_LEFT' | 'WALL_RIGHT' | undefined;
  patrolMinX?: number | undefined;
  patrolMaxX?: number | undefined;
}

export interface SetPieceZone {
  id: string;
  kind:
    | 'WATERFALL'
    | 'ROPE_BRIDGE'
    | 'FORTRESS_GATE'
    | 'OIL_FIRE_JET'
    | 'CONVEYOR_DECK'
    | 'AVALANCHE_ZONE'
    | 'ROPE_CLIMB'
    | 'MOTORBIKE_CHASE'
    | 'LOW_GRAVITY'
    | 'LASER_GRID'
    | 'ESCAPE_SHAFT';
  xStart: number;
  xEnd: number;
  yTop: number;
  yBottom: number;
  periodFrames?: number | undefined;
  shuttleX?: number | undefined;
}

export interface ParallaxLayerConfig {
  speedFactor: number;
  kind:
    | 'CANOPY_MOUNTAINS'
    | 'RIVER_MIST'
    | 'JUNGLE_TREES'
    | 'REFINERY_SMOKE'
    | 'OIL_DERRICKS'
    | 'PIPE_SILHOUETTE'
    | 'SNOW_PEAKS'
    | 'MONASTERY_TOWERS'
    | 'PINE_RIDGE'
    | 'NEON_SKYLINE'
    | 'HIGHWAY_PILLARS'
    | 'HOLOGRAM_SIGNS'
    | 'EARTH_ORBIT'
    | 'ELEVATOR_TRUSS'
    | 'FORTRESS_CORE_BG';
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}

export interface StagePalette {
  skyTop: string;
  skyBottom: string;
  groundTop: string;
  groundFill: string;
  groundDetail: string;
  platformTop: string;
  platformFill: string;
  hazardColor: string;
  accent: string;
}

export interface StageConfig {
  id: number; // 1..5
  name: string;
  subtitle: string;
  widthTiles: number;
  heightTiles: number;
  tiles: Uint8Array;
  palette: StagePalette;
  parallax: readonly [ParallaxLayerConfig, ParallaxLayerConfig, ParallaxLayerConfig];
  spawns: TriggerSpawn[];
  setPieces: SetPieceZone[];
  bossId: BossId;
  bossArenaX: number;
  bossFloorY: number;
  spawnY: number;
  gravityScale: number;
  isAutoScrollVehicle?: boolean | undefined;
  autoScrollSpeed?: number | undefined;
  verticalClimbSection?: {
    xStart: number;
    xEnd: number;
    topY: number;
    bottomY: number;
  } | undefined;
  weather: 'NONE' | 'RAIN' | 'SNOW' | 'ASH' | 'SPARKS';
  musicTheme: 'JUNGLE' | 'REFINERY' | 'MONASTERY' | 'MEGACITY' | 'ORBITAL';
}
