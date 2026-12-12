# IRON SALVO — Forensic Systems Engineering Analysis

**Target Application:** IRON SALVO (16-Bit Arcade Run-and-Gun Side-Scrolling Shooter)  
**Stack:** React 19.0.1 · TypeScript 7.0.2 · Vite 8.4.2 · Tailwind CSS 4.3.3 · HTML5 2D Canvas (`384×216`) · Web Audio API  
**Perspective:** Game Development Systems Engineer  

---

## Executive Summary & Diagnostic Baseline

All modules across `src/`, `index.html`, `package.json`, `tsconfig.json`, and `vite.config.ts` were audited, alongside compiler, bundler, and test-runner diagnostics:

| Check Command | Result | Key Observation |
| :--- | :--- | :--- |
| `npx tsc --version` | `Version 7.0.2` | Uses the native TypeScript 7 (`tsgo`) compiler with stricter defaults (`types: []`, `strict: true`, `rootDir: ./`). |
| `npx tsc --noEmit` | Exit `0` | Passes under relaxed `tsconfig.json`, masking unused imports, unchecked indexed accesses, and mixed Node/DOM types. |
| `npx tsc --noEmit --noUnusedLocals --noUnusedParameters --noImplicitReturns --exactOptionalPropertyTypes` | Exit `1` (**9 errors**) | Exposes 3 unused imports (`TS6133`) and 6 `exactOptionalPropertyTypes` violations (`TS2379`, `TS2412`). |
| `npx tsc --noEmit --noUncheckedIndexedAccess` | Exit `1` (**50+ errors**) | Exposes unguarded array/string/map indexing across `simulation.ts`, `player.ts`, `sprites.ts`, `projectiles.ts`, `worldRenderer.ts`, `CanvasHud.ts`, and `Menus.tsx`. |
| `npx --yes tsx --test src/engine/rules.test.ts src/engine/collision.test.ts src/data/levels.test.ts` | Exit `0` (**11/11 pass**) | Pure math/collision/stage-data unit tests pass, but `simulation.ts`, `input.ts`, `bosses.ts`, and UI state transitions have zero automated coverage. |
| `npx vite build` | Exit `0` (`416ms`) | Emits Vite 8 `configLoader: 'native'` deprecation warning on `__dirname` (`vite.config.ts:22`) and a `>500 kB` single-chunk warning (`571.49 kB`). |
| `npm run lint` | Runs `tsc --noEmit` | No ESLint config or `eslint-plugin-react-hooks` exists, rendering `eslint-disable-next-line` in `ArcadeShell.tsx:163` dead. |

**Critical Takeaways:**
1. **Zero syntax errors** prevent compilation today, **but** several high-severity gameplay bugs exist: piercing weapons (`WIDOWMAKER`, `ARC_LANCE`) multi-hit bosses every frame; attract mode soft-locks on button click and races with `Enter`/`Space`; high-score cache desynchronizes across replays; `scoreSaved` state leaks across runs; co-op teammates revive with `0` lives across stage transitions; and Stage 5 escape respawns soft-lock inside the rising collapse hazard.
2. **Tooling & Configuration drift:** `tsconfig.json` carries legacy TypeScript options (`useDefineForClassFields: false`, `experimentalDecorators: true`, `allowJs: true`) and conflates browser code, Vite Node config, and `node:test` suites.
3. **Unwired / Stubbed Spec Features:** Tile kind `7` (destructible crates), `verticalClimbSection`, enemy `patrolMinX`/`patrolMaxX`, `wallAttached` turret orientations, `MEDAL` pickups, `BOSS_CONFIGS.scoreValue`, `onDropLoot`, `Camera.unlockArena`, `SpriteBank.drawCustomGrid`, and Vega's unique non-idle/non-run animations are incomplete or dead stubs.

---

## 1. Compiler, TypeScript & Build Configuration Issues

### 1.1 Legacy Class Field & Decorator Flags in `tsconfig.json`
- **Location:** `/tsconfig.json:3-5, 17`
- **Observed Code:**
  ```json
  "target": "ES2022",
  "experimentalDecorators": true,
  "useDefineForClassFields": false,
  ...
  "allowJs": true,
  ```
