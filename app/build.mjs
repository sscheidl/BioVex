import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { topics } from './topics.mjs';

const read = file => readFile(new URL(file, import.meta.url), 'utf8');
const [template, css] = await Promise.all([read('./index.html'), read('./style.css')]);
const dist = new URL('./dist/', import.meta.url);
await mkdir(dist, { recursive: true });

/** Ersetzt genau eine Stelle der Vorlage und bricht ab, wenn sie fehlt. */
function swap(html, pattern, replacement) {
  if (!pattern.test(html)) throw new Error(`Vorlage index.html: ${pattern} nicht gefunden.`);
  return html.replace(pattern, () => replacement);
}

// index.html ist die Seite der Proteinbiosynthese und zugleich die Vorlage für die übrigen Themen.
for (const topic of topics) {
  const result = await build({
    absWorkingDir: fileURLToPath(new URL('.', import.meta.url)),
    entryPoints: [topic.entry],
    format: 'iife',
    bundle: true,
    write: false,
    target: 'safari15.4',
  });
  const tabs = topic.modules.map(([id, name], i) =>
    `<button type="button" data-module="${id}"${i ? '' : ' aria-current="page"'}>${name}</button>`).join('\n      ');
  let html = template;
  html = swap(html, /<title>[^<]*<\/title>/, `<title>${topic.title} · BioVex</title>`);
  html = swap(html, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${topic.description}">`);
  html = swap(html, /(<nav class="tabs"[^>]*>)[\s\S]*?(\n    <\/nav>)/, `<nav class="tabs" aria-label="Abschnitte">\n      ${tabs}\n    </nav>`);
  html = swap(html, /<h1>[^<]*<\/h1>/, `<h1>${topic.title}</h1>`);
  html = swap(html, /(<footer><span>[^<]*<\/span><span>)[^<]*(<\/span><\/footer>)/, html.match(/<footer><span>[^<]*<\/span><span>/)[0] + topic.footer + '</span></footer>');
  await writeFile(new URL(topic.file, dist), html
    .replace('<!-- CSS -->', () => `<style>\n${css}</style>`)
    .replace('<!-- JS -->', () => `<script>\n${result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`));
}
