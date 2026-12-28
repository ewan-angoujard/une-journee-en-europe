// La veille automatique : interroge la base officielle de l’UE et réécrit donnees/veille.js.
// Usage : node scripts/veille.mjs [fichier-alertes.json]
// Si la base ne répond pas ou répond n’importe quoi, rien n’est écrit et le script échoue.
import { existsSync, writeFileSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { charger, racine } from './charger.mjs';

const BASE = 'https://publications.europa.eu/webapi/rdf/sparql';
const NOUVEAUTES = 5;
const { LOIS, changementsDepuis, aujourdhui, dateFr, lienCelex } = charger(
  ['donnees/lois.js', 'js/regles.js'], ['LOIS', 'changementsDepuis', 'aujourdhui', 'dateFr', 'lienCelex']);
const jour = aujourdhui();
const cible = fileURLToPath(new URL('donnees/veille.js', racine));
const avant = existsSync(cible) ? charger(['donnees/veille.js'], ['VEILLE']).VEILLE.lois : {};

async function demander(requete, essai = 1) {
  try {
    const r = await fetch(BASE, {
      method: 'POST',
      headers: { accept: 'application/sparql-results+json', 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ query: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> ${requete}` }),
      signal: AbortSignal.timeout(20000),
    });
    if (!r.ok) throw new Error(`réponse ${r.status} : ${(await r.text()).slice(0, 200)}`);
    return (await r.json()).results.bindings.map(l => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v.value])));
  } catch (e) {
    if (essai >= 4) throw e;
    await new Promise(ok => setTimeout(ok, essai * 2000));
    return demander(requete, essai + 1);
  }
}

const lois = `VALUES ?celex { ${LOIS.map(l => `"${l.celex}"^^xsd:string`).join(' ')} } ?loi cdm:resource_legal_id_celex ?celex .`;
const depuis = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10);
const [etats, versions, changements, recents] = await Promise.all([
  demander(`SELECT DISTINCT ?celex ?vigueur ?fin WHERE { ${lois} ?loi cdm:resource_legal_in-force ?vigueur . OPTIONAL { ?loi cdm:resource_legal_date_end-of-validity ?fin } }`),
  demander(`SELECT DISTINCT ?celex ?version WHERE { ${lois} ?v cdm:act_consolidated_based_on_resource_legal ?loi ; cdm:resource_legal_id_celex ?version }`),
  demander(`SELECT DISTINCT ?celex ?par ?date WHERE { ${lois} { ?m cdm:resource_legal_amends_resource_legal ?loi } UNION { ?m cdm:resource_legal_repeals_resource_legal ?loi } ?m cdm:resource_legal_id_celex ?par ; cdm:work_date_document ?date }`),
  demander(`SELECT DISTINCT ?celex ?date ?titre WHERE {
    ?loi cdm:work_created_by_agent <http://publications.europa.eu/resource/authority/corporate-body/EP> ; cdm:resource_legal_id_celex ?celex ; cdm:work_date_document ?date .
    FILTER(?date >= "${depuis}"^^xsd:date) FILTER(REGEX(STR(?celex), "^3[0-9]{4}[RL][0-9]{4}$"))
    ?e cdm:expression_belongs_to_work ?loi ; cdm:expression_uses_language <http://publications.europa.eu/resource/authority/language/FRA> ; cdm:expression_title ?titre
  } ORDER BY DESC(?date) DESC(?celex) LIMIT 40`),
]);

const parDate = (a, b) => a.date.localeCompare(b.date) || a.celex.localeCompare(b.celex);
// Date à laquelle la veille a remarqué ce changement pour la première fois.
const dejaVu = (l, celex) => avant[l.id]?.celex === l.celex && avant[l.id].modifiePar.find(m => m.celex === celex)?.vu || jour;
const suivi = {};
for (const l of LOIS) {
  const etat = etats.filter(e => e.celex === l.celex);
  if (!etat.length) throw new Error(`La base ne connaît pas ${l.celex} (${l.id}). Rien n’a été modifié.`);
  // Une loi peut avoir plusieurs dates de fin (une par article) : on garde la plus lointaine.
  const fin = etat.map(e => e.fin).filter(Boolean).sort().at(-1);
  suivi[l.id] = {
    celex: l.celex,
    enVigueur: etat.some(e => ['1', 'true'].includes(e.vigueur)),
    fin: fin && !fin.startsWith('9999') ? fin : null,
    versions: versions.filter(v => v.celex === l.celex)
      .map(v => ({ date: v.version.slice(-8).replace(/(....)(..)(..)/, '$1-$2-$3'), celex: v.version })).sort(parDate),
    modifiePar: changements.filter(c => c.celex === l.celex).map(c => ({ date: c.date, celex: c.par, vu: dejaVu(l, c.par) })).sort(parDate),
  };
}

const vus = new Set();
const nouveautes = recents.filter(r => !vus.has(r.celex) && vus.add(r.celex)).slice(0, NOUVEAUTES);
if (!nouveautes.length) throw new Error('Aucune loi récente trouvée : réponse suspecte. Rien n’a été modifié.');

const contenu = `/* FICHIER AUTOMATIQUE : ne pas modifier à la main.\n   Il est réécrit chaque semaine par scripts/veille.mjs. */\nconst VEILLE = ${JSON.stringify({ verifieLe: jour, nouveautes, lois: suivi }, null, 2)};\n`;
writeFileSync(cible + '.tmp', contenu);
renameSync(cible + '.tmp', cible);

const alertes = LOIS.flatMap(l => {
  const s = suivi[l.id], suite = `\n\n**À faire :** relire la loi, corriger au besoin \`donnees/lois.js\`, puis mettre la date du jour dans \`relu\` pour la loi \`${l.id}\`. L’avertissement disparaîtra du site tout seul.`;
  const liste = changementsDepuis(l, s).map(m => ({
    titre: `À relire : ${l.name} (modifié par ${m.celex})`,
    texte: `La loi « ${l.law} » a été modifiée ou abrogée par un [texte du ${dateFr(m.date)}](${lienCelex(m.celex)}).${suite}`,
  }));
  if (!s.enVigueur || (s.fin && s.fin < jour)) liste.push({ titre: `Plus en vigueur : ${l.name}`, texte: `La base officielle indique que « ${l.law} » n’est plus en vigueur. [Voir le texte](${lienCelex(l.celex)}).${suite}` });
  return liste;
});
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(alertes));
console.log(`${LOIS.length} lois vérifiées, ${nouveautes.length} nouveautés, ${alertes.length} alerte(s).`);
for (const a of alertes) console.log('- ' + a.titre);
