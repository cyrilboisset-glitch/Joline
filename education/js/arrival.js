// Guide de l'arrivée : préparation, jour J heure par heure, puis première semaine.
// Tout est calculé à partir de l'heure réelle et des événements notés (pipi, repas, sieste…).
import { addDays, diffDays, ageWeeks, today } from './plan.js';
import { dayInfo, toMin, fmtH, fmtDur, aloneWarning } from './work.js';

export const DEFAULT_ARRIVAL = { pickupDate: '2026-12-06', pickupTime: '10:00', leaveTime: '11:00', start: null, logs: [], checks: {} };

// ---------------------------------------------------------------------------
// Avant le jour J
// ---------------------------------------------------------------------------
export const PREP = [
  ['secu', '🔌 Maison sécurisée : câbles, produits ménagers, médicaments, chaussures, plantes toxiques (ficus, dieffenbachia, lys…) hors de portée'],
  ['coin', '🏠 Son coin repos prêt dans la pièce de vie : caisse ou parc, panier douillet, plaid (les whippets ont froid)'],
  ['nuit', '🌙 Pour les premières nuits, caisse ou panier près de votre lit : elle ne doit pas dormir seule loin de vous'],
  ['pipi', '🌿 Coin pipi choisi dehors, toujours le même, proche de la porte'],
  ['gamelles', '🥣 Gamelles eau et nourriture, et les croquettes de l\'éleveur (même marque pendant 2 à 3 semaines)'],
  ['jouets', '🦴 Jouets à mâcher adaptés aux chiots, un tapis de fouille, une peluche'],
  ['harnais', '🦺 Harnais en Y réglé petit, laisse légère, médaille avec votre numéro'],
  ['nettoyant', '🧽 Nettoyant enzymatique pour les accidents (pas de javel : son odeur attire au même endroit)'],
  ['veto', '🩺 Rendez-vous chez le vétérinaire dans les premiers jours (visite d\'achat)'],
  ['assurance', '📄 Assurance prête à démarrer le jour de l\'arrivée'],
  ['famille', '👪 Règles communes décidées : mots utilisés (« Oui ! », « Pipi », « Non » interdit), canapé ou pas, qui sort la nuit'],
];

export const BRING = [
  ['transport', '🧳 Caisse de transport attachée, ou une personne à l\'arrière pour la tenir sur un plaid'],
  ['serviettes', '🧻 Serviettes, essuie-tout et sacs (le mal des transports est fréquent)'],
  ['eau', '💧 Eau et une petite gamelle'],
  ['laisse', '🦺 Harnais et laisse'],
  ['tissu', '🧸 Un tissu ou une peluche à frotter sur sa mère et ses frères et sœurs (odeur rassurante)'],
];

export const DOCS = [
  ['cession', 'Attestation de cession (facture ou contrat de vente)'],
  ['certif', 'Certificat vétérinaire de bonne santé (obligatoire pour la vente)'],
  ['icad', 'Carte d\'identification I-CAD (puce), à mettre à votre nom'],
  ['carnet', 'Carnet de santé ou passeport : vaccins et vermifuges faits'],
  ['lof', 'Certificat de naissance LOF (pedigree), si elle est inscrite'],
  ['info', 'Document d\'information sur la race et les besoins du chiot'],
];

export const ASK = [
  'Heures et quantités des repas, marque exacte des croquettes (demandez un petit sac)',
  'Date et produit du dernier vermifuge et des vaccins',
  'Où et comment elle dort : seule, en groupe, en caisse ?',
  'Fait-elle déjà ses besoins dehors, sur papier, sur herbe ?',
  'Ce qu\'elle connaît déjà : bruits, voiture, enfants, autres animaux',
  'Ne pas lui donner de repas dans les 2 heures avant le départ (mal des transports)',
];

