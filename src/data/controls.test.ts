import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASIC_INSTRUCTIONS,
  CONTROL_LAYOUT_LIST,
  CONTROL_LAYOUTS,
  DEFAULT_CONTROL_LAYOUT,
  isControlLayoutId,
  normalizeSettings,
  type PlayerCodeBinding,
} from './controls';

function flattenCodes(binding: PlayerCodeBinding): string[] {
  return [
    ...binding.left,
    ...binding.right,
    ...binding.up,
    ...binding.down,
    ...binding.shoot,
    ...binding.jump,
    ...binding.switchWeapon,
    ...binding.aimLock,
    ...binding.grenade,
    ...binding.start,
  ];
}

test('default control layout uses Arrow keys for move/aim and Space for jump', () => {
  assert.equal(DEFAULT_CONTROL_LAYOUT, 'ARROWS_SPACE');
  assert.equal(CONTROL_LAYOUT_LIST.length, 3);

  const def = CONTROL_LAYOUTS[DEFAULT_CONTROL_LAYOUT];
  assert.deepEqual(def.p1Codes.left, ['ArrowLeft']);
  assert.deepEqual(def.p1Codes.right, ['ArrowRight']);
  assert.deepEqual(def.p1Codes.up, ['ArrowUp']);
  assert.deepEqual(def.p1Codes.down, ['ArrowDown']);
  assert.deepEqual(def.p1Codes.jump, ['Space']);
});

test('all control layouts have conflict-free P1, P2, and Pause key bindings', () => {
  const globalPauseCodes = new Set(['Escape', 'KeyP']);

  for (const layout of CONTROL_LAYOUT_LIST) {
    const p1All = flattenCodes(layout.p1Codes);
    const p2All = flattenCodes(layout.p2Codes);

    assert.equal(new Set(p1All).size, p1All.length, `${layout.id} P1 has duplicate bindings`);
    assert.equal(new Set(p2All).size, p2All.length, `${layout.id} P2 has duplicate bindings`);

    const p1Set = new Set(p1All);
    for (const code of p2All) {
      assert.equal(
        p1Set.has(code),
        false,
        `${layout.id} shares key ${code} between P1 and P2`
      );
    }

    for (const code of [...p1All, ...p2All]) {
      assert.equal(
        globalPauseCodes.has(code),
        false,
        `${layout.id} conflicts with global pause key ${code}`
      );
    }
  }
});

test('basic instructions cover core mechanics', () => {
  assert.ok(BASIC_INSTRUCTIONS.length >= 4);
  for (const tip of BASIC_INSTRUCTIONS) {
    assert.ok(tip.title.length > 0);
    assert.ok(tip.detail.length > 10);
  }
});

test('normalizeSettings migrates legacy settings and validates controlLayout', () => {
  assert.equal(isControlLayoutId('ARROWS_SPACE'), true);
  assert.equal(isControlLayoutId('WASD_SPACE'), true);
  assert.equal(isControlLayoutId('CLASSIC_ARCADE'), true);
  assert.equal(isControlLayoutId('UNKNOWN'), false);

  const legacy = normalizeSettings({
    volume: 0.8,
    muted: false,
    crtEnabled: false,
    difficulty: 'HARD',
  });
  assert.equal(legacy.controlLayout, 'ARROWS_SPACE');
  assert.equal(legacy.volume, 0.8);
  assert.equal(legacy.crtEnabled, false);
  assert.equal(legacy.difficulty, 'HARD');

  const preserved = normalizeSettings({
    volume: 2.5,
    muted: true,
    crtEnabled: true,
    difficulty: 'INVALID',
    controlLayout: 'WASD_SPACE',
  });
  assert.equal(preserved.controlLayout, 'WASD_SPACE');
  assert.equal(preserved.volume, 1);
  assert.equal(preserved.muted, true);
  assert.equal(preserved.difficulty, 'ARCADE');
});
