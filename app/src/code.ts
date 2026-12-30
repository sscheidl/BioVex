import { aminoName, decode, type AminoAcid, type Base, type DnaBase, type RnaBase } from './biology';
import { BASE, amino, baseColors, defs, group, line, mix, path, strand, stroke, text, type Point } from './svg';
import type { Caption, ModuleInfo, PracticeHost } from './topic';

export type CodeModule = 'sun' | 'practice' | 'mutations';

const clamp = (amount: number) => Math.min(1, Math.max(0, amount));
const smooth = (amount: number) => amount * amount * (3 - 2 * amount);
const phase = (amount: number, from: number, to: number) => smooth(clamp((amount - from) / (to - from)));
const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const n = (value: number) => Math.round(value * 100) / 100;

const dnaOf: Record<RnaBase, DnaBase> = { A: 'T', U: 'A', G: 'C', C: 'G' };
const rnaOf: Record<DnaBase, RnaBase> = { A: 'U', T: 'A', G: 'C', C: 'G' };
/** Codogener DNA-Strang (3′→5′) zu einer mRNA (5′→3′) und umgekehrt. */
export const templateOf = (rna: string) => [...rna].map(base => dnaOf[base as RnaBase]).join('');
export const transcriptOf = (dna: string) => [...dna].map(base => rnaOf[base as DnaBase]).join('');

export type Reading = { codons: string[]; acids: (AminoAcid | 'stop')[]; peptide: AminoAcid[]; stopped: boolean };
/** Liest eine mRNA ab ihrem ersten Triplett. Die Beispiele beginnen alle mit dem Startcodon. */
export function read(rna: string): Reading {
  const codons = range(Math.floor(rna.length / 3)).map(i => rna.slice(3 * i, 3 * i + 3));
  const acids = codons.map(decode);
  const end = acids.indexOf('stop');
  return { codons, acids, peptide: (end < 0 ? acids : acids.slice(0, end)) as AminoAcid[], stopped: end >= 0 };
}

// ---------------------------------------------------------------- Codesonne

const SUN: Point = [212, 215];
const RINGS = [0, 44, 86, 128, 208] as const;
const ORDER = 'GACU';
type Mark = { codon: string; weight: number; depth: number };

const polar = (radius: number, degrees: number): Point => {
  const angle = (degrees - 90) * Math.PI / 180;
  return [SUN[0] + radius * Math.cos(angle), SUN[1] + radius * Math.sin(angle)];
};
function sector(inner: number, outer: number, from: number, to: number) {
  const [a, b, c, d] = [polar(outer, from), polar(outer, to), polar(inner, to), polar(inner, from)];
  const large = to - from > 180 ? 1 : 0;
  return `M${n(a[0])} ${n(a[1])}A${outer} ${outer} 0 ${large} 1 ${n(b[0])} ${n(b[1])}L${n(c[0])} ${n(c[1])}`
    + (inner ? `A${inner} ${inner} 0 ${large} 0 ${n(d[0])} ${n(d[1])}` : '') + 'Z';
}
const pale = (hex: string, amount: number) => `#${[1, 3, 5].map(k => Math.round(mix(255, parseInt(hex.slice(k, k + 2), 16), amount)).toString(16).padStart(2, '0')).join('')}`;
const acidLabel = (acid: AminoAcid | 'stop', codon: string) => acid === 'stop' ? 'Stopp' : codon === 'AUG' ? 'Met · Start' : acid;

/**
 * Codesonne: Von innen nach außen stehen die erste, zweite und dritte Base eines Codons, außen die Aminosäure.
 * Markierte Codons werden bis zur Tiefe `depth` (1 bis 3 Ringe, danach die Aminosäure) kräftig eingefärbt.
 */
