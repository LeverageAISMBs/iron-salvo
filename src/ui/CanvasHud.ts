import { HERO_CONFIGS } from '../data/heroes';
import { WEAPON_CONFIGS } from '../data/weapons';
import type { HudSnapshot, PlayerHudState } from '../types/game';
import { INTERNAL_HEIGHT, INTERNAL_WIDTH } from '../types/level';

export function renderCanvasHud(
  ctx: CanvasRenderingContext2D,
  hud: HudSnapshot,
  tick: number,
  p2JoinHint = 'NUM ENTER / \\'
): void {
  if (hud.screen !== 'PLAYING' && hud.screen !== 'STAGE_INTRO' && hud.screen !== 'PAUSED' && hud.screen !== 'CONTINUE') {
    return;
  }

  // Player 1 HUD (top-left)
  drawPlayerCluster(ctx, hud.p1, 6, 5, false);

  // Player 2 HUD or P2 Join Prompt (top-right)
  if (hud.p2 && hud.p2.active) {
    drawPlayerCluster(ctx, hud.p2, INTERNAL_WIDTH - 122, 5, true);
  } else if (!hud.attractMode && hud.screen === 'PLAYING') {
    if (Math.floor(tick / 24) % 2 === 0) {
      const boxW = Math.min(130, 58 + p2JoinHint.length * 4);
      ctx.fillStyle = 'rgba(9, 13, 22, 0.78)';
      ctx.fillRect(INTERNAL_WIDTH - boxW - 6, 5, boxW, 14);
      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`P2 PRESS [${p2JoinHint}]`, INTERNAL_WIDTH - 9, 14);
    }
  }

  // Boss Health Bar (top-center)
  if (hud.boss) {
    const barW = 148;
    const bx = Math.round((INTERNAL_WIDTH - barW) / 2);
    const by = 6;
    ctx.fillStyle = 'rgba(9, 13, 22, 0.85)';
    ctx.fillRect(bx - 3, by - 2, barW + 6, 18);
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 3, by - 2, barW + 6, 18);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${hud.boss.name} · PH ${hud.boss.phase}`, Math.round(INTERNAL_WIDTH / 2), by + 5);

    ctx.fillStyle = '#1E293B';
    ctx.fillRect(bx, by + 8, barW, 5);
    const fillW = Math.max(0, Math.round((barW * hud.boss.hp) / Math.max(1, hud.boss.maxHp)));
    ctx.fillStyle = hud.boss.phase === 3 ? '#EF4444' : hud.boss.phase === 2 ? '#F97316' : '#FACC15';
    ctx.fillRect(bx, by + 8, fillW, 5);
  }

  // Attract mode banner
  if (hud.attractMode) {
    ctx.fillStyle = 'rgba(9, 13, 22, 0.82)';
    ctx.fillRect(0, INTERNAL_HEIGHT - 22, INTERNAL_WIDTH, 22);
    if (Math.floor(tick / 18) % 2 === 0) {
      ctx.fillStyle = '#FACC15';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DEMO PLAY · INSERT COIN / PRESS ENTER OR CLICK START', Math.round(INTERNAL_WIDTH / 2), INTERNAL_HEIGHT - 8);
    }
  }

  // Big Arcade Announcer Banner
  if (hud.announcerTimer > 0 && hud.announcerText) {
    const isBossWarn = hud.announcerText.includes('BOSS') || hud.announcerText.includes('ESCAPE');
    const bandY = Math.round(INTERNAL_HEIGHT * 0.36);
    ctx.fillStyle = 'rgba(9, 13, 22, 0.86)';
    ctx.fillRect(0, bandY, INTERNAL_WIDTH, 40);
    ctx.fillStyle = isBossWarn ? '#EF4444' : '#FACC15';
    ctx.fillRect(0, bandY, INTERNAL_WIDTH, 2);
    ctx.fillRect(0, bandY + 38, INTERNAL_WIDTH, 2);

    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#090D16';
    ctx.fillText(hud.announcerText, INTERNAL_WIDTH / 2 + 1, bandY + 19);
    ctx.fillStyle = isBossWarn && Math.floor(tick / 4) % 2 === 0 ? '#EF4444' : '#FACC15';
    ctx.fillText(hud.announcerText, INTERNAL_WIDTH / 2, bandY + 18);

    if (hud.announcerSubtext) {
      ctx.font = 'bold 7px monospace';
      ctx.fillStyle = '#E2E8F0';
      ctx.fillText(hud.announcerSubtext, INTERNAL_WIDTH / 2, bandY + 31);
    }
  }
}

function drawPlayerCluster(
  ctx: CanvasRenderingContext2D,
  p: PlayerHudState,
  x: number,
  y: number,
  isP2: boolean
): void {
  const heroCfg = HERO_CONFIGS[p.hero];
  const activeWeapon = p.weapons[p.activeWeaponIndex] ?? p.weapons[0];
  if (!activeWeapon) return;
  const wCfg = WEAPON_CONFIGS[activeWeapon.id];

  // Compact translucent dark steel plate
  ctx.fillStyle = 'rgba(9, 13, 22, 0.82)';
  ctx.fillRect(x, y, 116, 26);
  ctx.fillStyle = heroCfg.palette.primary;
  ctx.fillRect(x, y, 3, 26);

  // Header: P1/P2 + Hero + Score
  ctx.font = 'bold 6px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = isP2 ? '#38BDF8' : '#FACC15';
  ctx.fillText(isP2 ? 'P2' : 'P1', x + 6, y + 7);

  ctx.fillStyle = '#F8FAFC';
  ctx.fillText(String(Math.round(p.score)).padStart(7, '0'), x + 19, y + 7);

  // Lives pips
  for (let i = 0; i < Math.min(5, p.lives); i++) {
    ctx.fillStyle = heroCfg.palette.primary;
    ctx.fillRect(x + 62 + i * 6, y + 3, 4, 5);
  }

  // Combo badge if >= 2
  if (p.combo >= 2) {
    ctx.fillStyle = '#FB923C';
    ctx.fillText(`x${p.combo}`, x + 95, y + 7);
  }

  // Active Weapon + Level + Grenades
  ctx.fillStyle = wCfg.color;
  ctx.fillRect(x + 6, y + 11, 10, 11);
  ctx.fillStyle = '#090D16';
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(wCfg.letter, x + 11, y + 19);

  ctx.textAlign = 'left';
  ctx.font = 'bold 6px monospace';
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText(`${wCfg.shortTag} LV${activeWeapon.level}`, x + 19, y + 18);

  // Reserve weapons indicator dots
  for (let i = 0; i < p.weapons.length; i++) {
    const slot = p.weapons[i];
    if (!slot) continue;
    ctx.fillStyle = i === p.activeWeaponIndex ? WEAPON_CONFIGS[slot.id].color : '#475569';
    ctx.fillRect(x + 64 + i * 7, y + 14, 5, 4);
  }

  // Grenades stock
  ctx.fillStyle = '#84CC16';
  ctx.fillRect(x + 88, y + 13, 5, 6);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText(`x${p.grenades}`, x + 95, y + 18);

  // Widowmaker charge gauge if charging
  if (p.chargeRatio > 0.02) {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(x + 6, y + 23, 104, 2);
    ctx.fillStyle = p.chargeRatio >= 0.85 ? '#FFFFFF' : '#22D3EE';
    ctx.fillRect(x + 6, y + 23, Math.round(104 * p.chargeRatio), 2);
  }
}
