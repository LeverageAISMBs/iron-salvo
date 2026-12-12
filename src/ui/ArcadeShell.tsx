import React, { useCallback, useEffect, useRef, useState } from 'react';
import { audioEngine } from '../engine/audio';
import { InputManager } from '../engine/input';
import { FixedTimestepLoop } from '../engine/loop';
import {
  DEFAULT_HIGH_SCORES,
  HIGH_SCORES_STORAGE_KEY,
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
      return JSON.parse(raw) as GameSettings;
    }
  } catch {
    // fallback
  }
  return {
    volume: 0.6,
    muted: false,
    crtEnabled: true,
    difficulty: 'ARCADE',
  };
}

function loadHighScores(): HighScoreEntry[] {
  try {
    const raw = localStorage.getItem(HIGH_SCORES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as HighScoreEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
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
  const [highScores, setHighScores] = useState<HighScoreEntry[]>(loadHighScores);
  const [playerCount, setPlayerCount] = useState<1 | 2>(1);
  const [p1Hero, setP1Hero] = useState<HeroId>('ROOK');
  const [p2Hero, setP2Hero] = useState<HeroId>('VEGA');
  const [scale, setScale] = useState<number>(2);

  const [hud, setHud] = useState<HudSnapshot>({
    screen: 'TITLE',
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

  // Integer scaling calculation
  useEffect(() => {
    const updateScale = (): void => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const intScale = Math.max(1, Math.floor(Math.min(vw / INTERNAL_WIDTH, vh / INTERNAL_HEIGHT)));
      setScale(intScale);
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
    const input = new InputManager();
    input.attach();
    input.resetIdleTimer();
    inputRef.current = input;

    const sim = new GameSimulation(input, settings, (snapshot) => {
      setHud(snapshot);
    });
    simRef.current = sim;
    audioEngine.setVolume(settings.volume, settings.muted);

    // Support ?autostart=1 to skip directly into Stage 1 gameplay
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      sim.startNewCampaign(1, 'ROOK', 'VEGA', 0);
    }

    const loop = new FixedTimestepLoop(
      () => {
        sim.fixedUpdate();
      },
      () => {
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
      audioEngine.stopMusic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Enter / Space starts from Title screen
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      audioEngine.unlock();
      if (hud.screen === 'TITLE' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        audioEngine.playMenuBlip(true);
        simRef.current?.startNewCampaign(playerCount, p1Hero, p2Hero, 0);
        canvasRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.screen, playerCount, p1Hero, p2Hero]);

  const handleUpdateSettings = useCallback((next: GameSettings): void => {
    setSettings(next);
    audioEngine.setVolume(next.volume, next.muted);
    if (simRef.current) {
      simRef.current.settings = { ...next };
    }
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const handleGoScreen = useCallback((screen: HudSnapshot['screen']): void => {
    audioEngine.unlock();
    audioEngine.playMenuBlip(false);
    simRef.current?.setScreen(screen);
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
        hero: p1Hero,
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
    },
    [highScores, hud.finalScore, hud.stageIndex, p1Hero, settings.difficulty]
  );

  const displayW = INTERNAL_WIDTH * scale;
  const displayH = INTERNAL_HEIGHT * scale;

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

        <Menus
          hud={hud}
          playerCount={playerCount}
          p1Hero={p1Hero}
          p2Hero={p2Hero}
          settings={settings}
          highScores={highScores}
          onGoScreen={handleGoScreen}
          onSelectMode={setPlayerCount}
          onSelectHeroes={(p1, p2) => {
            setP1Hero(p1);
            setP2Hero(p2);
          }}
          onLaunchGame={handleLaunchGame}
          onUpdateSettings={handleUpdateSettings}
          onResume={handleResume}
          onRestartStage={handleRestartStage}
          onContinue={handleContinue}
          onNextStage={handleNextStage}
          onSubmitHighScore={handleSubmitHighScore}
        />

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
