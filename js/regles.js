/* Les règles de calcul du site, sans rien d’affiché. Elles sont testées dans tests/regles.test.mjs.
   Toutes les dates sont au format « AAAA-MM-JJ », qui se compare directement avec < et >. */
const aujourdhui = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
const dateFr = d => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er ');
const lienCelex = c => 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:' + encodeURIComponent(c);

/* Applique les textes prévus à l’avance dont la date est arrivée. */
function loiDuJour(loi, jour) {
  const { evolutions = [], ...base } = loi;
  return evolutions.filter(e => e.des <= jour).reduce((l, { des, ...champs }) => ({ ...l, ...champs }), base);
}

/* La version à jour (« consolidée ») applicable un jour donné, ou null s’il n’y en a pas. */
const versionDuJour = (suivi, jour) => suivi.versions.filter(v => v.date <= jour).at(-1) || null;
const lienTexte = (suivi, jour) => lienCelex(versionDuJour(suivi, jour)?.celex || suivi.celex);

/* Les changements découverts depuis la dernière relecture humaine.
   On compare la date de découverte (vu) et non celle du texte, car un texte peut être publié en retard. */
const changementsDepuis = (loi, suivi) => suivi.modifiePar.filter(m => m.vu > loi.relu);

/* La phrase affichée sous chaque loi. */
function etatLoi(loi, suivi, jour) {
  if (!suivi) return '';
  if (!suivi.enVigueur || (suivi.fin && suivi.fin < jour)) return 'Attention : cette loi n’est plus en vigueur. Notre explication doit être revue.';
  const nouveau = changementsDepuis(loi, suivi).at(-1);
  if (nouveau) return `Attention : cette loi a été modifiée par un texte du ${dateFr(nouveau.date)}. Notre explication doit être relue.`;
  const v = versionDuJour(suivi, jour);
  return 'En vigueur' + (v ? `, version du ${dateFr(v.date)}.` : '.');
}

/* Indemnité pour un vol en retard (règlement 261/2004, article 7). */
function indemniteVol(km, heures, dansUnion) {
  if (heures <= 3) return { somme: 0, reductible: false };
  const somme = km <= 1500 ? 250 : (dansUnion || km <= 3500) ? 400 : 600;
  return { somme, reductible: somme === 600 && heures <= 4 };
}

/* « Règlement (UE) 2026/1 du Parlement européen et du Conseil du 5 mai 2026 relatif à X » → nom et objet. */
function resumeTitre(titre) {
  const net = titre.replace(/\s+/g, ' ').replace(/\s*\(Texte présentant de l[’']intérêt pour l[’']EEE\)\s*/i, '').trim();
  const m = net.match(/^(.+?\d+\/\d+) du Parlement européen et du Conseil du .+? \d{4},? (.+)$/);
  return m ? { nom: m[1], objet: m[2][0].toUpperCase() + m[2].slice(1) } : { nom: 'Lire le texte', objet: net };
}

/* Part du billet rendue pour un train en retard, en % (règlement 2021/782, article 19). */
const indemniteTrain = minutes => minutes >= 120 ? 50 : minutes >= 60 ? 25 : 0;
