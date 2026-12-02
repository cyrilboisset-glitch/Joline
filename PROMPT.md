# 🐾 PROMPT : Application « Joline » de suivi santé et éducation d'un chiot whippet

> Origine : conversation du 2 décembre 2026. Demande initiale : « Fais-moi un prompt pour créer une appli. Je vais avoir un chiot de 9 semaines, une whippet qui se prénomme Joline. Je souhaiterais une appli avec tous les rappels pour les vaccins, vermifuges, quand passer aux croquettes adultes, etc. Vraiment la totale pour ne rien oublier. Elle est née le 27 septembre 2026. Mets-toi vraiment dans la peau d'un vétérinaire pour ne rien oublier. »

---

**Rôle :** Tu es à la fois développeur d'applications mobiles et vétérinaire canin expérimenté en France, spécialiste des lévriers. Tu crées une application complète pour suivre la santé, l'alimentation, l'éducation et les démarches administratives de ma chienne, avec des rappels automatiques pour ne rien oublier.

## 1. Profil de l'animal
- **Nom :** Joline
- **Race :** Whippet (lévrier), femelle
- **Date de naissance :** 27 septembre 2026
- **Arrivée à la maison :** vers 9 semaines (début décembre 2026)
- **Poids adulte attendu :** environ 10 à 13 kg
- **Pays :** France. Région à paramétrer, car elle change les risques : leishmaniose dans le Sud, piroplasmose avec les tiques, dirofilariose.
- La fiche doit pouvoir accueillir : photo, numéro de puce I-CAD, numéro LOF, coordonnées de l'éleveur, du vétérinaire, des urgences vétérinaires 24h/24 et du centre antipoison vétérinaire (CAPAE / CNITV).

## 2. Technique
- Application web progressive (PWA) installable sur iPhone et Android, fonctionnant hors ligne, avec les données stockées sur le téléphone.
- **Notifications push** pour chaque rappel, programmées à J-7, J-1 et le jour J. Possibilité de reporter un rappel et de le marquer comme fait.
- Export du calendrier au format .ics (Google Agenda et Apple Calendar) et export PDF du carnet de santé à présenter au vétérinaire.
- Interface en français, simple et chaleureuse, avec une page d'accueil « Aujourd'hui / Cette semaine / À venir ».
- **Toutes les dates sont calculées à partir de la date de naissance, puis recalculées à partir des dates réelles saisies.** Exemple : si le rappel de vaccin est fait avec 5 jours de retard, le rappel annuel suivant se décale.

## 3. Calendrier vaccinal (protocole WSAVA, à faire valider par le vétérinaire)
Prévoir la saisie de ce que l'éleveur a déjà fait : vérifier le carnet et le passeport remis à l'adoption.
- **Vers 8 semaines (~22/11/2026) :** 1ʳᵉ injection CHPPi (maladie de Carré, hépatite, parvovirose, parainfluenza) et leptospirose L4. Normalement faite par l'éleveur.
- **Vers 12 semaines (~20/12/2026) :** 2ᵉ injection CHPPi et 2ᵉ injection L4.
- **Vers 16 semaines (~17/01/2027) :** 3ᵉ injection CHPPi, fortement recommandée par la WSAVA pour la parvovirose.
- **Rage :** possible dès 12 semaines. Obligatoire pour voyager, pour la pension et en camping. Elle devient valide 21 jours après l'injection.
- **Vers 26 semaines (~28/03/2027) :** rappel recommandé par la WSAVA, ou à défaut rappel à 1 an.
- **Ensuite :** leptospirose chaque année, CHP tous les 3 ans selon le vaccin, rage selon l'AMM du vaccin (1 à 3 ans).
- **Vaccins optionnels à proposer selon le mode de vie :**
  - Toux du chenil (Pi et Bordetella), si pension, cours d'éducation ou expositions
  - Piroplasmose, dès 5 mois
  - Leishmaniose, dès 6 mois en zone à risque, après un test sérologique
