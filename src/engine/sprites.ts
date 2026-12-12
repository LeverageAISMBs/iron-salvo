import { getHeroSprites, ENEMY_SPRITES, type PaletteMap, type PixelSpriteDef } from '../data/sprites';
import type { HeroId } from '../types/game';

interface CachedSpritePair {
  normal: HTMLCanvasElement;
  flipped: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  flashFlipped: HTMLCanvasElement;
}

function buildSpriteCanvas(
  def: PixelSpriteDef,
  flipX: boolean,
  whiteFlash: boolean
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = def.width;
  canvas.height = def.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  for (let y = 0; y < def.rows.length; y++) {
    const row = def.rows[y];
    for (let x = 0; x < row.length; x++) {
      const token = row[x];
      if (token === '.' || token === ' ') continue;
      const color = whiteFlash ? '#FFFFFF' : def.palette[token];
      if (!color) continue;
      ctx.fillStyle = color;
      const drawX = flipX ? def.width - 1 - x : x;
      ctx.fillRect(drawX, y, 1, 1);
    }
  }
  return canvas;
}

class SpriteBank {
  private cache = new Map<string, CachedSpritePair>();

  private getOrCreate(key: string, def: PixelSpriteDef): CachedSpritePair {
    let pair = this.cache.get(key);
    if (!pair) {
      pair = {
        normal: buildSpriteCanvas(def, false, false),
        flipped: buildSpriteCanvas(def, true, false),
        flash: buildSpriteCanvas(def, false, true),
        flashFlipped: buildSpriteCanvas(def, true, true),
      };
      this.cache.set(key, pair);
    }
    return pair;
  }

  drawHero(
    ctx: CanvasRenderingContext2D,
    heroId: HeroId,
    anim: 'IDLE' | 'RUN' | 'JUMP' | 'CROUCH' | 'SLIDE' | 'DEAD' | 'VICTORY',
    runFrame: number,
    x: number,
    y: number,
    facing: 1 | -1
  ): void {
    const sprites = getHeroSprites(heroId);
    let def: PixelSpriteDef;
    let suffix: string = anim;
    if (anim === 'RUN') {
      const idx = Math.abs(runFrame) % sprites.run.length;
      def = sprites.run[idx];
      suffix = `RUN_${idx}`;
    } else if (anim === 'JUMP') def = sprites.jump;
    else if (anim === 'CROUCH') def = sprites.crouch;
    else if (anim === 'SLIDE') def = sprites.slide;
    else if (anim === 'DEAD') def = sprites.dead;
    else if (anim === 'VICTORY') def = sprites.victory;
    else def = sprites.idle;

    const pair = this.getOrCreate(`HERO_${heroId}_${suffix}`, def);
    const img = facing === 1 ? pair.normal : pair.flipped;
    ctx.drawImage(img, Math.round(x), Math.round(y));
  }

  getHeroPortraitCanvas(heroId: HeroId): HTMLCanvasElement {
    const def = getHeroSprites(heroId).portrait;
    return this.getOrCreate(`HERO_PORTRAIT_${heroId}`, def).normal;
  }

  drawEnemy(
    ctx: CanvasRenderingContext2D,
    key: string,
    x: number,
    y: number,
    facing: 1 | -1,
    flash: boolean
  ): boolean {
    const def = ENEMY_SPRITES[key];
    if (!def) return false;
    const pair = this.getOrCreate(`ENEMY_${key}`, def);
    const img = flash
      ? facing === 1
        ? pair.flash
        : pair.flashFlipped
      : facing === 1
      ? pair.normal
      : pair.flipped;
    ctx.drawImage(img, Math.round(x), Math.round(y));
    return true;
  }

  drawCustomGrid(
    ctx: CanvasRenderingContext2D,
    key: string,
    rows: readonly string[],
    palette: PaletteMap,
    x: number,
    y: number,
    facing: 1 | -1,
    flash: boolean
  ): void {
    const def: PixelSpriteDef = {
      width: rows[0]?.length ?? 1,
      height: rows.length,
      rows,
      palette,
    };
    const pair = this.getOrCreate(key, def);
    const img = flash
      ? facing === 1
        ? pair.flash
        : pair.flashFlipped
      : facing === 1
      ? pair.normal
      : pair.flipped;
    ctx.drawImage(img, Math.round(x), Math.round(y));
  }
}

export const spriteBank = new SpriteBank();
