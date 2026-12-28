// Le catalogue complet : toutes les lois de l’UE en vigueur et leurs résumés officiels en français.
// Usage : node scripts/catalogue.mjs
// Écrit donnees/catalogue/ et donnees/resumes/. Si une réponse manque ou paraît suspecte, rien n’est modifié.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { charger, racine } from './charger.mjs';
import { demander } from './base.mjs';

const { paquet, aujourdhui } = charger(['js/regles.js', 'js/catalogue.js'], ['paquet', 'aujourdhui']);
const FR = '<http://publications.europa.eu/resource/authority/language/FRA>';
const VIGUEUR = 'cdm:resource_legal_in-force "1"^^xsd:boolean ; cdm:resource_legal_id_celex ?celex';
const LONGUEUR = 3200; // taille maximale d’un extrait de résumé, en caractères
const dossier = nom => new URL(`donnees/${nom}/`, racine);

/* Traite une liste avec quelques demandes à la fois, pour ménager le serveur. */
async function parGroupes(liste, taille, faire) {
  const sorties = []; let i = 0;
  await Promise.all(Array.from({ length: taille }, async () => { while (i < liste.length) { const n = i++; sorties[n] = await faire(liste[n]); } }));
  return sorties;
}

/* Relit les fichiers déjà écrits, pour ne télécharger que les résumés nouveaux ou modifiés. */
const anciens = {};
const boite = vm.createContext({ ajouterResumes: r => Object.assign(anciens, r) });
if (existsSync(dossier('resumes'))) for (const f of readdirSync(dossier('resumes'))) vm.runInContext(readFileSync(new URL(f, dossier('resumes')), 'utf8'), boite);
const avant = existsSync(new URL('index.js', dossier('catalogue'))) ? charger(['donnees/catalogue/index.js'], ['CATALOGUE']).CATALOGUE : null;

/* ---------- 1. toutes les lois, année par année ---------- */
const fin = new Date().getFullYear();
const annees = Array.from({ length: fin - 1951 }, (_, i) => 1952 + i);
const net = t => t.replace(/\s+/g, ' ').replace(/\s*\((?:Texte présentant de l[’']intérêt pour l[’']EEE\.?|Text with EEA relevance\.?)\s*\)/gi, '').trim();
const theme = uri => uri?.match(/dir-eu-legal-act\/(\d\d)/)?.[1] || '';
const parAnnee = await parGroupes(annees, 5, async a => {
  // La base a plusieurs copies, dont certaines en retard de quelques jours : on relit les années récentes et on garde tout.
  const lire = () => demander(`SELECT ?celex ?date ?titre (MIN(?dossier) AS ?theme) WHERE {
    ?loi ${VIGUEUR} ; cdm:work_date_document ?date . FILTER(REGEX(STR(?celex), "^3${a}[RLDF][0-9]{4}$"))
    OPTIONAL { ?loi cdm:resource_legal_is_about_concept_directory-code ?dossier }
    OPTIONAL { ?e cdm:expression_belongs_to_work ?loi ; cdm:expression_uses_language ${FR} ; cdm:expression_title ?titre }
  } GROUP BY ?celex ?date ?titre`);
  const lignes = [];
  for (let n = 0; n < (a >= fin - 1 ? 5 : 1); n++) lignes.push(...await lire());
  const lois = new Map();
  for (const l of lignes) if (!lois.has(l.celex)) lois.set(l.celex, [l.celex, l.date, net(l.titre || `Texte ${l.celex} (titre français indisponible)`), theme(l.theme)]);
  return [...lois.values()].sort((x, y) => x[0].localeCompare(y[0]));
});
const lois = new Map(parAnnee.flat().map(l => [l[0], l]));
if (lois.size < (avant ? avant.total * .97 : 30000)) throw new Error(`Seulement ${lois.size} lois reçues : réponse suspecte. Rien n’a été modifié.`);

console.log(`${lois.size} lois reçues.`);

