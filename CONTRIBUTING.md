# Contribuer à mcp-excalibur

Merci pour votre intérêt pour **mcp-excalibur** ! Toutes les contributions sont les bienvenues : corrections de bugs, nouveaux workflows courtage dans `skills/`, améliorations de la documentation ou support de nouveaux champs de l'API Excalibur.

*(Contributions are welcome in French or English. Please keep all test data strictly fictional and never commit real brokerage credentials or PDFs.)*

---

## 1. Installation pour le développement

Prérequis : Node.js `>= 20`.

```bash
git clone https://github.com/louisclement-bot/mcp-excalibur.git
cd mcp-excalibur
npm install
```

Lancez les vérifications locales avant de commencer :

```bash
npm run typecheck
npm run build
npm test
```

Pour tester le serveur en local avec des données fictives :

```bash
EXCALIBUR_MOCK_MODE=true npm run dev:http
# ou en Stdio :
EXCALIBUR_MOCK_MODE=true npm run dev:stdio
```

---

## 2. Règles strictes de confidentialité & sécurité

Ce dépôt est public et destiné aux cabinets de courtage en assurance :

1. **Aucune donnée réelle de cabinet ou d'assuré** : utilisez uniquement des entités fictives dans le mock backend, les tests et les exemples (`CABINET HORIZON COURTAGE SAS`, `ATELIER VAL DE SEINE SARL`, `@exemple-courtage.fr`, SIRET fictifs).
2. **Aucun secret ni fichier `.env`** : ne commitez jamais de clé API Excalibur, d'`IDCloud` réel, de secret OAuth ou de fichier `.env`.
3. **Aucun document propriétaire éditeur** : ne commitez pas de PDF ou document contractuel propriétaire dans le dépôt (`docs/source/` est ignoré par `.gitignore`).
4. **Aucun chemin personnel** : utilisez des chemins génériques (`/chemin/vers/mcp-excalibur/dist/stdio.js`) dans la documentation et les exemples.
5. **Respect du mode Lecture Seule (`EXCALIBUR_READ_ONLY`)** : tout nouvel outil d'écriture doit respecter la garde `EXCALIBUR_READ_ONLY` et déclarer les annotations MCP appropriées (`readOnlyHint`, `destructiveHint`).

---

## 3. Proposer une Pull Request

1. Créez une branche dédiée depuis `main` (`feat/...` ou `fix/...`).
2. Ajoutez ou mettez à jour les tests unitaires dans `tests/` pour couvrir vos modifications.
3. Vérifiez que tout passe sans erreur :
   ```bash
   npm run typecheck && npm run build && npm test
   ```
4. Ouvrez une Pull Request claire décrivant le contexte métier courtage ou le problème résolu.

---

## 4. Ajouter un Skill courtage (`skills/`)

Pour proposer un nouveau workflow métier dans `skills/<nom-du-skill>/SKILL.md` :
- Ajoutez un en-tête YAML valide avec `name` (identique au nom du dossier) et `description`.
- Documentez clairement les outils `excalibur_*` appelés et gardez une validation humaine avant toute action sensible (envoi d'email, écriture dans Excalibur).
- Référencez le nouveau skill dans le tableau du `README.md`.

---

## Contact

Ce projet open source est maintenu par **[Webotit.ai](https://www.webotit.ai)** (`louis-clement@webotit.ai`).
