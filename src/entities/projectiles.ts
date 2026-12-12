import { getTileAt, isSolidTile } from '../engine/collision';
import type { ObjectPool } from '../engine/pool';
import type {
  EnemyEntity,
  FirePatchEntity,
  FloatingTextEntity,
  ParticleEntity,
  ProjectileEntity,
  ProjectileKind,
  ProjectileOwner,
} from '../types/entities';
import { INTERNAL_HEIGHT, INTERNAL_WIDTH, TILE_SIZE, type StageConfig } from '../types/level';

export function makeEmptyProjectile(): ProjectileEntity {
  return {
    active: false,
    owner: 'P1',
    kind: 'SMG',
    x: 0,
    y: 0,
    prevX: 0,
    prevY: 0,
    vx: 0,
    vy: 0,
    radius: 3,
    damage: 1,
    pierceLeft: 0,
    bouncesLeft: 0,
    lifeFrames: 0,
    maxLifeFrames: 60,
    gravity: 0,
    color: '#FBBF24',
    coreColor: '#FFFFFF',
    blastRadius: 0,
    homingTargetUid: -1,
    chainCount: 0,
    hitUids: [],
    angle: 0,
  };
}

export function makeEmptyParticle(): ParticleEntity {
  return {
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 2,
    color: '#FBBF24',
    lifeFrames: 0,
    maxLifeFrames: 20,
    gravity: 0.12,
    isDebris: false,
    isShell: false,
    bounce: false,
  };
}

export function makeEmptyFirePatch(): FirePatchEntity {
  return {
    active: false,
    owner: 'P1',
    x: 0,
    y: 0,
    width: 14,
    height: 6,
    lifeFrames: 0,
    damageTick: 0,
    damage: 0.35,
  };
}

export function makeEmptyFloatingText(): FloatingTextEntity {
  return {
    active: false,
    x: 0,
    y: 0,
    vy: -0.4,
    text: '',
    color: '#FFFFFF',
    lifeFrames: 40,
  };
}

export function spawnProjectile(
  pool: ObjectPool<ProjectileEntity>,
  params: {
    owner: ProjectileOwner;
    kind: ProjectileKind;
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    damage: number;
    pierceLeft?: number;
    bouncesLeft?: number;
    lifeFrames: number;
    gravity?: number;
    color: string;
    coreColor?: string;
    blastRadius?: number;
    chainCount?: number;
  }
): ProjectileEntity | null {
  const b = pool.acquire();
  if (!b) return null;
  b.owner = params.owner;
  b.kind = params.kind;
  b.x = params.x;
  b.y = params.y;
  b.prevX = params.x;
  b.prevY = params.y;
  b.vx = params.vx;
  b.vy = params.vy;
  b.radius = params.radius;
  b.damage = params.damage;
  b.pierceLeft = params.pierceLeft ?? 0;
  b.bouncesLeft = params.bouncesLeft ?? 0;
  b.lifeFrames = params.lifeFrames;
  b.maxLifeFrames = params.lifeFrames;
  b.gravity = params.gravity ?? 0;
  b.color = params.color;
  b.coreColor = params.coreColor ?? '#FFFFFF';
  b.blastRadius = params.blastRadius ?? 0;
  b.homingTargetUid = -1;
  b.chainCount = params.chainCount ?? 0;
  b.hitUids.length = 0;
  b.angle = Math.atan2(params.vy, params.vx);
  return b;
}

export function spawnParticleBurst(
  pool: ObjectPool<ParticleEntity>,
  x: number,
  y: number,
  count: number,
  colors: readonly string[],
  speedMax = 2.6,
  lifeFrames = 24,
  isDebris = false
): void {
  for (let i = 0; i < count; i++) {
    const pt = pool.acquire();
    if (!pt) continue;
    const angle = Math.random() * Math.PI * 2;
    const spd = 0.5 + Math.random() * speedMax;
    pt.x = x;
    pt.y = y;
    pt.vx = Math.cos(angle) * spd;
    pt.vy = Math.sin(angle) * spd - (isDebris ? 1.2 : 0.3);
    pt.size = isDebris ? 2 + (i % 2) : 1 + (i % 2);
    pt.color = colors[i % colors.length] ?? '#FFFFFF';
    pt.lifeFrames = Math.round(lifeFrames * (0.6 + Math.random() * 0.6));
    pt.maxLifeFrames = pt.lifeFrames;
    pt.gravity = isDebris ? 0.16 : 0.05;
    pt.isDebris = isDebris;
    pt.isShell = false;
    pt.bounce = isDebris;
  }
}

