# Credits & Open Licenses — Arcanum 2046

All visual assets, 3D geometries, particle textures, mascots, and audio cues in **Arcanum 2046** are either **100% procedurally generated in-repo** or powered by the following permissively licensed open-source libraries and fonts. Zero copyrighted franchise logos, characters, fonts, or raster artwork are used.

| Asset / Library | Author / Source | License | Usage in Project |
|---|---|---|---|
| **Three.js** (`three`, `@types/three`) | Mr.doob & Three.js Contributors (`https://threejs.org/`) | **MIT** | Lazy-loaded WebGL Home castle/portal (`HomeCastleWebGL.tsx`), 3D wizard wand cursor (`WandCanvas.tsx`), 3D mascots (`MascotWebGL.tsx`), instanced coin shower (`JackpotCoinsWebGL.tsx`) |
| **React Three Fiber & Drei** (`@react-three/fiber`, `@react-three/drei`) | Poimandres (`https://docs.pmnd.rs/react-three-fiber`) | **MIT** | Interactive 3D casino hall (`CasinoHall3D.tsx`), 3D European roulette wheel (`RouletteWheel3D.tsx`), 3D dice (`Dice3D.tsx`) |
| **GSAP** (`gsap`) | GreenSock (`https://gsap.com/`) | **Standard "No Charge" GSAP License** | Smooth timeline tweens & casino table visual accents |
| **React & React DOM** | Meta Platforms, Inc. (`https://react.dev/`) | **MIT** | Core UI rendering |
| **React Router** | Remix Software (`https://reactrouter.com/`) | **MIT** | Client-side routing |
| **Framer Motion** | Framer (`https://www.framer.com/motion/`) | **MIT** | Accessible reduced-motion-aware UI transitions |
| **Zustand** | Poimandres (`https://github.com/pmndrs/zustand`) | **MIT** | Persisted state & store |
| **Zod** | Colin McDonnell (`https://zod.dev/`) | **MIT** | Strict LLM & API JSON schema validation |
| **Lucide React** | Lucide Contributors (`https://lucide.dev/`) | **ISC** | Standard UI iconography |
| **Cinzel** | Natanael Gama (`https://fonts.google.com/specimen/Cinzel`) | **SIL OFL 1.1** | Display serif headings |
| **Orbitron** | Matt McInerney (`https://fonts.google.com/specimen/Orbitron`) | **SIL OFL 1.1** | Futuristic 2046 numeric/chip accents |
| **Inter** | Rasmus Andersson (`https://fonts.google.com/specimen/Inter`) | **SIL OFL 1.1** | High-legibility UI body text |
| **Atkinson Hyperlegible** | Braille Institute (`https://fonts.google.com/specimen/Atkinson+Hyperlegible`) | **SIL OFL 1.1** | Dyslexia-friendly & low-vision mode override |
| **Procedural SVG Icons, House Crests & Canvas Textures** | Arcanum 2046 Team | **Original / MIT** | `ArcanumIcons.tsx`, `HouseCrests.tsx`, `Portraits.tsx`, wood-grain & spark `CanvasTexture`s |
| **Web Audio API Procedural SFX** | Arcanum 2046 Team (`src/lib/sfx.ts`) | **Original / MIT** | Synthesized chimes, ticks, card flips & bells (muted by default) |
