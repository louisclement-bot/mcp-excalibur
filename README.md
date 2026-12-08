# mcp-excalibur

> **Connectez Excalibur (Net-Consult International) à ChatGPT, Claude et Antigravity en 2 minutes — sans écrire une ligne de code.**
>
> *English summary: Open-source Model Context Protocol (MCP) server for Excalibur insurance brokerage Webservices (`v20260727`), supporting hosted OAuth 2.1 Zero-Storage (`https://mcp-excalibur.vercel.app/mcp`), instant no-auth demo (`https://mcp-excalibur.vercel.app/mcp/demo`), local Stdio, and Docker self-hosting. Built and maintained by [Webotit.ai](https://www.webotit.ai).*

---

## Démarrage en 2 minutes (sans installation)

Le serveur MCP hébergé par **Webotit.ai** est accessible immédiatement :

| Mode | URL MCP à copier | Usage recommandé |
| :--- | :--- | :--- |
| **Cabinet Excalibur ou Démo (OAuth 2.1)** | `https://mcp-excalibur.vercel.app/mcp` | **Recommandé** — ChatGPT, Claude.ai, Antigravity. Choisissez à la connexion le *Mode Démo* ou renseignez vos identifiants Excalibur (chiffrés à la volée, zéro stockage). |
| **Test instantané (sans authentification)** | `https://mcp-excalibur.vercel.app/mcp/demo` | Découverte immédiate sur un portefeuille fictif de démonstration (`CABINET HORIZON COURTAGE SAS`, `ATELIER VAL DE SEINE SARL`, etc.). |
| **Portail guidé & configurateur** | `https://mcp-excalibur.vercel.app` | Page d'accueil pas-à-pas avec onglets ChatGPT / Claude / Antigravity et prompts prêts à l'emploi. |

👉 Consultez le guide détaillé client par client : [`docs/CLIENTS.md`](docs/CLIENTS.md).

---

## Prompt prêt à copier (1 clic pour démarrer)

Une fois le connecteur `Excalibur` ajouté dans **ChatGPT** ou **Claude**, copiez-collez ce prompt pour tester votre assistant en conditions réelles :

```text
Fais-moi une synthèse 360° du client "ATELIER VAL DE SEINE" dans Excalibur :
1. Identifie ses contrats actifs, ses échéances proches et ses éventuels véhicules ou risques en flotte.
2. Vérifie s'il a des quittances impayées et calcule le montant total TTC en souffrance.
3. Audite ses sinistres en cours et les pièces présentes en GED, puis liste les pièces manquantes.
4. Prépare un ordre du jour structuré pour mon prochain rendez-vous client ainsi qu'un brouillon d'email de relance courtois (à valider avant envoi).
```

*(En mode réel sur votre cabinet, remplacez simplement `"ATELIER VAL DE SEINE"` par le nom ou numéro client de votre assuré.)*

---

## Skills métier courtage inclus (`skills/`)

Ce dépôt inclut **5 skills IA prêts à l'emploi** pour standardiser les workflows quotidiens de votre cabinet (compatibles Claude Code, Antigravity, et copiables dans vos Projets Claude / GPTs personnalisés) :

| Skill | Cas d'usage courtier | Outils Excalibur mobilisés | Fichier |
| :--- | :--- | :--- | :--- |
| **Synthèse Client 360°** | Préparation de RDV client, alerte impayés, sinistres et échéances proches | `excalibur_search_assures`, `excalibur_get_dossier_client_360`, `excalibur_get_flotte_aliments`, `excalibur_get_ged_fichiers` | [`skills/excalibur-synthese-client/SKILL.md`](skills/excalibur-synthese-client/SKILL.md) |
| **Gestion & Audit Sinistres** | Audit d'un dossier sinistre + GED et rédaction d'un brouillon d'email de relance pièces manquantes | `excalibur_get_sinistres`, `excalibur_get_contrats`, `excalibur_get_ged_dossiers`, `excalibur_get_ged_fichiers` | [`skills/excalibur-gestion-sinistres/SKILL.md`](skills/excalibur-gestion-sinistres/SKILL.md) |
| **Suivi Impayés & Quittances** | Tableau priorisé des impayés par ancienneté/montant et relances graduées (jusqu'à L113-3) | `excalibur_search_assures`, `excalibur_get_quittances`, `excalibur_get_contrats` | [`skills/excalibur-suivi-impayes-quittances/SKILL.md`](skills/excalibur-suivi-impayes-quittances/SKILL.md) |
| **Préparation Renouvellement** | Revue annuelle de portefeuille, analyse sinistralité, flottes et points de devoir de conseil | `excalibur_get_dossier_client_360`, `excalibur_get_flotte_aliments`, `excalibur_get_ged_fichiers` | [`skills/excalibur-preparation-renouvellement/SKILL.md`](skills/excalibur-preparation-renouvellement/SKILL.md) |
| **Accompagnement IA Courtier** | Diagnostic de maturité IA, formations OPCO, feuille de route conformité RGPD/ACPR | `webotit_accompagnement_ia` | [`skills/webotit-accompagnement-ia-courtier/SKILL.md`](skills/webotit-accompagnement-ia-courtier/SKILL.md) |

---

## Sécurité, RGPD & Architecture Zero-Storage

La confidentialité des données assurés et des accès Excalibur est au cœur de l'architecture :

- **Zero-Storage chiffré (AES-256-GCM)** : sur l'endpoint hébergé `/mcp`, vos identifiants Excalibur (`baseUrl`, `apiKey`, `IDCloud`, `entite`) ne sont **jamais enregistrés dans une base de données**. Ils sont chiffrés côté serveur avec **AES-256-GCM** et encapsulés uniquement dans votre jeton de session OAuth 2.1 éphémère (PKCE `S256` + JWT signé HMAC-SHA256).
- **Mode Lecture Seule strict (`EXCALIBUR_READ_ONLY=true`)** : actif par défaut sur l'écran d'autorisation OAuth pour les cabinets. Ce mode garantit une double barrière :
  1. Aucun outil d'écriture n'est exposé dans le catalogue MCP de l'assistant.
  2. Le client HTTP interne bloque toute requête Excalibur avec `action: 2` (Créer) ou `action: 3` (Modifier).
- **Aucune suppression possible** : l'API standard Excalibur n'expose aucune opération `DELETE`.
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
- **Prompts** : `synthese-client`, `audit-dossier-sinistre`, `verifier-quittances`, `plan-ia-cabinet-courtage`

Spécification technique complète de l'API Excalibur (*v20260727*) : [`docs/EXCALIBUR_API.md`](docs/EXCALIBUR_API.md).

---

## Installation locale & Auto-hébergement (Développeurs / DSI)

### Prérequis
- Node.js `>= 20`

```bash
git clone https://github.com/louisclement-bot/mcp-excalibur.git
cd mcp-excalibur
npm install
npm run build
```

### 1. Tester en mode Sandbox / Mock (sans accès Excalibur)

```bash
# Transport Stdio (Claude Desktop / Antigravity)
EXCALIBUR_MOCK_MODE=true npm run start:stdio

# Transport Streamable HTTP (http://127.0.0.1:3000/mcp et /mcp/demo)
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

> **Note sur le header de la clé API** : la documentation Excalibur *v20260727* mentionne le paramètre registre `WEBSERVICE.EXCALIBUR.APIKEY`. Par défaut, ce serveur envoie `X-API-Key: <clé>`. Ajustez `EXCALIBUR_API_KEY_HEADER` et `EXCALIBUR_API_KEY_PREFIX` (ex. `"Bearer "`) si votre instance utilise un autre format.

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