export function codeSun(marks: readonly Mark[]) {
  const strength = (prefix: string, ring: number) => Math.max(0, ...marks.filter(mark => mark.codon.startsWith(prefix)).map(mark => mark.weight * clamp(mark.depth - ring)));
  const any = Math.max(0, ...marks.map(mark => mark.weight));
  let cells = '';
  let letters = '';
  let frames = '';
  const cell = (prefix: string, ring: number, from: number, to: number) => {
    const base = prefix[ring] as RnaBase;
    const [fill, outline] = baseColors[base];
    const on = strength(prefix, ring);
    cells += path(sector(RINGS[ring], RINGS[ring + 1], from, to), `fill="${pale(fill, mix(any ? .32 : .62, 1, on))}" stroke="${outline}" stroke-width="${ring === 2 ? .7 : 1}"`);
    if (on > 0) frames += group(path(sector(RINGS[ring], RINGS[ring + 1], from, to), 'fill="none" stroke="#1f2d3a" stroke-width="2.6" stroke-linejoin="round"'), 0, 0, 1, on);
    const [x, y] = polar(ring ? (RINGS[ring] + RINGS[ring + 1]) / 2 : 25, (from + to) / 2);
    letters += text(base, x, y + [8, 5.5, 3.6][ring], `sun-${ring + 1}`);
  };
  [...ORDER].forEach((first, i) => {
    cell(first, 0, 90 * i, 90 * i + 90);
    [...ORDER].forEach((second, j) => {
      const start = 90 * i + 22.5 * j;
      cell(first + second, 1, start, start + 22.5);
      [...ORDER].forEach((third, k) => cell(first + second + third, 2, start + 5.625 * k, start + 5.625 * k + 5.625));
    });
  });
  // Außen: Benachbarte Codons derselben Aminosäure teilen sich ein Feld.
  const codons = [...ORDER].flatMap(a => [...ORDER].flatMap(b => [...ORDER].map(c => a + b + c)));
  for (let i = 0; i < 64;) {
    const acid = decode(codons[i]);
    let j = i + 1;
    while (j < 64 && j % 4 && decode(codons[j]) === acid && codons[j] !== 'AUG' && codons[i] !== 'AUG') j += 1;
    const [from, to] = [5.625 * i, 5.625 * j];
    const on = Math.max(0, ...codons.slice(i, j).map(codon => strength(codon, 3)));
    const color = acid === 'stop' ? '#f3b3aa' : codons[i] === 'AUG' ? '#bfe5c4' : '#f4f1ea';
    cells += path(sector(RINGS[3], RINGS[4], from, to), `fill="${on > 0 ? pale(acid === 'stop' ? '#e8503c' : '#ffd23f', mix(.35, 1, on)) : color}" stroke="#8b8577" stroke-width=".8"`);
    if (on > 0) frames += group(path(sector(RINGS[3], RINGS[4], from, to), 'fill="none" stroke="#1f2d3a" stroke-width="2.6" stroke-linejoin="round"'), 0, 0, 1, on);
    const middle = (from + to) / 2;
    const [x, y] = polar((RINGS[3] + RINGS[4]) / 2, middle);
    // Radiale Schrift, auf der linken Hälfte gewendet, damit sie lesbar bleibt.
    const turn = middle < 180 ? middle - 90 : middle + 90;
    letters += `<text class="sun-acid" x="${n(x)}" y="${n(y + 3.8)}" text-anchor="middle" transform="rotate(${n(turn)} ${n(x)} ${n(y)})">${acidLabel(acid, codons[i])}</text>`;
    i = j;
  }
  return cells + frames + letters;
}

// ---------------------------------------------------------------- Stränge und Kette

