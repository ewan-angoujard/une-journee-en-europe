/* Affiche les fiches du catalogue, sur l’accueil et sur la page « Toutes les lois ».
   Les données sont chargées à la demande, par petits fichiers. */
const elt = (balise, texte, classe) => { const e = document.createElement(balise); if (texte) e.textContent = texte; if (classe) e.className = classe; return e; };
const lien = (texte, url) => { const a = elt('a', texte); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; };

const TEXTES = {}, ANNEES = {}, enCours = {};
const ajouterResumes = r => Object.assign(TEXTES, r);
let derniere; const ajouterLois = l => { derniere = l; };
const chargerFichier = src => enCours[src] ??= new Promise((ok, non) => {
  const s = elt('script'); s.src = src; s.onload = () => ok(); s.onerror = () => { delete enCours[src]; non(new Error(src)); };
  document.head.append(s);
});
/* Un script s’exécute juste avant son « onload » : « derniere » contient donc bien l’année demandée. */
const chargerAnnee = a => ANNEES[a] ??= new Promise((ok, non) => {
  const s = elt('script'); s.src = `donnees/catalogue/${a}.js`;
  s.onload = () => ok(derniere); s.onerror = () => { delete ANNEES[a]; non(new Error(a)); };
  document.head.append(s);
});

/* fiche : { titre, theme, lois: [[celex, date, titre]] ou [celex], resume } */
function creerFiche(f) {
  const d = elt('details', '', 'fiche'), s = elt('summary');
  const seule = f.lois.length === 1 && Array.isArray(f.lois[0]) ? f.lois[0] : null;
  s.append(elt('strong', f.titre), elt('span', [THEMES[f.theme], seule && `${typeLoi(seule[0])}, ${dateFr(seule[1])}`, f.resume && 'résumé simple'].filter(Boolean).join(' | ')));
  d.append(s);
  d.addEventListener('toggle', async () => {
    if (!d.open || d.dataset.pret) return;
    d.dataset.pret = '1';
    const corps = elt('div'); d.append(corps);
    if (f.resume) {
      try {
        await chargerFichier(`donnees/resumes/${paquet(f.resume)}.js`);
        let ul;
        for (const [genre, texte] of TEXTES[f.resume].blocs) {
          if (genre === 'l') { if (!ul) corps.append(ul = elt('ul')); ul.append(elt('li', texte)); }
          else { ul = null; corps.append(elt(genre === 't' ? 'h4' : 'p', texte)); }
        }
        const source = elt('p', 'Extrait du résumé officiel, © Union européenne, licence CC BY 4.0. ', 'source');
        source.append(lien('Lire le résumé complet', 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=LEGISSUM:' + encodeURIComponent(f.resume)));
        corps.append(source);
      } catch { corps.append(elt('p', 'Le résumé n’a pas pu être chargé. Vérifie ta connexion, puis rouvre la fiche.')); delete d.dataset.pret; d.addEventListener('toggle', () => corps.remove(), { once: true }); return; }
    } else {
      if (seule && seule[2] !== f.titre) corps.append(elt('p', seule[2]));
      corps.append(elt('p', 'Il n’existe pas de résumé officiel de cette loi. Le texte complet est la seule source.'));
    }
    const p = elt('p', 'Texte de loi : ', 'source');
    f.lois.slice(0, 6).forEach((l, i) => { const c = Array.isArray(l) ? l[0] : l; if (i) p.append(', '); p.append(lien(`${typeLoi(c)} ${c.slice(1, 5)}/${+c.slice(6)}`, lienCelex(c))); });
    if (f.lois.length > 6) p.append(` et ${f.lois.length - 6} autres`);
    corps.append(p);
  });
  return d;
}