export function spawnShellCasing(
  pool: ObjectPool<ParticleEntity>,
  x: number,
  y: number,
  facing: 1 | -1
): void {
  const pt = pool.acquire();
  if (!pt) return;
  pt.x = x;
  pt.y = y;
  pt.vx = -facing * (0.8 + Math.random() * 0.9);
  pt.vy = -1.6 - Math.random() * 0.8;
  pt.size = 2;
  pt.color = '#FBBF24';
  pt.lifeFrames = 38;
  pt.maxLifeFrames = 38;
  pt.gravity = 0.14;
  pt.isDebris = false;
  pt.isShell = true;
  pt.bounce = true;
}

export function spawnFirePatch(
  pool: ObjectPool<FirePatchEntity>,
  owner: 'P1' | 'P2' | 'ENEMY',
  x: number,
  y: number,
  damage: number
): void {
  const fp = pool.acquire();
  if (!fp) return;
  fp.owner = owner;
  fp.x = x - 7;
  fp.y = y - 6;
  fp.width = 14;
  fp.height = 6;
  fp.lifeFrames = 90;
  fp.damageTick = 0;
  fp.damage = damage;
}

export function spawnFloatingText(
  pool: ObjectPool<FloatingTextEntity>,
  x: number,
  y: number,
  text: string,
  color: string
): void {
  const ft = pool.acquire();
  if (!ft) return;
  ft.x = x;
  ft.y = y;
  ft.vy = -0.45;
  ft.text = text;
  ft.color = color;
  ft.lifeFrames = 42;
}

