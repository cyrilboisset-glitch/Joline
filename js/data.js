// Contenu vétérinaire de l'application.
// Les délais sont indicatifs (protocoles WSAVA / pratique courante en France)
// et doivent être validés par le vétérinaire traitant.

export const CATS = {
  vaccin: { label: 'Vaccins', icon: '💉' },
  vermifuge: { label: 'Vermifuges', icon: '🪱' },
  parasites: { label: 'Puces & tiques', icon: '🕷️' },
  alimentation: { label: 'Alimentation', icon: '🥣' },
  sante: { label: 'Santé & suivi', icon: '🩺' },
  soins: { label: 'Entretien', icon: '✂️' },
  education: { label: 'Éducation', icon: '🎓' },
  admin: { label: 'Administratif', icon: '📄' },
};

// ---------------------------------------------------------------------------
// Rappels ponctuels. `at` : { from: 'birth' | 'arrival' | 'insurance' | <id>,
// days?, months? }. Si `from` désigne un autre rappel, la date se recale sur
// sa date réelle dès qu'il est marqué fait.
// ---------------------------------------------------------------------------
export const ONE_SHOTS = [
  {
    id: 'verif_carnet', cat: 'admin', at: { from: 'arrival', days: 0 },
    title: "Vérifier les documents remis par l'éleveur",
    details: `À l'arrivée, vous devez avoir reçu :
• le certificat de cession (ou la facture) ;
• le certificat vétérinaire de bonne santé (obligatoire) ;
• le carnet de santé ou le passeport, avec les vaccins et les vermifuges déjà faits ;
• la carte d'identification I-CAD (puce), au moins provisoire ;
• le document d'information sur la race et l'attestation de naissance LOF.
Saisissez dans l'appli les vaccins et les vermifuges déjà faits, en les marquant « Fait le… » à la date réelle : tout le calendrier se recale.`,
  },
  {
    id: 'equipement', cat: 'soins', at: { from: 'arrival', days: 0 },
    title: 'Équipement spécial lévrier',
    details: `• Un collier martingale (la tête du whippet est plus fine que son cou : un collier classique glisse) ou un harnais bien ajusté.
• Un manteau ou un pull : elle a très peu de graisse et un poil ras. Elle a froid dès 10 °C, surtout quand elle ne bouge pas.
• Un couchage épais et moelleux (risque d'escarres sur les os saillants), un plaid.
• Une caisse de transport ou un parc, des jouets à mâchouiller adaptés à la dentition.
• Une gamelle stable et des croquettes Puppy identiques à celles de l'éleveur pour commencer.`,
  },
  {
    id: 'visite_arrivee', cat: 'sante', at: { from: 'arrival', days: 3 },
    title: "Visite vétérinaire d'arrivée",
    details: `Dans les jours qui suivent l'arrivée :
• examen complet (cœur, hernie ombilicale, dents, yeux, peau) ;
• lecture de la puce ;
• établissement du plan de vaccination et de vermifugation ;
• conseils alimentaires et pesée.
Apportez le carnet de santé, le certificat vétérinaire et la fiche « Particularités des lévriers » (onglet Infos).
Le délai légal pour signaler un vice rédhibitoire ou une maladie contagieuse est court : consultez rapidement.`,
  },
  {
    id: 'icad', cat: 'admin', at: { from: 'arrival', days: 7 },
    title: 'Changement de propriétaire I-CAD',
    details: `L'éleveur déclare la cession à l'I-CAD et vous recevez ensuite la carte d'identification à votre nom.
Si vous n'avez rien reçu sous 1 mois, contactez l'éleveur ou l'I-CAD (i-cad.fr).
Pensez à mettre à jour votre adresse et votre téléphone à chaque déménagement : c'est ce qui permet de retrouver un chien perdu.`,
  },
  {
    id: 'mutuelle', cat: 'admin', at: { from: 'arrival', days: 7 },
    title: 'Souscrire une assurance santé',
    details: `À souscrire jeune, avant tout problème de santé déclaré (exclusions des maladies antérieures).
Comparez :
• le plafond annuel ;
• le taux de remboursement ;
• la franchise ;
• les délais de carence ;
• la prise en charge de la prévention (vaccins, stérilisation) ;
• l'âge limite de souscription.
Les lévriers se blessent souvent : peau fine et courses rapides. Une bonne couverture accident est utile.
Renseignez la date de souscription dans Réglages pour être prévenu de l'échéance.`,
  },
  {
    id: 'v1', cat: 'vaccin', at: { from: 'birth', days: 56 },
    title: '1ʳᵉ injection CHPPi + leptospirose (8 semaines)',
    details: `CHPPi : maladie de Carré, hépatite de Rubarth, parvovirose, parainfluenza. L4 : leptospirose.
Normalement faite par l'éleveur vers 8 semaines. Si elle figure sur le carnet, marquez-la « Fait le… » à la date réelle : les injections suivantes se recalent automatiquement.`,
  },
  {
    id: 'v2', cat: 'vaccin', at: { from: 'v1', days: 28 },
    title: '2ᵉ injection CHPPi + leptospirose (12 semaines)',
    details: `La 2ᵉ injection de leptospirose est indispensable : une seule injection ne protège pas.
Surveillez Joline pendant 48 h après le vaccin. Une petite fatigue est normale. Appelez le vétérinaire en cas de gonflement du visage, de vomissements, de difficultés à respirer ou d'abattement marqué.
Les balades en ville et les sorties avec d'autres chiens vaccinés restent possibles avec l'accord du vétérinaire : la socialisation ne doit pas attendre la fin des vaccins.`,
  },
  {
    id: 'rage', cat: 'vaccin', at: { from: 'birth', days: 84 },
    title: 'Vaccin contre la rage',
    details: `Possible dès 12 semaines, souvent le même jour qu'une injection CHPPi.
Il est obligatoire pour voyager hors de France (avec le passeport européen) et souvent exigé en pension, en camping, en exposition et en concours.
La protection légale commence 21 jours après la première injection.
Rappels selon le vaccin utilisé (1 à 3 ans) : réglez la durée dans Réglages.`,
  },
  {
    id: 'v3', cat: 'vaccin', at: { from: 'v2', days: 28 },
    title: '3ᵉ injection CHPPi (16 semaines)',
    details: `Recommandée par la WSAVA : les anticorps transmis par la mère peuvent neutraliser les injections faites avant 16 semaines.
C'est la meilleure garantie contre la parvovirose, souvent mortelle chez le chiot.
En attendant, évitez les endroits très fréquentés par des chiens inconnus : aires de jeux pour chiens, crottes.`,
  },
  {
    id: 'v26', cat: 'vaccin', at: { from: 'birth', days: 182 },
    title: 'Rappel des 6 mois (26 semaines)',
    details: `La WSAVA recommande un rappel CHPPi entre 26 et 52 semaines pour rattraper un chiot mal protégé par la primo-vaccination.
Certains vétérinaires le font à 1 an. Suivez son protocole et ajustez la date avec « Reporter ».
Les rappels annuels (leptospirose) et triennaux (CHP) se calent sur ce rappel.`,
  },
  {
    id: 'passeport', cat: 'admin', at: { from: 'rage', days: 0 }, when: (p) => p.voyages,
    title: 'Passeport européen',
    details: `Il est délivré par le vétérinaire. Il est obligatoire pour voyager dans l'Union européenne, avec une puce lisible et une rage valide (au moins 21 jours après la primo-vaccination).
Hors UE, renseignez-vous plusieurs mois à l'avance : un titrage des anticorps antirabiques peut être exigé.`,
  },
  {
    id: 'puppy_class', cat: 'education', at: { from: 'v2', days: 7 },
    title: "Inscription à l'école du chiot",
    details: `Choisissez une éducation positive (sans coercition) : les whippets sont sensibles et se ferment face à la brusquerie.
Objectifs :
• jouer avec des chiots de son âge ;
• apprendre les codes canins ;
• travailler le rappel, très important chez un lévrier.
Demandez au vétérinaire à partir de quand c'est possible.`,
  },
  {
    id: 'repas3', cat: 'alimentation', at: { from: 'birth', months: 3 },
    title: 'Passer de 4 à 3 repas par jour',
    details: `À 3 mois, répartissez la même ration quotidienne en 3 repas, par exemple 7 h, 12 h et 19 h.
La ration journalière augmente avec le poids : suivez le tableau du paquet selon le poids actuel et le poids adulte attendu (environ 10 à 13 kg), puis ajustez selon la silhouette (NEC).`,
  },
  {
    id: 'social_alerte', cat: 'education', at: { from: 'birth', days: 98 },
    title: 'Plus que 2 semaines de période de socialisation',
    details: `La période sensible se referme vers 14 à 16 semaines. Ce que Joline découvre calmement maintenant, elle l'acceptera toute sa vie.
Ouvrez Éducation > Socialisation et complétez les expériences qui manquent : bruits, personnes variées, voiture, manipulations.`,
  },
  {
    id: 'social_fin', cat: 'education', at: { from: 'birth', days: 112 },
    title: 'Fin de la période clé de socialisation',
    details: `La socialisation continue toute la vie, mais elle demande désormais plus de patience.
Continuez les sorties variées et positives, surtout pendant la phase de « peur » de l'adolescence, vers 6 à 14 mois.`,
  },
  {
    id: 'piro1', cat: 'vaccin', at: { from: 'birth', days: 152 }, when: (p) => p.tiques,
    title: 'Vaccin piroplasmose : 1ʳᵉ injection (5 mois)',
    details: `La piroplasmose (babésiose) est transmise par les tiques. Elle est fréquente en France, surtout au printemps et à l'automne, et peut être mortelle.
Le vaccin réduit la gravité de la maladie mais ne remplace pas l'antiparasitaire contre les tiques.
Sachez reconnaître les signes : fièvre, abattement, urines foncées couleur café, gencives pâles. C'est une urgence.`,
  },
  {
    id: 'piro2', cat: 'vaccin', at: { from: 'piro1', days: 21 }, when: (p) => p.tiques,
    title: 'Vaccin piroplasmose : 2ᵉ injection',
    details: "Deuxième injection 3 à 4 semaines après la première, puis rappels réguliers.",
  },
  {
    id: 'leish_test', cat: 'sante', at: { from: 'birth', days: 182 }, when: (p) => p.sud,
    title: 'Test leishmaniose avant vaccination',
    details: `Zone à risque (Sud de la France, bassin méditerranéen). La leishmaniose est transmise par les phlébotomes de mai à octobre et se soigne mal.
Avant de vacciner, un test sanguin vérifie que Joline n'est pas déjà infectée.
Prévention indispensable même chez un chien vacciné : collier ou pipette répulsifs contre les phlébotomes, pas de sortie au crépuscule en été.
Parlez aussi au vétérinaire de la dirofilariose (ver du cœur, transmis par les moustiques).`,
  },
  {
    id: 'leish1', cat: 'vaccin', at: { from: 'leish_test', days: 7 }, when: (p) => p.sud,
    title: 'Vaccin leishmaniose',
    details: "À partir de 6 mois, si le test est négatif. Le protocole dépend du vaccin choisi par le vétérinaire. Rappel annuel.",
  },
  {
    id: 'repas2', cat: 'alimentation', at: { from: 'birth', months: 6 },
    title: 'Passer de 3 à 2 repas par jour',
    details: `À 6 mois, donnez 2 repas par jour, matin et soir, à garder à vie.
Pas d'effort intense dans l'heure qui précède et les 1 à 2 heures qui suivent un repas, pour limiter le risque de dilatation-torsion de l'estomac.`,
  },
  {
    id: 'sterilisation', cat: 'sante', at: { from: 'birth', months: 6 },
    title: 'Discuter de la stérilisation avec le vétérinaire',
    details: `Points à aborder :
• avant ou après les premières chaleurs ;
• protection contre les tumeurs mammaires et le pyomètre (infection de l'utérus) ;
• risques d'incontinence et de prise de poids ;
• projet d'élevage éventuel (LOF).
Chez le lévrier, l'anesthésie doit être adaptée (voir la fiche Particularités des lévriers).
Il n'existe pas de « bonne » réponse universelle : c'est une décision à prendre avec le vétérinaire.`,
  },
  {
    id: 'chaleurs', cat: 'sante', at: { from: 'birth', months: 6 },
    title: 'Surveiller les premières chaleurs',
    details: `Elles surviennent entre 6 et 18 mois, souvent tard chez le whippet.
Signes : vulve gonflée, pertes rosées à sanglantes, léchage fréquent, changement d'humeur, intérêt des mâles.
Elles durent environ 3 semaines, et la période fertile se situe en général entre le 10ᵉ et le 15ᵉ jour.
Gardez-la en laisse et tenue à l'écart des mâles pendant toute la durée.
Notez la date de début dans Santé > Chaleurs : l'appli estimera les suivantes.`,
  },
  {
    id: 'dents', cat: 'sante', at: { from: 'birth', months: 7 },
    title: 'Vérifier les dents de lait (7 mois)',
    details: `Les dents de lait tombent de 4 à 7 mois. À 7 mois, elles doivent toutes avoir disparu.
Une canine de lait encore présente à côté de la dent définitive doit être retirée par le vétérinaire : elle provoque tartre et mauvaise position des dents.
Continuez le brossage 3 fois par semaine avec un dentifrice pour chien.`,
  },
  {
    id: 'croq_parler', cat: 'alimentation', at: { from: 'birth', months: 11 },
    title: 'Préparer le passage aux croquettes adultes',
    details: `Le passage se fait entre 12 et 14 mois pour un chien de taille moyenne comme le whippet.
Parlez-en au vétérinaire et choisissez une gamme adulte de qualité pour chiens actifs de taille moyenne.
La transition se fera sur 7 jours : l'appli vous guidera jour par jour.`,
  },
  {
    id: 'lof', cat: 'admin', at: { from: 'birth', months: 12 },
    title: 'Confirmation LOF',
    details: `À partir de 12 mois, un juge habilité par la Société Centrale Canine examine Joline (confirmation) pour l'inscrire définitivement au LOF.
Indispensable en cas de projet d'élevage, utile pour les expositions et les courses.
Renseignez-vous auprès du club de race (lévriers) ou de la société canine régionale pour les dates.`,
  },
  {
    id: 'bilan_sanguin', cat: 'sante', at: { from: 'birth', months: 12 },
    title: 'Bilan sanguin de référence (conseillé)',
    details: `Chez les lévriers, la prise de sang est différente des autres chiens :
• hématocrite élevé ;
• plaquettes, globules blancs et T4 (thyroïde) plus bas ;
• créatinine plus haute.
Un bilan fait en bonne santé sert de référence pour interpréter les analyses futures et évite des diagnostics erronés.
Il peut être fait en même temps qu'un autre examen.`,
  },
  {
    id: 'croq_j1', cat: 'alimentation', at: { from: 'birth', months: 13 },
    title: 'Transition croquettes adultes : J1-J2 (25 % adulte)',
    details: `Mélangez 25 % de croquettes adultes et 75 % de croquettes Puppy.
Marquez ce rappel « Fait » le jour où vous commencez réellement : les étapes suivantes se recaleront.
En cas de selles molles, restez 2 jours de plus à l'étape en cours.`,
  },
  {
    id: 'croq_j3', cat: 'alimentation', at: { from: 'croq_j1', days: 2 },
    title: 'Transition croquettes adultes : J3-J4 (50 %)',
    details: "Mélangez 50 % de croquettes adultes et 50 % de croquettes Puppy.",
  },
  {
    id: 'croq_j5', cat: 'alimentation', at: { from: 'croq_j3', days: 2 },
    title: 'Transition croquettes adultes : J5-J6 (75 %)',
    details: "Mélangez 75 % de croquettes adultes et 25 % de croquettes Puppy.",
  },
  {
    id: 'croq_j7', cat: 'alimentation', at: { from: 'croq_j5', days: 2 },
    title: 'Transition croquettes adultes : J7 (100 %)',
    details: `Joline mange maintenant 100 % adulte. Recalculez la ration selon le paquet et son poids, puis ajustez selon la NEC.
Un whippet en forme laisse voir 2 à 3 côtes et la pointe des hanches.`,
  },
  {
    id: 'activite', cat: 'sante', at: { from: 'birth', months: 13 },
    title: 'Fin de croissance : reprise progressive des sprints',
    details: `Les cartilages de croissance se ferment vers 12 à 14 mois. Demandez au vétérinaire si Joline peut commencer les courses libres intenses, le cani-cross ou le coursing.
Reprenez progressivement : échauffement, terrain souple, jamais juste après un repas.`,
  },
];

