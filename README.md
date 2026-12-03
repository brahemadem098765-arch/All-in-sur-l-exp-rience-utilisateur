# Arcanum 2046 — Le Musée des Possibles

> **Compétition « La Nuit de l'Info 2026 »** · Sujet : *« Un Musée des Réalisations Humaines 2006→2046 »* · Défi Sponsor CGI : *Ergonomie & Accessibilité*

**Arcanum 2046** est un musée d'anticipation optimiste conçu par des voyageurs temporels venus de 2046. Chaque percée scientifique de 2006 à 2046 y est présentée comme une « magie rendue réelle », dans une atmosphère d'académie étoilée 100 % originale (aucun terme, logo ou actif sous copyright).

---

## 1. Comment la mécanique Casino est intégrée à la visite

Plutôt qu'un mini-jeu isolé, la mécanique casino est **le moteur même de l'exploration** — sans jamais impliquer d'argent réel (*bandeau permanent sur toutes les pages*) :

1. **Lunas (Jetons virtuels)** : gagnés en découvrant les 35 œuvres (`+10`), en résolvant les énigmes (`+15`), en consultant le Chapeau Oracle (`+30`), en visitant la Salle des Éphémères (`+15`) ou via les secrets. Dépensés pour ouvrir les Coffres d'ailes (`-30`), tirer des Boosters, personnaliser son avatar ou son thème accessible. Une *Bourse solidaire* garantit de ne jamais rester bloqué à `0`.
2. **La Roue du Destin (`/roue`)** : roulette à 8 segments dont les poids sont calculés dynamiquement depuis le profil du **Chapeau Oracle** (`Base × Affinité × Itinéraire × Nouveauté`). Un panneau pédagogique **« Pourquoi ces probabilités ? »** explique les mathématiques derrière chaque tirage, et un mode **Tirage instantané sans animation** assure l'accessibilité totale.
3. **Cartes des Inventeurs (`/cartes`)** : 42 cartes à collectionner (Commune / Rare / Épique / Légendaire) réparties en 5 séries avec table des probabilités transparente, règle de protection (pitié au 5e booster), remboursement automatique des doublons et célébration Jackpot (`+40 Lunas`) à la complétion d'une série.
4. **Le Bluff du Conservateur (`/bluff`)** : accessible directement depuis chaque œuvre ou depuis le menu. L'IA formule 3 affirmations (2 vraies, 1 bluff) à difficulté adaptative (`1/3` → `3/3`) pour exercer l'esprit critique.
5. **Bonus & Easter Eggs** : page 404 thématique avec **Pile ou Face** (`/lost`), **Visite aléatoire** dans l'en-tête, **Code Konami** (`↑↑↓↓←→←→BA`) débloquant la 42e carte Légendaire secrète, 4 avatars SVG originaux, et bruitages Web Audio désactivés par défaut.

---

## 2. Rôle utile de l'IA & Architecture Backend

Toutes les requêtes IA passent par un proxy Node/Express (`/server` + `/api/llm/[action].ts` pour serverless), **sans jamais exposer de clé API au navigateur**, avec validation stricte **Zod**, timeout 8s, 1 retry, cache LRU serveur + cache `localStorage` client, et un **fallback déterministe hors-ligne** (`server/mockFallback.ts`) :

| Endpoint `/api/llm/:action` | Rôle dans le musée |
|---|---|
| `oracle-profile` | **Le Chapeau Oracle** : transforme un quiz en 5 questions en JSON structuré `{ house, interests, reading_level, recommended_route, tone, a11y_presets, motto }` qui configure réellement le site. |
| `card-anecdote` | Génère une micro-anecdote personnalisée selon la Maison du visiteur et son niveau de lecture (`standard`, `child`, `falc`). |
| `bluff-challenge` | Génère 3 affirmations sur une œuvre (2 exactes, 1 bluff calibré selon la série de victoires). |
| `ephemeral-exhibit` | Conjure une œuvre temporaire dans **La Salle des Éphémères** à partir de la graine du jour ou d'un thème libre (badgée *« Imagination générée par l'IA »*). |

---

## 3. Choix d'Ergonomie & d'Accessibilité (WCAG 2.2 AA+)

- **Panneau d'accessibilité toujours accessible** (bouton en haut à droite + raccourci `Alt + A`) :
  - Police adaptée dyslexie (`Atkinson Hyperlegible`) + espacement des lettres et mots
  - Curseur de taille de texte (`85 %` → `145 %`) et 3 niveaux d'interligne
  - Thème **Nuit étoilée** / **Parchemin clair** + mode **Contraste élevé (AAA)**
  - **Réduction des animations** (initialisée sur `prefers-reduced-motion: reduce`), remplaçant la rotation de la roue et le retournement 3D des cartes par des équivalents instantanés
  - **3 niveaux de lecture** sur toutes les œuvres : `Standard`, `Enfant`, et `FALC` (*Facile à Lire et à Comprendre*)
  - **Synthèse vocale** intégrée (Web Speech API) sur chaque œuvre et la visite guidée
  - Interface bilingue **FR / EN** complète et effets sonores **muets par défaut**
- **Navigation clavier & lecteurs d'écran** : lien d'évitement (*Skip link*), repères sémantiques, cibles tactiles ≥ 44×44 px, annonces `aria-live="polite"` pour les résultats de la roue, Lunas et cartes.

---

## 4. Lancer le projet en local

Aucun clé API n'est requise pour tester toutes les fonctionnalités (mode mock déterministe actif automatiquement).

```bash
npm install
npm run dev
```

- Frontend Vite : `http://localhost:5173`
- API Express : `http://localhost:3001` (proxyfiée sur `/api`)

### Variables d'environnement optionnelles (`.env`)

Copiez `.env.example` vers `.env` et renseignez `ANTHROPIC_API_KEY` si vous souhaitez utiliser Claude en direct :

```bash
cp .env.example .env
```

### Tests & Build de production

```bash
npm test       # Tests unitaires (économie, probabilités, schémas Zod, IP) + audit axe-core
npm run lint   # Vérification TypeScript stricte
npm run build  # Build production Vite -> /dist
```

---

## 5. Déploiement & Démonstration

- **Vercel / Netlify** : configurations incluses (`vercel.json`, `netlify.toml`, fonction serverless `api/llm/[action].ts`).
- **Script de démo (2 minutes)** : voir [`DEMO_SCRIPT.md`](./DEMO_SCRIPT.md).

---

## Crédits & Licence

Créé pour **La Nuit de l'Info 2026** — *Arcanum 2046 : Le Musée des Possibles*.
Toutes les illustrations sont générées en SVG/CSS pur et l'ensemble des personnages, maisons et inventions futures sont des œuvres originales de fiction positive.
