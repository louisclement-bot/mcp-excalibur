---
name: excalibur-analyse-avis-echeance
description: Analyse les avis d'échéance Excalibur et décompose les augmentations de primes envoyées par les assureurs (HT vs taxes/CatNat, sinistralité S/P, mouvements de flotte, GED) pour rédiger l'explication client DDA et l'argumentaire de renégociation compagnie.
---

# Analyse des Avis d'Échéance & Justification des Augmentations (Excalibur)

Ce skill aide le courtier à auditer rapidement une hausse de cotisation annoncée sur un avis d'échéance (ou une nouvelle quittance Excalibur), à comprendre exactement **pourquoi la prime augmente**, puis à produire soit une explication transparente pour l'assuré (devoir de conseil DDA), soit une demande de dérogation / appel d'offres auprès de la compagnie.

## Déclenchement

Utiliser ce skill lorsque le courtier demande :
- « Explique-moi l'augmentation sur l'avis d'échéance de [Client] »
- « Comment justifier la hausse de [Compagnie] sur le contrat [X] ? »
- « Est-ce que cette majoration assureur (+X %) est justifiée ? »
- « Analyse ce nouvel avis d'échéance à [Montant] € par rapport à Excalibur »

## Workflow étape par étape

1. **Collecter et calculer la décomposition Excalibur**
   - Appeler `excalibur_analyser_avis_echeance` en fournissant `nomClient`, `idAssure` ou `idContrat`.
   - Si le courtier a collé ou déposé un **nouvel avis d'échéance PDF non encore saisi en quittance** dans Excalibur, passer obligatoirement `montantNouvelAvisTTC` (et si connu `montantNouvelAvisHT` et `periodeMoisNouvelAvis`).
   - En cas d'homonymie (`disambiguationRequired: true`), demander au courtier quel assuré analyser.
   - Si un avis d'échéance est détecté en GED (`piecesGedEcheance.avisEcheanceTrouves`), signaler le nom du fichier et appeler si besoin `excalibur_get_ged_fichiers` (`idFichier`) pour vérifier s'il contient une pièce téléchargeable.

2. **Séparer les 5 causes d'augmentation**
   Toujours distinguer factuellement ce qui est **prouvé dans Excalibur** de ce qui relève des **repères de branche** ou d'une **vérification sur le PDF** :
   - **a) Fiscalité & Taxes légales (dont surprime CatNat)** : comparer le taux de taxes N-1 vs N et `partTaxesDansHaussePourcent`. En MRH/MRP/Auto, rappeler notamment la hausse réglementaire de la surprime CatNat (ex. 12 % → 20 % en biens, 6 % → 9 % en auto).
   - **b) Indexation contractuelle** : vérifier les indices automatiques (FFB / Risques Industriels en MRP/MRH, PMSS en Santé/Prévoyance).
   - **c) Sinistralité du contrat (`ratioSPPourcent`)** : croiser les sinistres ouverts/clos (`coutTotalSinistres`) avec la prime HT annualisée N-1. Un S/P élevé (≥ 70 %) explique techniquement un redressement tarifaire.
   - **d) Évolution de l'assiette du risque ou du parc (`mouvementsFlotte`)** : identifier les entrées récentes de véhicules, sites ou bénéficiaires sur la période (et signaler tout risque potentiellement sorti encore facturé).
   - **e) Majoration tarifaire pure compagnie** : lorsque la prime HT augmente nettement (`> 5 %`) avec un S/P nul ou faible et sans mouvement de parc, qualifier la hausse comme **à contester ou renégocier**.

3. **Vérifier les délais légaux & points du PDF**
   - Rappeler le cadre applicable (`reperesBranche.cadreResiliation`) : Loi Châtel, Loi Hamon (> 1 an en MRH/Auto particuliers), Résiliation Infra-Annuelle (RIA Santé), ou préavis contractuel usuel de 2 mois en contrats professionnels.
   - Lister les vérifications à contrôler sur le PDF de l'avis d'échéance (ventilation HT/indexation/taxes/frais, assiette CA/effectifs déclarée, éventuelle modification unilatérale de franchises ou plafonds).

4. **Produire les deux livrables prêts à relire**
   - **Livrable 1 — Email pédagogique pour l'assuré (conforme DDA)** : expliquer clairement les chiffres N-1 vs N, séparer hausses légales/fiscales et évolution du risque ou du tarif, et présenter les options (maintien, ajustement de franchises/garanties, ou mise en concurrence en cours).
   - **Livrable 2 — Note / Email de négociation compagnie** *(si hausse HT injustifiée ou S/P faible)* : adresser à l'inspecteur ou au service renouvellement avec le ratio S/P factuel, la fidélité / l'équipement global du client dans le cabinet et une demande de dérogation ou de plafonnement à l'indice contractuel.
   - Préciser systématiquement que les brouillons doivent être validés par le courtier avant tout envoi.

---

## Aller plus loin avec Webotit

Vous traitez des dizaines d'avis d'échéance PDF chaque mois et voulez automatiser la lecture des majorations et le comparatif de garanties multi-compagnies ?

- **Comparateur IA de contrats & avis d'échéance sur mesure** : extraction automatique des PDF assureurs, détection des dérives tarifaires/franchises et préparation des fiches de devoir de conseil DDA.
- **Formations IA finançables OPCO** : ateliers pratiques sur vos vrais renouvellements pour équiper vos gestionnaires et chargés de clientèle.
- **Prendre rendez-vous avec Webotit (30 min)** : [https://calendly.com/webotit-ai/conseiller-webotit](https://calendly.com/webotit-ai/conseiller-webotit)
- **Site Webotit** : [https://www.webotit.ai](https://www.webotit.ai)