// ---------------------------------------------------------------------------
// Rappels récurrents. `start` : premier rappel (même format que `at`).
// `every(profil, âgeEnJours)` : intervalle jusqu'au suivant, calculé à partir
// de la date réelle de la dernière fois.
// ---------------------------------------------------------------------------
export const SERIES = [
  {
    id: 'vermifuge', cat: 'vermifuge',
    title: 'Vermifuge',
    start: { from: 'birth', days: 61 },
    every: (p, age) => (age < 182 ? { months: 1 } : { months: Number(p.vermiMonths) || 3 }),
    everyLabel: (p) => `chaque mois jusqu'à 6 mois, puis tous les ${p.vermiMonths || 3} mois`,
    details: `L'éleveur vermifuge toutes les 2 semaines jusqu'à 2 mois. Ensuite : une fois par mois jusqu'à 6 mois, puis tous les 3 mois (ou selon le risque : contact avec de jeunes enfants, chasse, viande crue, mangeuse de crottes).
La dose dépend du poids : pesez Joline avant chaque prise et vérifiez la tranche de poids du produit.
Utilisez un vermifuge à large spectre, contre les vers ronds et plats, prescrit par le vétérinaire.`,
  },
  {
    id: 'antiparasitaire', cat: 'parasites',
    title: 'Antiparasitaire puces et tiques',
    start: { from: 'arrival', days: 0 },
    every: (p) => ({ days: Number(p.antiparasitDays) || 30 }),
    everyLabel: (p) => `tous les ${p.antiparasitDays || 30} jours`,
    details: `À donner toute l'année, et de façon impérative de mars à novembre. Intervalle selon le produit (1 à 3 mois) : réglez-le dans Réglages.
La dose dépend du poids : un chiot change de tranche très vite.
Après chaque balade, d'avril à octobre, inspectez la tête, les oreilles, les aisselles et entre les doigts à la recherche de tiques et d'épillets. Retirez les tiques avec un tire-tique.
Attention : les antiparasitaires pour chat ou certains produits naturels à base d'huiles essentielles peuvent être toxiques.`,
  },
  {
    id: 'pesee', cat: 'sante',
    title: 'Pesée de Joline',
    start: { from: 'arrival', days: 0 },
    every: (p, age) => (age < 182 ? { days: 7 } : { months: 1 }),
    everyLabel: () => "chaque semaine jusqu'à 6 mois, puis chaque mois",
    details: `Notez le poids dans Santé > Poids. Méthode simple : pesez-vous avec elle dans les bras, puis soustrayez votre poids.
Une perte de poids chez un chiot doit amener à consulter.
Jugez aussi la silhouette (NEC) : 2 à 3 côtes visibles, taille marquée, ventre remonté. C'est la norme chez le whippet.`,
  },
  {
    id: 'griffes', cat: 'soins',
    title: 'Coupe des griffes',
    start: { from: 'arrival', days: 10 },
    every: () => ({ days: 21 }),
    everyLabel: () => 'toutes les 3 semaines',
    details: `Les lévriers ont souvent les griffes longues et n'aiment pas qu'on les coupe : habituez Joline tout petit, avec des friandises, une ou deux griffes à la fois.
Coupez avant la partie rose (la pulpe). Une lime électrique est souvent mieux tolérée.
N'oubliez pas les ergots, à l'intérieur des pattes.`,
  },
  {
    id: 'oreilles', cat: 'soins',
    title: 'Contrôle et nettoyage des oreilles et des dents',
    start: { from: 'arrival', days: 14 },
    every: () => ({ months: 1 }),
    everyLabel: () => 'chaque mois',
    details: `Oreilles : regardez si elles sentent mauvais, sont rouges ou contiennent du cérumen foncé. Nettoyez avec un produit auriculaire (jamais de coton-tige au fond).
Dents : le brossage est à faire 3 fois par semaine. Ce rappel mensuel sert à vérifier le tartre et l'haleine. Les lévriers sont sujets aux problèmes dentaires.`,
  },
  {
    id: 'lepto_annuel', cat: 'vaccin',
    title: 'Rappel annuel leptospirose + bilan de santé',
    start: { from: 'v26', months: 12 },
    every: () => ({ months: 12 }),
    everyLabel: () => 'chaque année',
    details: `La leptospirose demande un rappel chaque année. C'est aussi l'occasion du bilan annuel :
• examen général, cœur, dents ;
• pesée ;
• adaptation de la prévention antiparasitaire ;
• rappels d'autres vaccins si besoin.`,
  },
  {
    id: 'chp', cat: 'vaccin',
    title: 'Rappel CHP (Carré, hépatite, parvovirose)',
    start: { from: 'v26', months: 36 },
    every: () => ({ months: 36 }),
    everyLabel: () => 'tous les 3 ans (selon le vaccin)',
    details: "Chez l'adulte, la WSAVA recommande un rappel CHP tous les 3 ans au plus souvent. Certains vaccins ou vétérinaires restent sur un rappel annuel : suivez le carnet.",
  },
  {
    id: 'rage_rappel', cat: 'vaccin',
    title: 'Rappel rage',
    start: (p) => ({ from: 'rage', months: (Number(p.rageYears) || 1) * 12 }),
    every: (p) => ({ months: (Number(p.rageYears) || 1) * 12 }),
    everyLabel: (p) => `tous les ${p.rageYears || 1} an(s) selon le vaccin`,
    details: `La durée de validité dépend du vaccin : elle est écrite sur le passeport. Un rappel en retard fait perdre la validité, et il faut alors recommencer la primo-vaccination avec un nouveau délai de 21 jours.
Réglez la durée dans Réglages.`,
  },
  {
    id: 'toux', cat: 'vaccin', when: (p) => p.pension,
    title: 'Vaccin toux du chenil (Pi + Bordetella)',
    start: { from: 'birth', days: 84 },
    every: () => ({ months: 12 }),
    everyLabel: () => 'chaque année',
    details: "Il est conseillé, et souvent exigé, en pension, en cours collectif, en exposition ou en concours. Il existe en version intranasale ou injectable. Il doit être fait au moins 1 à 3 semaines avant l'exposition selon le vaccin.",
  },
  {
    id: 'piro_rappel', cat: 'vaccin', when: (p) => p.tiques,
    title: 'Rappel piroplasmose',
    start: (p) => ({ from: 'piro2', months: Number(p.piroMonths) || 12 }),
    every: (p) => ({ months: Number(p.piroMonths) || 12 }),
    everyLabel: (p) => `tous les ${p.piroMonths || 12} mois`,
    details: "Le rappel est annuel, ou tous les 6 mois en zone de forte exposition, selon le vétérinaire. Idéalement avant les pics de tiques du printemps et de l'automne.",
  },
  {
    id: 'leish_rappel', cat: 'vaccin', when: (p) => p.sud,
    title: 'Rappel leishmaniose',
    start: { from: 'leish1', months: 12 },
    every: () => ({ months: 12 }),
    everyLabel: () => 'chaque année',
    details: "Rappel annuel, idéalement avant mai (début de l'activité des phlébotomes). Gardez la protection répulsive de mai à octobre.",
  },
  {
    id: 'mutuelle_echeance', cat: 'admin', when: (p) => !!p.insuranceDate,
    title: "Échéance de l'assurance santé",
    start: { from: 'insurance', months: 12 },
    every: () => ({ months: 12 }),
    everyLabel: () => 'chaque année',
    details: "Vérifiez les garanties, le plafond, la hausse de cotisation liée à l'âge, et comparez si besoin, en gardant en tête que les maladies déjà déclarées seront exclues chez un nouvel assureur.",
  },
];

