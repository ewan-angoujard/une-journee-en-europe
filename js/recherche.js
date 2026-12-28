/* La page « Toutes les lois » : charge le catalogue, puis cherche dedans. */
const $ = s => document.querySelector(s);
const PAR_PAGE = 40, nombre = n => n.toLocaleString('fr-FR');
const lignes = [], titres = new Map(CATALOGUE.resumes.map(r => [r[0], r[1]]));
let limite = PAR_PAGE, pret = false;

for (const [k, t] of Object.entries(THEMES)) if (k) $('#theme').add(new Option(t, k));
for (const [k, t] of Object.entries(TYPES)) $('#type').add(new Option(t, k));
$('#intro').textContent = `${nombre(CATALOGUE.total)} règlements, directives et décisions, dont ${nombre(new Set(CATALOGUE.resumes.flatMap(r => r[3])).size)} avec un résumé simple. Liste mise à jour le ${dateFr(CATALOGUE.majLe)}.`;

function chercher() {
  const mots = simplifier($('#mots').value).split(/\s+/).filter(Boolean), theme = $('#theme').value, type = $('#type').value, simple = $('#simple').checked;
  const trouvees = lignes.filter(l => (!theme || l.loi[3] === theme) && (!type || l.loi[0][5] === type) && (!simple || l.loi[4]) && correspond(l.texte, mots));
  /* Un numéro tapé, comme 2019/904 ou 261/2004 : la loi qui le porte passe en tête. */
  const numero = mots.find(m => /^\d+\/\d+$/.test(m))?.split('/').map(Number);
  if (numero) { const exact = l => { const an = +l.loi[0].slice(1, 5), n = +l.loi[0].slice(6); return (an === numero[0] && n === numero[1]) || (an === numero[1] && n === numero[0]); }; trouvees.sort((a, b) => exact(b) - exact(a)); }
  $('#compte').textContent = (trouvees.length ? `${nombre(trouvees.length)} loi${trouvees.length > 1 ? 's' : ''}` : pret ? 'Aucune loi trouvée. Essaie un mot plus court ou retire un filtre.' : 'Recherche en cours') + (pret ? '' : `, chargement : ${nombre(lignes.length)} sur ${nombre(CATALOGUE.total)}`);
  $('#liste').replaceChildren(...trouvees.slice(0, limite).map(({ loi }) => creerFiche({ titre: loi[4] ? titres.get(loi[4]) : loi[2], theme: loi[3], lois: [loi], resume: loi[4] })));
  $('#plus').hidden = trouvees.length <= limite;
}
/* Les lois avec un résumé d’abord, puis les plus récentes. */
const trier = () => lignes.sort((a, b) => !!b.loi[4] - !!a.loi[4] || b.loi[1].localeCompare(a.loi[1]));

let attente;
const relancer = () => { limite = PAR_PAGE; clearTimeout(attente); attente = setTimeout(chercher, 150); };
$('#filtres').oninput = relancer;
$('#filtres').onsubmit = e => { e.preventDefault(); chercher(); };
$('#plus').onclick = () => { const n = $('#liste').children.length; limite += PAR_PAGE; chercher(); $('#liste').children[n]?.querySelector('summary').focus(); };

(async () => {
  const annees = Object.keys(CATALOGUE.annees).sort().reverse(); let i = 0, ratees = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < annees.length) {
      try { for (const loi of await chargerAnnee(annees[i++])) lignes.push({ loi, texte: simplifier(`${loi[2]} ${titres.get(loi[4]) || ''} ${loi[0]}`) }); } catch { ratees++; }
      if (i === 6) { trier(); chercher(); }
    }
  }));
  pret = true; trier();
  if (!document.querySelector('.fiche[open]')) chercher(); // ne referme pas une fiche en cours de lecture
  if (ratees) $('#compte').textContent += `. ${ratees} année(s) n’ont pas pu être chargées : recharge la page.`;
})();