type Row = { x: number; pitch: number; gap: number };
const at = (row: Row, i: number) => row.x + i * row.pitch + Math.floor(i / 3) * row.gap;
const points = (row: Row, count: number, y: number) => range(count).map((i): Point => [at(row, i), y]);
const ACID_Y = 46;
/** Aminosäuren unter den Codons einer mRNA, als Kette verbunden. `shown[i]` ist die Deckkraft der i-ten Aminosäure. */
function chain(row: Row, reading: Reading, y: number, shown: (i: number) => number, labels: boolean, changed: (i: number) => boolean = () => false) {
  const spot = (i: number): Point => [at(row, 3 * i + 1), y + ACID_Y];
  let art = '';
  reading.acids.forEach((acid, i) => {
    const opacity = shown(i);
    if (opacity <= 0) return;
    const [x, cy] = spot(i);
    if (acid === 'stop') {
      art += group(`<rect x="-27" y="-14" width="54" height="28" rx="6" fill="#f3b3aa" stroke="#c9483a" stroke-width="1.6"/>` + text('Stopp', 0, 4.5, 'acid-letter'), x, cy, 1, opacity);
      return;
    }
    if (i > reading.peptide.length) return;
    if (i && shown(i - 1) > 0) art = group(stroke(line([spot(i - 1), [x, cy]]), '#8e9096', 3.5), 0, 0, 1, opacity) + art;
    art += (changed(i) ? group(`<circle r="26" fill="#ffe066" stroke="#ffb703" stroke-width="2" fill-opacity=".8"/>`, x, cy, 1, opacity) : '')
      + group(amino(acid, 0, 0, true), x, cy, 1, opacity);
  });
  void labels;
  return art;
}
/** Gelber Hof hinter einer veränderten Base. */
const halo = (x: number, y: number, direction: number) => `<rect x="${n(x - 13)}" y="${n(Math.min(y, y + direction * (BASE + 10)) - 4)}" width="26" height="${BASE + 18}" rx="9" fill="#ffe066" stroke="#ffb703" stroke-width="2"/>`;

// ---------------------------------------------------------------- Abschnitt Codesonne

const EXAMPLE = 'AUGGCUUUCGAAUAA';
const example = read(EXAMPLE);
type Sun = Caption & {
  /** 0 = mRNA liegt an der DNA, 1 = mRNA liegt frei darunter. */
  free: number;
  mrna: boolean;
  grouped: boolean;
  /** Markiertes Codon und wie viele Ringe davon gelesen sind (4 = Aminosäure gefunden). */
  codon: number;
  depth: number;
  acids: number;
  family: boolean;
};
const start: Sun = { title: '', detail: '', free: 0, mrna: false, grouped: false, codon: -1, depth: 0, acids: 0, family: false };
const reading = { ...start, mrna: true, free: 1, grouped: true };
const sun: Sun[] = [
  { ...start, title: 'Die DNA enthält den Bauplan', detail: 'Die Reihenfolge der Basen im codogenen DNA-Strang legt fest, welche Aminosäuren ein Protein enthält. Die Codesonne links zeigt, wie dieser Code gelesen wird.' },
  { ...start, mrna: true, title: 'Aus der DNA entsteht die mRNA', detail: 'Bei der Transkription lagern sich passende Basen an: A an T, C an G und G an C. Wo in der DNA ein A steht, erhält die mRNA ein U (Uracil).' },
  { ...start, mrna: true, free: 1, title: 'Die mRNA trägt den Code', detail: 'Die mRNA löst sich von der DNA. Sie wird von 5′ nach 3′ gelesen.' },
  { ...reading, title: 'Drei Basen bilden ein Codon', detail: 'Immer drei Basen der mRNA stehen für eine Aminosäure. Eine solche Dreiergruppe heißt Triplett oder Codon. Das Startcodon AUG legt fest, wo das Lesen beginnt.' },
  { ...reading, codon: 0, depth: 1, title: 'Die Codesonne von innen nach außen lesen', detail: 'Die erste Base des Codons AUG ist A. Suche das A im innersten Kreis.' },
  { ...reading, codon: 0, depth: 2, title: 'Die zweite Base im zweiten Ring', detail: 'Im Feld A geht es nach außen weiter zur zweiten Base: U.' },
  { ...reading, codon: 0, depth: 3, title: 'Die dritte Base im dritten Ring', detail: 'Im Feld AU steht im dritten Ring die dritte Base: G.' },
  { ...reading, codon: 0, depth: 4, acids: 1, title: 'AUG steht für Methionin', detail: 'Ganz außen steht die Aminosäure. AUG ist das Startcodon. Jede Aminosäurekette beginnt deshalb mit Methionin (Met).' },
];
for (let i = 1; i < example.codons.length; i += 1) {
  const acid = example.acids[i];
  sun.push({
    ...reading, codon: i, depth: 4, acids: i + 1,
    title: acid === 'stop' ? `${example.codons[i]} ist ein Stoppcodon` : `${example.codons[i]} steht für ${aminoName(acid)}`,
    detail: acid === 'stop' ? 'Für UAA, UAG und UGA gibt es keine Aminosäure. Hier endet die Kette.'
      : `Lies wieder von innen nach außen: ${[...example.codons[i]].join(', dann ')}. Außen steht ${aminoName(acid)} (${acid}).`,
  });
}
sun.push(
  { ...reading, acids: example.acids.length, title: 'Die Aminosäuresequenz ist abgeleitet', detail: `DNA → mRNA → Aminosäuren: Aus 15 Basen entsteht die Kette ${example.peptide.join(' – ')}. Das Stoppcodon wird nicht in eine Aminosäure übersetzt.` },
  { ...reading, acids: example.acids.length, family: true, title: 'Mehrere Codons, eine Aminosäure', detail: 'Es gibt 64 Codons, aber nur 20 Aminosäuren. Viele Aminosäuren haben deshalb mehrere Codons: GCU, GCC, GCA und GCG stehen alle für Alanin.' },
);
export const sunSteps: readonly Sun[] = sun;

