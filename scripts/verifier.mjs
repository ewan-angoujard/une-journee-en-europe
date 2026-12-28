// Vérifie que le contenu est complet et cohérent avant publication. Usage : node scripts/verifier.mjs
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { charger, racine } from './charger.mjs';

const erreurs = [];
const exiger = (ok, message) => { if (!ok) erreurs.push(message); };
const estDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));

const { LOIS, VEILLE, ART, JEUX, moments } = charger(
  ['donnees/lois.js', 'donnees/veille.js', 'js/regles.js', 'js/tirage.js', 'js/dessins.js', 'js/jeux.js'], ['LOIS', 'VEILLE', 'ART', 'JEUX', 'moments']);

exiger(new Set(LOIS.map(l => l.id)).size === LOIS.length, 'Deux lois ont le même « id ».');
exiger(moments(LOIS).length === 9, 'La journée doit garder exactement neuf moments (champ « at »).');
for (const at of moments(LOIS)) exiger(LOIS.filter(l => l.at === at).length > 1, `Il faut au moins deux lois à ${at}, sinon la même revient chaque jour.`);
for (const l of LOIS) {
  exiger(/^\d{1,2} h \d{2}$/.test(l.at), `Loi « ${l.id} » : l’heure doit s’écrire « 7 h 00 ».`);
  const ou = `Loi « ${l.id || l.name || '?'} »`;
  for (const champ of ['id', 'at', 'name', 'art', 'sky', 'title', 'text', 'pro', 'con', 'law', 'celex', 'relu', 'url'])
    exiger(typeof l[champ] === 'string' && l[champ].trim(), `${ou} : le champ « ${champ} » manque.`);
  exiger(/^[a-z]+$/.test(l.id), `${ou} : « id » ne doit contenir que des lettres minuscules sans accent.`);
  exiger(/^3\d{4}[A-Z]\d{4}$/.test(l.celex), `${ou} : numéro CELEX incorrect (${l.celex}).`);
  exiger(estDate(l.relu), `${ou} : « relu » doit être une date AAAA-MM-JJ.`);
  exiger(ART[l.art], `${ou} : le dessin « ${l.art} » n’existe pas dans js/dessins.js.`);
  exiger(JEUX[l.id], `${ou} : aucun jeu « ${l.id} » dans js/jeux.js.`);
  for (const u of [l.url, l.more?.[1]].filter(Boolean)) exiger(u.startsWith('https://eur-lex.europa.eu/'), `${ou} : le lien doit mener à eur-lex.europa.eu.`);
  const dates = (l.evolutions || []).map(e => e.des);
  exiger(dates.every(estDate) && String(dates) === String([...dates].sort()), `${ou} : les dates de « evolutions » sont fausses ou dans le désordre.`);
  const s = VEILLE.lois[l.id];
  exiger(s?.celex === l.celex, `${ou} : absente de donnees/veille.js. Lance « node scripts/veille.mjs ».`);
  if (s) exiger(typeof s.enVigueur === 'boolean' && [...s.versions, ...s.modifiePar].every(v => estDate(v.date)) && s.modifiePar.every(m => estDate(m.vu)), `${ou} : données de veille abîmées.`);
}
exiger(estDate(VEILLE.verifieLe), 'donnees/veille.js : date de vérification incorrecte.');
exiger(VEILLE.nouveautes.length && VEILLE.nouveautes.every(n => estDate(n.date) && n.titre && n.celex), 'donnees/veille.js : liste des nouveautés incorrecte.');

// Le catalogue complet est entier et ses résumés sont tous présents.
const { CATALOGUE, THEMES, paquet } = charger(['donnees/catalogue/index.js', 'js/catalogue.js'], ['CATALOGUE', 'THEMES', 'paquet']);
const connues = new Map(), textes = {};
const boite = vm.createContext({ ajouterLois: l => l.forEach(x => connues.set(x[0], x)), ajouterResumes: r => Object.assign(textes, r) });
const lire = f => vm.runInContext(readFileSync(new URL(f, racine), 'utf8'), boite, { filename: f });
for (const a of Object.keys(CATALOGUE.annees)) lire(`donnees/catalogue/${a}.js`);
for (const p of new Set(CATALOGUE.resumes.map(r => paquet(r[0])))) lire(`donnees/resumes/${p}.js`);
exiger(connues.size === CATALOGUE.total, `Catalogue : ${connues.size} lois dans les fichiers, ${CATALOGUE.total} annoncées.`);
exiger([...connues.values()].every(l => estDate(l[1]) && l[2] && l[3] in THEMES), 'Catalogue : une loi n’a pas de date, de titre ou de thème valable.');
exiger(CATALOGUE.resumes.every(r => r[1] && r[2] in THEMES && r[3].length && r[3].every(c => connues.has(c)) && textes[r[0]]?.blocs.length), 'Catalogue : un résumé est vide ou renvoie à une loi absente.');
for (const l of LOIS) exiger(connues.has(l.celex), `Loi « ${l.id} » : ${l.celex} est absente du catalogue des lois en vigueur.`);

// Tous les fichiers cités par les pages et la documentation existent.
for (const page of ['index.html', 'lois.html', '404.html', 'README.md', 'CONTRIBUTING.md', 'docs/AUTOMATISATION.md']) {
  const texte = readFileSync(new URL(page, racine), 'utf8');
  for (const [, a, b] of texte.matchAll(/(?:src|href)="([^"#]+)"|\]\(([^)#\s]+)\)/g)) {
    const lien = a || b;
    if (!/^(https?:|mailto:|\/)/.test(lien)) exiger(existsSync(new URL(lien, new URL(page, racine))), `${page} : le fichier « ${lien} » n’existe pas.`);
  }
}

if (erreurs.length) { console.error(`${erreurs.length} problème(s) :\n- ${erreurs.join('\n- ')}`); process.exit(1); }
console.log(`Tout est bon : ${LOIS.length} lois illustrées, ${CATALOGUE.total} au catalogue, ${CATALOGUE.resumes.length} résumés.`);
