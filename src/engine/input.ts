import type { PlayerInputState } from '../types/game';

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

  constructor() {
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleBlur = this.handleBlur.bind(this);
  }

  attach(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleBlur);
  }

  detach(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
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
  }

  private handleBlur(): void {
    this.keysDown.clear();
    this.pendingPresses.clear();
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

  private readGamepad(index: number): Partial<PlayerInputState> {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return {};
    const pads = navigator.getGamepads();
    const gp = pads[index];
    if (!gp) return {};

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
      grenadeJustPressed: btn(1), // B / Circle
      switchWeaponJustPressed: btn(3) || btn(5), // Y / RB
      aimLock: btn(4) || btn(6), // LB / LT
      startJustPressed: btn(9), // Start
    };
  }

  pollFrame(): void {
    const k = this.keysDown;
    const gp1 = this.readGamepad(0);
    const gp2 = this.readGamepad(1);

    // P1: WASD, J shoot, K jump, L switch weapon, ShiftLeft aim-lock, Space grenade, Enter start
    const nextP1Raw = {
      left: k.has('KeyA') || Boolean(gp1.left),
      right: k.has('KeyD') || Boolean(gp1.right),
      up: k.has('KeyW') || Boolean(gp1.up),
      down: k.has('KeyS') || Boolean(gp1.down),
      shoot: k.has('KeyJ') || Boolean(gp1.shoot),
      jump: k.has('KeyK') || Boolean(gp1.jump),
      switchWeapon: k.has('KeyL') || Boolean(gp1.switchWeaponJustPressed),
      aimLock: k.has('ShiftLeft') || Boolean(gp1.aimLock),
      grenade: k.has('Space') || Boolean(gp1.grenadeJustPressed),
      start: k.has('Enter') || Boolean(gp1.startJustPressed),
    };

    // P2: Arrows, Numpad1 shoot, Numpad2 jump, Numpad3 switch, ShiftRight aim-lock, Numpad0 grenade, NumpadEnter/Backslash join/start
    const nextP2Raw = {
      left: k.has('ArrowLeft') || Boolean(gp2.left),
      right: k.has('ArrowRight') || Boolean(gp2.right),
      up: k.has('ArrowUp') || Boolean(gp2.up),
      down: k.has('ArrowDown') || Boolean(gp2.down),
      shoot: k.has('Numpad1') || Boolean(gp2.shoot),
      jump: k.has('Numpad2') || Boolean(gp2.jump),
      switchWeapon: k.has('Numpad3') || Boolean(gp2.switchWeaponJustPressed),
      aimLock: k.has('ShiftRight') || Boolean(gp2.aimLock),
      grenade: k.has('Numpad0') || Boolean(gp2.grenadeJustPressed),
      start: k.has('NumpadEnter') || k.has('Backslash') || Boolean(gp2.startJustPressed),
    };

    const p = this.pendingPresses;

    this.p1State = {
      left: nextP1Raw.left,
      right: nextP1Raw.right,
      up: nextP1Raw.up,
      down: nextP1Raw.down,
      shoot: nextP1Raw.shoot,
      shootJustPressed: (nextP1Raw.shoot && !this.prevP1.shoot) || p.has('KeyJ'),
      jump: nextP1Raw.jump,
      jumpJustPressed: (nextP1Raw.jump && !this.prevP1.jump) || p.has('KeyK'),
      jumpJustReleased: !nextP1Raw.jump && this.prevP1.jump,
      switchWeaponJustPressed:
        (nextP1Raw.switchWeapon && !this.prevP1.switchWeaponJustPressed) || p.has('KeyL'),
      aimLock: nextP1Raw.aimLock,
      grenadeJustPressed:
        (nextP1Raw.grenade && !this.prevP1.grenadeJustPressed) || p.has('Space'),
      startJustPressed: (nextP1Raw.start && !this.prevP1.startJustPressed) || p.has('Enter'),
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
      shootJustPressed: (nextP2Raw.shoot && !this.prevP2.shoot) || p.has('Numpad1'),
      jump: nextP2Raw.jump,
      jumpJustPressed: (nextP2Raw.jump && !this.prevP2.jump) || p.has('Numpad2'),
      jumpJustReleased: !nextP2Raw.jump && this.prevP2.jump,
      switchWeaponJustPressed:
        (nextP2Raw.switchWeapon && !this.prevP2.switchWeaponJustPressed) || p.has('Numpad3'),
      aimLock: nextP2Raw.aimLock,
      grenadeJustPressed:
        (nextP2Raw.grenade && !this.prevP2.grenadeJustPressed) || p.has('Numpad0'),
      startJustPressed:
        (nextP2Raw.start && !this.prevP2.startJustPressed) ||
        p.has('NumpadEnter') ||
        p.has('Backslash'),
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
