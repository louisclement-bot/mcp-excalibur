# DESIGN.md — Lumen Vault (Orbital Precision AI)

> Système de design officiel de **Excalibur MCP par Webotit.ai** (`https://mcp-excalibur.vercel.app/`).  
> Mode de surface : **Persuade** — destiné à des courtiers en assurance non techniques souhaitant connecter Excalibur à **ChatGPT**, **Claude**, **Gemini** ou **Microsoft Copilot** en un simple copier-coller.

---

## 1. Intention & Direction Visuelle

- **Monde visuel** : *Lumen Vault — Orbital Precision AI*. Une esthétique spatiale, haute précision, lumineuse sur fond obsidienne profond, inspirée d'un coffre-fort numérique orbital où les données de courtage (assurés, contrats, quittances, sinistres) restent protégées au centre tandis que les assistants IA gravitent autour.
- **Clarté immédiate pour un public non technique** :
  - Aucun jargon développeur au-dessus de la ligne de flottaison.
  - Aucun formulaire complexe ni mur de code dans l'écran d'ouverture.
  - Un **bouton principal unique et évident** : **« Copier le prompt pour configurer Excalibur avec ChatGPT / Claude / Gemini / Copilot »**.
- **Signature 3D Three.js** : Un canvas WebGL plein écran en arrière-plan du hero rend un **Noyau Géodésique Excalibur** entouré de **3 anneaux orbitaux lumineux et flux de particules** (représentant ChatGPT, Claude, Gemini et Copilot), avec parallaxe amortie au curseur et impulsion lumineuse au clic de copie.

---

## 2. Palette & Tokens CSS

| Token | Valeur | Rôle & Contraste |
| :--- | :--- | :--- |
| `--bg-void` | `#05070C` | Toile de fond principale (noir obsidienne profond) |
| `--bg-surface` | `#0B101B` | Surfaces interactives, tiroirs, panneau de prompt actif |
| `--bg-surface-hover` | `#111827` | Survol des éléments interactifs |
| `--border-hairline` | `rgba(226, 232, 240, 0.10)` | Séparateurs fins `1px` entre sections et colonnes |
| `--border-strong` | `rgba(56, 189, 248, 0.35)` | Bordure active / focus |
| `--ink-primary` | `#F5F7FA` | Titres et texte principal (contraste > 17:1 sur `--bg-void`) |
| `--ink-secondary` | `#A3B3CA` | Texte courant et descriptions (contraste > 8:1 sur `--bg-void`) |
| `--ink-muted` | `#7C8CA4` | Mentions discrètes (contraste > 5.2:1) |
| `--accent-cyan` | `#38BDF8` | Signal IA principal, bordures actives, anneaux Three.js |
| `--accent-cyan-bright` | `#22D3EE` | Survol CTA primaire et particules orbitales |
| `--accent-gold` | `#F59E0B` | Accent Webotit / financement OPCO (usage ciblé) |
| `--state-emerald` | `#10B981` | Confirmation de copie (`Prompt copié ✓`) |

---

## 3. Typographie (2 polices, 3 échelles de corps)

- **Titres & Marque (`--font-display`)** : `'Space Grotesk'`, graisses `600` et `700`, tracking `-0.03em`.
  - `<h1>` monumental : `clamp(2.5rem, 5.6vw, 4.75rem)`, `line-height: 1.04`, pleine largeur centrée.
  - Marque barre haute : `1.05rem`, graisse `700`.
- **Corps & Contrôles (`--font-body`)** : `'Plus Jakarta Sans'`, graisses `400`, `500`, `600`, `line-height: 1.65`, mesure maximale `62ch`, `font-variant-numeric: tabular-nums` sur les chiffres.
- **Échelle stricte du corps (3 tailles max sous le hero)** :
  1. `--text-h2` : `clamp(1.65rem, 2.7vw, 2.3rem)` (`h2` de section)
  2. `--text-body` : `1.0625rem` (`17px` — paragraphes, étapes, descriptions)
  3. `--text-sm` : `0.9375rem` (`15px` — labels de boutons, mentions, navigation)
- **Zéro texte `< 13px` au-dessus de la ligne de flottaison.**

---

## 4. Architecture Spatiale & Rythme de Page

1. **Barre de navigation fixe sans bordure** (`y = 0`) :
   - Sur une seule ligne : Wordmark **Excalibur MCP** *par Webotit.ai*, 3 liens simples (`Comment ça marche`, `Exemples d'usages`, `Formations & Projets IA`), lien **GitHub** discret et CTA **Prendre RDV Webotit**.
   - Transparente au sommet pour laisser le canvas Three.js monter jusqu'à `y = 0`, puis fond verre obsidienne (`backdrop-filter: blur(14px)`) au scroll.
2. **Hero Monumental Centré + Canvas Three.js (`min-height: 92dvh`)** :
   - Canvas `#hero-canvas` en arrière-plan pleine largeur/hauteur avec dégradé de lisibilité radial derrière le texte.
   - `<h1>` direct (aucun eyebrow/kicker au-dessus du titre) : *Connectez Excalibur à votre IA en un copier-coller.*
   - Sous-titre court (<= 25 mots) en français clair.
   - Sélecteur segmenté connecté : `Toutes les IA` | `ChatGPT` | `Claude` | `Gemini` | `Copilot`.
   - **Bouton d'action primaire large et lumineux** : `Copier le prompt pour configurer Excalibur avec ChatGPT / Claude / Gemini / Copilot` (adapté dynamiquement à l'IA sélectionnée).
   - Tiroir dépliable discret `<details>` : *Afficher le prompt et les liens directs du connecteur* (contenant le prompt lisible et la copie en 1 clic des URLs `/mcp` et `/mcp/demo`).
3. **Trois gestes, zéro informatique** : 3 étapes horizontales séparées par des filets `1px` (`Copier`, `Coller`, `Interroger`).
4. **Exemples d'usages immédiats** : Workbench interactif à 2 colonnes (liste cliquable de 4 cas d'usage courtier à gauche, aperçu lisible + bouton **Copier ce prompt** à droite).
5. **Confidentialité et contrôle** : 3 colonnes aérées séparées par des filets `1px` (Zéro stockage AES-256-GCM, Lecture seule par défaut, Open Source MIT).
6. **Allez plus loin avec Webotit** : Section d'acquisition dédiée aux cabinets de courtage — **Formations IA Courtiers (finançables OPCO)** et **Projets et agents IA sur mesure** + CTA unique **Réserver un diagnostic gratuit de 30 min** (`https://calendly.com/webotit-ai/conseiller-webotit`).

---

## 5. Règles strictes & Interdits

- **Interdits visuels** : pas de dégradés violets/roses génériques, pas de texte en dégradé (`background-clip: text`), pas de kickers/eyebrows au-dessus des titres, pas de badges décoratifs non interactifs (`LIVE`, pilules de catégories inutiles), pas de cartes imbriquées dans des cartes, pas de barres de KPI en pied de hero, pas de tirets cadratins (`—`) dans les textes générés.
- **Transitions & Accessibilité** :
  - Toujours nommer explicitement les propriétés CSS animées (`transition: background-color 180ms cubic-bezier(0.22, 1, 0.36, 1), border-color 180ms ...`, jamais `transition: all`).
  - Surfacing navigateur thémé : `::selection`, `:focus-visible`, scrollbar sombre personnalisée.
  - Respect strict de `@media (prefers-reduced-motion: reduce)` (stoppe l'animation Three.js sur une frame fixe élégante).
  - Fallback Canvas 2D orbital automatique si WebGL ou le module Three.js n'est pas disponible.
