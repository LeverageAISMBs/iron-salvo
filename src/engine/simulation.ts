import { CONTROL_LAYOUTS } from '../data/controls';
import { BOSS_CONFIGS } from '../data/enemies';
import { createStages, randomPickupWeapon } from '../data/levels';
import { WEAPON_CONFIGS } from '../data/weapons';
import { audioEngine } from './audio';
import { Camera } from './camera';
import { aabbOverlap, circleRectOverlap, segmentIntersectsRect } from './collision';
import type { InputManager } from './input';
import { ObjectPool } from './pool';
import {
  applyWeaponPickup,
  calculateKillScore,
  computeStageTally,
  DEFAULT_HIGH_SCORES,
  DIFFICULTY_MODIFIERS,
  getComboMultiplier,
  HIGH_SCORES_STORAGE_KEY,
  parseHighScores,
  qualifiesForHighScore,
} from './rules';
import { renderStageBackground, renderStageTilesAndForeground } from './worldRenderer';
import { createBoss, getBossPartRect, renderBoss, updateBoss } from '../entities/bosses';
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
  BossPart,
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
import { INTERNAL_WIDTH, TILE_SIZE, type StageConfig } from '../types/level';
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
  public campaignRunId = 1;

  // Reusable canvas HUD cache to avoid 60Hz heap allocations inside render()
  private canvasHudCache: HudSnapshot = {
    screen: 'TITLE',
    campaignRunId: 1,
    playerCount: 1,
    stageIndex: 1,
    stageName: '',
    credits: 3,
    continueTimer: 9,
    p1: {
      active: true,
      hero: 'ROOK',
      lives: 3,
      score: 0,
      combo: 0,
      comboTimer: 0,
      grenades: 4,
      weapons: [
        { id: 'WARDOG', level: 1 },
        { id: 'WARDOG', level: 1 },
        { id: 'WARDOG', level: 1 },
      ],
      activeWeaponIndex: 0,
      chargeRatio: 0,
      dead: false,
    },
    p2: {
      active: false,
      hero: 'VEGA',
      lives: 3,
      score: 0,
      combo: 0,
      comboTimer: 0,
      grenades: 4,
      weapons: [
        { id: 'WARDOG', level: 1 },
        { id: 'WARDOG', level: 1 },
        { id: 'WARDOG', level: 1 },
      ],
      activeWeaponIndex: 0,
      chargeRatio: 0,
      dead: false,
    },
    boss: {
      name: '',
      title: '',
      hp: 0,
      maxHp: 1,
      phase: 1,
      partsAlive: 0,
      partsTotal: 0,
    },
    announcerText: '',
    announcerSubtext: '',
    announcerTimer: 0,
    attractMode: false,
    tally: null,
    finalScore: 0,
    qualifiesHighScore: false,
  };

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

  public destroy(): void {
    audioEngine.stopMusic();
    this.enemies.clear();
    this.projectiles.clear();
    this.particles.clear();
    this.firePatches.clear();
    this.pickups.clear();
    this.floatingTexts.clear();
  }

  public refreshCachedHighScores(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(HIGH_SCORES_STORAGE_KEY);
        if (raw) {
          this.cachedHighScores = parseHighScores(JSON.parse(raw));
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
    this.campaignRunId++;
    this.attractMode = false;
    this.playerCount = playerCount;
    this.p1Hero = p1Hero;
    this.p2Hero = p2Hero;
    this.credits = 3;
    this.stages = createStages();
    this.stageIndex = startStageIndex;

    const stage = this.stages[startStageIndex];
    const startY = stage?.spawnY ?? 136;
    const lives = DIFFICULTY_MODIFIERS[this.settings.difficulty].startingLives;
    const p1 = createPlayer(1, p1Hero, lives, 40, startY);
    const p2 = createPlayer(2, p2Hero, lives, 24, startY);
    p2.active = playerCount === 2;
    this.players = [p1, p2];

    this.setupStage(startStageIndex, false);
    this.screen = 'STAGE_INTRO';
    this.introTimer = 95;
    if (stage) {
      this.showAnnouncer(`STAGE ${startStageIndex + 1} — GO!`, stage.name, 95);
      audioEngine.startMusic(stage.musicTheme);
    }
    this.pushHud(true);
  }

  private setupStage(index: number, isAttract: boolean): void {
    const stage = this.stages[index];
    if (!stage) return;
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

    const startY = stage.spawnY;
    if (isAttract || this.players.length === 0) {
      const p1 = createPlayer(1, this.p1Hero, 3, 44, startY);
      const p2 = createPlayer(2, this.p2Hero, 3, 28, startY);
      p2.active = false;
      this.players = [p1, p2];
    } else {
      for (let i = 0; i < this.players.length; i++) {
        const pl = this.players[i];
        if (!pl || !pl.active) continue;
        if (pl.lives <= 0) {
          pl.dead = true;
          continue;
        }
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
    if (screen !== 'PLAYING' && screen !== 'STAGE_INTRO') {
      this.attractMode = false;
    }
    if (screen === 'PAUSED') {
      audioEngine.setMusicPaused(true);
    } else if (screen === 'PLAYING') {
      audioEngine.setMusicPaused(false);
    } else if (screen === 'TITLE') {
      audioEngine.startMusic('TITLE');
    }
    this.pushHud(true);
  }

  public continueGame(): void {
    if (this.credits <= 0) return;
    this.credits--;
    const stage = this.stages[this.stageIndex];
    const floorY = stage?.bossFloorY ?? 176;
    const lives = DIFFICULTY_MODIFIERS[this.settings.difficulty].startingLives;
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      if (!p) continue;
      if (i === 0 || this.playerCount === 2) {
        p.active = true;
        p.dead = false;
        p.lives = lives;
        p.score = Math.floor(p.score * 0.5);
        p.grenades = 4;
        p.invulnFrames = 150;
        p.x = this.camera.x + 48 + i * 16;
        p.y = Math.max(32, floorY - 88);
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
    const nextStage = this.stages[this.stageIndex];
    if (nextStage) {
      this.showAnnouncer(`STAGE ${this.stageIndex + 1} — GO!`, nextStage.name, 95);
      audioEngine.startMusic(nextStage.musicTheme);
    }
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
      if (
        p1In.startJustPressed ||
        p1In.shootJustPressed ||
        p1In.jumpJustPressed ||
        p1In.grenadeJustPressed
      ) {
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
    if (!stage) return;
    const p1In = this.attractMode ? this.getAttractInput() : this.input.getP1();
    const p2In = this.input.getP2();

    // Local 2-player drop-in mid-game!
    const p1Ref = this.players[0];
    const p2Ref = this.players[1];
    if (!this.attractMode && p2Ref && !p2Ref.active && p2In.startJustPressed && p1Ref) {
      this.playerCount = 2;
      p2Ref.active = true;
      p2Ref.dead = false;
      p2Ref.lives = DIFFICULTY_MODIFIERS[this.settings.difficulty].startingLives;
      p2Ref.x = this.camera.x + 48;
      p2Ref.y = Math.max(24, p1Ref.y - 32);
      p2Ref.invulnFrames = 130;
      this.showAnnouncer('PLAYER 2 JOINED!', 'CO-OP ENGAGED', 75);
      audioEngine.playPickup(true);
      this.pushHud(true);
    }

    // Determine motorbike chase zone in Stage 4
    const leadPlayer = this.players.find((pl) => pl.active && !pl.dead) ?? p1Ref;
    if (!leadPlayer) return;
    let isBikeMode = false;
    for (const sp of stage.setPieces) {
      if (sp.kind === 'MOTORBIKE_CHASE' && leadPlayer.x >= sp.xStart && leadPlayer.x <= sp.xEnd) {
        isBikeMode = true;
        break;
      }
    }

    const safeRespawnY =
      this.escapeActive && this.escapeCollapseY !== null
        ? Math.max(40, Math.min(stage.bossFloorY - 96, this.escapeCollapseY - 48))
        : undefined;
    const bossDefeatedVictory = Boolean(this.boss?.defeated && !this.escapeActive);

    // Update players
    for (let i = 0; i < this.players.length; i++) {
      const pl = this.players[i];
      if (!pl) continue;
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
        (deadPlayer) => this.handlePlayerHit(deadPlayer),
        safeRespawnY,
        bossDefeatedVictory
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
    const targetPlayerY =
      activeAlive.length > 0
        ? this.escapeActive
          ? activeAlive.reduce((minY, pl) => Math.min(minY, pl.y), Infinity)
          : activeAlive.reduce((s, pl) => s + pl.y, 0) / activeAlive.length
        : leadPlayer.y;

    this.camera.update(stage, maxPlayerX, targetPlayerY, isBikeMode, stage.autoScrollSpeed ?? 1.5);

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
      this.settings.difficulty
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
      const escapeZone = stage.setPieces.find((sp) => sp.kind === 'ESCAPE_SHAFT');
      const shuttleCenterX = (escapeZone?.shuttleX ?? 3424) + 12;
      for (const pl of this.players) {
        if (!pl.active || pl.dead) continue;
        // Reached escape shuttle hatch at top of shaft!
        const playerCenterX = pl.x + pl.width * 0.5;
        if (pl.y <= 56 && Math.abs(playerCenterX - shuttleCenterX) <= 36) {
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
      (b) => this.handleExplosiveDetonation(b),
      (tx, ty) => this.handleTileDestroyed(tx, ty)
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
    const BOSS_CORE_UID = -1;

    // Player bullets vs Enemies & Bosses
    for (const b of this.projectiles.items) {
      if (!b.active) continue;

      if (b.owner === 'P1' || b.owner === 'P2') {
        const shooter = b.owner === 'P1' ? this.players[0] : this.players[1];
        if (!shooter) continue;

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

          // Shield Trooper blocks frontal bullets! (must be hit from behind, above, downward angle, or explosive/rail)
          const bulletFromFront =
            (e.facing === 1 && b.vx < 0) || (e.facing === -1 && b.vx > 0);
          const bypassesShield =
            b.kind === 'RAIL' ||
            b.kind === 'ARC' ||
            b.kind === 'GRENADE' ||
            b.vy > 0.3 ||
            b.y < e.y + 7;
          if (e.shieldFront && bulletFromFront && !bypassesShield) {
            b.active = false;
            spawnParticleBurst(this.particles, b.x, b.y, 4, ['#94A3B8', '#FFFFFF'], 1.6, 10, false);
            audioEngine.playHit();
            break;
          }

          b.hitUids.push(e.uid);
          shooter.shotsHit++;

          if (b.kind === 'GRENADE') {
            this.handleExplosiveDetonation(b);
            b.active = false;
            break;
          }

          this.damageEnemy(e, b.damage, shooter);

          // Arc Lance lightning chain!
          if (b.kind === 'ARC' && b.chainCount > 0) {
            this.triggerArcChain(e, b.chainCount, b.damage * 0.75, shooter, b.hitUids);
          }

          if (b.pierceLeft > 0) {
            b.pierceLeft--;
          } else {
            b.active = false;
            break;
          }
        }

        // Vs Boss & Destructible Parts (with per-target hitUids deduplication for piercing shots!)
        if (b.active && this.boss && this.boss.active && !this.boss.defeated && this.boss.invulnFrames === 0) {
          const boss = this.boss;
          let hitBoss = false;

          // Check destructible parts first
          for (let partIdx = 0; partIdx < boss.parts.length; partIdx++) {
            const part = boss.parts[partIdx];
            if (!part || part.destroyed) continue;
            const partUid = -100 - partIdx;
            if (b.hitUids.includes(partUid)) continue;

            const partRect = getBossPartRect(boss, part);
            const hitPart =
              b.kind === 'RAIL' || b.kind === 'ARC'
                ? segmentIntersectsRect(b.prevX, b.prevY, b.x, b.y, partRect)
                : circleRectOverlap(b.x, b.y, b.radius, partRect);

            if (hitPart) {
              hitBoss = true;
              b.hitUids.push(partUid);
              shooter.shotsHit++;
              if (b.kind !== 'GRENADE') {
                this.damageBossPart(boss, part, partRect, b.damage, shooter);
              }
              break;
            }
          }

          if (!hitBoss && !b.hitUids.includes(BOSS_CORE_UID)) {
            const bossRect = { x: boss.x, y: boss.y, width: boss.width, height: boss.height };
            const hitCore =
              b.kind === 'RAIL' || b.kind === 'ARC'
                ? segmentIntersectsRect(b.prevX, b.prevY, b.x, b.y, bossRect)
                : circleRectOverlap(b.x, b.y, b.radius, bossRect);

            if (hitCore) {
              hitBoss = true;
              b.hitUids.push(BOSS_CORE_UID);
              shooter.shotsHit++;
              if (b.kind !== 'GRENADE') {
                this.damageBossCore(boss, b.damage, b.x, b.y, b.color);
              }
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
              this.triggerBossDefeat(boss, shooter);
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
      if (!shooter) continue;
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

  private damageBossPart(
    boss: BossEntity,
    part: BossPart,
    partRect: { x: number; y: number; width: number; height: number },
    damage: number,
    shooter: PlayerEntity
  ): void {
    part.hp -= damage;
    part.hitFlashFrames = 4;
    boss.hp -= damage * 0.65;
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
  }

  private damageBossCore(
    boss: BossEntity,
    damage: number,
    hitX: number,
    hitY: number,
    color: string
  ): void {
    boss.hp -= damage;
    boss.hitFlashFrames = 3;
    audioEngine.playHit();
    spawnParticleBurst(this.particles, hitX, hitY, 4, [color, '#FFFFFF'], 1.4, 10, false);
  }

  private triggerBossDefeat(boss: BossEntity, shooter: PlayerEntity): void {
    boss.hp = 0;
    boss.defeated = true;
    boss.defeatTimer = 95;
    this.hitStopFrames = 4;
    this.camera.addShake(0.7);
    const baseScore = BOSS_CONFIGS[boss.id].scoreValue;
    const pts = calculateKillScore(baseScore, shooter.combo, this.settings.difficulty);
    shooter.score += pts;
    spawnFloatingText(this.floatingTexts, boss.x + boss.width * 0.5, boss.y, `+${pts}`, '#FACC15');
    this.pushHud(true);
  }

  private handleTileDestroyed(tx: number, ty: number): void {
    const cx = tx * TILE_SIZE + TILE_SIZE * 0.5;
    const cy = ty * TILE_SIZE + TILE_SIZE * 0.5;
    audioEngine.playExplosion(false);
    spawnParticleBurst(this.particles, cx, cy, 10, ['#D97706', '#92400E', '#FEF08A'], 2.2, 18, true);
    const roll = Math.random();
    if (roll < 0.55) {
      spawnPickup(this.pickups, 'MEDAL', cx, cy);
    } else if (roll < 0.8) {
      spawnPickup(this.pickups, 'GRENADE', cx, cy);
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
      } else {
        const roll = Math.random();
        if (roll < 0.1) {
          spawnPickup(this.pickups, 'GRENADE', e.x + 7, e.y + 8);
        } else if (roll < 0.2) {
          spawnPickup(this.pickups, 'MEDAL', e.x + 7, e.y + 8);
        }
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
      if (!shooter) return;

      // Splash destroys nearby tile 7 crates
      const stage = this.stages[this.stageIndex];
      if (stage) {
        const minTx = Math.max(0, Math.floor((b.x - rad) / TILE_SIZE));
        const maxTx = Math.min(stage.widthTiles - 1, Math.floor((b.x + rad) / TILE_SIZE));
        const minTy = Math.max(0, Math.floor((b.y - rad) / TILE_SIZE));
        const maxTy = Math.min(stage.heightTiles - 1, Math.floor((b.y + rad) / TILE_SIZE));
        for (let ty = minTy; ty <= maxTy; ty++) {
          for (let tx = minTx; tx <= maxTx; tx++) {
            const idx = ty * stage.widthTiles + tx;
            if (stage.tiles[idx] === 7) {
              stage.tiles[idx] = 0;
              this.handleTileDestroyed(tx, ty);
            }
          }
        }
      }

      for (const e of this.enemies.items) {
        if (!e.active || e.dying) continue;
        if (circleRectOverlap(b.x, b.y, rad, { x: e.x, y: e.y, width: e.width, height: e.height })) {
          this.damageEnemy(e, b.damage, shooter);
        }
      }
      if (this.boss && this.boss.active && !this.boss.defeated && this.boss.invulnFrames === 0) {
        const boss = this.boss;
        for (const part of boss.parts) {
          if (part.destroyed) continue;
          const partRect = getBossPartRect(boss, part);
          if (circleRectOverlap(b.x, b.y, rad, partRect)) {
            this.damageBossPart(boss, part, partRect, b.damage * 0.85, shooter);
          }
        }
        if (
          circleRectOverlap(b.x, b.y, rad, {
            x: boss.x,
            y: boss.y,
            width: boss.width,
            height: boss.height,
          })
        ) {
          this.damageBossCore(boss, b.damage, b.x, b.y, '#F97316');
        }
        if (boss.hp <= 0 && !boss.defeated) {
          this.triggerBossDefeat(boss, shooter);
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
      const lv = pl.weapons[res.activeIndex]?.level ?? 1;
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
    } else if (pk.kind === 'MEDAL') {
      const pts = calculateKillScore(500, pl.combo, this.settings.difficulty);
      pl.score += pts;
      spawnFloatingText(this.floatingTexts, pl.x + 6, pl.y - 6, `+${pts}`, '#FACC15');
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
    const stage = this.stages[this.stageIndex];
    if (boss.id === 'SEVENTH_SUN' && !this.escapeActive && stage) {
      // Stage 5 Final Boss unlocks arena & triggers floor collapse into vertical escape climb!
      this.camera.unlockArena(stage.widthTiles * TILE_SIZE);
      this.escapeActive = true;
      this.escapeCollapseY = stage.bossFloorY + 24;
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
    if (!stage || !p1) return;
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
    if (!stage) return;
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

    this.syncCanvasHudCache();
    const p2JoinHint = CONTROL_LAYOUTS[this.settings.controlLayout].p2Labels.joinOrStart ?? 'NUM ENTER / \\';
    renderCanvasHud(ctx, this.canvasHudCache, this.tick, p2JoinHint);
  }

  private syncPlayerHudInto(p: PlayerEntity, target: PlayerHudState): void {
    const activeSlot = p.weapons[p.activeWeaponIndex] ?? p.weapons[0];
    const cfg = activeSlot ? WEAPON_CONFIGS[activeSlot.id] : WEAPON_CONFIGS.WARDOG;
    target.active = p.active;
    target.hero = p.hero;
    target.lives = p.lives;
    target.score = p.score;
    target.combo = p.combo;
    target.comboTimer = p.comboTimer;
    target.grenades = p.grenades;
    target.weapons.length = p.weapons.length;
    for (let i = 0; i < p.weapons.length; i++) {
      const src = p.weapons[i];
      if (!src) continue;
      let dst = target.weapons[i];
      if (!dst) {
        dst = { id: src.id, level: src.level };
        target.weapons[i] = dst;
      } else {
        dst.id = src.id;
        dst.level = src.level;
      }
    }
    target.activeWeaponIndex = p.activeWeaponIndex;
    target.chargeRatio = cfg.isChargeWeapon ? p.chargeFrames / 45 : 0;
    target.dead = p.dead;
  }

  private syncCanvasHudCache(): void {
    const c = this.canvasHudCache;
    const p1 = this.players[0];
    const p2 = this.players[1];

    c.screen = this.screen;
    c.campaignRunId = this.campaignRunId;
    c.playerCount = this.playerCount;
    c.stageIndex = this.stageIndex + 1;
    c.stageName = this.stages[this.stageIndex]?.name ?? '';
    c.credits = this.credits;
    c.continueTimer = this.continueTimer;
    c.announcerText = this.announcerText;
    c.announcerSubtext = this.announcerSubtext;
    c.announcerTimer = this.announcerTimer;
    c.attractMode = this.attractMode;

    if (p1) {
      this.syncPlayerHudInto(p1, c.p1);
    }
    if (p2 && p2.active) {
      if (!c.p2) {
        c.p2 = {
          active: true,
          hero: p2.hero,
          lives: p2.lives,
          score: p2.score,
          combo: p2.combo,
          comboTimer: p2.comboTimer,
          grenades: p2.grenades,
          weapons: [],
          activeWeaponIndex: 0,
          chargeRatio: 0,
          dead: p2.dead,
        };
      }
      this.syncPlayerHudInto(p2, c.p2);
    } else if (c.p2) {
      c.p2.active = false;
    }

    if (this.boss && this.boss.active && !this.boss.defeated) {
      let aliveParts = 0;
      for (const pt of this.boss.parts) {
        if (!pt.destroyed) aliveParts++;
      }
      if (!c.boss) {
        c.boss = {
          name: this.boss.name,
          title: this.boss.title,
          hp: Math.ceil(this.boss.hp),
          maxHp: this.boss.maxHp,
          phase: this.boss.phase,
          partsAlive: aliveParts,
          partsTotal: this.boss.parts.length,
        };
      } else {
        c.boss.name = this.boss.name;
        c.boss.title = this.boss.title;
        c.boss.hp = Math.ceil(this.boss.hp);
        c.boss.maxHp = this.boss.maxHp;
        c.boss.phase = this.boss.phase;
        c.boss.partsAlive = aliveParts;
        c.boss.partsTotal = this.boss.parts.length;
      }
    } else {
      c.boss = null;
    }
  }

  private toPlayerHud(p: PlayerEntity): PlayerHudState {
    const activeSlot = p.weapons[p.activeWeaponIndex] ?? p.weapons[0];
    const cfg = activeSlot ? WEAPON_CONFIGS[activeSlot.id] : WEAPON_CONFIGS.WARDOG;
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
      campaignRunId: this.campaignRunId,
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
