import type { ControlLayoutId, GameSettings } from '../types/game';

export interface PlayerBindingDisplay {
  moveAim: string;
  jumpDrop: string;
  shoot: string;
  grenade: string;
  swapWeapon: string;
  aimLockSlide: string;
  joinOrStart?: string | undefined;
}

export interface PlayerCodeBinding {
  left: readonly string[];
  right: readonly string[];
  up: readonly string[];
  down: readonly string[];
  shoot: readonly string[];
  jump: readonly string[];
  switchWeapon: readonly string[];
  aimLock: readonly string[];
  grenade: readonly string[];
  start: readonly string[];
}

export interface ControlLayoutConfig {
  id: ControlLayoutId;
  name: string;
  badge: string;
  summary: string;
  p1Codes: PlayerCodeBinding;
  p2Codes: PlayerCodeBinding;
  p1Labels: PlayerBindingDisplay;
  p2Labels: PlayerBindingDisplay;
}

export const DEFAULT_CONTROL_LAYOUT: ControlLayoutId = 'ARROWS_SPACE';

export const CONTROL_LAYOUTS: Record<ControlLayoutId, ControlLayoutConfig> = {
  ARROWS_SPACE: {
    id: 'ARROWS_SPACE',
    name: 'ARROWS + SPACE',
    badge: 'DEFAULT',
    summary: 'Arrows Move/Aim · Space Jump · Z Shoot · X Grenade · C Swap',
    p1Codes: {
      left: ['ArrowLeft'],
      right: ['ArrowRight'],
      up: ['ArrowUp'],
      down: ['ArrowDown'],
      shoot: ['KeyZ'],
      jump: ['Space'],
      switchWeapon: ['KeyC'],
      aimLock: ['ShiftLeft'],
      grenade: ['KeyX'],
      start: ['Enter'],
    },
    p2Codes: {
      left: ['KeyA'],
      right: ['KeyD'],
      up: ['KeyW'],
      down: ['KeyS'],
      shoot: ['KeyF'],
      jump: ['KeyG'],
      switchWeapon: ['KeyR'],
      aimLock: ['KeyQ'],
      grenade: ['KeyH'],
      start: ['NumpadEnter', 'Backslash'],
    },
    p1Labels: {
      moveAim: 'Arrow Keys',
      jumpDrop: 'Space (Down + Space: Drop)',
      shoot: 'Z',
      grenade: 'X',
      swapWeapon: 'C',
      aimLockSlide: 'Left Shift (Down + Shift: Slide)',
    },
    p2Labels: {
      moveAim: 'W A S D',
      jumpDrop: 'G (S + G: Drop)',
      shoot: 'F',
      grenade: 'H',
      swapWeapon: 'R',
      aimLockSlide: 'Q (S + Q: Slide)',
      joinOrStart: 'Num Enter / \\',
    },
  },
  WASD_SPACE: {
    id: 'WASD_SPACE',
    name: 'WASD + SPACE',
    badge: 'PC ACTION',
    summary: 'WASD Move/Aim · Space Jump · J Shoot · K Grenade · L Swap',
    p1Codes: {
      left: ['KeyA'],
      right: ['KeyD'],
      up: ['KeyW'],
      down: ['KeyS'],
      shoot: ['KeyJ'],
      jump: ['Space'],
      switchWeapon: ['KeyL'],
      aimLock: ['ShiftLeft'],
      grenade: ['KeyK'],
      start: ['Enter'],
    },
    p2Codes: {
      left: ['ArrowLeft'],
      right: ['ArrowRight'],
      up: ['ArrowUp'],
      down: ['ArrowDown'],
      shoot: ['Numpad1'],
      jump: ['Numpad2'],
      switchWeapon: ['Numpad3'],
      aimLock: ['ShiftRight'],
      grenade: ['Numpad0'],
      start: ['NumpadEnter', 'Backslash'],
    },
    p1Labels: {
      moveAim: 'W A S D',
      jumpDrop: 'Space (S + Space: Drop)',
      shoot: 'J',
      grenade: 'K',
      swapWeapon: 'L',
      aimLockSlide: 'Left Shift (S + Shift: Slide)',
    },
    p2Labels: {
      moveAim: 'Arrow Keys',
      jumpDrop: 'Numpad 2',
      shoot: 'Numpad 1',
      grenade: 'Numpad 0',
      swapWeapon: 'Numpad 3',
      aimLockSlide: 'Right Shift',
      joinOrStart: 'Num Enter / \\',
    },
  },
  CLASSIC_ARCADE: {
    id: 'CLASSIC_ARCADE',
    name: 'CLASSIC ARCADE',
    badge: 'RETRO 2P',
    summary: 'WASD Move/Aim · J Shoot · K Jump · L Swap · Space Grenade',
    p1Codes: {
      left: ['KeyA'],
      right: ['KeyD'],
      up: ['KeyW'],
      down: ['KeyS'],
      shoot: ['KeyJ'],
      jump: ['KeyK'],
      switchWeapon: ['KeyL'],
      aimLock: ['ShiftLeft'],
      grenade: ['Space'],
      start: ['Enter'],
    },
    p2Codes: {
      left: ['ArrowLeft'],
      right: ['ArrowRight'],
      up: ['ArrowUp'],
      down: ['ArrowDown'],
      shoot: ['Numpad1'],
      jump: ['Numpad2'],
      switchWeapon: ['Numpad3'],
      aimLock: ['ShiftRight'],
      grenade: ['Numpad0'],
      start: ['NumpadEnter', 'Backslash'],
    },
    p1Labels: {
      moveAim: 'W A S D',
      jumpDrop: 'K (S + K: Drop)',
      shoot: 'J',
      grenade: 'Space',
      swapWeapon: 'L',
      aimLockSlide: 'Left Shift (S + Shift: Slide)',
    },
    p2Labels: {
      moveAim: 'Arrow Keys',
      jumpDrop: 'Numpad 2',
      shoot: 'Numpad 1',
      grenade: 'Numpad 0',
      swapWeapon: 'Numpad 3',
      aimLockSlide: 'Right Shift',
      joinOrStart: 'Num Enter / \\',
    },
  },
};