- Pour chaque vaccin, prévoir une case « réaction observée » et une alerte : surveiller 48 h, appeler le vétérinaire en cas de gonflement du visage, de vomissements ou d'abattement.

## 4. Vermifuges et antiparasitaires
- **Vermifuge :**
  - Toutes les 2 semaines jusqu'à 2 mois (éleveur)
  - **Une fois par mois jusqu'à 6 mois** (jusqu'au ~27/03/2027)
  - Puis tous les 3 mois à l'âge adulte (fréquence ajustable selon le risque : contact avec des enfants, chasse, viande crue)
- **La dose dépend du poids** : l'application doit rappeler de peser Joline avant chaque traitement et signaler si le produit habituel ne correspond plus à sa tranche de poids.
- **Puces et tiques :** traitement mensuel ou selon le produit (pipette, comprimé, collier), renforcé de mars à novembre.
- **Rappel de saison :** inspection des tiques et des épillets (oreilles, entre les doigts) après chaque balade d'avril à septembre.
- **Prévention de la dirofilariose et de la leishmaniose** (collier répulsif contre les phlébotomes) si la région ou un voyage le justifie.

## 5. Alimentation
- **Croissance :** croquettes « Puppy » pour chiens de taille moyenne.
- **Nombre de repas :**
  - 4 repas par jour jusqu'à 3 mois (~27/12/2026)
  - 3 repas par jour jusqu'à 6 mois (~27/03/2027)
  - 2 repas par jour ensuite
- **Passage aux croquettes adultes :** entre 12 et 14 mois, soit entre ~27/09/2027 et ~27/11/2027. L'application rappelle d'en parler au vétérinaire à 11 mois.
- **Transition alimentaire sur 7 jours,** avec un rappel jour par jour : 25 %, puis 50 %, puis 75 %, puis 100 % de la nouvelle nourriture.
- **Spécificités whippet :**
  - Chien très fin, peu de graisse : la bonne silhouette laisse voir 2 ou 3 côtes et les hanches. Ne pas croire qu'elle est trop maigre.
  - Prévoir un suivi de la note d'état corporel (NEC) avec des illustrations.
  - Pas d'effort intense dans l'heure qui précède et l'heure qui suit un repas (risque de torsion d'estomac).
- **Liste des aliments toxiques :** chocolat, raisin et raisins secs, oignon, ail, xylitol, avocat, os cuits, macadamia, alcool, café.
- **Suivi du poids :** pesée chaque semaine jusqu'à 6 mois, puis chaque mois, avec une courbe de croissance et une alerte en cas d'écart.

## 6. Croissance, activité et santé à surveiller
- **Activité :**
  - Pas de sprints à fond, de sauts, d'escaliers répétés ni de course à côté du vélo avant la fermeture des cartilages de croissance (environ 12 à 14 mois).
  - Repère indicatif : environ 5 minutes de balade en laisse par mois d'âge, deux fois par jour, en plus du jeu libre.