// ---------------------------------------------------------------------------
// Conseils selon l'âge (en jours).
// ---------------------------------------------------------------------------
export const TIPS = [
  { max: 84, title: 'Arrivée et premières semaines', text: `• Gardez les croquettes de l'éleveur au moins 2 semaines ; si vous voulez en changer, faites une transition sur 7 jours.
• Propreté : sortez-la au réveil, après chaque repas, après le jeu et toutes les 1 à 2 heures. Félicitez-la dehors, ne la grondez jamais pour un accident.
• Elle a besoin de 18 à 20 heures de sommeil par jour : respectez ses siestes.
• Commencez tout de suite la socialisation et les manipulations douces : pattes, oreilles, bouche.` },
  { max: 112, title: 'Fenêtre de socialisation', text: `• C'est la période la plus importante de sa vie pour le comportement. Faites-lui découvrir chaque jour une nouveauté, toujours en douceur et avec des friandises.
• Apprentissage de la solitude : quelques minutes, puis allongez progressivement.
• Le rappel s'apprend maintenant : récompensez énormément. Chez un lévrier, l'instinct de poursuite viendra ensuite.` },
  { max: 213, title: 'Changement de dents', text: `• De 4 à 7 mois, les dents changent. Elle mâchouille beaucoup : donnez-lui des jouets adaptés et cachez les câbles et les chaussures.
• Balades en laisse : environ 5 minutes par mois d'âge, deux fois par jour, en plus du jeu libre.
• Évitez les sauts du canapé, les escaliers répétés et les sprints de longue durée.` },
  { max: 426, title: 'Adolescence', text: `• Entre 6 et 14 mois, une phase de peur et de « surdité sélective » est fréquente : restez patient et positif.
• Pas de liberté totale hors d'un lieu clos : un whippet lancé atteint 50 km/h et ne revient pas tant qu'il poursuit.
• Surveillez les premières chaleurs.` },
  { max: 99999, title: 'Adulte', text: `• Des courses libres en terrain clos et sûr (cynodrome, champ clôturé) lui font énormément de bien.
• Rappels de vaccins et bilan de santé une fois par an. Antiparasitaires réguliers.
• Silhouette : 2 à 3 côtes visibles, c'est normal pour un whippet en forme.` },
];

