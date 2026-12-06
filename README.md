# Joline 🐾

Application de suivi santé et éducation de **Joline**, chiot whippet femelle née le **27 septembre 2026**.
Tous les rappels pour ne rien oublier : vaccins, vermifuges, puces et tiques, repas, passage aux croquettes adultes, socialisation, administratif.

> Les rappels sont indicatifs (protocoles WSAVA, pratique courante en France) et doivent être validés par le vétérinaire.

## Fonctionnalités

- **Accueil** : âge, dernier poids, rappels en retard, du jour, de la semaine et du mois, conseil adapté à l'âge.
- **Calendrier** : tous les rappels, filtrables par catégorie. Pour chacun :
  - « Fait le… », avec une note (lot du vaccin, réaction observée) ;
  - « Reporter » ;
  - rappels personnels.
  Les dates se **recalent sur les dates réelles** : si la 1ʳᵉ injection est faite le 25/11, la 2ᵉ passe au 23/12.
- **Vaccins** : CHPPi et L4 (8, 12 et 16 semaines), rage, rappel des 26 semaines, leptospirose chaque année, CHP tous les 3 ans. Selon le mode de vie : piroplasmose, leishmaniose, toux du chenil.
- **Récurrents** :
  - vermifuge : chaque mois jusqu'à 6 mois, puis tous les 3 mois ;
  - antiparasitaire ;
  - pesée : chaque semaine, puis chaque mois ;
  - griffes, oreilles et dents ;
  - échéance de l'assurance.
- **Alimentation** : 4, puis 3, puis 2 repas, et transition guidée vers les croquettes adultes sur 7 jours (12 à 14 mois).
- **Santé** :
  - courbe de poids avec repères indicatifs et alertes ;
  - consultations et dépenses ;
  - journal des chaleurs avec estimation des suivantes ;
  - **carnet imprimable en PDF**.
- **Éducation** : checklist de socialisation avec compte à rebours jusqu'à la fin de la période clé, apprentissages, journal.
- **Infos** : fiche « Particularités des lévriers » à montrer au vétérinaire (anesthésie, valeurs sanguines), aliments toxiques, signes d'urgence avec appel en un clic.
- **Rappels** :
  - export **.ics** vers Google Agenda ou Apple Calendrier, avec des alertes à J-7, J-1 et le jour J à 9 h ;
  - notifications locales à l'ouverture de l'appli.
- **Sauvegarde** : export et import d'un fichier JSON. Les données restent sur le téléphone.

## Une seule appli : Santé + Éducation, partagée entre deux téléphones 📱

L'APK `Joline.apk` réunit la partie **Santé** (racine du dépôt) et la partie **Éducation** (`education/`). Le bouton en haut à droite passe de l'une à l'autre. Les deux widgets sont fournis.

**Partage en direct** entre votre téléphone et celui de votre compagne (*Réglages* ou *Plus › Partage entre vos téléphones*) :
- une base Firebase Realtime Database gratuite sert de relais ;
- chaque donnée est datée, et la modification la plus récente gagne ;
- les listes (journal, pesées, séances, pipis, points) sont fusionnées : rien n'est perdu si les deux téléphones notent en même temps ;
- hors ligne, tout reste sur le téléphone et part au retour du réseau ;
- le code de partage (JOLINE1:…) donne accès aux données : ne le transmettez qu'à votre compagne.

## Partie Éducation 🎓

Dossier [`education/`](education/). C'est un programme quotidien d'**éducation et de dressage** en renforcement positif, adapté à l'âge de Joline, à ses progrès **et à son état du jour**.

- **Aujourd'hui** : bilan d'humeur, puis 5 exercices (ou 3) répartis en 5 familles :
  - focus (bases ou laisse) ;
  - rappel ;
  - découverte (socialisation ou soins) ;
  - calme ou bien-être ;
  - dressage (obéissance, tours, sport, jeux ou spécial lévrier).
  Un exercice peut être remplacé par un autre (🔄).
- **Bien-être (santé mentale)** :
  - humeur du jour et signes de stress. Le programme s'adapte : *fatiguée*, programme léger ; *stressée*, mode doux sans nouveauté ; *malade*, repos ; *très excitée*, on commence par le calme ;
  - un jour de repos par semaine ;
  - besoins quotidiens (flair, mastication, sommeil, jeu, contacts) ;
  - courbe des 14 derniers jours, alertes sur les périodes de peur, guide du langage corporel ;
  - garde-fous : nombre maximal de séances par jour ; arrêt pour la journée après 3 séances difficiles.
