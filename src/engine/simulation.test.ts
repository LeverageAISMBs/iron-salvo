import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSS_CONFIGS } from '../data/enemies';
import { InputManager } from './input';
import { GameSimulation } from './simulation';
import type { GameSettings, HudSnapshot } from '../types/game';
import { TILE_SIZE } from '../types/level';
import { spawnEnemy } from '../entities/enemies';
import { spawnPickup } from '../entities/pickups';
import { spawnProjectile } from '../entities/projectiles';
import { createBoss, getBossPartRect } from '../entities/bosses';

const DEFAULT_SETTINGS: GameSettings = {
  volume: 0.6,
  muted: true,
  crtEnabled: false,
  difficulty: 'ARCADE',
  controlLayout: 'ARROWS_SPACE',
};

function createTestSim(): { sim: GameSimulation; latestHud: () => HudSnapshot } {
  let hud!: HudSnapshot;
  const input = new InputManager('ARROWS_SPACE');
  const sim = new GameSimulation(input, DEFAULT_SETTINGS, (snap) => {
    hud = snap;
  });
  return { sim, latestHud: () => hud };
}

test('attract mode clears cleanly on menu navigation and campaignRunId increments per run', () => {
  const { sim, latestHud } = createTestSim();
  sim.initAttractPreview(true);
  assert.equal(latestHud().attractMode, true);

  sim.setScreen('MODE_SELECT');
  assert.equal(latestHud().attractMode, false);
  assert.equal(latestHud().screen, 'MODE_SELECT');

  const firstRunId = latestHud().campaignRunId;
  sim.startNewCampaign(1, 'ROOK', 'VEGA', 0);
  assert.equal(latestHud().campaignRunId, firstRunId + 1);

  sim.startNewCampaign(2, 'VEGA', 'ROOK', 0);
  assert.equal(latestHud().campaignRunId, firstRunId + 2);
  sim.destroy();
});

test('piercing RAIL projectile hits boss core and each boss part at most once', () => {
  const { sim } = createTestSim();
  sim.startNewCampaign(1, 'ROOK', 'VEGA', 0);
  // Advance past STAGE_INTRO into PLAYING
  for (let i = 0; i < 100; i++) sim.fixedUpdate();

  const stage = sim.stages[0];
  assert.ok(stage);
  const boss = createBoss('VOSS', stage.bossArenaX, stage.bossFloorY, 'ARCADE');
  boss.invulnFrames = 0;
  const initialHp = boss.hp;
  const part0 = boss.parts[0];
  assert.ok(part0);
  const initialPartHp = part0.hp;

  // Inject boss and a long-traveling RAIL projectile directly into simulation internals for deterministic testing
  const internal = sim as unknown as {
    camera: { x: number; y: number };
    boss: typeof boss | null;
    bossSpawned: boolean;
    projectiles: Parameters<typeof spawnProjectile>[0];
  };
  internal.camera.x = stage.bossArenaX;
  internal.bossSpawned = true;
  internal.boss = boss;

  const rail = spawnProjectile(internal.projectiles, {
    owner: 'P1',
    kind: 'RAIL',
    x: boss.x - 12,
    y: boss.y + boss.height * 0.5,
    vx: 11,
    vy: 0,
    damage: 6,
    radius: 4,
    pierceLeft: 99,
    lifeFrames: 30,
    color: '#22D3EE',
  });
  assert.ok(rail);

  // Run 8 frames so the projectile crosses the entire 48px-wide boss
  for (let i = 0; i < 8; i++) sim.fixedUpdate();

  // Over 8 overlap frames, the RAIL shot may hit at most once per part (0.65 * 6 = 3.9) and once on core (6) = 9.9 total,
  // never 8 frames * 6 dmg = 48! And part0 takes at most 1 hit (6 dmg).
  const totalHpLost = initialHp - boss.hp;
  const partHpLost = initialPartHp - part0.hp;
  assert.ok(totalHpLost > 0 && totalHpLost <= 9.91, `expected deduplicated rail damage <= 9.9, got ${totalHpLost}`);
  assert.ok(partHpLost <= 6, `expected single part hit <= 6 dmg, got ${partHpLost}`);
  sim.destroy();
});

