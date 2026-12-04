# Audit Report — Arcanum 2046

> **Audit Mode**: Strict Read-Only Hackathon Jury & Senior Engineering Audit  
> **Scope Audited**: Codebase (`src/`, `server/`, `api/`, `content/`, `public/`, `tests/`, root configs), `tsc --noEmit`, `vitest run` (9 files / 51 tests), `vite build`, and HTTP API probes on `localhost:5173`.  
> **Not Run / Unverified Live**: Interactive Chrome DevTools click-through and Lighthouse (`a11y`/`perf`) could not attach (`DevToolsActivePort` missing; `lighthouse` binary not installed). Live Anthropic LLM responses (`mode: "llm"`) are unverified because `ANTHROPIC_API_KEY` is unset (`/api/health` returned `mode: "mock"`).

---

## 1. Executive Summary

Arcanum 2046 delivers strong core museum data (5 rooms, 35 exhibits across 2006–2046 with 3 reading levels and `altText`), deterministic-first **Roue du Destin** physics (`weightedPick` + `wheelPhysics.ts`), solid Zod-validated AI mocks, and 51 passing Vitest/axe tests (with contrast rules disabled in `jsdom`). However, late-stage additions created severe hackathon vulnerabilities: the global background image and wand cursor use **uncredited copyrighted/franchise-reminiscent photos** (`arcanum-castle-bg.jpg`, `custom-wand.png`) while `CREDITS.md` claims zero franchise raster art; six added NEXUS casino games (`/casino`, `/blackjack`, `/sorts`, `/poker`, `/dice`, `/baccarat`) operate as a **disconnected standalone casino corner**; and `/api/auth/*` + `/api/casino/*` routes are missing from `vercel.json` / `netlify.toml` and suffer from guest/server wallet split-brain. Accessibility toggles (`Atkinson`, TTS, `FR/EN`, `reducedMotion`) are rich, yet **real contrast over translucent glass on the starry photo**, modal focus-trapping, and live mobile/screen-reader flows remain unverified. Without cleaning up IP assets, deployment routing, and standalone-casino isolation, strong engineering work risks heavy judge deductions.

### Estimated Grading Scorecard (Out of 10)

| Criterion | Score | One-Line Justification |
|---|---|---|
| **Relevance** | **7.5 / 10** | Covers 2006–2046 optimistic museum with 5 rooms, 35 exhibits, guided tour, and temporary room, though real vs fiction separation needs clarity in list cards. |
| **Integration** | **6.0 / 10** | Core 3 games (`WheelPage`, `CardsPage`, `BluffPage`) link tightly to museum discovery/spending, but the 6 NEXUS games (`/casino`, `/blackjack`, `/poker`, `/dice`, `/baccarat`, `/sorts`) ignore exhibits completely. |
| **Casino Mechanic** | **8.0 / 10** | Genuine pre-decided `weightedPick` + rAF physics on Destiny Wheel, transparent odds bars, Lunas museum unlocks, boosters, bluff tells, safety floor, and break nudges—dragged down by standalone Vegas tables. |
| **AI Component** | **7.0 / 10** | Useful Oracle personalization, Zod schemas, server-only key handling, caching, and offline mocks; however `OraclePage` hardcodes `a11yNeed: 'none'` and live Claude mode is unverified without API key. |
| **Experience Quality (UX)** | **6.5 / 10** | Fast 3-click `/` → `/oracle` → `/visiter` onboarding and concise Easy mode, undermined by duplicate top+bottom navbars, wallet split-brain on `/profil`, and unverified contrast over translucent photo cards. |
| **Technical Quality** | **7.0 / 10** | Clean separation of pure engines (`destinyWheel.ts`, `probability.ts`, `economy.ts`), `tsc` clean, 51/51 tests green; offset by `661 kB`/`753 kB` bundles, dead files (`HomeCastleWebGL.tsx`, `roulette.ts`, `blackjack.ts`), and test `act(...)` warnings. |
| **Bonus Casino** | **8.0 / 10** | High thematic extras: 3D/custom wand + trail, 3 mascots, themed 404 Chrono-Rift, Konami & `Alt+L` & 7-click owl secrets, speed-scaled peg audio, and unlockable avatars/themes. |
| **Bonus Demo** | **5.5 / 10** | Runs locally via `npm run dev` (once port `3001` conflict is cleared), but `vercel.json`/`netlify.toml` break `/api/auth/*` & `/api/casino/*`, README lacks screenshots and matches old UI, and live URL is absent. |