- **Points et récompenses** :
  - points pour les séances (l'effort compte aussi), les niveaux, les acquis, le programme terminé, le repos respecté, le bien-être et les séries ;
  - plafond quotidien des points d'entraînement, pour ne jamais pousser au surentraînement ;
  - 7 rangs, de « Chiot curieux » à « Légende des lévriers » ;
  - boutique de récompenses modifiable (jouet, balade, copain chien…).
- **Lien avec Calendrier congés** (*Plus › Mon planning*) :
  - le cycle matin / après-midi est calculé avec la même règle que le Calendrier ;
  - vos congés et fériés chômés arrivent en important le fichier « Exporter » du Calendrier ;
  - les séances sont placées dans vos moments libres : après 13 h 30 en poste du matin, avant 11 h en poste d'après-midi, toute la journée en repos ou en congé ;
  - une notification par séance ;
  - relais avec votre compagne, qui travaille le week-end et garde Joline en semaine pendant vos postes ; les jours de présence se règlent dans le planning ;
  - alerte quand une absence est trop longue pour son âge et que personne n'est là.
- **Guide de l'arrivée** :
  - avant le jour J : listes à cocher (maison, à emporter, documents à recevoir de l'éleveur), questions à poser, conseils pour le trajet ;
  - bouton « On est arrivés ! Débuter » : le guide suit ensuite l'heure réelle, étape par étape ;
  - journal en un geste (pipi, caca, accident, repas, sieste, réveil, jeu), avec le calcul de la prochaine sortie pipi et une alerte de sieste ;
  - programme heure par heure pour les 7 premiers jours, calé sur votre planning : repas, siestes, coucher, sortie de nuit ;
  - un thème par jour : décompression, routine, séparations, harnais, vétérinaire, découvertes, bilan ;
  - notifications des moments clés ;
  - éducation allégée : aucun exercice le jour J, puis 3 mini-séances.
- **69 exercices en 12 familles** : bases, rappel, laisse, calme, socialisation, soins, jeux, spécial lévrier, obéissance (au pied, stop, rester hors de vue, apport…), tours (patte, slalom, salut, ranger ses jouets…), sport adapté à la croissance (proprioception, cavaletti, initiation à l'agility et au coursing) et bien-être (menton posé, massage, balade-flair, routine du soir).
- **Album photo** (*Progrès › L'album*) :
  - import de plusieurs photos à la fois, avec la date de prise de vue lue dans la photo ;
  - chaque photo est rangée dans une phase d'éducation (arrivée, socialisation, premiers apprentissages, rappel et balades, adolescence, tours et dressage, sport, adulte, petits bonheurs), proposée selon son âge et modifiable ;
  - une légende, un exercice lié et une photo de couverture ;
  - l'album se construit en chapitres façon polaroïd, avec les exercices acquis pendant chaque période ;
  - export en **album web** (un seul fichier .html) ou en **pages images** 1080 × 1350 à partager ;
  - photos partagées avec l'autre téléphone quand le partage est activé.
- **Fiche d'exercice** : 3 niveaux, étapes, astuces, erreurs à éviter, vidéos YouTube, minuteur, clicker sonore, note de la séance.
- **Progrès** : séries, calendrier des 12 dernières semaines, 14 badges, avancement par famille.
- **Android** (`Joline-Education.apk`) :
  - rappel quotidien ;
  - **widget vert** : programme du jour, série, points, rang et prochain exercice.

## Application Android (APK)

À chaque modification de `main`, GitHub Actions construit l'APK et le publie dans les **Releases** du dépôt.

- Liens directs vers la dernière version :
  - `https://github.com/cyrilboisset-glitch/Joline/releases/latest/download/Joline.apk`
  - `https://github.com/cyrilboisset-glitch/Joline/releases/latest/download/Joline-Education.apk`
- Sur le téléphone : télécharger le fichier, l'ouvrir, puis autoriser « Installer des applis inconnues » pour le navigateur si Android le demande.
- Dans l'APK, les notifications sont programmées à J-7, J-1 et le jour J à 9 h, **même appli fermée**.

**Sauvegarde automatique** (*Réglages* ou *Plus › Sauvegarde automatique*) :
- un fichier par jour dans **Documents › Joline** du téléphone (les 10 derniers jours), qui reste même après une désinstallation ;
- avec le partage activé, une copie en ligne par jour, gardée 30 jours, photos comprises ;
- la sauvegarde Android (Google) de l'appli, sans les photos ;
- restauration en un geste depuis une copie en ligne ou un fichier, pour la santé et l'éducation ensemble.

**Mises à jour sans perte.** Ajoutez une clé de signature permanente dans *Settings › Secrets and variables › Actions* :
- `KEYSTORE_BASE64` : le fichier keystore encodé en base64 ;
- `KEYSTORE_PASSWORD` : son mot de passe (alias `joline`).

Les APK suivants s'installent alors par-dessus le précédent, sans désinstaller. Gardez une copie de la clé : sans elle, on ne peut plus publier de mise à jour installable par-dessus.

## Installer la version web sur le téléphone

1. Publier l'appli avec GitHub Pages : dans le dépôt, ouvrir **Settings**, puis **Pages**, choisir *Source : Deploy from a branch*, puis *main* et */ (root)*.
2. Ouvrir l'adresse indiquée (`https://<compte>.github.io/joline/`) sur le téléphone.
3. **iPhone** : dans Safari, toucher Partager, puis **Sur l'écran d'accueil**. **Android** : dans Chrome, ouvrir le menu ⋮ et choisir **Installer l'application**.
4. Dans Réglages : vérifier la date d'arrivée, cocher le mode de vie, renseigner les contacts, puis **exporter vers l'agenda**.

## Développement

```bash
npm start   # serveur local sur http://localhost:8080
npm test    # tests du calcul du calendrier
```

L'appli est écrite en HTML, CSS et JavaScript, sans dépendance ni étape de build.

- `js/data.js` : contenu vétérinaire (rappels, délais, textes).
- `js/schedule.js` : calcul des dates.
- `js/app.js` : interface.

Le cahier des charges d'origine se trouve dans [`PROMPT.md`](PROMPT.md).
