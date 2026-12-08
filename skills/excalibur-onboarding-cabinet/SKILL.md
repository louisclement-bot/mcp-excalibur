---
name: excalibur-onboarding-cabinet
description: Guide pas-à-pas un courtier en assurance non technique pour connecter son cabinet Excalibur à ChatGPT, Claude, Copilot ou Antigravity (prérequis Excalibur V11, récupération de la clé API, choix /mcp, /mcp/demo ou .mcpb, lecture seule, premiers tests et accompagnement Webotit).
---

# Onboarding Cabinet Excalibur (Pas-à-Pas Sans Code)

Ce skill accompagne un dirigeant de cabinet, directeur technique ou gestionnaire non technique de A à Z pour connecter son instance **Excalibur** à son assistant IA en toute sécurité.

## Déclenchement

Utiliser ce skill dès que l'utilisateur demande :
- « Comment connecter mon Excalibur à ChatGPT / Claude / Copilot ? »
- « Où trouver ma clé API, mon IDCloud ou mon entité dans Excalibur ? »
- « Aide-moi à configurer le connecteur Excalibur MCP pour mon cabinet »
- « Quels prérequis pour utiliser Excalibur avec l'IA ? »

## Workflow d'onboarding en 5 étapes

### Étape 1 — Vérifier les prérequis Excalibur
Expliquer simplement au courtier que deux conditions suffisent côté éditeur :
1. Disposer d'**Excalibur V11 (XI)** à jour.
2. Avoir l'option **Extranet Client / Webservices API** activée auprès de Net-Consult International.
*(S'il souhaite juste essayer immédiatement avant d'activer son cabinet, lui proposer le Mode Démo sans clé.)*

### Étape 2 — Récupérer les 4 accès Excalibur (ou demander à Net-Consult)
Pour connecter un vrai cabinet, 4 informations sont nécessaires :
1. **URL des webservices** (ex. `https://moncabinet.excalibur-cloud.fr/excalibur/ws`)
2. **Clé API** (`WEBSERVICE.EXCALIBUR.APIKEY`)
3. **IDCloud** (code licence Cloud sur 5 caractères)
4. **Entité** (nom de la base de données Excalibur, ex. `TARIFICATEUR`)

Indiquer le chemin exact dans Excalibur V11 pour retrouver ou paramétrer la clé API :
- `Configuration → Paramétrage global → Global (Toutes entités) → Paramétrage registre → webservice.excalibur.apikey → WEBSERVICE.EXCALIBUR.APIKEY`

Si le courtier n'a pas ces informations sous la main, lui fournir immédiatement ce modèle d'email prêt à envoyer :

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

Conseiller également au courtier qu'il peut vérifier ses 4 accès en direct (sans stockage) via l'assistant interactif sur `https://mcp-excalibur.vercel.app/#onboarding` (qui appelle `POST /api/test-connection` et détecte automatiquement le bon format d'URL et de header).

### Étape 3 — Choisir le mode de connexion adapté à son outil IA
Orienter le courtier vers l'option la plus simple selon son outil :
- **ChatGPT, Claude.ai (Web), Microsoft Copilot Studio, Antigravity, Claude Code** :
  - **URL OAuth 2.1 Zero-Storage** : `https://mcp-excalibur.vercel.app/mcp` *(permet de choisir le Mode Démo ou de saisir les 4 accès Excalibur, chiffrés en AES-256-GCM dans le jeton OAuth sans jamais être enregistrés en base de données)*.
- **Test instantané sans authentification (données fictives)** :
  - **URL Démo** : `https://mcp-excalibur.vercel.app/mcp/demo` *(idéal pour découvrir en 10 secondes sur un portefeuille fictif)*.
- **Claude Desktop (Mac / Windows) — Installation 1-clic sans terminal** :
  - **Extension `.mcpb`** : télécharger [`https://mcp-excalibur.vercel.app/downloads/excalibur-mcp.mcpb`](https://mcp-excalibur.vercel.app/downloads/excalibur-mcp.mcpb), double-cliquer pour l'ouvrir dans Claude Desktop et renseigner les paramètres dans l'interface graphique.

### Étape 4 — Activer la sécurité maximale par défaut (`EXCALIBUR_READ_ONLY=true`)
- Toujours recommander de laisser **Mode Lecture Seule (`EXCALIBUR_READ_ONLY=true`) activé** lors de la mise en route.
- Rassurer le courtier : en lecture seule, l'IA peut consulter les assurés, contrats, quittances, sinistres et la GED pour préparer des synthèses et brouillons d'emails, **sans jamais créer ni modifier de fiche dans Excalibur** (la suppression n'existe pas dans l'API Excalibur).

### Étape 5 — Lancer les premiers tests de fumée (*smoke tests*)
Une fois connecté, guider le courtier pour exécuter 2 vérifications immédiates :
1. Appeler `excalibur_list_webservices` (ou demander : *« Liste les webservices Excalibur disponibles sur ma connexion »*) pour confirmer que les webservices `STD_*` répondent.
2. Appeler `excalibur_search_assures` puis `excalibur_get_dossier_client_360` sur un dossier test (ex. *« ATELIER VAL DE SEINE »* en mode démo, ou un client connu du cabinet en mode réel) afin de vérifier l'affichage complet : contrats, quittances, sinistres et GED.

---

## Aller plus loin avec Webotit

Vous souhaitez déployer l'IA de façon structurée, rentable et conforme dans votre cabinet de courtage ?

- **Formations IA finançables OPCO** : prise en main de ChatGPT et Claude pour courtiers et gestionnaires, rédaction de prompts assurance, règles de confidentialité RGPD & ACPR.
- **Projets & Agents IA sur mesure** : connexion sécurisée à Excalibur, comparateurs IA de contrats (santé, prévoyance, RC Pro, MRH, flottes), automatisation du back-office sinistres & emails.
- **Réserver un diagnostic gratuit (30 min)** : [https://calendly.com/webotit-ai/conseiller-webotit](https://calendly.com/webotit-ai/conseiller-webotit)
- **Site Webotit** : [https://www.webotit.ai](https://www.webotit.ai)
- **Contact direct** : `louis-clement@webotit.ai`
