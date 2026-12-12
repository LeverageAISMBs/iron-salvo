import React, { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeSettings } from '../data/controls';
import { audioEngine } from '../engine/audio';
import { InputManager } from '../engine/input';
import { FixedTimestepLoop } from '../engine/loop';
import {
  DEFAULT_HIGH_SCORES,
  HIGH_SCORES_STORAGE_KEY,
  parseHighScores,
  SETTINGS_STORAGE_KEY,
  sortAndTrimHighScores,
} from '../engine/rules';
import { GameSimulation } from '../engine/simulation';
import type { GameSettings, HeroId, HighScoreEntry, HudSnapshot } from '../types/game';
import { INTERNAL_HEIGHT, INTERNAL_WIDTH } from '../types/level';
import { Menus } from './Menus';

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      return normalizeSettings(JSON.parse(raw));
    }
  } catch {
    // fallback
  }
  return normalizeSettings(null);
}

function loadHighScores(): HighScoreEntry[] {
  try {
    const raw = localStorage.getItem(HIGH_SCORES_STORAGE_KEY);
    if (raw) {
      return parseHighScores(JSON.parse(raw));
    }
  } catch {
    // fallback
  }
  return [...DEFAULT_HIGH_SCORES];
}

function mapScreenToBodyState(screen: HudSnapshot['screen']): string {
  switch (screen) {
    case 'PLAYING':
    case 'STAGE_INTRO':
      return 'playing';
    case 'PAUSED':
      return 'paused';
    case 'GAME_OVER':
    case 'VICTORY':
    case 'STAGE_CLEAR':
    case 'CONTINUE':
      return 'gameover';
    default:
      return 'title';
  }
}