/* ---------- 2. les résumés officiels ---------- */
// Deux questions simples plutôt qu’une grosse : la base abandonne quand on demande tout à la fois.
const liens = await demander(`SELECT DISTINCT ?id ?celex WHERE {
  ?r cdm:summary_legislation_eu_summarizes_resource_legal ?loi ; cdm:summary_legislation_eu_id_legissum ?id ; cdm:summary_legislation_eu_obsolete ?perime .
  FILTER(STR(?perime) IN ("0", "false")) ?loi ${VIGUEUR} . FILTER(REGEX(STR(?celex), "^3[0-9]{4}[RLDF][0-9]{4}$"))
}`);
const resumees = {};
for (const l of liens) (resumees[l.id] ??= []).push(l.celex);
const ids = Object.keys(resumees), lots = [];
while (ids.length) lots.push(ids.splice(0, 100));
const liste = (await parGroupes(lots, 4, lot => demander(`SELECT DISTINCT ?id ?titre ?date ?fichier ?format WHERE {
  VALUES ?id { ${lot.map(id => `"${id}"^^xsd:string`).join(' ')} } ?r cdm:summary_legislation_eu_id_legissum ?id ; cdm:work_date_document ?date .
  ?e cdm:expression_belongs_to_work ?r ; cdm:expression_uses_language ${FR} ; cdm:expression_title ?titre .
  ?m cdm:manifestation_manifests_expression ?e ; cdm:manifestation_type ?format . ?fichier cdm:item_belongs_to_manifestation ?m
}`))).flat().filter(r => r.format.startsWith('xhtml'));
console.log(`${new Set(liste.map(r => r.id)).size} résumés trouvés.`);
const resumes = new Map();
for (const r of liste.sort((a, b) => a.format.localeCompare(b.format))) resumes.set(r.id, r); // xhtml5 passe après xhtml, donc il gagne
if (resumes.size < (avant ? avant.resumes.length * .9 : 1400)) throw new Error(`Seulement ${resumes.size} résumés reçus : réponse suspecte. Rien n’a été modifié.`);