export function updateProjectiles(
  pool: ObjectPool<ProjectileEntity>,
  particles: ObjectPool<ParticleEntity>,
  firePatches: ObjectPool<FirePatchEntity>,
  stage: StageConfig,
  enemies: readonly EnemyEntity[],
  camX: number,
  onExplode: (b: ProjectileEntity) => void,
  onTileDestroyed?: (tx: number, ty: number) => void
): void {
  for (const b of pool.items) {
    if (!b.active) continue;
    b.prevX = b.x;
    b.prevY = b.y;
    b.lifeFrames--;

    if (b.lifeFrames <= 0) {
      if (b.kind === 'GRENADE' || b.kind === 'MORTAR_SHELL') {
        onExplode(b);
      }
      b.active = false;
      continue;
    }

    // Homing micro-missiles (reuse cached homingTargetUid while valid)
    if (b.kind === 'MISSILE') {
      let bestTarget: EnemyEntity | null = null;
      if (b.homingTargetUid > 0) {
        for (const e of enemies) {
          if (e.active && !e.dying && e.uid === b.homingTargetUid) {
            const dx = e.x + e.width * 0.5 - b.x;
            const dy = e.y + e.height * 0.5 - b.y;
            if (dx * dx + dy * dy <= 210 * 210) {
              bestTarget = e;
            }
            break;
          }
        }
      }
      if (!bestTarget) {
        let bestDist = 180 * 180;
        for (const e of enemies) {
          if (!e.active || e.dying) continue;
          const dx = e.x + e.width * 0.5 - b.x;
          const dy = e.y + e.height * 0.5 - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < bestDist) {
            bestDist = d2;
            bestTarget = e;
          }
        }
        b.homingTargetUid = bestTarget ? bestTarget.uid : -1;
      }
      if (bestTarget) {
        const tx = bestTarget.x + bestTarget.width * 0.5;
        const ty = bestTarget.y + bestTarget.height * 0.5;
        const desiredAngle = Math.atan2(ty - b.y, tx - b.x);
        const speed = Math.hypot(b.vx, b.vy);
        let diff = desiredAngle - b.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        b.angle += Math.max(-0.14, Math.min(0.14, diff));
        b.vx = Math.cos(b.angle) * speed;
        b.vy = Math.sin(b.angle) * speed;
      }
      if (b.lifeFrames % 3 === 0) {
        spawnParticleBurst(particles, b.x, b.y, 1, ['#E879F9', '#CBD5E1'], 0.3, 10, false);
      }
    }

    b.vy += b.gravity;
    const nextX = b.x + b.vx;
    const nextY = b.y + b.vy;

    // Tile collision check
    const tx = Math.floor(nextX / TILE_SIZE);
    const ty = Math.floor(nextY / TILE_SIZE);
    const rawTile = getTileAt(stage, tx, ty);
    const hitTile = isSolidTile(rawTile);

    // Player fire breaks destructible crate tile (7)
    if (
      rawTile === 7 &&
      (b.owner === 'P1' || b.owner === 'P2') &&
      tx >= 0 &&
      tx < stage.widthTiles &&
      ty >= 0 &&
      ty < stage.heightTiles
    ) {
      stage.tiles[ty * stage.widthTiles + tx] = 0;
      onTileDestroyed?.(tx, ty);
      if (b.kind === 'GRENADE') {
        onExplode(b);
        b.active = false;
        continue;
      }
      if (b.kind !== 'RAIL' && b.kind !== 'ARC') {
        if (b.pierceLeft > 0) {
          b.pierceLeft--;
        } else {
          b.active = false;
          continue;
        }
      }
    } else if (hitTile && b.kind !== 'RAIL' && b.kind !== 'ARC') {
      if (b.kind === 'BUZZSAW' && b.bouncesLeft > 0) {
        b.bouncesLeft--;
        const prevTx = Math.floor(b.x / TILE_SIZE);
        const prevTy = Math.floor(b.y / TILE_SIZE);
        if (prevTx !== tx) b.vx = -b.vx;
        if (prevTy !== ty) b.vy = -b.vy;
        b.angle = Math.atan2(b.vy, b.vx);
        spawnParticleBurst(particles, b.x, b.y, 3, ['#A3E635', '#FFFFFF'], 1.4, 10, false);
      } else if (b.kind === 'GRENADE' || b.kind === 'MORTAR_SHELL') {
        onExplode(b);
        b.active = false;
        continue;
      } else if (b.kind === 'FLAME') {
        spawnFirePatch(
          firePatches,
          b.owner === 'ENEMY' ? 'ENEMY' : b.owner,
          b.x,
          ty * TILE_SIZE,
          b.damage * 0.45
        );
        b.active = false;
        continue;
      } else {
        spawnParticleBurst(particles, b.x, b.y, 3, [b.color, '#FFFFFF'], 1.2, 10, false);
        b.active = false;
        continue;
      }
    } else {
      b.x = nextX;
      b.y = nextY;
      if (b.kind === 'BUZZSAW') {
        b.angle += 0.45;
      } else if (b.kind === 'GRENADE' || b.kind === 'MORTAR_SHELL') {
        b.angle += 0.2;
      }
    }

    // Flame leaves ground patch near floor
    if (b.kind === 'FLAME' && b.lifeFrames % 6 === 0) {
      const belowTy = Math.floor((b.y + 6) / TILE_SIZE);
      if (isSolidTile(getTileAt(stage, Math.floor(b.x / TILE_SIZE), belowTy))) {
        spawnFirePatch(
          firePatches,
          b.owner === 'ENEMY' ? 'ENEMY' : b.owner,
          b.x,
          belowTy * TILE_SIZE,
          b.damage * 0.45
        );
      }
    }

    // Despawn far outside screen
    if (
      b.x < camX - 64 ||
      b.x > camX + INTERNAL_WIDTH + 96 ||
      b.y < -64 ||
      b.y > stage.heightTiles * TILE_SIZE + 48
    ) {
      b.active = false;
    }
  }
}

export function updateParticles(
  particles: ObjectPool<ParticleEntity>,
  firePatches: ObjectPool<FirePatchEntity>,
  floatingTexts: ObjectPool<FloatingTextEntity>,
  stage: StageConfig
): void {
  for (const pt of particles.items) {
    if (!pt.active) continue;
    pt.lifeFrames--;
    if (pt.lifeFrames <= 0) {
      pt.active = false;
      continue;
    }
    pt.vy += pt.gravity;
    pt.x += pt.vx;
    pt.y += pt.vy;

    if (pt.bounce && pt.vy > 0) {
      const tx = Math.floor(pt.x / TILE_SIZE);
      const ty = Math.floor((pt.y + pt.size) / TILE_SIZE);
      if (isSolidTile(getTileAt(stage, tx, ty))) {
        pt.y = ty * TILE_SIZE - pt.size;
        pt.vy = -pt.vy * 0.45;
        pt.vx *= 0.7;
      }
    }
  }

  for (const fp of firePatches.items) {
    if (!fp.active) continue;
    fp.lifeFrames--;
    fp.damageTick++;
    if (fp.lifeFrames <= 0) fp.active = false;
  }

  for (const ft of floatingTexts.items) {
    if (!ft.active) continue;
    ft.lifeFrames--;
    ft.y += ft.vy;
    if (ft.lifeFrames <= 0) ft.active = false;
  }
}