---

## 2. Requirement Checklist

| Requirement | Status | Evidence | Fix Needed |
|---|---|---|---|
| **A.1** Museum 2006–2046 by 2046 travelers | **Done** | `content/exhibits.json` (`35` exhibits, years `2006`–`2046`), `content/rooms.json` (`5` rooms) | Keep narrative framing consistent in `/jouer` & `/casino`. |
| **A.2** Guided tours, themed rooms, quirky collections, temp room | **Done** | `GuidedTourPage.tsx`, `RoomPage.tsx`, `EphemeralRoomPage.tsx` (daily seed + AI exhibit), `CardsPage.tsx` (`42` cards) | Add quick cross-link to `/ephemeres` from `VisitPage` / bottom bar. |
| **A.3** Open & accessible to widest audience | **Partial** | `A11yDrawer.tsx`, `useApplyA11y.ts`, `axe-core` passes (`'color-contrast': { enabled: false }`) | Verify real WCAG contrast over photo scrim, add dialog focus trap, run Lighthouse. |
| **A.4** Harry-Potter spirit, **original assets only** | **Missing / Broken** | `public/images/arcanum-castle-bg.jpg` shows `"H"` Hogwarts crest, Snitch, owl; `public/images/custom-wand.png` is uncredited photo; `HouseCrests.tsx` & `ArcanumIcons.tsx` are original | Replace `arcanum-castle-bg.jpg` & `custom-wand.png` with 100% original / properly licensed assets & list in `CREDITS.md`. |
| **B.1** Challenge feature integrated in main project | **Partial** | `WheelPage`, `CardsPage`, `BluffPage` loop directly with `ExhibitPage` & `VisitPage`; `/casino` + 6 sub-games stand alone | Link `/sorts` back to unseen exhibit riddles & tie `/casino` tables to museum unlocks/exhibits. |
| **B.2–B.3** Added value + non-corner casino mechanic | **Partial** | `SlotMachinePage.tsx` (`5×3` slots) & `PokerPage`/`DicePage`/`BaccaratPage` act as pure casino games in `/casino` | Re-anchor slot/table rewards to museum collections or restrict standalone casino corner. |
| **B.4** Intelligent AI (useful, not decorative) | **Partial** | `server/adapter.ts`, `OraclePage.tsx`, `fetchSimpleExplain`, `fetchBluffChallenge`, `EphemeralRoomPage` (`mock` verified live) | Expose `a11yNeed` choice in `/oracle` and verify with live `ANTHROPIC_API_KEY`. |
| **B.5** Virtual Lunas only, zero real money | **Done** | `Layout.tsx:159` banner (`Jetons virtuels uniquement`), `SalonFortunesPage.tsx`, `WheelPage`, `useMuseumStore` | Audit server `transactions` text for clarity; all wording checked is virtual Lunas. |
| **D.1** First game ≤ 10s & ≤ 3 clicks, word budgets | **Done** | `tests/simplification.test.tsx` (6 tests passing: `/`, `/oracle`, `/jouer`, `/roue` Easy, `/cartes` Easy, `/bluff` Easy, `/lost` 404) | Enforce strict ≤12-word instruction cap across Expert & new `/casino` routes. |
| **D.2** Real spinning wheel physics & fair odds first | **Done** | `src/lib/destinyWheel.ts` (`weightedPick` + `angleToSegment`), `src/lib/wheelPhysics.ts`, `DestinyWheel.tsx`, `EuropeanWheelAnimated.tsx` | Document drag-to-spin discoverability cleanly inside GhostTutorial. |
| **D.3** Wand cursor + particles, 3D mascots, page BGs + fallbacks | **Partial** | `WandCanvas.tsx`, `MascotDock.tsx`, `SceneBackground.tsx`, `useApplyA11y.ts` | `SceneBackground` photo hides `HomeCastleWebGL` permanently in dark mode; fix `HomeCastleWebGL` dead branch & photo contrast. |
| **D.4** Simple 4-icon navigation bar | **Partial** | `Layout.tsx:291` `.bottom-nav-bar` (4 items) vs `Layout.tsx:189` `.nav-pill-bar` (6 extra links on desktop) | Unify or clearly distinguish primary 4-icon bar vs desktop shortcuts without visual clutter. |
| **Content** Speculative fiction clearly labeled | **Partial** | `ExhibitPage.tsx:185` shows badge; `content/exhibits.json` has `0` explicit fiction schema fields and `VisitPage.tsx` flip cards omit fiction badge | Add `isSpeculative` flag in `exhibits.json` & show subtle badge on `VisitPage` / `RoomPage` for `year > 2026`. |
| **Legal / Delivery** `CREDITS.md`, `README.md`, `.env.example`, deploy | **Partial** | `CREDITS.md`, `.env.example`, `DEMO_SCRIPT.md`, `vercel.json`, `netlify.toml`, `README.md` exist | Fix `vercel.json`/`netlify.toml` for `/api/auth` & `/api/casino`, add `AUTH_SECRET` to `.env.example`, add screenshots to `README.md`. |
| **Checks** `tsc`, `vitest`, `build`, `axe-core`, Lighthouse | **Partial** | `tsc`: `0` errors; `vitest`: `9/9` files (`51/51` tests); `vite build`: `0` exit (`dist/` built) | Interactive browser click-through & Lighthouse `a11y`/`perf` **Unverified** (no remote-debug Chrome / `lighthouse` CLI). |

