---
name: excalibur-preparation-renouvellement
description: Prépare la revue annuelle de portefeuille et le renouvellement d'un contrat ou client Excalibur (contrats, flottes, sinistralité S/P, impayés, GED et points de renégociation).
---

# Préparation de Renouvellement & Revue Annuelle (Excalibur)

Ce skill accompagne le courtier dans l'audit annuel d'un compte client ou d'un contrat avant l'échéance principale (Loi Hamon, Loi Châtel, échéance annuelle entreprise).

## Déclenchement

Utiliser ce skill lorsque le courtier demande :
- « Prépare le renouvellement de [Client / Contrat] »
- « Fais une revue annuelle du portefeuille de [Client] »
- « Analyse la sinistralité et les contrats avant échéance pour [Client] »

## Workflow étape par étape

1. **Rassembler le périmètre complet du client**
   - Appeler `excalibur_search_assures` si besoin pour récupérer `idAssure`.
   - Appeler `excalibur_get_dossier_client_360` (`idAssure`) pour récupérer contrats, quittances, sinistres et GED.
   - Pour chaque contrat flotte détecté, appeler `excalibur_get_flotte_aliments` (`auto`, `multi` ou `sante`) afin de connaître l'état exact du parc (véhicules, sites ou bénéficiaires couverts).
   - Consulter `excalibur_get_ged_fichiers` pour vérifier si les dernières conditions particulières, tableaux de garanties ou relevés d'informations sont bien archivés.

2. **Analyser l'équilibre technique et commercial**
   - **Échéances & délais de préavis** : identifier la `dateEcheance`, le fractionnement et la compagnie porteuse de chaque police.
   - **Sinistralité (indicateurs S/P)** : croiser le volume des primes annuelles (via quittances) avec le nombre et le coût des sinistres ouverts/clos sur la période, en restant strictement factuel sur les chiffres disponibles dans Excalibur.
   - **Cohérence du risque** : vérifier s'il existe des écarts apparents (flotte non mise à jour, absence de pièces récentes en GED, doublons ou trous de couverture évidents entre polices).
   - **Situation de règlement** : vérifier qu'aucune quittance impayée ne bloque un avenant ou un transfert de portefeuille.

3. **Produire la note de préparation au renouvellement**
   Structurer la réponse en 4 blocs :
   - **Synthèse des polices à renouveler** (compagnie, n° police, échéance, prime connue, état).
   - **Bilan sinistralité & incidents de paiement**.
   - **Points de vigilance & devoir de conseil** : questions à poser au client (évolution CA, effectifs, parc véhicules, nouveaux locaux, besoins d'extension de garanties).
   - **Plan d'action courtier** : maintenir chez l'assureur actuel vs lancer un appel d'offres / comparatif marché, et préparer le RDV de renouvellement.

---

## Aller plus loin avec Webotit

Vous passez des heures à comparer des conditions générales, des tableaux de garanties santé ou des propositions RC Pro / MRH / Flottes lors de vos renouvellements ?

- **Comparateur IA de contrats sur mesure** : extraction et comparaison ligne à ligne de devis et conditions particulières (santé collective, prévoyance, RC Pro, MRH, flottes auto) avec synthèse prête pour votre fiche de devoir de conseil.
- **Formations IA finançables OPCO** : apprenez à vos chargés de clientèle à auditer des contrats et préparer leurs renouvellements 3x plus vite.
- **Prendre rendez-vous avec Webotit** : [https://calendly.com/webotit-ai/conseiller-webotit](https://calendly.com/webotit-ai/conseiller-webotit)
- **Site Webotit** : [https://www.webotit.ai](https://www.webotit.ai)