// ---------------------------------------------------------------------------
// Socialisation (avant 14-16 semaines). Objectif : 3 expériences positives par item.
// ---------------------------------------------------------------------------
export const SOCIAL = [
  { group: 'Personnes', items: [
    ['enfants', 'Enfants calmes'], ['bebe', 'Bébé ou tout-petit (vu de loin)'], ['hommes', 'Hommes avec une voix grave'],
    ['barbe', 'Personnes à barbe, chapeau, capuche'], ['lunettes', 'Lunettes de soleil, casque de moto'],
    ['canne', 'Canne, béquilles, fauteuil roulant, poussette'], ['uniforme', 'Uniforme (facteur, livreur)'], ['visiteurs', 'Visiteurs à la maison'],
  ] },
  { group: 'Animaux', items: [
    ['chiens_adultes', 'Chiens adultes calmes et vaccinés'], ['chiots', 'Chiots de son âge'], ['petits_chiens', 'Petits chiens (très important pour un lévrier)'],
    ['chats', 'Chats (indispensable chez un lévrier)'], ['animaux_ferme', 'Chevaux, vaches, poules (à distance)'], ['lapins', 'Petits animaux : lapins, rongeurs'],
  ] },
  { group: 'Bruits', items: [
    ['aspirateur', 'Aspirateur, sèche-cheveux'], ['orage', "Orage, feux d'artifice (enregistrement à bas volume)"], ['circulation', 'Circulation, klaxon, camion'],
    ['travaux', 'Perceuse, travaux'], ['sonnette', 'Sonnette, interphone'], ['vaisselle', 'Casseroles qui tombent'],
  ] },
  { group: 'Lieux', items: [
    ['voiture', 'Trajets en voiture (dans sa caisse)'], ['ville', 'Ville, trottoirs, foule'], ['marche', 'Marché, terrasse de café'],
    ['gare', 'Gare, transports en commun'], ['nature', 'Forêt, champ, plage'], ['veto_visite', 'Visite « pour rien » chez le vétérinaire'],
    ['sols', 'Sols variés : carrelage, grille, escaliers, pont'], ['ascenseur', 'Ascenseur'],
  ] },
  { group: 'Manipulations', items: [
    ['pattes', 'Toucher les pattes et les griffes'], ['oreilles_m', 'Regarder les oreilles'], ['bouche', 'Ouvrir la bouche, toucher les dents'],
    ['brosse', 'Brossage et brosse à dents'], ['table', 'Être posée sur une table et examinée'], ['manteau', 'Mettre un manteau, un harnais'],
    ['bain', 'Douche ou serviette'], ['muselière', 'Muselière (habitude positive, utile en course et chez le vétérinaire)'],
  ] },
];

