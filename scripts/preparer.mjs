// Copie l'appli web Beybey dans www/ et ajoute la partie iPhone.
// Usage : npm run preparer -- chemin/vers/beybey
import { cp, mkdir, readFile, rm, writeFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { build } from 'esbuild';

const source = process.argv[2];
if (!source) throw new Error('Donne le chemin du dépôt beybey.');
const elements = ['index.html', 'style.css', 'boot.js', 'data.js', 'catalogue.js', 'catalogue-ajouts.js', 'ph.js', 'stats.js',
  'js', 'lib', 'fonts', 'photos', 'sons', 'avatars', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'CREDITS.txt', 'LICENSE'];

await access(join(source, 'js', 'compteurs.js')).catch(() => { throw new Error('Ce dépôt beybey ne contient pas encore les compteurs RPM (js/compteurs.js).'); });
await rm('www', { recursive: true, force: true });
await mkdir('www');
for (const e of elements) await cp(join(source, e), join('www', e), { recursive: true });

const page = await readFile('www/index.html', 'utf8');
const repere = '<script src="boot.js"></script>';
if (!page.includes(repere)) throw new Error('index.html a changé : balise boot.js introuvable.');
await writeFile('www/index.html', page.replace(repere, '<script src="natif.js"></script>\n' + repere));
await build({ entryPoints: ['src/natif.js'], bundle: true, format: 'iife', target: 'safari15', outfile: 'www/natif.js', logLevel: 'warning' });
console.log('www/ prêt');
