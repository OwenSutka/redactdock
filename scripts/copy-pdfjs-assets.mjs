import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'node_modules', 'pdfjs-dist');
const target = join(root, 'public', 'pdfjs');

await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
await cp(join(source, 'standard_fonts'), join(target, 'standard_fonts'), { recursive: true });
await cp(join(source, 'cmaps'), join(target, 'cmaps'), { recursive: true });
console.log('Copied PDF.js font and CMap assets.');
