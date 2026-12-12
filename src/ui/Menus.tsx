import React, { useMemo, useState } from 'react';
import {
  BASIC_INSTRUCTIONS,
  CONTROL_LAYOUT_LIST,
  CONTROL_LAYOUTS,
} from '../data/controls';
import { HERO_LIST } from '../data/heroes';
import { getHeroSprites } from '../data/sprites';
import { sanitizeInitials } from '../engine/rules';
import type {
  Difficulty,
  GameSettings,
  HeroId,
  HighScoreEntry,
  HudSnapshot,
} from '../types/game';

interface PortraitSvgProps {
  heroId: HeroId;
  className?: string;
}

function ProceduralPortraitSvg({ heroId, className }: PortraitSvgProps): React.ReactElement {
  const rects = useMemo(() => {
    const def = getHeroSprites(heroId).portrait;
    const out: { x: number; y: number; fill: string }[] = [];
    for (let y = 0; y < def.rows.length; y++) {
      const row = def.rows[y];
      if (!row) continue;
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (!ch) continue;
        const fill = def.palette[ch];
        if (fill) out.push({ x, y, fill });
      }
    }
    return out;
  }, [heroId]);

  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      shapeRendering="crispEdges"
      aria-label={`${heroId} pixel portrait`}
    >
      {rects.map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={1} height={1} fill={r.fill} />
      ))}
    </svg>
  );
}

function TitleEmblemSvg(): React.ReactElement {
  return (
    <svg
      viewBox="0 0 320 72"
      className="w-72 md:w-96 h-auto mx-auto"
      role="img"
      aria-label="IRON SALVO"
    >
      <rect x="6" y="8" width="308" height="56" fill="#090D16" stroke="#FACC15" strokeWidth="3" />
      <rect x="12" y="14" width="296" height="44" fill="#1E293B" stroke="#DC2626" strokeWidth="2" />
      <polygon points="18,18 32,18 24,54 12,54" fill="#DC2626" />
      <polygon points="288,18 302,18 294,54 280,54" fill="#DC2626" />
      <text
        x="160"
        y="44"
        textAnchor="middle"
        fill="#FACC15"
        stroke="#090D16"
        strokeWidth="4"
        paintOrder="stroke fill"
        fontFamily="monospace"
        fontWeight="900"
        fontSize="30"
        letterSpacing="4"
      >
        IRON SALVO
      </text>
      <text
        x="160"
        y="56"
        textAnchor="middle"
        fill="#E2E8F0"
        fontFamily="monospace"
        fontWeight="700"
        fontSize="7"
        letterSpacing="3"
      >
        OPERATION SEVEN SUNS
      </text>
    </svg>
  );
}

interface HighScoreSubmissionProps {
  onSubmitHighScore: (initials: string) => void;
}

function HighScoreSubmission({ onSubmitHighScore }: HighScoreSubmissionProps): React.ReactElement {
  const [initialsInput, setInitialsInput] = useState('ACE');
  const [scoreSaved, setScoreSaved] = useState(false);

  if (scoreSaved) {
    return <div className="text-xs font-bold text-emerald-400">RECORD SAVED TO HALL OF VALOR</div>;
  }

  return (
    <form
      className="space-y-2 p-3 bg-slate-900 border border-amber-400/60"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmitHighScore(sanitizeInitials(initialsInput));
        setScoreSaved(true);
      }}
    >
      <label htmlFor="initials-entry" className="block text-xs font-bold text-amber-300">
        NEW HIGH SCORE! ENTER 3-LETTER INITIALS
      </label>
      <div className="flex justify-center gap-2">
        <input
          id="initials-entry"
          type="text"
          maxLength={3}
          value={initialsInput}
          onChange={(e) => setInitialsInput(e.target.value.toUpperCase())}
          className="w-24 px-2 py-1 text-center text-sm font-bold tracking-widest bg-slate-950 border border-amber-400 text-white uppercase"
        />
        <button
          type="submit"
          className="px-4 py-1 bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
        >
          SAVE
        </button>
      </div>
    </form>
  );
}

