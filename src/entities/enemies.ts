import { ENEMY_CONFIGS } from '../data/enemies';
import { MINI_BOSS_GRIDS } from '../data/sprites';
import { resolveHorizontalTileCollision, resolveVerticalTileCollision } from '../engine/collision';
import type { ObjectPool } from '../engine/pool';
import { DIFFICULTY_MODIFIERS } from '../engine/rules';
import { spriteBank } from '../engine/sprites';
import type {
  EnemyEntity,
  EnemyKind,
  ParticleEntity,
  PlayerEntity,
  ProjectileEntity,
} from '../types/entities';
import type { Difficulty, WeaponId } from '../types/game';
import { INTERNAL_WIDTH, type StageConfig } from '../types/level';
import { spawnParticleBurst, spawnProjectile } from './projectiles';

let nextEnemyUid = 1;

export function makeEmptyEnemy(): EnemyEntity {
  return {
    active: false,
    uid: 0,
    kind: 'RIFLEMAN',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    width: 14,
    height: 22,
    hp: 3,
    maxHp: 3,
    facing: -1,
    onGround: false,
    stateTimer: 0,
    attackCooldown: 60,
    telegraphFrames: 0,
    hitFlashFrames: 0,
    koTimer: 0,
    dying: false,
    animFrame: 0,
    scoreValue: 150,
    patrolMinX: 0,
    patrolMaxX: 0,
    baseY: 0,
  };
}

export function spawnEnemy(
  pool: ObjectPool<EnemyEntity>,
  kind: EnemyKind,
  x: number,
  y: number,
  difficulty: Difficulty,
  opts?: {
    facing?: 1 | -1 | undefined;
    dropWeapon?: WeaponId | undefined;
    dropGrenade?: boolean | undefined;
    wallAttached?: 'CEILING' | 'WALL_LEFT' | 'WALL_RIGHT' | undefined;
    patrolMinX?: number | undefined;
    patrolMaxX?: number | undefined;
  }
): EnemyEntity | null {
  const e = pool.acquire();
  if (!e) return null;
  const cfg = ENEMY_CONFIGS[kind];
  const diff = DIFFICULTY_MODIFIERS[difficulty];

  e.uid = nextEnemyUid++;
  e.kind = kind;
  e.x = x;
  e.y = y;
  e.vx = 0;
  e.vy = 0;
  e.width = cfg.width;
  e.height = cfg.height;
  e.maxHp = Math.max(1, Math.round(cfg.hp * diff.enemyHpMult));
  e.hp = e.maxHp;
  e.facing = opts?.facing ?? -1;
  e.onGround = false;
  e.stateTimer = 0;
  e.attackCooldown = Math.round(cfg.attackCooldownFrames * diff.enemyFireRateMult * (0.6 + Math.random() * 0.4));
  e.telegraphFrames = 0;
  e.hitFlashFrames = 0;
  e.koTimer = 0;
  e.dying = false;
  e.animFrame = 0;
  e.scoreValue = cfg.scoreValue;
  e.dropWeapon = opts?.dropWeapon;
  e.dropGrenade = opts?.dropGrenade;
  e.shieldFront = cfg.shieldFront;
  e.wallAttached = opts?.wallAttached;
  e.patrolMinX = opts?.patrolMinX ?? x - 64;
  e.patrolMaxX = opts?.patrolMaxX ?? x + 64;
  e.baseY = y;
  return e;
}

