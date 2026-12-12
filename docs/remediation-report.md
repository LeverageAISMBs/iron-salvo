# IRON SALVO — Systems Engineering Remediation & Verification Report

**Target Application:** IRON SALVO (16-Bit Arcade Run-and-Gun Side-Scrolling Shooter)  
**Source Audit:** `/docs/forensic-analysis.md`  
**Stack:** React 19.0.1 · TypeScript 7.0.2 (`tsgo`) · Vite 8.4.2 · Tailwind CSS 4.3.3 · HTML5 2D Canvas (`384×216`) · Web Audio API

---

## Executive Verification Summary

All actionable defects, configuration gaps, stubbed mechanics, performance allocations, and UI/UX findings identified in `/docs/forensic-analysis.md`—plus two live-browser layout/navigation findings surfaced during Playwright verification—have been resolved and verified:

| Verification Gate | Command / Tool | Status | Observed Result |
| :--- | :--- | :--- | :--- |
| **Strict Type-Checking (Project References)** | `npm run lint` (`tsc -b --noEmit`) | **PASS** | Exit `0` across `tsconfig.app.json` (browser), `tsconfig.node.json` (`vite.config.ts`), and `tsconfig.test.ts` (`src/**/*.ts`) with `strict`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, `noUncheckedIndexedAccess`, and `exactOptionalPropertyTypes` enabled. |
| **Unit & Headless Simulation Tests** | `npx --yes tsx --test src/data/controls.test.ts src/data/levels.test.ts src/engine/collision.test.ts src/engine/rules.test.ts src/engine/simulation.test.ts` | **PASS** | **24 / 24** tests passing (`0` failures), covering controls, all 5 stages, collision hazards/crates, scoring/parsing rules, and headless `GameSimulation` combat/escape state transitions. |
| **Production Bundler Build** | `npx vite build` / `compile_applet` | **PASS** | Exit `0` (`431ms`, 41 modules transformed); **zero** Vite 8 `__dirname` / `configLoader: 'native'` deprecation warnings. |
| **Headless Chromium Browser Verification** | `playwright-cli` (`1440×900` desktop Chromium) | **PASS** | **0** console errors, **0** uncaught page errors; title, `CONTROLS & FIELD MANUAL` fit (`card` `672×576` inside `1152×648`, `DONE` button `top: 692, bottom: 720`), `OPTIONS -> VIEW FULL GUIDE -> BACK TO OPTIONS`, active Stage 1 gameplay, and `PAUSED -> CONTROLS & LAYOUT -> BACK TO PAUSE` all verified visually and via DOM assertions. |

---

## Section 1 — Compiler, TypeScript & Build Configuration Fixes

### 1.1 Legacy Class Field & Decorator Flags (`tsconfig.json`)
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/tsconfig.app.json`, `/tsconfig.node.json`, `/tsconfig.test.json`, `/tsconfig.json`
- **Resolution:** Removed legacy `"experimentalDecorators": true` and `"allowJs": true`, set `"useDefineForClassFields": true` to align class field semantics with `ES2022` and Vite/esbuild, and enforced `"strict": true`.

### 1.2 Browser vs. Node Type Environment Isolation (`tsconfig` Project References)
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/tsconfig.json`, `/tsconfig.app.json`, `/tsconfig.node.json`, `/tsconfig.test.json`, `/package.json`
- **Resolution:**
  - Split `/tsconfig.json` into project references (`"files": []`, referencing `./tsconfig.app.json`, `./tsconfig.node.json`, and `./tsconfig.test.json`).
  - `/tsconfig.app.json` targets browser SPA code (`"types": ["vite/client"]`, `"lib": ["ES2022", "DOM", "DOM.Iterable"]`, excluding `src/**/*.test.ts` and `dist`).
  - `/tsconfig.node.json` isolates `/vite.config.ts` (`"types": ["node"]`, `"lib": ["ES2022"]`).
  - `/tsconfig.test.json` covers `src/**/*.ts` with `"types": ["node"]` and DOM libs so `node:test` suites verify both Node test runners and browser simulation modules without exposing Node globals to React/gameplay code.
  - Updated `package.json` `scripts.lint` to `"tsc -b --noEmit"`.

