import { WEAPON_CONFIGS } from '../data/weapons';
import { aabbOverlap, resolveVerticalTileCollision } from '../engine/collision';
import type { ObjectPool } from '../engine/pool';
import type { PickupEntity, PickupKind, PlayerEntity } from '../types/entities';
import type { WeaponId } from '../types/game';
import type { StageConfig } from '../types/level';

export function makeEmptyPickup(): PickupEntity {
  return {
    active: false,
    kind: 'WEAPON',
    weaponId: 'HELLFAN',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    width: 14,
    height: 14,
    lifeFrames: 0,
    bobPhase: 0,
  };
}

export function spawnPickup(
  pool: ObjectPool<PickupEntity>,
  kind: PickupKind,
  x: number,
  y: number,
  weaponId?: WeaponId
): void {
  const p = pool.acquire();
  if (!p) return;
  p.kind = kind;
  p.weaponId = weaponId;
  p.x = x - 7;
  p.y = y - 7;
  p.vx = (Math.random() - 0.5) * 0.6;
  p.vy = -2.4;
  p.width = 14;
  p.height = 14;
  p.lifeFrames = 720; // 12 seconds
  p.bobPhase = Math.random() * Math.PI * 2;
}

export function updatePickups(
  pool: ObjectPool<PickupEntity>,
  stage: StageConfig,
  players: PlayerEntity[],
  onCollect: (player: PlayerEntity, pickup: PickupEntity) => void
): void {
  for (const p of pool.items) {
    if (!p.active) continue;
    p.lifeFrames--;
    p.bobPhase += 0.12;
    if (p.lifeFrames <= 0) {
      p.active = false;
      continue;
    }

    p.vy = Math.min(3.4, p.vy + 0.14 * stage.gravityScale);
    p.x += p.vx;
    p.vx *= 0.94;

    const vert = resolveVerticalTileCollision(stage, p.x, p.y, p.width, p.height, p.vy, false);
    p.y = vert.y;
    p.vy = vert.vy;
    if (vert.onGround) {
      p.vx = 0;
    }

    for (const pl of players) {
      if (!pl.active || pl.dead) continue;
      if (
        aabbOverlap(
          { x: p.x, y: p.y, width: p.width, height: p.height },
          { x: pl.x, y: pl.y, width: pl.width, height: pl.height }
        )
      ) {
        onCollect(pl, p);
        p.active = false;
        break;
      }
    }
  }
}

export function renderPickups(
  ctx: CanvasRenderingContext2D,
  pool: ObjectPool<PickupEntity>,
  camX: number,
  camY: number
): void {
  for (const p of pool.items) {
    if (!p.active) continue;
    if (p.lifeFrames < 120 && Math.floor(p.lifeFrames / 4) % 2 === 0) continue;

    const sx = Math.round(p.x - camX);
    const sy = Math.round(p.y - camY + Math.sin(p.bobPhase) * 1.5);

    if (p.kind === 'WEAPON' && p.weaponId) {
      const cfg = WEAPON_CONFIGS[p.weaponId];
      // Capsule shell
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(sx, sy, 14, 14);
      ctx.fillStyle = cfg.color;
      ctx.fillRect(sx + 1, sy + 1, 12, 12);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(sx + 2, sy + 2, 10, 10);
      ctx.fillStyle = cfg.accentColor;
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.letter, sx + 7, sy + 7.5);
    } else if (p.kind === 'GRENADE') {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(sx + 2, sy + 1, 10, 12);
      ctx.fillStyle = '#65A30D';
      ctx.fillRect(sx + 3, sy + 4, 8, 8);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(sx + 5, sy + 2, 4, 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('+G', sx + 7, sy + 10);
    } else if (p.kind === 'ONE_UP') {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(sx, sy + 1, 14, 12);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(sx + 1, sy + 2, 12, 10);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('1UP', sx + 7, sy + 9);
    } else {
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(sx + 3, sy + 2, 8, 10);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(sx + 5, sy + 4, 4, 6);
    }
  }
}
