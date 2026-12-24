// Logique de l'appli iPhone, sans dépendance directe (testée par test/coeur.test.js).

// Bluetooth natif, avec la même forme que la liaison web de js/compteurs.js (dépôt beybey).
export function creerBluetooth(ble) {
  async function ouvrirBoitier({ service, write, notify, id, pris = [], onBytes, onLost }) {
    await ble.initialize();
    let choisi = id;
    if (!choisi) {
      try { choisi = (await ble.requestDevice({ services: [service] })).deviceId; }
      catch (e) {
        if (!/cancel/i.test(e && e.message)) throw e;
        throw Object.assign(new Error('choix annulé'), { name: 'NotFoundError' });
      }
    }
    // Avant de se connecter : couper ici couperait aussi l'autre joueur.
    if (pris.includes(choisi)) throw new Error('doublon');
    let voulu = false;
    const couper = () => { voulu = true; ble.disconnect(choisi).catch(() => {}); };
    await ble.connect(choisi, () => { if (!voulu) onLost(); });
    try {
      await ble.startNotifications(choisi, service, notify,
        v => onBytes(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)));
    } catch (e) { couper(); throw e; }
    let file = Promise.resolve(); // une seule écriture à la fois
    return {
      id: choisi,
      write: b => { file = file.then(() => ble.writeWithoutResponse(choisi, service, write, new DataView(Uint8Array.of(b).buffer))).catch(() => {}); },
      close: couper
    };
  }
  return { ouvrirBoitier };
}

// Copie des données (clés arene_*) dans un fichier de l'appli, au cas où iOS vide le stockage web.
// Les photos (IndexedDB) n'y sont pas : pour elles, il reste l'export dans Options.
export function creerMiroir({ stockage, lire, ecrire, recharger }) {
  let pret = false, dernier = '';
  const donnees = () => {
    const o = {};
    for (let i = 0; i < stockage.length; i++) {
      const k = stockage.key(i);
      if (k.startsWith('arene_')) o[k] = stockage.getItem(k);
    }
    return o;
  };
  async function demarrer() {
    // vide ou pas : à regarder tout de suite, avant que l'appli n'écrive ses réglages
    const vide = !Object.keys(donnees()).length;
    if (vide) {
      const texte = await lire();
      if (texte) {
        let o;
        try { o = JSON.parse(texte); } catch (e) { return; } // illisible : on n'y touche pas
        const bonnes = Object.entries(o || {}).filter(([k, v]) => k.startsWith('arene_') && typeof v === 'string');
        if (bonnes.length) { bonnes.forEach(([k, v]) => stockage.setItem(k, v)); recharger(); return; }
      }
    }
    pret = true;
  }
  async function sauver() {
    if (!pret) return;
    const o = donnees();
    if (!Object.keys(o).length) return;
    const texte = JSON.stringify(o);
    if (texte === dernier) return;
    await ecrire(texte);
    dernier = texte;
  }
  return { demarrer, sauver };
}

/* écran allumé pendant un match (iPhone sur un trépied) */
export function creerEcran(veille) {
  return on => Promise.resolve(on ? veille.keepAwake() : veille.allowSleep()).catch(() => {});
}

/* heure et batterie lisibles selon le thème de l'appli (DARK = fond sombre, donc écriture claire) */
export const styleBarres = theme => theme === 'futurl' ? 'LIGHT' : 'DARK';

/* mises à jour sans réinstaller : version téléchargée en fond, installée au lancement suivant.
   web = numéro de la version qui tourne ; build = numéro de l'IPA installée. */
export function creerMaj({ updater, lire, web, build, stockage }) {
  const CLE = 'maj_beybey';
  const lu = () => { try { return JSON.parse(stockage.getItem(CLE)) || {}; } catch { return {}; } };
  const garde = o => stockage.setItem(CLE, JSON.stringify(o));
  let enCours = null;

  async function installer() {
    const p = lu();
    if (!(p.web > web)) return false;
    garde({ ...p, essai: p.web });
    try { await updater.set({ id: p.id }); return true; } catch { garde({ rate: p.web }); return false; }
  }
  // au lancement, avant que le joueur ait touché à quoi que ce soit
  async function demarrer() {
    const p = lu();
    if (!(p.web > web)) return;
    // déjà essayée et on est toujours sur l'ancienne : le téléphone a fait marche arrière
    if (p.essai === p.web) garde({ rate: p.web });
    else await installer();
  }
  async function faire(forcer) {
    let m;
    try { m = await lire(); } catch { return 'hors-ligne'; }
    if (!m || !(m.web > web)) return 'a-jour';
    if ((m.natifMin || 0) > build) return 'ipa';
    const p = lu();
    if (p.web === m.web && !p.essai) return 'prete';
    if (p.rate === m.web && !forcer) return 'a-jour';
    try {
      const b = await updater.download({ url: m.url, version: String(m.web), checksum: m.checksum });
      garde({ id: b.id, web: m.web });
      return 'prete';
    } catch { return 'hors-ligne'; }
  }
  const chercher = forcer => enCours || (enCours = faire(forcer).finally(() => { enCours = null; }));
  return { demarrer, chercher, installer };
}
