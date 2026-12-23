# Beybey pour iPhone

Emballage de l'appli web [bqni/beybey](https://github.com/bqni/beybey) avec Capacitor. Le code de l'appli reste dans `beybey` :
ici il n'y a que ce qui est propre à l'iPhone.

| Fichier | Rôle |
|---|---|
| `src/coeur.js` | Bluetooth natif et copie automatique des données (testé) |
| `src/natif.js` | Branchement sur le téléphone |
| `scripts/preparer.mjs` | Copie l'appli web dans `www/` |
| `.github/workflows/ipa.yml` | Fabrique `Beybey.ipa` sur un Mac de GitHub |

## Fabriquer l'appli

1. La branche de `beybey` avec les compteurs doit être sur GitHub.
2. Onglet **Actions** > **ipa** > **Run workflow**.
3. Télécharger `Beybey-ipa` (un zip qui contient `Beybey.ipa`).

## L'installer

SideStore s'installe une première fois depuis un ordinateur (iloader). Ensuite : SideStore > **+** > `Beybey.ipa`.
Avec un identifiant Apple gratuit, la signature dure 7 jours et 3 applis au maximum. Prends un identifiant
secondaire, et ne mets jamais le fichier d'appairage dans un dépôt.

## Données

L'appli iPhone a son propre stockage : exporte tes données sur le site, puis importe-les dans l'appli.
La copie automatique garde la collection, l'historique et les réglages, **pas les photos** : l'export reste nécessaire.

## À vérifier sur l'iPhone (pas testable sans appareil)

- La compilation elle-même (jamais lancée).
- Le Bluetooth avec un vrai boîtier.
- L'export de sauvegarde (partage iOS), le scan QR, les sons.
