import { HERO_CONFIGS } from '../data/heroes';
import { getWeaponStat, WEAPON_CONFIGS } from '../data/weapons';
import type {
  Difficulty,
  HeroId,
  HighScoreEntry,
  StageTally,
  WeaponId,
  WeaponSlot,
} from '../types/game';

export const HIGH_SCORES_STORAGE_KEY = 'iron_salvo_high_scores_v1';
export const SETTINGS_STORAGE_KEY = 'iron_salvo_settings_v1';

export const DIFFICULTY_MODIFIERS: Record<
  Difficulty,
  { enemyHpMult: number; enemyFireRateMult: number; startingLives: number; scoreMult: number }
> = {
  EASY: {
    enemyHpMult: 0.8,
    enemyFireRateMult: 1.25,
    startingLives: 5,
    scoreMult: 0.85,
  },
  ARCADE: {
    enemyHpMult: 1.0,
    enemyFireRateMult: 1.0,
    startingLives: 3,
    scoreMult: 1.0,
  },
  HARD: {
    enemyHpMult: 1.35,
    enemyFireRateMult: 0.78,
    startingLives: 3,
    scoreMult: 1.35,
  },
};

export function getComboMultiplier(combo: number): number {
  if (combo < 3) return 1;
  if (combo < 6) return 1.5;
  if (combo < 10) return 2;
  if (combo < 16) return 2.5;
  if (combo < 25) return 3;
  return 4;
}

export function calculateKillScore(
  basePoints: number,
  combo: number,
  difficulty: Difficulty
): number {
  const mult = getComboMultiplier(combo) * DIFFICULTY_MODIFIERS[difficulty].scoreMult;
  return Math.round(basePoints * mult);
}

export function applyWeaponPickup(
  slots: WeaponSlot[],
  activeIndex: number,
  pickedWeapon: WeaponId
): { slots: WeaponSlot[]; activeIndex: number; leveledUp: boolean } {
  const nextSlots = slots.map((s) => ({ ...s }));
  const existingIdx = nextSlots.findIndex((s) => s.id === pickedWeapon);

  if (existingIdx !== -1) {
    const existing = nextSlots[existingIdx];
    if (!existing) {
      return { slots: nextSlots, activeIndex, leveledUp: false };
    }
    const leveledUp = existing.level < 3;
    if (leveledUp) {
      existing.level = (existing.level + 1) as 1 | 2 | 3;
    }
    return { slots: nextSlots, activeIndex: existingIdx, leveledUp };
  }

  // Player holds default WARDOG + up to 2 special weapons (total max 3 slots).
  if (nextSlots.length < 3) {
    nextSlots.push({ id: pickedWeapon, level: 1 });
    return { slots: nextSlots, activeIndex: nextSlots.length - 1, leveledUp: false };
  }

  // Replace the currently active special slot (never overwrite slot 0 WARDOG default).
  const replaceIdx = activeIndex > 0 ? activeIndex : 1;
  nextSlots[replaceIdx] = { id: pickedWeapon, level: 1 };
  return { slots: nextSlots, activeIndex: replaceIdx, leveledUp: false };
}

export function getGrenadeBlastRadius(heroId: HeroId): number {
  const baseRadius = 34;
  return Math.round(baseRadius * HERO_CONFIGS[heroId].grenadeRadiusMult);
}

export function getWeaponDamage(
  weaponId: WeaponId,
  level: 1 | 2 | 3,
  chargeRatio = 1
): number {
  const cfg = WEAPON_CONFIGS[weaponId];
  const base = getWeaponStat(cfg.damageByLevel, level);
  if (cfg.isChargeWeapon) {
    return base * (0.45 + 0.85 * Math.max(0, Math.min(1, chargeRatio)));
  }
  return base;
}

export function computeStageTally(params: {
  stageIndex: number;
  stageName: string;
  kills: number;
  shotsFired: number;
  shotsHit: number;
  clearTimeSec: number;
  deathsThisStage: number;
}): StageTally {
  const accuracyPct =
    params.shotsFired > 0
      ? Math.min(100, Math.round((params.shotsHit / params.shotsFired) * 100))
      : 100;
  const parTimeSec = 180;
  const timeBonus = Math.max(0, Math.round((parTimeSec - params.clearTimeSec) * 25));
  const noDeathBonus = params.deathsThisStage === 0 ? 2500 : 0;
  const accuracyBonus = accuracyPct >= 60 ? accuracyPct * 15 : 0;
  const totalStageBonus = timeBonus + noDeathBonus + accuracyBonus;

  return {
    stageIndex: params.stageIndex,
    stageName: params.stageName,
    kills: params.kills,
    shotsFired: params.shotsFired,
    shotsHit: params.shotsHit,
    accuracyPct,
    clearTimeSec: Math.round(params.clearTimeSec),
    timeBonus,
    noDeathBonus,
    totalStageBonus,
    deathsThisStage: params.deathsThisStage,
  };
}

export const DEFAULT_HIGH_SCORES: readonly HighScoreEntry[] = [
  { initials: 'RDG', score: 42500, stage: 5, hero: 'ROOK', difficulty: 'ARCADE', date: '1989-11-04' },
  { initials: 'VOK', score: 36800, stage: 4, hero: 'VEGA', difficulty: 'ARCADE', date: '1989-11-02' },
  { initials: 'SUN', score: 29400, stage: 3, hero: 'ROOK', difficulty: 'HARD', date: '1989-10-28' },
  { initials: 'IRN', score: 21000, stage: 2, hero: 'VEGA', difficulty: 'ARCADE', date: '1989-10-21' },
  { initials: 'SLV', score: 14200, stage: 1, hero: 'ROOK', difficulty: 'EASY', date: '1989-10-15' },
];

export function sortAndTrimHighScores(entries: HighScoreEntry[]): HighScoreEntry[] {
  return [...entries]
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}

export function qualifiesForHighScore(score: number, entries: readonly HighScoreEntry[]): boolean {
  if (score <= 0) return false;
  if (entries.length < 8) return true;
  const lowest = entries[entries.length - 1];
  return lowest ? score > lowest.score : true;
}

export function sanitizeInitials(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
  return cleaned.padEnd(3, 'A');
}

export function parseHighScores(raw: unknown): HighScoreEntry[] {
  if (!Array.isArray(raw)) return [...DEFAULT_HIGH_SCORES];
  const valid: HighScoreEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (typeof obj.score !== 'number' || !Number.isFinite(obj.score)) continue;
    const hero: HeroId = obj.hero === 'VEGA' ? 'VEGA' : 'ROOK';
    const difficulty: Difficulty =
      obj.difficulty === 'EASY' || obj.difficulty === 'HARD' || obj.difficulty === 'ARCADE'
        ? obj.difficulty
        : 'ARCADE';
    const stage =
      typeof obj.stage === 'number' && Number.isFinite(obj.stage)
        ? Math.max(1, Math.min(5, Math.round(obj.stage)))
        : 1;
    valid.push({
      initials: sanitizeInitials(typeof obj.initials === 'string' ? obj.initials : 'AAA'),
      score: Math.max(0, Math.round(obj.score)),
      stage,
      hero,
      difficulty,
      date: typeof obj.date === 'string' ? obj.date.slice(0, 10) : '1989-11-04',
    });
  }
  return valid.length > 0 ? sortAndTrimHighScores(valid) : [...DEFAULT_HIGH_SCORES];
}
