/* Le catalogue complet des lois : fonctions sans affichage, testées dans tests/catalogue.test.mjs.

   Une ligne du catalogue : [numéro CELEX, date, titre officiel, thème, résumé].
   Un résumé de l’index : [identifiant, titre simple, thème, [numéros CELEX des lois résumées]]. */
const THEMES = {
  '01': 'Institutions et budget', '02': 'Douanes et circulation des marchandises', '03': 'Agriculture', '04': 'Pêche',
  '05': 'Travail et vie sociale', '06': 'Services et installation des entreprises', '07': 'Transports', '08': 'Concurrence',
  '09': 'Fiscalité', '10': 'Économie et monnaie', '11': 'Relations avec le reste du monde', '12': 'Énergie',
  '13': 'Industrie et marché intérieur', '14': 'Aide aux régions', '15': 'Environnement, santé et consommateurs',
  '16': 'Science, information, éducation et culture', '17': 'Droit des entreprises', '18': 'Politique étrangère et sécurité',
  '19': 'Justice, police et frontières', '20': 'Citoyenneté', '': 'Sans thème',
};
const TYPES = { R: 'Règlement', L: 'Directive', D: 'Décision', F: 'Décision-cadre' };
const typeLoi = celex => TYPES[celex[5]];

/* Les textes des résumés sont répartis dans 80 petits fichiers, pour ne charger que le nécessaire. */
const PAQUETS = 80;
const paquet = id => { let n = 0; for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 9973; return String(n % PAQUETS).padStart(2, '0'); };

/* Tire au hasard « nombre » fiches que le visiteur n’a jamais reçues. */
function piocher(fiches, vues, nombre, hasard = Math.random) {
  const deja = new Set(vues), reste = fiches.filter(f => !deja.has(f)), prises = [];
  while (prises.length < nombre && reste.length) {
    const i = Math.floor(hasard() * reste.length);
    prises.push(reste[i]); reste[i] = reste.at(-1); reste.pop();
  }
  return prises;
}

/* Recherche sans tenir compte des accents ni des majuscules. */
const simplifier = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ');
const correspond = (texte, mots) => mots.every(m => texte.includes(m));