const ROW: Row = { x: 486, pitch: 34, gap: 0 };
const DNA_Y = 64;
function sunScene(a: Sun, b: Sun, t: number, labels: boolean) {
  const value = (fn: (s: Sun) => number) => mix(fn(a), fn(b), t);
  const row = { ...ROW, gap: 12 * value(s => Number(s.grouped)) };
  const free = value(s => s.free);
  const mrnaY = DNA_Y + 2 * BASE + 60 * free;
  const mrna = value(s => Number(s.mrna));
  const marks: Mark[] = example.codons.map((codon, i) => ({
    codon, weight: value(s => Number(s.codon === i)),
    depth: a.codon === i && b.codon === i ? mix(a.depth, b.depth, t) : (a.codon === i ? a : b).depth,
  })).filter(mark => mark.weight > 0);
  const family = value(s => Number(s.family));
  if (family > 0) marks.push(...['GCG', 'GCA', 'GCC', 'GCU'].map(codon => ({ codon, weight: family, depth: 4 })));

  let art = codeSun(marks);
  example.codons.forEach((_, i) => {
    const weight = value(s => Number(s.codon === i));
    if (weight > 0) art += group(`<rect x="${n(at(row, 3 * i) - 15)}" y="${mrnaY - BASE - 12}" width="${2 * row.pitch + 30}" height="${BASE + 26}" rx="10" fill="#fff6d6" stroke="#e0a100" stroke-width="2"/>`, 0, 0, 1, weight);
  });
  art += strand([...templateOf(EXAMPLE)] as Base[], points(row, 15, DNA_Y), 'template', 1, 1, true)
    + group(strand([...EXAMPLE] as Base[], points(row, 15, mrnaY), 'rna', -1, 1, true), 0, 0, 1, mrna)
    + chain(row, example, mrnaY, i => value(s => Number(i < s.acids)), labels);
  if (labels) {
    const end = at(row, 14) + 34;
    art += text('3′', row.x - 34, DNA_Y + 6, 'end-label') + text('5′', end, DNA_Y + 6, 'end-label')
      + text('DNA · codogener Strang', row.x - 14, DNA_Y - 20, 'minor', 'start')
      + group(text('5′', row.x - 34, mrnaY + 6, 'end-label') + text('3′', end, mrnaY + 6, 'end-label')
        + text('mRNA', end + 22, mrnaY + 6, 'label', 'start'), 0, 0, 1, mrna)
      + group(text('Aminosäuresequenz', row.x - 14, mrnaY + ACID_Y + 44, 'minor', 'start'), 0, 0, 1, value(s => Number(s.acids > 0)))
      + group(text('Startcodon', at(row, 1), mrnaY + 30, 'minor'), 0, 0, 1, value(s => Number(s.grouped && !s.acids)));
  }
  return art;
}

