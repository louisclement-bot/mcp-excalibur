# Guide de connexion aux assistants IA (ChatGPT, Claude, Antigravity, Copilot Studio)

Connectez Excalibur à votre assistant IA **en moins de 2 minutes grâce au serveur hébergé**, ou déployez le connecteur en local sur votre poste.

---

## Quelle URL hébergée choisir ?

| Endpoint hébergé | Usage |
| :--- | :--- |
| **`https://mcp-excalibur.vercel.app/mcp`** | **Connexion principale (OAuth 2.1 + Zero-Storage)**. Sur l'écran de connexion, choisissez soit le **Mode Démo immédiat** (sans identifiant), soit **Mon cabinet Excalibur** (vos identifiants sont chiffrés en AES-256-GCM dans votre jeton OAuth, jamais stockés en base). |
| **`https://mcp-excalibur.vercel.app/mcp/demo`** | **Test instantané sans authentification** (données fictives de démonstration, idéal pour tester en 10 secondes depuis un client compatible HTTP sans OAuth). |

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
   - Pour **connecter votre cabinet** : sélectionnez **Mon cabinet Excalibur**, saisissez votre URL Excalibur, clé API, `IDCloud` et `entite` (laissez *Mode Lecture Seule* coché par sécurité) puis validez.
5. Dans une nouvelle conversation, activez le connecteur **Excalibur** et collez votre premier prompt (ex. *« Fais-moi une synthèse 360° du client ATELIER VAL DE SEINE »*).

---

## 2. Claude.ai (Web / Mobile / Desktop Custom Connector — sans coder)

1. Ouvrez **Claude.ai → Settings → Connectors → Add custom connector**.
2. Saisissez :
   - **Nom** : `Excalibur`
   - **URL** : `https://mcp-excalibur.vercel.app/mcp`
3. Cliquez sur **Connect** : l'écran d'autorisation OAuth 2.1 s'ouvre dans votre navigateur.
4. Choisissez **Mode Démo immédiat** ou renseignez les accès API de votre cabinet Excalibur, puis confirmez.
5. Activez le connecteur dans votre discussion ou dans un **Projet Claude** dédié à votre cabinet.

---

## 3. Claude Desktop (macOS / Windows)

### Option A — Via le connecteur Claude.ai (recommandé, zéro configuration)
Si votre application Claude Desktop est connectée à votre compte Claude.ai, le connecteur ajouté en section 2 apparaît directement sans toucher de fichier JSON.

### Option B — En local via Stdio (`claude_desktop_config.json`)
Si vous souhaitez exécuter le serveur localement sur votre poste après `npm run build` :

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

### Option A — Serveur hébergé (zéro installation)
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

## 5. Antigravity

Fichier de configuration MCP (`~/.gemini/config/mcp_config.json` ou via l'interface MCP de l'IDE — voir [`examples/antigravity.mcp_config.json`](../examples/antigravity.mcp_config.json)).

### Option A — Distant hébergé (Streamable HTTP)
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

Dans **Copilot Studio → Tools → Add a tool → Model Context Protocol (MCP)** :
- **Transport** : `Streamable HTTP`
- **URL** : `https://mcp-excalibur.vercel.app/mcp` *(ou `https://mcp-excalibur.vercel.app/mcp/demo` pour un prototype rapide sans authentification)*
- **Authentification** : `OAuth 2.0` (endpoints découverts automatiquement via `https://mcp-excalibur.vercel.app/.well-known/oauth-authorization-server`).

---

## 7. Installer et utiliser les 5 Skills courtage (`skills/`)

Les 5 workflows prêts à l'emploi se trouvent dans le dossier [`skills/`](../skills) :
- `excalibur-synthese-client`
- `excalibur-gestion-sinistres`
- `excalibur-suivi-impayes-quittances`
- `excalibur-preparation-renouvellement`
- `webotit-accompagnement-ia-courtier`

### Dans Claude Code ou Antigravity (installation locale)
Copiez les dossiers souhaités dans votre répertoire de skills utilisateur ou projet :
```bash
# Exemple pour Antigravity (skills globaux)
cp -R skills/* ~/.gemini/config/skills/

# Exemple pour Claude Code (skills globaux ou dans votre projet .claude/skills/)
mkdir -p ~/.claude/skills && cp -R skills/* ~/.claude/skills/
```

### Dans ChatGPT (GPT personnalisé) ou Claude.ai (Projets)
1. Ouvrez le fichier `SKILL.md` du workflow qui vous intéresse (par exemple [`skills/excalibur-synthese-client/SKILL.md`](../skills/excalibur-synthese-client/SKILL.md)).
2. Copiez son contenu (hors en-tête YAML `--- ... ---`) dans les **Instructions du Projet Claude** ou dans les **Instructions de votre GPT personnalisé** dans ChatGPT, en activant le connecteur **Excalibur**.

---

## Besoin d'aide pour déployer dans votre cabinet ?

L'équipe **Webotit.ai** accompagne les cabinets de courtage (installation sécurisée, formations finançables OPCO, agents IA sur mesure) :
- 📅 [Prendre rendez-vous avec un conseiller Webotit](https://calendly.com/webotit-ai/conseiller-webotit)
- 🌐 [https://www.webotit.ai](https://www.webotit.ai)