---

## 3. GAP LIST

| ID | Category | Priority | Impact on Score | Effort | Files Likely Involved | Concrete Fix |
|---|---|---|---|---|---|---|
| **G-01** | Legal | **MUST** | Relevance, Bonus Casino, Disqualification risk | M | `public/images/arcanum-castle-bg.jpg`, `public/images/custom-wand.png`, `CREDITS.md`, `SceneBackground.tsx` | Replace the `"H"`-crest castle photo and uploaded wand photo with original/CC0 artwork (or restore procedural `HomeCastleWebGL.tsx` + procedural wand), and document every raster asset in `CREDITS.md`. |
| **G-02** | Integration | **MUST** | Integration, Casino Mechanic | M | `src/pages/SalonFortunesPage.tsx`, `src/features/games/SlotMachinePage.tsx`, `BlackjackPage.tsx`, `PokerPage.tsx`, `DicePage.tsx`, `BaccaratPage.tsx` | Reconnect NEXUS games to museum knowledge: trigger exhibit riddles/card drops from wins, unlock high-roller tables via visited wings, and replace pure Vegas copy with museum-stakes framing. |
| **G-03** | Delivery | **MUST** | Bonus Demo, Technical | M | `vercel.json`, `netlify.toml`, `api/`, `server/index.ts` | Add serverless handlers (or Docker/Railway Node deploy guide) for `/api/auth/*` and `/api/casino/*`; fix `netlify.toml` so `/api/*` is not rewritten to `index.html`. |
| **G-04** | Technical | **MUST** | Technical, AI | M | `server/auth.ts`, `server/casinoRoutes.ts`, `server/db.ts`, `.env.example`, `tests/` | Require `AUTH_SECRET` in env (add to `.env.example`), move `verifycheck01` out of `server/data/casino-db.json`, add Express `casinoRoutes` HTTP integration tests, and guard `PORT 3001` cleanly. |
| **G-05** | A11y | **MUST** | Experience Quality, Challenge brief | M | `src/styles/tokens.css`, `src/styles/global.css`, `src/features/a11y/A11yDrawer.tsx`, `tests/a11y.test.tsx` | Verify WCAG 2.2 AA (`>= 4.5:1`) contrast on translucent glass panels over `arcanum-castle-bg.jpg`, implement a proper focus trap in `A11yDrawer` modal, and run real Chromium Lighthouse (`>=95` a11y, `>=80` perf). |
| **G-06** | AI | **MUST** | AI Component, Integration | S | `src/features/oracle/OraclePage.tsx`, `.env` | Expose an accessible 1-tap `a11yNeed` preset option (or adaptive preset toggle) in `/oracle` instead of hardcoding `'none'`, and verify live `ANTHROPIC_API_KEY` calls (`mode: "llm"`) end-to-end. |
| **G-07** | UX | **MUST** | Casino Mechanic, Integration, UX | M | `src/store/useMuseumStore.ts`, `src/lib/casinoApi.ts`, `src/pages/ProfilePage.tsx`, `server/casinoRoutes.ts` | Unify guest local Zustand `lunas` (`25` initial) with server `lunas` (`100` initial) so museum earnings (`+10`/`+15`) sync to the profile wallet instead of being overwritten by `syncServerBalance()`. |
| **G-08** | Content | **MUST** | Relevance, Content | S | `content/exhibits.json`, `src/features/museum/VisitPage.tsx`, `src/features/museum/RoomPage.tsx`, `GuidedTourPage.tsx` | Add explicit `isSpeculative: true` (`year > 2026`) in `exhibits.json` and surface a `"2046 Fiction"` vs `"2006–2026 Archive"` badge on `VisitPage` and `RoomPage` cards. |
| **G-09** | UX | **MUST** | Experience Quality, Design goals | S | `src/components/Layout.tsx`, `src/styles/global.css` | Remove the duplicate desktop `.nav-pill-bar` (or consolidate into the 4-icon bar design) and add 3-step `GhostTutorial` hints to `BlackjackPage`, `SlotMachinePage`, `PokerPage`, `DicePage`, `BaccaratPage`. |
| **G-10** | Technical | **MUST** | Technical, Performance | M | `vite.config.ts`, `src/features/scenes/SceneBackground.tsx`, `src/lib/roulette.ts`, `src/lib/blackjack.ts` | Split vendor/Drei/R3F chunks via `manualChunks` (`index.js` is `661 kB`), remove or toggle-enable dead `HomeCastleWebGL.tsx`, and retire unused `lib/roulette.ts` / `lib/blackjack.ts` after migrating `tests/games.test.ts`. |
| **G-11** | Delivery | **SHOULD** | Bonus Demo | S | `README.md`, `DEMO_SCRIPT.md` | Add real screenshots to `README.md`, fix `WandCanvas` ("3D LatheGeometry" claim is stale vs `custom-wand.png` 2D canvas), and update `DEMO_SCRIPT.md` to match Destiny Wheel & `/casino`. |
| **G-12** | A11y | **SHOULD** | UX, A11y | S | `src/features/bluff/BluffPage.tsx`, `src/features/games/*`, `tests/webgl_fallbacks.test.tsx` | Localize hardcoded `"Curator"` label (`BluffPage.tsx:145`), wrap async effects in `ProfilePage`/`MascotDock` cleanly to remove test `act(...)` warnings, and add `aria-live` polish on `CardsPage`. |
| **G-13** | UX | **SHOULD** | UX (9-year-old persona) | S | `src/features/wheel/WheelPage.tsx` | In Mode Facile, let museum discovery spins work freely (or grant automatic `+5` floor before deducting, avoiding dead states if user spends Lunas down to `<5`). |
| **G-14** | A11y / i18n | **COULD** | Relevance, Bonus | M | `src/features/a11y/i18n.ts`, `src/features/a11y/A11yDrawer.tsx`, `content/*.json` | Add optional 3rd language (`AR` with RTL support) if targeting international/multilingual bonus points. |

