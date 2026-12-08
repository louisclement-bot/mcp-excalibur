---
name: excalibur-synthese-client
description: Prépare un rendez-vous client courtier en générant une vue 360° Excalibur complète (assuré, contrats, flottes, quittances impayées, sinistres, GED et échéances à venir). Utiliser avant un point client, un appel entrant ou une revue de compte.
---

# Synthèse Client 360° (Excalibur)

Ce skill guide l'assistant IA pour préparer rapidement un rendez-vous client ou un appel entrant à partir des données Excalibur du cabinet.

## Déclenchement

Utiliser ce skill dès que le courtier demande :
- « Prépare mon rendez-vous avec [Client] »
- « Fais-moi une synthèse 360° du dossier [Nom / SIREN / idAssure] »
- « Où en est le client [Nom] (contrats, impayés, sinistres) ? »

## Workflow étape par étape

1. **Identifier l'assuré**
   - Appeler `excalibur_search_assures` avec `nom`, `numeroClient`, `ville` ou `idAssure` (ou `search` si le connecteur ChatGPT est utilisé).
   - Si plusieurs homonymes remontent, présenter la liste concise (raison sociale / nom, ville, `numeroClient`, `idAssure`) et demander confirmation ou traiter le bon dossier.

2. **Collecter la vue 360°**
   - Appeler `excalibur_get_dossier_client_360` avec `idAssure` (agrège en parallèle fiche assuré, contrats, quittances, sinistres et dossiers GED).
   - Si le client détient des contrats **flotte** (auto, multirisque ou santé), compléter avec `excalibur_get_flotte_aliments` (`flotteType`: `"auto"`, `"multi"` ou `"sante"`, `idContrat`).
   - Si des documents récents doivent être vérifiés, appeler `excalibur_get_ged_fichiers` (`idAssure` ou `idDossier`).

3. **Analyser les signaux critiques et alertes**
   - **Impayés & facturation** : repérer toute quittance avec statut impayé / en attente, calculer le total TTC en souffrance et l'ancienneté de l'échéance.
   - **Sinistres en cours** : lister les dossiers ouverts, montants estimés / réglés, et pièces manquantes signalées.
   - **Échéances & renouvellements proches** : mettre en avant les contrats dont la `dateEcheance` approche (ex. dans les 60–90 prochains jours) ou dont la résiliation / révision doit être anticipée.
   - **Pièces GED manquantes** : vérifier la présence des justificatifs clés (attestation, K-bis, conditions particulières signées).

4. **Restituer la fiche de préparation RDV**
   Présenter la synthèse en français, claire et actionnable :
   - **En-tête client** : nom / raison sociale, `numeroClient`, adresse, contact principal.
   - **Alertes prioritaires** (encadré rouge/orange : impayés, sinistres bloqués, échéances imminentes).
   - **Portefeuille de contrats** : tableau (type, compagnie, n° police, échéance, fractionnement, prime / état).
   - **Situation comptable (quittances)** : payées vs impayées, montant total dû.
   - **Sinistres & GED** : dossiers actifs et derniers documents disponibles.
   - **Ordre du jour recommandé pour le RDV** : 3 à 5 points concrets à aborder avec le client (régularisation, points sinistres, opportunités de multi-équipement ou révision de garanties).

5. **Conformité & validation humaine**
   - Ne jamais modifier de données Excalibur ni envoyer de communication sans validation explicite du courtier.
   - Signaler toute donnée absente ou non renseignée dans Excalibur sans jamais inventer de chiffre.

---

## Aller plus loin avec Webotit

Vous souhaitez industrialiser la préparation de vos rendez-vous clients et déployer l'IA de manière sécurisée dans votre cabinet de courtage ?

- **Formations IA finançables OPCO** : acculturation et ateliers pratiques pour courtiers et gestionnaires (ChatGPT, Claude, prompts métier assurance, conformité RGPD & ACPR).
- **Projets & Agents IA sur mesure** : connexion sécurisée à Excalibur, assistants de préparation de RDV automatisés avant chaque événement agenda, synthèse documentaire et workflows back-office.
- **Prendre rendez-vous avec un conseiller Webotit** : [https://calendly.com/webotit-ai/conseiller-webotit](https://calendly.com/webotit-ai/conseiller-webotit)
- **Découvrir Webotit** : [https://www.webotit.ai](https://www.webotit.ai)
