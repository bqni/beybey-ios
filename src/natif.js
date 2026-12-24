// Branchement sur le téléphone. Chargé avant tous les scripts de Beybey.
import { BleClient } from '@capacitor-community/bluetooth-le';
import { Capacitor, CapacitorHttp, SystemBars } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { creerBluetooth, creerEcran, creerMaj, creerMiroir, styleBarres } from './coeur.js';

// publié par le dépôt beybey-ios (Actions > maj)
const MANIFESTE = 'https://github.com/bqni/beybey-ios/releases/download/maj/maj.json';

async function lireManifeste() {
  const r = await CapacitorHttp.get({ url: MANIFESTE + '?t=' + Date.now(), connectTimeout: 8000, readTimeout: 8000 });
  if (r.status === 404) return null;
  if (r.status !== 200) throw new Error('maj ' + r.status);
  return typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
}

function brancherMaj() {
  // VERSION_WEB est écrit à la fabrication (scripts/preparer.mjs)
  const maj = CapacitorUpdater.current().then(({ native }) => creerMaj({
    updater: CapacitorUpdater, lire: lireManifeste, web: VERSION_WEB,
    build: Number(String(native).split('.').pop()) || 0, stockage: localStorage
  }));
  window.BeybeyNatif.maj = {
    web: VERSION_WEB,
    chercher: forcer => maj.then(m => m.chercher(forcer)),
    installer: () => maj.then(m => m.installer())
  };
  // « tout va bien » : sans ce signal, le téléphone revient à la version d'avant
  addEventListener('load', () => setTimeout(() => {
    if (typeof window.startMatch === 'function' && document.querySelector('#tabs button')) CapacitorUpdater.notifyAppReady().catch(() => {});
  }, 500));
  maj.then(async m => {
    await m.demarrer();
    if (await m.chercher() === 'prete') setTimeout(() => window.vidToast?.('Mise à jour prête : elle s\'installe à la prochaine ouverture.'), 1500);
  }).catch(() => {});
}

if (Capacitor.isNativePlatform()) {
  window.BeybeyNatif = creerBluetooth(BleClient);
  window.BeybeyNatif.ecranAllume = creerEcran(KeepAwake);

  const barres = () => SystemBars.setStyle({ style: styleBarres(document.documentElement.dataset.theme) }).catch(() => {});
  new MutationObserver(barres).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  barres();
  brancherMaj();

  const fichier = { path: 'sauvegarde-auto.json', directory: Directory.Library, encoding: Encoding.UTF8 };
  const miroir = creerMiroir({
    stockage: localStorage,
    lire: () => Filesystem.readFile(fichier).then(r => r.data).catch(() => null),
    ecrire: data => Filesystem.writeFile({ ...fichier, data }),
    recharger: () => location.reload()
  });
  const sauver = () => miroir.sauver().catch(() => {});
  miroir.demarrer().then(() => {
    setInterval(sauver, 20000);
    addEventListener('pagehide', sauver);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sauver(); });
  });
}
