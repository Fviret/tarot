// Réunit le jeu de tarot dans un seul fichier, Tarot.html, à ouvrir d'un double-clic sous Windows.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(dir, f), 'utf8');
const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${read('style.css')}</style>`)
  .replace(/<script src="(\w+\.js)"><\/script>/g, (_, f) => `<script>\n${read(f)}</script>`);
writeFileSync(join(dir, 'Tarot.html'), html);
console.log('Tarot.html prêt');
