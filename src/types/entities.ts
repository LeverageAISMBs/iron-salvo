import type { AimDir, HeroId, WeaponId, WeaponSlot } from './game';

export type PlayerAnimState =
  | 'IDLE'
  | 'RUN'
  | 'JUMP'
  | 'CROUCH'
  | 'SLIDE'
  | 'CLIMB'
  | 'BIKE'
  | 'DEAD'
  | 'VICTORY';

export interface PlayerEntity {
  id: 1 | 2;
  active: boolean;
  hero: HeroId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  facing: 1 | -1;
  aimDir: AimDir;
  onGround: boolean;
  onRope: boolean;
  coyoteFrames: number;
  jumpBufferFrames: number;
  dropThroughFrames: number;
  crouching: boolean;
  slideFrames: number;
  slideCooldown: number;
  animState: PlayerAnimState;
  animTimer: number;
  walkDistance: number;
  lives: number;
  score: number;
  combo: number;
  comboTimer: number;
  grenades: number;
  weapons: WeaponSlot[];
  activeWeaponIndex: number;
  fireCooldown: number;
  switchCooldown: number;
  chargeFrames: number;
  muzzleFlashFrames: number;
  invulnFrames: number;
  respawnFrames: number;
  dead: boolean;
  kills: number;
  shotsFired: number;
  shotsHit: number;
  deathsThisStage: number;
}

export type EnemyKind =
  | 'RIFLEMAN'
  | 'SHIELD_TROOPER'
  | 'JETPACK_RAIDER'
  | 'MORTAR_CREW'
  | 'HOUND_DRONE'
  | 'NINJA_SABOTEUR'
  | 'TURRET_NEST'
  | 'CARRIER_DRONE'
  | 'MINI_HALFTRACK'
  | 'MINI_GUNSHIP'
  | 'MINI_WALKER'
  | 'ACOLYTE_BOMBER';

export interface EnemyEntity {
  active: boolean;
  uid: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  onGround: boolean;
  stateTimer: number;
  attackCooldown: number;
  telegraphFrames: number;
  hitFlashFrames: number;
  koTimer: number;
  dying: boolean;
  animFrame: number;
  scoreValue: number;
  dropWeapon?: WeaponId | undefined;
  dropGrenade?: boolean | undefined;
  shieldFront?: boolean | undefined;
  wallAttached?: 'CEILING' | 'WALL_LEFT' | 'WALL_RIGHT' | undefined;
  patrolMinX: number;
  patrolMaxX: number;
  baseY: number;
}

export type BossId =
  | 'VOSS'
  | 'KESTREL'
  | 'TALLOW'
  | 'ISHIKAWA'
  | 'SEVENTH_SUN';

export interface BossPart {
  id: string;
  name: string;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  hitFlashFrames: number;
  scoreValue: number;
}

export interface BossEntity {
  active: boolean;
  id: BossId;
  name: string;
  title: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  facing: 1 | -1;
  state: string;
  stateTimer: number;
  telegraphFrames: number;
  attackIndex: number;
  hitFlashFrames: number;
  defeated: boolean;
  defeatTimer: number;
  parts: BossPart[];
  arenaLeft: number;
  arenaRight: number;
  arenaFloorY: number;
  invulnFrames: number;
}

export type ProjectileOwner = 'P1' | 'P2' | 'ENEMY';

export type ProjectileKind =
  | 'SMG'
  | 'SHOTGUN'
  | 'ARC'
  | 'BUZZSAW'
  | 'MISSILE'
  | 'FLAME'
  | 'RAIL'
  | 'GRENADE'
  | 'ENEMY_BULLET'
  | 'MORTAR_SHELL'
  | 'SHURIKEN'
  | 'FEATHER_BLADE'
  | 'SHOCKWAVE'
  | 'LASER_ORB'
  | 'ACID_GLOB';

export interface ProjectileEntity {
  active: boolean;
  owner: ProjectileOwner;
  kind: ProjectileKind;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  pierceLeft: number;
  bouncesLeft: number;
  lifeFrames: number;
  maxLifeFrames: number;
  gravity: number;
  color: string;
  coreColor: string;
  blastRadius: number;
  homingTargetUid: number;
  chainCount: number;
  hitUids: number[];
  angle: number;
}

export interface ParticleEntity {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  lifeFrames: number;
  maxLifeFrames: number;
  gravity: number;
  isDebris: boolean;
  isShell: boolean;
  bounce: boolean;
}

export interface FirePatchEntity {
  active: boolean;
  owner: 'P1' | 'P2' | 'ENEMY';
  x: number;
  y: number;
  width: number;
  height: number;
  lifeFrames: number;
  damageTick: number;
  damage: number;
}

export type PickupKind = 'WEAPON' | 'GRENADE' | 'ONE_UP' | 'MEDAL';

export interface PickupEntity {
  active: boolean;
  kind: PickupKind;
  weaponId?: WeaponId | undefined;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  lifeFrames: number;
  bobPhase: number;
}

export interface FloatingTextEntity {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  lifeFrames: number;
}