---

## 4. Bugs Found (With Reproduction Steps)

1. **`npm run dev` crashes API process with `EADDRINUSE: :::3001` if prior backend exists**
   - *Repro*: Run `npm run dev` while port `3001` is held (`task-640.log:15`).
   - *Impact*: `[API]` terminates immediately (`tsx watch` exits/errors) while `[WEB]` continues proxying `/api` to whatever older process owns `:3001`.
2. **Wallet overwrite & museum-vs-server desync on `/profil` login**
   - *Repro*: Earn `40` Lunas on `/visiter` or `/oracle` → navigate to `/profil` → register or log in → play Roulette (`0–36`) or Blackjack.
   - *Result*: `casinoApi.ts:49` (`syncServerBalance`) overwrites local Zustand `lunas` with server `100` (or previous server balance), discarding locally earned museum/quiz Lunas, and subsequent museum visits do not credit the authenticated server DB (`server/data/casino-db.json`).
3. **High-contrast transparency weakens readability over bright castle regions**
   - *Repro*: Open `Alt + A` → enable **Contraste élevé (AAA)** (`[data-contrast="high"]`) → navigate to `/visiter` or `/roue`.
   - *Result*: `tokens.css:101-105` sets `--bg-surface: rgba(8, 10, 18, 0.58)` and `global.css:895` sets `.scene-scrim` to `rgba(5, 8, 18, 0.36)`, letting bright candle/planet highlights from `arcanum-castle-bg.jpg` bleed directly behind AAA text instead of solid `#000000` high-contrast surfaces.
