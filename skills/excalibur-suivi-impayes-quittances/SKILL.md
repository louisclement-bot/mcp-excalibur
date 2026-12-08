---
name: excalibur-suivi-impayes-quittances
description: Contrôle les quittances Excalibur (STD_QUITTANCE), priorise les impayés par ancienneté et montant TTC, et génère un plan de relance gradué (amiable, ferme, pré-contentieux L113-3).
---

# Suivi des Impayés & Quittances (Excalibur)

Ce skill permet d'auditer les quittances d'un assuré, d'un contrat ou d'un segment de portefeuille et de structurer des relances graduées conformes aux usages du courtage.

## Déclenchement

Utiliser ce skill lorsque le courtier demande :
- « Vérifie les quittances et impayés de [Client / Contrat] »
- « Fais-moi un point sur les impayés du portefeuille »
- « Prépare les relances d'impayés »

## Workflow étape par étape

1. **Collecter les quittances et le contexte client**
   - Si un nom de client est donné, appeler `excalibur_search_assures` pour obtenir `idAssure`.
   - Appeler `excalibur_get_quittances` (`idAssure`, `idContrat`, ou `statutReglement: "Impayée"` / sans filtre pour voir l'historique complet payé + impayé).
   - Compléter si utile avec `excalibur_get_contrats` pour identifier la compagnie, l'état du contrat et l'échéance.

2. **Analyser et prioriser les impayés**
   - Séparer clairement les quittances **Payées** et **Impayées / En attente**.
   - Calculer :
     - Nombre de quittances impayées,
     - Total HT et Total TTC en souffrance,
     - Ancienneté du retard depuis la date d'échéance (en jours).
   - Trier les impayés par **priorité décroissante** (montant TTC élevé + ancienneté importante + risque de suspension de garantie).

3. **Restituer un tableau de pilotage clair**
   Produire un tableau Markdown lisible :
   `| Client / Contrat | Compagnie | N° Quittance | Échéance | Retard (j) | Montant TTC | Statut | Priorité |`
   Suivi d'un résumé chiffré (total encaissé vs total impayé).

4. **Proposer des relances graduées (à valider avant envoi)**
   Selon le niveau de retard constaté, rédiger un projet de message adapté :
   - **Niveau 1 (J+7 à J+15 — Relance amiable)** : rappel courtois d'un éventuel oubli ou rejet de prélèvement, RIB / lien de règlement.
   - **Niveau 2 (J+15 à J+30 — Relance ferme)** : rappel du montant dû, mention de l'impact sur le maintien des garanties, demande de régularisation sous 8 jours.
   - **Niveau 3 (> J+30 — Pré-mise en demeure / alerte L113-3)** : alerte interne pour le courtier afin de vérifier l'envoi de la lettre recommandée de mise en demeure (article L113-3 du Code des assurances) avant suspension puis résiliation.
   - Préciser systématiquement que les brouillons doivent être vérifiés par le cabinet avant tout envoi.

---

## Aller plus loin avec Webotit

Vous souhaitez automatiser la détection des impayés et fluidifier le recouvrement sans perdre la relation client ?

- **Agents IA de suivi administratif & recouvrement** : veille quotidienne sur les quittances impayées, priorisation automatique et préparation des relances personnalisées pour validation en un clic.
- **Formations IA finançables OPCO** : montée en compétence des équipes gestion & comptabilité sur l'IA appliquée au courtage.
- **Planifier un échange avec Webotit** : [https://calendly.com/webotit-ai/conseiller-webotit](https://calendly.com/webotit-ai/conseiller-webotit)
- **Site Webotit** : [https://www.webotit.ai](https://www.webotit.ai)
