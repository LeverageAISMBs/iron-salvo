import { BOSS_CONFIGS } from '../data/enemies';
import { audioEngine } from '../engine/audio';
import type { ObjectPool } from '../engine/pool';
import { DIFFICULTY_MODIFIERS } from '../engine/rules';
import type {
  BossEntity,
  BossId,
  EnemyEntity,
  ParticleEntity,
  PlayerEntity,
  ProjectileEntity,
} from '../types/entities';
import type { Difficulty } from '../types/game';
import { INTERNAL_WIDTH } from '../types/level';
import { spawnEnemy } from './enemies';
import { spawnParticleBurst, spawnProjectile } from './projectiles';

export function createBoss(
  bossId: BossId,
  arenaX: number,
  floorY: number,
  difficulty: Difficulty
): BossEntity {
  const cfg = BOSS_CONFIGS[bossId];
  const hpMult = DIFFICULTY_MODIFIERS[difficulty].enemyHpMult;
  const maxHp = Math.round(cfg.hp * hpMult);

  return {
    active: true,
    id: bossId,
    name: cfg.name,
    title: cfg.title,
    x: arenaX + INTERNAL_WIDTH - cfg.width - 36,
    y: bossId === 'KESTREL' ? floorY - 120 : floorY - cfg.height,
    vx: 0,
    vy: 0,
    width: cfg.width,
    height: cfg.height,
    hp: maxHp,
    maxHp,
    phase: 1,
    facing: -1,
    state: 'IDLE',
    stateTimer: 0,
    telegraphFrames: 0,
    attackIndex: 0,
    hitFlashFrames: 0,
    defeated: false,
    defeatTimer: 0,
    parts: cfg.parts.map((pt) => {
      const partMaxHp = Math.round(pt.hp * hpMult);
      return {
        ...pt,
        hp: partMaxHp,
        maxHp: partMaxHp,
        destroyed: false,
        hitFlashFrames: 0,
      };
    }),
    arenaLeft: arenaX,
    arenaRight: arenaX + INTERNAL_WIDTH,
    arenaFloorY: floorY,
    invulnFrames: 45,
  };
}

