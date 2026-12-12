import { CONTROL_LAYOUTS, DEFAULT_CONTROL_LAYOUT } from '../data/controls';
import type { ControlLayoutId, PlayerInputState } from '../types/game';

function emptyInput(): PlayerInputState {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    shoot: false,
    shootJustPressed: false,
    jump: false,
    jumpJustPressed: false,
    jumpJustReleased: false,
    switchWeaponJustPressed: false,
    aimLock: false,
    grenadeJustPressed: false,
    startJustPressed: false,
  };
}

function hasAnyCode(set: ReadonlySet<string>, codes: readonly string[]): boolean {
  for (let i = 0; i < codes.length; i++) {
    const code = codes[i];
    if (code !== undefined && set.has(code)) return true;
  }
  return false;
}

export class InputManager {
  private keysDown = new Set<string>();
  private pendingPresses = new Set<string>();
  private prevP1 = emptyInput();
  private prevP2 = emptyInput();
  private p1State = emptyInput();
  private p2State = emptyInput();
  private pauseJustPressed = false;
  private prevEscapeOrP = false;
  private anyInputTimestamp = performance.now();
  private controlLayout: ControlLayoutId = DEFAULT_CONTROL_LAYOUT;

  constructor(initialLayout: ControlLayoutId = DEFAULT_CONTROL_LAYOUT) {
    this.controlLayout = initialLayout;
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleBlur = this.handleBlur.bind(this);
    this.resetIdleTimer = this.resetIdleTimer.bind(this);
  }

  setControlLayout(layout: ControlLayoutId): void {
    this.controlLayout = layout;
  }

  getControlLayout(): ControlLayoutId {
    return this.controlLayout;
  }

