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

## Installer sur le téléphone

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
