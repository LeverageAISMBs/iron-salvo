import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyWeaponPickup,
  calculateKillScore,
  computeStageTally,
  DEFAULT_HIGH_SCORES,
  getComboMultiplier,
  getGrenadeBlastRadius,
  getWeaponDamage,
  parseHighScores,
  qualifiesForHighScore,
  sanitizeInitials,
  sortAndTrimHighScores,
} from './rules';
import type { HighScoreEntry, WeaponSlot } from '../types/game';

test('combo multiplier scales by consecutive kills without damage', () => {
  assert.equal(getComboMultiplier(0), 1);
  assert.equal(getComboMultiplier(3), 1.5);
  assert.equal(getComboMultiplier(6), 2);
  assert.equal(getComboMultiplier(16), 3);
  assert.equal(getComboMultiplier(25), 4);
});

test('kill score scales with combo and difficulty', () => {
  assert.equal(calculateKillScore(100, 0, 'ARCADE'), 100);
  assert.equal(calculateKillScore(100, 6, 'ARCADE'), 200);
  assert.equal(calculateKillScore(100, 6, 'HARD'), 270);
});

test('weapon pickup adds slots up to 2 specials and levels up duplicates to Lv3', () => {
  const start: WeaponSlot[] = [{ id: 'WARDOG', level: 1 }];
  const r1 = applyWeaponPickup(start, 0, 'HELLFAN');
  assert.equal(r1.slots.length, 2);
  assert.equal(r1.activeIndex, 1);
  assert.equal(r1.leveledUp, false);

  const r2 = applyWeaponPickup(r1.slots, r1.activeIndex, 'HELLFAN');
  assert.equal(r2.slots[1]?.level, 2);
  assert.equal(r2.leveledUp, true);

  const r3 = applyWeaponPickup(r2.slots, r2.activeIndex, 'HELLFAN');
  assert.equal(r3.slots[1]?.level, 3);
  assert.equal(r3.leveledUp, true);

  const r4 = applyWeaponPickup(r3.slots, r3.activeIndex, 'HELLFAN');
  assert.equal(r4.slots[1]?.level, 3);
  assert.equal(r4.leveledUp, false);

  const r5 = applyWeaponPickup(r4.slots, r4.activeIndex, 'ARC_LANCE');
  assert.equal(r5.slots.length, 3);
  assert.equal(r5.slots[2]?.id, 'ARC_LANCE');

  // Picking a 4th weapon replaces the active special slot, preserving WARDOG at index 0
  const r6 = applyWeaponPickup(r5.slots, 2, 'BUZZSAW');
  assert.equal(r6.slots[0]?.id, 'WARDOG');
  assert.equal(r6.slots[2]?.id, 'BUZZSAW');
});

test('Rook grenade blast radius passive gives +50% radius over Vega', () => {
  const rookRad = getGrenadeBlastRadius('ROOK');
  const vegaRad = getGrenadeBlastRadius('VEGA');
  assert.equal(rookRad, Math.round(vegaRad * 1.5));
});

test('Widowmaker charge scaling increases damage up to full charge', () => {
  const tap = getWeaponDamage('WIDOWMAKER', 1, 0);
  const full = getWeaponDamage('WIDOWMAKER', 1, 1);
  assert.ok(full > tap * 2);
});

test('stage tally awards time, accuracy, and no-death bonuses', () => {
  const tally = computeStageTally({
    stageIndex: 1,
    stageName: 'Jungle Riverbase',
    kills: 40,
    shotsFired: 100,
    shotsHit: 75,
    clearTimeSec: 120,
    deathsThisStage: 0,
  });
  assert.equal(tally.accuracyPct, 75);
  assert.equal(tally.timeBonus, 1500);
  assert.equal(tally.noDeathBonus, 2500);
  assert.ok(tally.totalStageBonus > 4000);
});

test('high score sorting, qualification, and initials sanitization', () => {
  assert.equal(sanitizeInitials('r7!'), 'R7A');
  const list: HighScoreEntry[] = Array.from({ length: 8 }, (_, i) => ({
    initials: 'AAA',
    score: (i + 1) * 1000,
    stage: 1,
    hero: 'ROOK',
    difficulty: 'ARCADE',
    date: '2026-01-01',
  }));
  const sorted = sortAndTrimHighScores(list);
  assert.equal(sorted[0]?.score, 8000);
  assert.equal(sorted[7]?.score, 1000);
  assert.equal(qualifiesForHighScore(1500, sorted), true);
  assert.equal(qualifiesForHighScore(500, sorted), false);
});

test('parseHighScores rejects corrupt data and normalizes mixed valid entries', () => {
  assert.deepEqual(parseHighScores('corrupt'), [...DEFAULT_HIGH_SCORES]);
  assert.deepEqual(parseHighScores([]), [...DEFAULT_HIGH_SCORES]);

  const parsed = parseHighScores([
    null,
    { initials: 'ab', score: Number.NaN },
    { initials: 'x!9', score: 12345.6, hero: 'UNKNOWN', difficulty: 'NOPE', stage: 99, date: 42 },
    { initials: 'vg', score: 50000, hero: 'VEGA', difficulty: 'HARD', stage: 4, date: '2026-05-01T12:00:00Z' },
  ]);

  assert.equal(parsed.length, 2);
  assert.equal(parsed[0]?.initials, 'VGA');
  assert.equal(parsed[0]?.score, 50000);
  assert.equal(parsed[0]?.hero, 'VEGA');
  assert.equal(parsed[0]?.difficulty, 'HARD');
  assert.equal(parsed[0]?.date, '2026-05-01');
  assert.equal(parsed[1]?.initials, 'X9A');
  assert.equal(parsed[1]?.hero, 'ROOK');
  assert.equal(parsed[1]?.difficulty, 'ARCADE');
  assert.equal(parsed[1]?.stage, 5);
});

