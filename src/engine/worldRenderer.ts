import { getTileAt } from './collision';
import { INTERNAL_HEIGHT, INTERNAL_WIDTH, TILE_SIZE, type ParallaxLayerConfig, type SetPieceZone, type StageConfig } from '../types/level';

const skyGradientCache = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>>();

function getCachedSkyGradient(ctx: CanvasRenderingContext2D, stage: StageConfig): CanvasGradient {
  let stageMap = skyGradientCache.get(ctx);
  if (!stageMap) {
    stageMap = new Map<string, CanvasGradient>();
    skyGradientCache.set(ctx, stageMap);
  }
  const key = `${stage.id}|${stage.palette.skyTop}|${stage.palette.skyBottom}`;
  let grad = stageMap.get(key);
  if (!grad) {
    grad = ctx.createLinearGradient(0, 0, 0, INTERNAL_HEIGHT);
    grad.addColorStop(0, stage.palette.skyTop);
    grad.addColorStop(1, stage.palette.skyBottom);
    stageMap.set(key, grad);
  }
  return grad;
}

export function renderStageBackground(
  ctx: CanvasRenderingContext2D,
  stage: StageConfig,
  camX: number,
  camY: number,
  tick: number,
  escapeCollapseY: number | null
): void {
  // Cached sky gradient (zero per-frame gradient allocation)
  ctx.fillStyle = getCachedSkyGradient(ctx, stage);
  ctx.fillRect(0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT);

  // 3 Parallax layers
  for (let i = 0; i < stage.parallax.length; i++) {
    const layer = stage.parallax[i];
    if (layer) {
      renderParallaxLayer(ctx, layer, camX, camY, tick, i);
    }
  }

  // Background Set Pieces (Waterfalls, Fortress Gate, Escape Beacon)
  for (const sp of stage.setPieces) {
    renderSetPieceBack(ctx, sp, camX, camY, tick, escapeCollapseY);
  }
}

