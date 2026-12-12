import { INTERNAL_HEIGHT, INTERNAL_WIDTH, TILE_SIZE, type StageConfig } from '../types/level';

export class Camera {
  public x = 0;
  public y = 0;
  public maxReachedX = 0;
  public locked = false;
  public lockLeftX = 0;
  public lockRightX = 0;
  public shakeTrauma = 0;
  public shakeOffsetX = 0;
  public shakeOffsetY = 0;

  reset(stage: StageConfig): void {
    this.x = 0;
    this.y = Math.max(0, stage.heightTiles * TILE_SIZE - INTERNAL_HEIGHT);
    this.maxReachedX = 0;
    this.locked = false;
    this.lockLeftX = 0;
    this.lockRightX = stage.widthTiles * TILE_SIZE;
    this.shakeTrauma = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
  }

  addShake(amount: number): void {
    this.shakeTrauma = Math.min(1, this.shakeTrauma + amount);
  }

  lockArena(leftX: number, rightX: number): void {
    this.locked = true;
    this.lockLeftX = leftX;
    this.lockRightX = rightX;
  }

  unlockArena(stageWidthPx: number): void {
    this.locked = false;
    this.lockRightX = stageWidthPx;
  }

  update(
    stage: StageConfig,
    leadPlayerX: number,
    leadPlayerY: number,
    isAutoScroll: boolean,
    autoScrollSpeed: number
  ): void {
    const worldW = stage.widthTiles * TILE_SIZE;
    const worldH = stage.heightTiles * TILE_SIZE;

    if (this.locked) {
      const targetX = Math.max(this.lockLeftX, Math.min(this.lockRightX - INTERNAL_WIDTH, this.x));
      this.x += (targetX - this.x) * 0.12;
    } else if (isAutoScroll) {
      this.x = Math.min(stage.bossArenaX, this.x + autoScrollSpeed);
      if (this.x > this.maxReachedX) this.maxReachedX = this.x;
    } else {
      // Linear left-to-right forward-only camera (never scrolls backward!)
      const climb = stage.verticalClimbSection;
      const inVerticalClimb =
        climb !== undefined &&
        leadPlayerX >= climb.xStart &&
        leadPlayerX <= climb.xEnd &&
        leadPlayerY >= climb.topY &&
        leadPlayerY <= climb.bottomY;
      const desiredX = inVerticalClimb
        ? Math.min(climb.xEnd - INTERNAL_WIDTH * 0.55, leadPlayerX - INTERNAL_WIDTH * 0.38)
        : leadPlayerX - INTERNAL_WIDTH * 0.38;
      if (desiredX > this.x) {
        this.x = Math.min(worldW - INTERNAL_WIDTH, desiredX);
      }
      if (this.x > this.maxReachedX) {
        this.maxReachedX = this.x;
      }
    }

    // Vertical tracking for tall stages (rope climb / Stage 5 escape)
    const maxCamY = Math.max(0, worldH - INTERNAL_HEIGHT);
    const desiredY = Math.max(0, Math.min(maxCamY, leadPlayerY - INTERNAL_HEIGHT * 0.52));
    this.y += (desiredY - this.y) * 0.14;

    // Trauma-squared screen shake
    if (this.shakeTrauma > 0.005) {
      const shake = this.shakeTrauma * this.shakeTrauma * 6;
      this.shakeOffsetX = Math.round((Math.random() * 2 - 1) * shake);
      this.shakeOffsetY = Math.round((Math.random() * 2 - 1) * shake);
      this.shakeTrauma = Math.max(0, this.shakeTrauma - 0.055);
    } else {
      this.shakeTrauma = 0;
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
    }
  }
}
