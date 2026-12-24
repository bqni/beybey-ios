// Branchement sur le téléphone. Chargé avant tous les scripts de Beybey.
import { BleClient } from '@capacitor-community/bluetooth-le';
import { Capacitor, SystemBars } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { creerBluetooth, creerEcran, creerMiroir, styleBarres } from './coeur.js';

if (Capacitor.isNativePlatform()) {
  window.BeybeyNatif = creerBluetooth(BleClient);
  window.BeybeyNatif.ecranAllume = creerEcran(KeepAwake);

  const barres = () => SystemBars.setStyle({ style: styleBarres(document.documentElement.dataset.theme) }).catch(() => {});
  new MutationObserver(barres).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  barres();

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
