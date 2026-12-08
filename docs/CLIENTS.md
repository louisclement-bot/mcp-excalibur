# Guide de connexion aux assistants IA (ChatGPT, Claude, Antigravity, Microsoft Copilot)

Connectez Excalibur à votre assistant IA **en moins de 3 minutes grâce au portail guidé**, au connecteur hébergé ou à l'extension 1-clic Claude Desktop `.mcpb`.

---

## Avant de commencer : récupérer et tester vos 4 accès Excalibur

Pour connecter votre vrai cabinet Excalibur (en dehors du *Mode Démo*), il vous faut :
1. **URL des webservices** (ex. `https://votre-instance.excalibur-cloud.fr/excalibur/ws`)
2. **Clé API** (`WEBSERVICE.EXCALIBUR.APIKEY`)
3. **IDCloud** (5 caractères)
4. **Entité** (nom de la base de données Excalibur, ex. `TARIFICATEUR`)

### Où trouver la clé API dans Excalibur V11 ?
Dans Excalibur :  
`Configuration → Paramétrage global → Global (Toutes entités) → Paramétrage registre → webservice.excalibur.apikey → WEBSERVICE.EXCALIBUR.APIKEY`

### Tester vos accès en direct (Zéro stockage)
Avant même de configurer ChatGPT ou Claude, vous pouvez vérifier vos 4 paramètres sur **[`https://mcp-excalibur.vercel.app/#onboarding`](https://mcp-excalibur.vercel.app/#onboarding)** (onglet *« Tester mes vrais accès Excalibur maintenant »*) ou directement dans l'écran `/oauth/authorize`.  
L'endpoint **`POST /api/test-connection`** :
- normalise automatiquement l'URL (`/excalibur/ws`),
- auto-détecte le header HTTP de clé API (`X-API-Key`, `Authorization: Bearer`, `apikey`),
- vérifie la validité de l'`IDCloud` et de l'`entite` en lecture seule,
- **ne stocke jamais** ni ne renvoie votre clé API.

### Vous n'avez pas encore vos accès ? Modèle d'email pour Net-Consult
Copiez et envoyez cet email à votre interlocuteur Net-Consult International ou à votre informaticien :

```text
Objet : Demande d'accès Webservices API Excalibur (URL, IDCloud, Entité, Clé API)

Bonjour,

Dans le cadre de la connexion sécurisée de notre cabinet à notre assistant IA (connecteur open source Excalibur MCP en mode lecture seule), pourriez-vous nous communiquer ou confirmer nos 4 paramètres d'accès aux Webservices standards Excalibur :
1. L'URL de base des webservices (ex. https://.../excalibur/ws)
2. Notre IDCloud (code licence sur 5 caractères)
3. Le nom de notre entité (base de données Excalibur)
4. Notre clé API (WEBSERVICE.EXCALIBUR.APIKEY) ainsi que le header HTTP attendu (X-API-Key ou Authorization: Bearer)

Bien cordialement,
```

---

## Quelle méthode de connexion choisir ?

| Méthode / URL | Usage |
| :--- | :--- |
| **`https://mcp-excalibur.vercel.app/mcp`** | **Connexion principale OAuth 2.1 + Zero-Storage (recommandée)** — ChatGPT, **Claude (Web, Desktop Mac/Windows & Mobile)**, Copilot Studio, Claude Code, Antigravity. **Zéro accès à votre ordinateur** (pas d'avertissement d'extension locale). Permet de choisir le **Mode Démo** ou **Mon cabinet Excalibur** (identifiants chiffrés AES-256-GCM uniquement dans votre jeton OAuth). |
| **`https://mcp-excalibur.vercel.app/downloads/excalibur-mcp.mcpb`** | **Option 100 % locale Claude Desktop (DSI)** — exécution directe depuis le poste sans relais cloud (Mac / Windows, zéro terminal). |
| **`https://mcp-excalibur.vercel.app/mcp/demo`** | **Test instantané sans authentification** sur données fictives (`CABINET HORIZON COURTAGE SAS`, `ATELIER VAL DE SEINE SARL`, etc.). |

---

## 1. ChatGPT (Web / Desktop — sans coder)

ChatGPT prend en charge nativement l'URL distante avec OAuth 2.1 + PKCE et les outils `search` / `fetch` déjà intégrés dans `mcp-excalibur`.

1. Ouvrez **ChatGPT → Paramètres (Settings) → Apps & Connectors → Advanced settings** et activez **Developer Mode** *(disponible sur les offres Plus / Pro / Team / Business / Enterprise compatibles)*.
2. Cliquez sur **Create / Add custom MCP server**.
3. Renseignez :
   - **Nom** : `Excalibur`
   - **URL du serveur MCP** : `https://mcp-excalibur.vercel.app/mcp`
   - **Authentification** : `OAuth`
4. Validez : ChatGPT ouvre automatiquement l'écran de connexion sécurisé Webotit/Excalibur.
   - Pour **tester tout de suite** : sélectionnez **Mode Démo immédiat** et cliquez sur **Autoriser**.
   - Pour **connecter votre cabinet** : sélectionnez **Mon cabinet Excalibur**, cliquez au besoin sur **Tester mes accès Excalibur** pour vérifier vos identifiants en direct, laissez *Mode Lecture Seule* coché par sécurité et validez.
5. Dans une nouvelle conversation, activez le connecteur **Excalibur** et collez votre premier prompt (ex. *« Fais-moi une synthèse 360° du client ATELIER VAL DE SEINE »*).

---

## 2. Claude (Web, Desktop Mac/Windows & Mobile — Recommandé)

L'utilisation du **Connecteur personnalisé distant** est la méthode la plus simple et la plus rassurante : **aucun programme ne s'exécute sur votre ordinateur**, Claude n'affiche donc pas l'avertissement système d'accès à vos fichiers locaux, et le connecteur se synchronise automatiquement entre Claude.ai, Claude Desktop et l'application mobile.

1. Ouvrez **Claude.ai** (ou **Claude Desktop → Paramètres**) **→ Connectors → Add custom connector** *(Ajouter un connecteur personnalisé)*.
2. Saisissez :
   - **Nom** : `Excalibur`
   - **URL** : `https://mcp-excalibur.vercel.app/mcp`
3. Cliquez sur **Connect** : l'écran d'autorisation OAuth 2.1 s'ouvre dans votre navigateur.
4. Choisissez **Mode Démo immédiat** ou saisissez les 4 accès de votre cabinet Excalibur (testables en 1 clic), puis confirmez.
5. Activez le connecteur dans votre discussion ou dans un **Projet Claude** dédié à votre cabinet.

---

## 3. Claude Desktop — Options locales (DSI / sans relais cloud)

### Option A — Connecteur distant (Recommandé pour 95 % des cabinets)
Connectez simplement votre compte via la section 2 ci-dessus (`https://mcp-excalibur.vercel.app/mcp`) dans **Claude Desktop → Paramètres → Connecteurs** : zéro installation locale et aucun avertissement d'accès au poste.

### Option B — Extension 100 % locale `.mcpb` (DSI / flux directs poste → Excalibur)
> **À savoir avant l'installation :** pour toute extension `.mcpb` locale non issue du répertoire vérifié par Anthropic, Claude Desktop affiche automatiquement un message générique indiquant *« L'installation accordera à cette extension l'accès à tout ce qui se trouve sur votre ordinateur »* (car un `.mcpb` démarre un processus Node.js localement sur le poste). **Notre extension `mcp-excalibur` est open source et n'accède à aucun fichier de votre ordinateur** — elle appelle uniquement l'API Excalibur. Si votre cabinet n'a pas de contrainte d'exécution locale stricte, préférez l'**Option A (Connecteur distant)** qui évite totalement cet écran.

1. Téléchargez le module : [`https://mcp-excalibur.vercel.app/downloads/excalibur-mcp.mcpb`](https://mcp-excalibur.vercel.app/downloads/excalibur-mcp.mcpb).
2. **Double-cliquez** sur le fichier `excalibur-mcp.mcpb` : Claude Desktop l'installe automatiquement.
3. Dans les réglages de l'extension, choisissez le mode démo (`mock_mode`) ou renseignez votre `base_url`, `api_key`, `id_cloud` et `entite` (gardez `read_only` activé).

### Option C — En local via Stdio (`claude_desktop_config.json`)
Pour les développeurs exécutant le dépôt localement après `npm run build` :  
Éditez `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) ou `%APPDATA%\Claude\claude_desktop_config.json` (Windows) — modèle disponible dans [`examples/claude_desktop_config.json`](../examples/claude_desktop_config.json) :

```json
{
  "mcpServers": {
    "excalibur": {
      "command": "node",
      "args": [
        "/chemin/vers/mcp-excalibur/dist/stdio.js"
      ],
      "env": {
        "EXCALIBUR_MOCK_MODE": "false",
        "EXCALIBUR_BASE_URL": "https://votre-instance.excalibur-cloud.fr/excalibur/ws",
        "EXCALIBUR_API_KEY": "votre-cle-api",
        "EXCALIBUR_API_KEY_HEADER": "X-API-Key",
        "EXCALIBUR_ID_CLOUD": "XXXXX",
        "EXCALIBUR_ENTITE": "TARIFICATEUR",
        "EXCALIBUR_CALL_MODE": "endpoint",
        "EXCALIBUR_READ_ONLY": "true"
      }
    }
  }
}
```
Redémarrez ensuite Claude Desktop.

---

## 4. Claude Code (CLI)

### Option A — Serveur hébergé en 1 commande (zéro installation)
```bash
# Avec OAuth 2.1 (Mode Démo ou votre cabinet Excalibur)
claude mcp add --transport http excalibur https://mcp-excalibur.vercel.app/mcp

# Ou test instantané sans authentification (données fictives)
claude mcp add --transport http excalibur-demo https://mcp-excalibur.vercel.app/mcp/demo
```

### Option B — En local via Stdio
```bash
claude mcp add excalibur \
  -e EXCALIBUR_MOCK_MODE=true \
  -e EXCALIBUR_READ_ONLY=true \
  -- node /chemin/vers/mcp-excalibur/dist/stdio.js
```

---

## 5. Antigravity & Gemini CLI

Fichier de configuration MCP (`~/.gemini/config/mcp_config.json` ou via l'interface MCP de l'IDE — voir [`examples/antigravity.mcp_config.json`](../examples/antigravity.mcp_config.json)).

### Option A — Distant hébergé (Streamable HTTP, sans installation)
```json
{
  "mcpServers": {
    "excalibur": {
      "url": "https://mcp-excalibur.vercel.app/mcp"
    }
  }
}
```
*(Pour un essai immédiat sans authentification sur données fictives, utilisez `"url": "https://mcp-excalibur.vercel.app/mcp/demo"`.)*

### Option B — Local Stdio
```json
{
  "mcpServers": {
    "excalibur": {
      "command": "node",
      "args": [
        "/chemin/vers/mcp-excalibur/dist/stdio.js"
      ],
      "env": {
        "EXCALIBUR_MOCK_MODE": "true",
        "EXCALIBUR_READ_ONLY": "true"
      }
    }
  }
}
```

---

## 6. Microsoft Copilot Studio

Dans **Copilot Studio → Outils (Tools) → Ajouter un outil (Add a tool) → Model Context Protocol (MCP)** :
- **Transport** : `Streamable HTTP`
- **URL du serveur** : `https://mcp-excalibur.vercel.app/mcp` *(ou `https://mcp-excalibur.vercel.app/mcp/demo` pour un prototype rapide sans authentification)*
- **Authentification** : `OAuth 2.0` (endpoints découverts automatiquement via `https://mcp-excalibur.vercel.app/.well-known/oauth-authorization-server`).
- Validez puis publiez l'outil sur votre agent Copilot.

---

## 7. Installer et utiliser les 7 Skills courtage (`skills/`)

Les 7 workflows prêts à l'emploi se trouvent dans le dossier [`skills/`](../skills) :
1. `excalibur-onboarding-cabinet` — Onboarding pas-à-pas d'un cabinet Excalibur
2. `excalibur-synthese-client` — Préparation de RDV client & vue 360°
3. `excalibur-analyse-avis-echeance` — Analyse des avis d'échéance & justification des majorations assureurs
4. `excalibur-gestion-sinistres` — Audit sinistre + GED & email de relance pièces manquantes
5. `excalibur-suivi-impayes-quittances` — Contrôle des impayés & relances graduées
6. `excalibur-preparation-renouvellement` — Revue annuelle de portefeuille & renouvellement
7. `webotit-accompagnement-ia-courtier` — Diagnostic maturité IA, formations OPCO & conformité RGPD/ACPR

### Dans Claude Code ou Antigravity (installation locale)
Copiez les dossiers souhaités dans votre répertoire de skills utilisateur ou projet :
```bash
# Exemple pour Antigravity (skills globaux)
cp -R skills/* ~/.gemini/config/skills/

# Exemple pour Claude Code (skills globaux ou dans votre projet .claude/skills/)
mkdir -p ~/.claude/skills && cp -R skills/* ~/.claude/skills/
```

### Dans ChatGPT (GPT personnalisé), Copilot ou Claude.ai (Projets)
1. Ouvrez le fichier `SKILL.md` du workflow souhaité (par exemple [`skills/excalibur-onboarding-cabinet/SKILL.md`](../skills/excalibur-onboarding-cabinet/SKILL.md)).
2. Copiez son contenu (hors en-tête YAML `--- ... ---`) dans les **Instructions du Projet Claude**, les **Instructions de votre GPT personnalisé** dans ChatGPT, ou les instructions système de votre agent **Copilot**, en activant le connecteur **Excalibur**.

---

## Besoin d'aide pour déployer dans votre cabinet ?

L'équipe **Webotit.ai** accompagne les cabinets de courtage (installation sécurisée, formations finançables OPCO, agents IA sur mesure) :
- 📅 [Prendre rendez-vous avec un conseiller Webotit](https://calendly.com/webotit-ai/conseiller-webotit)
- 🌐 [https://www.webotit.ai](https://www.webotit.ai)
- ✉️ `louis-clement@webotit.ai`