function nearestPlayer(e: EnemyEntity, players: readonly PlayerEntity[]): PlayerEntity | null {
  let best: PlayerEntity | null = null;
  let bestDist = Infinity;
  for (const p of players) {
    if (!p.active || p.dead) continue;
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

export function updateEnemies(
  pool: ObjectPool<EnemyEntity>,
  stage: StageConfig,
  players: readonly PlayerEntity[],
  projectiles: ObjectPool<ProjectileEntity>,
  particles: ObjectPool<ParticleEntity>,
  camX: number,
  difficulty: Difficulty
): void {
  const diff = DIFFICULTY_MODIFIERS[difficulty];
  let activeAttackBudget = 0;

  for (const e of pool.items) {
    if (!e.active) continue;

    if (e.hitFlashFrames > 0) e.hitFlashFrames--;

    // KO topple / dissolve transition
    if (e.dying) {
      e.koTimer--;
      e.x += e.vx;
      e.y += e.vy;
      e.vy += 0.18;
      if (e.koTimer <= 0) {
        e.active = false;
      }
      continue;
    }

    // Despawn far behind camera
    if (e.x < camX - 110) {
      e.active = false;
      continue;
    }

    e.stateTimer++;
    if (e.stateTimer % 8 === 0) e.animFrame = (e.animFrame + 1) % 4;
    const target = nearestPlayer(e, players);
    const cfg = ENEMY_CONFIGS[e.kind];

    if (e.kind === 'CARRIER_DRONE') {
      // Flies left-to-right or right-to-left across upper sky with gentle sine wave
      e.vx = -cfg.speed;
      e.x += e.vx;
      e.y = e.baseY + Math.sin(e.stateTimer * 0.08) * 10;
      if (e.x < camX - 48) {
        e.active = false;
      }
      continue;
    }

    if (target) {
      const dx = target.x - e.x;
      const dy = target.y - e.y;
      if (e.kind === 'SHIELD_TROOPER') {
        // Shield Trooper commits to facing direction; turns every 45 frames when not mid-telegraph
        if (e.stateTimer % 45 === 0 && e.telegraphFrames === 0) {
          e.facing = dx >= 0 ? 1 : -1;
        }
      } else if (e.kind !== 'HOUND_DRONE' && e.kind !== 'MINI_HALFTRACK') {
        e.facing = dx >= 0 ? 1 : -1;
      }

      // Movement policy per archetype (respects patrolMinX / patrolMaxX where configured)
      switch (e.kind) {
        case 'RIFLEMAN': {
          // Runs into medium range, stops to aim & fire, clamped to patrol range
          if (Math.abs(dx) > 135) {
            e.vx = e.facing * cfg.speed;
          } else if (Math.abs(dx) < 55) {
            e.vx = -e.facing * cfg.speed * 0.6;
          } else {
            e.vx = 0;
          }
          if ((e.vx < 0 && e.x <= e.patrolMinX) || (e.vx > 0 && e.x >= e.patrolMaxX)) {
            e.vx = 0;
          }
          break;
        }
        case 'SHIELD_TROOPER': {
          // Advances steadily behind front riot shield within patrol bounds
          e.vx = Math.abs(dx) > 48 ? e.facing * cfg.speed : 0;
          if ((e.vx < 0 && e.x <= e.patrolMinX) || (e.vx > 0 && e.x >= e.patrolMaxX)) {
            e.vx = 0;
          }
          break;
        }
        case 'JETPACK_RAIDER': {
          // Strafes in the air above player
          const desiredX = target.x + (e.uid % 2 === 0 ? 85 : -85);
          e.vx = Math.max(-cfg.speed, Math.min(cfg.speed, (desiredX - e.x) * 0.03));
          const desiredY = Math.max(24, target.y - 68 + Math.sin(e.stateTimer * 0.07) * 18);
          e.vy = (desiredY - e.y) * 0.08;
          break;
        }
        case 'MORTAR_CREW': {
          e.vx = 0;
          break;
        }
        case 'HOUND_DRONE': {
          // Fast ground rusher that leaps when close
          if (e.onGround) {
            e.facing = dx >= 0 ? 1 : -1;
            e.vx = e.facing * cfg.speed;
            if (Math.abs(dx) < 62 && Math.abs(dx) > 20 && e.stateTimer % 45 === 0) {
              e.vy = -3.4;
              e.onGround = false;
            }
          }
          break;
        }
        case 'NINJA_SABOTEUR': {
          // Agile dash & periodic high wall/air jumps
          e.vx = e.facing * cfg.speed * (Math.abs(dx) < 50 ? -0.8 : 1);
          if (e.onGround && e.stateTimer % 70 === 0) {
            e.vy = -4.3;
            e.onGround = false;
          }
          break;
        }
        case 'TURRET_NEST': {
          e.vx = 0;
          e.vy = 0;
          break;
        }
        case 'ACOLYTE_BOMBER': {
          // Charges toward player; detonates if very close
          e.vx = e.facing * cfg.speed;
          if (Math.abs(dx) < 18 && Math.abs(dy) < 20) {
            e.hp = 0;
            e.dying = true;
            e.koTimer = 6;
            spawnParticleBurst(particles, e.x + 7, e.y + 10, 14, ['#F97316', '#FEF08A', '#DC2626'], 2.5, 22, true);
            spawnProjectile(projectiles, {
              owner: 'ENEMY',
              kind: 'SHOCKWAVE',
              x: e.x + 7,
              y: e.y + 10,
              vx: -1.6,
              vy: 0,
              radius: 5,
              damage: 1,
              lifeFrames: 20,
              color: '#F97316',
            });
            spawnProjectile(projectiles, {
              owner: 'ENEMY',
              kind: 'SHOCKWAVE',
              x: e.x + 7,
              y: e.y + 10,
              vx: 1.6,
              vy: 0,
              radius: 5,
              damage: 1,
              lifeFrames: 20,
              color: '#F97316',
            });
            continue;
          }
          break;
        }
        case 'MINI_HALFTRACK': {
          e.facing = dx >= 0 ? 1 : -1;
          e.vx = Math.abs(dx) > 105 ? e.facing * cfg.speed : Math.sin(e.stateTimer * 0.04) * 0.45;
          break;
        }
        case 'MINI_GUNSHIP': {
          const hoverX = camX + 275 + Math.sin(e.stateTimer * 0.03) * 60;
          e.vx = (hoverX - e.x) * 0.05;
          e.vy = (64 + Math.cos(e.stateTimer * 0.05) * 18 - e.y) * 0.08;
          break;
        }
        case 'MINI_WALKER': {
          e.facing = dx >= 0 ? 1 : -1;
          e.vx = Math.abs(dx) > 95 ? e.facing * cfg.speed : 0;
          if (e.onGround && e.stateTimer % 110 === 0) {
            e.vy = -3.8;
            e.onGround = false;
          }
          break;
        }
      }
    }

    // Physics for ground vs flying enemies
    if (cfg.flying || e.kind === 'TURRET_NEST') {
      e.x += e.vx;
      e.y += e.vy;
    } else {
      e.vy = Math.min(4.8, e.vy + 0.22 * stage.gravityScale);
      const hRes = resolveHorizontalTileCollision(stage, e.x, e.y, e.width, e.height, e.vx);
      e.x = hRes.x;
      if (hRes.hitWall && e.kind === 'NINJA_SABOTEUR') {
        e.vy = -3.9; // wall-jump!
      }
      const vRes = resolveVerticalTileCollision(stage, e.x, e.y, e.width, e.height, e.vy, false);
      e.y = vRes.y;
      e.vy = vRes.vy;
      e.onGround = vRes.onGround;
    }

    // Attack telegraph & fire (respecting crowd attack token pool)
    if (!target || e.x > camX + INTERNAL_WIDTH + 16) continue;

    if (e.telegraphFrames > 0) {
      e.telegraphFrames--;
      if (e.telegraphFrames === 0) {
        fireEnemyWeapon(e, target, projectiles);
        e.attackCooldown = Math.round(cfg.attackCooldownFrames * diff.enemyFireRateMult);
      }
      } else {
        e.attackCooldown--;
        if (e.attackCooldown <= 0 && activeAttackBudget < 4) {
          e.telegraphFrames = cfg.telegraphFrames;
          activeAttackBudget++;
        }
      }
    }
  }

function fireEnemyWeapon(
  e: EnemyEntity,
  target: PlayerEntity,
  projectiles: ObjectPool<ProjectileEntity>
): void {
  const cx =
    e.wallAttached === 'WALL_LEFT'
      ? e.x + e.width - 2
      : e.wallAttached === 'WALL_RIGHT'
      ? e.x + 2
      : e.x + e.width * 0.5;
  const cy = e.wallAttached === 'CEILING' ? e.y + e.height - 3 : e.y + e.height * 0.4;
  const tx = target.x + target.width * 0.5;
  const ty = target.y + target.height * 0.5;
  const angle = Math.atan2(ty - cy, tx - cx);

  switch (e.kind) {
    case 'RIFLEMAN':
    case 'SHIELD_TROOPER':
    case 'TURRET_NEST':
      spawnProjectile(projectiles, {
        owner: 'ENEMY',
        kind: 'ENEMY_BULLET',
        x: cx,
        y: cy,
        vx: Math.cos(angle) * 2.4,
        vy: Math.sin(angle) * 2.4,
        radius: 2.5,
        damage: 1,
        lifeFrames: 160,
        color: '#EF4444',
        coreColor: '#FEF08A',
      });
      break;
    case 'JETPACK_RAIDER':
      for (const offset of [-0.14, 0.14]) {
        spawnProjectile(projectiles, {
          owner: 'ENEMY',
          kind: 'ENEMY_BULLET',
          x: cx,
          y: cy,
          vx: Math.cos(angle + offset) * 2.5,
          vy: Math.sin(angle + offset) * 2.5,
          radius: 2.5,
          damage: 1,
          lifeFrames: 150,
          color: '#F97316',
        });
      }
      break;
    case 'MORTAR_CREW': {
      const dist = Math.max(-180, Math.min(180, tx - cx));
      spawnProjectile(projectiles, {
        owner: 'ENEMY',
        kind: 'MORTAR_SHELL',
        x: cx,
        y: e.y + 4,
        vx: dist * 0.025,
        vy: -3.9,
        radius: 3.5,
        damage: 1,
        lifeFrames: 95,
        gravity: 0.11,
        color: '#EF4444',
        blastRadius: 22,
      });
      break;
    }
    case 'NINJA_SABOTEUR':
      for (const offset of [-0.22, 0, 0.22]) {
        spawnProjectile(projectiles, {
          owner: 'ENEMY',
          kind: 'SHURIKEN',
          x: cx,
          y: cy,
          vx: Math.cos(angle + offset) * 2.9,
          vy: Math.sin(angle + offset) * 2.9,
          radius: 2.5,
          damage: 1,
          lifeFrames: 120,
          color: '#A855F7',
        });
      }
      break;
    case 'MINI_HALFTRACK':
      for (let i = -1; i <= 1; i++) {
        spawnProjectile(projectiles, {
          owner: 'ENEMY',
          kind: 'ENEMY_BULLET',
          x: cx + e.facing * 14,
          y: e.y + 6,
          vx: Math.cos(angle + i * 0.18) * 2.7,
          vy: Math.sin(angle + i * 0.18) * 2.7,
          radius: 3,
          damage: 1,
          lifeFrames: 150,
          color: '#F97316',
        });
      }
      break;
    case 'MINI_GUNSHIP':
      for (let i = 0; i < 4; i++) {
        spawnProjectile(projectiles, {
          owner: 'ENEMY',
          kind: 'ENEMY_BULLET',
          x: cx - 8 + i * 6,
          y: e.y + e.height,
          vx: (i - 1.5) * 0.7,
          vy: 2.4,
          radius: 3,
          damage: 1,
          lifeFrames: 120,
          color: '#EF4444',
        });
      }
      break;
    case 'MINI_WALKER':
      spawnProjectile(projectiles, {
        owner: 'ENEMY',
        kind: 'LASER_ORB',
        x: cx + e.facing * 12,
        y: e.y + 12,
        vx: Math.cos(angle) * 3.1,
        vy: Math.sin(angle) * 3.1,
        radius: 4,
        damage: 1,
        lifeFrames: 140,
        color: '#22D3EE',
      });
      break;
  }
}

export function renderEnemies(
  ctx: CanvasRenderingContext2D,
  pool: ObjectPool<EnemyEntity>,
  camX: number,
  camY: number
): void {
  for (const e of pool.items) {
    if (!e.active) continue;
    const sx = Math.round(e.x - camX);
    const sy = Math.round(e.y - camY);
    if (sx < -64 || sx > INTERNAL_WIDTH + 64) continue;

    const flash = e.hitFlashFrames > 0;

    // Telegraph warning flash/reticle before attack
    if (e.telegraphFrames > 0 && !e.dying) {
      ctx.fillStyle = Math.floor(e.telegraphFrames / 3) % 2 === 0 ? '#FEF08A' : '#EF4444';
      ctx.fillRect(sx + Math.round(e.width * 0.5) - 2, sy - 6, 4, 4);
    }

    // Mini-bosses rendered via palette-indexed pixel grids
    if (e.kind === 'MINI_HALFTRACK') {
      spriteBank.drawCustomGrid(
        ctx,
        'MINI_HALFTRACK',
        MINI_BOSS_GRIDS.MINI_HALFTRACK.rows,
        MINI_BOSS_GRIDS.MINI_HALFTRACK.palette,
        sx,
        sy,
        e.facing,
        flash
      );
      drawMiniHealthBar(ctx, sx, sy - 6, e.width, e.hp, e.maxHp);
      continue;
    }

    if (e.kind === 'MINI_GUNSHIP') {
      const frameKey = e.stateTimer % 4 < 2 ? 'MINI_GUNSHIP_A' : 'MINI_GUNSHIP_B';
      const grid = MINI_BOSS_GRIDS[frameKey];
      spriteBank.drawCustomGrid(ctx, frameKey, grid.rows, grid.palette, sx, sy, e.facing, flash);
      drawMiniHealthBar(ctx, sx, sy - 8, e.width, e.hp, e.maxHp);
      continue;
    }

    if (e.kind === 'MINI_WALKER') {
      const frameKey = e.animFrame % 2 === 0 ? 'MINI_WALKER_A' : 'MINI_WALKER_B';
      const grid = MINI_BOSS_GRIDS[frameKey];
      spriteBank.drawCustomGrid(ctx, frameKey, grid.rows, grid.palette, sx, sy, e.facing, flash);
      drawMiniHealthBar(ctx, sx, sy - 6, e.width, e.hp, e.maxHp);
      continue;
    }

    spriteBank.drawEnemy(ctx, e.kind, sx, sy, e.facing, flash, e.wallAttached);

    // Carrier drone glowing payload capsule
    if (e.kind === 'CARRIER_DRONE' && e.dropWeapon) {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(sx + 8, sy + 10, 6, 4);
    }
  }
}

function drawMiniHealthBar(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  width: number,
  hp: number,
  maxHp: number
): void {
  ctx.fillStyle = '#090D16';
  ctx.fillRect(sx, sy, width, 4);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(sx + 1, sy + 1, Math.round(((width - 2) * Math.max(0, hp)) / maxHp), 2);
}
