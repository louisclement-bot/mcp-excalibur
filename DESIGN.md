# DESIGN.md — Lumen Vault (Orbital Precision AI)

> Système de design officiel de **Excalibur MCP par Webotit.ai** (`https://mcp-excalibur.vercel.app/`).  
> Mode de surface : **Persuade** — destiné à des courtiers en assurance non techniques souhaitant connecter Excalibur à **ChatGPT**, **Claude**, **Gemini** ou **Microsoft Copilot** en un simple copier-coller ou via un parcours guidé en 3 étapes.

---

## 1. Intention & Direction Visuelle

- **Monde visuel** : *Lumen Vault — Orbital Precision AI*. Une esthétique spatiale, haute précision, lumineuse sur fond obsidienne profond, inspirée d'un coffre-fort numérique orbital où les données de courtage (assurés, contrats, quittances, sinistres) restent protégées au centre tandis que les assistants IA gravitent autour.
- **Clarté immédiate pour un public non technique** :
  - Aucun jargon développeur au-dessus de la ligne de flottaison.
  - Aucun formulaire complexe ni mur de code dans l'écran d'ouverture.
  - Un **bouton principal unique et évident** : **« Copier le prompt pour configurer Excalibur avec ChatGPT / Claude / Gemini / Copilot »**, accompagné d'une barre d'actions discrète (copie d'URL, lien vers l'assistant guidé `#onboarding`, et téléchargement `.mcpb` 1-clic pour Claude Desktop).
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
| `--state-emerald` | `#10B981` | Confirmation de copie (`Prompt copié ✓`, `Copié ✓`) et validation connexion Excalibur |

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
   - Sur une seule ligne : Wordmark **Excalibur MCP** *par Webotit.ai*, 3 liens simples (`Assistant de connexion`, `Exemples d'usages`, `Formations & Projets IA`), lien **GitHub** discret et CTA **Prendre RDV Webotit**.
   - Transparente au sommet pour laisser le canvas Three.js monter jusqu'à `y = 0`, puis fond verre obsidienne (`backdrop-filter: blur(14px)`) au scroll.
2. **Hero Monumental Centré + Canvas Three.js (`min-height: 92dvh`)** :
   - Canvas `#hero-canvas` en arrière-plan pleine largeur/hauteur avec dégradé de lisibilité radial derrière le texte.
   - `<h1>` direct (aucun eyebrow/kicker au-dessus du titre) : *Connectez Excalibur à votre IA en un copier-coller.*
   - Sous-titre court (<= 25 mots) en français clair.
   - Sélecteur segmenté connecté : `Toutes les IA` | `ChatGPT` | `Claude` | `Gemini` | `Copilot`.
   - **Bouton d'action primaire large et lumineux** : `Copier le prompt pour configurer Excalibur avec ...` (adapté dynamiquement : commandes CLI / JSON directes pour les assistants agentiques comme Claude Code / Antigravity / Gemini CLI, guidage 3 clics en français pour ChatGPT / Claude.ai / Copilot).
   - **Companion Action Row minimal** sous le CTA primaire :
     - Bouton 1-clic `Copier l'URL du connecteur` (`/mcp`, passe à `Copié ✓`),
     - Lien ancre fluide `Assistant de connexion guidé ↓` (`#onboarding`),
     - Lien contextuel `Extension 1-clic Claude Desktop (.mcpb)` (`/downloads/excalibur-mcp.mcpb`) affiché lorsque `Claude` ou `Toutes les IA` est sélectionné.
   - Tiroir dépliable discret `<details>` : *Afficher le prompt et les liens directs du connecteur* (`/mcp` et `/mcp/demo`).
