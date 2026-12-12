import { TILE_SIZE, type StageConfig, type TileKind } from '../types/level';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function aabbOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function circleRectOverlap(cx: number, cy: number, r: number, rect: Rect): boolean {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= r * r;
}

export function segmentIntersectsRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rect: Rect
): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dy = y2 - y1;

  const p = [-dx, dx, -dy, dy];
  const q = [x1 - rect.x, rect.x + rect.width - x1, y1 - rect.y, rect.y + rect.height - y1];

  for (let i = 0; i < 4; i++) {
    const pi = p[i] ?? 0;
    const qi = q[i] ?? 0;
    if (Math.abs(pi) < 1e-8) {
      if (qi < 0) return false;
    } else {
      const t = qi / pi;
      if (pi < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}

export function getTileAt(stage: StageConfig, tx: number, ty: number): TileKind {
  if (tx < 0 || tx >= stage.widthTiles) return 1;
  if (ty < 0) return 0;
  if (ty >= stage.heightTiles) return 0;
  return (stage.tiles[ty * stage.widthTiles + tx] ?? 0) as TileKind;
}

export function isSolidTile(tile: TileKind): boolean {
  return tile === 1 || tile === 3 || tile === 4 || tile === 7;
}

export function isPlatformTile(tile: TileKind): boolean {
  return tile === 2;
}

export function resolveHorizontalTileCollision(
  stage: StageConfig,
  x: number,
  y: number,
  width: number,
  height: number,
  vx: number
): { x: number; vx: number; hitWall: boolean } {
  let nextX = x + vx;
  let hitWall = false;
  const topTile = Math.floor((y + 1) / TILE_SIZE);
  const bottomTile = Math.floor((y + height - 1) / TILE_SIZE);

  if (vx > 0) {
    const rightTile = Math.floor((nextX + width) / TILE_SIZE);
    for (let ty = topTile; ty <= bottomTile; ty++) {
      if (isSolidTile(getTileAt(stage, rightTile, ty))) {
        nextX = rightTile * TILE_SIZE - width;
        vx = 0;
        hitWall = true;
        break;
      }
    }
  } else if (vx < 0) {
    const leftTile = Math.floor(nextX / TILE_SIZE);
    for (let ty = topTile; ty <= bottomTile; ty++) {
      if (isSolidTile(getTileAt(stage, leftTile, ty))) {
        nextX = (leftTile + 1) * TILE_SIZE;
        vx = 0;
        hitWall = true;
        break;
      }
    }
  }

  return { x: nextX, vx, hitWall };
}

export function resolveVerticalTileCollision(
  stage: StageConfig,
  x: number,
  y: number,
  width: number,
  height: number,
  vy: number,
  dropThrough: boolean
): { y: number; vy: number; onGround: boolean; conveyorPush: number; hitHazard: boolean } {
  const prevBottom = y + height;
  let nextY = y + vy;
  let onGround = false;
  let conveyorPush = 0;
  let hitHazard = false;

  const leftTile = Math.floor((x + 2) / TILE_SIZE);
  const rightTile = Math.floor((x + width - 2) / TILE_SIZE);

  if (vy >= 0) {
    const bottomTile = Math.floor((nextY + height) / TILE_SIZE);
    let landed = false;
    let landedY = nextY;
    for (let tx = leftTile; tx <= rightTile; tx++) {
      const tile = getTileAt(stage, tx, bottomTile);
      if (tile === 5) {
        hitHazard = true;
      }
      if (isSolidTile(tile)) {
        landed = true;
        landedY = bottomTile * TILE_SIZE - height;
        if (tile === 3) conveyorPush = 0.65;
        else if (tile === 4) conveyorPush = -0.65;
      } else if (!landed && isPlatformTile(tile) && !dropThrough) {
        const platTop = bottomTile * TILE_SIZE;
        if (prevBottom <= platTop + 4) {
          landed = true;
          landedY = platTop - height;
        }
      }
    }
    if (landed) {
      nextY = landedY;
      vy = 0;
      onGround = true;
    }
  } else if (vy < 0) {
    const topTile = Math.floor(nextY / TILE_SIZE);
    for (let tx = leftTile; tx <= rightTile; tx++) {
      const tile = getTileAt(stage, tx, topTile);
      if (isSolidTile(tile)) {
        nextY = (topTile + 1) * TILE_SIZE;
        vy = 0;
        break;
      }
    }
  }

  return { y: nextY, vy, onGround, conveyorPush, hitHazard };
}
