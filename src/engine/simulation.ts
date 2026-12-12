import { createStages, randomPickupWeapon } from '../data/levels';
import { getWeaponStat, WEAPON_CONFIGS } from '../data/weapons';
import { audioEngine } from './audio';
import { Camera } from './camera';
import { aabbOverlap, circleRectOverlap, segmentIntersectsRect } from './collision';
import type { InputManager } from './input';
import { ObjectPool } from './pool';
import {
  applyWeaponPickup,
  calculateKillScore,
  computeStageTally,
  DIFFICULTY_MODIFIERS,
  getComboMultiplier,
  HIGH_SCORES_STORAGE_KEY,
  qualifiesForHighScore,
  DEFAULT_HIGH_SCORES,
} from './rules';
import { renderStageBackground, renderStageTilesAndForeground } from './worldRenderer';
import { createBoss, renderBoss, updateBoss } from '../entities/bosses';
import { makeEmptyEnemy, renderEnemies, spawnEnemy, updateEnemies } from '../entities/enemies';
import { makeEmptyPickup, renderPickups, spawnPickup, updatePickups } from '../entities/pickups';
import { createPlayer, renderPlayer, updatePlayer } from '../entities/player';
import {
  makeEmptyFirePatch,
  makeEmptyFloatingText,
  makeEmptyParticle,
  makeEmptyProjectile,
  renderProjectilesAndEffects,
  spawnFloatingText,
  spawnParticleBurst,
  updateParticles,
  updateProjectiles,
} from '../entities/projectiles';
import type {
  BossEntity,
  EnemyEntity,
  FirePatchEntity,
  FloatingTextEntity,
  ParticleEntity,
  PickupEntity,
  PlayerEntity,
  ProjectileEntity,
} from '../types/entities';
import type {
  GameScreenState,
  GameSettings,
  HeroId,
  HighScoreEntry,
  HudSnapshot,
  PlayerHudState,
  PlayerInputState,
  StageTally,
} from '../types/game';
import { INTERNAL_HEIGHT, INTERNAL_WIDTH, TILE_SIZE, type StageConfig } from '../types/level';
import { renderCanvasHud } from '../ui/CanvasHud';

interface AvalancheRock {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export class GameSimulation {
  public screen: GameScreenState = 'TITLE';
  public playerCount: 1 | 2 = 1;
  public p1Hero: HeroId = 'ROOK';
  public p2Hero: HeroId = 'VEGA';
  public settings: GameSettings;
  public stages: StageConfig[] = createStages();
  public stageIndex = 0; // 0..4
  public credits = 3;
  public continueTimer = 9;
  private continueTick = 0;

