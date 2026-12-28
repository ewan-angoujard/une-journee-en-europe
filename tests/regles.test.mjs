// Lancer avec : node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { charger } from '../scripts/charger.mjs';

const r = charger(['donnees/lois.js', 'js/regles.js'],
  ['LOIS', 'loiDuJour', 'lienTexte', 'etatLoi', 'indemniteVol', 'indemniteTrain', 'resumeTitre', 'dateFr']);
const suivi = (plus = {}) => ({ celex: '32004R0261', enVigueur: true, fin: null, modifiePar: [],
  versions: [{ date: '2005-02-17', celex: '02004R0261-20050217' }, { date: '2027-10-23', celex: '02004R0261-20271023' }], ...plus });
const loi = { relu: '2026-12-28' };

test('le texte sur les vols change tout seul le 23 octobre 2027', () => {
  const avion = r.LOIS.find(l => l.id === 'avion');
  assert.match(r.loiDuJour(avion, '2027-10-22').text, /s’appliquera/);
  assert.match(r.loiDuJour(avion, '2027-10-23').text, /s’applique depuis/);
  assert.equal(r.loiDuJour(avion, '2027-10-23').title, avion.title);
});

test('le lien mène à la version applicable ce jour-là', () => {
  assert.match(r.lienTexte(suivi(), '2027-10-22'), /20050217$/);
  assert.match(r.lienTexte(suivi(), '2027-10-23'), /20271023$/);
  assert.match(r.lienTexte(suivi({ versions: [] }), '2027-01-01'), /32004R0261$/);
});

test('un changement découvert après la relecture prévient le lecteur, même si le texte est plus ancien', () => {
  const change = vu => suivi({ modifiePar: [{ date: '2026-12-20', celex: '32026R9999', vu }] });
  assert.match(r.etatLoi(loi, change('2027-01-04'), '2027-01-05'), /modifiée par un texte du 20 décembre 2026/);
  assert.match(r.etatLoi(loi, change('2026-12-28'), '2027-01-05'), /^En vigueur/);
});

test('une loi abrogée ou expirée est signalée', () => {
  assert.match(r.etatLoi(loi, suivi({ enVigueur: false }), '2027-01-01'), /plus en vigueur/);
  assert.match(r.etatLoi(loi, suivi({ fin: '2032-06-30' }), '2032-06-30'), /^En vigueur/);
  assert.match(r.etatLoi(loi, suivi({ fin: '2032-06-30' }), '2032-07-01'), /plus en vigueur/);
});

test('indemnités de vol', () => {
  const cas = [[1500, 3, true, 0, false], [1500, 3.5, true, 250, false], [5000, 5, true, 400, false], [3500, 5, false, 400, false], [6000, 4, false, 600, true], [6000, 4.5, false, 600, false]];
  for (const [km, h, ue, somme, reductible] of cas) {
    const x = r.indemniteVol(km, h, ue);
    assert.deepEqual([x.somme, x.reductible], [somme, reductible], `${km} km, ${h} h`);
  }
});

test('indemnités de train', () => {
  assert.deepEqual([59, 60, 119, 120].map(r.indemniteTrain), [0, 25, 25, 50]);
});

test('les titres officiels sont raccourcis', () => {
  const t = r.resumeTitre("Règlement (UE) 2026/2825 du Parlement européen et du Conseil du 16 décembre 2026 modifiant le règlement X (Texte présentant de l'intérêt pour l'EEE)");
  assert.deepEqual([t.nom, t.objet], ['Règlement (UE) 2026/2825', 'Modifiant le règlement X']);
  assert.equal(r.resumeTitre('Titre inattendu').objet, 'Titre inattendu');
});