3. **Assistant d'onboarding interactif en 3 étapes (`#onboarding`, *« Connectez votre cabinet Excalibur en 3 minutes »*)** :
   - Remplace l'ancien bloc statique juste sous le hero par 3 onglets interactifs (`1. Vos accès Excalibur` | `2. Brancher votre IA` | `3. Premier test`) avec navigation *Suivant / Retour* :
     - **Étape 1 — Vos accès Excalibur** :
       a) *Tester en Mode Démo (sans clé)* (1 clic, passe à l'étape 2),
       b) *Tester mes vrais accès Excalibur maintenant* : formulaire sobre (`URL Excalibur`, `Clé API`, `IDCloud`, `Entité`) + bouton `Vérifier la connexion à mon Excalibur` appelant `POST /api/test-connection` (zéro stockage, garde SSRF stricte, auto-détection du header HTTP et retour vert immédiat avec nombre de webservices détectés),
       c) *Je n'ai pas encore mes accès* : chemin Excalibur V11 (`Configuration → Paramétrage global → Global → Paramétrage registre → WEBSERVICE.EXCALIBUR.APIKEY`), bouton 1-clic *Copier l'email à envoyer à Net-Consult / mon informaticien*, et lien `https://calendly.com/webotit-ai/conseiller-webotit`.
     - **Étape 2 — Brancher votre IA** : cartes épurées pour **ChatGPT**, **Claude** (`Claude.ai` + téléchargement 1-clic `.mcpb` pour `Claude Desktop`), **Copilot Studio**, et **Gemini / Antigravity / Claude Code** (`claude mcp add --transport http excalibur ...`).
     - **Étape 3 — Lancer votre premier test** : copie en 1 clic d'un prompt 360° clé en main et liens vers `#usages` et `#webotit`.
4. **Exemples d'usages immédiats (`#usages`)** : Workbench interactif à 2 colonnes (liste cliquable de 4 cas d'usage courtier à gauche, aperçu lisible + bouton **Copier ce prompt** à droite).
5. **Confidentialité et contrôle** : 3 colonnes aérées séparées par des filets `1px` (Zéro stockage AES-256-GCM, Lecture seule par défaut, Open Source MIT).
6. **Allez plus loin avec Webotit (`#webotit`)** : Section d'acquisition dédiée aux cabinets de courtage — **Formations IA Courtiers (finançables OPCO)** et **Projets et agents IA sur mesure** + CTA unique **Réserver un diagnostic gratuit de 30 min** (`https://calendly.com/webotit-ai/conseiller-webotit`).

---

## 5. Écran d'autorisation OAuth (`/oauth/authorize`)

- Reprend strictement la palette et la typographie *Lumen Vault* (`#05070C`, `#0B101B`, `#38BDF8`).
- Inclut dans le panneau *Mon cabinet Excalibur* (`mode=live`) :
  - Un bouton **« Tester mes accès Excalibur »** appelant `POST /api/test-connection` et pré-remplissant automatiquement l'URL normalisée et le header détecté (`X-API-Key`, `Authorization: Bearer`, `apikey`),
  - Un accordéon **« Où trouver mes 4 accès dans Excalibur ? »** (`WEBSERVICE.EXCALIBUR.APIKEY`), la copie en 1 clic de l'email Net-Consult et le lien Calendly Webotit.

---

## 6. Règles strictes & Interdits

- **Interdits visuels** : pas de dégradés violets/roses génériques, pas de texte en dégradé (`background-clip: text`), pas de kickers/eyebrows au-dessus des titres, pas de badges décoratifs non interactifs (`LIVE`, pilules de catégories inutiles), pas de cartes imbriquées dans des cartes, pas de barres de KPI en pied de hero, pas de tirets cadratins (`—`) dans les textes générés. *(Note : ce fichier `DESIGN.md` est une spécification de design ; les textes rendus dans `src/http/landing.ts` respectent strictement zéro tiret cadratin.)*
- **Transitions & Accessibilité** :
  - Toujours nommer explicitement les propriétés CSS animées (`transition: background-color 180ms cubic-bezier(0.22, 1, 0.36, 1), border-color 180ms ...`, jamais `transition: all`).
  - Surfacing navigateur thémé : `::selection`, `:focus-visible`, scrollbar sombre personnalisée.
  - Respect strict de `@media (prefers-reduced-motion: reduce)` (stoppe l'animation Three.js sur une frame fixe élégante).
  - Fallback Canvas 2D orbital automatique si WebGL ou le module Three.js n'est pas disponible.
