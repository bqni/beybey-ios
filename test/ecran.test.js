import test from 'node:test';
import assert from 'node:assert/strict';
import { creerEcran } from '../src/coeur.js';

test('écran : allumé pendant le match, veille rendue après, sans planter si le téléphone refuse', async () => {
  const vus = [];
  const ecran = creerEcran({ keepAwake: async () => vus.push('allumé'), allowSleep: async () => { vus.push('veille'); throw new Error('non'); } });
  await ecran(true);
  await ecran(false);
  assert.deepEqual(vus, ['allumé', 'veille']);
});
