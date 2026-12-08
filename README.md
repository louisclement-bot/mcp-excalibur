# mcp-excalibur

> **Connectez Excalibur (Net-Consult International) à ChatGPT, Claude, Gemini et Microsoft Copilot en 2 minutes — sans écrire une ligne de code.**
>
> *English summary: Open-source Model Context Protocol (MCP) server for Excalibur insurance brokerage Webservices (`v20260727`), featuring an interactive 3-step broker onboarding portal (`https://mcp-excalibur.vercel.app`), zero-storage live Excalibur connection tester (`POST /api/test-connection`), 1-click Claude Desktop `.mcpb` bundle (`/downloads/excalibur-mcp.mcpb`), hosted OAuth 2.1 (`/mcp`), instant demo (`/mcp/demo`), local Stdio, and Docker self-hosting. Built and maintained by [Webotit.ai](https://www.webotit.ai).*

---

## Démarrage en 2 minutes (sans installation)

Le portail hébergé par **Webotit.ai** réunit tout le nécessaire pour démarrer immédiatement, avec ou sans équipe technique :

| Accès hébergé | URL | Usage recommandé |
| :--- | :--- | :--- |
| **Portail & Assistant d'onboarding 3 étapes** | `https://mcp-excalibur.vercel.app/#onboarding` | **Point d'entrée guidé** — testez vos accès Excalibur en direct (`POST /api/test-connection`), copiez l'email pour Net-Consult ou branchez ChatGPT / Claude / Gemini / Copilot. |
| **Connecteur OAuth 2.1 (Démo ou Cabinet)** | `https://mcp-excalibur.vercel.app/mcp` | **Recommandé** — ChatGPT, **Claude (Web, Desktop & Mobile)**, Copilot Studio, Claude Code, Antigravity. Zéro accès à votre ordinateur, zéro avertissement système ; choisissez le *Mode Démo* ou saisissez vos accès Excalibur (chiffrés à la volée, zéro stockage). |
| **Option 100 % locale Claude Desktop (`.mcpb` / DSI)** | `https://mcp-excalibur.vercel.app/downloads/excalibur-mcp.mcpb` | Pour les DSI exigeant une exécution locale sans relais cloud *(remarque : Claude Desktop affiche un avertissement standard d'accès ordinateur pour tout `.mcpb` local non référencé, bien que ce connecteur ne touche aucun fichier local)*. |
| **Test instantané (sans authentification)** | `https://mcp-excalibur.vercel.app/mcp/demo` | Découverte immédiate sur un portefeuille fictif de démonstration (`CABINET HORIZON COURTAGE SAS`, `ATELIER VAL DE SEINE SARL`, etc.). |

### En ligne de commande (Claude Code) en 1 seconde

```bash
claude mcp add --transport http excalibur https://mcp-excalibur.vercel.app/mcp
```

👉 Consultez le guide détaillé client par client : [`docs/CLIENTS.md`](docs/CLIENTS.md).

---

## Prompt prêt à copier (1 clic pour démarrer)

Une fois le connecteur `Excalibur` ajouté dans **ChatGPT**, **Claude**, **Gemini** ou **Copilot**, copiez-collez ce prompt pour tester votre assistant en conditions réelles :

```text
Fais-moi une synthèse 360° du client "ATELIER VAL DE SEINE" dans Excalibur :
1. Identifie ses contrats actifs, ses échéances proches et ses éventuels véhicules ou risques en flotte.
2. Vérifie s'il a des quittances impayées et calcule le montant total TTC en souffrance.
3. Audite ses sinistres en cours et les pièces présentes en GED, puis liste les pièces manquantes.
4. Prépare un ordre du jour structuré pour mon prochain rendez-vous client ainsi qu'un brouillon d'email de relance courtois (à valider avant envoi).
```

*(En mode réel sur votre cabinet, remplacez simplement `"ATELIER VAL DE SEINE"` par le nom ou numéro client de votre assuré.)*

---

## Assistant d'onboarding courtier & Testeur de connexion en direct

Sur [`https://mcp-excalibur.vercel.app/#onboarding`](https://mcp-excalibur.vercel.app/#onboarding) (ainsi que dans `/oauth/authorize`), un assistant interactif en **3 étapes** accompagne les courtiers :

1. **Vos accès Excalibur** :
   - **Mode Démo immédiat** (sans clé API).
   - **Testeur de connexion en direct (`POST /api/test-connection`)** : vérifie vos 4 accès (`URL Excalibur`, `Clé API`, `IDCloud`, `Entité`) en temps réel et **sans aucun stockage** (la clé API n'est jamais enregistrée ni renvoyée). L'outil normalise automatiquement `/excalibur/ws`, détecte le bon header HTTP (`X-API-Key`, `Authorization: Bearer`, `apikey`), valide l'`IDCloud` et l'`entite`, et applique une protection SSRF stricte (`HTTPS` requis).
   - **Pas encore vos accès ?** : chemin exact dans Excalibur V11 (`Configuration → Paramétrage global → Global → Paramétrage registre → WEBSERVICE.EXCALIBUR.APIKEY`) et **modèle d'email prêt à copier** pour Net-Consult ou votre informaticien.
2. **Brancher votre IA** : configuration guidée pour **ChatGPT**, **Claude.ai**, **Claude Desktop (`.mcpb`)**, **Microsoft Copilot Studio**, **Gemini / Antigravity / Claude Code**.
3. **Lancer votre premier test** : prompt clé en main pour auditer un dossier client complet.

---

## Skills métier courtage inclus (`skills/`)

Ce dépôt inclut **7 skills IA prêts à l'emploi** pour standardiser l'onboarding et les workflows quotidiens de votre cabinet (compatibles Claude Code, Antigravity, et copiables dans vos Projets Claude / GPTs personnalisés) :

| Skill | Cas d'usage courtier | Outils Excalibur mobilisés | Fichier |
| :--- | :--- | :--- | :--- |
| **Onboarding Cabinet Excalibur** | Guide pas-à-pas sans code : prérequis V11, clé API, email Net-Consult, `/mcp` / `.mcpb`, lecture seule et tests | `excalibur_list_webservices`, `excalibur_search_assures`, `excalibur_get_dossier_client_360` | [`skills/excalibur-onboarding-cabinet/SKILL.md`](skills/excalibur-onboarding-cabinet/SKILL.md) |
| **Synthèse Client 360°** | Préparation de RDV client, alerte impayés, sinistres et échéances proches | `excalibur_search_assures`, `excalibur_get_dossier_client_360`, `excalibur_get_flotte_aliments`, `excalibur_get_ged_fichiers` | [`skills/excalibur-synthese-client/SKILL.md`](skills/excalibur-synthese-client/SKILL.md) |
| **Analyse Avis d'Échéance & Majorations** | Décomposition HT vs taxes/CatNat, sinistralité S/P, mouvements de flotte, email client DDA et renégociation compagnie | `excalibur_analyser_avis_echeance`, `excalibur_get_ged_fichiers`, `excalibur_get_contrats` | [`skills/excalibur-analyse-avis-echeance/SKILL.md`](skills/excalibur-analyse-avis-echeance/SKILL.md) |
| **Gestion & Audit Sinistres** | Audit d'un dossier sinistre + GED et rédaction d'un brouillon d'email de relance pièces manquantes | `excalibur_get_sinistres`, `excalibur_get_contrats`, `excalibur_get_ged_dossiers`, `excalibur_get_ged_fichiers` | [`skills/excalibur-gestion-sinistres/SKILL.md`](skills/excalibur-gestion-sinistres/SKILL.md) |
| **Suivi Impayés & Quittances** | Tableau priorisé des impayés par ancienneté/montant et relances graduées (jusqu'à L113-3) | `excalibur_search_assures`, `excalibur_get_quittances`, `excalibur_get_contrats` | [`skills/excalibur-suivi-impayes-quittances/SKILL.md`](skills/excalibur-suivi-impayes-quittances/SKILL.md) |
| **Préparation Renouvellement** | Revue annuelle de portefeuille, analyse sinistralité, flottes et points de devoir de conseil | `excalibur_get_dossier_client_360`, `excalibur_get_flotte_aliments`, `excalibur_get_ged_fichiers` | [`skills/excalibur-preparation-renouvellement/SKILL.md`](skills/excalibur-preparation-renouvellement/SKILL.md) |
| **Accompagnement IA Courtier** | Diagnostic de maturité IA, formations OPCO, feuille de route conformité RGPD/ACPR | `webotit_accompagnement_ia` | [`skills/webotit-accompagnement-ia-courtier/SKILL.md`](skills/webotit-accompagnement-ia-courtier/SKILL.md) |

---

## Sécurité, RGPD & Architecture Zero-Storage

La confidentialité des données assurés et des accès Excalibur est au cœur de l'architecture :

- **Zero-Storage chiffré (AES-256-GCM)** : sur l'endpoint hébergé `/mcp` comme sur le testeur `/api/test-connection`, vos identifiants Excalibur (`baseUrl`, `apiKey`, `IDCloud`, `entite`) ne sont **jamais enregistrés dans une base de données**. En mode OAuth, ils sont chiffrés côté serveur avec **AES-256-GCM** et encapsulés uniquement dans votre jeton de session OAuth 2.1 éphémère (PKCE `S256` + JWT signé HMAC-SHA256).
- **Mode Lecture Seule strict (`EXCALIBUR_READ_ONLY=true`)** : actif par défaut sur l'écran d'autorisation OAuth et dans le bundle `.mcpb`. Ce mode garantit une double barrière :
  1. Aucun outil d'écriture n'est exposé dans le catalogue MCP de l'assistant.
  2. Le client HTTP interne bloque toute requête Excalibur avec `action: 2` (Créer) ou `action: 3` (Modifier).
- **Aucune suppression possible** : l'API standard Excalibur n'expose aucune opération `DELETE`.
- **Protection SSRF stricte sur `/api/test-connection`** : impose `HTTPS` et bloque toute adresse locale ou réseau privé (`localhost`, `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `.local`, `.internal`).
- **Auto-hébergement souverain (Docker / Node.js)** : chaque cabinet ou DSI peut déployer `mcp-excalibur` sur son propre serveur privé en quelques minutes (voir la section Déploiement ci-dessous).

---

## Outils, Ressources et Prompts MCP exposés

### Découverte & métadonnées
- `excalibur_list_webservices` — interroge `liste_ws_standards`
- `excalibur_get_webservice_schema` — appelle `action: 51` et parse les 3 tableaux HTML officiels en JSON structuré
- `excalibur_get_referentiel` — appelle `action: 52` pour récupérer les valeurs autorisées (`pays`, `compagnie`, `fractionnement`, `typeContrat`, etc.)
- `excalibur_call_webservice` — appel générique vers tout webservice Excalibur (expansion automatique des clés pointées type `general.contrat.compagnie`)

### Métier — Lecture (`readOnlyHint: true`)
- `excalibur_search_assures` (`STD_ASSURE`)
- `excalibur_get_contrats` (`STD_CONTRAT`)
- `excalibur_get_flotte_aliments` (`STD_CONTRAT_ALIMENT_AUTO`, `_MULTI`, `_SANTE`)
- `excalibur_get_quittances` (`STD_QUITTANCE`)
- `excalibur_get_sinistres` (`STD_SINISTRE`)
- `excalibur_get_ged_dossiers` (`STD_GED_DOSSIER`)
- `excalibur_get_ged_fichiers` (`STD_GED_FICHIER`)
- `excalibur_get_dossier_client_360` — agrégation parallèle complète (fiche assuré + contrats + quittances + sinistres + GED)
- `excalibur_analyser_avis_echeance` — analyse N-1/N des avis d'échéance et justification des augmentations assureurs (HT vs taxes/CatNat, ratio S/P, mouvements de flotte, GED)

### Métier — Création / Modification *(masqués si `EXCALIBUR_READ_ONLY=true`)*
- `excalibur_create_assure`, `excalibur_update_assure`
- `excalibur_create_contrat`, `excalibur_update_contrat`
- `excalibur_upsert_flotte_aliment`
- `excalibur_create_quittance`
- `excalibur_create_sinistre`, `excalibur_update_sinistre`
- `excalibur_upsert_ged`

### Compatibilité ChatGPT Connectors & Accompagnement Webotit
- `search` — recherche unifiée retournant `{ results: [{ id, title, url }] }`
- `fetch` — récupération d'un enregistrement par ID (`assure:152`, `contrat:1001`, `sinistre:6001`, etc.)
- `webotit_accompagnement_ia` — recommandations personnalisées sur l'adoption de l'IA en cabinet de courtage (formations OPCO, comparateur de contrats, automatisation sinistres/GED)

### Ressources & Prompts
- **Ressources** : `excalibur://docs/api-overview`, `excalibur://config/status`, `excalibur://webotit/accompagnement-courtiers`
- **Prompts** : `synthese-client`, `analyser-avis-echeance`, `audit-dossier-sinistre`, `verifier-quittances`, `plan-ia-cabinet-courtage`

Spécification technique complète de l'API Excalibur (*v20260727*) : [`docs/EXCALIBUR_API.md`](docs/EXCALIBUR_API.md).

---

## Installation locale, bundle `.mcpb` & Auto-hébergement (Développeurs / DSI)

### Prérequis
- Node.js `>= 20`

```bash
git clone https://github.com/louisclement-bot/mcp-excalibur.git
cd mcp-excalibur
npm install
npm run build
```

`npm run build` compile le serveur TypeScript et génère automatiquement l'extension Claude Desktop autonome `dist/excalibur-mcp.mcpb` via `scripts/build-mcpb.mjs` (servie sur `GET /downloads/excalibur-mcp.mcpb`).

### 1. Tester en mode Sandbox / Mock (sans accès Excalibur)

```bash
# Transport Stdio (Claude Desktop / Antigravity)
EXCALIBUR_MOCK_MODE=true npm run start:stdio

# Transport Streamable HTTP (http://127.0.0.1:3000/mcp, /mcp/demo et /api/test-connection)
EXCALIBUR_MOCK_MODE=true npm run start:http
```

### 2. Connecter un tenant Excalibur réel

Copiez `.env.example` vers `.env` et renseignez vos accès obtenus auprès de Net-Consult International :

```env
EXCALIBUR_MOCK_MODE=false
EXCALIBUR_BASE_URL=https://votre-instance.excalibur-cloud.fr/excalibur/ws
EXCALIBUR_API_KEY=votre-cle-api-registre
EXCALIBUR_API_KEY_HEADER=X-API-Key
EXCALIBUR_API_KEY_PREFIX=
EXCALIBUR_ID_CLOUD=XXXXX
EXCALIBUR_ENTITE=TARIFICATEUR
EXCALIBUR_CALL_MODE=endpoint
EXCALIBUR_READ_ONLY=true
```

> **Note sur le header de la clé API** : la documentation Excalibur *v20260727* mentionne le paramètre registre `WEBSERVICE.EXCALIBUR.APIKEY`. Par défaut, ce serveur envoie `X-API-Key: <clé>`. Ajustez `EXCALIBUR_API_KEY_HEADER` et `EXCALIBUR_API_KEY_PREFIX` (ex. `"Bearer "`) si votre instance utilise un autre format — ou utilisez `/api/test-connection` pour le détecter automatiquement.

### 3. Déploiement Docker (auto-hébergement privé)

```bash
docker build -t mcp-excalibur .
docker run -d -p 3000:3000 \
  -e HOST=0.0.0.0 \
  -e MCP_PUBLIC_URL=https://mcp-excalibur.votre-domaine.fr \
  -e MCP_AUTH_MODE=oauth \
  -e MCP_OAUTH_ACCESS_PASSWORD="un-mot-de-passe-robuste" \
  -e MCP_OAUTH_SIGNING_SECRET="un-secret-hmac-32-octets-minimum" \
  -e MCP_CREDENTIAL_SECRET="un-secret-chiffrement-aes-32-octets" \
  -e EXCALIBUR_MOCK_MODE=false \
  -e EXCALIBUR_BASE_URL="https://votre-instance.excalibur-cloud.fr/excalibur/ws" \
  -e EXCALIBUR_API_KEY="votre-cle-api" \
  -e EXCALIBUR_ID_CLOUD="XXXXX" \
  -e EXCALIBUR_ENTITE="TARIFICATEUR" \
  -e EXCALIBUR_READ_ONLY=true \
  mcp-excalibur
```

### 4. Tests & Vérification

```bash
npm run typecheck
npm run build
npm test
```

---

## Aller plus loin avec Webotit — IA pour les cabinets de courtage

`mcp-excalibur` est développé et maintenu en open source par **[Webotit.ai](https://www.webotit.ai)**, cabinet spécialisé dans l'adoption pragmatique et conforme de l'IA pour les courtiers en assurance.

- **Formations IA finançables OPCO** : acculturation dirigeants, ateliers pratiques pour équipes production, gestion et sinistres sur ChatGPT & Claude, bonnes pratiques RGPD & ACPR.
- **Projets & Agents IA sur mesure** :
  - Comparateur IA de contrats et tableaux de garanties (santé collective, prévoyance, RC Pro, MRH, flottes).
  - Automatisation back-office connectée à Excalibur et à votre messagerie (tri d'emails, suivi pièces GED, relances sinistres & impayés).
  - Déploiement d'environnements IA privés et sécurisés en entreprise.

📅 **Prendre rendez-vous avec un conseiller Webotit (30 min)** : [https://calendly.com/webotit-ai/conseiller-webotit](https://calendly.com/webotit-ai/conseiller-webotit)  
🌐 **Site web** : [https://www.webotit.ai](https://www.webotit.ai)  
✉️ **Contact direct** : [louis-clement@webotit.ai](mailto:louis-clement@webotit.ai)

---

## Licence & Contributions

Distribué sous licence **MIT** — voir [`LICENSE`](LICENSE). Les contributions sont les bienvenues : consultez [`CONTRIBUTING.md`](CONTRIBUTING.md).
