# Documentation technique des API Excalibur (Net-Consult International)

> Synthèse technique de la spécification officielle **Excalibur Webservices Standards (*v20260727*)** éditée par Net-Consult International.
>
> *Note : les documents PDF propriétaires de l'éditeur ne sont pas redistribués dans ce dépôt open source. Contactez Net-Consult International via votre espace client Excalibur pour obtenir la documentation officielle et vos accès API.*

---

## 1. Prérequis commerciaux et techniques

- **Version Excalibur** : dernière version de l'application (Excalibur V11 / XI).
- **Offre requise** : **Extranet Client / Webservices API**.
- **Environnement de test (Sandbox)** : mis à disposition par Net-Consult pour les phases de développement et de recette.
- **Intégrité des données** : les opérations de suppression (`DELETE`) **ne sont pas exposées** via l'API.

---

## 2. Protocole et URLs d'appel

- **Protocole** : REST / JSON sur HTTP(S) avec la méthode **`POST`** uniquement.
- **URL de base** : `https://{baseURL}/excalibur/ws`
- **Deux modes d'appel supportés** :
  1. **Mode End Point** *(recommandé)* :
     ```
     POST https://{baseURL}/excalibur/ws/v1/{nom_du_web_service}
     ```
     Exemple : `POST https://{baseURL}/excalibur/ws/v1/STD_ASSURE`
  2. **Mode Paramètres** :
     ```
     POST https://{baseURL}/excalibur/ws
     ```
     avec la clé JSON `"WS": "{nom_du_web_service}"` à la racine de la requête.
- **Découverte dynamique de la liste des webservices** :
  ```
  POST https://{baseURL}/excalibur/ws/liste_ws_standards
  ```
  Payload :
  ```json
  {
    "parametres": {
      "action": 1,
      "listeWS": true
    },
    "IDCloud": "XXXXX"
  }
  ```

---

## 3. Authentification & Sécurité

La documentation v20260727 décrit trois mécanismes :

1. **Clé API (`API Key`) — actif par défaut** :
   - Paramétrée dans Excalibur via *Configuration → Paramétrage global → Global (Toutes entités) → Paramétrage registre → `webservice.excalibur.apikey` → `WEBSERVICE.EXCALIBUR.APIKEY`*.
   - Chaîne alphanumérique personnalisable donnant accès aux données.
   - Remarque importante : la documentation PDF ne précise pas explicitement le nom du header HTTP transportant cette clé (généralement `X-API-Key` ou `Authorization: Bearer <clé>` dans la collection Postman fournie par Net-Consult). Dans `mcp-excalibur`, le header et son préfixe sont donc configurables via `EXCALIBUR_API_KEY_HEADER` (défaut `X-API-Key`) et `EXCALIBUR_API_KEY_PREFIX`.
2. **Jeton utilisateur (`User Token`)** *(indiqué « en cours de développement » dans la v20260727)* : accès borné aux droits d'un utilisateur Excalibur, durée limitée.
3. **Jeton de service (`Service Token`)** *(indiqué « en cours de développement » dans la v20260727)* : accès automatisé avec durée de validité définie.

---

## 4. Structure générale d'une requête

### Paramètres communs

| Clé JSON | Emplacement | Obligatoire | Description |
| :--- | :--- | :--- | :--- |
| `WS` | Racine | Optionnel | Nom du webservice (mode Paramètres) |
| `IDCloud` | Racine | **Oui** | Clé de licence Cloud sur 5 caractères (ex. `"PREMI"` ou `"PREMIUM"`) |
| `parametres` | Racine | **Oui** | Objet regroupant les paramètres d'appel |
| `entite` | `parametres` | **Oui** | Nom de la base de données Excalibur (ex. `"TARIFICATEUR"`) |
| `action` | `parametres` | **Oui** | Code action : `1` Lire, `2` Créer, `3` Modifier, `51` Documentation, `52` Référentiel |
| `datas` | `parametres` | Conditionnel | Tableau d'objets contenant les données à créer ou modifier |

### Règles de typage et de format

- **Types JSON stricts** : numériques sans guillemets (`"idAssure": 12345`), chaînes, booléens, `null`.
- **Dates** : format `AAAAMMJJ` (8 chiffres, ex. `"19680825"`, `"20260420"`). Pour `dateEcheance` d'un contrat : `"JJ/MM"` (ex. `"01/06"`).
- **Balises JSON hiérarchiques (notation pointée)** : une balise documentée comme `general.contrat.compagnie` se traduit en objet imbriqué dans `datas[0]` :
  ```json
  "datas": [
    {
      "general": {
        "contrat": {
          "compagnie": "SWISSLIFE"
        }
      }
    }
  ]
  ```

### Exemples tirés de la documentation officielle

#### Lecture par identifiant (`action: 1`)
```json
{
  "parametres": {
    "entite": "TARIFICATEUR",
    "action": 1,
    "idAssure": 12345
  },
  "IDCloud": "XXXXX"
}
```