// ---------------------------------------------------------------- Abschnitt Mutationen

const ORIGINAL = 'AUGGCUUACGAAUUCUAA';
type Mutation = Caption & { rna: string; at: number; kind: 'none' | 'swap' | 'insert' | 'delete' };
const swap = (position: number, base: string) => ORIGINAL.slice(0, position) + base + ORIGINAL.slice(position + 1);
const mutations: Mutation[] = [
  { kind: 'none', rna: ORIGINAL, at: -1, title: 'Die ursprüngliche Basenfolge', detail: 'Oben steht ein kurzer Genabschnitt mit seiner mRNA und der Aminosäurekette. Eine Mutation verändert die Basenfolge der DNA. Die folgenden Schritte zeigen, was das für die Aminosäurekette bedeutet.' },
  { kind: 'swap', rna: swap(5, 'C'), at: 5, title: 'Stille Mutation', detail: 'Punktmutation: In der DNA ist eine Base ausgetauscht. Aus dem Codon GCU wird GCC. Beide stehen für Alanin. Die Aminosäurekette bleibt gleich.' },
  { kind: 'swap', rna: swap(10, 'U'), at: 10, title: 'Missense-Mutation', detail: 'Punktmutation: Aus dem Codon GAA wird GUA. Statt Glutaminsäure wird Valin eingebaut. Eine einzige veränderte Aminosäure kann die Funktion des Proteins stören.' },
  { kind: 'swap', rna: swap(8, 'A'), at: 8, title: 'Nonsense-Mutation', detail: 'Punktmutation: Aus dem Codon UAC wird das Stoppcodon UAA. Die Kette bricht vorzeitig ab. Das verkürzte Protein ist meist funktionslos.' },
  { kind: 'insert', rna: ORIGINAL.slice(0, 6) + 'G' + ORIGINAL.slice(6), at: 6, title: 'Rastermutation durch Insertion', detail: 'In der DNA ist eine Base zusätzlich eingefügt. Dadurch verschiebt sich das Leseraster: Alle folgenden Tripletts ändern sich, und fast jede folgende Aminosäure ist eine andere.' },
  { kind: 'delete', rna: ORIGINAL.slice(0, 6) + ORIGINAL.slice(7), at: 6, title: 'Rastermutation durch Deletion', detail: 'In der DNA fehlt eine Base. Auch hier verschiebt sich das Leseraster. Im gezeigten Ausschnitt entsteht außerdem kein Stoppcodon mehr.' },
];
export const mutationSteps: readonly Mutation[] = mutations;

const BLOCK: Row = { x: 500, pitch: 29, gap: 9 };
function block(step: Mutation, y: number, labels: boolean, title: string) {
  const reading = read(step.rna);
  const original = read(ORIGINAL);
  const count = step.rna.length;
  const mrnaY = y + 2 * BASE;
  let art = '';
  if (step.kind === 'swap' || step.kind === 'insert') art += halo(at(BLOCK, step.at), y, 1) + halo(at(BLOCK, step.at), mrnaY, -1);
  if (step.kind === 'delete') {
    // Die Lücke markiert die Stelle, an der die Base fehlt.
    const x = at(BLOCK, step.at) - BLOCK.pitch / 2 - (step.at % 3 ? 0 : BLOCK.gap / 2);
    art += stroke(`M${n(x)} ${y - 16}V${mrnaY + 16}`, '#e0a100', 3, 'stroke-dasharray="5 5"');
  }
  art += strand([...templateOf(step.rna)] as Base[], points(BLOCK, count, y), 'template', 1, 1, true)
    + strand([...step.rna] as Base[], points(BLOCK, count, mrnaY), 'rna', -1, 1, true)
    + chain(BLOCK, reading, mrnaY, () => 1, labels, i => step.kind !== 'none' && reading.acids[i] !== original.acids[i]);
  if (labels) {
    art += text(title, BLOCK.x - 14, y - 20, 'minor', 'start') + text('DNA', BLOCK.x - 30, y + 6, 'minor', 'end')
      + text('mRNA', BLOCK.x - 30, mrnaY + 6, 'minor', 'end');
  }
  return art;
}
function mutationScene(a: Mutation, b: Mutation, t: number, labels: boolean) {
  // Die mutierte Fassung blendet aus und die nächste ein, das Original bleibt zum Vergleich stehen.
  const step = t < .5 ? a : b;
  const opacity = a === b ? 1 : t < .5 ? 1 - phase(t, 0, .45) : phase(t, .55, 1);
  const original = read(ORIGINAL);
  const reading = read(step.rna);
  const first = step.kind === 'none' ? -1 : reading.codons.findIndex((codon, i) => codon !== original.codons[i]);
  const marks: Mark[] = first < 0 ? [] : [{ codon: reading.codons[first], weight: opacity, depth: 4 }];
  return codeSun(marks) + block(mutations[0], 44, labels, 'Ursprünglich')
    + (step.kind === 'none' ? '' : group(block(step, 250, labels, 'Nach der Mutation'), 0, 0, 1, opacity));
}

