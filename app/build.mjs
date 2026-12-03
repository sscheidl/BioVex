import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const read = file => readFile(new URL(file, import.meta.url), 'utf8');
const [html, css, result] = await Promise.all([
  read('./index.html'),
  read('./style.css'),
  build({
    absWorkingDir: fileURLToPath(new URL('.', import.meta.url)),
    entryPoints: ['src/main.ts'],
    format: 'iife',
    bundle: true,
    write: false,
    target: 'safari15.4',
  }),
]);
const dist = new URL('./dist/', import.meta.url);
await mkdir(dist, { recursive: true });
await writeFile(new URL('index.html', dist), html
  .replace('<!-- CSS -->', () => `<style>\n${css}</style>`)
  .replace('<!-- JS -->', () => `<script>\n${result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`));