function renderParallaxLayer(
  ctx: CanvasRenderingContext2D,
  layer: ParallaxLayerConfig,
  camX: number,
  _camY: number,
  tick: number,
  layerIdx: number
): void {
  const offset = Math.round(camX * layer.speedFactor);
  const period = 128;
  const startBlock = Math.floor(offset / period) - 1;
  const endBlock = startBlock + Math.ceil(INTERNAL_WIDTH / period) + 3;

  for (let b = startBlock; b <= endBlock; b++) {
    const bx = b * period - offset;

    switch (layer.kind) {
      case 'CANOPY_MOUNTAINS':
      case 'SNOW_PEAKS': {
        ctx.fillStyle = layer.primaryColor;
        ctx.beginPath();
        ctx.moveTo(bx, INTERNAL_HEIGHT);
        ctx.lineTo(bx + 36, 62 + (b % 2) * 14);
        ctx.lineTo(bx + 82, 92);
        ctx.lineTo(bx + 114, 54);
        ctx.lineTo(bx + period, INTERNAL_HEIGHT);
        ctx.closePath();
        ctx.fill();
        if (layer.kind === 'SNOW_PEAKS') {
          ctx.fillStyle = layer.accentColor;
          ctx.fillRect(bx + 31, 64 + (b % 2) * 14, 12, 8);
          ctx.fillRect(bx + 109, 56, 12, 9);
        }
        break;
      }
      case 'RIVER_MIST':
      case 'JUNGLE_TREES':
      case 'PINE_RIDGE': {
        ctx.fillStyle = layer.primaryColor;
        ctx.fillRect(bx + 14, 96, 12, 120);
        ctx.fillRect(bx + 76, 84, 14, 132);
        ctx.fillStyle = layer.secondaryColor;
        ctx.fillRect(bx + 2, 74, 36, 28);
        ctx.fillRect(bx + 62, 62, 42, 30);
        ctx.fillStyle = layer.accentColor;
        ctx.fillRect(bx + 8, 76, 24, 6);
        ctx.fillRect(bx + 68, 64, 30, 6);
        break;
      }
      case 'REFINERY_SMOKE': {
        // Background refinery explosions in Stage 2!
        ctx.fillStyle = layer.primaryColor;
        ctx.fillRect(bx + 16, 88, 22, 128);
        ctx.fillRect(bx + 84, 72, 18, 144);
        const blastPhase = (tick + b * 47) % 180;
        if (blastPhase < 22) {
          const r = 10 + Math.sin((blastPhase / 22) * Math.PI) * 16;
          ctx.fillStyle = blastPhase % 4 < 2 ? '#FEF08A' : layer.accentColor;
          ctx.fillRect(Math.round(bx + 54 - r / 2), Math.round(92 - r / 2), Math.round(r), Math.round(r));
        }
        break;
      }
      case 'OIL_DERRICKS':
      case 'PIPE_SILHOUETTE': {
        ctx.fillStyle = layer.primaryColor;
        ctx.fillRect(bx + 10, 110, period, 10);
        ctx.fillRect(bx + 32, 68, 6, 148);
        ctx.fillRect(bx + 94, 78, 8, 138);
        ctx.fillStyle = layer.accentColor;
        ctx.fillRect(bx + 33, 64, 4, 4);
        if ((tick + b * 13) % 40 < 20) {
          ctx.fillRect(bx + 96, 74, 4, 4);
        }
        break;
      }
      case 'MONASTERY_TOWERS': {
        ctx.fillStyle = layer.primaryColor;
        ctx.fillRect(bx + 28, 76, 34, 140);
        ctx.fillStyle = layer.secondaryColor;
        ctx.fillRect(bx + 20, 72, 50, 8);
        ctx.fillRect(bx + 24, 58, 42, 8);
        ctx.fillStyle = layer.accentColor;
        ctx.fillRect(bx + 42, 88, 6, 10);
        break;
      }
      case 'NEON_SKYLINE':
      case 'HIGHWAY_PILLARS':
      case 'HOLOGRAM_SIGNS': {
        ctx.fillStyle = layer.primaryColor;
        const h1 = 68 + ((b * 17) % 42);
        const h2 = 54 + ((b * 29) % 54);
        ctx.fillRect(bx + 4, h1, 44, INTERNAL_HEIGHT - h1);
        ctx.fillRect(bx + 62, h2, 52, INTERNAL_HEIGHT - h2);
        ctx.fillStyle = layer.accentColor;
        if (layerIdx === 0) {
          ctx.fillRect(bx + 10, h1 + 8, 12, 4);
          ctx.fillRect(bx + 70, h2 + 10, 18, 4);
        } else if (layerIdx === 2) {
          ctx.fillRect(bx + 16, 62, 24, 10);
          ctx.fillStyle = '#070919';
          ctx.fillRect(bx + 18, 64, 20, 6);
          ctx.fillStyle = layer.accentColor;
          ctx.fillRect(bx + 20, 66, 16, 2);
        }
        break;
      }
      case 'EARTH_ORBIT': {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(bx + 18, 22 + ((b * 19) % 60), 1, 1);
        ctx.fillRect(bx + 74, 34 + ((b * 37) % 70), 2, 2);
        if (b % 3 === 0) {
          ctx.fillStyle = layer.primaryColor;
          ctx.fillRect(bx + 10, 142, 108, 74);
          ctx.fillStyle = layer.accentColor;
          ctx.fillRect(bx + 10, 140, 108, 3);
        }
        break;
      }
      case 'ELEVATOR_TRUSS':
      case 'FORTRESS_CORE_BG': {
        ctx.fillStyle = layer.primaryColor;
        ctx.fillRect(bx + 24, 0, 8, INTERNAL_HEIGHT);
        ctx.fillRect(bx + 92, 0, 8, INTERNAL_HEIGHT);
        ctx.fillStyle = layer.secondaryColor;
        for (let y = 16; y < INTERNAL_HEIGHT; y += 32) {
          ctx.fillRect(bx + 32, y, 60, 4);
        }
        ctx.fillStyle = layer.accentColor;
        ctx.fillRect(bx + 27, (tick * 2 + b * 24) % INTERNAL_HEIGHT, 2, 8);
        break;
      }
    }
  }
}