interface MenusProps {
  hud: HudSnapshot;
  playerCount: 1 | 2;
  p1Hero: HeroId;
  p2Hero: HeroId;
  settings: GameSettings;
  highScores: HighScoreEntry[];
  controlsReturnScreen: 'TITLE' | 'OPTIONS' | 'PAUSED';
  onGoScreen: (screen: HudSnapshot['screen']) => void;
  onSelectMode: (count: 1 | 2) => void;
  onSelectHeroes: (p1: HeroId, p2: HeroId) => void;
  onLaunchGame: () => void;
  onUpdateSettings: (next: GameSettings) => void;
  onResume: () => void;
  onRestartStage: () => void;
  onContinue: () => void;
  onNextStage: () => void;
  onSubmitHighScore: (initials: string) => void;
}

export const Menus = React.memo(function Menus({
  hud,
  playerCount,
  p1Hero,
  p2Hero,
  settings,
  highScores,
  controlsReturnScreen,
  onGoScreen,
  onSelectMode,
  onSelectHeroes,
  onLaunchGame,
  onUpdateSettings,
  onResume,
  onRestartStage,
  onContinue,
  onNextStage,
  onSubmitHighScore,
}: MenusProps): React.ReactElement | null {
  const activeLayout = CONTROL_LAYOUTS[settings.controlLayout];

  if (hud.attractMode) {
    return (
      <div className="absolute inset-0 pointer-events-auto flex items-start justify-center pt-6">
        <button
          type="button"
          data-start="true"
          onClick={() => onGoScreen('MODE_SELECT')}
          className="px-5 py-2 bg-amber-400 text-slate-950 font-bold text-xs tracking-widest border-2 border-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          INSERT COIN / PRESS START
        </button>
      </div>
    );
  }

  if (hud.screen === 'PLAYING' || hud.screen === 'STAGE_INTRO') {
    return null;
  }

  return (
    <div className="absolute inset-0 flex items-center justify-center p-3 sm:p-4 pointer-events-auto bg-slate-950/75 overflow-y-auto">
      {hud.screen === 'TITLE' && (
        <div className="w-full max-w-lg text-center space-y-5 p-6 bg-slate-950/90 border-2 border-amber-400 shadow-2xl my-auto">
          <TitleEmblemSvg />
          <p className="text-xs font-bold tracking-widest text-amber-300 animate-pulse">
            INSERT COIN · PRESS START
          </p>
          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={() => onGoScreen('MODE_SELECT')}
              className="w-60 px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold text-sm tracking-widest border-2 border-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              START MISSION
            </button>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => onGoScreen('CONTROLS')}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs tracking-wider border border-slate-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                CONTROLS &amp; GUIDE
              </button>
              <button
                type="button"
                onClick={() => onGoScreen('OPTIONS')}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs tracking-wider border border-slate-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                OPTIONS
              </button>
              <button
                type="button"
                onClick={() => onGoScreen('HIGH_SCORES')}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs tracking-wider border border-slate-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                HIGH SCORES
              </button>
            </div>
          </div>
          <p className="text-[10px] text-slate-400 tracking-wide">
            {activeLayout.summary} · Esc Pause
          </p>
        </div>
      )}

      {hud.screen === 'MODE_SELECT' && (
        <div className="w-full max-w-md p-6 bg-slate-950/95 border-2 border-amber-400 text-center space-y-5">
          <h2 className="text-lg font-bold tracking-widest text-amber-400">SELECT OPERATIONAL MODE</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                onSelectMode(1);
                onGoScreen('CHAR_SELECT');
              }}
              className="p-4 bg-slate-900 hover:bg-red-900/60 border-2 border-slate-600 hover:border-amber-400 text-left space-y-1 transition-colors cursor-pointer"
            >
              <div className="text-sm font-bold text-amber-300">1 PLAYER</div>
              <div className="text-xs text-slate-300">Solo Commando Assault</div>
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectMode(2);
                onGoScreen('CHAR_SELECT');
              }}
              className="p-4 bg-slate-900 hover:bg-sky-900/60 border-2 border-slate-600 hover:border-sky-400 text-left space-y-1 transition-colors cursor-pointer"
            >
              <div className="text-sm font-bold text-sky-300">2 PLAYERS CO-OP</div>
              <div className="text-xs text-slate-300">Shared Keyboard or Gamepad</div>
            </button>
          </div>
          <button
            type="button"
            onClick={() => onGoScreen('TITLE')}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 border border-slate-600 cursor-pointer"
          >
            BACK
          </button>
        </div>
      )}

      {hud.screen === 'CHAR_SELECT' && (
        <div className="w-full max-w-2xl p-5 bg-slate-950/95 border-2 border-amber-400 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold tracking-widest text-amber-400">
              SELECT COMMANDO {playerCount === 2 ? '· P1 & P2' : '· P1'}
            </h2>
            <span className="text-xs text-slate-400 tabular-nums">
              DIFFICULTY: {settings.difficulty}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {HERO_LIST.map((hero) => {
              const isP1 = p1Hero === hero.id;
              const isP2 = playerCount === 2 && p2Hero === hero.id;
              return (
                <div
                  key={hero.id}
                  className={`p-3.5 border-2 bg-slate-900/90 space-y-2.5 ${
                    isP1 ? 'border-amber-400' : isP2 ? 'border-sky-400' : 'border-slate-700'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <ProceduralPortraitSvg
                      heroId={hero.id}
                      className="w-16 h-16 shrink-0 border border-slate-700 bg-slate-950"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-white">{hero.fullName}</div>
                      <div className="text-[11px] text-amber-300">{hero.role}</div>
                      <div className="text-[11px] text-slate-300 mt-1">
                        {hero.passiveTitle}: {hero.passiveDesc}
                      </div>
                    </div>
                  </div>

                  {/* Stat bars */}
                  <div className="space-y-1 text-[11px]">
                    {(
                      [
                        ['FIREPOWER', hero.stats.firepower],
                        ['MOBILITY', hero.stats.mobility],
                        ['EXPLOSIVES', hero.stats.explosives],
                      ] as const
                    ).map(([label, val]) => (
                      <div key={label} className="flex items-center gap-2">
                        <span className="w-20 text-slate-400">{label}</span>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((pip) => (
                            <span
                              key={pip}
                              className={`w-4 h-2 ${
                                pip <= val ? 'bg-amber-400' : 'bg-slate-800'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectHeroes(hero.id, p2Hero)}
                      className={`px-3 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                        isP1
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-800 text-slate-200 border-slate-600 hover:bg-slate-700'
                      }`}
                    >
                      {isP1 ? 'P1 SELECTED' : 'SET P1'}
                    </button>
                    {playerCount === 2 && (
                      <button
                        type="button"
                        onClick={() => onSelectHeroes(p1Hero, hero.id)}
                        className={`px-3 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                          isP2
                            ? 'bg-sky-400 text-slate-950 border-sky-300'
                            : 'bg-slate-800 text-slate-200 border-slate-600 hover:bg-slate-700'
                        }`}
                      >
                        {isP2 ? 'P2 SELECTED' : 'SET P2'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => onGoScreen('MODE_SELECT')}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-600 cursor-pointer"
            >
              BACK
            </button>
            <button
              type="button"
              data-start="true"
              onClick={onLaunchGame}
              className="px-6 py-2 bg-red-600 hover:bg-red-500 text-sm font-bold tracking-widest text-white border-2 border-amber-400 cursor-pointer"
            >
              DEPLOY TO STAGE 1
            </button>
          </div>
        </div>
      )}

      {hud.screen === 'CONTROLS' && (
        <div className="w-full max-w-2xl p-3 sm:p-4 bg-slate-950/95 border-2 border-amber-400 space-y-2 my-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold tracking-widest text-amber-400">
              CONTROLS &amp; FIELD MANUAL
            </h2>
            <span className="text-[11px] font-bold text-slate-300">
              ACTIVE: <span className="text-amber-300">{activeLayout.name}</span>
            </span>
          </div>

          {/* 3 Layout Preset Options */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold tracking-wider text-slate-300">
              SELECT KEYBOARD LAYOUT
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {CONTROL_LAYOUT_LIST.map((layout) => {
                const selected = settings.controlLayout === layout.id;
                return (
                  <button
                    key={layout.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      onUpdateSettings({ ...settings, controlLayout: layout.id })
                    }
                    className={`p-2 text-left border-2 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-amber-400/15 border-amber-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-amber-300">{layout.name}</span>
                      <span className="text-[9px] font-bold px-1 py-0.5 bg-slate-800 text-slate-200 border border-slate-600">
                        {layout.badge}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-300 mt-0.5 leading-tight">
                      {layout.summary}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Key Mappings for Selected Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
            <div className="p-2 bg-slate-900 border border-slate-700 space-y-0.5 leading-tight">
              <div className="font-bold text-amber-300 pb-0.5 border-b border-slate-800">
                PLAYER 1 ({activeLayout.name})
              </div>
              <div className="flex justify-between gap-2 text-slate-200">
                <span className="text-slate-400">Move / 8-Dir Aim</span>
                <span className="font-bold text-white text-right">{activeLayout.p1Labels.moveAim}</span>
              </div>
              <div className="flex justify-between gap-2 text-slate-200">
                <span className="text-slate-400">Jump / Drop</span>
                <span className="font-bold text-amber-300 text-right">{activeLayout.p1Labels.jumpDrop}</span>
              </div>
              <div className="flex justify-between gap-2 text-slate-200">
                <span className="text-slate-400">Shoot / Charge Rail</span>
                <span className="font-bold text-white text-right">{activeLayout.p1Labels.shoot}</span>
              </div>
              <div className="flex justify-between gap-2 text-slate-200">
                <span className="text-slate-400">Throw Grenade</span>
                <span className="font-bold text-white text-right">{activeLayout.p1Labels.grenade}</span>
              </div>
              <div className="flex justify-between gap-2 text-slate-200">
                <span className="text-slate-400">Switch Weapon</span>
                <span className="font-bold text-white text-right">{activeLayout.p1Labels.swapWeapon}</span>
              </div>
              <div className="flex justify-between gap-2 text-slate-200">
                <span className="text-slate-400">Aim-Lock / Slide</span>
                <span className="font-bold text-white text-right">{activeLayout.p1Labels.aimLockSlide}</span>
              </div>
            </div>

            <div className="p-2 bg-slate-900 border border-slate-700 space-y-0.5 leading-tight">
              <div className="font-bold text-sky-300 pb-0.5 border-b border-slate-800">
                PLAYER 2 (CO-OP KEYBOARD)
              </div>
              <div className="flex justify-between gap-2 text-slate-200">
                <span className="text-slate-400">Move / 8-Dir Aim</span>
                <span className="font-bold text-white text-right">{activeLayout.p2Labels.moveAim}</span>
              </div>
              <div className="flex justify-between gap-2 text-slate-200">
                <span className="text-slate-400">Jump / Drop</span>
                <span className="font-bold text-sky-300 text-right">{activeLayout.p2Labels.jumpDrop}</span>
              </div>
              <div className="flex justify-between gap-2 text-slate-200">
                <span className="text-slate-400">Shoot / Charge Rail</span>
                <span className="font-bold text-white text-right">{activeLayout.p2Labels.shoot}</span>
              </div>
              <div className="flex justify-between gap-2 text-slate-200">
                <span className="text-slate-400">Throw Grenade</span>
                <span className="font-bold text-white text-right">{activeLayout.p2Labels.grenade}</span>
              </div>
              <div className="flex justify-between gap-2 text-slate-200">
                <span className="text-slate-400">Switch Weapon</span>
                <span className="font-bold text-white text-right">{activeLayout.p2Labels.swapWeapon}</span>
              </div>
              <div className="flex justify-between gap-2 text-slate-200">
                <span className="text-slate-400">Aim-Lock · Join</span>
                <span className="font-bold text-white text-right">
                  {activeLayout.p2Labels.aimLockSlide} · {activeLayout.p2Labels.joinOrStart}
                </span>
              </div>
            </div>
          </div>

          {/* Basic Instructions */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold tracking-wider text-amber-300">
              BASIC INSTRUCTIONS
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
              {BASIC_INSTRUCTIONS.map((tip) => (
                <div key={tip.title} className="p-2 bg-slate-900/90 border border-slate-700 leading-tight">
                  <div className="font-bold text-white">{tip.title}</div>
                  <div className="text-slate-300 mt-0.5">{tip.detail}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="px-2 py-1.5 bg-slate-900 border border-slate-700 text-[10px] text-slate-300">
            GAMEPAD: D-Pad/Stick Move &amp; Aim · A Jump · X/RT Shoot · B Grenade · Y/RB Weapon · LB Aim-Lock · Start Join/Pause
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <span className="text-[10px] text-slate-400">
              Press Esc or P anytime during combat to pause or swap layouts.
            </span>
            <button
              type="button"
              onClick={() => onGoScreen(controlsReturnScreen)}
              className="px-4 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              {controlsReturnScreen === 'PAUSED'
                ? 'BACK TO PAUSE'
                : controlsReturnScreen === 'OPTIONS'
                ? 'BACK TO OPTIONS'
                : 'DONE'}
            </button>
          </div>
        </div>
      )}

      {hud.screen === 'OPTIONS' && (
        <div className="w-full max-w-lg p-5 bg-slate-950/95 border-2 border-amber-400 space-y-4 my-auto">
          <h2 className="text-base font-bold tracking-widest text-amber-400">CABINET OPTIONS</h2>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <label htmlFor="vol-slider" className="text-slate-200 font-bold">
                AUDIO VOLUME ({Math.round(settings.volume * 100)}%)
              </label>
              <input
                id="vol-slider"
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.volume * 100)}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    volume: Number(e.target.value) / 100,
                    muted: Number(e.target.value) === 0,
                  })
                }
                className="w-36 accent-amber-400"
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-200 font-bold">CRT SHADER (SCANLINES + RGB)</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ ...settings, crtEnabled: !settings.crtEnabled })
                }
                className={`px-3 py-1.5 font-bold border cursor-pointer ${
                  settings.crtEnabled
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                    : 'bg-slate-800 text-slate-300 border-slate-600'
                }`}
              >
                {settings.crtEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-200 font-bold">DIFFICULTY</span>
              <div className="flex gap-1">
                {(['EASY', 'ARCADE', 'HARD'] as const satisfies readonly Difficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, difficulty: d })}
                    className={`px-2.5 py-1.5 font-bold border cursor-pointer ${
                      settings.difficulty === d
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-800 text-slate-300 border-slate-600'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 pt-1 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-slate-200 font-bold">CONTROL LAYOUT</span>
                <button
                  type="button"
                  onClick={() => onGoScreen('CONTROLS')}
                  className="text-[11px] font-bold text-amber-300 hover:text-amber-200 underline cursor-pointer"
                >
                  VIEW FULL GUIDE
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {CONTROL_LAYOUT_LIST.map((layout) => (
                  <button
                    key={layout.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, controlLayout: layout.id })
                    }
                    className={`px-2 py-1.5 text-[11px] font-bold border cursor-pointer ${
                      settings.controlLayout === layout.id
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-800 text-slate-300 border-slate-600 hover:bg-slate-700'
                    }`}
                  >
                    {layout.name}
                  </button>
                ))}
              </div>
              <div className="text-[10px] text-slate-400">{activeLayout.summary}</div>
            </div>
          </div>

          <div className="text-right pt-2">
            <button
              type="button"
              onClick={() => onGoScreen('TITLE')}
              className="px-5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer"
            >
              SAVE &amp; RETURN
            </button>
          </div>
        </div>
      )}

      {hud.screen === 'HIGH_SCORES' && (
        <div className="w-full max-w-lg p-5 bg-slate-950/95 border-2 border-amber-400 space-y-4">
          <h2 className="text-base font-bold tracking-widest text-amber-400">HALL OF VALOR</h2>
          <div className="border border-slate-700 bg-slate-900">
            <div className="grid grid-cols-5 px-3 py-1.5 text-[11px] font-bold text-slate-400 border-b border-slate-700">
              <span>RANK</span>
              <span>NAME</span>
              <span>HERO</span>
              <span>STAGE</span>
              <span className="text-right">SCORE</span>
            </div>
            {highScores.map((entry, idx) => (
              <div
                key={`${entry.date}-${entry.initials}-${entry.score}-${idx}`}
                className="grid grid-cols-5 px-3 py-1.5 text-xs tabular-nums border-b border-slate-800 last:border-b-0"
              >
                <span className="text-amber-400 font-bold">#{idx + 1}</span>
                <span className="text-white font-bold">{entry.initials}</span>
                <span className="text-slate-300">{entry.hero}</span>
                <span className="text-slate-300">STG {entry.stage}</span>
                <span className="text-right text-amber-300 font-bold">
                  {String(entry.score).padStart(7, '0')}
                </span>
              </div>
            ))}
          </div>
          <div className="text-right">
            <button
              type="button"
              onClick={() => onGoScreen('TITLE')}
              className="px-5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer"
            >
              BACK
            </button>
          </div>
        </div>
      )}

      {hud.screen === 'PAUSED' && (
        <div className="w-full max-w-sm p-5 bg-slate-950/95 border-2 border-amber-400 text-center space-y-3 my-auto">
          <h2 className="text-lg font-bold tracking-widest text-amber-400">MISSION PAUSED</h2>
          <div className="text-xs text-slate-400">
            STAGE {hud.stageIndex} · {hud.stageName}
          </div>
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={onResume}
              className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold tracking-wider cursor-pointer"
            >
              RESUME
            </button>
            <button
              type="button"
              onClick={() => onGoScreen('CONTROLS')}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold border border-slate-600 cursor-pointer"
            >
              CONTROLS &amp; LAYOUT ({activeLayout.name})
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ ...settings, crtEnabled: !settings.crtEnabled })
              }
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold border border-slate-600 cursor-pointer"
            >
              CRT SHADER: {settings.crtEnabled ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={onRestartStage}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold border border-slate-600 cursor-pointer"
            >
              RESTART MISSION
            </button>
            <button
              type="button"
              onClick={() => onGoScreen('TITLE')}
              className="px-4 py-2 bg-red-900/70 hover:bg-red-800 text-white text-xs font-bold border border-red-600 cursor-pointer"
            >
              QUIT TO TITLE
            </button>
          </div>
        </div>
      )}

      {hud.screen === 'CONTINUE' && (
        <div className="w-full max-w-sm p-6 bg-slate-950/95 border-2 border-red-500 text-center space-y-4">
          <h2 className="text-xl font-bold tracking-widest text-red-400">CONTINUE?</h2>
          <div className="text-5xl font-black text-amber-400 tabular-nums">
            {hud.continueTimer}
          </div>
          <div className="text-xs text-slate-300 tabular-nums">
            CREDITS REMAINING: {hud.credits}
          </div>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={onContinue}
              className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold tracking-wider cursor-pointer"
            >
              INSERT CREDIT
            </button>
            <button
              type="button"
              onClick={() => onGoScreen('GAME_OVER')}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-600 cursor-pointer"
            >
              END RUN
            </button>
          </div>
        </div>
      )}

      {hud.screen === 'STAGE_CLEAR' && hud.tally && (
        <div className="w-full max-w-md p-6 bg-slate-950/95 border-2 border-amber-400 space-y-4">
          <h2 className="text-lg font-bold tracking-widest text-amber-400 text-center">
            STAGE {hud.tally.stageIndex} COMPLETE
          </h2>
          <div className="space-y-1.5 text-xs tabular-nums bg-slate-900 p-3 border border-slate-700">
            <div className="flex justify-between">
              <span className="text-slate-400">HOSTILES NEUTRALIZED</span>
              <span className="text-white font-bold">{hud.tally.kills}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">ACCURACY</span>
              <span className="text-white font-bold">{hud.tally.accuracyPct}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">CLEAR TIME</span>
              <span className="text-white font-bold">{hud.tally.clearTimeSec}s</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">TIME BONUS</span>
              <span className="text-amber-300 font-bold">+{hud.tally.timeBonus}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">NO-DEATH BONUS</span>
              <span className="text-emerald-400 font-bold">+{hud.tally.noDeathBonus}</span>
            </div>
            <div className="flex justify-between border-t border-slate-700 pt-1.5 text-sm">
              <span className="text-amber-400 font-bold">TOTAL STAGE BONUS</span>
              <span className="text-amber-300 font-bold">+{hud.tally.totalStageBonus}</span>
            </div>
          </div>
          <div className="text-center">
            <button
              type="button"
              data-start="true"
              onClick={onNextStage}
              className="px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold tracking-widest border-2 border-amber-400 cursor-pointer"
            >
              {hud.tally.stageIndex < 5 ? 'ADVANCE TO NEXT STAGE' : 'VIEW FINAL VICTORY'}
            </button>
          </div>
        </div>
      )}

      {(hud.screen === 'GAME_OVER' || hud.screen === 'VICTORY') && (
        <div className="w-full max-w-md p-6 bg-slate-950/95 border-2 border-amber-400 text-center space-y-4">
          <h2
            className={`text-xl font-bold tracking-widest ${
              hud.screen === 'VICTORY' ? 'text-emerald-400' : 'text-red-500'
            }`}
          >
            {hud.screen === 'VICTORY' ? 'SYNDICATE DESTROYED · VICTORY!' : 'GAME OVER'}
          </h2>
          <div className="grid grid-cols-2 gap-2 text-xs tabular-nums bg-slate-900 p-3 border border-slate-700">
            <div>
              <div className="text-slate-400">FINAL SCORE</div>
              <div className="text-base font-bold text-amber-300">
                {String(hud.finalScore).padStart(7, '0')}
              </div>
            </div>
            <div>
              <div className="text-slate-400">STAGE REACHED</div>
              <div className="text-base font-bold text-white">STAGE {hud.stageIndex}</div>
            </div>
          </div>

          {hud.qualifiesHighScore && (
            <HighScoreSubmission
              key={hud.campaignRunId}
              onSubmitHighScore={onSubmitHighScore}
            />
          )}

          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              data-start="true"
              onClick={onLaunchGame}
              className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold border-2 border-amber-400 cursor-pointer"
            >
              PLAY AGAIN
            </button>
            <button
              type="button"
              onClick={() => onGoScreen('HIGH_SCORES')}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-600 cursor-pointer"
            >
              HIGH SCORES
            </button>
            <button
              type="button"
              onClick={() => onGoScreen('TITLE')}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-600 cursor-pointer"
            >
              TITLE
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
