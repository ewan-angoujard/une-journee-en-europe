/* Le tirage du jour, propre à chaque visiteur. Testé dans tests/tirage.test.mjs.

   La journée compte neuf moments (7 h 00, 7 h 20…) et chaque moment possède plusieurs lois.
   Chaque nouveau jour, on tire une loi par moment parmi celles que le visiteur n’a pas encore eues.
   Quand toutes les lois d’un moment sont passées, un nouveau tour commence.
   Un jour sans visite ne fait rien perdre : le tirage reprend là où il s’était arrêté. */
const enMinutes = at => { const [h, m] = at.split(' h ').map(Number); return h * 60 + m; };
const moments = lois => [...new Set(lois.map(l => l.at))].sort((a, b) => enMinutes(a) - enMinutes(b));

/* etat : { jour, lois (tirage du jour), tour (déjà passées dans ce tour), connues (déjà passées un jour) } */
function tirer(lois, etat, jour, hasard = Math.random) {
  const existe = new Set(lois.map(l => l.id));
  const liste = x => Array.isArray(x) ? [...new Set(x)].filter(id => existe.has(id)) : [];
  const hier = liste(etat?.lois), connues = new Set(liste(etat?.connues));
  let tour = liste(etat?.tour);
  const choisies = moments(lois).map(at => {
    const ids = lois.filter(l => l.at === at).map(l => l.id);
    const deja = ids.find(id => hier.includes(id));
    if (etat?.jour === jour && deja) return deja;
    let reste = ids.filter(id => !tour.includes(id));
    if (!reste.length) {
      tour = tour.filter(id => !ids.includes(id));
      reste = ids.length > 1 ? ids.filter(id => id !== deja) : ids;
    }
    const id = reste[Math.floor(hasard() * reste.length)];
    tour.push(id); connues.add(id);
    return id;
  });
  return { jour, lois: choisies, tour, connues: [...connues] };
}