export function ArcadeShell(): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<GameSimulation | null>(null);
  const inputRef = useRef<InputManager | null>(null);

  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const initialSettingsRef = useRef<GameSettings>(settings);
  const [highScores, setHighScores] = useState<HighScoreEntry[]>(loadHighScores);
  const [playerCount, setPlayerCount] = useState<1 | 2>(1);
  const [p1Hero, setP1Hero] = useState<HeroId>('ROOK');
  const [p2Hero, setP2Hero] = useState<HeroId>('VEGA');
  const [scale, setScale] = useState<number>(2);
  const [controlsReturnScreen, setControlsReturnScreen] = useState<'TITLE' | 'OPTIONS' | 'PAUSED'>('TITLE');

  const [hud, setHud] = useState<HudSnapshot>({
    screen: 'TITLE',
    campaignRunId: 1,
    playerCount: 1,
    stageIndex: 1,
    stageName: 'JUNGLE RIVERBASE',
    credits: 3,
    continueTimer: 9,
    p1: {
      active: true,
      hero: 'ROOK',
      lives: 3,
      score: 0,
      combo: 0,
      comboTimer: 0,
      grenades: 4,
      weapons: [{ id: 'WARDOG', level: 1 }],
      activeWeaponIndex: 0,
      chargeRatio: 0,
      dead: false,
    },
    p2: null,
    boss: null,
    announcerText: '',
    announcerSubtext: '',
    announcerTimer: 0,
    attractMode: false,
    tally: null,
    finalScore: 0,
    qualifiesHighScore: false,
  });

  // Integer scaling calculation above 384x216; proportional fit below 384px wide
  useEffect(() => {
    const updateScale = (): void => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const fitScale = Math.min(vw / INTERNAL_WIDTH, vh / INTERNAL_HEIGHT);
      setScale(fitScale >= 1 ? Math.floor(fitScale) : Math.max(0.5, fitScale));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  // Sync document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = mapScreenToBodyState(hud.screen);
  }, [hud.screen]);

  // Mount single canvas + 60Hz fixed-timestep loop once
  useEffect(() => {
    const bootSettings = initialSettingsRef.current;
    const input = new InputManager(bootSettings.controlLayout);
    input.attach();
    input.resetIdleTimer();
    inputRef.current = input;

    const sim = new GameSimulation(input, bootSettings, (snapshot) => {
      setHud(snapshot);
    });
    simRef.current = sim;
    audioEngine.setVolume(bootSettings.volume, bootSettings.muted);

    // Support ?autostart=1 to skip directly into Stage 1 gameplay
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      sim.startNewCampaign(1, 'ROOK', 'VEGA', 0);
    }

    const loop = new FixedTimestepLoop(
      () => {
        sim.fixedUpdate();
      },
      (_alpha) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.imageSmoothingEnabled = false;
        sim.render(ctx);
      }
    );
    loop.start();

    return () => {
      loop.stop();
      input.detach();
      sim.destroy();
    };
  }, []);

  // Enter / Space starts from Title screen
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      audioEngine.unlock();
      if (hud.screen === 'TITLE' && !hud.attractMode && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        audioEngine.playMenuBlip(true);
        inputRef.current?.clearAll();
        simRef.current?.startNewCampaign(playerCount, p1Hero, p2Hero, 0);
        canvasRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.screen, hud.attractMode, playerCount, p1Hero, p2Hero]);

  const handleUpdateSettings = useCallback((next: GameSettings): void => {
    setSettings(next);
    audioEngine.setVolume(next.volume, next.muted);
    inputRef.current?.setControlLayout(next.controlLayout);
    if (simRef.current) {
      simRef.current.settings = { ...next };
    }
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const handleGoScreen = useCallback(
    (screen: HudSnapshot['screen']): void => {
      audioEngine.unlock();
      audioEngine.playMenuBlip(false);
      if (screen === 'CONTROLS') {
        setControlsReturnScreen(
          hud.screen === 'PAUSED' ? 'PAUSED' : hud.screen === 'OPTIONS' ? 'OPTIONS' : 'TITLE'
        );
      }
      simRef.current?.setScreen(screen);
    },
    [hud.screen]
  );

  const handleSelectHeroes = useCallback((p1: HeroId, p2: HeroId): void => {
    setP1Hero(p1);
    setP2Hero(p2);
  }, []);

  const handleLaunchGame = useCallback((): void => {
    audioEngine.unlock();
    audioEngine.playMenuBlip(true);
    inputRef.current?.clearAll();
    simRef.current?.startNewCampaign(playerCount, p1Hero, p2Hero, 0);
    canvasRef.current?.focus();
  }, [playerCount, p1Hero, p2Hero]);

  const handleResume = useCallback((): void => {
    audioEngine.playMenuBlip(true);
    simRef.current?.setScreen('PLAYING');
    canvasRef.current?.focus();
  }, []);

  const handleRestartStage = useCallback((): void => {
    audioEngine.playMenuBlip(true);
    const idx = simRef.current?.stageIndex ?? 0;
    simRef.current?.startNewCampaign(playerCount, p1Hero, p2Hero, idx);
    canvasRef.current?.focus();
  }, [playerCount, p1Hero, p2Hero]);

  const handleContinue = useCallback((): void => {
    audioEngine.playMenuBlip(true);
    simRef.current?.continueGame();
    canvasRef.current?.focus();
  }, []);

  const handleNextStage = useCallback((): void => {
    audioEngine.playMenuBlip(true);
    simRef.current?.advanceNextStage();
    canvasRef.current?.focus();
  }, []);

  const handleSubmitHighScore = useCallback(
    (initials: string): void => {
      const entry: HighScoreEntry = {
        initials,
        score: hud.finalScore,
        stage: hud.stageIndex,
        hero: hud.p1.hero,
        difficulty: settings.difficulty,
        date: new Date().toISOString().slice(0, 10),
      };
      const updated = sortAndTrimHighScores([...highScores, entry]);
      setHighScores(updated);
      try {
        localStorage.setItem(HIGH_SCORES_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      simRef.current?.refreshCachedHighScores();
    },
    [highScores, hud.finalScore, hud.stageIndex, hud.p1.hero, settings.difficulty]
  );

  const displayW = Math.round(INTERNAL_WIDTH * scale);
  const displayH = Math.round(INTERNAL_HEIGHT * scale);
  const showMenus = hud.attractMode || (hud.screen !== 'PLAYING' && hud.screen !== 'STAGE_INTRO');

  return (
    <main className="w-screen h-screen bg-[#05070d] flex items-center justify-center overflow-hidden relative">
      <div
        className={`relative bg-black shadow-2xl border border-slate-800 ${
          settings.crtEnabled ? 'crt-chromatic' : ''
        }`}
        style={{ width: `${displayW}px`, height: `${displayH}px` }}
      >
        <canvas
          ref={canvasRef}
          width={INTERNAL_WIDTH}
          height={INTERNAL_HEIGHT}
          tabIndex={0}
          data-testid="game-canvas"
          aria-label="IRON SALVO Arcade Playfield"
          className="pixel-canvas block w-full h-full outline-none"
        />

        {/* Compact top-right utility buttons during gameplay */}
        {(hud.screen === 'PLAYING' || hud.screen === 'STAGE_INTRO') && !hud.attractMode && (
          <div className="absolute bottom-2 right-2 flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              aria-label={settings.muted ? 'Unmute audio' : 'Mute audio'}
              onClick={(e) => {
                e.currentTarget.blur();
                handleUpdateSettings({ ...settings, muted: !settings.muted });
              }}
              className="px-2 py-1 bg-slate-950/85 hover:bg-slate-800 text-[10px] font-bold text-slate-200 border border-slate-600 cursor-pointer"
            >
              {settings.muted ? 'UNMUTE' : 'MUTE'}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause game"
              onClick={(e) => {
                e.currentTarget.blur();
                simRef.current?.setScreen('PAUSED');
              }}
              className="px-2 py-1 bg-slate-950/85 hover:bg-slate-800 text-[10px] font-bold text-amber-300 border border-slate-600 cursor-pointer"
            >
              PAUSE [P]
            </button>
          </div>
        )}

        {showMenus && (
          <Menus
            hud={hud}
            playerCount={playerCount}
            p1Hero={p1Hero}
            p2Hero={p2Hero}
            settings={settings}
            highScores={highScores}
            controlsReturnScreen={controlsReturnScreen}
            onGoScreen={handleGoScreen}
            onSelectMode={setPlayerCount}
            onSelectHeroes={handleSelectHeroes}
            onLaunchGame={handleLaunchGame}
            onUpdateSettings={handleUpdateSettings}
            onResume={handleResume}
            onRestartStage={handleRestartStage}
            onContinue={handleContinue}
            onNextStage={handleNextStage}
            onSubmitHighScore={handleSubmitHighScore}
          />
        )}

        {settings.crtEnabled && (
          <>
            <div className="absolute inset-0 pointer-events-none crt-scanlines" />
            <div className="absolute inset-0 pointer-events-none crt-vignette" />
          </>
        )}
      </div>
    </main>
  );
}