- **Issue:** Per the [official TypeScript TSConfig Reference (`useDefineForClassFields`)](https://www.typescriptlang.org/tsconfig/#useDefineForClassFields), when `target` is `ES2022` or newer, standard ECMAScript class field semantics default `useDefineForClassFields` to `true` (`Object.defineProperty` initialization). Explicitly forcing `false` reverts class field compilation in `GameSimulation`, `Camera`, `InputManager`, `ObjectPool`, and `ChiptuneAudioEngine` to legacy TypeScript assignment semantics, diverging from Vite/esbuild's ES2022 transform. Furthermore, `experimentalDecorators` (`tsconfig.json:4`) and `allowJs` (`tsconfig.json:17`) are unused across the entire codebase, permitting untyped `.js` imports to slip through silently.
- **Proposed Solution (`/tsconfig.json:3-18`):**
  ```json
  {
    "compilerOptions": {
      "target": "ES2022",
      "useDefineForClassFields": true,
      "module": "ESNext",
      "types": ["vite/client"],
      "lib": ["ES2022", "DOM", "DOM.Iterable"],
      "skipLibCheck": true,
      "moduleResolution": "bundler",
      "isolatedModules": true,
      "moduleDetection": "force",
      "jsx": "react-jsx",
      "paths": {
        "@/*": ["./*"]
      },
      "allowImportingTsExtensions": true,
      "noEmit": true,
      "strict": true
    }
  }
  ```
- **Why This Solves the Issue:** Removing `experimentalDecorators` and `allowJs` eliminates unused legacy compiler paths, while aligning `useDefineForClassFields` with `ES2022` guarantees identical field-initialization behavior between `tsc` type-checking and Vite's bundler emit.

### 1.2 Conflated Browser vs. Node Environments & TypeScript 7 `types` Scoping
- **Location:** `/tsconfig.json:7, 28`, `/src/engine/rules.test.ts:1-2`, `/src/engine/collision.test.ts:1-2`, `/src/data/levels.test.ts:1-2`, `/vite.config.ts:1-4`
- **Issue:** Per the [official TypeScript TSConfig Reference (`types`)](https://www.typescriptlang.org/tsconfig/#types) and TypeScript 7 migration guidance, `"types": ["vite/client"]` restricts global ambient packages to `vite/client` only, excluding `@types/node` (`node:test`, `node:assert/strict`, `process`, `__dirname`). Because `tsconfig.json` lacks an `include` or test exclusion, `tsc` compiles browser app files (`src/ui/*`, `src/engine/*`), Node test files (`*.test.ts`), and `vite.config.ts` under one config. While TypeScript's `moduleResolution: "bundler"` currently resolves explicit `'node:test'` specifiers via `@types/node`, `vite.config.ts` (`__dirname`, `process.env`) and Node test files share the same project graph as the browser SPA.
- **Proposed Solution:** Split `/tsconfig.json` into project references (`/tsconfig.app.json` for browser `src` excluding `*.test.ts`, and `/tsconfig.node.json` with `"types": ["node"]` covering `vite.config.ts` and `src/**/*.test.ts`) with root `/tsconfig.json` referencing both (`"files": [], "references": [...]`).
- **Why This Solves the Issue:** Isolating DOM globals (`vite/client`, `DOM`) from Node globals (`node`) prevents accidental Node API imports inside browser gameplay modules and ensures test suites and Vite config type-check cleanly under TypeScript 7's explicit `types` rules.

### 1.3 Missing Strictness Flags Exposing `undefined` Indexing, Optional Property Assignment & Unused Imports
- **Location:**
  - `/tsconfig.json:26`
  - Unused imports: `/src/engine/simulation.ts:2` (`getWeaponStat`), `/src/engine/simulation.ts:54` (`INTERNAL_HEIGHT`), `/src/entities/enemies.ts:14` (`TILE_SIZE`)
  - Explicit `undefined` on optional properties: `/src/entities/enemies.ts:88-91`, `/src/entities/pickups.ts:34`, `/src/engine/simulation.ts:458-465`
  - Unguarded index lookups (critical examples): `/src/engine/simulation.ts:183, 632, 808, 936, 1046-1047`, `/src/entities/player.ts:346, 500`, `/src/entities/projectiles.ts:154`, `/src/engine/sprites.ts:24-27, 68`, `/src/ui/CanvasHud.ts:100, 145`, `/src/ui/Menus.tsx:23-26`
- **Issue:** Per the [official TypeScript Handbook (`noUncheckedIndexedAccess`)](https://www.typescriptlang.org/tsconfig/#noUncheckedIndexedAccess), [(`exactOptionalPropertyTypes`)](https://www.typescriptlang.org/tsconfig/#exactOptionalPropertyTypes), and [(`noUnusedLocals`)](https://www.typescriptlang.org/tsconfig/#noUnusedLocals), `"strict": true` does **not** enable `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, or `noUnusedLocals`. Without them:
  1. `this.players[0]` / `this.players[1]` (`simulation.ts:632, 808, 936, 1046`) and `p.weapons[p.activeWeaponIndex]` (`player.ts:346, 500`) are typed non-nullable even though any out-of-range index returns `undefined` at runtime.
  2. `e.dropWeapon = opts?.dropWeapon` (`enemies.ts:88-91`) and `p.weaponId = weaponId` (`pickups.ts:34`) assign explicit `undefined` to optional keys that do not declare `| undefined`.
  3. Unused symbols (`getWeaponStat`, `INTERNAL_HEIGHT`, `TILE_SIZE`) accumulate undetected.
- **Proposed Solution:**
  1. Enable `"noUnusedLocals": true`, `"noUnusedParameters": true`, `"noUncheckedIndexedAccess": true`, and `"noImplicitReturns": true` in `tsconfig.app.json`.
  2. Delete unused imports at `src/engine/simulation.ts:2, 54` and `src/entities/enemies.ts:14`.
  3. Guard indexed lookups with helper methods or non-empty invariants—for example, in `src/engine/simulation.ts:632`:
     ```ts
     const shooter = b.owner === 'P1' ? this.players[0] : this.players[1];
     if (!shooter) continue;
     ```
     And in `src/entities/enemies.ts:88-91` (if enabling `exactOptionalPropertyTypes`): declare `dropWeapon?: WeaponId | undefined;` on `EnemyEntity` (`src/types/entities.ts:93-96`) and `weaponId?: WeaponId | undefined;` on `PickupEntity` (`src/types/entities.ts:230`).
- **Why This Solves the Issue:** Enabling these flags forces compile-time narrowing on dynamic array/tuple lookups and kills dead imports automatically, preventing `TypeError: Cannot read properties of undefined` crashes if `players`, `weapons`, or `stages` indices drift.

### 1.4 ESM `__dirname` Deprecation in Vite 8 Config & Missing ESLint Setup
- **Location:** `/vite.config.ts:22-24, 33`, `/package.json:11`, `/src/ui/ArcadeShell.tsx:163`
- **Observed Code:**
  - `vite.config.ts:22`: `const distDir = path.resolve(__dirname, 'dist');`
  - `package.json:11`: `"lint": "tsc --noEmit"`
  - `ArcadeShell.tsx:163`: `// eslint-disable-next-line react-hooks/exhaustive-deps`
- **Issue:** Because `package.json:5` sets `"type": "module"`, Vite 8.4.2's native config loader warns at build/startup that `__dirname` is unsupported under `configLoader: 'native'`. Simultaneously, `npm run lint` executes `tsc` rather than ESLint, so React hook dependency rules (`react-hooks/exhaustive-deps`) are never enforced.
- **Proposed Solution (`/vite.config.ts:22-24, 33`):**
  ```ts
  const rootDir = import.meta.dirname;
  const distDir = path.resolve(rootDir, 'dist');
  const srcAssets = path.resolve(rootDir, 'src/assets');
  const distAssets = path.resolve(distDir, 'src/assets');
  // and at line 33:
  '@': path.resolve(rootDir, '.'),
  ```
- **Why This Solves the Issue:** `import.meta.dirname` is natively supported in Node 20.11+ / 22 ESM modules and Vite 8's native config loader, eliminating the build warning and removing CJS shim reliance.

---

## 2. React Architecture, Lifecycle & State Management Issues

### 2.1 Attract-Mode Keyboard Start Race Condition (`ArcadeShell.tsx` vs `simulation.ts`)
- **Location:** `/src/ui/ArcadeShell.tsx:167-179` & `/src/engine/simulation.ts:313-320`
- **Observed Code:**
  ```ts
  // src/ui/ArcadeShell.tsx:170-175
  if (hud.screen === 'TITLE' && (e.code === 'Enter' || e.code === 'Space')) {
    e.preventDefault();
    audioEngine.playMenuBlip(true);
    simRef.current?.startNewCampaign(playerCount, p1Hero, p2Hero, 0);
    canvasRef.current?.focus();
  }
  ```
  ```ts
  // src/engine/simulation.ts:313-320
  if (this.attractMode) {
    const p1In = this.input.getP1();
    if (p1In.startJustPressed || p1In.shootJustPressed || p1In.jumpJustPressed) {
      this.initAttractPreview(false);
      return;
    }
  }
  ```
- **Issue:** During attract mode (`hud.attractMode === true`), `this.screen` remains `'TITLE'`. Pressing `Enter` or `Space` triggers the React `window` `keydown` listener in `ArcadeShell.tsx:170`, which immediately launches Stage 1 (`startNewCampaign`), bypassing `simulation.ts:316`'s intent to exit attract mode back to the Title menu. Furthermore, `Space` maps to grenade (`grenadeJustPressed`), not `jumpJustPressed`, so `simulation.ts:316` doesn't even react to `Space`.
- **Proposed Solution (`/src/ui/ArcadeShell.tsx:170, 179`):**
  ```ts
  if (hud.screen === 'TITLE' && !hud.attractMode && (e.code === 'Enter' || e.code === 'Space')) {
    e.preventDefault();
    audioEngine.playMenuBlip(true);
    simRef.current?.startNewCampaign(playerCount, p1Hero, p2Hero, 0);
    canvasRef.current?.focus();
  }
  ```
  Update the dependency array at line `179` to `[hud.screen, hud.attractMode, playerCount, p1Hero, p2Hero]`, and update `simulation.ts:316` to also check `p1In.grenadeJustPressed`.
- **Why This Solves the Issue:** Guarding with `!hud.attractMode` separates the two states cleanly: while the attract demo is running, pressing `Enter`/`Space`/`J`/`K` exits demo mode to the Title menu (`simulation.ts:316`); once on the Title menu, `Enter`/`Space` launches the campaign.

### 2.2 Attract-Mode Click Soft-Lock (`Menus.tsx` & `GameSimulation.setScreen`)
- **Location:** `/src/ui/Menus.tsx:130-143` & `/src/engine/simulation.ts:232-243`
- **Observed Code:**
  - `Menus.tsx:130`: `if (hud.attractMode) { return ( ... onClick={() => onGoScreen('MODE_SELECT')} ... ); }`
  - `simulation.ts:232-243`: `setScreen` only clears `this.attractMode = false` inside `else if (screen === 'TITLE')` (`line 239`).
- **Issue:** Clicking `"INSERT COIN / PRESS START"` during attract mode calls `sim.setScreen('MODE_SELECT')`. Because `this.attractMode` is never cleared for `'MODE_SELECT'`, `hud.attractMode` stays `true`. On the next React render, `Menus.tsx:130` intercepts `if (hud.attractMode)` before the `MODE_SELECT` branch (`line 196`), trapping the user on the attract overlay while the simulation stops advancing in `'MODE_SELECT'`.
- **Proposed Solution (`/src/engine/simulation.ts:232-243`):**
  ```ts
  public setScreen(screen: GameScreenState): void {
    this.screen = screen;
    if (screen !== 'PLAYING' && screen !== 'STAGE_INTRO') {
      this.attractMode = false;
    }
    if (screen === 'PAUSED') {
      audioEngine.setMusicPaused(true);
    } else if (screen === 'PLAYING') {
      audioEngine.setMusicPaused(false);
    } else if (screen === 'TITLE') {
      audioEngine.startMusic('TITLE');
    }
    this.pushHud(true);
  }
  ```
- **Why This Solves the Issue:** Navigating to any menu screen (`MODE_SELECT`, `TITLE`, `CONTROLS`, etc.) unconditionally exits attract mode, allowing `Menus.tsx` to fall through to the active screen branch (`MODE_SELECT` at line `196`).

### 2.3 High-Score Cache Desync & Leaked `scoreSaved` State Across Runs
- **Location:** `/src/ui/ArcadeShell.tsx:233-252`, `/src/engine/simulation.ts:114, 127-141, 1177`, `/src/ui/Menus.tsx:127-128, 632-694`
- **Issues:**
  1. `handleSubmitHighScore` (`ArcadeShell.tsx:243-249`) updates React `highScores` and writes `localStorage`, but never notifies `simRef.current?.refreshCachedHighScores()`. `GameSimulation.buildHudSnapshot()` (`simulation.ts:1177`) evaluates `qualifiesForHighScore(finalScore, this.cachedHighScores)` against stale cached scores for the rest of the session.
  2. Per the [official React Docs (*Preserving and Resetting State*)](https://react.dev/learn/preserving-and-resetting-state), React preserves state for a component that stays in the same UI-tree position. Because `Menus` never unmounts, `scoreSaved` (`Menus.tsx:128`) is only reset inside `"PLAY AGAIN"` (`line 672`). If a player saves a score and clicks `"HIGH SCORES"` (`line 681`) or `"TITLE"` (`line 688`) instead, `scoreSaved` stays `true` for all future runs—permanently hiding the initials form on subsequent `GAME_OVER` / `VICTORY` screens and falsely displaying `"RECORD SAVED TO HALL OF VALOR"`.
  3. `ArcadeShell.tsx:239` records `hero: p1Hero` from React state instead of `hud.p1.hero` (desynchronizes if `?autostart=1` overrides React's selected hero).
- **Proposed Solution:**
  1. In `/src/ui/ArcadeShell.tsx:239, 245-249`: use `hero: hud.p1.hero` and call `simRef.current?.refreshCachedHighScores();` immediately after `localStorage.setItem(...)`.
  2. In `/src/ui/Menus.tsx:610-695` (or via a `runId` counter passed as `key` on `<HighScoreEntryForm key={runId} ... />`): reset `scoreSaved` whenever transitioning back to `'PLAYING'` / `'STAGE_INTRO'`, or extract the high-score submission form into a subcomponent keyed by `${hud.finalScore}-${hud.stageIndex}-${hud.screen}` or an explicit `campaignRunId` incremented in `GameSimulation.startNewCampaign`.
- **Why This Solves the Issue:** Calling `refreshCachedHighScores()` synchronizes the simulation's qualification check with persisted scores immediately, and keying the high-score form by `campaignRunId` guarantees React destroys and re-initializes `scoreSaved = false` at the start of every new run regardless of which navigation button the user clicked.

### 2.4 Stale Effect Closure, Missing `<StrictMode>`, and Unvalidated `localStorage` Reads
- **Location:** `/src/main.tsx:5`, `/src/ui/ArcadeShell.tsx:16-44, 125-164`, `/src/engine/simulation.ts:116-125`
- **Observed Code:**
  - `ArcadeShell.tsx:16-44`: `return JSON.parse(raw) as GameSettings;` without field validation.
  - `ArcadeShell.tsx:125-164`: mounts `GameSimulation` inside `useEffect(..., [])` with `// eslint-disable-next-line react-hooks/exhaustive-deps` because it captures `settings`.
  - `main.tsx:5`: renders `<App />` without `<StrictMode>`.
- **Issues:**
  1. Corrupted or outdated `localStorage` JSON (e.g., missing `difficulty` or non-numeric `volume`) passes `as GameSettings` and throws `Cannot read properties of undefined` inside `DIFFICULTY_MODIFIERS[this.settings.difficulty]`.
  2. Per [official React Docs (*Separating Events from Effects*)](https://react.dev/learn/separating-events-from-effects) and [(*Synchronizing with Effects*)](https://react.dev/learn/synchronizing-with-effects), mutating `audioEngine` / global listeners inside `useEffect` without `<StrictMode>` testing hides re-mount lifecycle bugs (`GameSimulation` has no `destroy()` method, and `ArcadeShell` suppresses `exhaustive-deps` instead of storing latest callbacks/settings via refs or `useEffectEvent`).
- **Proposed Solution:**
  1. Add runtime type guards (`parseSettings(raw)`, `parseHighScores(raw)`) merging defaults (`{ ...DEFAULT_SETTINGS, ...parsed }` with clamped `volume` and difficulty union check) in `ArcadeShell.tsx:16-44` and `simulation.ts:127-141`.
  2. Store `initialSettingsRef = useRef(settings)` and `onHudChange` callback via `useEffectEvent` (React 19) or a ref, add a `sim.destroy()` cleanup method, remove the `eslint-disable-next-line` comment, and wrap `<App />` in `<StrictMode>` in `src/main.tsx:5`.
- **Why This Solves the Issue:** Runtime validation eliminates crashes from malformed persisted JSON, while `<StrictMode>` + ref/`useEffectEvent` separation verifies that the game loop and listeners cleanly attach and tear down on remount without stale closures.

### 2.5 Unnecessary 10Hz Menu Reconciliation, Index List Keys, and Narrow-Viewport Overflow
- **Location:** `/src/ui/ArcadeShell.tsx:107-117, 254-263, 305-325`, `/src/ui/Menus.tsx:41, 109, 472`
- **Issues:**
  1. **10Hz Parent Re-renders:** `setHud` triggers `ArcadeShell` re-renders at 10Hz during `PLAYING`, re-running `Menus` (`Menus.tsx:109`) only for it to return `null` (`line 145`), and passes an inline `onSelectHeroes={(p1, p2) => ...}` closure (`ArcadeShell.tsx:314-317`). Per [React `memo` docs](https://react.dev/reference/react/memo), stabilizing callbacks and memoizing/gating `Menus` avoids unnecessary reconciliations during active gameplay.
  2. **Viewport `< 384px` Clipping:** `ArcadeShell.tsx:111` clamps `intScale = Math.max(1, Math.floor(...))`, forcing a minimum CSS width of `384px`. On narrow mobile screens (`<384px`), `<main className="... overflow-hidden">` (`line 258`) clips the canvas and HUD.
  3. **Array Index Keys:** `Menus.tsx:41` (`key={idx}`) and `Menus.tsx:472` (`key={`${entry.initials}-${idx}`}`) rely on array index; per [React *Rendering Lists* docs](https://react.dev/learn/rendering-lists#keeping-list-items-in-order-with-key), dynamic list keys (like `highScores` after insertion) should derive from entry identity rather than shifting indices.
- **Proposed Solution:**
  - In `ArcadeShell.tsx:111, 254-255`: when `min(vw / INTERNAL_WIDTH, vh / INTERNAL_HEIGHT) >= 1`, integer-scale with `Math.floor`; when `< 1`, compute fractional fit scale so the canvas never overflows narrow screens.
  - Conditionally render `<Menus />` only when `hud.attractMode || (hud.screen !== 'PLAYING' && hud.screen !== 'STAGE_INTRO')`, or wrap `Menus` in `React.memo` with `useCallback` for `onSelectHeroes`.
  - Use `${entry.date}-${entry.initials}-${entry.score}-${idx}` (or assign a unique `id` on insert) at `Menus.tsx:472` and `${r.x}-${r.y}` at `Menus.tsx:41`.
- **Why This Solves the Issue:** Eliminates wasted React reconciliations during 60fps gameplay, prevents mobile clipping, and adheres to React key stability rules.

---

## 3. Critical Gameplay, Combat & Simulation State-Machine Bugs

### 3.1 Piercing Weapons (`WIDOWMAKER`, `ARC_LANCE`) Multi-Hit Bosses Every Frame
- **Location:** `/src/engine/simulation.ts:691-781` (compare with enemy collision at `635-689`)
- **Observed Code:** Enemy hits check `if (b.hitUids.includes(e.uid)) continue;` (`line 637`) and record `b.hitUids.push(e.uid);` (`line 668`). Boss collision (`lines 697-780`) **never checks or appends to `b.hitUids`**.
- **Issue:** `RAIL` (`pierceLeft: 99`, `speed: 10..12`) and `ARC` (`pierceLeft: 2..4`, `speed: 7.5..8.5`) overlap a `36–64px` wide boss across 4–8 consecutive frames. Without per-target hit tracking, one shot damages the boss/part and decrements `pierceLeft` **every single frame**, dealing up to 8× intended damage and inflating `shooter.shotsHit` (can exceed 100%, though `computeStageTally` caps at `100`).
- **Proposed Solution (`/src/engine/simulation.ts:691-768`):**
  Assign stable negative hit IDs for the boss core (`const BOSS_CORE_UID = -1`) and parts (`const partUid = -100 - partIdx`):
  ```ts
  // Before checking partRect (around line 698):
  const partUid = -100 - i; // using indexed loop over boss.parts
  if (b.hitUids.includes(partUid)) continue;
  // On hitPart:
  b.hitUids.push(partUid);
  ```
  And before `hitCore` (`line 744`):
  ```ts
  const BOSS_CORE_UID = -1;
  if (!hitBoss && !b.hitUids.includes(BOSS_CORE_UID)) {
    // ... segmentIntersectsRect / circleRectOverlap check ...
    if (hitCore) {
      b.hitUids.push(BOSS_CORE_UID);
      // apply damage once per projectile
    }
  }
  ```
- **Why This Solves the Issue:** Matches the exact `hitUids` deduplication contract used for regular enemies (positive `uid`s for enemies, negative reserved IDs for boss parts/core), ensuring each piercing projectile hits each part and the boss core at most once.

### 3.2 Grenade Explosions Double-Damage Impacted Enemies, Miss Boss Parts, and Skip Boss Kill Rewards
- **Location:** `/src/engine/simulation.ts:670-681, 918-960`
- **Issues:**
  1. **Double Damage on Direct Hit:** When a `GRENADE` directly hits an enemy (`line 670`), `this.damageEnemy(e, b.damage, shooter)` deals `7` damage; line `678` then calls `this.handleExplosiveDetonation(b)`, which iterates over all enemies (`937-942`) including `e` (if not yet `dying`), dealing another `7` damage (`14` total).
  2. **Boss Parts Ignored & Kill Rewards Skipped:** `handleExplosiveDetonation` (`943-960`) tests `circleRectOverlap` against `this.boss`'s core rectangle only (never `this.boss.parts`), and if `this.boss.hp <= 0` (`954-958`), skips `hitStopFrames`, camera shake, score award (`calculateKillScore`), and floating text (`+PTS`), unlike `resolveCombatCollisions` (`770-779`).
  3. **Inconsistent Boss Score:** `simulation.ts:776` hardcodes `5000` instead of `BOSS_CONFIGS[boss.id].scoreValue` (`src/data/enemies.ts:184, 197, 210, 223, 236`).
- **Proposed Solution:**
  - In `resolveCombatCollisions` (`simulation.ts:670-681`), skip `this.damageEnemy` when `b.kind === 'GRENADE'` and let `handleExplosiveDetonation(b)` apply splash damage uniformly (still counting `shooter.shotsHit++`).
  - Extract a `damageBoss(boss, damage, shooter, part?)` and `triggerBossDefeat(boss, shooter)` helper shared by both `resolveCombatCollisions` and `handleExplosiveDetonation`, reading `BOSS_CONFIGS[boss.id].scoreValue`.
- **Why This Solves the Issue:** Guarantees single, consistent explosive damage calculation, lets grenades break boss armor parts, and preserves hit-stop/score/floating-text feedback regardless of whether the lethal hit was a bullet or grenade.

### 3.3 Shield Trooper Instant Turn-Around Prevents Flanking Kills
- **Location:** `/src/entities/enemies.ts:166-168`, `/src/engine/simulation.ts:656-666`
- **Observed Code:**
  - `enemies.ts:166-168`: `if (e.kind !== 'HOUND_DRONE' && e.kind !== 'MINI_HALFTRACK') { e.facing = dx >= 0 ? 1 : -1; }`
  - `simulation.ts:659-660`: `const bypassesShield = b.kind === 'RAIL' || b.kind === 'ARC' || b.kind === 'GRENADE' || b.y < e.y + 4;`
- **Issue:** `SHIELD_TROOPER` updates `e.facing` toward the player **every tick (60Hz)**. A solo player jumping behind a Shield Trooper cannot flank it because the trooper spins around mid-jump instantaneously, blocking all bullets except shots hitting the top `4px` (`b.y < e.y + 4`).
- **Proposed Solution (`/src/entities/enemies.ts:166-168`):**
  Give `SHIELD_TROOPER` a turn cooldown / commitment window (e.g., only flip `facing` when `e.stateTimer % 45 === 0` and not currently telegraphing/attacking), and widen overhead hitbox bypass in `simulation.ts:660` to `b.vy > 0.3 || b.y < e.y + 7`.
- **Why This Solves the Issue:** Gives solo players a realistic tactical window to leap over and shoot a Shield Trooper from behind or downward-angle, fulfilling its design specification.

### 3.4 Dead / 0-Lives Co-op Player Revives Across Stage Transitions
- **Location:** `/src/engine/simulation.ts:207-223`
- **Observed Code:**
  ```ts
  for (let i = 0; i < this.players.length; i++) {
    const pl = this.players[i];
    ...
    pl.dead = false;
  ```
- **Issue:** `setupStage` sets `pl.dead = false` unconditionally for every entry in `this.players`, even if P2 is inactive or ran out of lives (`pl.lives === 0`) in the previous stage. On the next stage, a 0-lives player spawns alive, can fight until hit, and then sets `lives = Math.max(0, 0 - 1) = 0` again.
- **Proposed Solution (`/src/engine/simulation.ts:208-222`):**
  ```ts
  for (let i = 0; i < this.players.length; i++) {
    const pl = this.players[i];
    if (!pl || !pl.active) continue;
    if (pl.lives <= 0) {
      pl.dead = true;
      continue;
    }
    pl.x = i === 0 ? 44 : 26;
    pl.y = startY;
    // ... reset velocity, stage stats, invulnFrames
  }
  ```
- **Why This Solves the Issue:** Eliminated teammates remain dead (requiring a `CONTINUE` credit or end-of-game continue) rather than silently resurrecting for free with `0` lives at stage boundaries.

### 3.5 Stage 5 Final Escape Collapse Respawn Soft-Lock & Horizontal-Only Clamping
- **Location:** `/src/engine/simulation.ts:511-526`, `/src/entities/player.ts:148-157`, `/src/engine/camera.ts:68-71`, `/src/engine/worldRenderer.ts:212`
- **Issues:**
  1. `escapeCollapseY` rises at `0.42 px/frame` (`simulation.ts:512`) from `296` upward. Meanwhile, `updatePlayer` (`player.ts:152`) respawns dead players at `stage.bossFloorY - 96` (`272 - 96 = 176`). Once `escapeCollapseY < 196`, any respawning player spawns directly inside the collapse lava/void and dies again as soon as `invulnFrames` expires.
  2. `simulation.ts:517` completes Stage 5 whenever `pl.y <= 56` anywhere across the arena (`x`), rather than requiring proximity to the shuttle hatch (`x = 3424`, hardcoded in `worldRenderer.ts:212`).
  3. In 2P co-op, `camera.y` tracks `avgPlayerY` (`simulation.ts:441-444`), and `updatePlayer` never clamps `p.y` relative to `camY`; if one player climbs fast and the other stays low, one player can move vertically off-screen.
- **Proposed Solution:**
  - Pass `safeRespawnY` (computed in `simulation.ts` as `escapeActive && escapeCollapseY !== null ? Math.min(stage.bossFloorY - 96, escapeCollapseY - 48) : stage.bossFloorY - 96`) into `updatePlayer` (`player.ts:152`).
  - Define shuttle hatch coordinates on `ESCAPE_SHAFT` `SetPieceZone` (e.g., `shuttleX: 3424`), use it in both `worldRenderer.ts:212` and `simulation.ts:517` (`Math.abs(pl.x - 3424) < 28 && pl.y <= 56`), and during `escapeActive`, track the highest surviving player's `y` for `camera.y`.
- **Why This Solves the Issue:** Ensures respawning players always materialize safely above the rising collapse hazard and prevents premature escape triggers away from the shuttle hatch.

### 3.6 Boss Facing Flip Desyncs Destructible Parts & Attack Origins; Kestrel Dive Lacks Arena Bounds
- **Location:** `/src/entities/bosses.ts:136, 215-221, 261-262, 332, 351, 448-516`, `/src/data/enemies.ts:185-242`
- **Issues:**
  1. `updateBoss` flips `b.facing = tx >= cx ? 1 : -1` (`line 136`), but `renderBoss` (`448-516`) and `resolveCombatCollisions` (`simulation.ts:700-701`) apply static `part.offsetX` without mirroring around `b.width`, and `ISHIKAWA` spawns acid/lasers at hardcoded `b.x + 8` / `b.x + 24` (`bosses.ts:332, 351`). When the player moves to the right of Voss or Ishikawa, their weapons, parts, and visual chassis face left while `b.facing === 1`.
  2. Kestrel's `DIVE` state (`bosses.ts:215-221`) adds `b.vx` without clamping `b.x` to `[b.arenaLeft + 16, b.arenaRight - b.width - 16]`, allowing Kestrel to fly off-screen horizontally until `b.y` reaches floor threshold.
- **Proposed Solution:**
  Mirror `part.offsetX` when `b.facing === 1` (`b.facing === -1 ? part.offsetX : b.width - part.offsetX - part.width`) via a shared `getBossPartRect(boss, part)` helper used by both `simulation.ts:699` and `bosses.ts:504`, render facing-aware boss sprites, and clamp `b.x` inside `[b.arenaLeft + 16, b.arenaRight - b.width - 16]` in `DIVE` (`bosses.ts:216`).
- **Why This Solves the Issue:** Keeps visual sprites, destructible part hitboxes, and projectile muzzles synchronized regardless of which side of the boss the player fights from, and guarantees Kestrel stays inside the arena during dive-bombs.

### 3.7 Tilemap Collision Early `break` Masks Adjacent Hazards & Conveyor Push Bypasses Walls
- **Location:** `/src/engine/collision.ts:132-154`, `/src/entities/player.ts:312-314`
- **Observed Code:**
  ```ts
  // collision.ts:137-144
  if (isSolidTile(tile)) {
    nextY = bottomTile * TILE_SIZE - height;
    vy = 0;
    onGround = true;
    if (tile === 3) conveyorPush = 0.65;
    if (tile === 4) conveyorPush = -0.65;
    break;
  }
  ```
  And in `player.ts:312-314`, `p.x` is shifted by `vertRes.conveyorPush` *after* `resolveHorizontalTileCollision`.
- **Issue:** Breaking out of the `tx` loop on the first solid or one-way platform tile skips checking `rightTile` for hazard tiles (`5`) or adjacent solid/conveyor tiles; additionally, applying `conveyorPush` after `resolveHorizontalTileCollision` allows conveyors pushing into a wall to embed the player `0.65px` per frame into solid tiles.
- **Proposed Solution:** Track `hitHazard`, `solidY`, and `conveyorPush` across all tiles from `leftTile` to `rightTile` without breaking early on `tile === 1/2/3/4`, and apply `conveyorPush` to `p.vx` (or resolve horizontally again) before horizontal tile resolution.
- **Why This Solves the Issue:** Ensures hazards spanning half a player's foot width are never masked by an adjacent ground tile, and prevents conveyors from clipping entities into walls.

### 3.8 Input Edge Cases: P2 Controls Label Mismatch, Blur Release Ghosting & Slide/Drop Mapping
- **Location:** `/src/engine/input.ts:52-65, 122-125, 159`, `/src/ui/Menus.tsx:353, 365`, `/src/entities/player.ts:214-220, 352-383`
- **Issues:**
  1. `Menus.tsx:365` tells P2 `"Grenade / Join Mid-Game: Num 0 / Num Enter"`, while `input.ts:159` only binds `NumpadEnter`, `Backslash`, and gamepad `btn(9)` to `start` (pressing `Numpad0` does not join P2).
  2. `InputManager.handleBlur()` (`input.ts:62-65`) clears `keysDown` and `pendingPresses` without resetting `prevP1` / `prevP2` / `prevEscapeOrP`, so tabbing out while holding Jump triggers a phantom `jumpJustReleased` on the next `pollFrame()`. `clearAll()` (`52-60`) similarly leaves `prevEscapeOrP` uncleared.
  3. In `player.ts:355`, releasing `shoot` on Widowmaker while `p.fireCooldown > 0` holds `p.chargeFrames > 0` and auto-fires on a later frame when `fireCooldown` reaches `0` without user input.
  4. In `input.ts:122-125`, `readGamepad` assigns held button states to fields named `*JustPressed` (`grenadeJustPressed`, `switchWeaponJustPressed`, `startJustPressed`), which only happen to work because `pollFrame()` reads them into `nextP1Raw` (`lines 142-145`).
- **Proposed Solution:**
  - Rename `readGamepad` intermediate fields to `switchWeapon`, `grenade`, `start`; reset `prevP1`, `prevP2`, and `prevEscapeOrP` in both `clearAll()` and `handleBlur()`; either bind `Numpad0` to P2 join when `!p2.active` or correct `Menus.tsx:365` to `"Grenade: Num 0 · Join: Num Enter / \\"`; and in `player.ts:353-355`, only accumulate `chargeFrames` when `p.fireCooldown === 0` (or fire only if `input.shootJustReleased` / hold-release edge).
- **Why This Solves the Issue:** Removes control documentation lies, eliminates focus-loss input artifacts, and makes Widowmaker release timing crisp.

---

## 4. Rendering, Audio & Performance Issues

### 4.1 Per-Frame Heap Allocations in 60Hz `render()` Loop (`buildHudSnapshot` & `createLinearGradient`)
- **Location:** `/src/engine/simulation.ts:1110, 1113-1179`, `/src/engine/worldRenderer.ts:13-17`
- **Observed Code:**
  - `simulation.ts:1110`: `renderCanvasHud(ctx, this.buildHudSnapshot(), this.tick);` runs inside `render()` at **60Hz**. `toPlayerHud` (`1124`) calls `p.weapons.map((w) => ({ ...w }))` for each active player, and `buildHudSnapshot` (`1167`) calls `this.boss.parts.filter(...)` and `qualifiesForHighScore(...)` every frame—only for `pushHud` (`1181-1186`) to call `buildHudSnapshot()` *again* at 10Hz.
  - `worldRenderer.ts:13-16`: calls `ctx.createLinearGradient(0, 0, 0, INTERNAL_HEIGHT)` on every frame.
- **Issue:** Directly undermines the 60fps zero-GC object-pooling goal (`ObjectPool` avoids bullet/particle churn while `render()` allocates ~6–10 objects + gradient handles per frame = 360–600 allocations/sec).
- **Proposed Solution:**
  1. In `CanvasHud.ts`: accept `players`, `boss`, `attractMode`, `announcer*`, and `screen` directly (or read a single cached `lastHudSnapshot` mutated in-place for canvas HUD draws), reserving `buildHudSnapshot()` immutable cloning strictly for React `onHudChange` updates (10Hz + state transitions).
  2. In `worldRenderer.ts`: cache sky `CanvasGradient` instances in a `Map<number, CanvasGradient>` keyed by `stage.id` (or `skyTop|skyBottom`).
- **Why This Solves the Issue:** Cuts per-frame heap allocations in `render()` to zero during steady-state gameplay while keeping React's immutable snapshot contract intact.

### 4.2 Subpixel Anti-Aliasing on Pixelated Canvas
- **Location:** `/src/engine/worldRenderer.ts:200, 333`, `/src/entities/enemies.ts:500`, `/src/entities/projectiles.ts:460`, `/src/entities/pickups.ts:113`, `/src/entities/player.ts:525`
- **Issue:** Non-integer coordinates (`tick * 1.5`, `rotorW / 2`, `sz / 2`, `sy + 7.5`, `bx - size / 2`) are passed to `ctx.fillRect` / `ctx.fillText` on a `384×216` pixel-art canvas, producing blurred alpha-blended edges even with `imageSmoothingEnabled = false`.
- **Proposed Solution:** Wrap all dynamic `fillRect` coordinates in `Math.round(...)` or `Math.floor(...)` (e.g., `Math.floor(tick * 1.5)`, `Math.round(sx + 23 - rotorW / 2)`).
- **Why This Solves the Issue:** Locks every sprite/particle/weather primitive to exact `384×216` integer pixels, preserving crisp 16-bit edges under integer scaling.

### 4.3 Web Audio Timer Drift, Uncancellable `setTimeout` Chains, and Missing Lookahead Scheduler
- **Location:** `/src/engine/audio.ts:11-54, 124-162, 215-244, 264-285`
- **Issues:**
  1. **Timer Drift (`audio.ts:264-285`):** `window.setInterval` drifts under frame load / tab throttling and keeps firing its callback indefinitely even when `this.musicPaused` or `this.muted` is `true`.
  2. **Leaked `setTimeout`s (`audio.ts:216-243`):** `playPickup`, `playBossSiren`, and `playStageClear` fire untracked `setTimeout` calls that still trigger audio after muting or quitting to title unless cleared.
  3. **Unchecked `NOTE_FREQ` (`audio.ts:11`):** Typed `Record<string, number>` instead of a union literal map; a typo in `MUSIC_PATTERNS` would pass `undefined` into `exponentialRampToValueAtTime`, throwing a `TypeError` at runtime.
  4. **Audio Node Disconnects (`audio.ts:135-138, 158-162`):** Nodes are never disconnected via `onended` after playback finishes.
- **Proposed Solution:**
  - Replace `setTimeout` arpeggios/sirens (`216-243`) with Web Audio's built-in `start(now + delaySec)` / `stop(now + delaySec + dur)` timeline (adding an optional `startDelaySec` parameter to `playTone`).
  - Replace `setInterval` in `startMusic` (`264`) with a lookahead scheduler polling `ctx.currentTime` (`nextNoteTime`) so chiptune tempo stays sample-accurate regardless of frame jitter.
  - Attach `osc.onended = () => { osc.disconnect(); gain.disconnect(); };` and tighten `NOTE_FREQ` with `as const`.
- **Why This Solves the Issue:** Sample-accurate Web Audio scheduling (`now + delay`) eliminates `setTimeout` race conditions, stops phantom chimes on mute/quit, and prevents tempo jitter.

### 4.4 Fixed-Timestep Loop Lacks High-Refresh Interpolation & Clamps Residual Accumulator Without Drain
- **Location:** `/src/engine/loop.ts:29-37`
- **Issue:** On `120Hz`/`144Hz` monitors, `onRender()` executes twice per `onFixedUpdate()` (`60Hz`) without an interpolation factor `alpha = accumulator / FIXED_DT`, creating visible motion judder. Conversely, when `steps === 4` triggers after a hiccup, the remaining `accumulator` stays queued into the next frame rather than clamping, causing momentary catch-up speedups.
- **Proposed Solution:** Pass `alpha = this.accumulator / FIXED_DT` to `onRender(alpha)` (allowing optional render interpolation) and clamp `if (steps === 4) this.accumulator = 0;` after the step cap.
- **Why This Solves the Issue:** Prevents residual time debt bursts after frame spikes and provides the hook needed for smooth 120Hz+ rendering.

---

## 5. Stubs, Dead Code, Unused Dependencies & Unwired Spec Features

| Subsystem | Exact Location | Stub / Dead Item | Root Cause & Proposed Fix |
| :--- | :--- | :--- | :--- |
| **Destructible Tile `7`** | `types/level.ts:16`, `collision.ts:67`, `worldRenderer.ts:228-276` | `TileKind = 7` ("Destructible crate / barricade") is solid in physics (`collision.ts:67`) but **never rendered** in `worldRenderer.ts`, never placed in `levels.ts`, and never damaged by bullets. | Implement crate rendering (`else if (tile === 7)`) in `worldRenderer.ts:275`, add tile-`7` bullet damage/destruction (`tiles[idx] = 0` + debris burst + pickup chance) in `projectiles.ts`/`simulation.ts`, or remove `7` from `TileKind`. |
| **Vertical Climb Section Config** | `types/level.ts:105-110`, `data/levels.ts:342-347` | `StageConfig.verticalClimbSection` is populated on Stage 3 (`1360..1700`) but never read anywhere. | Remove the unused property (since climbing is driven by tile `6` + `Camera.update` Y tracking) or use it to lock horizontal camera drift during vertical climbs. |
| **Patrol Bounds & Turret Wall Attachment** | `types/level.ts:27-29`, `types/entities.ts:96-98`, `entities/enemies.ts:42-43, 91-93`, `simulation.ts:462-464` | `patrolMinX`, `patrolMaxX`, and `wallAttached` (`CEILING \| WALL_LEFT \| WALL_RIGHT`) are allocated on every enemy and passed by `simulation.ts`, yet never read in `enemies.ts` or `sprites.ts`. Also `s1_t1` (`levels.ts:97`, `y: 98`) overlaps one-way platform `y = 96`. | Enforce `[e.patrolMinX, e.patrolMaxX]` bounds on ground patrols (`RIFLEMAN`, `SHIELD_TROOPER`), orient `TURRET_NEST` sprite/muzzle using `wallAttached`, and adjust `s1_t1` / `s1_t2` coordinates to align cleanly with platforms/ceilings. |
| **Unused `onDropLoot` Callback** | `entities/enemies.ts:120, 319-320`, `engine/simulation.ts:494` | `updateEnemies` accepts `onDropLoot`, executes `void onDropLoot;`, and `simulation.ts:494` passes `() => {}`. | Remove the dead `onDropLoot` parameter from `updateEnemies` and its call site in `simulation.ts:494` (drops are handled in `damageEnemy` at `simulation.ts:901-912`). |
| **`MEDAL` Pickup Stub** | `types/entities.ts:225`, `entities/pickups.ts:134-139`, `engine/simulation.ts:971-996` | `PickupKind` includes `'MEDAL'` and `renderPickups` draws a medal sprite, but `'MEDAL'` is never spawned and `handlePickupCollect` has no `'MEDAL'` branch (collecting one grants 0 score/feedback). | Add `else if (pk.kind === 'MEDAL')` awarding `+500` bonus points + chime in `simulation.ts:994` and drop it from crates/grunts, or remove `'MEDAL'` from `PickupKind`. |
| **Hero Aim/Victory Sprites & Vega Variants** | `data/sprites.ts:230-239, 341-364, 446-450`, `entities/player.ts:337-343` | 1) `HERO_JUMP`, `HERO_CROUCH`, `HERO_SLIDE`, `HERO_DEAD`, `HERO_VICTORY` are shared verbatim between Rook & Vega—causing Vega to visually morph into Rook (red headband palette `P` turns her head green camo!) whenever jumping/crouching/sliding/dying. 2) `VICTORY` state is never played (`player.ts:337-343`). 3) Aiming uses a geometric barrel line (`player.ts:506-511`) rather than 8-dir hero sprite poses. | Build Vega-specific jump/crouch/slide/dead/victory pixel rows (preserving `H` shaved head, `A` cyan optic, `M` cybernetic left arm), add 8-dir upper-body/arm sprite variants, and trigger `animState = 'VICTORY'` briefly on boss defeat before `STAGE_CLEAR`. |
| **Unused `SpriteBank` Methods & Ad-Hoc Boss/Mini-Boss Rectangles** | `engine/sprites.ts:82-85, 109-134`, `entities/enemies.ts:473-519`, `entities/bosses.ts:448-499` | `getHeroPortraitCanvas` and `drawCustomGrid` are dead methods; mini-bosses and all 5 bosses are drawn with raw `fillRect` primitives instead of pixel-grid arrays (`drawCustomGrid`). | Either render bosses/mini-bosses via `PixelSpriteDef` grids with `spriteBank.drawCustomGrid` (matching the procedural pixel-array spec) or remove the dead methods. |
| **Unused Fields & Properties** | `camera.ts:36-39` (`unlockArena`), `types/level.ts:85` (`StagePalette.accent`), `types/entities.ts:40` (`animFrame`), `types/entities.ts:191` (`homingTargetUid`), `types/game.ts:149-151` (`isBeam`, `isRicochet`, `isHoming`) | Defined, populated, or initialized, then never read by simulation/rendering logic. | Drive weapon behaviors from `WeaponConfig` flags (`isBeam`, `isRicochet`, `isHoming`), cache `homingTargetUid` in `MISSILE` updates (reducing `O(missiles × enemies)` re-scans), use `StagePalette.accent` in `worldRenderer.ts`, and remove `unlockArena`/`animFrame` if unneeded. |
| **Unused `Hardcoded startY` & `Hardcoded 3424`** | `engine/simulation.ts:201`, `engine/worldRenderer.ts:212` | `startY = stage.id === 3 \|\| stage.id === 5 ? 230 : 136` and shuttle beacon `3424` are magic constants decoupled from `StageConfig`. | Add `spawnY` to `StageConfig` (`levels.ts`) and read shuttle coordinates from the `ESCAPE_SHAFT` `SetPieceZone`. |
| **Unused `package.json` Packages & Template Boilerplate** | `/package.json:14, 17, 21-24, 34`, `/metadata.json:5`, `/vite.config.ts:15-29` | `@google/genai`, `lucide-react`, `express`, `dotenv`, `motion`, `@types/express` have zero imports in `src/`; `server.ts` and `src/assets/` do not exist; `metadata.json` declares `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` despite being 100% client-side offline. | Prune unused npm packages from `package.json` (dramatically shrinking install footprint) if no backend/AI integration is planned. |

---

## Priority Remediation Roadmap

1. **P0 (Game-Breaking / Combat & Flow):**
   - Fix Boss/BossPart `hitUids` tracking (`simulation.ts:691-781`) so `WIDOWMAKER` and `ARC_LANCE` do not multi-hit every frame.
   - Fix Attract Mode click soft-lock (`simulation.ts:232-243`) and `Enter`/`Space` race (`ArcadeShell.tsx:170`).
   - Fix High Score cache desync (`ArcadeShell.tsx:244`) and leaked `scoreSaved` state (`Menus.tsx:128, 632`).
   - Fix 0-lives co-op teammate resurrection (`simulation.ts:214`) and Stage 5 escape collapse respawn soft-lock (`simulation.ts:517`, `player.ts:152`).
2. **P1 (Gameplay Fidelity & Controls):**
   - Fix grenade double-hit & boss-part/kill-reward handling (`simulation.ts:670, 943-960`) and `BOSS_CONFIGS[boss.id].scoreValue` (`776`).
   - Add Shield Trooper turn cooldown (`enemies.ts:166`) and boss facing-aware part/attack mirroring (`bosses.ts:448-516`).
   - Fix `collision.ts:132-154` early `break` hazard masking, `input.ts:62` blur state reset, and `Menus.tsx:365` P2 join prompt.
   - Fix Vega's shared Rook sprites (`data/sprites.ts:446-450`).
3. **P2 (Performance, Audio & Tooling Hygiene):**
   - Remove 60Hz `buildHudSnapshot()` & `createLinearGradient()` allocations (`simulation.ts:1110`, `worldRenderer.ts:13`) and round subpixel coordinates.
   - Migrate `audio.ts` to Web Audio lookahead scheduling + delay-scheduled notes (`start(now + dt)`) and `onended` disconnects.
   - Modernize `tsconfig.json` (split app vs node configs, set `useDefineForClassFields: true`, enable `noUncheckedIndexedAccess` & `noUnusedLocals`), switch `vite.config.ts` to `import.meta.dirname`, add `<StrictMode>` + validated `localStorage` parsing, and wire up or prune stubbed features (`TileKind = 7`, `MEDAL`, unused `package.json` dependencies).