  private camera = new Camera();
  private players: PlayerEntity[] = [];
  private enemies = new ObjectPool<EnemyEntity>(64, makeEmptyEnemy);
  private projectiles = new ObjectPool<ProjectileEntity>(320, makeEmptyProjectile);
  private particles = new ObjectPool<ParticleEntity>(360, makeEmptyParticle);
  private firePatches = new ObjectPool<FirePatchEntity>(48, makeEmptyFirePatch);
  private pickups = new ObjectPool<PickupEntity>(32, makeEmptyPickup);
  private floatingTexts = new ObjectPool<FloatingTextEntity>(40, makeEmptyFloatingText);
  private rocks: AvalancheRock[] = Array.from({ length: 10 }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 7,
  }));

  private spawnedTriggerIds = new Set<string>();
  private boss: BossEntity | null = null;
  private bossSpawned = false;
  private hitStopFrames = 0;
  private tick = 0;
  private stageFrames = 0;
  private introTimer = 0;
  private announcerText = '';
  private announcerSubtext = '';
  private announcerTimer = 0;
  private attractMode = false;
  private stageTally: StageTally | null = null;

  // Stage 5 post-boss collapse escape!
  private escapeActive = false;
  private escapeCollapseY: number | null = null;

  private lastHudPushTick = -1;
  private onHudChange: (hud: HudSnapshot) => void;
  private cachedHighScores: HighScoreEntry[] = [...DEFAULT_HIGH_SCORES];

  constructor(
    private readonly input: InputManager,
    initialSettings: GameSettings,
    onHudChange: (hud: HudSnapshot) => void
  ) {
    this.settings = { ...initialSettings };
    this.onHudChange = onHudChange;
    this.refreshCachedHighScores();
    this.initAttractPreview(false);
  }

  public refreshCachedHighScores(): void {
    try {
      const raw = localStorage.getItem(HIGH_SCORES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as HighScoreEntry[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.cachedHighScores = parsed;
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    this.cachedHighScores = [...DEFAULT_HIGH_SCORES];
  }

  public initAttractPreview(autoPlay: boolean): void {
    this.attractMode = autoPlay;
    this.stages = createStages();
    this.stageIndex = 0;
    this.setupStage(0, true);
    if (!autoPlay) {
      this.screen = 'TITLE';
    }
    this.pushHud(true);
  }

  public startNewCampaign(
    playerCount: 1 | 2,
    p1Hero: HeroId,
    p2Hero: HeroId,
    startStageIndex = 0
  ): void {
    this.attractMode = false;
    this.playerCount = playerCount;
    this.p1Hero = p1Hero;
    this.p2Hero = p2Hero;
    this.credits = 3;
    this.stages = createStages();
    this.stageIndex = startStageIndex;

    const lives = DIFFICULTY_MODIFIERS[this.settings.difficulty].startingLives;
    const p1 = createPlayer(1, p1Hero, lives, 40, 120);
    const p2 = createPlayer(2, p2Hero, lives, 24, 120);
    p2.active = playerCount === 2;
    this.players = [p1, p2];

    this.setupStage(startStageIndex, false);
    this.screen = 'STAGE_INTRO';
    this.introTimer = 95;
    this.showAnnouncer(`STAGE ${startStageIndex + 1} — GO!`, this.stages[startStageIndex].name, 95);
    audioEngine.startMusic(this.stages[startStageIndex].musicTheme);
    this.pushHud(true);
  }

  private setupStage(index: number, isAttract: boolean): void {
    const stage = this.stages[index];
    this.camera.reset(stage);
    this.enemies.clear();
    this.projectiles.clear();
    this.particles.clear();
    this.firePatches.clear();
    this.pickups.clear();
    this.floatingTexts.clear();
    for (const r of this.rocks) r.active = false;
    this.spawnedTriggerIds.clear();
    this.boss = null;
    this.bossSpawned = false;
    this.hitStopFrames = 0;
    this.stageFrames = 0;
    this.stageTally = null;
    this.escapeActive = false;
    this.escapeCollapseY = null;

    const startY = stage.id === 3 || stage.id === 5 ? 230 : 136;
    if (isAttract || this.players.length === 0) {
      const p1 = createPlayer(1, this.p1Hero, 3, 44, startY);
      const p2 = createPlayer(2, this.p2Hero, 3, 28, startY);
      p2.active = false;
      this.players = [p1, p2];
    } else {
      for (let i = 0; i < this.players.length; i++) {
        const pl = this.players[i];
        pl.x = i === 0 ? 44 : 26;
        pl.y = startY;
        pl.vx = 0;
        pl.vy = 0;
        pl.dead = false;
        pl.invulnFrames = 120;
        pl.kills = 0;
        pl.shotsFired = 0;
        pl.shotsHit = 0;
        pl.deathsThisStage = 0;
        pl.combo = 0;
        pl.comboTimer = 0;
      }
    }
  }

  public showAnnouncer(text: string, subtext: string, frames: number): void {
    this.announcerText = text;
    this.announcerSubtext = subtext;
    this.announcerTimer = frames;
  }

  public setScreen(screen: GameScreenState): void {
    this.screen = screen;
    if (screen === 'PAUSED') {
      audioEngine.setMusicPaused(true);
    } else if (screen === 'PLAYING') {
      audioEngine.setMusicPaused(false);
    } else if (screen === 'TITLE') {
      this.attractMode = false;
      audioEngine.startMusic('TITLE');
    }
    this.pushHud(true);
  }

  public continueGame(): void {
    if (this.credits <= 0) return;
    this.credits--;
    const lives = DIFFICULTY_MODIFIERS[this.settings.difficulty].startingLives;
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      if (i === 0 || this.playerCount === 2) {
        p.active = true;
        p.dead = false;
        p.lives = lives;
        p.score = Math.floor(p.score * 0.5);
        p.grenades = 4;
        p.invulnFrames = 150;
        p.x = this.camera.x + 48 + i * 16;
        p.y = Math.max(32, this.stages[this.stageIndex].bossFloorY - 88);
      }
    }
    this.screen = 'PLAYING';
    audioEngine.setMusicPaused(false);
    this.showAnnouncer('BACK IN ACTION!', `CREDITS LEFT: ${this.credits}`, 75);
    this.pushHud(true);
  }

  public advanceNextStage(): void {
    if (this.stageIndex + 1 >= this.stages.length) {
      this.screen = 'VICTORY';
      audioEngine.stopMusic();
      audioEngine.playStageClear();
      this.pushHud(true);
      return;
    }
    this.stageIndex++;
    this.setupStage(this.stageIndex, false);
    this.screen = 'STAGE_INTRO';
    this.introTimer = 95;
    this.showAnnouncer(`STAGE ${this.stageIndex + 1} — GO!`, this.stages[this.stageIndex].name, 95);
    audioEngine.startMusic(this.stages[this.stageIndex].musicTheme);
    this.pushHud(true);
  }

  private getAttractInput(): PlayerInputState {
    const t = this.tick;
    return {
      left: false,
      right: (t % 200) < 165,
      up: (t % 90) > 65,
      down: false,
      shoot: (t % 26) < 16,
      shootJustPressed: (t % 26) === 0,
      jump: (t % 110) >= 50 && (t % 110) <= 68,
      jumpJustPressed: (t % 110) === 50,
      jumpJustReleased: (t % 110) === 69,
      switchWeaponJustPressed: false,
      aimLock: false,
      grenadeJustPressed: (t % 240) === 120,
      startJustPressed: false,
    };
  }

  public fixedUpdate(): void {
    this.tick++;
    this.input.pollFrame();

    // Title idle -> auto-play attract demo after 15s!
    if (this.screen === 'TITLE' && !this.attractMode && this.input.getIdleMs() > 15000) {
      this.initAttractPreview(true);
    }

    if (this.attractMode) {
      // Pan/play attract demo; any key or start returns to Title menu
      const p1In = this.input.getP1();
      if (p1In.startJustPressed || p1In.shootJustPressed || p1In.jumpJustPressed) {
        this.initAttractPreview(false);
        return;
      }
    }

    // Pause toggle during gameplay
    if (this.screen === 'PLAYING' && !this.attractMode && this.input.consumePauseJustPressed()) {
      this.setScreen('PAUSED');
      return;
    } else if (this.screen === 'PAUSED' && this.input.consumePauseJustPressed()) {
      this.setScreen('PLAYING');
      return;
    }

    if (this.announcerTimer > 0) this.announcerTimer--;

    if (this.screen === 'STAGE_INTRO') {
      this.introTimer--;
      if (this.introTimer <= 0) {
        this.screen = 'PLAYING';
        this.pushHud(true);
      }
      return;
    }

    if (this.screen === 'CONTINUE') {
      this.continueTick++;
      if (this.continueTick >= 60) {
        this.continueTick = 0;
        this.continueTimer--;
        if (this.continueTimer < 0) {
          this.screen = 'GAME_OVER';
          audioEngine.stopMusic();
        }
        this.pushHud(true);
      }
      return;
    }

    if (this.screen !== 'PLAYING' && !this.attractMode) {
      // Gentle background pan on Title screen
      if (this.screen === 'TITLE') {
        this.camera.x = (this.camera.x + 0.35) % 900;
      }
      return;
    }

    // Hit-stop freeze (renders & shake continue while simulation pauses briefly)
    if (this.hitStopFrames > 0) {
      this.hitStopFrames--;
      return;
    }

    this.stageFrames++;
    const stage = this.stages[this.stageIndex];
    const p1In = this.attractMode ? this.getAttractInput() : this.input.getP1();
    const p2In = this.input.getP2();

    // Local 2-player drop-in mid-game!
    if (!this.attractMode && this.players[1] && !this.players[1].active && p2In.startJustPressed) {
      this.playerCount = 2;
      const p2 = this.players[1];
      p2.active = true;
      p2.dead = false;
      p2.lives = DIFFICULTY_MODIFIERS[this.settings.difficulty].startingLives;
      p2.x = this.camera.x + 48;
      p2.y = Math.max(24, this.players[0].y - 32);
      p2.invulnFrames = 130;
      this.showAnnouncer('PLAYER 2 JOINED!', 'CO-OP ENGAGED', 75);
      audioEngine.playPickup(true);
      this.pushHud(true);
    }

    // Determine motorbike chase zone in Stage 4
    const leadPlayer = this.players.find((pl) => pl.active && !pl.dead) ?? this.players[0];
    let isBikeMode = false;
    for (const sp of stage.setPieces) {
      if (sp.kind === 'MOTORBIKE_CHASE' && leadPlayer.x >= sp.xStart && leadPlayer.x <= sp.xEnd) {
        isBikeMode = true;
        break;
      }
    }

    // Update players
    for (let i = 0; i < this.players.length; i++) {
      const pl = this.players[i];
      const plInput = i === 0 ? p1In : p2In;
      updatePlayer(
        pl,
        plInput,
        stage,
        this.camera.x,
        isBikeMode,
        stage.autoScrollSpeed ?? 1.5,
        this.projectiles,
        this.particles,
        (amt) => this.camera.addShake(amt),
        (deadPlayer) => this.handlePlayerHit(deadPlayer)
      );
    }

    // Check total defeat -> Continue or Game Over
    if (!this.attractMode) {
      const anyAliveOrRespawning = this.players.some(
        (pl) => pl.active && (!pl.dead || pl.lives > 0)
      );
      if (!anyAliveOrRespawning) {
        if (this.credits > 0) {
          this.screen = 'CONTINUE';
          this.continueTimer = 9;
          this.continueTick = 0;
          audioEngine.setMusicPaused(true);
        } else {
          this.screen = 'GAME_OVER';
          audioEngine.stopMusic();
        }
        this.pushHud(true);
        return;
      }
    }

    // Update camera
    const activeAlive = this.players.filter((pl) => pl.active && !pl.dead);
    const maxPlayerX = activeAlive.reduce((m, pl) => Math.max(m, pl.x), this.camera.x);
    const avgPlayerY =
      activeAlive.length > 0
        ? activeAlive.reduce((s, pl) => s + pl.y, 0) / activeAlive.length
        : leadPlayer.y;

    this.camera.update(stage, maxPlayerX, avgPlayerY, isBikeMode, stage.autoScrollSpeed ?? 1.5);

    // Loop attract mode before boss
    if (this.attractMode && this.camera.x > 1100) {
      this.initAttractPreview(true);
      return;
    }

    // Trigger spawns by camera X
    for (const sp of stage.spawns) {
      if (!this.spawnedTriggerIds.has(sp.id) && this.camera.x >= sp.triggerX) {
        this.spawnedTriggerIds.add(sp.id);
        spawnEnemy(this.enemies, sp.kind, sp.x, sp.y, this.settings.difficulty, {
          facing: sp.facing,
          dropWeapon: sp.dropWeapon,
          dropGrenade: sp.dropGrenade,
          wallAttached: sp.wallAttached,
          patrolMinX: sp.patrolMinX,
          patrolMaxX: sp.patrolMaxX,
        });
      }
    }

    // Boss Arena Lock & Spawn
    if (!this.attractMode && !this.bossSpawned && this.camera.x >= stage.bossArenaX - 12) {
      this.bossSpawned = true;
      this.camera.lockArena(stage.bossArenaX, stage.bossArenaX + INTERNAL_WIDTH);
      this.boss = createBoss(
        stage.bossId,
        stage.bossArenaX,
        stage.bossFloorY,
        this.settings.difficulty
      );
      this.showAnnouncer('BOSS APPROACHING', `${this.boss.name} — ${this.boss.title}`, 110);
      audioEngine.playBossSiren();
      audioEngine.startMusic('BOSS');
      this.pushHud(true);
    }

    // Update enemies & boss
    updateEnemies(
      this.enemies,
      stage,
      this.players,
      this.projectiles,
      this.particles,
      this.camera.x,
      this.settings.difficulty,
      () => {}
    );

    if (this.boss && this.boss.active) {
      updateBoss(
        this.boss,
        this.players,
        this.projectiles,
        this.particles,
        this.enemies,
        this.settings.difficulty,
        (amt) => this.camera.addShake(amt),
        (defeatedBoss) => this.handleBossDefeated(defeatedBoss)
      );
    }

    // Stage 5 post-boss collapse escape climb!
    if (this.escapeActive && this.escapeCollapseY !== null) {
      this.escapeCollapseY -= 0.42;
      this.camera.addShake(0.08);
      for (const pl of this.players) {
        if (!pl.active || pl.dead) continue;
        // Reached escape shuttle at top of shaft (y <= 56)!
        if (pl.y <= 56) {
          this.escapeActive = false;
          this.completeStage();
          return;
        }
        if (pl.y + pl.height >= this.escapeCollapseY && pl.invulnFrames === 0) {
          this.handlePlayerHit(pl);
        }
      }
    }

    // Update projectiles, particles, pickups
    updateProjectiles(
      this.projectiles,
      this.particles,
      this.firePatches,
      stage,
      this.enemies.items,
      this.camera.x,
      (b) => this.handleExplosiveDetonation(b)
    );
    updateParticles(this.particles, this.firePatches, this.floatingTexts, stage);
    updatePickups(this.pickups, stage, this.players, (pl, pk) => this.handlePickupCollect(pl, pk));

    // Avalanche rocks & Set Piece hazards
    this.updateSetPieceHazards(stage);

    // Combat collision resolution
    this.resolveCombatCollisions();

    // Throttle HUD React updates to every 6 frames (10Hz) while canvas renders at 60Hz
    if (this.tick - this.lastHudPushTick >= 6) {
      this.pushHud(false);
    }
  }

  private updateSetPieceHazards(stage: StageConfig): void {
    for (const sp of stage.setPieces) {
      if (sp.kind === 'AVALANCHE_ZONE') {
        if (this.camera.x + INTERNAL_WIDTH >= sp.xStart && this.camera.x <= sp.xEnd) {
          if (this.tick % (sp.periodFrames ?? 90) === 0) {
            const rock = this.rocks.find((r) => !r.active);
            if (rock) {
              rock.active = true;
              rock.x = this.camera.x + 120 + Math.random() * 220;
              rock.y = -12;
              rock.vx = -0.8 - Math.random() * 0.6;
              rock.vy = 1.6;
            }
          }
        }
      } else if (sp.kind === 'OIL_FIRE_JET') {
        const period = sp.periodFrames ?? 120;
        const phase = this.tick % period;
        const active = phase >= period - 12 || phase < 36;
        if (active) {
          for (const pl of this.players) {
            if (!pl.active || pl.dead || pl.invulnFrames > 0) continue;
            if (
              aabbOverlap(
                { x: pl.x, y: pl.y, width: pl.width, height: pl.height },
                { x: sp.xStart + 4, y: sp.yTop, width: sp.xEnd - sp.xStart - 8, height: sp.yBottom - sp.yTop }
              )
            ) {
              this.handlePlayerHit(pl);
            }
          }
        }
      } else if (sp.kind === 'LASER_GRID') {
        const period = sp.periodFrames ?? 110;
        const phase = this.tick % period;
        const active = phase >= period - 8 || phase < 34;
        if (active) {
          const lx = Math.round((sp.xStart + sp.xEnd) * 0.5) - 3;
          for (const pl of this.players) {
            if (!pl.active || pl.dead || pl.invulnFrames > 0) continue;
            if (
              aabbOverlap(
                { x: pl.x, y: pl.y, width: pl.width, height: pl.height },
                { x: lx, y: sp.yTop, width: 6, height: sp.yBottom - sp.yTop }
              )
            ) {
              this.handlePlayerHit(pl);
            }
          }
        }
      }
    }

    for (const r of this.rocks) {
      if (!r.active) continue;
      r.vy = Math.min(4.0, r.vy + 0.08);
      r.x += r.vx;
      r.y += r.vy;
      if (r.y > stage.heightTiles * TILE_SIZE + 20) {
        r.active = false;
        continue;
      }
      for (const pl of this.players) {
        if (!pl.active || pl.dead || pl.invulnFrames > 0) continue;
        if (circleRectOverlap(r.x, r.y, r.radius, { x: pl.x, y: pl.y, width: pl.width, height: pl.height })) {
          this.handlePlayerHit(pl);
          r.active = false;
          spawnParticleBurst(this.particles, r.x, r.y, 10, ['#E2E8F0', '#94A3B8'], 2.2, 18, true);
        }
      }
    }
  }

  private resolveCombatCollisions(): void {
    // Player bullets vs Enemies & Bosses
    for (const b of this.projectiles.items) {
      if (!b.active) continue;

      if (b.owner === 'P1' || b.owner === 'P2') {
        const shooter = b.owner === 'P1' ? this.players[0] : this.players[1];

        // Vs Enemies
        for (const e of this.enemies.items) {
          if (!e.active || e.dying) continue;
          if (b.hitUids.includes(e.uid)) continue;

          const hit =
            b.kind === 'RAIL' || b.kind === 'ARC'
              ? segmentIntersectsRect(b.prevX, b.prevY, b.x, b.y, {
                  x: e.x,
                  y: e.y,
                  width: e.width,
                  height: e.height,
                })
              : circleRectOverlap(b.x, b.y, b.radius, {
                  x: e.x,
                  y: e.y,
                  width: e.width,
                  height: e.height,
                });

          if (!hit) continue;

          // Shield Trooper blocks frontal bullets! (must be hit from behind, above, or explosive/rail)
          const bulletFromFront =
            (e.facing === 1 && b.vx < 0) || (e.facing === -1 && b.vx > 0);
          const bypassesShield =
            b.kind === 'RAIL' || b.kind === 'ARC' || b.kind === 'GRENADE' || b.y < e.y + 4;
          if (e.shieldFront && bulletFromFront && !bypassesShield) {
            b.active = false;
            spawnParticleBurst(this.particles, b.x, b.y, 4, ['#94A3B8', '#FFFFFF'], 1.6, 10, false);
            audioEngine.playHit();
            break;
          }

          b.hitUids.push(e.uid);
          shooter.shotsHit++;
          this.damageEnemy(e, b.damage, shooter);

          // Arc Lance lightning chain!
          if (b.kind === 'ARC' && b.chainCount > 0) {
            this.triggerArcChain(e, b.chainCount, b.damage * 0.75, shooter, b.hitUids);
          }

          if (b.kind === 'GRENADE') {
            this.handleExplosiveDetonation(b);
            b.active = false;
            break;
          }

          if (b.pierceLeft > 0) {
            b.pierceLeft--;
          } else {
            b.active = false;
            break;
          }
        }

        // Vs Boss & Destructible Parts
        if (b.active && this.boss && this.boss.active && !this.boss.defeated && this.boss.invulnFrames === 0) {
          const boss = this.boss;
          let hitBoss = false;

          // Check destructible parts first
          for (const part of boss.parts) {
            if (part.destroyed) continue;
            const partRect = {
              x: boss.x + part.offsetX,
              y: boss.y + part.offsetY,
              width: part.width,
              height: part.height,
            };
            const hitPart =
              b.kind === 'RAIL' || b.kind === 'ARC'
                ? segmentIntersectsRect(b.prevX, b.prevY, b.x, b.y, partRect)
                : circleRectOverlap(b.x, b.y, b.radius, partRect);

            if (hitPart) {
              hitBoss = true;
              shooter.shotsHit++;
              part.hp -= b.damage;
              part.hitFlashFrames = 4;
              boss.hp -= b.damage * 0.65;
              boss.hitFlashFrames = 3;
              audioEngine.playHit();

              if (part.hp <= 0) {
                part.destroyed = true;
                part.hp = 0;
                this.hitStopFrames = 3;
                this.camera.addShake(0.45);
                audioEngine.playExplosion(true);
                spawnParticleBurst(
                  this.particles,
                  partRect.x + partRect.width * 0.5,
                  partRect.y + partRect.height * 0.5,
                  18,
                  ['#F97316', '#FEF08A', '#FFFFFF'],
                  2.8,
                  26,
                  true
                );
                const pts = calculateKillScore(part.scoreValue, shooter.combo, this.settings.difficulty);
                shooter.score += pts;
                spawnFloatingText(this.floatingTexts, partRect.x, partRect.y, `${part.name} +${pts}`, '#38BDF8');
              }
              break;
            }
          }

          if (!hitBoss) {
            const bossRect = { x: boss.x, y: boss.y, width: boss.width, height: boss.height };
            const hitCore =
              b.kind === 'RAIL' || b.kind === 'ARC'
                ? segmentIntersectsRect(b.prevX, b.prevY, b.x, b.y, bossRect)
                : circleRectOverlap(b.x, b.y, b.radius, bossRect);

            if (hitCore) {
              hitBoss = true;
              shooter.shotsHit++;
              boss.hp -= b.damage;
              boss.hitFlashFrames = 3;
              audioEngine.playHit();
              spawnParticleBurst(this.particles, b.x, b.y, 4, [b.color, '#FFFFFF'], 1.4, 10, false);
            }
          }

          if (hitBoss) {
            if (b.kind === 'GRENADE') {
              this.handleExplosiveDetonation(b);
              b.active = false;
            } else if (b.pierceLeft > 0) {
              b.pierceLeft--;
            } else {
              b.active = false;
            }

            if (boss.hp <= 0 && !boss.defeated) {
              boss.hp = 0;
              boss.defeated = true;
              boss.defeatTimer = 95;
              this.hitStopFrames = 4;
              this.camera.addShake(0.7);
              const pts = calculateKillScore(5000, shooter.combo, this.settings.difficulty);
              shooter.score += pts;
              spawnFloatingText(this.floatingTexts, boss.x + boss.width * 0.5, boss.y, `+${pts}`, '#FACC15');
            }
          }
        }
      } else {
        // Enemy projectile vs Players
        for (const pl of this.players) {
          if (!pl.active || pl.dead || pl.invulnFrames > 0) continue;
          if (
            circleRectOverlap(b.x, b.y, b.radius, {
              x: pl.x + 2,
              y: pl.y + 2,
              width: pl.width - 4,
              height: pl.height - 3,
            })
          ) {
            if (b.kind === 'MORTAR_SHELL') {
              this.handleExplosiveDetonation(b);
            }
            b.active = false;
            this.handlePlayerHit(pl);
            break;
          }
        }
      }
    }

    // Fire Patches vs Enemies
    for (const fp of this.firePatches.items) {
      if (!fp.active || fp.owner === 'ENEMY' || fp.damageTick % 12 !== 0) continue;
      const shooter = fp.owner === 'P1' ? this.players[0] : this.players[1];
      for (const e of this.enemies.items) {
        if (!e.active || e.dying) continue;
        if (aabbOverlap(fp, { x: e.x, y: e.y, width: e.width, height: e.height })) {
          this.damageEnemy(e, fp.damage, shooter);
        }
      }
    }

    // Contact damage: Enemies vs Players
    for (const pl of this.players) {
      if (!pl.active || pl.dead || pl.invulnFrames > 0) continue;
      const pRect = { x: pl.x + 2, y: pl.y + 2, width: pl.width - 4, height: pl.height - 4 };
      for (const e of this.enemies.items) {
        if (!e.active || e.dying || e.kind === 'CARRIER_DRONE') continue;
        if (aabbOverlap(pRect, { x: e.x + 2, y: e.y + 2, width: e.width - 4, height: e.height - 4 })) {
          this.handlePlayerHit(pl);
          break;
        }
      }
    }
  }

  private triggerArcChain(
    sourceEnemy: EnemyEntity,
    chains: number,
    damage: number,
    shooter: PlayerEntity,
    hitUids: number[]
  ): void {
    let remaining = chains;
    const sx = sourceEnemy.x + sourceEnemy.width * 0.5;
    const sy = sourceEnemy.y + sourceEnemy.height * 0.5;

    for (const other of this.enemies.items) {
      if (remaining <= 0) break;
      if (!other.active || other.dying || other.uid === sourceEnemy.uid || hitUids.includes(other.uid)) {
        continue;
      }
      const ox = other.x + other.width * 0.5;
      const oy = other.y + other.height * 0.5;
      if (Math.hypot(ox - sx, oy - sy) <= 84) {
        hitUids.push(other.uid);
        this.damageEnemy(other, damage, shooter);
        spawnParticleBurst(this.particles, ox, oy, 6, ['#38BDF8', '#E0F2FE'], 1.8, 12, false);
        remaining--;
      }
    }
  }

  private damageEnemy(e: EnemyEntity, damage: number, shooter: PlayerEntity): void {
    e.hp -= damage;
    e.hitFlashFrames = 4;
    spawnParticleBurst(this.particles, e.x + e.width * 0.5, e.y + e.height * 0.5, 4, ['#FACC15', '#FFFFFF'], 1.5, 10, false);

    if (e.hp <= 0 && !e.dying) {
      e.dying = true;
      e.koTimer = 14;
      e.vx = (e.x > shooter.x ? 1 : -1) * 1.4;
      e.vy = -2.2;

      const isHeavy = e.kind.startsWith('MINI_');
      if (isHeavy) {
        this.hitStopFrames = 3;
        this.camera.addShake(0.45);
      }
      audioEngine.playExplosion(isHeavy);
      spawnParticleBurst(
        this.particles,
        e.x + e.width * 0.5,
        e.y + e.height * 0.5,
        isHeavy ? 22 : 12,
        ['#F97316', '#FEF08A', '#EF4444', '#FFFFFF'],
        isHeavy ? 3.2 : 2.3,
        24,
        true
      );

      // Update combo & score
      shooter.kills++;
      shooter.combo++;
      shooter.comboTimer = 180;
      const pts = calculateKillScore(e.scoreValue, shooter.combo, this.settings.difficulty);
      shooter.score += pts;
      const mult = getComboMultiplier(shooter.combo);
      spawnFloatingText(
        this.floatingTexts,
        e.x + e.width * 0.5,
        e.y,
        mult > 1 ? `+${pts} x${mult}` : `+${pts}`,
        '#FACC15'
      );

      // Carrier drone drops weapon capsule / grenade!
      if (e.kind === 'CARRIER_DRONE') {
        const weapon = e.dropWeapon ?? randomPickupWeapon();
        spawnPickup(this.pickups, 'WEAPON', e.x + 11, e.y + 8, weapon);
        if (e.dropGrenade) {
          spawnPickup(this.pickups, 'GRENADE', e.x + 22, e.y + 8);
        }
      } else if (isHeavy) {
        spawnPickup(this.pickups, 'ONE_UP', e.x + e.width * 0.5, e.y + 8);
      } else if (Math.random() < 0.14) {
        spawnPickup(this.pickups, 'GRENADE', e.x + 7, e.y + 8);
      }
    } else {
      audioEngine.playHit();
    }
  }

  private handleExplosiveDetonation(b: ProjectileEntity): void {
    const rad = b.blastRadius || 28;
    const isBig = rad >= 42;
    this.hitStopFrames = Math.max(this.hitStopFrames, 2);
    this.camera.addShake(isBig ? 0.55 : 0.35);
    audioEngine.playExplosion(true);
    spawnParticleBurst(
      this.particles,
      b.x,
      b.y,
      isBig ? 26 : 16,
      ['#F97316', '#FEF08A', '#EF4444', '#FFFFFF'],
      isBig ? 3.4 : 2.5,
      26,
      true
    );

    if (b.owner === 'P1' || b.owner === 'P2') {
      const shooter = b.owner === 'P1' ? this.players[0] : this.players[1];
      for (const e of this.enemies.items) {
        if (!e.active || e.dying) continue;
        if (circleRectOverlap(b.x, b.y, rad, { x: e.x, y: e.y, width: e.width, height: e.height })) {
          this.damageEnemy(e, b.damage, shooter);
        }
      }
      if (this.boss && this.boss.active && !this.boss.defeated && this.boss.invulnFrames === 0) {
        if (
          circleRectOverlap(b.x, b.y, rad, {
            x: this.boss.x,
            y: this.boss.y,
            width: this.boss.width,
            height: this.boss.height,
          })
        ) {
          this.boss.hp -= b.damage;
          this.boss.hitFlashFrames = 4;
          if (this.boss.hp <= 0) {
            this.boss.hp = 0;
            this.boss.defeated = true;
            this.boss.defeatTimer = 95;
          }
        }
      }
    } else {
      for (const pl of this.players) {
        if (!pl.active || pl.dead || pl.invulnFrames > 0) continue;
        if (circleRectOverlap(b.x, b.y, rad, { x: pl.x, y: pl.y, width: pl.width, height: pl.height })) {
          this.handlePlayerHit(pl);
        }
      }
    }
  }

  private handlePickupCollect(pl: PlayerEntity, pk: PickupEntity): void {
    if (pk.kind === 'WEAPON' && pk.weaponId) {
      const res = applyWeaponPickup(pl.weapons, pl.activeWeaponIndex, pk.weaponId);
      pl.weapons = res.slots;
      pl.activeWeaponIndex = res.activeIndex;
      const wName = WEAPON_CONFIGS[pk.weaponId].shortTag;
      const lv = pl.weapons[res.activeIndex].level;
      spawnFloatingText(
        this.floatingTexts,
        pl.x + 6,
        pl.y - 6,
        res.leveledUp ? `${wName} LV${lv}!` : wName,
        WEAPON_CONFIGS[pk.weaponId].color
      );
      audioEngine.playPickup(false);
    } else if (pk.kind === 'GRENADE') {
      pl.grenades = Math.min(9, pl.grenades + 2);
      spawnFloatingText(this.floatingTexts, pl.x + 6, pl.y - 6, '+2 GRENADE', '#84CC16');
      audioEngine.playPickup(false);
    } else if (pk.kind === 'ONE_UP') {
      pl.lives = Math.min(9, pl.lives + 1);
      spawnFloatingText(this.floatingTexts, pl.x + 6, pl.y - 6, '1-UP!', '#22C55E');
      audioEngine.playPickup(true);
    }
    this.pushHud(true);
  }

  private handlePlayerHit(pl: PlayerEntity): void {
    if (this.attractMode) {
      pl.invulnFrames = 60;
      return;
    }
    if (pl.dead || pl.invulnFrames > 0) return;
    pl.dead = true;
    pl.lives = Math.max(0, pl.lives - 1);
    pl.deathsThisStage++;
    pl.combo = 0;
    pl.comboTimer = 0;
    pl.chargeFrames = 0;
    pl.respawnFrames = 90;
    this.hitStopFrames = 3;
    this.camera.addShake(0.5);
    audioEngine.playPlayerDeath();
    spawnParticleBurst(
      this.particles,
      pl.x + 6,
      pl.y + 10,
      16,
      ['#DC2626', '#FACC15', '#FFFFFF'],
      2.6,
      24,
      true
    );
    this.pushHud(true);
  }

  private handleBossDefeated(boss: BossEntity): void {
    if (boss.id === 'SEVENTH_SUN' && !this.escapeActive) {
      // Stage 5 Final Boss triggers floor collapse into vertical escape climb!
      this.escapeActive = true;
      this.escapeCollapseY = this.stages[this.stageIndex].bossFloorY + 24;
      this.showAnnouncer(
        'CORE CRITICAL — ESCAPE!',
        'CLIMB THE CENTRAL ROPE TO THE SHUTTLE!',
        140
      );
      audioEngine.playBossSiren();
      this.pushHud(true);
      return;
    }
    this.completeStage();
  }

  private completeStage(): void {
    const stage = this.stages[this.stageIndex];
    const p1 = this.players[0];
    const p2 = this.players[1];
    const totalKills = p1.kills + (p2?.active ? p2.kills : 0);
    const totalFired = p1.shotsFired + (p2?.active ? p2.shotsFired : 0);
    const totalHit = p1.shotsHit + (p2?.active ? p2.shotsHit : 0);
    const deaths = p1.deathsThisStage + (p2?.active ? p2.deathsThisStage : 0);

    const tally = computeStageTally({
      stageIndex: stage.id,
      stageName: stage.name,
      kills: totalKills,
      shotsFired: totalFired,
      shotsHit: totalHit,
      clearTimeSec: this.stageFrames / 60,
      deathsThisStage: deaths,
    });
    p1.score += tally.totalStageBonus;
    this.stageTally = tally;
    this.screen = 'STAGE_CLEAR';
    this.showAnnouncer('MISSION COMPLETE', `BONUS +${tally.totalStageBonus}`, 140);
    audioEngine.stopMusic();
    audioEngine.playStageClear();
    this.pushHud(true);
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const stage = this.stages[this.stageIndex];
    const camX = Math.round(this.camera.x + this.camera.shakeOffsetX);
    const camY = Math.round(this.camera.y + this.camera.shakeOffsetY);

    renderStageBackground(ctx, stage, camX, camY, this.tick, this.escapeCollapseY);
    renderStageTilesAndForeground(ctx, stage, camX, camY, this.tick);

    // Avalanche boulders
    for (const r of this.rocks) {
      if (!r.active) continue;
      const sx = Math.round(r.x - camX);
      const sy = Math.round(r.y - camY);
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx - r.radius, sy - r.radius, r.radius * 2, r.radius * 2);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(sx - r.radius + 2, sy - r.radius + 1, r.radius * 2 - 4, 3);
    }

    renderPickups(ctx, this.pickups, camX, camY);
    renderEnemies(ctx, this.enemies, camX, camY);
    if (this.boss) {
      renderBoss(ctx, this.boss, camX, camY);
    }

    for (const pl of this.players) {
      renderPlayer(ctx, pl, camX, camY);
    }

    renderProjectilesAndEffects(
      ctx,
      this.projectiles,
      this.particles,
      this.firePatches,
      this.floatingTexts,
      camX,
      camY
    );

    renderCanvasHud(ctx, this.buildHudSnapshot(), this.tick);
  }

  private toPlayerHud(p: PlayerEntity): PlayerHudState {
    const activeSlot = p.weapons[p.activeWeaponIndex] ?? p.weapons[0];
    const cfg = WEAPON_CONFIGS[activeSlot.id];
    return {
      active: p.active,
      hero: p.hero,
      lives: p.lives,
      score: p.score,
      combo: p.combo,
      comboTimer: p.comboTimer,
      grenades: p.grenades,
      weapons: p.weapons.map((w) => ({ ...w })),
      activeWeaponIndex: p.activeWeaponIndex,
      chargeRatio: cfg.isChargeWeapon ? p.chargeFrames / 45 : 0,
      dead: p.dead,
    };
  }

  public buildHudSnapshot(): HudSnapshot {
    const p1 = this.players[0];
    const p2 = this.players[1];
    const finalScore = (p1?.score ?? 0) + (p2?.active ? p2.score : 0);

    return {
      screen: this.screen,
      playerCount: this.playerCount,
      stageIndex: this.stageIndex + 1,
      stageName: this.stages[this.stageIndex]?.name ?? '',
      credits: this.credits,
      continueTimer: this.continueTimer,
      p1: p1
        ? this.toPlayerHud(p1)
        : {
            active: true,
            hero: this.p1Hero,
            lives: 3,
            score: 0,
            combo: 0,
            comboTimer: 0,
            grenades: 4,
            weapons: [{ id: 'WARDOG', level: 1 }],
            activeWeaponIndex: 0,
            chargeRatio: 0,
            dead: false,
          },
      p2: p2 && p2.active ? this.toPlayerHud(p2) : null,
      boss:
        this.boss && this.boss.active && !this.boss.defeated
          ? {
              name: this.boss.name,
              title: this.boss.title,
              hp: Math.ceil(this.boss.hp),
              maxHp: this.boss.maxHp,
              phase: this.boss.phase,
              partsAlive: this.boss.parts.filter((pt) => !pt.destroyed).length,
              partsTotal: this.boss.parts.length,
            }
          : null,
      announcerText: this.announcerText,
      announcerSubtext: this.announcerSubtext,
      announcerTimer: this.announcerTimer,
      attractMode: this.attractMode,
      tally: this.stageTally,
      finalScore,
      qualifiesHighScore: qualifiesForHighScore(finalScore, this.cachedHighScores),
    };
  }

  private pushHud(force: boolean): void {
    if (force || this.tick - this.lastHudPushTick >= 6) {
      this.lastHudPushTick = this.tick;
      this.onHudChange(this.buildHudSnapshot());
    }
  }
}