export function renderProjectilesAndEffects(
  ctx: CanvasRenderingContext2D,
  projectiles: ObjectPool<ProjectileEntity>,
  particles: ObjectPool<ParticleEntity>,
  firePatches: ObjectPool<FirePatchEntity>,
  floatingTexts: ObjectPool<FloatingTextEntity>,
  camX: number,
  camY: number
): void {
  // Fire patches
  for (const fp of firePatches.items) {
    if (!fp.active) continue;
    const sx = Math.round(fp.x - camX);
    const sy = Math.round(fp.y - camY);
    const flicker = (fp.lifeFrames % 6) < 3;
    ctx.fillStyle = flicker ? '#EF4444' : '#F97316';
    ctx.fillRect(sx, sy + 1, fp.width, fp.height - 1);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(sx + 2, sy - (flicker ? 2 : 1), fp.width - 4, 3);
  }

  // Projectiles
  for (const b of projectiles.items) {
    if (!b.active) continue;
    const sx = Math.round(b.x - camX);
    const sy = Math.round(b.y - camY);

    if (b.kind === 'RAIL') {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(Math.round(b.prevX - camX), Math.round(b.prevY - camY));
      ctx.lineTo(sx, sy);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.round(b.prevX - camX), Math.round(b.prevY - camY));
      ctx.lineTo(sx, sy);
      ctx.stroke();
    } else if (b.kind === 'ARC') {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(Math.round(b.prevX - camX), Math.round(b.prevY - camY));
      const mx = Math.round((b.prevX + b.x) * 0.5 - camX + (Math.random() - 0.5) * 4);
      const my = Math.round((b.prevY + b.y) * 0.5 - camY + (Math.random() - 0.5) * 4);
      ctx.lineTo(mx, my);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
    } else if (b.kind === 'BUZZSAW') {
      ctx.fillStyle = '#A3E635';
      ctx.fillRect(sx - 4, sy - 4, 8, 8);
      ctx.fillStyle = '#FFFFFF';
      const notch = Math.floor(b.angle * 2) % 2 === 0;
      ctx.fillRect(sx - (notch ? 5 : 2), sy - (notch ? 2 : 5), notch ? 10 : 4, notch ? 4 : 10);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(sx - 1, sy - 1, 2, 2);
    } else if (b.kind === 'GRENADE' || b.kind === 'MORTAR_SHELL') {
      ctx.fillStyle = b.kind === 'GRENADE' ? '#84CC16' : '#EF4444';
      ctx.fillRect(sx - 3, sy - 3, 6, 6);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(sx - 1, sy - 4, 2, 2);
    } else if (b.kind === 'FLAME') {
      const sz = Math.max(2, Math.round(b.radius * 1.4));
      ctx.fillStyle = b.lifeFrames > 14 ? '#FEF08A' : b.lifeFrames > 7 ? '#F97316' : '#DC2626';
      ctx.fillRect(Math.round(sx - sz / 2), Math.round(sy - sz / 2), sz, sz);
    } else if (b.kind === 'SHOCKWAVE') {
      ctx.fillStyle = '#F97316';
      ctx.fillRect(sx - 5, sy - 8, 10, 10);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(sx - 3, sy - 6, 6, 6);
    } else {
      const r = Math.max(2, Math.round(b.radius));
      ctx.fillStyle = b.color;
      ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
      ctx.fillStyle = b.coreColor;
      ctx.fillRect(sx - Math.max(1, r - 1), sy - Math.max(1, r - 1), Math.max(1, r), Math.max(1, r));
    }
  }

  // Particles
  for (const pt of particles.items) {
    if (!pt.active) continue;
    const sx = Math.round(pt.x - camX);
    const sy = Math.round(pt.y - camY);
    if (sx < -8 || sx > INTERNAL_WIDTH + 8 || sy < -8 || sy > INTERNAL_HEIGHT + 8) continue;
    ctx.fillStyle = pt.color;
    ctx.fillRect(sx, sy, pt.size, pt.isShell ? 1 : pt.size);
  }

  // Floating text
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  for (const ft of floatingTexts.items) {
    if (!ft.active) continue;
    const sx = Math.round(ft.x - camX);
    const sy = Math.round(ft.y - camY);
    ctx.fillStyle = '#090D16';
    ctx.fillText(ft.text, sx + 1, sy + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, sx, sy);
  }
}