### 1.3 Strictness Flags, Unguarded Indexing, `exactOptionalPropertyTypes`, and Dead Imports
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/types/game.ts`, `/src/types/entities.ts`, `/src/types/level.ts`, `/src/data/controls.ts`, `/src/data/weapons.ts`, `/src/entities/enemies.ts`, `/src/entities/player.ts`, `/src/entities/projectiles.ts`, `/src/engine/collision.ts`, `/src/engine/rules.ts`, `/src/engine/simulation.ts`, `/src/engine/sprites.ts`, `/src/engine/worldRenderer.ts`, `/src/ui/CanvasHud.ts`, `/src/engine/rules.test.ts`
- **Resolution:**
  - Enabled `"noUnusedLocals": true`, `"noUnusedParameters": true`, `"noImplicitReturns": true`, `"noUncheckedIndexedAccess": true`, and `"exactOptionalPropertyTypes": true` across all TS projects.
  - Removed unused imports (`getWeaponStat` and `INTERNAL_HEIGHT` in `simulation.ts`, `TILE_SIZE` in `enemies.ts`).
  - Added explicit `| undefined` unions on optional properties assigned dynamically (`EnemyEntity`, `PickupEntity`, `StageConfig`, `TriggerSpawn`, `SetPieceZone`, `PlayerBindingDisplay`, and `spawnEnemy` options).
  - Narrowed tuple/array indexing cleanly (`getWeaponStat` in `data/weapons.ts`, `players[0]`/`players[1]` guards in `simulation.ts`, `weapons[activeWeaponIndex]` in `player.ts`, `stage.parallax` and palette lookups in `worldRenderer.ts`/`projectiles.ts`, and `rules.test.ts`).

### 1.4 Vite 8 ESM `__dirname` Deprecation & Dead ESLint Suppression
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/vite.config.ts`, `/src/ui/ArcadeShell.tsx`
- **Resolution:** Replaced CJS `__dirname` in `/vite.config.ts` with ESM-native `import.meta.dirname` (zero deprecation warnings during `npx vite build`), and removed the dead `eslint-disable-next-line react-hooks/exhaustive-deps` comment from `/src/ui/ArcadeShell.tsx`.

---

## Section 2 — React Architecture, Lifecycle & State Management Fixes

### 2.1 Attract-Mode Keyboard Start Race Condition
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/ui/ArcadeShell.tsx`, `/src/engine/simulation.ts`
- **Resolution:** Guarded the global `Enter`/`Space` launch listener in `ArcadeShell.tsx` with `!hud.attractMode` (included in effect dependencies), and updated `GameSimulation.fixedUpdate()` to also treat `p1In.grenadeJustPressed` as an attract-mode exit trigger. Pressing `Enter`, `Space`, Shoot, or Jump during the attract demo now exits cleanly to the `TITLE` menu rather than racing into Stage 1.

### 2.2 Attract-Mode Click Soft-Lock
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/engine/simulation.ts`
- **Resolution:** Updated `GameSimulation.setScreen()` to unconditionally clear `this.attractMode = false` whenever transitioning to any screen other than `'PLAYING'` or `'STAGE_INTRO'`. Clicking `"INSERT COIN / PRESS START"` during attract mode now opens `'MODE_SELECT'` cleanly.
- **Automated Coverage:** Verified in `/src/engine/simulation.test.ts` (`attract mode clears cleanly on menu navigation and campaignRunId increments per run`).