// ---------------------------------------------------------------------------
// Jour J : étapes à partir du clic sur « Débuter » (minutes)
// ---------------------------------------------------------------------------
export const ARRIVAL_STEPS = [
  [0, '🌿 Pipi avant tout', 'Avant d\'entrer, emmenez-la en laisse directement au coin pipi. Restez immobile et silencieux jusqu\'à 5 minutes. Dès qu\'elle fait : « Oui ! », caresse calme et friandise.'],
  [8, '🚪 Entrée en douceur', 'Une seule pièce pour commencer. Laissez-la explorer à son rythme, sans la porter ni l\'appeler sans cesse. Pas de visiteurs aujourd\'hui ; les enfants restent assis par terre et la laissent venir.'],
  [15, '💧 Montrer l\'eau', 'Montrez la gamelle d\'eau. Elle peut ne pas boire tout de suite : c\'est normal.'],
  [25, '🛏️ Découvrir son coin', 'Montrez la caisse ou le panier, porte ouverte, avec le tissu à l\'odeur de sa mère. Glissez des friandises à l\'intérieur et laissez-la y entrer seule. Ne fermez pas encore la porte.'],
  [40, '🌿 Pipi', 'Retour au coin pipi. Après le stress du voyage, elle a souvent besoin de sortir plus souvent.'],
  [50, '😴 Première sieste', 'Elle va probablement s\'effondrer. Laissez-la dormir là où elle s\'endort, sans la déranger. Profitez-en pour souffler !'],
  [60, '🍽️ Premier repas (si l\'heure s\'y prête)', 'Proposez une demi-ration des croquettes de l\'éleveur dans un coin calme. Si elle ne mange pas, retirez la gamelle après 15 minutes, sans vous inquiéter. 10 à 15 minutes après le repas : pipi.'],
  [120, '🎾 Jeu très calme', 'Au réveil : pipi immédiatement. Puis quelques minutes de jeu doux par terre avec une peluche. Les poursuites et les mains-jouets attendront.'],
  [180, '👃 Découverte du jardin', 'Si vous avez un jardin, petite exploration en laisse longue, à son rythme. Elle peut avoir peur de bruits nouveaux : restez neutre, ne la forcez pas.'],
  [240, '🧸 Mastication', 'Donnez un objet à mâcher. Mâcher apaise et prépare la sieste.'],
];

const DAY_THEMES = [
  { title: 'Jour 1 · Décompression', goals: ['Pas d\'exercice : juste découvrir, dormir, manger', 'Sortir pipi au réveil, après chaque repas et chaque jeu, et toutes les heures', 'Aucune visite, pas de sortie en ville'], tip: 'Elle vient de quitter sa mère et sa fratrie : pleurer, ne pas manger ou dormir beaucoup est normal le premier jour.' },
  { title: 'Jour 2 · La routine', goals: ['Mêmes heures de repas, de sorties et de siestes', 'Premiers jeux du prénom : 2 fois 2 minutes', 'Caisse ou panier : friandises à l\'intérieur, porte ouverte'], tip: 'Une routine prévisible est ce qui rassure le plus un chiot.' },
  { title: 'Jour 3 · Petites séparations', goals: ['Sortez de la pièce 30 secondes puis revenez, sans faire de fête', 'Porte de caisse fermée quelques secondes pendant qu\'elle mâche', 'Manipulations douces des pattes et des oreilles'], tip: 'Revenez toujours avant qu\'elle ne pleure : on construit la confiance.' },
  { title: 'Jour 4 · Le harnais', goals: ['Le harnais : le montrer, friandise, le poser 1 minute', 'Bruits du quotidien (aspirateur éloigné, sonnette) associés à des friandises', 'Absences de 2 à 5 minutes'], tip: 'Toujours plus court qu\'elle ne peut supporter : la réussite plutôt que la limite.' },
  { title: 'Jour 5 · Visite chez le vétérinaire', goals: ['Visite d\'achat : examen, vérification de la puce et du carnet', 'Apportez des friandises et son plaid', 'Le soir : grande sieste, journée calme'], tip: 'Faites de la salle d\'attente un moment agréable : friandises, sur vos genoux, loin des autres animaux.' },
  { title: 'Jour 6 · Premières découvertes', goals: ['Une visite calme d\'un proche, assis par terre', 'Portée dans les bras dans la rue 5 minutes : voir le monde sans le sol', 'Courts trajets en voiture'], tip: 'La période de socialisation se termine vers 12-14 semaines : de petites découvertes positives chaque jour.' },
  { title: 'Jour 7 · Bilan', goals: ['Absences de 10 à 20 minutes, avec un objet à mâcher', 'Programme d\'éducation normal, en séances de 2 à 3 minutes', 'Notez ce qui marche et ce qui l\'inquiète'], tip: 'Une semaine ! À partir de maintenant, le programme quotidien prend le relais.' },
];