export const TRAINING = [
  { id: 'nom', age: '9-10 sem.', label: 'Répondre à son nom' },
  { id: 'proprete', age: '9-16 sem.', label: 'Propreté (sorties régulières)' },
  { id: 'caisse', age: '9-12 sem.', label: 'Caisse ou parc associé au calme' },
  { id: 'assis', age: '10-12 sem.', label: 'Assis' },
  { id: 'rappel', age: 'dès 10 sem.', label: 'Rappel (sifflet ou mot, très récompensé)' },
  { id: 'laisse', age: '10-16 sem.', label: 'Marche en laisse détendue' },
  { id: 'solitude', age: '10-16 sem.', label: 'Rester seule progressivement' },
  { id: 'couche', age: '12-16 sem.', label: 'Couché' },
  { id: 'pas_bouger', age: '3-4 mois', label: 'Pas bouger' },
  { id: 'lache', age: '3-4 mois', label: "« Lâche » et « donne » (échange contre une friandise)" },
  { id: 'calme', age: '3-6 mois', label: 'Se calmer sur son tapis' },
  { id: 'rappel_distraction', age: '4-12 mois', label: 'Rappel malgré les distractions (longe de 10 m)' },
  { id: 'muselière_t', age: '4-6 mois', label: 'Port de muselière sans stress' },
];

