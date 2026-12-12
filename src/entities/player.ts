import { HERO_CONFIGS } from '../data/heroes';
import { getWeaponStat, WEAPON_CONFIGS } from '../data/weapons';
import { audioEngine } from '../engine/audio';
import {
  getTileAt,
  isPlatformTile,
  resolveHorizontalTileCollision,
  resolveVerticalTileCollision,
} from '../engine/collision';
import type { ObjectPool } from '../engine/pool';
import { getGrenadeBlastRadius, getWeaponDamage } from '../engine/rules';
import { spriteBank } from '../engine/sprites';
import type {
  ParticleEntity,
  PlayerEntity,
  ProjectileEntity,
  ProjectileKind,
} from '../types/entities';
import type { AimDir, HeroId, PlayerInputState, WeaponId } from '../types/game';
import { INTERNAL_WIDTH, TILE_SIZE, type StageConfig } from '../types/level';
import { spawnParticleBurst, spawnProjectile, spawnShellCasing } from './projectiles';

const GRAVITY = 0.24;
const JUMP_VELOCITY = -4.6;

export function createPlayer(
  id: 1 | 2,
  hero: HeroId,
  lives: number,
  x: number,
  y: number
): PlayerEntity {
  return {
    id,
    active: true,
    hero,
    x,
    y,
    vx: 0,
    vy: 0,
    width: 12,
    height: 20,
    facing: 1,
    aimDir: 'RIGHT',
    onGround: false,
    onRope: false,
    coyoteFrames: 0,
    jumpBufferFrames: 0,
    dropThroughFrames: 0,
    crouching: false,
    slideFrames: 0,
    slideCooldown: 0,
    animState: 'IDLE',
    animTimer: 0,
    walkDistance: 0,
    lives,
    score: 0,
    combo: 0,
    comboTimer: 0,
    grenades: 4,
    weapons: [{ id: 'WARDOG', level: 1 }],
    activeWeaponIndex: 0,
    fireCooldown: 0,
    switchCooldown: 0,
    chargeFrames: 0,
    muzzleFlashFrames: 0,
    invulnFrames: 120,
    respawnFrames: 0,
    dead: false,
    kills: 0,
    shotsFired: 0,
    shotsHit: 0,
    deathsThisStage: 0,
  };
}

export function aimDirToVector(dir: AimDir): { dx: number; dy: number } {
  switch (dir) {
    case 'RIGHT':
      return { dx: 1, dy: 0 };
    case 'UP_RIGHT':
      return { dx: Math.SQRT1_2, dy: -Math.SQRT1_2 };
    case 'UP':
      return { dx: 0, dy: -1 };
    case 'UP_LEFT':
      return { dx: -Math.SQRT1_2, dy: -Math.SQRT1_2 };
    case 'LEFT':
      return { dx: -1, dy: 0 };
    case 'DOWN_LEFT':
      return { dx: -Math.SQRT1_2, dy: Math.SQRT1_2 };
    case 'DOWN':
      return { dx: 0, dy: 1 };
    case 'DOWN_RIGHT':
      return { dx: Math.SQRT1_2, dy: Math.SQRT1_2 };
  }
}

function resolveAimDir(input: PlayerInputState, facing: 1 | -1, onGround: boolean): AimDir {
  const horiz = input.right ? 1 : input.left ? -1 : 0;
  const vert = input.up ? -1 : input.down ? 1 : 0;

  if (vert === -1 && horiz === 1) return 'UP_RIGHT';
  if (vert === -1 && horiz === -1) return 'UP_LEFT';
  if (vert === -1) return 'UP';
  if (vert === 1 && horiz === 1) return 'DOWN_RIGHT';
  if (vert === 1 && horiz === -1) return 'DOWN_LEFT';
  if (vert === 1 && !onGround) return 'DOWN';
  if (horiz === 1) return 'RIGHT';
  if (horiz === -1) return 'LEFT';
  return facing === 1 ? 'RIGHT' : 'LEFT';
}

function weaponConfigToProjectileKind(
  cfg: (typeof WEAPON_CONFIGS)[WeaponId]
): ProjectileKind {
  if (cfg.isChargeWeapon) return 'RAIL';
  if (cfg.isBeam) return 'ARC';
  if (cfg.isRicochet) return 'BUZZSAW';
  if (cfg.isHoming) return 'MISSILE';
  if (cfg.isFlame) return 'FLAME';
  return cfg.id === 'HELLFAN' ? 'SHOTGUN' : 'SMG';
}

