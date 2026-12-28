import test from 'node:test';
import assert from 'node:assert/strict';
import { charger } from '../scripts/charger.mjs';

const { piocher, paquet, simplifier, correspond, typeLoi, CATALOGUE } = charger(['js/catalogue.js', 'donnees/catalogue/index.js'],
  ['piocher', 'paquet', 'simplifier', 'correspond', 'typeLoi', 'CATALOGUE']);

test('le catalogue entier passe une seule fois, neuf par neuf', () => {
  const tout = Array.from({ length: CATALOGUE.total }, (_, i) => 'l' + i), vues = [];
  // Par grandes parts, pour que le test reste rapide.
  while (vues.length < tout.length) vues.push(...piocher(tout, vues, 2000));
  assert.equal(new Set(vues).size, tout.length);
  assert.equal(vues.length, tout.length);
  assert.deepEqual([...piocher(tout, vues, 9)], []);
});

test('les résumés passent sans répétition, neuf par jour', () => {
  const tout = CATALOGUE.resumes.map(r => r[0]), vues = [];
  for (;;) { const lot = piocher(tout, vues, 9); if (!lot.length) break; assert.ok(lot.length === 9 || vues.length + lot.length === tout.length); vues.push(...lot); }
  assert.equal(new Set(vues).size, tout.length);
  assert.equal(vues.length, tout.length);
});

test('la recherche ignore les accents, les majuscules et les apostrophes', () => {
  const t = simplifier('Règlement (UE) 2019/904 sur l’Énergie');
  assert.ok(correspond(t, simplifier('energie REGLEMENT').split(' ')));
  assert.ok(correspond(t, ['2019/904']));
  assert.ok(!correspond(t, ['peche']));
});

test('chaque résumé a un paquet stable et chaque type de loi un nom', () => {
  assert.match(paquet('310401_2'), /^\d\d$/);
  assert.equal(paquet('310401_2'), paquet('310401_2'));
  assert.equal(typeLoi('32019L0904'), 'Directive');
});