export const TOXIC = [
  ['Chocolat, cacao', 'Très dangereux, surtout le chocolat noir : troubles cardiaques, convulsions.'],
  ['Raisin et raisins secs', 'Insuffisance rénale possible même en petite quantité.'],
  ['Xylitol', 'Présent dans les chewing-gums, bonbons et certains dentifrices humains : hypoglycémie et atteinte du foie très rapides.'],
  ['Oignon, ail, poireau, ciboulette', "Crus, cuits ou en poudre : destruction des globules rouges (anémie)."],
  ['Avocat', 'Troubles digestifs, voire cardiaques.'],
  ['Noix de macadamia', 'Faiblesse, tremblements, fièvre.'],
  ['Os cuits', 'Éclats : perforation ou occlusion intestinale.'],
  ['Alcool, pâte à pain crue', "Intoxication, ballonnement de l'estomac."],
  ['Café, thé, boissons énergisantes', 'Agitation, troubles cardiaques.'],
  ['Médicaments humains', 'Ibuprofène, paracétamol, aspirine : jamais sans avis vétérinaire.'],
  ['Antiparasitaires pour chat ou mal dosés', 'Neurotoxicité, surtout avec la perméthrine en cas de mauvais usage.'],
  ['Plantes', 'Lys, laurier-rose, if, muguet, dieffenbachia, chenilles processionnaires (urgence absolue si contact avec la langue).'],
  ['Produits ménagers, antigel, raticide', 'Urgence absolue : ne pas faire vomir sans avis, appeler immédiatement.'],
  ['Épillets (graminées sèches)', "Pas toxiques, mais ils migrent dans les oreilles, le nez et entre les doigts : consultez en cas de secouement de tête, d'éternuements ou de léchage d'une patte."],
];