#### Recherche par critère (`action: 1` + `recherche`)
```json
{
  "parametres": {
    "entite": "TARIFICATEUR",
    "action": 1,
    "recherche": {
      "type": "nom",
      "nom": "net"
    }
  },
  "IDCloud": "XXXXX"
}
```
Pour `STD_ASSURE`, les clés de recherche documentées (p. 11–12) sont :
- `idAssure` (numérique), `idApporteur`
- `recherche.nom` (critère « commence par » sur nom ou raison sociale, max 50 car.)
- `recherche.ville` (critère « commence par » sur ville, max 30 car.)
- `recherche.numero` (attribut `numeroClient`, recherche stricte, max 30 car.)
- `recherche.numero_datecreation` (attributs `numeroClient` + `dateCreation` au format `AAAAMMJJ`)

#### Création d'assuré (`STD_ASSURE`, `action: 2`)
```json
{
  "parametres": {
    "entite": "TARIFICATEUR",
    "action": 2,
    "datas": [
      {
        "numeroClient": "",
        "raisonSociale": "",
        "civilite": "M",
        "nom": "TORVALDS",
        "prenom": "Linus",
        "dateNaissance": "19680825",
        "pays": "Italie"
      }
    ]
  },
  "IDCloud": "XXXXX"
}
```

#### Création de contrat (`STD_CONTRAT`, `action: 2`)
```json
{
  "parametres": {
    "entite": "TARIFICATEUR",
    "action": 2,
    "idAssure": 502,
    "typeContrat": "AUTO2",
    "datas": [
      {
        "general": {
          "contrat": {
            "compagnie": "SWISSLIFE",
            "numeroCompagnie": "XYZ5621aza",
            "dateEcheance": "01/06",
            "fractionnement": "Mensuel",
            "dateSouscription": "20260420",
            "dateEffet": "20260601",
            "depuis": "",
            "confie": 1
          },
          "cabinet": {
            "etat": "",
            "etatDepuis": "",
            "affaire": "Nouvelle"
          },
          "risque": {
            "vehicule": "PEUGEOT",
            "immatriculation": "AA-123-ZZ",
            "modele": "508"
          }
        }
      }
    ]
  },
  "IDCloud": "XXXXX"
}
```

---

## 5. Structure générale d'une réponse

Les codes HTTP utilisés sont principalement `200`, `400` et `500` (pas de codes partiels type `204` ou `404`).

```json
{
  "Parametres": { "...": "rappel des parametres envoyes" },
  "IDCloud": "XXXXX",
  "Statut": "OK",
  "Erreur": "",
  "Warning": "",
  "Resultat": {
    "Datas": [ { "...": "..." } ],
    "message": "OK - Création de [1] élément(s) réussie."
  },
  "Trace": "",
  "Information": ""
}
```

En cas d'échec : `"Statut": "KO"` avec un message explicatif dans `"Erreur"`.

---

## 6. Actions particulières : Documentation (`51`) et Référentiel (`52`)

- **Documentation (`action: 51`)** : renvoie une page HTML contenant trois tableaux :
  1. *Clés de recherche* (`Balise JSON`, `Libellé`, `Utilisation` : `Lire` / `Ajouter` / `Modifier` avec `x` = optionnel, `-` = interdit, `x` souligné = obligatoire)
  2. *Détails des champs disponibles pour la recherche* (`Balise JSON`, `Libellé`, `Type donnée`, `Taille`, `Format`, `Valeur par défaut`, `Observations`)
  3. *Champs disponibles* (incluant `Valeurs autorisées` et la mention *"Utilisez le web service en mode référentiel pour obtenir la liste des données."* lorsque le champ possède un référentiel)
- **Référentiel (`action: 52`)** : en passant `"balise": "<nom_balise>"` (ex. `"pays"`, `"compagnie"`, `"fractionnement"`, `"typeContrat"`), renvoie `Resultat.referentiel: [{ "code": "..." }]`.

---

## 7. Webservices standards disponibles

| Code webservice | Domaine | Opérations principales |
| :--- | :--- | :--- |
| `STD_ASSURE` | Assurés / Clients | Lire, rechercher, créer, modifier, doc, référentiel |
| `STD_CONTRAT` | Contrats | Lire, rechercher, créer, modifier, doc, référentiel |
| `STD_CONTRAT_ALIMENT_AUTO` | Aliments flotte automobile | Entrées/sorties véhicules d'un contrat flotte auto |
| `STD_CONTRAT_ALIMENT_MULTI` | Aliments flotte multirisque | Entrées/sorties risques d'un contrat flotte multi |
| `STD_CONTRAT_ALIMENT_SANTE` | Aliments flotte santé | Entrées/sorties bénéficiaires d'un contrat flotte santé |
| `STD_QUITTANCE` | Quittances / Facturation | Lire, rechercher, créer, doc |
| `STD_SINISTRE` | Sinistres | Déclarer, consulter, suivre les dossiers de sinistres |
| `STD_GED_DOSSIER` | GED / GEIDE Dossiers | Consulter, créer, modifier les dossiers GED |
| `STD_GED_FICHIER` | GED / GEIDE Fichiers | Consulter, créer, modifier les fichiers GED |

> Note : la liste évolutive exacte des codes déployés sur un tenant donné est retournée en temps réel par `liste_ws_standards` (accessible via l'outil MCP `excalibur_list_webservices`).
