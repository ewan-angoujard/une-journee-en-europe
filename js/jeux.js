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
const glisser = (nom, min, max, depart, unite, dire, pas = 1) => (toy, panel) => {
  panel.innerHTML = `<label><span>${nom} : <output></output></span><input type="range" min="${min}" max="${max}" step="${pas}" value="${depart}"></label><p class="say" aria-live="polite"></p>`;
  const go = () => { const n = +$('input', panel).value; $('output', panel).textContent = unite(n); $('.say', panel).textContent = dire(n, toy); };
  panel.oninput = go; go();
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
  heure: pick(['En mars', 'En octobre'], (i, toy) => { toy.classList.toggle('on', !i); return ['À 2 h à Paris, il est tout à coup 3 h : une heure de sommeil en moins.', 'À 3 h à Paris, il est de nouveau 2 h : une heure de sommeil en plus.'][i]; }, 'Changement d’heure'),
  creme: press('Lire l’emballage', 'Retourner le pot', 'Que contient-elle vraiment ?', 'En tête de liste, ce qu’il y a le plus. C’est souvent de l’eau.'),
  naissance: pick(['À la naissance', 'Plus tard'], (i, toy) => { toy.classList.toggle('on', !!i); return ['Au moins dix jours ouvrables, payés en principe comme un arrêt maladie, avec parfois un plafond.', 'Quatre mois par parent, à prendre avant les huit ans de l’enfant au plus tard.'][i]; }, 'Moment du congé'),
  frigo: pick(['A', 'C', 'E', 'G'], (i, toy) => { $('.grade', toy).textContent = 'ACEG'[i]; $('.flag', toy).style.fill = ['#6fdc9f', '#d3e85a', '#ffb340', '#ff7a59'][i]; return ['Parmi les plus économes du marché.', 'Plutôt économe.', 'Consommation assez élevée.', 'Le moins économe de l’échelle.'][i]; }, 'Classe énergie'),
  reparation: press('Demander une réparation', 'Tomber en panne', 'En panne, juste après la garantie.', 'C’est reparti. Le fabricant ne peut pas refuser, sauf si c’est impossible.'),
  oiseaux: press('Attendre un peu', 'Revenir au début', 'Trois œufs, juste au-dessus de ta fenêtre.', 'On laisse le nid tranquille jusqu’à l’envol.'),
  miel: press('Voir la nouvelle étiquette', 'Voir l’ancienne étiquette', 'Avant : impossible de savoir d’où il vient.', 'Un exemple d’étiquette : chaque pays, avec sa part.'),
  bio: glisser('Ingrédients bio', 50, 100, 90, n => n + ' %', (n, toy) => { toy.classList.toggle('on', n >= 95); $('.part', toy).textContent = n + ' %'; return n >= 95 ? 'Le logo est autorisé.' : 'Pas de logo : seuls les ingrédients concernés peuvent être dits bio, dans la liste.'; }),
  chocolat: glisser('Cacao', 10, 90, 35, n => n + ' %', (n, toy) => { $('.part', toy).textContent = n + ' %'; return n >= 35 ? 'Peut s’appeler chocolat.' : n >= 25 ? 'Peut s’appeler chocolat au lait, s’il contient assez de lait.' : 'Pas assez de cacao pour s’appeler chocolat, noir ou au lait.'; }),
  salaire: press('Demander la fourchette', 'Reprendre l’annonce', '« Salaire selon profil »', 'Avec des chiffres, tu sais à quoi t’attendre. Ceux-ci sont un exemple.'),
  alerte: press('Donner l’alerte', 'Se taire', 'Tu as vu quelque chose de grave au travail.', 'Être licencié ou rétrogradé pour ça est interdit.'),
  robot: press('Demander qui parle', 'Recommencer', 'Humain ou machine ?', 'La règle : tu ne dois pas avoir à deviner.'),
  allergenes: pick(['Arachides', 'Sésame', 'Lupin', 'Kiwi'], (i, toy) => { toy.classList.toggle('on', i < 3); return i < 3 ? 'Dans la liste des quatorze : doit être signalé.' : 'Pas dans la liste, même si des gens y sont allergiques.'; }, 'Aliment'),
  frites: pick(['Dorées', 'Brunes'], (i, toy) => { toy.classList.toggle('on', !!i); return ['Bien. Moins de cuisson, moins d’acrylamide.', 'Trop cuites : l’acrylamide augmente avec la couleur.'][i]; }, 'Cuisson'),
  fromage: pick(['AOP', 'IGP', 'Aucun label'], (i, toy) => { $('.seal', toy).style.fill = ['#cf2f2f', '#2342b8', 'transparent'][i]; $('.sealtxt', toy).textContent = ['AOP', 'IGP', ''][i]; return ['Produit, transformé et élaboré dans la région.', 'Au moins une étape a lieu dans la région.', 'Le nom protégé est interdit.'][i]; }, 'Label'),
  train: glisser('Retard', 0, 180, 75, n => n + ' min', (n, toy) => { $('.late', toy).textContent = n ? `+${n} min` : 'à l’heure'; const p = indemniteTrain(n); return p ? `Pour un billet à 40 €, on te doit au moins ${40 * p / 100} €.` : 'En dessous d’une heure, rien n’est prévu par la loi européenne.'; }, 5),
  voiture: press('Simuler un choc', 'Repartir', 'Tout va bien.', 'Le 112 est appelé et reçoit ta position.'),
  baignade: pick(['Insuffisante', 'Suffisante', 'Bonne', 'Excellente'], (i, toy) => { [...$('.stars', toy).children].forEach((c, j) => c.style.fill = j < i ? '#ffc83d' : '#d8d4ea'); return ['La baignade doit être interdite ou déconseillée.', 'La note minimale demandée par la loi.', 'Tu peux y aller.', 'La meilleure note.'][i]; }, 'Qualité de l’eau'),
  garantie: glisser('Panne après', 1, 36, 6, n => n + ' mois', (n, toy) => { toy.classList.toggle('on', n <= 24); return n <= 12 ? 'Garanti. Si le vendeur conteste, c’est à lui de le prouver.' : n <= 24 ? 'Garanti, mais selon le pays, la preuve peut être à ta charge.' : 'Hors garantie européenne. Quelques pays vont plus loin.'; }),
  virement: press('Envoyer 20 €', 'Reprendre au début', 'Même un dimanche, à minuit.', 'Reçu. Dix secondes au maximum.'),
  frontiere: pick(['Acheter', 'Être livré', 'Voir un film'], i => ['Oui, au même prix et aux mêmes conditions que les clients du pays.', 'Pas forcément : tu peux devoir venir le chercher ou organiser le transport.', 'Non concerné : un film peut rester réservé à un pays.'][i], 'Ce que tu veux faire'),
  pub: pick(['Tu as 15 ans', 'Tu as 30 ans'], (i, toy) => { toy.classList.toggle('on', !i); return ['Pas de pub choisie d’après ton profil.', 'La pub ciblée est possible, mais jamais d’après ta santé, ta religion ou tes opinions.'][i]; }, 'Ton âge'),
  oubli: press('Demander l’effacement', 'Recréer le compte', 'Un vieux compte que tu n’utilises plus.', 'Effacé. L’entreprise avait un mois pour te répondre.'),
  tabac: press('Mesurer l’avertissement', 'Regarder le paquet', 'Difficile de ne pas le voir.', 'Devant comme derrière.'),
  batterie: press('Retirer la batterie', 'Remettre la batterie', 'Elle ne tient plus la charge.', 'Voilà le geste que la loi veut rendre possible.'),
  liseuse: press('Agrandir le texte', 'Réduire le texte', 'Trop petit pour beaucoup de lecteurs.', 'La même histoire, lisible par plus de monde.'),
  compte: pick(['Sans adresse fixe', 'Nouveau dans le pays', 'Déjà un compte'], i => ['La banque ne peut pas refuser pour cette raison.', 'Ce droit vaut dans toute l’Union, mais le pays peut te demander pourquoi tu veux un compte chez lui.', 'Si tu as déjà un compte dans ce pays, la banque peut refuser.'][i], 'Ta situation'),
};