export const EMERGENCY = [
  ['Ventre gonflé, tentatives de vomir sans résultat, agitation', "Suspicion de dilatation-torsion de l'estomac : chaque minute compte."],
  ['Diarrhée avec du sang, vomissements, abattement chez un chiot', 'Suspicion de parvovirose ou de déshydratation rapide.'],
  ['Ingestion d\'un produit toxique ou contact avec une chenille processionnaire', "Appelez le vétérinaire ou le centre antipoison avec l'emballage du produit."],
  ['Urines foncées (couleur café), fièvre, abattement, gencives pâles', 'Suspicion de piroplasmose.'],
  ['Plaie qui saigne beaucoup, plaie profonde ou déchirure de peau', 'Fréquent chez le lévrier (peau très fine) : comprimez et consultez.'],
  ['Respiration difficile, gencives bleues ou blanches', 'Urgence vitale.'],
  ['Halètement intense, chaleur, chute après un effort', 'Coup de chaleur : mettez-la à l\'ombre, mouillez-la à l\'eau fraîche (pas glacée) et partez chez le vétérinaire.'],
  ['Boiterie importante ou qui dure plus de 24 heures, patte qui ne porte plus', 'Possible fracture ou blessure de croissance.'],
  ['Convulsions, perte de connaissance', 'Notez la durée et appelez.'],
  ['Gonflement du visage, urticaire ou vomissements après un vaccin', 'Réaction allergique : appelez le vétérinaire.'],
  ['Ne mange plus depuis plus de 24 heures, ou plus de 12 heures pour un chiot', 'Consultez.'],
];