function renderSetPieceBack(
  ctx: CanvasRenderingContext2D,
  sp: SetPieceZone,
  camX: number,
  camY: number,
  tick: number,
  escapeCollapseY: number | null
): void {
  const x0 = Math.round(sp.xStart - camX);
  const w = sp.xEnd - sp.xStart;
  if (x0 + w < -32 || x0 > INTERNAL_WIDTH + 32) return;

  if (sp.kind === 'WATERFALL') {
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(x0, 0, w, INTERNAL_HEIGHT);
    ctx.fillStyle = '#7DD3FC';
    for (let i = 0; i < w; i += 8) {
      const dropY = (tick * 3 + i * 17) % INTERNAL_HEIGHT;
      ctx.fillRect(x0 + i + 2, dropY, 2, 14);
      ctx.fillRect(x0 + i + 4, (dropY + 96) % INTERNAL_HEIGHT, 2, 10);
    }
  } else if (sp.kind === 'FORTRESS_GATE') {
    const gy = Math.round(sp.yTop - camY);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(x0, gy, w, sp.yBottom - sp.yTop);
    ctx.fillStyle = '#475569';
    ctx.fillRect(x0 + 8, gy + 12, w - 16, sp.yBottom - sp.yTop - 12);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(x0 + 18, gy + 20, 10, 6);
  } else if (sp.kind === 'LOW_GRAVITY') {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.fillRect(x0, 0, w, INTERNAL_HEIGHT);
    ctx.fillStyle = '#7DD3FC';
    for (let i = 0; i < 6; i++) {
      const px = Math.round(x0 + ((i * 89 + tick) % w));
      const py = Math.round(INTERNAL_HEIGHT - ((tick * 1.5 + i * 37) % INTERNAL_HEIGHT));
      ctx.fillRect(px, py, 2, 2);
    }
  } else if (sp.kind === 'ESCAPE_SHAFT' && escapeCollapseY !== null) {
    // Rising collapse fire/void during final escape!
    const fy = Math.round(escapeCollapseY - camY);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(0, fy, INTERNAL_WIDTH, INTERNAL_HEIGHT - fy + 40);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(0, fy, INTERNAL_WIDTH, 4);
    // Shuttle hatch beacon at top of rope
    const shuttleX = sp.shuttleX ?? 3424;
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(Math.round(shuttleX - camX), Math.round(28 - camY), 24, 10);
  }
}