// ---------------------------------------------------------------------------
// Calculs
// ---------------------------------------------------------------------------
const MEALS_10W = ['07:15', '12:00', '16:30', '20:00'];
const localDate = (ts) => { const d = new Date(ts); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const minOfDay = (ts) => { const d = new Date(ts); return d.getHours() * 60 + d.getMinutes(); };

export function arrivalState(state) {
  return { ...DEFAULT_ARRIVAL, ...(state.arrival || {}) };
}
export function startDate(state) {
  const a = arrivalState(state);
  return a.start ? localDate(a.start) : null;
}
// Jour du guide : 0 = jour de l'arrivée, … 6 = 7e jour ; null en dehors.
export function guideDay(state, date = today()) {
  const s = startDate(state);
  if (!s) return null;
  const d = diffDays(s, date);
  return d >= 0 && d < 7 ? d : null;
}
export const theme = (n) => DAY_THEMES[Math.max(0, Math.min(6, n))];

// Programme heure par heure d'une journée de la première semaine.
export function timeline(state, date) {
  const info = dayInfo(state, date);
  const n = guideDay(state, date) ?? 7;
  const a = arrivalState(state);
  const items = [];
  const push = (min, icon, title, text, extra = {}) => items.push({ min, icon, title, text, ...extra });
  const away = info.away;
  const during = (m) => away && m >= away[0] && m < away[1];
  const who = (m) => (during(m) ? (info.carer ? ` (${info.carer})` : ' ⚠️ vous êtes au travail') : '');
  const startMin = n === 0 && a.start ? minOfDay(a.start) : null;

  if (n === 0 && startMin !== null) {
    for (const [off, title, text] of ARRIVAL_STEPS) push(startMin + off, '', title, text, { rel: off });
  } else {
    push(info.wake, '☀️', 'Réveil et pipi', 'Dès qu\'elle se réveille (ou vous) : directement dehors, au coin pipi, avant tout jeu ou câlin.');
  }
  for (const t of MEALS_10W) {
    const m = toMin(t);
    if (startMin !== null && m < startMin + 60) continue;
    if (startMin !== null && m < startMin + 120 && n === 0) continue;
    push(m, '🍽️', `Repas${who(m)}`, 'Ration du jour divisée en 4 repas. Gamelle retirée après 15 minutes. 10 à 15 minutes après : pipi.', { notify: true });
    push(m + 15, '🌿', `Pipi après le repas${who(m + 15)}`, 'Le repas stimule l\'intestin : sortie au coin pipi.');
  }
  if (away && info.covered) {
    push(away[0] - 15, '🤝', `Relais avec ${info.carer}`, 'Avant de partir : dites-lui à quelle heure était le dernier pipi, le dernier repas et la dernière sieste (le journal du guide les affiche). Mêmes mots, mêmes règles : « Oui ! », « Pipi », pas de punition.', { notify: true });
    push(away[1], '🏠', 'Retour : calme', `Entrez calmement. Faites le point avec ${info.carer} : pipis, accidents, siestes, ce qui l'a inquiétée. Pas d'excitation au retour : on attend qu'elle soit calme pour la saluer.`);
  } else if (away) {
    push(away[0] - 30, '🌿', 'Pipi et dépense avant de partir', 'Sortie, puis 10 minutes de jeu et de flair pour qu\'elle soit fatiguée. Laissez-la dans son parc avec de l\'eau, un objet à mâcher et un coin pipi (tapis) au fond.', { notify: true });
    push(away[1], '🏠', 'Retour : calme', 'Entrez calmement, sortez-la tout de suite au coin pipi, puis seulement les retrouvailles.');
  }
  if (!(n === 0 && startMin !== null && startMin > toMin('17:00'))) {
    for (const [a1, b1] of info.free) {
      if (b1 - a1 >= 120) push(a1 + 75, '😴', 'Sieste', 'Un chiot dort 18 à 20 heures par jour. Après 1 heure d\'éveil, installez-la au calme (caisse, panier) avec un objet à mâcher.');
    }
  }
  const bed = info.bed;
  push(bed - 90, '🛁', 'Retour au calme', 'Plus de jeux excitants. Mastication, câlins tranquilles, lumière douce. Réduisez l\'eau la dernière heure.');
  push(bed - 10, '🌿', 'Dernier pipi', 'Sortie sobre, en laisse, sans jeu.', { notify: true });
  push(bed, '🌙', 'Coucher', 'Caisse ou panier près de votre lit. Si elle pleure, une main posée près d\'elle et une voix douce suffisent souvent. Ne la grondez jamais.');
  const nightOut = ageWeeks(state.profile.birth, date) < 14 ? 4 * 60 : 5 * 60;
  push(bed + nightOut, '⏰', 'Sortie de nuit', 'Réveil prévu : sortez-la en laisse, sans lumière forte ni jeu, puis retour au lit. Si elle se réveille et pleure avant, sortez-la aussi : c\'est souvent un vrai besoin.', { notify: true, night: true });
  items.sort((x, y) => x.min - y.min);
  if (startMin !== null) items.splice(0, items.length, ...items.filter((x) => x.min >= startMin));
  return { info, items, theme: theme(n), day: n, warn: aloneWarning(state, info) };
}

// Prochaine sortie pipi conseillée, d'après les derniers événements notés.
export function pottyAdvice(state, now = Date.now()) {
  const a = arrivalState(state);
  const logs = a.logs.filter((l) => now - l.t < 24 * 3600000);
  const last = (types) => logs.filter((l) => types.includes(l.type)).reduce((m, l) => Math.max(m, l.t), 0);
  const week = ageWeeks(state.profile.birth, localDate(now));
  const interval = (week < 12 ? 60 : week < 16 ? 90 : 120) * 60000;
  const lastPipi = last(['pipi', 'accident']);
  const lastSleep = last(['dodo']);
  const lastWake = last(['reveil']);
  const lastMeal = last(['repas']);
  const lastPlay = last(['jeu']);
  const asleep = lastSleep > lastWake;
  if (asleep) {
    const dur = now - lastSleep;
    return { asleep: true, msg: `Elle dort depuis ${fmtDur(dur / 60000)}. Laissez-la dormir ; dès le réveil : pipi.`, due: null };
  }
  if (!logs.length && a.start && now - a.start > 3 * 3600000) {
    return { asleep: false, due: null, reasons: [], awakeMin: null, intervalMin: interval / 60000, msg: 'Notez ses pipis, repas et siestes : le guide calculera la prochaine sortie.' };
  }
  const reasons = [];
  let due = (lastPipi || a.start || now) + interval;
  if (lastWake > lastPipi) { due = Math.min(due, lastWake + 2 * 60000); reasons.push('réveil'); }
  if (lastMeal > lastPipi) { due = Math.min(due, lastMeal + 15 * 60000); reasons.push('repas'); }
  if (lastPlay > lastPipi) { due = Math.min(due, lastPlay + 5 * 60000); reasons.push('jeu'); }
  const awakeSince = lastWake || a.start || null;
  const awakeMin = awakeSince ? (now - awakeSince) / 60000 : null;
  return { asleep: false, due, reasons, awakeMin, intervalMin: interval / 60000 };
}

export function todayStats(state, date = today()) {
  const logs = arrivalState(state).logs.filter((l) => localDate(l.t) === date);
  return {
    dehors: logs.filter((l) => l.type === 'pipi' || l.type === 'caca').length,
    accidents: logs.filter((l) => l.type === 'accident').length,
    repas: logs.filter((l) => l.type === 'repas').length,
    logs,
  };
}

export const LOG_TYPES = {
  pipi: ['💧', 'Pipi dehors'],
  caca: ['💩', 'Caca dehors'],
  accident: ['⚠️', 'Accident'],
  repas: ['🍽️', 'Repas'],
  dodo: ['😴', 'Sieste'],
  reveil: ['☀️', 'Réveil'],
  jeu: ['🎾', 'Jeu'],
};

export { fmtH, localDate, minOfDay };
