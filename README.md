# Arcanum 2046 — Le Musée des Possibles

> **La Nuit de l'Info 2026** · Sujet : *« Un Musée des Réalisations Humaines 2006→2046 »* · Défi Sponsor CGI : *Ergonomie & Accessibilité*

**Arcanum 2046** est un musée-jeu d'anticipation optimiste : **3 clics et moins de 10 secondes** pour commencer à jouer, zéro mur de texte par défaut, et une profondeur complète accessible via **« En savoir plus »** et le **Mode Expert**.

---

## 1. Parcours en 3 Clics (Jeu d'abord, Musée ensuite)

1. **Accueil (`/`)** : grand visuel du château étoilé et **1 bouton principal « Entrer »** (+ langue `FR/EN` et accès `⚙️`).
2. **Oracle-Lite (`/oracle`)** : **3 questions visuelles** par grandes cartes illustrées (`🚀 Espace / 🌱 Nature / 🤖 Robots`, `🔊 J'écoute / 📖 Je lis / 🖼️ J'observe`, `⏱ 2 / 5 / 10 min`) → assignation courte de la Maison et réglage automatique de l'accessibilité.
3. **Jouer & Visiter (`/visiter` · `/jouer`)** : barre inférieure fixe à **4 icônes** (`🏛 Visiter · 🎰 Jouer · 🃏 Mes cartes · ⚙️ Accessibilité`) + bouton **« Où je vais ? »** donnant la meilleure action suivante (texte + voix).

---

## 2. Cartes d'Inventions & Tutoriels « Main Fantôme »

- **35 Œuvres en cartes recto-verso (`/visiter`)** :
  - *Recto* : illustration SVG originale + titre court (≤ 4 mots) + année.
  - *Verso* : 1 phrase claire *« Pourquoi c'est génial »* (≤ 15 mots) + tag icône (`⚡ Énergie`, `🚀 Espace`, `🌿 Nature`, `🧠 IA`, `🚲 Mobilité`, `💧 Eau`) + lecture audio `🔊` + bouton IA **« Explique-moi »** + **« En savoir plus »** (niveaux `Standard / Enfant / FALC` et quiz).
- **Jeux avec Tutoriel 3 étapes (`?`) + Mode Facile / Expert** :
  - **Roulette (`/roue`)** : Mode Facile à 3 choix visuels et bouton **TOURNER** (+ mode **Instant** sans animation) ; Mode Expert avec **Roulette Européenne 3D (0–36)** et mises complètes (`straight`, douzaines, colonnes, rouge/noir, pair/impair).
  - **Mes cartes (`/cartes`)** : gros bouton **OUVRIR (25 L)**, rareté visible par éclat et label, + Main Poker à 5 cartes et atelier cosmétique en Mode Expert.
  - **Bluff (`/bluff`)** : *« Lequel est faux ? »* en 3 boutons directs par défaut, avec bouton **Miser** optionnel (tics du Conservateur IA, Relancer, All-In).
  - **Casino 3D NEXUS 2046 (`/casino` & Mode Expert `/jouer`)** : Hall 3D interactif (`@react-three/fiber` + `drei`), **Blackjack** complet (`/blackjack` : Hit, Stand, Double, Split), **Machines à Sous 5×3** (`/sorts` : 5 lignes, Wilds, Scatters, Auto-Spin), **Texas Hold'em Poker** (`/poker` : 3 stratégies IA), **Dés 3D** (`/dice`), **Baccarat** (`/baccarat`), **Salle des Éphémères** (`/ephemeres`) et **Profil / Missions / Classement VIP** (`/profil` avec API Node/Express + comptes et validation serveur).

---

## 3. WebGL 3D, Baguette Magique & Mascottes

- **`<SceneBackground />`** : décor unique par page (château sur falaise + planète + portail WebGL paresseux sur `/`, astrolabe sur `/oracle`, brume de Potions, constellations, salle feutrine Casino, escaliers 404) avec voile de contraste et fallback SVG/CSS statique.
- **Baguette Magique 3D** (`src/features/wand/WandCanvas.tsx`) : baguette procédurale (`LatheGeometry` + textures bois/normal générées sur canvas), traînée à 5 couches en ring-buffer (`<= 300` particules), réactions `data-magic` au survol et éclats au clic ; restauration automatique du curseur natif sur les champs de saisie, à la touche `Tab`, en mode tactile, `prefers-reduced-motion`, ou si FPS `< 40`.
- **3 Mascottes originales** : **Lumi** (guide), **Ember** (jeux casino) et **Quill** (musée & cartes), avec bulle courte (≤ 12 mots), TTS, `aria-live`, et option pour les masquer dans `Alt + A`.

## 4. IA Utile & Accessibilité (WCAG 2.2 AA+)

- Proxy Node/Express (`/server` + `/api/llm/[action].ts`), validation **Zod** stricte (longueurs plafonnées), cache LRU + `localStorage`, et **fallback hors-ligne déterministe** (fonctionne sans clé API).
- Endpoints : `oracle-profile`, `simple-explain` (*Explique-moi simplement*, ≤ 24 mots), `card-anecdote`, `bluff-challenge`, `ephemeral-exhibit`.
- Accessibilité : panneau `Alt + A`, police dyslexie (`Atkinson Hyperlegible`), curseur de taille, interlignes, contraste AAA, réduction des animations, effets magiques séparés, synthèse vocale Web Speech API, sons Web Audio muets par défaut, et `FR / EN`.

---

## 4. Lancer & Tester en local

```bash
npm install
npm run dev
```

- Frontend Vite : `http://localhost:5173` · API Express : `http://localhost:3001`
- Variables optionnelles : `.env.example` → `.env` (`ANTHROPIC_API_KEY`).

```bash
npm test       # Vitest (logique, budgets de mots, parcours 3 clics, axe-core)
npm run lint   # tsc --noEmit
npm run build  # Build production Vite -> /dist
```

Voir [`DEMO_SCRIPT.md`](./DEMO_SCRIPT.md) pour la présentation en 2 minutes et [`CREDITS.md`](./CREDITS.md) pour les licences ouvertes.