### 2.3 High-Score Cache Desync & Leaked `scoreSaved` State Across Runs
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/types/game.ts`, `/src/engine/simulation.ts`, `/src/ui/ArcadeShell.tsx`, `/src/ui/Menus.tsx`
- **Resolution:**
  - Added `campaignRunId: number` to `HudSnapshot`, incremented in `GameSimulation.startNewCampaign()`.
  - Updated `handleSubmitHighScore` in `ArcadeShell.tsx` to record `hud.p1.hero` (staying synced with `?autostart=1` runs) and call `simRef.current?.refreshCachedHighScores()` immediately after saving to `localStorage`.
  - Extracted high-score entry into a dedicated `<HighScoreSubmission key={hud.campaignRunId} ... />` component in `Menus.tsx` so `scoreSaved` resets cleanly on every new campaign regardless of which navigation button ended the prior run.
- **Automated Coverage:** `campaignRunId` incrementation verified in `/src/engine/simulation.test.ts`.

### 2.4 Stale Effect Closure, `<StrictMode>`, Cleanup Lifecycle, and Unvalidated `localStorage` Reads
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/main.tsx`, `/src/ui/ArcadeShell.tsx`, `/src/engine/rules.ts`, `/src/engine/simulation.ts`
- **Resolution:**
  - Wrapped `<App />` in `<StrictMode>` inside `/src/main.tsx`.
  - Added `GameSimulation.destroy()` (stops Web Audio music scheduler and clears all `ObjectPool` buffers) and called it in `ArcadeShell.tsx` effect teardown alongside `loop.stop()` and `input.detach()`.
  - Captured initial boot settings cleanly in `initialSettingsRef` instead of suppressing hook lint warnings.
  - Added `parseHighScores(raw)` in `rules.ts` (used by both `ArcadeShell.tsx` and `GameSimulation.refreshCachedHighScores()`) alongside `normalizeSettings(raw)` so malformed/corrupted `localStorage` data safely falls back to valid typed defaults.
- **Automated Coverage:** `parseHighScores` malformed-data tests in `/src/engine/rules.test.ts` (`100%` pass) and `normalizeSettings` tests in `/src/data/controls.test.ts`.

### 2.5 Unnecessary 10Hz Menu Reconciliation, Unstable List Keys, and Narrow-Viewport Overflow
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/ui/ArcadeShell.tsx`, `/src/ui/Menus.tsx`
- **Resolution:**
  - Conditionally mount `<Menus />` in `ArcadeShell.tsx` only when `showMenus` is `true` (`hud.attractMode || (hud.screen !== 'PLAYING' && hud.screen !== 'STAGE_INTRO')`), wrapped `Menus` in `React.memo`, and stabilized `handleSelectHeroes` via `useCallback`.
  - Updated viewport scaling in `ArcadeShell.tsx` so viewports `>= 384×216` still use crisp integer scaling (`Math.floor`), while narrower viewports use proportional scaling (`Math.max(0.5, fitScale)`) instead of overflowing/clipping.
  - Replaced array-index list keys in `Menus.tsx` with stable composite identifiers (`${r.x}-${r.y}` and `${entry.date}-${entry.initials}-${entry.score}-${idx}`).

---

## Section 3 — Gameplay, Combat & Simulation State-Machine Fixes

### 3.1 Piercing Weapons (`WIDOWMAKER`, `ARC_LANCE`) Boss Multi-Hit Deduplication
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/engine/simulation.ts`
- **Resolution:** Assigned reserved negative target UIDs (`BOSS_CORE_UID = -1` and `partUid = -100 - partIdx`) inside `resolveCombatCollisions()` and checked/recorded them in `b.hitUids`, matching enemy hit deduplication so each piercing shot hits the boss core and each destructible part at most once. Also ensured `triggerBossDefeat()` calls `this.pushHud(true)` so score and boss defeat sync immediately.
- **Automated Coverage:** Verified in `/src/engine/simulation.test.ts` (`piercing RAIL projectile hits boss core and each boss part at most once`).