  attach(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('pointerdown', this.resetIdleTimer);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleBlur);
  }

  detach(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('pointerdown', this.resetIdleTimer);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleBlur);
  }

  clearAll(): void {
    this.keysDown.clear();
    this.pendingPresses.clear();
    this.p1State = emptyInput();
    this.p2State = emptyInput();
    this.prevP1 = emptyInput();
    this.prevP2 = emptyInput();
    this.pauseJustPressed = false;
    this.prevEscapeOrP = false;
  }

  private handleBlur(): void {
    this.keysDown.clear();
    this.pendingPresses.clear();
    this.prevP1 = emptyInput();
    this.prevP2 = emptyInput();
    this.prevEscapeOrP = false;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      // Allow typing in inputs if focused
      const activeTag = document.activeElement?.tagName;
      if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA') {
        e.preventDefault();
      }
    }
    if (!e.repeat && !this.keysDown.has(code)) {
      this.pendingPresses.add(code);
    }
    this.keysDown.add(code);
    this.anyInputTimestamp = performance.now();
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keysDown.delete(e.code);
  }

  getIdleMs(): number {
    return performance.now() - this.anyInputTimestamp;
  }

  resetIdleTimer(): void {
    this.anyInputTimestamp = performance.now();
  }

  private readGamepad(index: number): {
    left: boolean;
    right: boolean;
    up: boolean;
    down: boolean;
    jump: boolean;
    shoot: boolean;
    grenade: boolean;
    switchWeapon: boolean;
    aimLock: boolean;
    start: boolean;
  } | null {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    const gp = pads[index];
    if (!gp) return null;

    const axX = gp.axes[0] ?? 0;
    const axY = gp.axes[1] ?? 0;
    const btn = (i: number): boolean => Boolean(gp.buttons[i]?.pressed);

    if (gp.buttons.some((b) => b.pressed) || Math.abs(axX) > 0.35 || Math.abs(axY) > 0.35) {
      this.anyInputTimestamp = performance.now();
    }

    return {
      left: axX < -0.35 || btn(14),
      right: axX > 0.35 || btn(15),
      up: axY < -0.35 || btn(12),
      down: axY > 0.35 || btn(13),
      jump: btn(0), // A / Cross
      shoot: btn(2) || btn(7), // X / Square / RT
      grenade: btn(1), // B / Circle
      switchWeapon: btn(3) || btn(5), // Y / RB
      aimLock: btn(4) || btn(6), // LB / LT
      start: btn(9), // Start
    };
  }

  pollFrame(): void {
    const k = this.keysDown;
    const p = this.pendingPresses;
    const layout = CONTROL_LAYOUTS[this.controlLayout];
    const p1B = layout.p1Codes;
    const p2B = layout.p2Codes;

    const gp1 = this.readGamepad(0);
    const gp2 = this.readGamepad(1);

    const nextP1Raw = {
      left: hasAnyCode(k, p1B.left) || Boolean(gp1?.left),
      right: hasAnyCode(k, p1B.right) || Boolean(gp1?.right),
      up: hasAnyCode(k, p1B.up) || Boolean(gp1?.up),
      down: hasAnyCode(k, p1B.down) || Boolean(gp1?.down),
      shoot: hasAnyCode(k, p1B.shoot) || Boolean(gp1?.shoot),
      jump: hasAnyCode(k, p1B.jump) || Boolean(gp1?.jump),
      switchWeapon: hasAnyCode(k, p1B.switchWeapon) || Boolean(gp1?.switchWeapon),
      aimLock: hasAnyCode(k, p1B.aimLock) || Boolean(gp1?.aimLock),
      grenade: hasAnyCode(k, p1B.grenade) || Boolean(gp1?.grenade),
      start: hasAnyCode(k, p1B.start) || Boolean(gp1?.start),
    };

    const nextP2Raw = {
      left: hasAnyCode(k, p2B.left) || Boolean(gp2?.left),
      right: hasAnyCode(k, p2B.right) || Boolean(gp2?.right),
      up: hasAnyCode(k, p2B.up) || Boolean(gp2?.up),
      down: hasAnyCode(k, p2B.down) || Boolean(gp2?.down),
      shoot: hasAnyCode(k, p2B.shoot) || Boolean(gp2?.shoot),
      jump: hasAnyCode(k, p2B.jump) || Boolean(gp2?.jump),
      switchWeapon: hasAnyCode(k, p2B.switchWeapon) || Boolean(gp2?.switchWeapon),
      aimLock: hasAnyCode(k, p2B.aimLock) || Boolean(gp2?.aimLock),
      grenade: hasAnyCode(k, p2B.grenade) || Boolean(gp2?.grenade),
      start: hasAnyCode(k, p2B.start) || Boolean(gp2?.start),
    };

    this.p1State = {
      left: nextP1Raw.left,
      right: nextP1Raw.right,
      up: nextP1Raw.up,
      down: nextP1Raw.down,
      shoot: nextP1Raw.shoot,
      shootJustPressed: (nextP1Raw.shoot && !this.prevP1.shoot) || hasAnyCode(p, p1B.shoot),
      jump: nextP1Raw.jump,
      jumpJustPressed: (nextP1Raw.jump && !this.prevP1.jump) || hasAnyCode(p, p1B.jump),
      jumpJustReleased: !nextP1Raw.jump && this.prevP1.jump,
      switchWeaponJustPressed:
        (nextP1Raw.switchWeapon && !this.prevP1.switchWeaponJustPressed) ||
        hasAnyCode(p, p1B.switchWeapon),
      aimLock: nextP1Raw.aimLock,
      grenadeJustPressed:
        (nextP1Raw.grenade && !this.prevP1.grenadeJustPressed) ||
        hasAnyCode(p, p1B.grenade),
      startJustPressed:
        (nextP1Raw.start && !this.prevP1.startJustPressed) || hasAnyCode(p, p1B.start),
    };

    this.prevP1 = {
      ...this.p1State,
      switchWeaponJustPressed: nextP1Raw.switchWeapon,
      grenadeJustPressed: nextP1Raw.grenade,
      startJustPressed: nextP1Raw.start,
    };

    this.p2State = {
      left: nextP2Raw.left,
      right: nextP2Raw.right,
      up: nextP2Raw.up,
      down: nextP2Raw.down,
      shoot: nextP2Raw.shoot,
      shootJustPressed: (nextP2Raw.shoot && !this.prevP2.shoot) || hasAnyCode(p, p2B.shoot),
      jump: nextP2Raw.jump,
      jumpJustPressed: (nextP2Raw.jump && !this.prevP2.jump) || hasAnyCode(p, p2B.jump),
      jumpJustReleased: !nextP2Raw.jump && this.prevP2.jump,
      switchWeaponJustPressed:
        (nextP2Raw.switchWeapon && !this.prevP2.switchWeaponJustPressed) ||
        hasAnyCode(p, p2B.switchWeapon),
      aimLock: nextP2Raw.aimLock,
      grenadeJustPressed:
        (nextP2Raw.grenade && !this.prevP2.grenadeJustPressed) ||
        hasAnyCode(p, p2B.grenade),
      startJustPressed:
        (nextP2Raw.start && !this.prevP2.startJustPressed) || hasAnyCode(p, p2B.start),
    };

    this.prevP2 = {
      ...this.p2State,
      switchWeaponJustPressed: nextP2Raw.switchWeapon,
      grenadeJustPressed: nextP2Raw.grenade,
      startJustPressed: nextP2Raw.start,
    };

    const escapeOrP = k.has('Escape') || k.has('KeyP');
    this.pauseJustPressed =
      (escapeOrP && !this.prevEscapeOrP) || p.has('Escape') || p.has('KeyP');
    this.prevEscapeOrP = escapeOrP;
    p.clear();
  }

  getP1(): PlayerInputState {
    return this.p1State;
  }

  getP2(): PlayerInputState {
    return this.p2State;
  }

  consumePauseJustPressed(): boolean {
    const v = this.pauseJustPressed;
    this.pauseJustPressed = false;
    return v;
  }
}
