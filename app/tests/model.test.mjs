import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const compiled = await build({
  stdin: {
    contents: "export * from './biology'; export * from './steps'; export * from './player'; export * from './scenes'; export * from './intro'; export * as replication from './replication'; export * as code from './code'; export * as division from './division';",
    resolveDir: fileURLToPath(new URL('../src/', import.meta.url)),
  },
  bundle: true, format: 'esm', write: false,
});
const data = await import('data:text/javascript;base64,' + Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const { Player, dnaComplement, transcribe, coding, template, transcript, frame, decode, anticodon3to5,
  readingFrame, transcriptionSteps, translationSteps, overviewSteps, renderScene, modules,
  INTRO_LENGTH, STOPS, introFrame, introMarkup, replication, code, division } = data;

test('DNA-Basenpaarung und gegenläufige Vorlage', () => {
  assert.equal(dnaComplement([...'ATGC']).join(''), 'TACG');
  assert.deepEqual(dnaComplement(dnaComplement(coding)), coding);
  assert.equal(template.join(''), 'TACC GAAAGCTTATT'.replaceAll(' ', ''));
});

test('Die 3′→5′ gelesene DNA ergibt RNA in 5′→3′-Richtung', () => {
  assert.equal(transcribe([...'ATGC']).join(''), 'UACG');
  assert.equal(transcript.join(''), 'AUGGCUUUCGA AUAA'.replaceAll(' ', ''));
  assert.deepEqual(transcriptionSteps.slice(5, -1).map(s => s.made), Array.from({ length: 15 }, (_, i) => i + 1));
  assert.deepEqual(transcriptionSteps.slice(5, -1).map(s => s.enzyme), Array.from({ length: 15 }, (_, i) => i));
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

test('Die Einführung fliegt ohne Sprung durch alle Ebenen und endet im Überblick', () => {
  assert.ok(INTRO_LENGTH > 15 && INTRO_LENGTH < 35);
  // Eine Ebene, die in zwei aufeinanderfolgenden Bildern sichtbar ist, darf sich nur wenig bewegen.
  let previous = introFrame(0);
  for (let time = 1 / 60; time <= INTRO_LENGTH; time += 1 / 60) {
    const frame = introFrame(time);
    frame.layers.forEach((layer, k) => {
      const before = previous.layers[k];
      if (!layer || !before) return;
      assert.ok(Math.abs(Math.log(layer.scale / before.scale)) < .06, `Zoomsprung bei ${time.toFixed(2)} s`);
      const center = [(560 - layer.x) / layer.scale, (215 - layer.y) / layer.scale];
      const moved = Math.hypot(center[0] * before.scale + before.x - 560, center[1] * before.scale + before.y - 215);
      assert.ok(moved < 24, `Kamerasprung von ${moved.toFixed(1)} px bei ${time.toFixed(2)} s`);
    });
    previous = frame;
  }
  const start = introFrame(0);
  assert.deepEqual(start.layers[0], { scale: 1, x: 0, y: 0, opacity: 1 });
  assert.equal(start.captions[0], 1);
  // Am Ende liegt das Kernplasma deckungsgleich über dem Überblick und blendet aus.
  const end = introFrame(INTRO_LENGTH);
  assert.ok(Math.abs(end.layers[3].scale - 22) < 1e-9 && end.surface === false && end.opacity === 0);
  assert.ok(Math.abs(end.layers[3].x + 21 * 560) < 1e-6);
  // Bei reduzierter Bewegung steht die Kamera nur an den Stationen.
  const stations = new Set();
  for (let time = 0; time < INTRO_LENGTH; time += .25) {
    const shown = introFrame(time, true).layers.map((layer, k) => [layer, k]).filter(([layer]) => layer);
    const [front, level] = shown[shown.length - 1];
    const station = level === 3 && Math.abs(front.scale - 22) < 1e-9 ? 4 : level;
    assert.ok(front.opacity === 1 && (Math.abs(front.scale - 1) < 1e-9 || station === 4), `Zwischenbild bei ${time} s`);
    stations.add(station);
  }
  assert.deepEqual([...stations], [0, 1, 2, 3, 4]);
  assert.equal(STOPS.length, 5);
  const markup = introMarkup();
  assert.doesNotMatch(markup, /https?:/);
  assert.match(markup, /Mundschleimhaut/);
  assert.match(markup, /Kernpore/);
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
  for (let step = 6; step < transcriptionSteps.length - 1; step += 1) {
    const before = numbers(backbone(renderScene('transcription', step - 1e-6, true)));
    const after = numbers(backbone(renderScene('transcription', step, true)));
    assert.equal(before.length, after.length, `Schritt ${step}`);
    assert.ok(before.every((value, i) => Math.abs(value - after[i]) < .05), `Schritt ${step}`);
  }
});

test('Die Doppelhelix entwindet sich zur Strickleiter, bevor die Polymerase bindet', () => {
  assert.deepEqual(transcriptionSteps.map(s => s.twist), [1, ...Array(transcriptionSteps.length - 1).fill(0)]);
  assert.equal(transcriptionSteps[0].attached, false);
  assert.equal(transcriptionSteps[1].attached, false);
  assert.equal(transcriptionSteps[2].attached, true);
  assert.ok(modules.transcription.pace[0] > 1);
  // Im Helixzustand liegt jeder Strang abwechselnd vorn und hinten. Die vorderen Abschnitte kommen als eigene Pfade hinzu.
  const coding = svg => (svg.match(/stroke="#c9b7e0"/g) ?? []).length;
  assert.ok(coding(renderScene('transcription', 0, true)) > coding(renderScene('transcription', 1, true)));
  assert.match(renderScene('transcription', 0, true), /DNA-Doppelhelix/);
  assert.doesNotMatch(renderScene('transcription', 1, true), /DNA-Doppelhelix/);
});

test('Die entstehende RNA heißt mRNA', () => {
  assert.match(renderScene('transcription', 12, true), />Wachsende mRNA</);
  assert.match(renderScene('transcription', transcriptionSteps.length - 1, true), />mRNA</);
});

test('Ein langsamer Übergang braucht entsprechend mehr Zeit', () => {
  const player = new Player(3);
  player.pace = [4];
  player.next();
  player.tick(570);
  assert.ok(Math.abs(player.position - .25) < 1e-9);
  player.tick(3 * 570);
  assert.equal(player.step, 1);
  player.next();
  player.tick(570);
  assert.equal(player.step, 2);
  player.previous();
  player.tick(570);
  assert.equal(player.step, 1);
  player.previous();
  player.tick(570);
  assert.ok(Math.abs(player.position - .75) < 1e-9);
});

test('Eine neue Peptidbindung leuchtet auf', () => {
  const bondSteps = translationSteps.map((s, i) => [s, i]).filter(([s]) => s.acceptor >= 0 && s.anchor === s.acceptor).map(([, i]) => i);
  assert.equal(bondSteps.length, frame.peptide.length - 1);
  for (const step of bondSteps) {
    assert.match(renderScene('translation', step, true), /class="bond-flash"/);
    assert.doesNotMatch(renderScene('translation', step - 1, true), /bond-flash/);
    assert.ok(modules.translation.pace[step - 1] > 1);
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

test('Replikation: Beide Tochterstränge sind komplementär und der Ablauf ist semikonservativ', () => {
  const { forkSteps, overviewSteps: overview, PIECE, GAPS } = replication;
  for (const steps of [forkSteps, overview]) {
    const last = steps.at(-1);
    assert.ok(last.top.every(Boolean) && last.bottom.every(Boolean));
    assert.equal(last.gaps, 0);
    assert.equal(last.fork, coding.length - 1);
    // Neue Basen entstehen nur an geöffneten Stellen und verschwinden nie wieder.
    steps.forEach((step, k) => {
      step.top.forEach((present, i) => { if (present) assert.ok(i <= step.fork, `oben ${k}/${i}`); });
      step.bottom.forEach((present, i) => { if (present) assert.ok(i <= step.fork, `unten ${k}/${i}`); });
      if (k) steps[k - 1].top.forEach((present, i) => { if (present) assert.ok(step.top[i]); });
    });
  }
  assert.deepEqual(forkSteps.map(s => s.twist), [1, ...Array(forkSteps.length - 1).fill(0)]);
  // Kontinuierlich: Der untere Strang wächst immer von links bis zur Gabel. Diskontinuierlich: oben in ganzen Stücken.
  for (const step of forkSteps) {
    const lead = step.bottom.filter(Boolean).length;
    assert.deepEqual(step.bottom, step.bottom.map((_, i) => i < lead));
    assert.equal(step.top.filter(Boolean).length % PIECE, 0);
  }
  assert.deepEqual(GAPS, [5, 10]);
  const order = forkSteps.map(s => `${s.bottom.filter(Boolean).length}/${s.top.filter(Boolean).length}`);
  assert.deepEqual([...new Set(order)], ['0/0', '5/0', '5/5', '10/5', '10/10', '15/10', '15/15']);
  // Die Ligase schließt die Lücken erst, nachdem alle Stücke vorhanden sind.
  const ligation = forkSteps.findIndex(s => s.gaps === 0);
  assert.ok(forkSteps[ligation].ligase && forkSteps[ligation - 1].ligase && forkSteps[ligation - 1].top.every(Boolean));
  const svg = replication.renderScene('fork', ligation, true);
  assert.equal((svg.match(/class="bond-flash"/g) ?? []).length, 4);
  // Der neue obere Strang trägt die Basen des unteren alten Strangs und umgekehrt.
  const letters = replication.renderScene('fork', forkSteps.length - 1, true).match(/class="base-letter"[^>]*>[ATGC]</g).map(m => m.at(-2)).join('');
  assert.equal(letters, [coding, template, template, coding].map(strand => strand.join('')).join(''));
});

test('Replikation: Alle SVG-Zustände und Übergänge sind wiederholbar', () => {
  for (const [module, info] of Object.entries(replication.modules)) {
    assert.equal(info.pace.length, info.steps.length - 1);
    for (let i = 0; i < info.steps.length; i += .125) {
      const step = Math.min(i, info.steps.length - 1);
      const labeled = replication.renderScene(module, step, true);
      assert.equal(replication.renderScene(module, step, true), labeled);
      assert.doesNotMatch(labeled, /NaN|undefined|U</);
      assert.doesNotMatch(replication.renderScene(module, step, false), /<text/);
    }
  }
});

test('Genetischer Code: DNA → mRNA → Aminosäuren mit Start und Stopp', () => {
  const { read, templateOf, transcriptOf, TASKS, check, sunSteps } = code;
  assert.equal(templateOf('AUGGCU'), 'TACCGA');
  assert.equal(transcriptOf('TACCGA'), 'AUGGCU');
  assert.deepEqual(read('AUGGCUUUCGAAUAA'), { codons: ['AUG', 'GCU', 'UUC', 'GAA', 'UAA'], acids: ['Met', 'Ala', 'Phe', 'Glu', 'stop'], peptide: ['Met', 'Ala', 'Phe', 'Glu'], stopped: true });
  assert.equal(sunSteps.at(-2).acids, 5);
  // Jede Übungsaufgabe beginnt mit dem Startcodon, endet mit einem Stoppcodon und enthält sonst keines.
  for (const rna of TASKS) {
    const reading = read(rna);
    assert.equal(reading.codons[0], 'AUG');
    assert.equal(reading.acids.indexOf('stop'), 4);
    assert.equal(transcriptOf(templateOf(rna)), rna);
    const right = check(rna, reading.codons.join(' ').toLowerCase(), reading.peptide.join(' - ') + ' - Stopp');
    assert.ok(right.mrnaRight && right.acidsRight && !right.thymine);
    const wrong = check(rna, rna.replace(/U/g, 'T'), reading.peptide.slice(0, 3).join('-'));
    assert.ok(!wrong.mrnaRight && !wrong.acidsRight && wrong.thymine);
  }
  assert.equal(new Set(TASKS.map(rna => read(rna).codons.at(-1))).size, 3);
});

test('Genetischer Code: Die Codesonne enthält alle 64 Codons und markiert den Leseweg', () => {
  const sun = code.codeSun([]);
  assert.equal((sun.match(/class="sun-1"/g) ?? []).length, 4);
  assert.equal((sun.match(/class="sun-2"/g) ?? []).length, 16);
  assert.equal((sun.match(/class="sun-3"/g) ?? []).length, 64);
  const acids = [...sun.matchAll(/class="sun-acid"[^>]*>([^<]+)</g)].map(m => m[1]);
  assert.equal(acids.filter(name => name === 'Stopp').length, 2);
  assert.equal(acids.filter(name => name === 'Met · Start').length, 1);
  assert.equal(new Set(acids.filter(name => name !== 'Stopp').map(name => name.slice(0, 3))).size, 20);
  const frames = svg => (svg.match(/stroke="#1f2d3a"/g) ?? []).length;
  assert.deepEqual([1, 2, 3, 4].map(depth => frames(code.codeSun([{ codon: 'AUG', weight: 1, depth }]))), [1, 2, 3, 4]);
});

test('Genetischer Code: Mutationen wirken wie benannt', () => {
  const { mutationSteps, read } = code;
  const original = read(mutationSteps[0].rna);
  const by = title => read(mutationSteps.find(step => step.title.startsWith(title)).rna);
  assert.deepEqual(original.peptide, ['Met', 'Ala', 'Tyr', 'Glu', 'Phe']);
  assert.deepEqual(by('Stille').peptide, original.peptide);
  const missense = by('Missense').peptide;
  assert.equal(missense.length, original.peptide.length);
  assert.equal(missense.filter((acid, i) => acid !== original.peptide[i]).length, 1);
  assert.deepEqual(by('Nonsense').peptide, ['Met', 'Ala']);
  for (const [title, length] of [['Rastermutation durch Insertion', 19], ['Rastermutation durch Deletion', 17]]) {
    const step = mutationSteps.find(s => s.title === title);
    assert.equal(step.rna.length, length);
    const shifted = read(step.rna).acids;
    assert.deepEqual(shifted.slice(0, 2), ['Met', 'Ala']);
    assert.ok(shifted.slice(2).every((acid, i) => acid !== original.acids[i + 2]));
  }
});

test('Genetischer Code: Alle SVG-Zustände sind wiederholbar', () => {
  for (const module of ['sun', 'mutations', 'practice']) {
    const steps = code.modules[module].steps;
    for (let i = 0; i < steps.length; i += .25) {
      const step = Math.min(i, steps.length - 1);
      const svg = code.renderScene(module, step, true);
      assert.equal(code.renderScene(module, step, true), svg);
      assert.doesNotMatch(svg, /NaN|undefined/);
    }
  }
  assert.match(code.renderPractice(code.TASKS[0], 'AUG', '', 3, false, false, true), /sun-acid/);
});

test('Zellteilung: Mitose erhält, Meiose halbiert den Chromosomensatz', () => {
  const { mitosisSteps, meiosisSteps, CHROMOSOMES } = division;
  const cellsOf = step => {
    // Zellen sind Gruppen sich überlappender Teilzellen. Jedes sichtbare Chromatid liegt in genau einer Zelle.
    const centers = [...new Set(step.lobes.map(([x, y]) => `${x}/${y}`))].map(key => key.split('/').map(Number));
    return centers.map(([cx, cy]) => Object.entries(step.bodies).filter(([, body]) => body.o > 0
      && centers.every(([ox, oy]) => Math.hypot(body.x - cx, body.y - cy) <= Math.hypot(body.x - ox, body.y - oy))).map(([id]) => id).sort());
  };
  const kinds = ids => ids.map(id => id.slice(0, 2)).sort().join(' ');
  // Mitose: zwei Zellen, jede mit allen vier Chromosomen als Ein-Chromatid-Chromosom.
  const daughters = cellsOf(mitosisSteps.at(-1));
  assert.equal(daughters.length, 2);
  for (const cell of daughters) assert.equal(kinds(cell), [...CHROMOSOMES].sort().join(' '));
  assert.deepEqual(Object.values(mitosisSteps[0].bodies).filter(body => body.o > 0).length, 4);
  assert.deepEqual(Object.values(mitosisSteps[1].bodies).filter(body => body.o > 0).length, 8);
  // Meiose I: zwei Zellen mit je einem langen und einem kurzen Zwei-Chromatid-Chromosom.
  const first = cellsOf(meiosisSteps[5]);
  assert.equal(first.length, 2);
  for (const cell of first) {
    assert.equal(cell.length, 4);
    assert.deepEqual([...new Set(cell.map(id => id[0]))].sort(), ['L', 'S']);
    assert.equal(new Set(cell.map(id => id.slice(0, 2))).size, 2);
  }
  // Meiose II: vier Zellen mit je einem langen und einem kurzen Chromatid, zwei verschiedene Kombinationen.
  const gametes = cellsOf(meiosisSteps.at(-1));
  assert.equal(gametes.length, 4);
  for (const cell of gametes) assert.deepEqual(cell.map(id => id[0]).sort(), ['L', 'S']);
  assert.equal(new Set(gametes.map(kinds)).size, 2);
  assert.ok(gametes.every(cell => new Set(cell.map(id => id[1])).size === 2));
  // In jedem Schritt liegt jedes sichtbare Chromatid innerhalb einer Teilzelle.
  for (const step of [...mitosisSteps, ...meiosisSteps]) {
    for (const [id, body] of Object.entries(step.bodies)) {
      if (body.o > 0) assert.ok(step.lobes.some(([x, y, r]) => Math.hypot(body.x - x, body.y - y) < r - 8), `${step.title}: ${id}`);
    }
  }
});

test('Zellteilung: Alle SVG-Zustände und Übergänge sind wiederholbar', () => {
  for (const [module, info] of Object.entries(division.modules)) {
    assert.equal(info.pace.length, info.steps.length - 1);
    for (let i = 0; i < info.steps.length; i += .125) {
      const step = Math.min(i, info.steps.length - 1);
      const labeled = division.renderScene(module, step, true);
      assert.equal(division.renderScene(module, step, true), labeled);
      assert.doesNotMatch(labeled, /NaN|undefined/);
      assert.doesNotMatch(division.renderScene(module, step, false), /<text/);
    }
  }
  const spindle = svg => (svg.match(/stroke="#8f98a3"/g) ?? []).length;
  assert.equal(spindle(division.renderScene('mitosis', 3, true)), 8);
  assert.equal(spindle(division.renderScene('meiosis', 3, true)), 8);
  assert.equal(spindle(division.renderScene('meiosis', 6, true)), 8);
  assert.equal(spindle(division.renderScene('mitosis', 0, true)), 0);
});