// ---------------------------------------------------------------- Abschnitt Üben

export const TASKS: readonly string[] = ['AUGAAAGGUCUUUGA', 'AUGCCAGAUUGGUAG', 'AUGUCUCACGUGUAA', 'AUGACGUAUAGAUGA', 'AUGGAGUGCAUUUAA', 'AUGCAACGGUUAUAG'];
/** So viele gelöste Aufgaben gelten als abgeschlossener Abschnitt. */
export const REQUIRED = 3;
export const cleanBases = (input: string) => input.toUpperCase().replace(/[^A-Z]/g, '');
export const cleanAcids = (input: string) => (input.toLowerCase().match(/[a-zäöü]+/g) ?? []).filter(word => !/^stop/.test(word));
/** Vergleicht eine Eingabe Codon für Codon mit der Lösung. */
export function check(rna: string, mrnaInput: string, acidInput: string) {
  const solution = read(rna);
  const typed = cleanBases(mrnaInput);
  const acids = cleanAcids(acidInput);
  const codons = solution.codons.map((codon, i) => typed.slice(3 * i, 3 * i + 3) === codon);
  const peptide = solution.peptide.map((acid, i) => acids[i] === acid.toLowerCase());
  return {
    codons, peptide,
    mrnaRight: typed === rna, acidsRight: acids.length === solution.peptide.length && peptide.every(Boolean),
    thymine: typed.includes('T'),
  };
}