### 3.2 Grenade Double-Damage, Missing Boss-Part Splash, and Boss Score Consistency
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/engine/simulation.ts`
- **Resolution:**
  - Skipped redundant direct `damageEnemy` / `damageBossPart` / `damageBossCore` calls when `b.kind === 'GRENADE'`, letting `handleExplosiveDetonation(b)` apply single uniform splash damage across grunts, destructible crates (`tile === 7`), boss parts (`damageBossPart`), and boss core (`damageBossCore`).
  - Unified defeat rewards via shared `triggerBossDefeat(boss, shooter)` using `BOSS_CONFIGS[boss.id].scoreValue` rather than hardcoded `5000`, preserving hit-stop, screen shake, score multiplier, and floating text for both bullet and grenade kills.
- **Automated Coverage:** Verified in `/src/engine/simulation.test.ts` (`grenade explosion deals single damage on direct hit and awards BOSS_CONFIGS.scoreValue on defeat`).

### 3.3 Shield Trooper Flanking Window & Overhead Bypass
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/entities/enemies.ts`, `/src/engine/simulation.ts`
- **Resolution:** Added a `45`-frame facing-commitment window (suppressed during telegraphs) for `SHIELD_TROOPER` in `enemies.ts` instead of instantaneous 60Hz turning, and widened shield overhead/downward-angle bypass in `simulation.ts` (`b.vy > 0.3 || b.y < e.y + 7`).

### 3.4 Eliminated Co-op Teammate Resurrection Across Stages
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/engine/simulation.ts`
- **Resolution:** Guarded `setupStage()` so players with `pl.lives <= 0` remain `pl.dead = true` across stage transitions until revived via `CONTINUE` credit.
- **Automated Coverage:** Verified in `/src/engine/simulation.test.ts` (`0-lives co-op teammate stays dead across advanceNextStage()`).

### 3.5 Stage 5 Final Escape Collapse Respawn Safety, Shuttle Proximity & Camera Y
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/types/level.ts`, `/src/data/levels.ts`, `/src/entities/player.ts`, `/src/engine/simulation.ts`, `/src/engine/worldRenderer.ts`
- **Resolution:**
  - Added `safeRespawnY` parameter to `updatePlayer()`, computed during Stage 5 collapse as `Math.max(40, Math.min(stage.bossFloorY - 96, this.escapeCollapseY - 48))` so dead players never respawn inside the rising hazard.
  - Defined `shuttleX: 3424` on `ESCAPE_SHAFT` in `levels.ts`, consumed by both `worldRenderer.ts` and `simulation.ts` (`Math.abs(playerCenterX - shuttleCenterX) <= 36` alongside `pl.y <= 56`).
  - Updated camera Y tracking during `escapeActive` to follow the highest surviving climber (`Math.min`) rather than averaging climbers downward.
- **Automated Coverage:** Verified in `/src/engine/simulation.test.ts` (`Stage 5 escape respawn keeps dead player safely above rising collapse and requires shuttle proximity`).

### 3.6 Boss Facing-Aware Part Mirroring, Attack Origins & Kestrel Arena Clamping
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/entities/bosses.ts`, `/src/engine/simulation.ts`
- **Resolution:** Exported `getBossPartRect(boss, part)` in `bosses.ts` (mirroring `part.offsetX` when `b.facing === 1`), wired it into both `simulation.ts` collision/grenade checks and `bosses.ts` rendering, mirrored `ISHIKAWA`'s acid/canopy attack spawn X by `b.facing`, clamped `KESTREL` `DIVE` horizontal travel strictly inside `[b.arenaLeft + 16, b.arenaRight - b.width - 16]`, and flipped boss pixel sprites by facing.
- **Automated Coverage:** Verified in `/src/engine/simulation.test.ts` (`getBossPartRect mirrors part offset when boss flips facing right`).

### 3.7 Tilemap Collision Early `break` Masking Hazards & Post-Wall Conveyor Clipping
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/engine/collision.ts`, `/src/entities/player.ts`
- **Resolution:** Removed the early `break` inside `resolveVerticalTileCollision()` so all tiles across `[leftTile..rightTile]` are inspected for adjacent hazards (`tile === 5`), solids, and conveyors. Applied `vertRes.conveyorPush` through `resolveHorizontalTileCollision()` in `player.ts` so conveyors cannot embed players into adjacent walls.
- **Automated Coverage:** Verified in `/src/engine/collision.test.ts` (`adjacent hazard tile is never masked by solid ground tile, and tile 7 crate is solid`).