test('grenade explosion deals single damage on direct hit and awards BOSS_CONFIGS.scoreValue on defeat', () => {
  const { sim, latestHud } = createTestSim();
  sim.startNewCampaign(1, 'ROOK', 'VEGA', 0);
  for (let i = 0; i < 100; i++) sim.fixedUpdate();

  const internal = sim as unknown as {
    camera: { x: number; y: number };
    boss: ReturnType<typeof createBoss> | null;
    bossSpawned: boolean;
    enemies: Parameters<typeof spawnEnemy>[0];
    projectiles: Parameters<typeof spawnProjectile>[0];
  };

  // Spawn an enemy with 10 HP; a 7-damage grenade should NOT kill it in 1 hit (previously dealt 14 double dmg)
  const grunt = spawnEnemy(internal.enemies, 'RIFLEMAN', 180, 120, 'ARCADE');
  assert.ok(grunt);
  grunt.hp = 10;

  spawnProjectile(internal.projectiles, {
    owner: 'P1',
    kind: 'GRENADE',
    x: grunt.x + 4,
    y: grunt.y + 4,
    vx: 2,
    vy: 0,
    damage: 7,
    radius: 4,
    blastRadius: 40,
    lifeFrames: 30,
    color: '#84CC16',
  });

  sim.fixedUpdate();
  assert.equal(grunt.dying, false);
  assert.equal(grunt.hp, 3);

  // Drain hit-stop frames from the grunt explosion before testing boss detonation
  for (let i = 0; i < 4; i++) sim.fixedUpdate();

  // Now finish a low-HP boss with a grenade and verify score equals BOSS_CONFIGS.VOSS.scoreValue (and parts get damaged)
  const stage = sim.stages[0];
  assert.ok(stage);
  const boss = createBoss('VOSS', stage.bossArenaX, stage.bossFloorY, 'ARCADE');
  boss.hp = 5;
  boss.invulnFrames = 0;
  internal.camera.x = stage.bossArenaX;
  internal.bossSpawned = true;
  internal.boss = boss;

  const p0Before = boss.parts[0]?.hp ?? 0;
  const scoreBefore = latestHud().p1.score;
  spawnProjectile(internal.projectiles, {
    owner: 'P1',
    kind: 'GRENADE',
    x: boss.x + boss.width * 0.5,
    y: boss.y + boss.height * 0.5,
    vx: 1,
    vy: 0,
    damage: 7,
    radius: 4,
    blastRadius: 51,
    lifeFrames: 30,
    color: '#84CC16',
  });

  sim.fixedUpdate();
  assert.equal(boss.defeated, true);
  assert.ok((boss.parts[0]?.hp ?? 0) < p0Before, 'grenade blast should damage boss parts');
  assert.equal(
    latestHud().p1.score - scoreBefore,
    BOSS_CONFIGS.VOSS.scoreValue,
    'grenade boss kill should award BOSS_CONFIGS.VOSS.scoreValue'
  );
  sim.destroy();
});

test('0-lives co-op teammate stays dead across advanceNextStage()', () => {
  const { sim, latestHud } = createTestSim();
  sim.startNewCampaign(2, 'ROOK', 'VEGA', 0);

  const internal = sim as unknown as {
    players: Array<{ lives: number; dead: boolean; active: boolean }>;
  };
  const p2 = internal.players[1];
  assert.ok(p2);
  p2.lives = 0;
  p2.dead = true;

  sim.advanceNextStage();
  assert.equal(latestHud().stageIndex, 2);
  assert.equal(p2.dead, true);
  assert.equal(latestHud().p2?.dead, true);
  sim.destroy();
});