export const SIGHTHOUND = [
  ['Anesthésie', "Les lévriers ont très peu de graisse et métabolisent lentement certains anesthésiques, notamment les barbituriques comme le thiopental, à éviter. Ils sont aussi sensibles à l'hypothermie pendant et après l'opération. Ils doivent bénéficier d'un protocole adapté, d'un réchauffement et d'une surveillance du réveil."],
  ['Valeurs sanguines', 'Valeurs normales chez le lévrier : hématocrite et hémoglobine élevés, plaquettes plus basses, globules blancs (neutrophiles) plus bas, T4 totale basse (ce n\'est pas forcément une hypothyroïdie), créatinine plus haute, protéines totales plus basses.'],
  ['Peau', "Peau très fine qui se déchire facilement lors des courses et des jeux. Les sutures sont fréquentes : surveillez toute plaie."],
  ['Thermorégulation', 'Sensible au froid (manteau en dessous de 10 °C) et au coup de chaleur pendant les efforts en été.'],
  ['Silhouette', "Une maigreur apparente est normale : 2 à 3 côtes visibles. Il ne faut pas « engraisser » un whippet."],
  ['Pression artérielle', 'Naturellement plus élevée que chez les autres chiens.'],
  ['Comportement', "Fort instinct de poursuite : en lieu ouvert, elle ne revient pas tant qu'elle poursuit. Elle est sensible et peut être stressée par les contentions brusques : manipulez-la avec douceur."],
];

export const FEEDING = [
  ['Croissance', "Croquettes « Puppy » pour chiens de taille moyenne, de qualité (protéines animales en premier ingrédient). Gardez la même marque que l'éleveur au début."],
  ['Repas', "4 repas par jour jusqu'à 3 mois, 3 jusqu'à 6 mois, puis 2."],
  ['Ration', "Elle se calcule selon l'âge et le poids adulte attendu (environ 10 à 13 kg) : suivez le tableau du paquet, pesez les croquettes avec une balance, puis ajustez selon la NEC."],
  ['Passage aux croquettes adultes', "Entre 12 et 14 mois, avec une transition sur 7 jours (25 %, 50 %, 75 %, puis 100 %)."],
  ['NEC (note d\'état corporel)', "Idéal pour un whippet : 2 à 3 côtes visibles, pointe des hanches visible, taille bien marquée vue de dessus, ventre remonté. Trop maigre : toutes les côtes et les vertèbres saillantes, aucun muscle. Trop gros : côtes impossibles à sentir."],
  ['Eau', 'Eau fraîche à volonté, changée chaque jour.'],
  ['Friandises', "Pas plus de 10 % de la ration. Retirez l'équivalent de la gamelle en cas de séance d'éducation intense."],
  ['Effort et repas', "Pas de course dans l'heure qui précède et les 1 à 2 heures qui suivent un repas (risque de torsion d'estomac)."],
];

// Repères indicatifs de poids d'une femelle whippet [âge en semaines, min, max] en kg.
// Très variable selon les lignées : à interpréter avec la NEC et le vétérinaire.
export const WEIGHT_REF = [
  [8, 2.5, 4], [12, 4, 6], [16, 5.5, 7.5], [20, 6.5, 9], [26, 8, 11],
  [39, 9.5, 12.5], [52, 10, 13.5], [78, 10, 14],
];

export const ANTIPOISON = [
  { name: 'CNITV (centre antipoison vétérinaire, Lyon)', phone: '04 78 87 10 40' },
  { name: 'CAPAE-Ouest (antipoison animal, Nantes)', phone: '02 40 68 77 40' },
];
