import { anticodon3to5, coding, frame, template, transcript } from './biology';
import { transcriptionSteps, translationSteps, type Module, type Transcription, type Translation } from './steps';
import {
  amino, arrow, defs, group, helix, largeRibosome, leader, line, mix, move, nucleotide,
  nucleus, path, peptide, polymerase, pore, releaseFactor, smallRibosome, strand, stroke, text, trna,
  type Point,
} from './svg';

const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const clamp = (amount: number) => Math.min(1, Math.max(0, amount));
const smooth = (amount: number) => amount * amount * (3 - 2 * amount);
const visible = (a: boolean, b: boolean, t: number) => mix(Number(a), Number(b), t);
const txX = (i: number) => 151 + i * 57;
const bubble = (i: number, center: number) => center < 0 ? 0 : smooth(clamp(1 - Math.abs(i - center) / 2.7));

function transcribeScene(a: Transcription, b: Transcription, t: number, labels: boolean) {
  const top = coding.map((_, i): Point => [txX(i), 202 - 67 * mix(bubble(i, a.open), bubble(i, b.open), t)]);
  const bottom = coding.map((_, i): Point => [txX(i), 246 + 45 * mix(bubble(i, a.open), bubble(i, b.open), t)]);
  const enzymeX = txX(mix(a.enzyme, b.enzyme, t));
  const enzymeY = mix(a.attached ? 206 : 92, b.attached ? 206 : 92, t);
  const enzymeOpacity = mix(a.attached ? .73 : a.released ? .28 : 0, b.attached ? .73 : b.released ? .28 : 0, t);
  const rnaY = (s: Transcription, i: number) => s.released ? 104 : 76 + 171 * smooth(clamp(1 - (s.made - i - 1) / 3.2));
  const aLast = a.made - 1;
  const bLast = b.made - 1;
  const shared = Math.min(a.made, b.made);
  const rnaPoints = range(shared).map((i): Point => [txX(i), mix(rnaY(a, i), rnaY(b, i), t)]);
  const newBase = Math.max(aLast, bLast);
  const building = aLast !== bLast;
  const buildingAmount = aLast < bLast ? t : 1 - t;
  const incomingVisibility = visible(a.incoming, b.incoming, t);
  const incomingX = txX(newBase) + mix(28, 0, smooth(buildingAmount));
  const docking = newBase === 0 && (a.incoming || b.incoming);
  const incomingY = mix(docking ? 247 : 350, 247, buildingAmount);
  const madeOpacity = building ? buildingAmount : 0;
  const showFree = visible(a.attached && a.open >= 0, b.attached && b.open >= 0, t);

  let artwork = group(polymerase(), enzymeX + 21, enzymeY, 1.1, enzymeOpacity)
    + strand(coding, top, 'dna', 1, 1, labels, true)
    + strand(template, bottom, 'dna', -1, 1, labels, true)
    + strand(transcript, rnaPoints, 'rna', 1, 1, labels, true);
  if (building && buildingAmount > 0) {
    const [x, y] = rnaPoints[shared - 1] ?? [incomingX, incomingY];
    if (shared) artwork += group(stroke(line([[x, y], [incomingX, incomingY]]), '#649c91', 6), 0, 0, 1, madeOpacity);
    artwork += group(strand([transcript[newBase]], [[incomingX, incomingY]], 'rna', 1, 1, labels), 0, 0, 1, madeOpacity);
    if (!docking) artwork += nucleotide(transcript[newBase], incomingX, incomingY, Math.sin(Math.PI * buildingAmount), labels);
  }
  artwork += nucleotide(transcript[0], txX(0), 247 + 95 * (1 - incomingVisibility), incomingVisibility, labels)
    + (['A', 'U', 'G', 'C'] as const).map((base, i) => nucleotide(base, 810 + i * 47, 352 - (i % 2) * 11, showFree * .8, labels)).join('');

  if (labels) {
    artwork += text('5′', 111, top[0][1] + 6, 'end-label') + text('3′', 989, top[top.length - 1][1] + 6, 'end-label')
      + text('3′', 111, bottom[0][1] + 6, 'end-label') + text('5′', 989, bottom[bottom.length - 1][1] + 6, 'end-label')
      + text('Nicht-codogener Strang', 985, 177, 'label', 'end')
      + text('Codogener Strang', 985, 312, 'label', 'end');
    if (enzymeOpacity > 0) artwork += group(leader('RNA-Polymerase', 0, 0, 0, -37), Math.min(1004, enzymeX + 34), enzymeY + 120, 1, enzymeOpacity);
    if (shared || madeOpacity > 0) {
      const newEnd = building && (buildingAmount > .72 || !shared);
      const end = rnaPoints[shared - 1];
      const [last, y] = newEnd ? [incomingX, incomingY] : end;
      const firstY = rnaPoints[0]?.[1] ?? incomingY;
      artwork += text('5′', 115, firstY + 4, 'end-label') + text('3′', last + 28, y + 6, 'end-label');
      artwork += text((t < .5 ? a : b).released ? 'RNA' : 'Wachsende RNA', 151, firstY - 24, 'label', 'start');
    }
    if (showFree > 0) artwork += group(text('Freie RNA-Nukleotide', 885, 403, 'minor'), 0, 0, 1, showFree);
  }
  return artwork;
}