export function updatePlayer(
  p: PlayerEntity,
  input: PlayerInputState,
  stage: StageConfig,
  camX: number,
  isBikeMode: boolean,
  autoScrollSpeed: number,
  projectiles: ObjectPool<ProjectileEntity>,
  particles: ObjectPool<ParticleEntity>,
  onAddShake: (amount: number) => void,
  onPlayerDied: (p: PlayerEntity) => void,
  safeRespawnY?: number,
  bossDefeatedVictory?: boolean
): void {
  if (!p.active) return;

  if (p.dead) {
    p.respawnFrames--;
    if (p.respawnFrames <= 0 && p.lives > 0) {
      p.dead = false;
      p.invulnFrames = 130;
      p.x = Math.max(camX + 36, p.x);
      p.y = safeRespawnY ?? Math.max(24, stage.bossFloorY - 96);
      p.vx = 0;
      p.vy = 0;
      p.activeWeaponIndex = 0;
      p.grenades = Math.max(p.grenades, 3);
    }
    return;
  }

  const heroCfg = HERO_CONFIGS[p.hero];
  p.animTimer++;
  if (p.invulnFrames > 0) p.invulnFrames--;
  if (p.fireCooldown > 0) p.fireCooldown--;
  if (p.switchCooldown > 0) p.switchCooldown--;
  if (p.dropThroughFrames > 0) p.dropThroughFrames--;
  if (p.slideCooldown > 0) p.slideCooldown--;
  if (p.muzzleFlashFrames > 0) p.muzzleFlashFrames--;
  if (p.comboTimer > 0) {
    p.comboTimer--;
    if (p.comboTimer === 0) p.combo = 0;
  }

  // Weapon switching
  if (input.switchWeaponJustPressed && p.switchCooldown === 0 && p.weapons.length > 1) {
    p.activeWeaponIndex = (p.activeWeaponIndex + 1) % p.weapons.length;
    p.switchCooldown = heroCfg.weaponSwitchFrames;
    p.chargeFrames = 0;
    audioEngine.playMenuBlip(false);
  }

  // Horizontal facing
  if (input.right) p.facing = 1;
  else if (input.left) p.facing = -1;

  // Rope climbing detection
  const centerTx = Math.floor((p.x + p.width * 0.5) / TILE_SIZE);
  const centerTy = Math.floor((p.y + p.height * 0.5) / TILE_SIZE);
  const onRopeTile = getTileAt(stage, centerTx, centerTy) === 6;

  if (onRopeTile && (input.up || input.down) && !isBikeMode) {
    p.onRope = true;
    p.vy = 0;
  } else if (!onRopeTile) {
    p.onRope = false;
  }

  // Check if standing on a one-way platform
  const feetTy = Math.floor((p.y + p.height + 2) / TILE_SIZE);
  const onOneWay =
    p.onGround &&
    (isPlatformTile(getTileAt(stage, Math.floor((p.x + 2) / TILE_SIZE), feetTy)) ||
      isPlatformTile(getTileAt(stage, Math.floor((p.x + p.width - 2) / TILE_SIZE), feetTy)));

  // Slide (Down + Shift/AimLock or Down + Jump on solid non-platform ground)
  if (p.slideFrames > 0) {
    p.slideFrames--;
    p.vx = p.facing * heroCfg.moveSpeed * 1.9;
    p.crouching = true;
    if (p.slideFrames % 3 === 0) {
      spawnParticleBurst(particles, p.x + p.width * 0.5, p.y + p.height, 2, ['#94A3B8', '#CBD5E1'], 0.8, 12, false);
    }
  } else {
    const wantsDropThrough = input.down && input.jumpJustPressed && onOneWay;
    const wantsSlide =
      !isBikeMode &&
      p.onGround &&
      p.slideCooldown === 0 &&
      input.down &&
      ((input.aimLock && (input.left || input.right)) || (input.jumpJustPressed && !onOneWay));

    if (wantsDropThrough) {
      p.dropThroughFrames = 14;
      p.onGround = false;
      p.y += 3;
    } else if (wantsSlide) {
      p.slideFrames = 16;
      p.slideCooldown = 26;
      p.crouching = true;
      p.jumpBufferFrames = 0;
      audioEngine.playJump();
    } else if (isBikeMode) {
      const steer = input.right ? 1.15 : input.left ? -0.9 : 0;
      p.vx = autoScrollSpeed + steer;
      p.facing = 1;
      p.crouching = false;
    } else if (p.onRope) {
      p.vx = (input.right ? 1 : input.left ? -1 : 0) * heroCfg.moveSpeed * 0.7;
      p.vy = (input.down ? 1 : input.up ? -1 : 0) * 1.45;
      p.crouching = false;
    } else {
      const canMoveHoriz = !input.aimLock && !(input.down && p.onGround);
      p.crouching = input.down && p.onGround;
      if (canMoveHoriz) {
        p.vx = (input.right ? 1 : input.left ? -1 : 0) * heroCfg.moveSpeed;
      } else {
        p.vx *= 0.65;
        if (Math.abs(p.vx) < 0.08) p.vx = 0;
      }
    }
  }

  // Jump buffering & coyote time
  if (p.onGround || p.onRope) {
    p.coyoteFrames = 6;
  } else if (p.coyoteFrames > 0) {
    p.coyoteFrames--;
  }

  if (input.jumpJustPressed && !(input.down && p.onGround)) {
    p.jumpBufferFrames = 7;
  } else if (p.jumpBufferFrames > 0) {
    p.jumpBufferFrames--;
  }

  if (p.jumpBufferFrames > 0 && p.coyoteFrames > 0 && p.dropThroughFrames === 0) {
    p.vy = isBikeMode ? JUMP_VELOCITY * 0.96 : JUMP_VELOCITY;
    p.onGround = false;
    p.onRope = false;
    p.coyoteFrames = 0;
    p.jumpBufferFrames = 0;
    p.slideFrames = 0;
    audioEngine.playJump();
  }

  // Variable jump height cut on release
  if (input.jumpJustReleased && p.vy < -1.5) {
    p.vy *= 0.48;
  }

  // Gravity (respects stage low-gravity zones!)
  if (!p.onRope) {
    let gravMult = stage.gravityScale;
    for (const sp of stage.setPieces) {
      if (sp.kind === 'LOW_GRAVITY' && p.x >= sp.xStart && p.x <= sp.xEnd) {
        gravMult = 0.56;
        break;
      }
    }
    p.vy = Math.min(5.0, p.vy + GRAVITY * gravMult);
  }

  // Tile collision X
  const horizRes = resolveHorizontalTileCollision(stage, p.x, p.y, p.width, p.height, p.vx);
  p.x = horizRes.x;
  // Clamp to camera viewport so player never walks off screen left/right
  p.x = Math.max(camX + 2, Math.min(camX + INTERNAL_WIDTH - p.width - 2, p.x));

  // Tile collision Y
  const vertRes = resolveVerticalTileCollision(
    stage,
    p.x,
    p.y,
    p.width,
    p.height,
    p.vy,
    p.dropThroughFrames > 0
  );
  p.y = vertRes.y;
  p.vy = vertRes.vy;
  p.onGround = vertRes.onGround;
  if (vertRes.conveyorPush !== 0 && p.slideFrames === 0) {
    const pushRes = resolveHorizontalTileCollision(
      stage,
      p.x,
      p.y,
      p.width,
      p.height,
      vertRes.conveyorPush
    );
    p.x = Math.max(camX + 2, Math.min(camX + INTERNAL_WIDTH - p.width - 2, pushRes.x));
  }

  // Pit / hazard death check
  if (vertRes.hitHazard || p.y > stage.heightTiles * TILE_SIZE + 16) {
    if (p.invulnFrames === 0) {
      onPlayerDied(p);
      return;
    } else {
      // Safe lift out during spawn invuln
      p.y = safeRespawnY ?? Math.max(24, stage.bossFloorY - 64);
      p.vy = -2;
    }
  }

  // Aim direction
  p.aimDir = isBikeMode ? 'RIGHT' : resolveAimDir(input, p.facing, p.onGround);

  // Walk animation distance tracking
  if (p.onGround && Math.abs(p.vx) > 0.2) {
    p.walkDistance += Math.abs(p.vx);
  }

  // Animation state
  if (bossDefeatedVictory && p.onGround && Math.abs(p.vx) < 0.2) {
    p.animState = 'VICTORY';
  } else if (isBikeMode) p.animState = 'BIKE';
  else if (p.slideFrames > 0) p.animState = 'SLIDE';
  else if (p.onRope) p.animState = 'CLIMB';
  else if (!p.onGround) p.animState = 'JUMP';
  else if (p.crouching) p.animState = 'CROUCH';
  else if (Math.abs(p.vx) > 0.25) p.animState = 'RUN';
  else p.animState = 'IDLE';

  // Shooting
  const activeSlot = p.weapons[p.activeWeaponIndex] ?? p.weapons[0];
  if (!activeSlot) return;
  const weaponCfg = WEAPON_CONFIGS[activeSlot.id];
  const aimVec = aimDirToVector(p.aimDir);
  const muzzleX = p.x + p.width * 0.5 + aimVec.dx * 10;
  const muzzleY = p.y + (p.crouching ? 12 : 8) + aimVec.dy * 8;

  if (weaponCfg.isChargeWeapon) {
    if (input.shoot && p.fireCooldown === 0) {
      p.chargeFrames = Math.min(45, p.chargeFrames + 1);
    } else if (p.chargeFrames > 0 && p.fireCooldown === 0) {
      const chargeRatio = p.chargeFrames / 45;
      p.chargeFrames = 0;
      p.fireCooldown = getWeaponStat(weaponCfg.fireRateFramesByLevel, activeSlot.level);
      p.muzzleFlashFrames = 5;
      p.shotsFired++;

      const spd = getWeaponStat(weaponCfg.speedByLevel, activeSlot.level);
      const dmg = getWeaponDamage(activeSlot.id, activeSlot.level, chargeRatio);
      spawnProjectile(projectiles, {
        owner: p.id === 1 ? 'P1' : 'P2',
        kind: 'RAIL',
        x: muzzleX,
        y: muzzleY,
        vx: aimVec.dx * spd,
        vy: aimVec.dy * spd,
        radius: chargeRatio > 0.85 ? 5 : 3,
        damage: dmg,
        pierceLeft: 99,
        lifeFrames: 42,
        color: weaponCfg.color,
        coreColor: '#FFFFFF',
      });
      audioEngine.playWeaponFire(activeSlot.id, activeSlot.level);
      if (chargeRatio >= 0.85) {
        onAddShake(0.65);
        spawnParticleBurst(particles, muzzleX, muzzleY, 10, ['#22D3EE', '#FFFFFF'], 2.4, 16, false);
      }
    }
  } else if (input.shoot && p.fireCooldown === 0) {
    p.fireCooldown = getWeaponStat(weaponCfg.fireRateFramesByLevel, activeSlot.level);
    p.muzzleFlashFrames = 3;
    p.shotsFired++;

    const count = getWeaponStat(weaponCfg.pelletCountByLevel, activeSlot.level);
    const spread = getWeaponStat(weaponCfg.spreadRadByLevel, activeSlot.level);
    const spd = getWeaponStat(weaponCfg.speedByLevel, activeSlot.level);
    const dmg = getWeaponDamage(activeSlot.id, activeSlot.level);
    const pierce = getWeaponStat(weaponCfg.pierceByLevel, activeSlot.level);
    const baseAngle = Math.atan2(aimVec.dy, aimVec.dx);
    const kind = weaponConfigToProjectileKind(weaponCfg);
    const maxLife = Math.max(12, Math.round(weaponCfg.maxRangePx / spd));

    for (let i = 0; i < count; i++) {
      let angleOffset = 0;
      if (count > 1 && !weaponCfg.isFlame && activeSlot.id !== 'WARDOG') {
        angleOffset = ((i / (count - 1)) - 0.5) * spread;
      } else {
        angleOffset = (Math.random() - 0.5) * spread;
      }
      const a = baseAngle + angleOffset;
      spawnProjectile(projectiles, {
        owner: p.id === 1 ? 'P1' : 'P2',
        kind,
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: weaponCfg.isFlame ? 4 : weaponCfg.isRicochet ? 4 : 2.5,
        damage: dmg,
        pierceLeft: pierce,
        bouncesLeft: weaponCfg.isRicochet ? 2 + activeSlot.level : 0,
        lifeFrames: maxLife,
        color: weaponCfg.color,
        coreColor: weaponCfg.accentColor,
        chainCount: weaponCfg.isBeam ? activeSlot.level : 0,
      });
    }

    if (activeSlot.id === 'WARDOG' || activeSlot.id === 'HELLFAN') {
      spawnShellCasing(particles, p.x + p.width * 0.5, p.y + 8, p.facing);
    }
    audioEngine.playWeaponFire(activeSlot.id, activeSlot.level);
  }

  // Grenade throw
  if (input.grenadeJustPressed && p.grenades > 0) {
    p.grenades--;
    const dirVec = aimDirToVector(p.aimDir);
    spawnProjectile(projectiles, {
      owner: p.id === 1 ? 'P1' : 'P2',
      kind: 'GRENADE',
      x: p.x + p.width * 0.5,
      y: p.y + 6,
      vx: dirVec.dx * 2.9 + p.vx * 0.35,
      vy: Math.min(-1.8, dirVec.dy * 2.8 - 1.6),
      radius: 3.5,
      damage: 7,
      lifeFrames: 55,
      gravity: 0.14,
      color: '#84CC16',
      blastRadius: getGrenadeBlastRadius(p.hero),
    });
    audioEngine.playGrenadeThrow();
  }
}

