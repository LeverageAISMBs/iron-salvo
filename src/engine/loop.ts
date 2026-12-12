export const FIXED_FPS = 60;
export const FIXED_DT = 1 / FIXED_FPS;
export const MAX_FRAME_DT = 0.05;

export class FixedTimestepLoop {
  private rafId: number | null = null;
  private lastTime = 0;
  private accumulator = 0;
  private running = false;

  constructor(
    private readonly onFixedUpdate: () => void,
    private readonly onRender: (alpha: number) => void
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.accumulator = 0;

    const tick = (now: number): void => {
      if (!this.running) return;
      const rawDt = Math.max(0, (now - this.lastTime) / 1000);
      this.lastTime = now;
      const clampedDt = Math.min(rawDt, MAX_FRAME_DT);
      this.accumulator += clampedDt;

      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < 4) {
        this.onFixedUpdate();
        this.accumulator -= FIXED_DT;
        steps++;
      }
      if (steps === 4) {
        this.accumulator = 0;
      }

      const alpha = this.accumulator / FIXED_DT;
      this.onRender(alpha);
      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
