import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const compiled = await build({
  stdin: {
    contents: "export * from './biology'; export * from './steps'; export * from './player'; export * from './scenes';",
    resolveDir: fileURLToPath(new URL('../src/', import.meta.url)),
  },
  bundle: true, format: 'esm', write: false,
});
const data = await import('data:text/javascript;base64,' + Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const { Player, dnaComplement, transcribe, coding, template, transcript, frame, decode, anticodon3to5,
  readingFrame, transcriptionSteps, translationSteps, overviewSteps, renderScene, modules } = data;

test('DNA-Basenpaarung und gegenläufige Vorlage', () => {
  assert.equal(dnaComplement([...'ATGC']).join(''), 'TACG');
  assert.deepEqual(dnaComplement(dnaComplement(coding)), coding);
  assert.equal(template.join(''), 'TACC GAAAGCTTATT'.replaceAll(' ', ''));
});

test('Die 3′→5′ gelesene DNA ergibt RNA in 5′→3′-Richtung', () => {
  assert.equal(transcribe([...'ATGC']).join(''), 'UACG');
  assert.equal(transcript.join(''), 'AUGGCUUUCGA AUAA'.replaceAll(' ', ''));
  assert.deepEqual(transcriptionSteps.slice(4, -1).map(s => s.made), Array.from({ length: 15 }, (_, i) => i + 1));
  assert.deepEqual(transcriptionSteps.slice(4, -1).map(s => s.enzyme), Array.from({ length: 15 }, (_, i) => i));
  assert.equal(transcriptionSteps.at(-1).open, -1);
  assert.equal(transcriptionSteps.at(-1).released, true);
});

test('Codon und Anticodon sind komplementär und gegenläufig', () => {
  assert.deepEqual(frame.codons.slice(0, -1).map(anticodon3to5), ['UAC', 'CGA', 'AAG', 'CUU']);
});

test('Standardcode, Start, Leseraster und alle drei Stopps', () => {
  assert.equal(decode('AUG'), 'Met');
  for (const stop of ['UAA', 'UAG', 'UGA']) assert.equal(decode(stop), 'stop');
  assert.throws(() => decode('ATG'), RangeError);
  assert.deepEqual(frame.peptide, ['Met', 'Ala', 'Phe', 'Glu']);
  assert.equal(frame.stop, 'UAA');
  assert.deepEqual(readingFrame([...'CCAUGUAGGCU']), { start: 2, codons: ['AUG', 'UAG'], peptide: ['Met'], stop: 'UAG' });
  assert.equal(readingFrame([...'GCUUAA']).start, -1);
});

test('Peptidübertragung, Codon-Schritte und Freisetzung', () => {
  const transfers = translationSteps.filter(s => s.acceptor >= 0 && s.anchor === s.acceptor);
  assert.deepEqual(transfers.map(s => s.length), [2, 3, 4]);
  assert.deepEqual(translationSteps.filter(s => s.exiting >= 0).map(s => s.cursor), [1, 2, 3]);
  const stop = translationSteps.find(s => s.stop);
  assert.equal(stop.cursor, 3);
  assert.equal(stop.acceptor, -1);
  assert.equal(stop.length, 4);
  assert.equal(translationSteps.at(-1).released, true);
});

test('Vorwärts, Rückwärts, Pause und Neustart auch mitten im Übergang', () => {
  const player = new Player(4);
  player.next();
  player.tick(285);
  assert.equal(player.position, .5);
  player.toggle();
  player.tick(285);
  assert.equal(player.position, .5);
  player.previous();
  player.tick(285);
  assert.equal(player.position, 0);
  player.jump(3);
  player.next();
  player.tick(180);
  player.reset();
  player.tick(1000);
  assert.equal(player.position, 0);
  assert.equal(player.active, false);
  player.speed = 2;
  player.next();
  player.tick(285);
  assert.equal(player.step, 1);
});

test('Ein Überblick-Schritt dauert bei Tempo 1× deutlich länger als ein Detailschritt', () => {
  assert.ok(modules.overview.duration >= 3000);
  assert.equal(modules.transcription.duration, 570);
  const player = new Player(4);
  player.duration = modules.overview.duration;
  player.next();
  player.tick(1000);
  assert.ok(player.position > 0 && player.position < .5);
  player.tick(modules.overview.duration);
  assert.equal(player.step, 1);
});

test('Im Schritt-Modus hält Start nach einem Schritt an', () => {
  const player = new Player(3);
  assert.equal(player.auto, false);
  player.toggle();
  for (let i = 0; i < 40; i += 1) player.tick(80);
  assert.equal(player.position, 1);
  assert.equal(player.active, false);
  player.toggle();
  player.tick(285);
  player.auto = true;
  for (let i = 0; i < 40; i += 1) player.tick(80);
  assert.equal(player.step, 3);
  const reduced = new Player(3, true);
  reduced.toggle();
  reduced.tick(80);
  reduced.tick(2000);
  assert.equal(reduced.step, 1);
  assert.equal(reduced.active, false);
});

test('Automatisches Abspielen hält am Ende und ist reproduzierbar', () => {
  function run(reducedMotion) {
    const player = new Player(2, reducedMotion);
    player.auto = true;
    player.toggle();
    const positions = Array.from({ length: 30 }, () => { player.tick(80); return player.position; });
    assert.equal(player.step, 2);
    assert.equal(player.playing, false);
    player.toggle();
    assert.equal(player.step, 0);
    return positions;
  }
  assert.deepEqual(run(false), run(false));
  assert.deepEqual([...new Set(run(true))], [1, 2]);
});

test('Der Einbau eines RNA-Nukleotids endet ohne Sprung im nächsten Zustand', () => {
  const backbone = svg => [...svg.matchAll(/<path d="([^"]+)" fill="none" stroke="#3d2c78"/g)].map(m => m[1]).join(' ');
  const numbers = d => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  for (let step = 5; step < transcriptionSteps.length - 1; step += 1) {
    const before = numbers(backbone(renderScene('transcription', step - 1e-6, true)));
    const after = numbers(backbone(renderScene('transcription', step, true)));
    assert.equal(before.length, after.length, `Schritt ${step}`);
    assert.ok(before.every((value, i) => Math.abs(value - after[i]) < .05), `Schritt ${step}`);
  }
});

test('Alle SVG-Zustände und Übergänge sind wiederholbar', () => {
  for (const [module, steps] of Object.entries({ overview: overviewSteps, transcription: transcriptionSteps, translation: translationSteps })) {
    for (let i = 0; i < steps.length; i += .25) {
      const step = Math.min(i, steps.length - 1);
      const labeled = renderScene(module, step, true);
      assert.equal(renderScene(module, step, true), labeled);
      assert.doesNotMatch(labeled, /NaN|undefined/);
      assert.doesNotMatch(renderScene(module, step, false), /<text/);
    }
  }
});
