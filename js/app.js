/* Assemble la page : étapes, choix, bilan, nouveautés et soleil. */
const icon = s => { const d = document.createElement('div'); d.innerHTML = svg(ART[s.art]); if (s.art === 'night') rest(d, 22); return d.innerHTML; };

/* ---------- les lois du jour : le bon texte et la bonne version, selon la date ---------- */
const DATE = aujourdhui();
const TOUTES = LOIS.map(l => {
  const jour = loiDuJour(l, DATE), suivi = VEILLE.lois[l.id];
  return { ...jour, url: suivi ? lienTexte(suivi, DATE) : jour.url, etat: etatLoi(jour, suivi, DATE) };
});

/* Le tirage du visiteur est gardé dans son navigateur : il reste le même toute la journée. */
let tirage;
try { tirage = JSON.parse(localStorage.getItem('journee-tirage')); } catch {}
tirage = tirer(LOIS, tirage, DATE);
try { localStorage.setItem('journee-tirage', JSON.stringify(tirage)); } catch {}
const DAY = tirage.lois.map(id => TOUTES.find(l => l.id === id));

/* Une page laissée ouverte passe au nouveau tirage quand on y revient le lendemain. */
document.addEventListener('visibilitychange', () => { if (!document.hidden && aujourdhui() !== DATE) location.reload(); });

/* ---------- choix ---------- */
const KINDS = { garder: ['Je garde', '#6fdc9f'], changer: ['Je change', '#ffc83d'], supprimer: ['Je supprime', '#ff7a59'] };
let votes = {};
try { votes = JSON.parse(localStorage.getItem('journee-votes')) || {}; } catch {}
for (const k in votes) if (!KINDS[votes[k]] || !LOIS.some(s => s.id === k)) delete votes[k];

const PAS = 100 / (DAY.length + 1); // écart entre deux heures dans la barre du haut
$('#parade').style.setProperty('--n', DAY.length);
DAY.forEach((s, i) => {
  const el = document.createElement('section');
  el.className = 'scene'; el.id = s.id; el.style.setProperty('--sky', s.sky);
  if (s.text1) el.style.setProperty('--text', s.text1);
  el.innerHTML = `<div class="words"><p class="hour">${s.at}</p><h2>${s.title}</h2><p>${s.text}</p>
    <div class="sides"><div><h3>Pour</h3><p>${s.pro}</p></div><div><h3>Contre</h3><p>${s.con}</p></div></div>
    <p class="ask" id="q-${s.id}">Et toi, tu en fais quoi ?</p>
    <div class="vote" role="group" aria-labelledby="q-${s.id}">${Object.entries(KINDS).map(([k, [t]]) => `<button data-k="${k}">${t}</button>`).join('')}</div>
    <p class="law">Lire le texte : <a href="${s.url}" target="_blank" rel="noopener">${s.law}</a>${s.more ? ` et <a href="${s.more[1]}" target="_blank" rel="noopener">${s.more[0]}</a>` : ''}</p><p class="state"></p></div>
    <div class="toy">${svg(ART[s.art])}<div class="panel"></div></div>`;
  $('#scenes').append(el);
  $('.state', el).textContent = s.etat;
  JEUX[s.id]($('.toy', el), $('.panel', el));
  $('.vote', el).onclick = e => {
    const k = e.target.dataset.k; if (!k) return;
    if (votes[s.id] === k) delete votes[s.id]; else votes[s.id] = k;
    try { localStorage.setItem('journee-votes', JSON.stringify(votes)); } catch {}
    sync();
  };
  $('#parade').insertAdjacentHTML('beforeend', `<li><a href="#${s.id}" aria-label="${s.at}, ${s.name}">${icon(s)}</a></li>`);
  $('#track').insertAdjacentHTML('beforeend', `<a href="#${s.id}" style="left:${(i + 1) * PAS}%" aria-label="${s.at}, ${s.name}">${s.at}</a>`);
});

