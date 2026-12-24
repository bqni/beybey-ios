// Branchement sur le téléphone. Chargé avant tous les scripts de Beybey.
import { BleClient } from '@capacitor-community/bluetooth-le';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { creerBluetooth, creerEcran, creerMiroir } from './coeur.js';

if (Capacitor.isNativePlatform()) {
  window.BeybeyNatif = creerBluetooth(BleClient);
  window.BeybeyNatif.ecranAllume = creerEcran(KeepAwake);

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