function getNearestPlayer(b: BossEntity, players: readonly PlayerEntity[]): PlayerEntity | null {
  let best: PlayerEntity | null = null;
  let bestD = Infinity;
  for (const p of players) {
    if (!p.active || p.dead) continue;
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function updateBoss(
  b: BossEntity,
  players: readonly PlayerEntity[],
  projectiles: ObjectPool<ProjectileEntity>,
  particles: ObjectPool<ParticleEntity>,
  enemies: ObjectPool<EnemyEntity>,
  difficulty: Difficulty,
  onAddShake: (amount: number) => void,
  onBossDefeated: (b: BossEntity) => void
): void {
  if (!b.active) return;

  if (b.hitFlashFrames > 0) b.hitFlashFrames--;
  for (const part of b.parts) {
    if (part.hitFlashFrames > 0) part.hitFlashFrames--;
  }
  if (b.invulnFrames > 0) b.invulnFrames--;

  if (b.defeated) {
    b.defeatTimer--;
    if (b.defeatTimer % 6 === 0) {
      spawnParticleBurst(
        particles,
        b.x + Math.random() * b.width,
        b.y + Math.random() * b.height,
        10,
        ['#F97316', '#FEF08A', '#EF4444', '#FFFFFF'],
        2.8,
        24,
        true
      );
      audioEngine.playExplosion(false);
      onAddShake(0.35);
    }
    if (b.defeatTimer <= 0) {
      b.active = false;
      onBossDefeated(b);
    }
    return;
  }

  // Update phase by HP ratio
  const ratio = b.hp / b.maxHp;
  if (ratio <= 0.34) b.phase = 3;
  else if (ratio <= 0.68) b.phase = 2;
  else b.phase = 1;

  b.stateTimer++;
  const target = getNearestPlayer(b, players);
  if (!target) return;

  const cx = b.x + b.width * 0.5;
  const cy = b.y + b.height * 0.5;
  const tx = target.x + target.width * 0.5;
  const ty = target.y + target.height * 0.5;
  b.facing = tx >= cx ? 1 : -1;

  const phaseSpeed = 1 + (b.phase - 1) * 0.28;
  const gatlingAlive = !b.parts.find((p) => p.id === 'GATLING')?.destroyed;

  switch (b.id) {
    case 'VOSS': {
      // Stage 1: Commandant Voss — ground-pound shockwaves + gatling arm
      if (b.state === 'JUMP_SLAM') {
        b.vy += 0.25;
        b.x += b.vx;
        b.y += b.vy;
        if (b.y + b.height >= b.arenaFloorY) {
          b.y = b.arenaFloorY - b.height;
          b.vy = 0;
          b.vx = 0;
          b.state = 'IDLE';
          b.stateTimer = 0;
          onAddShake(0.55);
          audioEngine.playExplosion(false);
          spawnParticleBurst(particles, cx, b.arenaFloorY, 12, ['#F97316', '#FEF08A'], 2.4, 18, true);
          for (const dir of [-1, 1]) {
            spawnProjectile(projectiles, {
              owner: 'ENEMY',
              kind: 'SHOCKWAVE',
              x: cx + dir * 12,
              y: b.arenaFloorY - 4,
              vx: dir * (2.2 + b.phase * 0.35),
              vy: 0,
              radius: 5,
              damage: 1,
              lifeFrames: 95,
              color: '#F97316',
            });
          }
        }
      } else {
        b.x += Math.sin(b.stateTimer * 0.03) * 0.7 * phaseSpeed;
        b.x = Math.max(b.arenaLeft + 18, Math.min(b.arenaRight - b.width - 18, b.x));
        if (b.telegraphFrames > 0) {
          b.telegraphFrames--;
          if (b.telegraphFrames === 0) {
            if (b.attackIndex % 2 === 0) {
              // Jump slam telegraph resolved
              b.state = 'JUMP_SLAM';
              b.vy = -4.8;
              b.vx = (tx - cx) * 0.028;
            } else {
              // Gatling burst (reduced if gatling part destroyed!)
              const shots = gatlingAlive ? 4 + b.phase : 2;
              const baseAngle = Math.atan2(ty - cy, tx - cx);
              for (let i = 0; i < shots; i++) {
                const off = (i - (shots - 1) / 2) * 0.14;
                spawnProjectile(projectiles, {
                  owner: 'ENEMY',
                  kind: 'ENEMY_BULLET',
                  x: cx + b.facing * 12,
                  y: b.y + 18,
                  vx: Math.cos(baseAngle + off) * 2.8,
                  vy: Math.sin(baseAngle + off) * 2.8,
                  radius: 3,
                  damage: 1,
                  lifeFrames: 140,
                  color: '#EF4444',
                });
              }
            }
            b.attackIndex++;
            b.stateTimer = 0;
          }
        } else if (b.stateTimer > Math.round(72 / phaseSpeed)) {
          b.telegraphFrames = 24;
        }
      }
      break;
    }

    case 'KESTREL': {
      // Stage 2: Madame Kestrel — dive-bomb runs + feather-blade volleys
      if (b.state === 'DIVE') {
        b.x += b.vx;
        b.y += b.vy;
        if (b.y >= b.arenaFloorY - b.height - 8) {
          b.vy = -2.4;
          b.state = 'RECOVER';
        }
      } else if (b.state === 'RECOVER') {
        b.y += (b.arenaFloorY - 126 - b.y) * 0.08;
        b.x = Math.max(b.arenaLeft + 24, Math.min(b.arenaRight - b.width - 24, b.x));
        if (Math.abs(b.y - (b.arenaFloorY - 126)) < 6) {
          b.state = 'IDLE';
          b.stateTimer = 0;
        }
      } else {
        const hoverX = b.arenaLeft + INTERNAL_WIDTH * 0.5 + Math.cos(b.stateTimer * 0.035 * phaseSpeed) * 115;
        b.x += (hoverX - b.x) * 0.06;
        b.y = b.arenaFloorY - 126 + Math.sin(b.stateTimer * 0.07) * 14;

        if (b.telegraphFrames > 0) {
          b.telegraphFrames--;
          if (b.telegraphFrames === 0) {
            if (b.attackIndex % 2 === 0) {
              // Feather-blade fan
              const blades = 3 + b.phase;
              const baseAngle = Math.atan2(ty - cy, tx - cx);
              for (let i = 0; i < blades; i++) {
                const a = baseAngle + (i - (blades - 1) / 2) * 0.22;
                spawnProjectile(projectiles, {
                  owner: 'ENEMY',
                  kind: 'FEATHER_BLADE',
                  x: cx,
                  y: cy,
                  vx: Math.cos(a) * 3.0,
                  vy: Math.sin(a) * 3.0,
                  radius: 3,
                  damage: 1,
                  lifeFrames: 130,
                  color: '#38BDF8',
                  coreColor: '#FFFFFF',
                });
              }
            } else {
              // Dive-bomb sweep
              b.state = 'DIVE';
              const a = Math.atan2(ty - cy, tx - cx);
              b.vx = Math.cos(a) * 3.2 * phaseSpeed;
              b.vy = Math.max(1.8, Math.sin(a) * 3.2);
            }
            b.attackIndex++;
            b.stateTimer = 0;
          }
        } else if (b.stateTimer > Math.round(68 / phaseSpeed)) {
          b.telegraphFrames = 22;
        }
      }
      break;
    }

    case 'TALLOW': {
      // Stage 3: Brother Tallow — booby-traps + mortar volleys + summons explosive acolytes
      b.x += Math.sin(b.stateTimer * 0.025) * 0.8 * phaseSpeed;
      b.x = Math.max(b.arenaLeft + 24, Math.min(b.arenaRight - b.width - 24, b.x));

      if (b.telegraphFrames > 0) {
        b.telegraphFrames--;
        if (b.telegraphFrames === 0) {
          if (b.attackIndex % 3 === 0) {
            // Summon explosive acolytes!
            spawnEnemy(enemies, 'ACOLYTE_BOMBER', b.arenaLeft + 22, b.arenaFloorY - 24, difficulty, { facing: 1 });
            if (b.phase >= 2) {
              spawnEnemy(enemies, 'ACOLYTE_BOMBER', b.arenaRight - 36, b.arenaFloorY - 24, difficulty, { facing: -1 });
            }
          } else {
            // Booby-trap arcing mortar shells across arena
            const count = 2 + b.phase;
            for (let i = 0; i < count; i++) {
              spawnProjectile(projectiles, {
                owner: 'ENEMY',
                kind: 'MORTAR_SHELL',
                x: cx,
                y: b.y + 4,
                vx: -2.4 + (i / Math.max(1, count - 1)) * 4.8,
                vy: -3.8 - Math.random() * 0.8,
                radius: 3.5,
                damage: 1,
                lifeFrames: 110,
                gravity: 0.11,
                color: '#A855F7',
                blastRadius: 24,
              });
            }
          }
          b.attackIndex++;
          b.stateTimer = 0;
        }
      } else if (b.stateTimer > Math.round(78 / phaseSpeed)) {
        b.telegraphFrames = 24;
      }
      break;
    }

    case 'ISHIKAWA': {
      // Stage 4: Dr. Ishikawa Sol riding giant mutated bio-tank
      b.x += Math.sin(b.stateTimer * 0.022) * 0.9 * phaseSpeed;
      b.x = Math.max(b.arenaLeft + 30, Math.min(b.arenaRight - b.width - 20, b.x));

      if (b.telegraphFrames > 0) {
        b.telegraphFrames--;
        if (b.telegraphFrames === 0) {
          if (b.attackIndex % 2 === 0) {
            // Acid glob volley
            const count = 3 + b.phase;
            for (let i = 0; i < count; i++) {
              spawnProjectile(projectiles, {
                owner: 'ENEMY',
                kind: 'ACID_GLOB',
                x: b.x + 8,
                y: b.y + 18,
                vx: -1.4 - i * 0.55,
                vy: -2.4 - Math.random() * 1.1,
                radius: 3.5,
                damage: 1,
                lifeFrames: 120,
                gravity: 0.1,
                color: '#84CC16',
                coreColor: '#ECFCCB',
              });
            }
          } else {
            // Bio-laser spread from canopy turret
            const baseAngle = Math.atan2(ty - (b.y + 8), tx - (b.x + 24));
            for (const off of [-0.25, 0, 0.25]) {
              spawnProjectile(projectiles, {
                owner: 'ENEMY',
                kind: 'LASER_ORB',
                x: b.x + 24,
                y: b.y + 8,
                vx: Math.cos(baseAngle + off) * 3.1,
                vy: Math.sin(baseAngle + off) * 3.1,
                radius: 3.5,
                damage: 1,
                lifeFrames: 140,
                color: '#EC4899',
              });
            }
          }
          b.attackIndex++;
          b.stateTimer = 0;
        }
      } else if (b.stateTimer > Math.round(70 / phaseSpeed)) {
        b.telegraphFrames = 24;
      }
      break;
    }

    case 'SEVENTH_SUN': {
      // Stage 5 Final Boss: The Seventh Sun AI Fortress Core (3 phases)
      b.y = b.arenaFloorY - b.height - 16 + Math.sin(b.stateTimer * 0.04) * 10;

      if (b.telegraphFrames > 0) {
        b.telegraphFrames--;
        if (b.telegraphFrames === 0) {
          if (b.attackIndex % 3 === 0) {
            // Radial solar orb burst
            const spokes = 6 + b.phase * 2;
            for (let i = 0; i < spokes; i++) {
              const a = (i / spokes) * Math.PI * 2 + b.stateTimer * 0.1;
              spawnProjectile(projectiles, {
                owner: 'ENEMY',
                kind: 'LASER_ORB',
                x: cx,
                y: cy,
                vx: Math.cos(a) * 2.4,
                vy: Math.sin(a) * 2.4,
                radius: 3.5,
                damage: 1,
                lifeFrames: 160,
                color: '#EF4444',
                coreColor: '#FEF08A',
              });
            }
          } else if (b.attackIndex % 3 === 1) {
            // Aimed twin plasma beams
            const a = Math.atan2(ty - cy, tx - cx);
            for (const off of [-0.18, 0, 0.18]) {
              spawnProjectile(projectiles, {
                owner: 'ENEMY',
                kind: 'LASER_ORB',
                x: b.x + 8,
                y: cy,
                vx: Math.cos(a + off) * 3.3,
                vy: Math.sin(a + off) * 3.3,
                radius: 4,
                damage: 1,
                lifeFrames: 130,
                color: '#38BDF8',
              });
            }
          } else {
            // Summon defense drone
            spawnEnemy(enemies, 'JETPACK_RAIDER', b.arenaLeft + 40, b.arenaFloorY - 120, difficulty);
          }
          b.attackIndex++;
          b.stateTimer = 0;
        }
      } else if (b.stateTimer > Math.round(62 / phaseSpeed)) {
        b.telegraphFrames = 22;
      }
      break;
    }
  }
}

export function renderBoss(
  ctx: CanvasRenderingContext2D,
  b: BossEntity,
  camX: number,
  camY: number
): void {
  if (!b.active) return;
  const sx = Math.round(b.x - camX);
  const sy = Math.round(b.y - camY);
  const flash = b.hitFlashFrames > 0;

  // Telegraph ring
  if (b.telegraphFrames > 0 && !b.defeated) {
    ctx.strokeStyle = Math.floor(b.telegraphFrames / 3) % 2 === 0 ? '#FEF08A' : '#EF4444';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx - 3, sy - 3, b.width + 6, b.height + 6);
  }

  // Distinct procedural 16-bit sprite silhouettes for each of the 5 bosses
  if (b.id === 'VOSS') {
    ctx.fillStyle = flash ? '#FFFFFF' : '#334155';
    ctx.fillRect(sx + 4, sy + 8, 28, 30);
    ctx.fillStyle = flash ? '#FFFFFF' : '#DC2626';
    ctx.fillRect(sx + 8, sy + 12, 20, 14);
    // Cyborg head & glowing visor
    ctx.fillStyle = flash ? '#FFFFFF' : '#94A3B8';
    ctx.fillRect(sx + 10, sy, 16, 10);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(sx + 12, sy + 3, 12, 3);
    // Legs
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(sx + 6, sy + 38, 9, 8);
    ctx.fillRect(sx + 21, sy + 38, 9, 8);
  } else if (b.id === 'KESTREL') {
    ctx.fillStyle = flash ? '#FFFFFF' : '#1E1B4B';
    ctx.fillRect(sx + 10, sy + 4, 20, 22);
    ctx.fillStyle = flash ? '#FFFFFF' : '#38BDF8';
    ctx.fillRect(sx + 14, sy + 8, 12, 8);
    ctx.fillStyle = flash ? '#FFFFFF' : '#F43F5E';
    ctx.fillRect(sx + 16, sy, 8, 6);
  } else if (b.id === 'TALLOW') {
    ctx.fillStyle = flash ? '#FFFFFF' : '#581C87';
    ctx.fillRect(sx + 4, sy + 10, 24, 30);
    ctx.fillStyle = flash ? '#FFFFFF' : '#F59E0B';
    ctx.fillRect(sx + 10, sy, 12, 12);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(sx + 12, sy + 4, 8, 3);
  } else if (b.id === 'ISHIKAWA') {
    // Mutated Bio-Creature Tank
    ctx.fillStyle = flash ? '#FFFFFF' : '#365314';
    ctx.fillRect(sx + 4, sy + 12, 48, 28);
    ctx.fillStyle = flash ? '#FFFFFF' : '#84CC16';
    ctx.fillRect(sx + 10, sy + 18, 36, 16);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(sx + 12, sy + 20, 6, 6);
    // Dr. Ishikawa rider canopy
    ctx.fillStyle = flash ? '#FFFFFF' : '#EC4899';
    ctx.fillRect(sx + 20, sy + 2, 16, 12);
  } else if (b.id === 'SEVENTH_SUN') {
    // AI Fortress Core
    ctx.fillStyle = flash ? '#FFFFFF' : '#0F172A';
    ctx.fillRect(sx, sy + 8, b.width, b.height - 16);
    ctx.fillStyle = flash ? '#FFFFFF' : '#1E293B';
    ctx.fillRect(sx + 6, sy + 12, b.width - 12, b.height - 24);
    // Central pulsing AI core eye
    const coreColor = b.phase === 3 ? '#EF4444' : b.phase === 2 ? '#F97316' : '#38BDF8';
    ctx.fillStyle = flash ? '#FFFFFF' : coreColor;
    ctx.fillRect(sx + 20, sy + 24, 24, 24);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(sx + 26, sy + 30, 12, 12);
  }

  // Render destructible parts!
  for (const part of b.parts) {
    if (part.destroyed) continue;
    const px = sx + part.offsetX;
    const py = sy + part.offsetY;
    const pFlash = part.hitFlashFrames > 0;
    ctx.fillStyle = pFlash ? '#FFFFFF' : '#475569';
    ctx.fillRect(px, py, part.width, part.height);
    ctx.fillStyle = pFlash ? '#FFFFFF' : '#FACC15';
    ctx.fillRect(px + 2, py + 2, Math.max(2, part.width - 4), 3);
    // Mini part HP bar
    ctx.fillStyle = '#090D16';
    ctx.fillRect(px, py - 4, part.width, 3);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(px, py - 4, Math.round((part.width * part.hp) / part.maxHp), 2);
  }
}