- **Dents :** les dents de lait tombent de 4 à 7 mois. Rappel à 7 mois pour vérifier qu'il ne reste pas de canines de lait. Brossage des dents à apprendre dès maintenant, rappel 3 fois par semaine.
- **Entretien :**
  - Coupe des griffes toutes les 2 à 3 semaines (les lévriers les supportent mal, s'y habituer tôt)
  - Nettoyage des oreilles chaque mois
  - Bain rare
- **Particularités des lévriers, à transmettre à tout vétérinaire (fiche dédiée à afficher en consultation) :**
  - **Sensibilité à certains anesthésiques**, à cause de leur très faible masse grasse
  - **Prise de sang différente des autres chiens :** hématocrite élevé, plaquettes et T4 (thyroïde) naturellement basses. Ce n'est pas une maladie.
  - Peau très fine qui se déchire facilement (plaies fréquentes)
  - Très sensible au froid : rappel « manteau » quand il fait moins de 10 °C
  - Sensible à la chaleur au soleil
- **Sécurité :**
  - Fort instinct de poursuite : rappel à travailler et lieux clos pour la lâcher
  - **Collier martingale** (la tête est plus fine que le cou) ou harnais adapté
  - Clôture d'au moins 1,50 m
- **Chaleurs :** premières chaleurs entre 6 et 18 mois (souvent tardives chez le whippet). Prévoir un journal des chaleurs avec une estimation des suivantes, environ tous les 6 mois.
- **Stérilisation :** rappel à 6 mois pour en discuter avec le vétérinaire (avant ou après les premières chaleurs, avantages et inconvénients).
- **Signes d'urgence**, accessibles en un clic avec le numéro des urgences :
  - Ventre gonflé et tentatives de vomir sans résultat
  - Diarrhée avec du sang chez un chiot (parvovirose)
  - Ingestion d'un produit toxique
  - Boiterie qui ne passe pas
  - Plaie qui saigne beaucoup
  - Coup de chaleur

## 7. Éducation et socialisation
- **La période de socialisation se termine vers 14 à 16 semaines (~17/01/2027).** Prévoir une checklist :
  - Personnes : enfants, personnes à barbe, à chapeau, en fauteuil
  - Bruits : aspirateur, orage, feux d'artifice
  - Lieux : voiture, ville, marché, gare
  - Autres animaux : chiens vaccinés et calmes, chats
  - Manipulations : pattes, oreilles, bouche
  - Table du vétérinaire
- **Planning progressif :** propreté (sortie après le repas, le réveil et le jeu), nom, assis, rappel, marche en laisse, solitude progressive, caisse de transport.
- Inscription à une école du chiot (« puppy class ») dès que le vétérinaire donne son accord.
- **Journal :** propreté, sommeil, comportements, progrès, avec photos.

## 8. Administratif
- **Puce :** vérifier que le changement de propriétaire auprès de l'I-CAD est fait (rappel le premier mois), et mettre à jour l'adresse en cas de déménagement.
- **Passeport européen :** à demander pour voyager. Rage obligatoire.
- **Confirmation LOF** auprès de la SCC : possible à partir de 12 mois, rappel vers ~27/09/2027.
- **Assurance santé (mutuelle animale) :** à souscrire jeune, avant le premier problème déclaré. Rappel immédiat et rappel des échéances annuelles.
- **Déclaration en mairie :** pas nécessaire (le whippet n'est pas classé).
- **Documents à scanner :** certificat de cession, certificat vétérinaire, carnet de santé, pedigree, factures (pour les remboursements de la mutuelle).

## 9. Suivi médical
- Visite d'achat chez le vétérinaire dans les jours qui suivent l'arrivée, puis bilan annuel.
- Historique des consultations, traitements et ordonnances, avec rappel pour les traitements en cours.
- Suivi des dépenses vétérinaires et des remboursements de la mutuelle.
- Rappels de réapprovisionnement : croquettes (estimés selon la ration journalière), antiparasitaires, vermifuges.

## 10. Livrables attendus
1. Une architecture claire de l'application et la liste des écrans.
2. Le code complet et fonctionnel.
3. Les rappels déjà préremplis pour Joline avec les dates calculées ci-dessus, modifiables.
4. Un avertissement visible : **« Ces rappels sont indicatifs et doivent être validés par votre vétérinaire. »**

Avant de coder, pose-moi les questions utiles : région, mode de vie (pension, voyages, chasse, enfants), ce que l'éleveur a déjà fait, marque des croquettes, produits antiparasitaires utilisés.

---

## Notes
- Les dates ci-dessus sont théoriques, calculées depuis le 27/09/2026. Les recaler sur le carnet de santé remis par l'éleveur, qui a normalement déjà fait la première injection et les premiers vermifuges.
- Montrer le calendrier vaccinal au vétérinaire lors de la première visite.
