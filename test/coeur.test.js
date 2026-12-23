import test from 'node:test';
import assert from 'node:assert';
import { creerBluetooth, creerMiroir } from '../src/coeur.js';

const U = { service: 's', write: 'w', notify: 'n' };
function fauxBle(o = {}) {
  const log = [];
  return { log,
    initialize: async () => log.push('init'),
    requestDevice: async q => { if (o.annule) throw new Error('requestDevice cancelled.'); log.push('choisir ' + q.services[0]); return { deviceId: 'A' }; },
    connect: async (id, perdu) => { log.push('connect ' + id); log.perdu = perdu; },
    startNotifications: async (id, s, c, cb) => { if (o.panne) throw new Error('panne'); log.cb = cb; },
    writeWithoutResponse: async (id, s, c, v) => log.push('ecrit ' + c + ' ' + v.getUint8(0)),
    disconnect: async id => log.push('couper ' + id) };
}

test('ouvre un boîtier, reçoit les octets et écrit une commande', async () => {
  const ble = fauxBle(), recus = [];
  const l = await creerBluetooth(ble).ouvrirBoitier({ ...U, onBytes: b => recus.push(Array.from(b)), onLost() {} });
  assert.strictEqual(l.id, 'A');
  ble.log.cb(new DataView(Uint8Array.of(160, 2, 3).buffer));
  assert.deepStrictEqual(recus, [[160, 2, 3]]);
  l.write(0x51); await new Promise(r => setTimeout(r, 5));
  assert.ok(ble.log.includes('ecrit w 81'));
});

test('reconnecte sans rouvrir la liste, et signale la coupure', async () => {
  const ble = fauxBle(); let coupe = 0;
  await creerBluetooth(ble).ouvrirBoitier({ ...U, id: 'B', onBytes() {}, onLost: () => coupe++ });
  assert.ok(ble.log.includes('connect B') && !ble.log.some(x => x.startsWith('choisir')));
  ble.log.perdu();
  assert.strictEqual(coupe, 1);
});

test('couper volontairement ne compte pas comme une perte', async () => {
  const ble = fauxBle(); let coupe = 0;
  const l = await creerBluetooth(ble).ouvrirBoitier({ ...U, onBytes() {}, onLost: () => coupe++ });
  l.close(); ble.log.perdu();
  assert.strictEqual(coupe, 0);
});

test('refuse le boîtier de l\'autre joueur avant de s\'y connecter', async () => {
  const ble = fauxBle();
  await assert.rejects(creerBluetooth(ble).ouvrirBoitier({ ...U, pris: ['A'], onBytes() {}, onLost() {} }), /doublon/);
  assert.ok(!ble.log.some(x => x.startsWith('connect') || x.startsWith('couper')));
});

test('choix annulé : même erreur que sur le web', async () => {
  await assert.rejects(creerBluetooth(fauxBle({ annule: true })).ouvrirBoitier({ ...U, onBytes() {}, onLost() {} }), { name: 'NotFoundError' });
});

test('échec après connexion : le boîtier est libéré', async () => {
  const ble = fauxBle({ panne: true });
  await assert.rejects(creerBluetooth(ble).ouvrirBoitier({ ...U, onBytes() {}, onLost() {} }), /panne/);
  assert.ok(ble.log.includes('couper A'));
});

function monde(initial = {}, fichier = null) {
  const m = { ...initial };
  const w = { fichier, recharge: 0, m,
    stockage: { get length() { return Object.keys(m).length; }, key: i => Object.keys(m)[i], getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } },
    lire: async () => w.fichier, ecrire: async s => { w.fichier = s; }, recharger: () => w.recharge++ };
  w.miroir = creerMiroir(w);
  return w;
}

test('copie les données de Beybey (et rien d\'autre) dans un fichier', async () => {
  const w = monde({ arene_custom: '[1]', autre: 'x' });
  await w.miroir.demarrer(); await w.miroir.sauver();
  assert.deepStrictEqual(JSON.parse(w.fichier), { arene_custom: '[1]' });
});

test('stockage vidé par iOS : restaure la copie et recharge', async () => {
  const w = monde({}, JSON.stringify({ arene_custom: '[1]', pirate: 'x', arene_n: 5 }));
  await w.miroir.demarrer();
  assert.deepStrictEqual(w.m, { arene_custom: '[1]' });
  assert.strictEqual(w.recharge, 1);
});

test('n\'écrase jamais la copie avant de l\'avoir lue, ni avec du vide', async () => {
  const w = monde({}, '{"arene_custom":"[1]"}');
  await w.miroir.sauver();
  assert.strictEqual(w.fichier, '{"arene_custom":"[1]"}');
  const v = monde({}, 'pas du json');
  await v.miroir.demarrer(); await v.miroir.sauver();
  assert.strictEqual(v.fichier, 'pas du json');
});

test('données présentes : elles gagnent sur la copie', async () => {
  const w = monde({ arene_custom: '[2]' }, '{"arene_custom":"[1]"}');
  await w.miroir.demarrer();
  assert.strictEqual(w.m.arene_custom, '[2]'); assert.strictEqual(w.recharge, 0);
});
