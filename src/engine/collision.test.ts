import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aabbOverlap,
  circleRectOverlap,
  resolveHorizontalTileCollision,
  resolveVerticalTileCollision,
  segmentIntersectsRect,
} from './collision';
import type { StageConfig } from '../types/level';

function makeFlatStage(): StageConfig {
  const widthTiles = 10;
  const heightTiles = 6;
  const tiles = new Uint8Array(widthTiles * heightTiles);
  // Row 5 solid floor, row 3 one-way platform
  for (let x = 0; x < widthTiles; x++) {
    tiles[5 * widthTiles + x] = 1;
    if (x >= 2 && x <= 5) {
      tiles[3 * widthTiles + x] = 2;
    }
  }
  // Wall at x=7, y=4
  tiles[4 * widthTiles + 7] = 1;

  return {
    id: 1,
    name: 'Test',
    subtitle: 'Test',
    widthTiles,
    heightTiles,
    tiles,
    palette: {
      skyTop: '#000',
      skyBottom: '#000',
      groundTop: '#000',
      groundFill: '#000',
      groundDetail: '#000',
      platformTop: '#000',
      platformFill: '#000',
      hazardColor: '#000',
      accent: '#000',
    },
    parallax: [
      { speedFactor: 0.1, kind: 'CANOPY_MOUNTAINS', primaryColor: '#000', secondaryColor: '#000', accentColor: '#000' },
      { speedFactor: 0.3, kind: 'RIVER_MIST', primaryColor: '#000', secondaryColor: '#000', accentColor: '#000' },
      { speedFactor: 0.5, kind: 'JUNGLE_TREES', primaryColor: '#000', secondaryColor: '#000', accentColor: '#000' },
    ],
    spawns: [],
    setPieces: [],
    bossId: 'VOSS',
    bossArenaX: 100,
    bossFloorY: 80,
    spawnY: 48,
    gravityScale: 1,
    weather: 'NONE',
    musicTheme: 'JUNGLE',
  };
}

test('AABB and circle-rect overlap detect intersections accurately', () => {
  assert.equal(
    aabbOverlap({ x: 0, y: 0, width: 10, height: 10 }, { x: 8, y: 8, width: 10, height: 10 }),
    true
  );
  assert.equal(
    aabbOverlap({ x: 0, y: 0, width: 10, height: 10 }, { x: 10, y: 0, width: 10, height: 10 }),
    false
  );
  assert.equal(
    circleRectOverlap(5, 5, 6, { x: 10, y: 4, width: 10, height: 10 }),
    true
  );
});

test('segment intersection detects piercing rail hits', () => {
  assert.equal(
    segmentIntersectsRect(0, 10, 100, 10, { x: 40, y: 5, width: 12, height: 12 }),
    true
  );
  assert.equal(
    segmentIntersectsRect(0, 10, 30, 10, { x: 40, y: 5, width: 12, height: 12 }),
    false
  );
});

test('tilemap collision handles solid walls and one-way drop-through platforms', () => {
  const stage = makeFlatStage();
  // Falling onto platform at y = 3*16 = 48
  const land = resolveVerticalTileCollision(stage, 40, 26, 12, 22, 2, false);
  assert.equal(land.onGround, true);
  assert.equal(land.y, 26);

  // Drop through same platform when dropThrough=true
  const drop = resolveVerticalTileCollision(stage, 40, 26, 12, 22, 2, true);
  assert.equal(drop.onGround, false);
  assert.equal(drop.y, 28);

  // Wall collision at x=7*16=112
  const wall = resolveHorizontalTileCollision(stage, 98, 60, 14, 18, 4);
  assert.equal(wall.hitWall, true);
  assert.equal(wall.x, 98);
});

test('adjacent hazard tile is never masked by solid ground tile, and tile 7 crate is solid', () => {
  const stage = makeFlatStage();
  // Place hazard (5) at x=2, y=5 next to solid tile (1) at x=1, y=5
  stage.tiles[5 * stage.widthTiles + 2] = 5;
  // Player feet (with 2px horizontal inset) span tile x=1 (solid) and tile x=2 (hazard)
  const res = resolveVerticalTileCollision(stage, 22, 58, 12, 22, 2, false);
  assert.equal(res.onGround, true);
  assert.equal(res.hitHazard, true);

  // Conveyor tile (3) pushes right, destructible crate (7) blocks horizontal movement
  stage.tiles[5 * stage.widthTiles + 3] = 3;
  const conv = resolveVerticalTileCollision(stage, 48, 58, 12, 22, 2, false);
  assert.ok(conv.conveyorPush > 0);

  stage.tiles[4 * stage.widthTiles + 4] = 7;
  const crateWall = resolveHorizontalTileCollision(stage, 50, 60, 12, 18, 4);
  assert.equal(crateWall.hitWall, true);
});