export function renderStageTilesAndForeground(
  ctx: CanvasRenderingContext2D,
  stage: StageConfig,
  camX: number,
  camY: number,
  tick: number
): void {
  const startTx = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
  const endTx = Math.min(stage.widthTiles - 1, Math.ceil((camX + INTERNAL_WIDTH) / TILE_SIZE) + 1);
  const startTy = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
  const endTy = Math.min(stage.heightTiles - 1, Math.ceil((camY + INTERNAL_HEIGHT) / TILE_SIZE) + 1);

  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      const tile = getTileAt(stage, tx, ty);
      if (tile === 0) continue;

      const sx = Math.round(tx * TILE_SIZE - camX);
      const sy = Math.round(ty * TILE_SIZE - camY);

      if (tile === 1) {
        const above = getTileAt(stage, tx, ty - 1);
        ctx.fillStyle = stage.palette.groundFill;
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = stage.palette.groundDetail;
        ctx.fillRect(sx + 2, sy + 5, 4, 3);
        ctx.fillRect(sx + 10, sy + 10, 4, 3);
        if (above !== 1) {
          ctx.fillStyle = stage.palette.groundTop;
          ctx.fillRect(sx, sy, TILE_SIZE, 4);
        }
      } else if (tile === 2) {
        ctx.fillStyle = stage.palette.platformFill;
        ctx.fillRect(sx, sy, TILE_SIZE, 6);
        ctx.fillStyle = stage.palette.platformTop;
        ctx.fillRect(sx, sy, TILE_SIZE, 3);
        ctx.fillStyle = stage.palette.accent;
        ctx.fillRect(sx, sy + 2, TILE_SIZE, 1);
        ctx.fillStyle = '#090D16';
        ctx.fillRect(sx + 4, sy + 3, 2, 3);
        ctx.fillRect(sx + 11, sy + 3, 2, 3);
      } else if (tile === 3 || tile === 4) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(sx, sy, TILE_SIZE, 3);
        const shift = (Math.floor(tick / 4) * (tile === 3 ? 1 : -1)) % 8;
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(sx + ((4 + shift + 8) % 12), sy + 5, 4, 2);
      } else if (tile === 5) {
        ctx.fillStyle = stage.palette.hazardColor;
        ctx.fillRect(sx, sy + 4, TILE_SIZE, TILE_SIZE - 4);
        ctx.fillStyle = '#FEF08A';
        const wave = (tick + tx * 5) % 12 < 6 ? 2 : 4;
        ctx.fillRect(sx + wave, sy + 2, 6, 3);
      } else if (tile === 6) {
        ctx.fillStyle = '#D97706';
        ctx.fillRect(sx + 7, sy, 2, TILE_SIZE);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(sx + 6, sy + 4, 4, 2);
        ctx.fillRect(sx + 6, sy + 12, 4, 2);
      } else if (tile === 7) {
        // Destructible supply crate / barricade
        ctx.fillStyle = '#78350F';
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#D97706';
        ctx.fillRect(sx + 1, sy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        ctx.fillStyle = '#92400E';
        ctx.fillRect(sx + 3, sy + 3, TILE_SIZE - 6, TILE_SIZE - 6);
        ctx.fillStyle = stage.palette.accent;
        ctx.fillRect(sx + 2, sy + 7, TILE_SIZE - 4, 2);
        ctx.fillRect(sx + 7, sy + 2, 2, TILE_SIZE - 4);
      }
    }
  }

  // Active hazards from Set Pieces (Oil Fire Jets & Laser Grids)
  for (const sp of stage.setPieces) {
    const sx = Math.round(sp.xStart - camX);
    const w = sp.xEnd - sp.xStart;
    if (sx + w < -16 || sx > INTERNAL_WIDTH + 16) continue;

    if (sp.kind === 'OIL_FIRE_JET') {
      const period = sp.periodFrames ?? 120;
      const phase = tick % period;
      const sy = Math.round(sp.yTop - camY);
      const h = sp.yBottom - sp.yTop;
      if (phase >= period - 32 && phase < period - 12) {
        // Warning glow
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(sx + 4, Math.round(sp.yBottom - camY) - 6, w - 8, 6);
      } else if (phase >= period - 12 || phase < 36) {
        // Active jet
        ctx.fillStyle = phase % 4 < 2 ? '#EF4444' : '#F97316';
        ctx.fillRect(sx + 4, sy, w - 8, h);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(sx + 8, sy + 6, w - 16, h - 6);
      }
    } else if (sp.kind === 'LASER_GRID') {
      const period = sp.periodFrames ?? 110;
      const phase = tick % period;
      const sy = Math.round(sp.yTop - camY);
      const h = sp.yBottom - sp.yTop;
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx, sy - 6, w, 6);
      if (phase >= period - 28 && phase < period - 8) {
        ctx.fillStyle = '#FCA5A5';
        ctx.fillRect(sx + Math.round(w / 2), sy, 1, h);
      } else if (phase >= period - 8 || phase < 34) {
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(sx + Math.round(w / 2) - 3, sy, 6, h);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sx + Math.round(w / 2) - 1, sy, 2, h);
      }
    }
  }

  // Weather overlay (Rain / Snow / Ash / Sparks)
  if (stage.weather !== 'NONE') {
    ctx.fillStyle =
      stage.weather === 'RAIN'
        ? '#38BDF8'
        : stage.weather === 'SNOW'
        ? '#F8FAFC'
        : stage.weather === 'ASH'
        ? '#FB923C'
        : '#7DD3FC';

    for (let i = 0; i < 24; i++) {
      const wx = Math.round(((i * 53 + tick * (stage.weather === 'RAIN' ? -2 : 1)) % INTERNAL_WIDTH + INTERNAL_WIDTH) % INTERNAL_WIDTH);
      const wy = Math.round(((i * 37 + tick * (stage.weather === 'RAIN' ? 5 : 1.5)) % INTERNAL_HEIGHT + INTERNAL_HEIGHT) % INTERNAL_HEIGHT);
      if (stage.weather === 'RAIN') {
        ctx.fillRect(wx, wy, 1, 5);
      } else {
        ctx.fillRect(wx, wy, 2, 2);
      }
    }
  }
}
