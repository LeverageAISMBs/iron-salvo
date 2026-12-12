import test from 'node:test';
import assert from 'node:assert/strict';
import { createStages } from './levels';
import { TILE_SIZE } from '../types/level';

test('all 5 stages are populated with valid dimensions, spawns, and boss arenas', () => {
  const stages = createStages();
  assert.equal(stages.length, 5);

  const bossIds = stages.map((s) => s.bossId);
  assert.deepEqual(bossIds, ['VOSS', 'KESTREL', 'TALLOW', 'ISHIKAWA', 'SEVENTH_SUN']);

  for (const stage of stages) {
    assert.equal(stage.tiles.length, stage.widthTiles * stage.heightTiles);
    assert.ok(stage.spawns.length >= 12, `Stage ${stage.id} should have >=12 spawns`);
    assert.ok(stage.setPieces.length >= 1, `Stage ${stage.id} should have set pieces`);
    assert.ok(stage.bossArenaX < stage.widthTiles * TILE_SIZE);
    assert.ok(stage.bossFloorY <= stage.heightTiles * TILE_SIZE);
  }
});