const codonX = (i: number) => 201 + 172 * i;
const mrnaY = (s: Translation) => s.bound ? 304 : 328;
const bodyX = (s: Translation) => codonX(s.cursor) + 12;
function carrier(s: Translation, i: number): { point: Point; opacity: number } {
  if (s.donor === i || s.acceptor === i || s.exiting === i) return { point: [codonX(i), 265], opacity: 1 };
  if (i < s.cursor || s.released) return { point: [codonX(i) - 78, 198], opacity: 0 };
  return { point: [codonX(i) + 55, 181], opacity: 0 };
}
const chainPoint = (s: Translation, i: number): Point => {
  if (s.released) return [569 + i * 57, 91 - (i % 2) * 18];
  const anchor = codonX(Math.max(s.anchor, 0));
  const distance = s.length - 1 - i;
  return [anchor - distance * 27, 157 - distance * 42];
};
function translateScene(a: Translation, b: Translation, t: number, labels: boolean) {
  const at = (fn: (s: Translation) => number) => mix(fn(a), fn(b), t);
  const y = at(mrnaY);
  const x = at(bodyX);
  const largeY = at(s => s.large ? 245 : s.released ? 165 : 175);
  const smallY = at(s => s.bound ? 341 : 371);
  const incomingFactor = visible(a.stop, b.stop, t);
  const start = visible(a.start, b.start, t);
  const bound = visible(a.bound, b.bound, t);
  const hasRibosome = at(s => s.bound || s.released ? 1 : .72);

  let artwork = group(`<g transform="scale(1.38 1)">${largeRibosome()}</g>`, x, largeY, 1.06, at(s => s.large ? .9 : .62))
    + group(`<g transform="scale(1.38 1)">${smallRibosome()}</g>`, x, smallY, 1.06, hasRibosome);
  artwork += frame.codons.map((codon, i) => {
    const cx = codonX(i);
    const active = at(s => s.bound && (i === s.cursor || i === s.acceptor || (s.stop && i === s.cursor + 1)) ? 1 : 0);
    const background = incomingFactor > 0 && i === frame.codons.length - 1 ? '#f5e1b8' : '#dcf0e9';
    const positions = range(3).map((j): Point => [cx + (j - 1) * 29, y]);
    return group(`<rect x="-52" y="-25" width="104" height="51" rx="12" fill="${background}" stroke="#8ab6a7" stroke-width="1.25"/>`, cx, y, 1, active)
      + strand([...codon] as typeof transcript, positions, 'rna', -1, .9, labels)
      + (labels ? text(incomingFactor > 0 && i === frame.codons.length - 1 ? 'Stopp' : codon, cx, y + 30, 'minor') : '');
  }).join('');
  artwork += stroke(line([[codonX(0) - 43, y], [codonX(frame.codons.length - 1) + 43, y]]), '#3e7069', 7)
    + stroke(line([[codonX(0) - 43, y], [codonX(frame.codons.length - 1) + 43, y]]), '#78ad9f', 5);

  const common = Math.min(a.length, b.length);
  for (let i = 0; i < frame.peptide.length; i += 1) {
    const first = carrier(a, i);
    const second = carrier(b, i);
    const point = move(first.point, second.point, t);
    const opacity = mix(first.opacity, second.opacity, t);
    const loaded = (s: Translation) => s.acceptor === i && s.anchor !== i;
    artwork += group(trna(anticodon3to5(frame.codons[i]), 1, labels), ...point, 1, opacity);
    if (a.length === b.length || i !== common) {
      artwork += group(amino(frame.peptide[i], 0, -108, labels) + stroke('M0 -87V-81', '#806879', 3), ...point, 1, visible(loaded(a), loaded(b), t) * opacity);
    }
  }
  const points = range(common).map(i => move(chainPoint(a, i), chainPoint(b, i), t));
  artwork += peptide(frame.peptide, points, labels);
  if (a.length !== b.length) {
    const target = a.length > b.length ? a : b;
    const source = a.length > b.length ? b : a;
    const amount = a.length > b.length ? 1 - t : t;
    const position = carrier(source, common).point;
    const p = move([position[0], position[1] - 108], chainPoint(target, common), amount);
    const priorLoaded = source.acceptor === common;
    if (common) artwork += group(stroke(line([points[common - 1], p]), '#806879', 5), 0, 0, 1, amount);
    artwork += group(amino(frame.peptide[common], ...p, labels), 0, 0, 1, priorLoaded ? 1 : amount);
  }
  if (points.length && a.length === b.length) {
    const [lastX, lastY] = points[points.length - 1];
    artwork += group(stroke(line([[lastX, lastY + 19], [lastX, lastY + 29]]), '#806879', 3), 0, 0, 1, 1 - visible(a.released, b.released, t));
  }
  const stopX = codonX(frame.codons.length - 1);
  artwork += group(releaseFactor(), stopX + 42 * (1 - incomingFactor), 284 - 105 * (1 - incomingFactor), 1, incomingFactor);
  if (labels) {
    artwork += text('5′', codonX(0) - 68, y + 6, 'end-label') + text('3′', stopX + 68, y + 6, 'end-label')
      + text('mRNA', 96, y - 22, 'label')
      + group(leader('Große Untereinheit', 0, 0, -30, 101, 'start'), Math.min(x + 215, 958), largeY - 125, 1, .85)
      + group(text('Kleine Untereinheit', x, smallY + mix(54, 63, bound), 'label'), 0, 0, 1, .87)
      + group(text('Startcodon', codonX(0), y - 43, 'minor'), 0, 0, 1, start * (1 - at(s => s.large || s.released ? 1 : 0)))
      + group(leader('Freisetzungsfaktor', stopX + 105, 166, stopX, 235), 0, 0, 1, incomingFactor);
    const finishing = visible(a.released, b.released, t);
    if (finishing) artwork += group(text('Polypeptidkette', 658, 39, 'label'), 0, 0, 1, finishing);
    const tRNAState = t < .5 ? a : b;
    const labelIndex = tRNAState.acceptor >= 0 ? tRNAState.acceptor : tRNAState.donor;
    if (labelIndex >= 0 && !tRNAState.stop) artwork += leader('tRNA', codonX(labelIndex) + 68, 215, codonX(labelIndex) + 36, 228, 'start');
  }
  return artwork;
}

