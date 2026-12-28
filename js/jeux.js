/* Ce qu’on peut manipuler à chaque étape. La clé est l’identifiant de la loi dans donnees/lois.js.
   Un jeu reçoit la zone de l’objet (toy) et le panneau de commandes (panel). */
const $ = (s, r = document) => r.querySelector(s);

const press = (off, on, sayOff, sayOn) => (toy, panel) => {
  panel.innerHTML = `<button class="press">${off}</button><p class="say" aria-live="polite">${sayOff}</p>`;
  let is = false;
  $('button', panel).onclick = e => { is = !is; toy.classList.toggle('on', is); e.target.textContent = is ? on : off; $('.say', panel).textContent = is ? sayOn : sayOff; };
};
const pick = (options, show, label) => (toy, panel) => {
  panel.innerHTML = `<div class="choices" role="group" aria-label="${label}">${options.map(o => `<button>${o}</button>`).join('')}</div><p class="say" aria-live="polite"></p>`;
  const all = [...panel.querySelectorAll('button')];
  const go = i => { all.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); $('.say', panel).textContent = show(i, toy); };
  all.forEach((b, i) => b.onclick = () => go(i)); go(0);
};
const h = n => `${n} h`;

function rest(root, from) {
  const p = a => { const t = a / 24 * 2 * Math.PI; return `${200 + 122 * Math.sin(t)} ${200 - 122 * Math.cos(t)}`; };
  $('.rest', root).setAttribute('d', `M200 200L${p(from)}A122 122 0 0 1 ${p(from + 11)}Z`);
}

const JEUX = {
  chargeur: press('Brancher', 'Débrancher', 'Le câble de ton voisin marche aussi.', 'Ça charge, quelle que soit la marque.'),
  robinet: press('Ouvrir le robinet', 'Fermer le robinet', 'Sers-toi un verre.', 'Au plus 0,1 microgramme par litre pour la somme de 20 PFAS.'),
  oeuf: pick(['0', '1', '2', '3'], (i, toy) => { $('.digit', toy).textContent = i; return ['0 : élevage biologique, avec accès au plein air.', '1 : poules élevées en plein air.', '2 : poules élevées au sol, dans un bâtiment.', '3 : poules élevées en cages aménagées.'][i]; }, 'Chiffre sur l’œuf'),
  cookies: press('Tout refuser', 'Changer de site', 'Encore une bannière.', 'Le site doit marcher quand même. Jusqu’au prochain.'),
  bouchon: press('Ouvrir la bouteille', 'Refermer la bouteille', 'Essaie de perdre le bouchon.', 'Raté : il pend, mais il reste là.'),
  avion(toy, panel) {
    panel.innerHTML = `<label><span>Distance : <output class="km"></output></span><input class="d" type="range" min="300" max="9000" step="100" value="1200"></label><label><span>Retard à l’arrivée : <output class="hr"></output></span><input class="r" type="range" min="1" max="8" step="0.5" value="3.5"></label><label class="tick"><input class="eu" type="checkbox" checked> Vol entre deux pays de l’Union</label><p class="say" aria-live="polite"></p>`;
    const go = () => {
      const d = +$('.d', panel).value, r = +$('.r', panel).value, eu = $('.eu', panel).checked;
      $('.km', panel).textContent = d.toLocaleString('fr-FR') + ' km';
      $('.hr', panel).textContent = Math.floor(r) + ' h' + (r % 1 ? ' 30' : '');
      const { somme, reductible } = indemniteVol(d, r, eu);
      $('.say', panel).textContent = !somme ? 'Pas d’indemnité en dessous de trois heures, mais une aide sur place selon l’attente.' : reductible ? `La compagnie te doit ${somme} €, qu’elle peut réduire à ${somme / 2} € jusqu’à quatre heures de retard.` : `La compagnie te doit ${somme} €.`;
    };
    panel.oninput = go; go();
  },
  colis(toy, panel) {
    panel.innerHTML = `<label><span>Colis reçu depuis <output></output></span><input type="range" min="1" max="21" value="5"></label><p class="say" aria-live="polite"></p>`;
    const go = () => { const j = +$('input', panel).value, ok = j <= 14; $('output', panel).textContent = j + (j > 1 ? ' jours' : ' jour'); toy.classList.toggle('on', ok); $('.say', panel).textContent = ok ? (j === 14 ? 'Dernier jour pour te rétracter.' : `Tu as encore ${14 - j} jour${14 - j > 1 ? 's' : ''} pour te rétracter.`) : 'Trop tard, sauf si le vendeur offre un délai plus long ou si le produit a un défaut.'; };
    panel.oninput = go; go();
  },
  itinerance: pick(['Espagne', 'Islande', 'Ukraine', 'Suisse', 'Royaume-Uni'], (i, toy) => { $('.price', toy).textContent = i < 3 ? '+0 €' : '+ ? €'; return ['Dans l’Union : aucun supplément.', 'Hors de l’Union, mais dans l’Espace économique européen : aucun supplément.', 'Incluse depuis le 1er janvier 2026 : aucun supplément.', 'Non couverte : tout dépend de ton opérateur.', 'Plus couvert depuis le Brexit : tout dépend de ton opérateur.'][i]; }, 'Pays visité'),
  repos(toy, panel) {
    panel.innerHTML = `<label><span>Tu finis à <output></output></span><input type="range" min="17" max="26" value="22"></label><p class="say" aria-live="polite"></p>`;
    const go = () => { const f = +$('input', panel).value; $('output', panel).textContent = h(f % 24); rest(toy, f); $('.say', panel).textContent = `Tu ne reprends pas avant ${h((f + 11) % 24)}.`; };
    panel.oninput = go; go();
  },
};