const HINTS = [
  'Hilfe 1: Bilde zuerst die mRNA. Zu jeder DNA-Base gehört genau eine mRNA-Base: T → A, A → U, G → C, C → G.',
  'Hilfe 2: Teile die mRNA in Dreiergruppen. Das erste Codon ist in der Zeichnung eingetragen und in der Codesonne markiert: innen die erste Base, dann nach außen weiter.',
  'Hilfe 3: Die vollständige mRNA ist eingetragen. Lies jedes Codon in der Codesonne ab. Beim Stoppcodon endet die Kette, es wird nicht übersetzt.',
];
function practiceScene(rna: string, mrnaInput: string, acidInput: string, hints: number, solved: boolean, checked: boolean, labels: boolean) {
  const solution = read(rna);
  const row = { ...ROW, gap: 12 };
  const result = check(rna, mrnaInput, acidInput);
  const typed = cleanBases(mrnaInput).replace(/[^AUGC]/g, '?');
  // Hilfen und Lösung tragen Basen ein. Sonst erscheint, was die Lernenden getippt haben.
  const given = solved || hints >= 3 ? 15 : hints >= 2 ? 3 : 0;
  const shown = range(15).map(i => i < given ? rna[i] : typed[i] ?? '');
  const mrnaY = DNA_Y + 2 * BASE + 60;
  const marks: Mark[] = hints >= 2 && !solved ? [{ codon: solution.codons[0], weight: 1, depth: 4 }] : [];
  let art = codeSun(marks);
  if (checked) {
    solution.codons.forEach((_, i) => {
      const color = result.codons[i] ? ['#dff3e4', '#3c9a5f'] : ['#fde3df', '#cf4a3a'];
      art += `<rect x="${n(at(row, 3 * i) - 15)}" y="${mrnaY - BASE - 12}" width="${2 * row.pitch + 30}" height="${BASE + 26}" rx="10" fill="${color[0]}" stroke="${color[1]}" stroke-width="2"/>`;
    });
  }
  art += strand([...templateOf(rna)] as Base[], points(row, 15, DNA_Y), 'template', 1, 1, true);
  const known = range(15).filter(i => 'AUGC'.includes(shown[i]) && shown[i]);
  art += strand(range(15).map(i => (known.includes(i) ? shown[i] : 'A') as Base), points(row, 15, mrnaY), 'rna', -1, 1, true)
    // Noch leere oder ungültige Plätze der mRNA bleiben weiß mit Fragezeichen.
    + range(15).filter(i => !known.includes(i)).map(i => `<rect x="${n(at(row, i) - 9)}" y="${mrnaY - BASE - 9}" width="18" height="${BASE + 4}" rx="4" fill="#fff" stroke="#b9bcc2" stroke-width="1.2" stroke-dasharray="3 3"/>`
      + text(shown[i] ? '?' : '', at(row, i), mrnaY - 10, 'base-letter')).join('');
  if (solved) art += chain(row, solution, mrnaY, () => 1, labels);
  else if (checked) {
    solution.peptide.forEach((_, i) => {
      const ok = result.peptide[i];
      art += group(`<circle r="15" fill="${ok ? '#dff3e4' : '#fde3df'}" stroke="${ok ? '#3c9a5f' : '#cf4a3a'}" stroke-width="2"/>` + text(ok ? '✓' : '✗', 0, 5, 'acid-letter'), at(row, 3 * i + 1), mrnaY + ACID_Y);
    });
  }
  if (labels) {
    const end = at(row, 14) + 34;
    art += text('3′', row.x - 34, DNA_Y + 6, 'end-label') + text('5′', end, DNA_Y + 6, 'end-label')
      + text('DNA · codogener Strang', row.x - 14, DNA_Y - 20, 'minor', 'start')
      + text('5′', row.x - 34, mrnaY + 6, 'end-label') + text('3′', end, mrnaY + 6, 'end-label') + text('mRNA', end + 22, mrnaY + 6, 'label', 'start')
      + text('Aminosäuresequenz', row.x - 14, mrnaY + ACID_Y + 44, 'minor', 'start');
  }
  return defs + art;
}