4. **Hardcoded `a11yNeed: 'none'` blocks Oracle accessibility personalization**
   - *Repro*: Complete the 3-step quiz on `/oracle` picking `"J’observe"` (`extra-clear`).
   - *Result*: `OraclePage.tsx:29` never exposes `dyslexia-large`, `high-contrast`, or `calm-motion`; `mockOracleProfile` only alters `readingLevel` (`falc`/`child`/`standard`), while `dyslexiaFont` / `contrast` / `reducedMotion` always stay `false`/`default`.
5. **Dual-router deployment breakage (`vercel.json` / `netlify.toml`)**
   - *Repro*: Deploy `dist/` + `api/` to Vercel or Netlify and visit `/profil`, `/blackjack`, `/roue` (Expert `0–36`), `/sorts`, `/dice`, `/baccarat`.
   - *Result*: `/api/auth/*` and `/api/casino/*` return `404` (Vercel) or `200 text/html` (Netlify SPA rewrite), causing JSON parse failure in `casinoApi.ts:60` (`resp.json()`) when logging in or registering.
6. **Stale test user data persisted in `server/data/casino-db.json`**
   - *Repro*: Inspect `GET /api/casino/leaderboard` (`server/data/casino-db.json`).
   - *Result*: Temporary verification account `verifycheck01` remains in the persistent JSON DB alongside seeded NPCs (`Lyra2046`, `OrionNebula`).
7. **Outdated dead code & Vitest `act(...)` warnings**
   - *Repro*: Run `npm test`.
   - *Result*: `MascotDock.tsx:124` and `ProfilePage.tsx:12` log React `Warning: An update ... inside a test was not wrapped in act(...)`; `HomeCastleWebGL.tsx` is built as a chunk yet never mounts in dark mode (`SceneBackground.tsx:49`).

---

## 5. Quick Wins (< 15 min Each)

1. Remove test user `verifycheck01` from `server/data/casino-db.json` (keep only clean NPC rivals).
2. Add `AUTH_SECRET=` to `.env.example` and add clean `"Curator"` i18n label in `BluffPage.tsx`.
3. Add `"2046 Fiction"` / `"Archive 2006–2026"` badge to `VisitPage.tsx` flip cards using `ex.year > 2026`.
4. Add a concise Focus-Trap helper (`Tab` cycling inside `.drawer-panel`) in `A11yDrawer.tsx`.
5. Update `README.md` (`WandCanvas` description + embed 3–4 local screenshots) and `DEMO_SCRIPT.md` (reflect `DestinyWheel` + `/casino` flow).