const signes = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const brut = h => h.replace(/<[^>]+>/g, '').replace(/&(#x?[\da-f]+|\w+);/gi, (tout, c) => c[0] === '#' ? String.fromCodePoint(/^#x/i.test(c) ? parseInt(c.slice(2), 16) : +c.slice(1)) : signes[c] ?? tout)
  .replace(/\s+/g, ' ').replace(/\s*\(voir (?:la |les )?synthèses?\)/gi, '').trim();

/* Garde l’objet et les points clés, sous forme de blocs [genre, texte] : t (titre), p (paragraphe), l (point de liste). */
function extraire(html) {
  const corps = (html.match(/<body[\s\S]*<\/body>/i)?.[0] || '').replace(/<(table|script|style|header|figure)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<sup>\s*<a\b[^>]*>[^<]*<\/a>\s*<\/sup>/gi, '') // appels de note
    // Ancien format : les titres sont des paragraphes « ti-chapter » et les numéros de liste sont à part.
    .replace(/<p class="ti-main">[\s\S]*?<\/p>/gi, '').replace(/<div class="npnop">[\s\S]*?<\/div>/gi, '').replace(/<p class="ti-chapter">([\s\S]*?)<\/p>/gi, '<h2>$1</h2>');
  const blocs = []; let genre = null, debut = 0, garde = false, taille = 0;
  const fermer = pos => {
    const texte = genre && brut(corps.slice(debut, pos));
    if (!texte || !/\p{L}/u.test(texte)) return true;
    if (genre === 'h2') {
      if (/^(SYNTH[ÈE]SE D|DOCUMENT|TERMES|DEPUIS QUAND|DATE D|CONTEXTE|POUR EN SAVOIR|LIENS|ACTE)/i.test(texte)) { const stop = blocs.length > 0; garde = false; return !stop; }
      garde = true;
    }
    if (!garde) return true;
    if (taille + texte.length > LONGUEUR && blocs.length > 2) return false;
    taille += texte.length;
    blocs.push([genre[0] === 'h' ? 't' : genre === 'li' ? 'l' : 'p', genre === 'h2' && /^(QUEL|POINTS CL|SYNTH|QUE FAIT)/.test(texte) ? texte[0] + texte.slice(1).toLowerCase().replace(/\bl[’']ue\b/g, 'l’UE').replace(/\bue\b/g, 'UE') : texte]);
    return true;
  };
  for (const m of corps.matchAll(/<(\/?)(h[2-4]|p|li|ul|ol|section)\b[^>]*>/gi)) {
    if (!fermer(m.index)) break;
    const balise = m[2].toLowerCase();
    if (!m[1] && /^(h|p$|li$)/.test(balise)) genre = balise === 'p' && genre === 'li' ? 'li' : balise; else genre = null;
    debut = m.index + m[0].length;
  }
  while (blocs.at(-1)?.[0] === 't') blocs.pop();
  return blocs;
}
async function telecharger(url, essai = 1) {
  try {
    const r = await fetch(url.replace('http:', 'https:'), { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`réponse ${r.status}`);
    return await r.text();
  } catch (e) {
    if (essai >= 4) throw e;
    await new Promise(ok => setTimeout(ok, essai * 1500));
    return telecharger(url, essai + 1);
  }
}
let nouveaux = 0; const manques = [];
const textes = await parGroupes([...resumes.values()], 8, async r => {
  if (anciens[r.id]?.date === r.date) return [r.id, anciens[r.id]];
  try {
    const blocs = extraire(await telecharger(r.fichier));
    if (!blocs.length) throw new Error('résumé vide');
    if (++nouveaux % 200 === 0) console.log(`${nouveaux} résumés téléchargés…`);
    return [r.id, { date: r.date, blocs }];
  } catch (e) { manques.push(`${r.id} (${e.message})`); return anciens[r.id] ? [r.id, anciens[r.id]] : null; }
});
if (manques.length > resumes.size * .03) throw new Error(`${manques.length} résumés illisibles : ${manques.slice(0, 5).join(', ')}… Rien n’a été modifié.`);

/* ---------- 3. écriture ---------- */
const index = [], paquets = {};
for (const t of textes) if (t) {
  const [id, texte] = t, r = resumes.get(id), celex = resumees[id].filter(c => lois.has(c)).sort();
  if (!celex.length) continue;
  for (const c of celex) lois.get(c)[4] ??= id;
  index.push([id, net(r.titre), lois.get(celex[0])[3], celex]);
  (paquets[paquet(id)] ??= {})[id] = texte;
}
index.sort((a, b) => a[0].localeCompare(b[0]));
const entete = '/* FICHIER AUTOMATIQUE, réécrit par scripts/catalogue.mjs. Ne pas modifier à la main. */\n';
const lignes = l => '[\n' + l.map(x => JSON.stringify(x)).join(',\n') + '\n]';
const comptes = {};
annees.forEach((a, i) => { if (parAnnee[i].length) { comptes[a] = parAnnee[i].length; writeFileSync(new URL(`${a}.js`, dossier('catalogue')), `${entete}ajouterLois(${lignes(parAnnee[i])});\n`); } });
for (const [p, contenu] of Object.entries(paquets))
  writeFileSync(new URL(`${p}.js`, dossier('resumes')), `${entete}/* Extraits des synthèses de la législation de l’UE, © Union européenne, EUR-Lex, licence CC BY 4.0. */\najouterResumes({\n${Object.keys(contenu).sort().map(id => `${JSON.stringify(id)}: ${JSON.stringify(contenu[id])}`).join(',\n')}\n});\n`);
writeFileSync(new URL('index.js', dossier('catalogue')), `${entete}const CATALOGUE = {\nmajLe: "${aujourdhui()}", total: ${lois.size},\nannees: ${JSON.stringify(comptes)},\nresumes: ${lignes(index)}\n};\n`);
console.log(`${lois.size} lois, ${index.length} résumés (${nouveaux} téléchargés, ${manques.length} manquants).`);
for (const m of manques) console.log('- ' + m);
