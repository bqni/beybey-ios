import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMaj } from '../src/coeur.js';

const memoire = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); } }; };
function faux(manifeste, stockage = memoire(), web = 100, build = 7) {
  const vus = [];
  const updater = {
    download: async o => { vus.push(['dl', o.version, o.checksum]); return { id: 'b' + o.version }; },
    set: async o => { vus.push(['set', o.id]); }
  };
  const lire = async () => { if (manifeste instanceof Error) throw manifeste; return manifeste; };
  return { vus, stockage, maj: creerMaj({ updater, lire, web, build, stockage }) };
}
const M = { web: 200, natifMin: 0, url: 'u', checksum: 'c' };

test('maj : rien de neuf, hors ligne, ou il faut une nouvelle IPA', async () => {
  assert.equal(await faux({ ...M, web: 100 }).maj.chercher(), 'a-jour');
  assert.equal(await faux(null).maj.chercher(), 'a-jour');
  assert.equal(await faux(new Error('rien')).maj.chercher(), 'hors-ligne');
  const f = faux({ ...M, natifMin: 8 });
  assert.equal(await f.maj.chercher(), 'ipa');
  assert.deepEqual(f.vus, []);
});

test('maj : téléchargée une fois, installée au lancement suivant', async () => {
  const f = faux(M);
  assert.equal(await f.maj.chercher(), 'prete');
  assert.equal(await f.maj.chercher(), 'prete');
  assert.deepEqual(f.vus, [['dl', '200', 'c']]);
  const suite = faux(M, f.stockage);
  await suite.maj.demarrer();
  assert.deepEqual(suite.vus, [['set', 'b200']]);
});

test('maj : une version qui a planté n\'est pas réinstallée toute seule, mais on peut réessayer', async () => {
  const f = faux(M);
  await f.maj.chercher();
  await faux(M, f.stockage).maj.demarrer();          // installée… puis le téléphone revient à l'ancienne
  const retour = faux(M, f.stockage);
  await retour.maj.demarrer();
  assert.deepEqual(retour.vus, []);
  assert.equal(await retour.maj.chercher(), 'a-jour');
  assert.equal(await retour.maj.chercher(true), 'prete');
});

test('maj : une fois la nouvelle version en route, plus rien à faire', async () => {
  const f = faux(M);
  await f.maj.chercher();
  const neuve = faux(M, f.stockage, 200);
  await neuve.maj.demarrer();
  assert.equal(await neuve.maj.chercher(), 'a-jour');
  assert.deepEqual(neuve.vus, []);
});
