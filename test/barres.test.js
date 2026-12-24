import test from 'node:test';
import assert from 'node:assert/strict';
import { styleBarres } from '../src/coeur.js';

test('heure et batterie : écriture claire sur le thème sombre, foncée sur le thème clair', () => {
  assert.equal(styleBarres('futur'), 'DARK');
  assert.equal(styleBarres(undefined), 'DARK');
  assert.equal(styleBarres('futurl'), 'LIGHT');
});