### 3.8 Input Blur Ghosting, Widowmaker Cooldown Charge Leak, `readGamepad` Naming & P2 Prompts
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/engine/input.ts`, `/src/entities/player.ts`, `/src/ui/CanvasHud.ts`, `/src/ui/Menus.tsx`
- **Resolution:**
  - Cleared `prevP1`, `prevP2`, and `prevEscapeOrP` inside both `handleBlur()` and `clearAll()`, and attached `pointerdown` to reset idle timer in `InputManager`.
  - Renamed intermediate `readGamepad()` held flags from `*JustPressed` to `shoot`, `grenade`, `switchWeapon`, `start`.
  - Restricted Widowmaker `chargeFrames` accumulation in `player.ts` to `p.fireCooldown === 0` so shots cannot auto-charge while on cooldown and misfire unexpectedly.
  - Updated `CanvasHud.ts` P2 co-op banner (`P2 PRESS [${p2JoinHint}]`) and `Menus.tsx` to display the exact active P2 join keys (`Num Enter / \`).

---

## Section 4 — Rendering, Audio & Performance Fixes

### 4.1 Elimination of 60Hz `render()` Heap Allocations
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/engine/simulation.ts`, `/src/engine/worldRenderer.ts`
- **Resolution:**
  - Replaced per-frame `this.buildHudSnapshot()` calls inside `GameSimulation.render()` with an in-place mutated `this.canvasHudCache` object (`populateCanvasHudCache()`), reserving immutable cloning strictly for React `10Hz` / event-driven `pushHud()` calls.
  - Cached sky `CanvasGradient` instances per `(CanvasRenderingContext2D, stageKey)` using a `WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>>` in `worldRenderer.ts`.

### 4.2 Subpixel Canvas Primitive Rounding
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/engine/worldRenderer.ts`, `/src/entities/enemies.ts`, `/src/entities/projectiles.ts`, `/src/entities/pickups.ts`, `/src/entities/player.ts`, `/src/ui/CanvasHud.ts`
- **Resolution:** Wrapped dynamic particle, flame patch, muzzle flash, rotor, low-gravity band, rain/snow/ash weather, pickup label, and HUD text positions in `Math.round(...)` / `Math.floor(...)` to eliminate subpixel anti-aliasing blur on the `384×216` canvas.

### 4.3 Web Audio Lookahead Scheduler, Timeline SFX & Node Cleanup
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/engine/audio.ts`
- **Resolution:**
  - Added `startDelaySec` support to `playTone()` and attached `osc.onended` handlers to disconnect finished `OscillatorNode` and `GainNode` nodes cleanly.
  - Replaced untracked `setTimeout` chains in `playPickup`, `playBossSiren`, and `playStageClear` with sample-accurate `ctx.currentTime + delay` scheduling.
  - Replaced `setInterval` tempo playback in `startMusic()` with a `ctx.currentTime` lookahead scheduler (`nextNoteTime`, 25ms pump scheduling ahead 100ms), tightened `NOTE_FREQ` with `as const`, and guarded `window` checks for headless Node unit tests.

### 4.4 Fixed-Timestep Loop Interpolation Factor & Accumulator Drain Clamp
- **Status:** **FIXED & VERIFIED**
- **Files Modified:** `/src/engine/loop.ts`
- **Resolution:** Passed `alpha = this.accumulator / FIXED_DT` to `onRender(alpha)` and reset residual `this.accumulator = 0` whenever the `steps === 4` spiral-of-death guard triggers so frame spikes cannot cause catch-up bursts.

---

## Section 5 — Stub Wiring, Missing Content & UX Refinements