export function renderPlayer(
  ctx: CanvasRenderingContext2D,
  p: PlayerEntity,
  camX: number,
  camY: number
): void {
  if (!p.active) return;
  if (p.dead) {
    if (p.respawnFrames > 65) {
      spriteBank.drawHero(ctx, p.hero, 'DEAD', 0, p.x - camX - 2, p.y - camY - 2, p.facing);
    }
    return;
  }

  // Invulnerability flicker
  if (p.invulnFrames > 0 && Math.floor(p.invulnFrames / 3) % 2 === 0) {
    return;
  }

  const sx = Math.round(p.x - camX);
  const sy = Math.round(p.y - camY);

  // Motorbike chassis in Stage 4!
  if (p.animState === 'BIKE') {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(sx - 6, sy + 12, 26, 9);
    ctx.fillStyle = p.id === 1 ? '#DC2626' : '#0EA5E9';
    ctx.fillRect(sx - 4, sy + 10, 22, 6);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(sx + 14, sy + 11, 5, 3); // headlight
    // Wheels
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(sx - 6, sy + 16, 7, 7);
    ctx.fillRect(sx + 14, sy + 16, 7, 7);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(sx - 4, sy + 18, 3, 3);
    ctx.fillRect(sx + 16, sy + 18, 3, 3);
  }

  const runIdx = Math.floor(p.walkDistance / 8) % 6;
  const spriteAnim =
    p.animState === 'CLIMB' || p.animState === 'BIKE'
      ? 'IDLE'
      : p.animState;

  spriteBank.drawHero(ctx, p.hero, spriteAnim, runIdx, sx - 2, sy - 2, p.facing);

  // Aim barrel indicator + muzzle flash
  const activeSlot = p.weapons[p.activeWeaponIndex] ?? p.weapons[0];
  if (!activeSlot) return;
  const weaponCfg = WEAPON_CONFIGS[activeSlot.id];
  const vec = aimDirToVector(p.aimDir);
  const bx = Math.round(sx + 6 + vec.dx * 8);
  const by = Math.round(sy + (p.crouching ? 12 : 8) + vec.dy * 8);

  ctx.strokeStyle = weaponCfg.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx + 6, sy + (p.crouching ? 12 : 8));
  ctx.lineTo(bx, by);
  ctx.stroke();

  if (p.muzzleFlashFrames > 0) {
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(bx - 2, by - 2, 4, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(bx - 1, by - 1, 2, 2);
  }

  // Widowmaker charge aura
  if (p.chargeFrames > 6) {
    const ratio = p.chargeFrames / 45;
    ctx.fillStyle = ratio > 0.85 ? '#FFFFFF' : '#22D3EE';
    const size = Math.round(2 + ratio * 4);
    ctx.fillRect(Math.round(bx - size / 2), Math.round(by - size / 2), size, size);
  }

  // P1 / P2 indicator arrow above head in 2P mode
  ctx.fillStyle = p.id === 1 ? '#FBBF24' : '#38BDF8';
  ctx.fillRect(sx + 5, sy - 6, 3, 2);
  ctx.fillRect(sx + 6, sy - 4, 1, 1);
}
