import test from 'node:test';
import assert from 'node:assert/strict';
import { charger } from '../scripts/charger.mjs';

const { LOIS, tirer, moments } = charger(['donnees/lois.js', 'js/tirage.js'], ['LOIS', 'tirer', 'moments']);
const nb = moments(LOIS).length;
const parMoment = Math.max(...moments(LOIS).map(at => LOIS.filter(l => l.at === at).length));

test('neuf lois par jour, dans l’ordre des heures', () => {
  const t = tirer(LOIS, null, 'j1');
  assert.deepEqual([...t.lois].map(id => LOIS.find(l => l.id === id).at), [...moments(LOIS)]);
});

test('le tirage reste le même toute la journée', () => {
  const t = tirer(LOIS, null, 'j1');
  assert.deepEqual([...tirer(LOIS, t, 'j1').lois], [...t.lois]);
});

test('toutes les lois passent avant qu’une seule ne revienne, pour 500 visiteurs', () => {
  for (let v = 0; v < 500; v++) {
    let t = null; const recues = [];
    for (let j = 0; j < parMoment; j++) { t = tirer(LOIS, t, 'j' + j); recues.push(...t.lois); }
    assert.equal(new Set(recues).size, LOIS.length);
    assert.equal(recues.length, LOIS.length);
  }
});

test('jamais la même loi deux jours de suite, même après un tour complet', () => {
  let t = tirer(LOIS, null, 'j0');
  for (let j = 1; j < 400; j++) {
    const suite = tirer(LOIS, t, 'j' + j);
    assert.ok(!suite.lois.some(id => t.lois.includes(id)));
    t = suite;
  }
});

test('deux visiteurs du même jour ont des tirages différents', () => {
  const tirages = Array.from({ length: 1000 }, () => tirer(LOIS, null, 'j1').lois.join());
  assert.ok(new Set(tirages).size > 950);
});

test('une loi ajoutée ou retirée, ou une mémoire abîmée, ne casse rien', () => {
  const t = tirer(LOIS, null, 'j1'), sans = LOIS.filter(l => l.id !== t.lois[0]);
  const suite = tirer(sans, t, 'j1');
  assert.equal(suite.lois.length, nb);
  assert.deepEqual([...suite.lois].slice(1), [...t.lois].slice(1));
  for (const abime of [{}, 5, 'x', { jour: 'j1', lois: 'non', tour: [null] }]) assert.equal(tirer(LOIS, abime, 'j1').lois.length, nb);
});