function sync() {
  for (const s of DAY) for (const b of document.querySelectorAll(`#${s.id} .vote button`)) b.setAttribute('aria-pressed', votes[s.id] === b.dataset.k);
  const faits = DAY.filter(s => votes[s.id]), n = faits.length, kept = faits.filter(s => votes[s.id] === 'garder').length;
  $('#endTitle').textContent = !n ? 'Ta journée t’attend' : n < DAY.length ? `Encore ${DAY.length - n} loi${DAY.length - n > 1 ? 's' : ''} à trancher` : kept === DAY.length ? 'Tu gardes toute ta journée' : kept === 0 ? 'Tu ne gardes rien tel quel' : `Tu gardes ${kept} loi${kept > 1 ? 's' : ''} sur ${DAY.length}`;
  const choix = Object.keys(votes).length;
  $('#endText').textContent = choix ? 'Voici l’Europe que tu as choisie, objet par objet. Elle grandit à chaque visite.' : 'Remonte la page et décide du sort de chaque loi. Tes choix se rangeront ici.';
  $('#copy').hidden = !choix;
  $('#shelves').innerHTML = Object.entries(KINDS).map(([k, [t, c]]) => {
    const mine = TOUTES.filter(s => votes[s.id] === k);
    return `<section class="shelf" style="--c:${c}"><div>${mine.map(s => `<a href="${DAY.includes(s) ? '#' + s.id : s.url}" aria-label="${s.name}" title="${s.name}">${icon(s)}</a>`).join('')}</div><h3>${t} (${mine.length})</h3></section>`;
  }).join('');
}
sync();
const vues = tirage.connues.length;
$('#progress').textContent = vues < LOIS.length ? `Tu as reçu ${vues} lois illustrées sur ${LOIS.length}. Reviens demain pour en découvrir d’autres.` : `Tu as reçu les ${LOIS.length} lois illustrées. Elles repassent maintenant dans un nouvel ordre.`;

$('#copy').onclick = async e => {
  const lines = Object.entries(KINDS).map(([k, [t]]) => [t, TOUTES.filter(s => votes[s.id] === k).map(s => s.name)]).filter(([, l]) => l.length).map(([t, l]) => `${t} : ${l.join(', ')}`);
  try { await navigator.clipboard.writeText('Mes choix pour l’Europe\n' + lines.join('\n')); e.target.textContent = 'Résultat copié'; }
  catch { e.target.textContent = 'Copie bloquée par le navigateur'; }
  setTimeout(() => e.target.textContent = 'Copier mon résultat', 2500);
};

/* ---------- dernières lois adoptées (remplies par la veille automatique) ---------- */
for (const n of VEILLE.nouveautes) {
  const { nom, objet } = resumeTitre(n.titre), li = document.createElement('li'), fort = document.createElement('strong'), a = document.createElement('a');
  fort.textContent = objet;
  a.href = lienCelex(n.celex); a.target = '_blank'; a.rel = 'noopener'; a.textContent = nom;
  li.append(fort, a, ` du ${dateFr(n.date)}`);
  $('#newsList').append(li);
}
$('#news').hidden = !VEILLE.nouveautes.length;
$('#checked').textContent = `Dernière vérification automatique : ${dateFr(VEILLE.verifieLe)}.`;

/* ---------- le soleil suit la page ---------- */
const stops = [$('.open'), ...document.querySelectorAll('.scene'), $('#bilan')];
function sun() {
  const y = scrollY; let i = 0;
  while (i < stops.length - 2 && stops[i + 1].offsetTop <= y + 50) i++;
  const a = stops[i].offsetTop, b = stops[i + 1].offsetTop;
  const pos = Math.min(DAY.length + 1, i + Math.max(0, Math.min(1, (y - a) / (b - a))));
  $('#star').style.left = pos * PAS + '%';
  $('#star').style.background = pos * PAS >= 75 ? '#f6ebc6' : '#ffc83d';
}
addEventListener('scroll', sun, { passive: true }); addEventListener('resize', sun); sun();
