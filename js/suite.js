/* « Neuf autres lois » : le tirage du visiteur dans le catalogue complet.
   Les lois qui ont un résumé officiel passent en premier, puis toutes les autres. */
(async () => {
  const LOT = 9, CLE = 'journee-catalogue';
  let etat;
  try { etat = JSON.parse(localStorage.getItem(CLE)); } catch {}
  if (!etat || !Array.isArray(etat.fiches) || !Array.isArray(etat.vues)) etat = { jour: '', fiches: [], vues: [] };

  const dejaIllustrees = new Set(LOIS.map(l => l.celex));
  const resumes = new Map(CATALOGUE.resumes.filter(r => r[3].some(c => !dejaIllustrees.has(c))).map(r => [r[0], r]));
  const avecResume = new Set(CATALOGUE.resumes.flatMap(r => r[3]));
  let autres; // lois sans résumé, chargées seulement quand on en a besoin
  const toutCharger = async () => autres ??= new Map((await Promise.all(Object.keys(CATALOGUE.annees).map(chargerAnnee))).flat().filter(l => !avecResume.has(l[0]) && !dejaIllustrees.has(l[0])).map(l => [l[0], l]));

  async function piocherLot() {
    let lot = piocher([...resumes.keys()], etat.vues, LOT);
    if (lot.length < LOT) {
      await toutCharger();
      lot = lot.concat(piocher([...autres.keys()], etat.vues, LOT - lot.length));
      if (!lot.length) { etat.vues = []; lot = piocher([...resumes.keys()], [], LOT); } // tout est passé : on recommence
    }
    etat = { jour: DATE, fiches: lot, vues: etat.vues.concat(lot) };
    try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch {}
  }
  async function afficher() {
    if (etat.fiches.some(id => !resumes.has(id))) await toutCharger();
    const fiches = etat.fiches.map(id => {
      const r = resumes.get(id), l = autres?.get(id);
      return r ? { titre: r[1], theme: r[2], lois: r[3], resume: id } : l && { titre: l[2], theme: l[3], lois: [l] };
    }).filter(Boolean);
    $('#suiteListe').replaceChildren(...fiches.map(creerFiche));
    const recues = new Set(tirage.connues.map(id => LOIS.find(l => l.id === id).celex));
    for (const id of etat.vues) for (const c of resumes.get(id)?.[3] || [id]) recues.add(c);
    $('#suiteCompte').textContent = `Tu as reçu ${recues.size.toLocaleString('fr-FR')} lois sur les ${CATALOGUE.total.toLocaleString('fr-FR')} en vigueur.`;
  }
  const lancer = async nouveau => {
    const b = $('#suitePlus'); b.disabled = true;
    try { if (nouveau || etat.jour !== DATE || !etat.fiches.length) await piocherLot(); await afficher(); }
    catch { $('#suiteCompte').textContent = 'Le catalogue n’a pas pu être chargé. Vérifie ta connexion, puis recharge la page.'; }
    b.disabled = false;
  };
  $('#suitePlus').onclick = () => lancer(true);
  await lancer(false);
})();