test('destructible tile 7 crate breaks on projectile impact and MEDAL pickup awards 500 points', () => {
  const { sim, latestHud } = createTestSim();
  sim.startNewCampaign(1, 'ROOK', 'VEGA', 0);
  for (let i = 0; i < 100; i++) sim.fixedUpdate();

  const stage = sim.stages[0];
  assert.ok(stage);
  const tx = 10;
  const ty = 7;
  stage.tiles[ty * stage.widthTiles + tx] = 7;

  const internal = sim as unknown as {
    projectiles: Parameters<typeof spawnProjectile>[0];
    pickups: Parameters<typeof spawnPickup>[0];
    players: Array<{ x: number; y: number }>;
  };

  spawnProjectile(internal.projectiles, {
    owner: 'P1',
    kind: 'SMG',
    x: tx * TILE_SIZE + 4,
    y: ty * TILE_SIZE + 8,
    vx: 3,
    vy: 0,
    damage: 2,
    radius: 2,
    lifeFrames: 20,
    color: '#FACC15',
  });

  sim.fixedUpdate();
  assert.equal(stage.tiles[ty * stage.widthTiles + tx], 0, 'tile 7 crate should shatter on bullet hit');

  const p1 = internal.players[0];
  assert.ok(p1);
  const scoreBefore = latestHud().p1.score;
  spawnPickup(internal.pickups, 'MEDAL', p1.x + 4, p1.y + 8);
  sim.fixedUpdate();
  assert.equal(latestHud().p1.score - scoreBefore, 500);
  sim.destroy();
});

test('getBossPartRect mirrors part offset when boss flips facing right', () => {
  const boss = createBoss('VOSS', 1000, 176, 'ARCADE');
  const part = boss.parts[0];
  assert.ok(part);

  boss.facing = -1;
  const leftFacing = getBossPartRect(boss, part);
  assert.equal(leftFacing.x, boss.x + part.offsetX);

  boss.facing = 1;
  const rightFacing = getBossPartRect(boss, part);
  assert.equal(rightFacing.x, boss.x + (boss.width - part.offsetX - part.width));
});

test('Stage 5 escape respawn keeps dead player safely above rising collapse and requires shuttle proximity', () => {
  const { sim, latestHud } = createTestSim();
  sim.startNewCampaign(1, 'ROOK', 'VEGA', 4); // Stage 5 (index 4)
  for (let i = 0; i < 100; i++) sim.fixedUpdate();

  const stage5 = sim.stages[4];
  assert.ok(stage5);
  const internal = sim as unknown as {
    camera: { x: number; y: number };
    escapeActive: boolean;
    escapeCollapseY: number | null;
    players: Array<{ x: number; y: number; dead: boolean; respawnFrames: number; lives: number }>;
  };
  internal.camera.x = stage5.bossArenaX;
  internal.escapeActive = true;
  internal.escapeCollapseY = 140;

  const p1 = internal.players[0];
  assert.ok(p1);
  // Away from shuttle (shuttleX ~ 3424): even at y = 40, stage must NOT complete
  p1.x = 3250;
  p1.y = 40;
  sim.fixedUpdate();
  assert.equal(latestHud().screen, 'PLAYING');

  // Respawning during escape places player above escapeCollapseY (not inside collapse hazard)
  p1.dead = true;
  p1.lives = 2;
  p1.respawnFrames = 1;
  sim.fixedUpdate();
  assert.equal(p1.dead, false);
  assert.ok(p1.y + 22 < (internal.escapeCollapseY ?? 0), 'respawn Y must remain safely above collapse line');

  // Reaching top near shuttleX completes Stage 5 into STAGE_CLEAR, then VICTORY
  p1.x = 3428;
  p1.y = 50;
  sim.fixedUpdate();
  assert.equal(latestHud().screen, 'STAGE_CLEAR');
  sim.advanceNextStage();
  assert.equal(latestHud().screen, 'VICTORY');
  sim.destroy();
});