function overviewScene(position: number, labels: boolean) {
  const rnaRoute: readonly Point[] = [[350, 274], [350, 274], [550, 227], [811, 250], [811, 250]];
  const i = Math.floor(position);
  const progress = position - i;
  const [rx, ry] = move(rnaRoute[i], rnaRoute[Math.min(i + 1, 4)], progress);
  const rna = strand(transcript.slice(0, 6), range(6).map(j => [j * 18 - 45, 0]), 'rna', 1, .56, false);
  let artwork = '<rect width="1120" height="430" fill="#f3f9f8"/>'
    + group(nucleus(), -7, 0)
    + path('M519 219H540V238H519Z', 'fill="#f3f9f8"')
    + group(pore(), 528, 228, .97)
    + group(helix(coding, 309, 44), 91, 178)
    + group(polymerase(), 349, 188, .43, .23 + .66 * clamp(position))
    + group(largeRibosome(), 817, 223, .74, .55 + .45 * clamp(position - 2))
    + group(smallRibosome(), 817, 274, .74, .55 + .45 * clamp(position - 2))
    + group(rna, rx, ry, position > 2.6 ? 1.05 : 1, .42 + .58 * clamp(position))
    + stroke('M396 255Q452 227 493 227M557 228Q639 220 706 246', '#819b9d', 1.8, 'stroke-dasharray="4 7" marker-end="url(#arrow)"');
  const chain: Point[] = [[824, 138], [867, 114], [916, 123], [962, 97]];
  artwork += group(peptide(frame.peptide, chain, labels), 0, 20 * (1 - clamp(position - 3)), 1, .4 + .6 * clamp(position - 3));
  artwork += group(trna('UAC', .64, false), 794, 240, 1, .75 * clamp(position - 2));
  if (labels) {
    artwork += text('ZELLKERN', 64, 59, 'zone', 'start') + text('ZELLPLASMA', 624, 59, 'zone', 'start')
      + leader('DNA', 151, 110, 150, 135)
      + leader('Kernpore', 596, 317, 535, 252)
      + leader('Ribosom', 935, 299, 900, 269)
      + text('mRNA', rx, ry + 43, 'label')
      + text('Polypeptidkette', 968, 62, 'label')
      + text('Transkription', 259, 365, 'caption')
      + text('Translation', 825, 365, 'caption')
      + arrow([[180, 388], [338, 388]])
      + arrow([[758, 388], [892, 388]]);
  }
  return artwork;
}

export function renderScene(module: Module, index: number, labels: boolean) {
  const i = Math.floor(index);
  const t = index - i;
  const j = t === 0 ? i : i + 1;
  const geometry = module === 'overview' ? overviewScene(index, labels)
    : module === 'transcription'
      ? transcribeScene(transcriptionSteps[i], transcriptionSteps[j], t, labels)
      : translateScene(translationSteps[i], translationSteps[j], t, labels);
  return defs + geometry;
}
