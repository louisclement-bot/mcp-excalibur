---
name: excalibur-gestion-sinistres
description: Audite un dossier sinistre Excalibur (STD_SINISTRE + GED), identifie les pièces justificatives manquantes et rédige un brouillon d'email de relance prêt à relire pour le client ou l'expert.
---

# Gestion & Audit de Sinistres (Excalibur)

Ce skill structure l'audit complet d'un dossier sinistre dans Excalibur et la préparation d'une relance rigoureuse tout en gardant le gestionnaire maître de l'envoi.

## Déclenchement

Utiliser ce skill lorsque le courtier ou gestionnaire sinistres demande :
- « Audite le sinistre [idSinistre / nom client] »
- « Quelles pièces manquent sur le dossier sinistre de [Client] ? »
- « Prépare un email de relance pour le sinistre [référence] »

## Workflow étape par étape

1. **Retrouver l'assuré et ses sinistres**
   - Si l'utilisateur fournit un nom ou une raison sociale, appeler d'abord `excalibur_search_assures` pour obtenir `idAssure`.
   - Appeler `excalibur_get_sinistres` avec `idSinistre`, `idAssure` ou `idContrat`.
   - Récupérer le contrat rattaché via `excalibur_get_contrats` (`idContrat`) pour connaître la compagnie, la police et les garanties concernées.

2. **Croiser avec la GED (dossiers & fichiers)**
   - Appeler `excalibur_get_ged_dossiers` (`idSinistre` ou `idAssure`).
   - Appeler `excalibur_get_ged_fichiers` (`idDossier`, `idAssure` ou `idContrat`) pour lister les pièces effectivement archivées (constat amiable, devis, factures, dépôt de plainte, rapport d'expertise, photos, RIB, etc.).

3. **Détecter les blocages et pièces manquantes**
   - Comparer les pièces attendues selon la nature du sinistre (auto, bris de glace, dégât des eaux, vol, RC Pro, santé/prévoyance) avec les fichiers trouvés en GED et les informations remontées dans `STD_SINISTRE`.
   - Classer les éléments en :
     - **Pièces reçues et validées** (présentes en GED).
     - **Pièces manquantes ou incomplètes** (à réclamer en priorité).
     - **Points d'attention** : franchise applicable, délai de déclaration, expertise en attente, tierce partie impliquée.

4. **Rédiger le brouillon de relance (Human-in-the-Loop)**
   - Rédiger un **projet d'email professionnel, courtois et précis** à destination de l'assuré (ou de l'expert / de la compagnie selon le besoin) comprenant :
     - Objet clair (Nom client + Référence sinistre + n° contrat).
     - Rappel synthétique du sinistre et de la date de survenance.
     - Liste à puces numérotée des pièces exactes restant à fournir.
     - Modalités pratiques de réponse et formule de politesse du cabinet.
   - Indiquer clairement qu'il s'agit d'un **brouillon à relire et valider avant envoi**.

5. **Mise à jour Excalibur (uniquement sur instruction)**
   - Si l'instance n'est pas en lecture seule (`EXCALIBUR_READ_ONLY=false`) et que le gestionnaire le demande explicitement, proposer les champs à mettre à jour via `excalibur_update_sinistre` avant d'exécuter l'écriture.

---

## Aller plus loin avec Webotit

Vous souhaitez réduire le temps de traitement de vos sinistres et automatiser le suivi documentaire ?

- **Automatisation back-office sinistres & emails** : analyse automatique des pièces reçues par email (OCR/IA), classement vers la GED, détection des manquants et génération de brouillons de relance prêts à envoyer.
- **Formations IA finançables OPCO** : ateliers dédiés aux équipes gestion & sinistres pour maîtriser l'IA au quotidien en toute conformité RGPD/ACPR.
- **Échanger avec un conseiller Webotit** : [https://calendly.com/webotit-ai/conseiller-webotit](https://calendly.com/webotit-ai/conseiller-webotit)
- **Découvrir Webotit** : [https://www.webotit.ai](https://www.webotit.ai)
