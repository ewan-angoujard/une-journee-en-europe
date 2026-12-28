// Lit les fichiers du site (de simples scripts de navigateur) depuis Node.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

export const racine = new URL('../', import.meta.url);

export function charger(fichiers, noms) {
  const code = fichiers.map(f => readFileSync(new URL(f, racine), 'utf8')).join('\n');
  return vm.runInNewContext(`${code}\n;({ ${noms.join(', ')} })`, { Date, Intl });
}