---

## 6. Risks for the Demo

1. **Disqualification / Legal Penalty from Franchise Assets**: If CGI or Nuit de l'Info judges inspect `/` or `/visiter`, the Hogwarts `"H"` banner and Golden Snitch inside `arcanum-castle-bg.jpg` (plus `custom-wand.png`) directly contradict the team theme rule (*"no copyrighted assets"*).
2. **Jury Calling This "A Casino in a Corner"**: Clicking **Casino 3D** in the top nav reveals 6 Vegas-style games (`/blackjack`, `/sorts`, `/poker`, `/dice`, `/baccarat`, `/roue 0–36`) that have zero museum artifacts, contradicting CGI Brief warning B.
3. **Contrast / Glare on Projector**: Bright nebula/candle areas behind `rgba(11, 16, 32, 0.44)` translucent cards may make small badges/muted text hard to read on a washed-out jury projector.
4. **Live Server Port / Env Failures**: Starting `npm run dev` when another Node instance already holds port `3001` silently fails the API side unless processes are cleared first.

---

## 7. Recommended Execution Order (Prioritized)

1. **Step 1 — Legal / IP Scrub (`G-01`)**: Replace `arcanum-castle-bg.jpg` and `custom-wand.png` with 100% original procedural/CC0 assets (`HomeCastleWebGL` or original SVG/generated crestless artwork) and update `CREDITS.md` accurately.
2. **Step 2 — Contrast & A11y Polish (`G-05`, `G-09`, `G-12`)**: Restore solid high-contrast surface tokens in `[data-contrast='high']`, raise default card background alpha cleanly for `>= 4.5:1` contrast, add focus-trap to `A11yDrawer.tsx`, and remove duplicate desktop nav clutter.
3. **Step 3 — Re-anchor Casino to Museum (`G-02`, `G-07`)**: Add exhibit unlocks / riddle triggers to NEXUS games (or funnel `/jouer` clearly around the 3 museum-integrated games + Destiny Wheel) and unify local/server Lunas sync.
4. **Step 4 — AI & Fiction Polish (`G-06`, `G-08`)**: Expose `a11yNeed` preset choice in `/oracle`, test live `ANTHROPIC_API_KEY`, and surface `2046 Fiction` tags on `VisitPage` / `RoomPage`.
5. **Step 5 — Deployment, Chunking & Docs (`G-03`, `G-04`, `G-10`, `G-11`)**: Wire `/api/auth` & `/api/casino` for serverless deployment (or remove backend dependency cleanly), split Vite chunks, clean `casino-db.json`, run Chrome Lighthouse (`a11y >= 95`, `perf >= 80`), and update `README.md` + `DEMO_SCRIPT.md`.

---

### Appendix: Persona Walkthrough Notes (Code-Traced; Visual Browser Click-Through Unverified)

- **Persona A — 9-year-old**: Smooth 3-click entry (`/`, `/oracle`, `/visiter`) and bright `DestinyWheel`, but clicking `Casino 3D` opens 6 complex adult tables (`/poker`, `/baccarat`, `/blackjack`, `/sorts`, `/dice`, `/roue 0–36`) with no child onboarding or museum hook.
- **Persona B — Dyslexic Adult**: `Atkinson Hyperlegible`, font slider (`85%–145%`), 3 reading levels, and TTS exist in `A11yDrawer`, but `/oracle` hardcodes `a11yNeed: 'none'` and translucent cards over bright castle spots risk background visual noise.
- **Persona C — Keyboard + Screen-Reader User**: `.skip-link`, single `<h1>`, `aria-live="polite"`, `Alt+A`, and `Tab` wand restore work cleanly, yet `A11yDrawer` lacks a `Tab` focus trap and `axe-core` ran with `color-contrast` disabled.