| Item from Audit | Status | Implementation Summary | Verification |
| :--- | :--- | :--- | :--- |
| **Destructible Tile `7` Crates** | **IMPLEMENTED** | Added crate rendering (`tile === 7`) with accent trim in `worldRenderer.ts`, bullet & grenade tile-`7` destruction (`onTileDestroyed` -> debris + `MEDAL`/`GRENADE` drop) in `projectiles.ts` & `simulation.ts`, and placed crates across Stages 1–5 in `levels.ts`. | `collision.test.ts`, `simulation.test.ts` |
| **`verticalClimbSection` Usage** | **IMPLEMENTED** | Wired `stage.verticalClimbSection` inside `Camera.update()` (`camera.ts`) to restrain horizontal camera drift while players climb vertical shafts (e.g., Stage 3). | `tsc -b`, `levels.test.ts` |
| **Enemy `patrolMinX`/`patrolMaxX`, Turret Wall Attachment & Spawn Alignment** | **IMPLEMENTED** | Enforced `[e.patrolMinX, e.patrolMaxX]` patrol turnaround for `RIFLEMAN` and `SHIELD_TROOPER`, oriented `TURRET_NEST` sprites (`CEILING` vertical flip, `WALL_LEFT` / `WALL_RIGHT` rotation) & muzzle angles, populated patrol ranges & fixed `s1_t1`/`s1_t2` ceiling coordinates (`y: 102`) in `levels.ts`, incremented `animFrame`. | Visual check, `tsc -b` |
| **Dead `onDropLoot` Parameter** | **PRUNED** | Removed unused `onDropLoot` callback parameter from `updateEnemies()` (`enemies.ts`) and its empty closure in `simulation.ts`. | `tsc -b --noEmit` |
| **`MEDAL` Pickup Branch** | **IMPLEMENTED** | Added `else if (pk.kind === 'MEDAL')` in `GameSimulation.handlePickupCollect()` awarding `+500` base points scaled by combo & difficulty + pickup chime + floating `+PTS`. | `simulation.test.ts` |
| **Vega Unique Sprites & Boss-Defeat Victory Pose** | **IMPLEMENTED** | Authored distinct `VEGA_JUMP`, `VEGA_CROUCH`, `VEGA_SLIDE`, `VEGA_DEAD`, and `VEGA_VICTORY` pixel-art grids in `data/sprites.ts` (preserving shaved head `H`, cyan visor `A`, cybernetic arm `M`) and triggered `VICTORY` pose in `player.ts` (`bossDefeatedVictory`) upon boss defeat. | Visual / `tsc -b` |
| **Procedural Mini-Boss & Boss Pixel Grids (`drawCustomGrid`)** | **IMPLEMENTED** | Defined `MINI_BOSS_GRIDS` (3 mini-bosses) and `BOSS_GRIDS` (all 5 bosses including 3 Seventh Sun phases) in `data/sprites.ts`; rendered via `spriteBank.drawCustomGrid()` in `enemies.ts` and `bosses.ts`; pruned dead `getHeroPortraitCanvas`. | Visual / `tsc -b` |
| **Unused Fields (`WeaponConfig` flags, `homingTargetUid`, `StagePalette.accent`, `spawnY`)** | **IMPLEMENTED** | Routed projectile creation via `isChargeWeapon`, `isBeam`, `isRicochet`, `isHoming`, `isFlame` in `player.ts`; cached `homingTargetUid` lock-on in `projectiles.ts`; applied `stage.palette.accent` trim to platforms/crates in `worldRenderer.ts`; added explicit `spawnY` to `StageConfig` across all 5 stages. | `tsc -b`, `levels.test.ts`, Playwright |
| **Controls & Guide Modal UX Fixes (Playwright Audit)** | **FIXED & VERIFIED** | Compacted spacing/padding in `Menus.tsx` `CONTROLS & FIELD MANUAL` so the entire modal—including `GAMEPAD` banner and `DONE` footer button—fits comfortably inside the `1152×648` desktop stage without clipping, and extended `controlsReturnScreen` in `ArcadeShell.tsx` to preserve `'OPTIONS'` (`BACK TO OPTIONS`) vs `'PAUSED'` (`BACK TO PAUSE`) vs `'TITLE'` (`DONE`). | Playwright `1440×900` DOM & PNG audit |

### Platform Environment Retention Note
Three pre-existing configuration artifacts flagged in the Section 5 table were intentionally **preserved** to satisfy AI Studio container & runtime constraints:
1. `/metadata.json` preserves `"majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]`.
2. `/vite.config.ts` preserves the `copy-unbundled-src-assets` Rollup plugin (updated to use `import.meta.dirname` cleanly).
3. `/package.json` preserves pre-installed platform packages (`@google/genai`, `express`, `dotenv`, `lucide-react`, `motion`, `@types/express`) without unrequested dependency pruning.