export const CONTROL_LAYOUT_LIST: readonly ControlLayoutConfig[] = [
  CONTROL_LAYOUTS.ARROWS_SPACE,
  CONTROL_LAYOUTS.WASD_SPACE,
  CONTROL_LAYOUTS.CLASSIC_ARCADE,
];

export interface InstructionTip {
  title: string;
  detail: string;
}

export const BASIC_INSTRUCTIONS: readonly InstructionTip[] = [
  {
    title: 'MOVE & 8-WAY AIM',
    detail: 'Hold direction keys to aim in 8 directions while running or jumping. Hold Aim-Lock to plant your feet and aim any angle.',
  },
  {
    title: 'JUMP, DROP & SLIDE',
    detail: 'Tap Jump for a low hop or hold for full height. Press Down + Jump on thin platforms to drop through, or Down + Aim-Lock + Left/Right to slide.',
  },
  {
    title: 'WEAPONS & UPGRADES',
    detail: 'Shoot flying Supply Carriers for weapon capsules. Hold up to 2 special weapons plus your infinite SMG—picking up duplicates upgrades them to LV 3.',
  },
  {
    title: 'GRENADES, LIVES & CO-OP',
    detail: 'Chain kills without taking damage for up to a 4x score multiplier. You have 3 lives per credit (1-hit deaths); P2 can drop in anytime.',
  },
];

export function isControlLayoutId(value: unknown): value is ControlLayoutId {
  return value === 'ARROWS_SPACE' || value === 'WASD_SPACE' || value === 'CLASSIC_ARCADE';
}

export function normalizeSettings(raw: unknown): GameSettings {
  const defaults: GameSettings = {
    volume: 0.6,
    muted: false,
    crtEnabled: true,
    difficulty: 'ARCADE',
    controlLayout: DEFAULT_CONTROL_LAYOUT,
  };
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Record<string, unknown>;
  const vol = typeof obj.volume === 'number' && Number.isFinite(obj.volume)
    ? Math.max(0, Math.min(1, obj.volume))
    : defaults.volume;
  const muted = typeof obj.muted === 'boolean' ? obj.muted : defaults.muted;
  const crtEnabled = typeof obj.crtEnabled === 'boolean' ? obj.crtEnabled : defaults.crtEnabled;
  const difficulty =
    obj.difficulty === 'EASY' || obj.difficulty === 'ARCADE' || obj.difficulty === 'HARD'
      ? obj.difficulty
      : defaults.difficulty;
  const controlLayout = isControlLayoutId(obj.controlLayout)
    ? obj.controlLayout
    : defaults.controlLayout;

  return { volume: vol, muted, crtEnabled, difficulty, controlLayout };
}