/** Übungsabschnitt: Die Lernenden leiten mRNA und Aminosäuresequenz selbst ab und erhalten Rückmeldung, Hilfen und die Lösung. */
function mountPractice(host: PracticeHost) {
  let task = 0;
  let hints = 0;
  let solved = false;
  let checked = false;
  const done = new Set<number>();
  host.panel.innerHTML = `<div class="practice-task"><h3 id="practice-title"></h3><p>Leite aus dem codogenen DNA-Strang die mRNA ab. Übersetze sie dann mit der Codesonne.</p></div>
    <div class="practice-fields">
      <label for="practice-mrna">mRNA (5′ → 3′)</label><input id="practice-mrna" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24" placeholder="AUG …">
      <label for="practice-acids">Aminosäuren</label><input id="practice-acids" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="60" placeholder="Met-…">
    </div>
    <p id="practice-feedback" class="practice-feedback" aria-live="polite"></p>
    <div class="practice-actions">
      <button type="button" id="practice-check" class="primary">Prüfen</button>
      <button type="button" id="practice-hint" class="quiet">Hilfe</button>
      <button type="button" id="practice-solution" class="quiet">Lösung zeigen</button>
      <button type="button" id="practice-next" class="quiet">Nächste Aufgabe</button>
    </div>`;
  const find = <T extends HTMLElement>(id: string) => host.panel.querySelector<T>(`#${id}`)!;
  const mrna = find<HTMLInputElement>('practice-mrna');
  const acids = find<HTMLInputElement>('practice-acids');
  const feedback = find('practice-feedback');
  const hint = find<HTMLButtonElement>('practice-hint');
  const redraw = () => host.draw(practiceScene(TASKS[task], mrna.value, acids.value, hints, solved, checked, host.labels()));
  const show = () => {
    find('practice-title').textContent = `Aufgabe ${task + 1} von ${TASKS.length}`;
    hint.textContent = hints < HINTS.length ? `Hilfe ${hints + 1} von ${HINTS.length}` : 'Keine weitere Hilfe';
    hint.disabled = hints >= HINTS.length || solved;
    host.progress(Math.min(done.size, REQUIRED), REQUIRED);
    redraw();
  };
  const typing = () => { checked = false; redraw(); };
  mrna.addEventListener('input', typing);
  acids.addEventListener('input', typing);
  find('practice-check').addEventListener('click', () => {
    const rna = TASKS[task];
    const result = check(rna, mrna.value, acids.value);
    checked = true;
    if (result.mrnaRight && result.acidsRight) {
      if (!solved) done.add(task);
      solved = true;
      feedback.textContent = `Richtig! Die Kette lautet ${read(rna).peptide.join(' – ')}. Das Stoppcodon ${read(rna).codons.at(-1)} beendet sie.`;
    } else {
      feedback.textContent = result.thymine ? 'Die mRNA enthält kein T. An seiner Stelle steht U (Uracil).'
        : !result.mrnaRight ? 'Die mRNA stimmt noch nicht. Rot markierte Codons enthalten einen Fehler.'
          : 'Die mRNA ist richtig. Die Aminosäuren stimmen noch nicht: Lies jedes Codon von innen nach außen ab. Schreibe die Abkürzungen wie in der Codesonne, zum Beispiel Met-Lys.';
    }
    show();
  });
  hint.addEventListener('click', () => {
    if (hints >= HINTS.length) return;
    feedback.textContent = HINTS[hints];
    hints += 1;
    show();
  });
  find('practice-solution').addEventListener('click', () => {
    const solution = read(TASKS[task]);
    solved = true;
    mrna.value = solution.codons.join(' ');
    acids.value = solution.peptide.join('-');
    feedback.textContent = `Lösung: mRNA 5′–${solution.codons.join(' ')}–3′, Aminosäuren ${solution.peptide.join(' – ')}. ${solution.codons.at(-1)} ist ein Stoppcodon.`;
    show();
  });
  find('practice-next').addEventListener('click', () => {
    task = (task + 1) % TASKS.length;
    hints = 0;
    solved = checked = false;
    mrna.value = acids.value = '';
    feedback.textContent = '';
    show();
    mrna.focus();
  });
  show();
  return { redraw };
}

// ---------------------------------------------------------------- Thema

const paceOf = (steps: readonly unknown[], factor: number) => steps.slice(1).map(() => factor);
export const modules: Record<CodeModule, ModuleInfo> = {
  sun: { name: 'Codesonne', steps: sunSteps, duration: 570, pace: paceOf(sunSteps, 1.6), note: 'Von der DNA über die mRNA zur Aminosäuresequenz.' },
  practice: { name: 'Üben', steps: [{ title: 'Üben', detail: '' }], duration: 570, pace: [], note: 'Leite selbst ab: DNA → mRNA → Aminosäuresequenz.', practice: mountPractice },
  mutations: { name: 'Mutationen', steps: mutationSteps, duration: 570, pace: paceOf(mutationSteps, 1.8), note: 'Erweiterung: Wie Mutationen die Aminosäurekette verändern.' },
};

export function renderScene(module: CodeModule, index: number, labels: boolean) {
  const i = Math.floor(index);
  const t = index - i;
  const j = t === 0 ? i : i + 1;
  if (module === 'mutations') return defs + mutationScene(mutationSteps[i], mutationSteps[j], t, labels);
  if (module === 'sun') return defs + sunScene(sunSteps[i], sunSteps[j], t, labels);
  return practiceScene(TASKS[0], '', '', 0, false, false, labels);
}
/** Für Tests: Zeichnung des Übungsabschnitts in einem bestimmten Zustand. */
export const renderPractice = practiceScene;
