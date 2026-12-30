import { anticodon3to5, coding, frame, template, transcript, type AminoAcid, type Base } from './biology';
import { transcriptionSteps, translationSteps, type Module, type Transcription, type Translation } from './steps';
import {
  AMINO_Y, BASE, amino, backbone, bondGlow, spark, baseTile, defs, group, helix, largeRibosome, leader, line, mix, move,
  nucleotide, nucleus, path, peptide, polymerase, pore, releaseFactor, smallRibosome, strand, sugarPhosphate,
  text, trna, type Point,
} from './svg';

const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const clamp = (amount: number) => Math.min(1, Math.max(0, amount));
const smooth = (amount: number) => amount * amount * (3 - 2 * amount);
/** Anteil von `amount` im Teilintervall [from, to], geglättet. */
const phase = (amount: number, from: number, to: number) => smooth(clamp((amount - from) / (to - from)));
const visible = (a: boolean, b: boolean, t: number) => mix(Number(a), Number(b), t);
const n = (value: number) => Math.round(value * 100) / 100;

// ---------------------------------------------------------------- Transkription

const txX = (i: number) => 151 + i * 57;
const bubble = (i: number, center: number) => center < 0 ? 0 : smooth(clamp(1 - Math.abs(i - center) / 2.7));
const TOP = 196;
const BOTTOM = TOP + 2 * BASE;
const OPEN_UP = 70;
const OPEN_DOWN = 46;
/** Höhe des RNA-Rückgrats, wenn die RNA mit der geöffneten Vorlage gepaart ist. */
const PAIRED = BOTTOM + OPEN_DOWN - 2 * BASE;
const LIFTED = 70;

const AXIS = TOP + BASE;
const MIDDLE = (txX(0) + txX(coding.length - 1)) / 2;
/** Radius, Stauchung und Basenpaare je Windung der Doppelhelix im Ausgangszustand. */
const HELIX_RADIUS = 40;
const HELIX_SQUEEZE = .74;
const PER_TURN = 7.5;

/**
 * DNA zwischen Doppelhelix (`twist` = 1) und Strickleiter (`twist` = 0). Die Helix ist rechtsgängig und dreht sich
 * um die Mitte des Ausschnitts auf. Jede Base zeigt vom Rückgrat zur Achse und wird mit der Drehung verkürzt.
 * Bei `twist` = 0 fällt die Zeichnung mit der Strickleiter der folgenden Schritte zusammen.
 */
export function helixScene(twist: number, labels: boolean, strandNames: readonly [string, string] = ['Nicht-codogener Strang', 'Codogener Strang']) {
  const radius = mix(BASE, HELIX_RADIUS, twist);
  const squeeze = mix(1, HELIX_SQUEEZE, twist);
  const x = (s: number) => MIDDLE + (txX(s) - MIDDLE) * squeeze;
  const angle = (s: number) => twist * 2 * Math.PI * (s - (coding.length - 1) / 2) / PER_TURN;
  // Oberer Strang: Höhe über der Achse r·cos θ, Tiefe r·sin θ (positiv = vorn). Der untere Strang liegt gegenüber.
  const y = (s: number, side: number) => AXIS - side * radius * Math.cos(angle(s));
  const front = (s: number, side: number) => side * Math.sin(angle(s)) > 0;
  const overhang = 16 / 57;
  const samples = range(Math.round((coding.length - 1 + 2 * overhang) * 20) + 1).map(k => -overhang + k / 20);
  const course = (side: number) => samples.map((s): Point => [x(s), y(s, side)]);
  // Wie in der Strickleiter liegen die Rückgrate über den Basenwurzeln. Die vorderen Abschnitte werden mit geraden
  // Enden noch einmal darüber gezeichnet, damit sich keine Naht zeigt, wo ein Strang von hinten nach vorn wechselt.
  const frontRuns = (side: number, kind: 'coding' | 'template') => {
    let d = '';
    let points: Point[] = [];
    samples.forEach((s, k) => {
      const inFront = front(s, side);
      if (inFront) points.push([x(s), y(s, side)]);
      if (points.length && (!inFront || k === samples.length - 1)) {
        if (!inFront) points.push([x(s), y(s, side)]);
        d += backbone(line(points), kind, 9, 'butt');
        points = [];
      }
    });
    return d;
  };
  const scale = (s: number) => radius / BASE * Math.cos(angle(s));
  const tiles = (bases: readonly Base[], side: number) => bases.map((base, i) =>
    baseTile(base, x(i), y(i, side), side * scale(i), 1, false)).join('');
  // Die Buchstaben erscheinen erst, wenn die Basen fast waagerecht stehen.
  const letters = labels ? group([...coding.map((base, i) => text(base, x(i), y(i, 1) + scale(i) * BASE * .45 + 4.5, 'base-letter')),
    ...template.map((base, i) => text(base, x(i), y(i, -1) - scale(i) * BASE * .45 + 4.5, 'base-letter'))].join(''), 0, 0, 1, 1 - phase(twist, 0, .3)) : '';

  let artwork = tiles(template, -1) + tiles(coding, 1) + letters
    + backbone(line(course(1)), 'coding', 9) + backbone(line(course(-1)), 'template', 9)
    + frontRuns(-1, 'template') + frontRuns(1, 'coding');
  if (labels) {
    const last = coding.length - 1;
    const turn = Math.cos(angle(last));
    const names = clamp((Math.abs(turn) - .5) / .35);
    artwork += text('5′', x(0) - 40 * squeeze, y(0, 1) + 6, 'end-label') + text('3′', x(last) + 40 * squeeze, y(last, 1) + 6, 'end-label')
      + text('3′', x(0) - 40 * squeeze, y(0, -1) + 6, 'end-label') + text('5′', x(last) + 40 * squeeze, y(last, -1) + 6, 'end-label')
      // Die Strangnamen begleiten das rechte Strangende und blenden aus, während es sich durch die Achse dreht.
      + group(text(strandNames[0], MIDDLE + 435 * squeeze, y(last, 1) + (turn > 0 ? -26 : 40), 'label', 'end'), 0, 0, 1, names)
      + group(text(strandNames[1], MIDDLE + 435 * squeeze, y(last, -1) + (turn > 0 ? 66 : -26), 'label', 'end'), 0, 0, 1, names)
      + group(text('DNA-Doppelhelix', MIDDLE, AXIS - radius - 62, 'label'), 0, 0, 1, phase(twist, .4, 1));
  }
  return artwork;
}

function transcribeScene(a: Transcription, b: Transcription, t: number, labels: boolean) {
  const twist = mix(a.twist, b.twist, t);
  if (twist > 0) return helixScene(twist, labels);
  const open = (i: number) => mix(bubble(i, a.open), bubble(i, b.open), t);
  const top = coding.map((_, i): Point => [txX(i), TOP - OPEN_UP * open(i)]);
  const bottom = coding.map((_, i): Point => [txX(i), BOTTOM + OPEN_DOWN * open(i)]);
  const enzymeX = txX(mix(a.enzyme, b.enzyme, t)) + mix(a.released ? 90 : 0, b.released ? 90 : 0, t);
  const enzymeY = mix(a.attached ? 214 : a.released ? 120 : 92, b.attached ? 214 : b.released ? 120 : 92, t);
  const enzymeOpacity = mix(a.attached ? .72 : 0, b.attached ? .72 : 0, t);
  const rnaY = (s: Transcription, i: number) => s.released ? 96 : LIFTED + (PAIRED - LIFTED) * smooth(clamp(1 - (s.made - i - 1) / 3.2));
  const shared = Math.min(a.made, b.made);
  const rnaPoints = range(shared).map((i): Point => [txX(i), mix(rnaY(a, i), rnaY(b, i), t)]);
  const dock = (i: number): Point => [txX(i), bottom[i][1] - 2 * BASE];
  const source = (i: number): Point => [txX(i) + 84, PAIRED - 30];

  // Das neue Nukleotid fliegt zuerst an seinen Paarungsplatz. Danach wächst das Rückgrat bis zu ihm,
  // während Phosphat und Ribose im Rückgrat aufgehen. Der letzte Bildstand gleicht dem Zielzustand.
  const building = a.made !== b.made;
  const newBase = Math.max(a.made, b.made) - 1;
  const amount = a.made < b.made ? t : 1 - t;
  const preDocked = newBase === 0 && (a.incoming || b.incoming);
  let glyph: { point: Point; tile: number; sugar: number } | null = null;
  let reach: Point | undefined;
  if (building) {
    const fly = preDocked ? 1 : phase(amount, 0, .55);
    const connect = preDocked ? smooth(amount) : phase(amount, .55, 1);
    glyph = { point: move(source(newBase), dock(newBase), fly), tile: preDocked ? 1 : clamp(fly * 4), sugar: 1 - connect };
    if (shared) reach = move(rnaPoints[shared - 1], dock(newBase), connect);
  } else {
    const arrival = visible(a.incoming, b.incoming, t);
    if (arrival > 0) glyph = { point: move(source(0), dock(0), smooth(arrival)), tile: clamp(arrival * 4), sugar: 1 };
  }
  const showFree = visible(a.attached && a.open >= 0, b.attached && b.open >= 0, t);

  let artwork = group(polymerase(), enzymeX + 21, enzymeY, 1.1, enzymeOpacity)
    + strand(template, bottom, 'template', -1, 1, labels, true);
  if (glyph) artwork += group(baseTile(transcript[newBase < 0 ? 0 : newBase], 0, 0, 1, 1, labels), ...glyph.point, 1, glyph.tile);
  artwork += strand(transcript, rnaPoints, 'rna', 1, 1, labels, true, reach);
  if (building && !shared && glyph) {
    const [x, y] = glyph.point;
    artwork += group(backbone(line([[x - 16, y], [x + 16, y]]), 'rna', 9), 0, 0, 1, 1 - glyph.sugar);
  }
  if (glyph) artwork += group(sugarPhosphate(), ...glyph.point, 1, glyph.sugar * glyph.tile);
  // Der nicht-codogene Strang liegt vorn: Die RNA verläuft beim Ablösen hinter ihm.
  artwork += strand(coding, top, 'coding', 1, 1, labels, true)
    + (['A', 'U', 'G', 'C'] as const).map((base, i) => nucleotide(base, 810 + i * 47, 356 - (i % 2) * 11, showFree * .85, labels)).join('');

  if (labels) {
    artwork += text('5′', 111, top[0][1] + 6, 'end-label') + text('3′', 989, top[top.length - 1][1] + 6, 'end-label')
      + text('3′', 111, bottom[0][1] + 6, 'end-label') + text('5′', 989, bottom[bottom.length - 1][1] + 6, 'end-label')
      + text('Nicht-codogener Strang', 985, TOP - 26, 'label', 'end')
      + text('Codogener Strang', 985, BOTTOM + 66, 'label', 'end');
    if (enzymeOpacity > .3) artwork += group(leader('RNA-Polymerase', 0, 0, 0, -37), Math.min(1000, enzymeX + 34), enzymeY + 124, 1, (enzymeOpacity - .3) / .42);
    const ends: Point[] = [...rnaPoints];
    if (reach) ends.push(reach);
    else if (building && glyph && !shared) ends.push(glyph.point);
    const rnaOpacity = shared ? 1 : building && glyph ? 1 - glyph.sugar : 0;
    if (ends.length && rnaOpacity > 0) {
      const [lastX, lastY] = ends[ends.length - 1];
      const firstY = ends[0][1];
      // Der Name erscheint erst, wenn sich die RNA über den nicht-codogenen Strang gehoben hat.
      artwork += group(text('5′', 86, firstY + 6, 'end-label') + text('3′', lastX + 28, lastY + 6, 'end-label'), 0, 0, 1, rnaOpacity)
        + group(text((t < .5 ? a : b).released ? 'mRNA' : 'Wachsende mRNA', 151, firstY - 24, 'label', 'start'), 0, 0, 1, rnaOpacity * clamp((150 - firstY) / 40));
    }
    if (showFree > 0) artwork += group(text('Freie RNA-Nukleotide', 885, 410, 'minor'), 0, 0, 1, showFree);
  }
  return artwork;
}

// ---------------------------------------------------------------- Translation

const codonX = (i: number) => 270 + 165 * i;
/** Aminosäuren der Translation etwas größer als im Überblick, damit sie im Unterricht gut lesbar bleiben. */
const ACID = 1.25;
/** Zustand direkt nach dem Knüpfen einer Peptidbindung: Die Kette hängt schon an der neuen tRNA. */
const bonded = (s: Translation) => s.acceptor >= 0 && s.anchor === s.acceptor;
const M = 292;
/** Höhe der Anticodon-Wurzel einer gebundenen tRNA. */
const SEAT = M - 2 * BASE;
function carrier(s: Translation, i: number): { point: Point; opacity: number } {
  if (s.donor === i || s.acceptor === i || s.exiting === i) return { point: [codonX(i), SEAT], opacity: 1 };
  if (i < s.cursor || s.released) return { point: [codonX(i) - 90, SEAT - 80], opacity: 0 };
  return { point: [codonX(i) + 60, SEAT - 110], opacity: 0 };
}
const chainPoint = (s: Translation, i: number): Point => {
  if (s.released) return [280 + i * 70, 74 - (i % 2) * 18];
  const anchor = codonX(Math.max(s.anchor, 0));
  const distance = s.length - 1 - i;
  return [anchor + distance * 68, SEAT + AMINO_Y - distance * 12];
};
function translateScene(a: Translation, b: Translation, t: number, labels: boolean) {
  const at = (fn: (s: Translation) => number) => mix(fn(a), fn(b), t);
  const x = at(s => codonX(s.cursor));
  const largeBase = at(s => s.large ? M - 4 : s.released ? 238 : 190);
  const largeX = x + at(s => !s.large && s.released ? 100 : 0);
  const largeOpacity = at(s => s.large ? 1 : s.released ? .9 : 0);
  const smallY = at(s => s.bound ? M + 34 : M + 62);
  const releasing = visible(a.stop, b.stop, t);
  const start = visible(a.start, b.start, t);
  const lastCodon = frame.codons.length - 1;
  const stopX = codonX(lastCodon);

  let artwork = group(smallRibosome(), x, smallY)
    + group(largeRibosome(), largeX, largeBase, 1, largeOpacity);
  artwork += frame.codons.map((codon, i) => {
    const cx = codonX(i);
    const active = at(s => s.bound && (i === s.cursor || i === s.acceptor || (s.stop && i === s.cursor + 1)) ? 1 : 0);
    const fill = releasing > 0 && i === lastCodon ? '#fde3b0' : '#ffffff';
    return group(`<rect x="-50" y="${-BASE - 14}" width="100" height="${BASE + 26}" rx="10" fill="${fill}" fill-opacity=".72" stroke="#7f9fbd" stroke-width="1.3"/>`, cx, M, 1, active)
      + range(3).map(j => baseTile(codon[j] as Base, cx + (j - 1) * 30, M, -1, 1, labels)).join('')
      + (labels ? text(releasing > 0 && i === lastCodon ? 'Stopp' : codon, cx, M + 32, 'minor') : '');
  }).join('');
  artwork += backbone(line([[codonX(0) - 55, M], [stopX + 55, M]]), 'rna', 9);

  const common = Math.min(a.length, b.length);
  for (let i = 0; i < frame.peptide.length; i += 1) {
    const first = carrier(a, i);
    const second = carrier(b, i);
    const point = move(first.point, second.point, t);
    const opacity = mix(first.opacity, second.opacity, t);
    const loaded = (s: Translation) => s.acceptor === i && s.anchor !== i;
    artwork += group(trna(anticodon3to5(frame.codons[i]), 1, labels), ...point, 1, opacity);
    if (a.length === b.length || i !== common) {
      artwork += group(amino(frame.peptide[i], 0, AMINO_Y, labels, ACID), ...point, 1, visible(loaded(a), loaded(b), t) * opacity);
    }
  }
  const points = range(common).map(i => move(chainPoint(a, i), chainPoint(b, i), t));
  // Die neue Peptidbindung leuchtet beim Knüpfen auf. Am Haltepunkt blinkt sie per CSS noch dreimal und klingt beim
  // nächsten Übergang aus. Ohne Animation bleibt nur der Saum, deshalb ist der Zustand auch im Standbild erkennbar.
  const glowing = a.length === b.length ? visible(bonded(a), bonded(b), t) : 0;
  const flashing = t === 0 ? 'class="bond-flash"' : '';
  const newBond = glowing > 0 && common > 1 ? [points[common - 2], points[common - 1]] as const : null;
  artwork += peptide(frame.peptide, points, labels, ACID, newBond ? group(bondGlow(...newBond, flashing), 0, 0, 1, glowing) : '');
  if (newBond) artwork += group(spark(move(...newBond, .5), flashing), 0, 0, 1, glowing);
  if (a.length !== b.length) {
    const target = a.length > b.length ? a : b;
    const source = a.length > b.length ? b : a;
    const amount = a.length > b.length ? 1 - t : t;
    const position = carrier(source, common).point;
    const p = move([position[0], position[1] + AMINO_Y], chainPoint(target, common), amount);
    const priorLoaded = source.acceptor === common;
    // Die Bindung entsteht erst, wenn die Kette an der neuen Aminosäure ankommt, und blitzt dabei auf.
    const flash = phase(amount, .82, 1);
    if (common) {
      artwork += group(bondGlow(points[common - 1], p), 0, 0, 1, flash)
        + group(path(line([points[common - 1], p]), 'fill="none" stroke="#8e9096" stroke-width="3.5"'), 0, 0, 1, amount);
    }
    artwork += group(amino(frame.peptide[common], ...p, labels, ACID), 0, 0, 1, priorLoaded ? 1 : amount);
    if (common) artwork += group(spark(move(points[common - 1], p, .5)), 0, 0, 1, flash);
  }
  artwork += group(releaseFactor(), stopX + 50 * (1 - releasing), M - BASE - 8 - 110 * (1 - releasing), 1, releasing);

  if (labels) {
    artwork += text('5′', codonX(0) - 75, M + 6, 'end-label') + text('3′', stopX + 75, M + 6, 'end-label')
      + text('mRNA', stopX + 128, M + 6, 'label')
      + group(leader('Große Untereinheit', largeX - 150, Math.max(26, largeBase - 232), largeX - 150, largeBase - 120), 0, 0, 1, largeOpacity)
      + text('Kleine Untereinheit', x, smallY + 66, 'label')
      + group(text('Startcodon', codonX(0), M - BASE - 24, 'minor'), 0, 0, 1, start * (1 - at(s => s.large || s.released ? 1 : 0)))
      + group(leader('Freisetzungsfaktor', stopX + 70, 112, stopX + 14, 150), 0, 0, 1, releasing);
    const finishing = visible(a.released, b.released, t);
    if (finishing) artwork += group(text('Polypeptidkette', 381, 36, 'label'), 0, 0, 1, finishing);
    const state = t < .5 ? a : b;
    const labelIndex = state.acceptor >= 0 ? state.acceptor : state.donor;
    if (labelIndex >= 0 && !state.stop) artwork += leader('tRNA', codonX(labelIndex) + 80, SEAT - 14, codonX(labelIndex) + 44, SEAT - 26, 'start');
  }
  return artwork;
}

// ---------------------------------------------------------------- Überblick

type Sample = { point: Point; angle: number };
/** Zerlegt einen Weg aus Strecken und kubischen Kurven in gleichmäßig nutzbare Stützpunkte. */
function route(segments: readonly (readonly Point[])[]) {
  const points: Point[] = [];
  const marks: number[] = [];
  for (const segment of segments) {
    const steps = segment.length === 2 ? 12 : 48;
    for (let k = points.length ? 1 : 0; k <= steps; k += 1) {
      const u = k / steps;
      if (segment.length === 2) points.push(move(segment[0], segment[1], u));
      else {
        const [p0, p1, p2, p3] = segment;
        const v = 1 - u;
        points.push([
          v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0],
          v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1],
        ]);
      }
    }
    marks.push(points.length - 1);
  }
  const lengths = [0];
  for (let i = 1; i < points.length; i += 1) lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const total = lengths[lengths.length - 1];
  const sample = (distance: number): Sample => {
    const s = Math.min(total, Math.max(0, distance));
    let i = 1;
    while (i < lengths.length - 1 && lengths[i] < s) i += 1;
    const span = lengths[i] - lengths[i - 1] || 1;
    const [a, b] = [points[i - 1], points[i]];
    return { point: move(a, b, (s - lengths[i - 1]) / span), angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  };
  return { sample, total, at: (mark: number) => lengths[marks[mark]] };
}

const SPACING = 18;
const OV_SCALE = .56;
const BASES = transcript.length;
const SYNTH_Y = 118;
const DNA_AXIS = 178;
// Der Weg beginnt am fertigen Transkript über der DNA, schlingt sich über die DNA, führt durch die Kernpore
// und legt die mRNA im Zellplasma von rechts nach links ab. So liegt ihr 5′-Ende links, wie bei der Translation.
const mrnaRoute = route([
  [[101 + (BASES - 1) * SPACING + 48, SYNTH_Y], [101, SYNTH_Y]],
  [[101, SYNTH_Y], [44, SYNTH_Y], [44, 40], [122, 38]],
  [[122, 38], [262, 33], [442, 40], [482, 112]],
  [[482, 112], [506, 162], [478, 228], [528, 228]],
  [[528, 228], [592, 228]],
  [[592, 228], [642, 228], [652, 360], [762, 360]],
  [[762, 360], [980, 360]],
  [[980, 360], [1086, 360], [1086, 300], [990, 300]],
  [[990, 300], [700, 300]],
]);
const HEAD_DONE = (BASES - 1) * SPACING + 48;
const HEAD_PORE = mrnaRoute.at(4) + 64;
const HEAD_END = mrnaRoute.total - 20;
const TRACK_Y = 300;
const twist = (s: number) => s < HEAD_DONE + 30 ? -1 : s > HEAD_DONE + 260 ? 1 : -Math.cos(Math.PI * (s - HEAD_DONE - 30) / 230);

type Placed = { point: Point; angle: number; side: number; opacity: number };
function mrnaLayout(p: number): Placed[] {
  if (p < 1) {
    const made = clamp((p - .15) / .75) * BASES;
    const settle = phase(p, .9, 1);
    return range(BASES).map(k => {
      const lift = Math.max(smooth(clamp((made - k - 1) / 4)), settle);
      return {
        point: [101 + k * SPACING, mix(DNA_AXIS - 14, SYNTH_Y, lift)], angle: Math.PI, side: -1,
        opacity: clamp(made - k),
      };
    });
  }
  const head = p < 2 ? mix(HEAD_DONE, HEAD_PORE, smooth(p - 1)) : mix(HEAD_PORE, HEAD_END, phase(p, 2, 2.7));
  // Das 5′-Ende (Base 0) läuft voran, die übrigen Basen folgen im festen Abstand auf demselben Weg.
  return range(BASES).map(k => {
    const along = head - k * SPACING;
    const { point, angle } = mrnaRoute.sample(along);
    return { point, angle, side: twist(along), opacity: 1 };
  });
}

function drawMrna(placed: readonly Placed[]) {
  const shown = placed.map((item, k) => ({ ...item, base: transcript[k] })).filter(item => item.opacity > 0);
  if (!shown.length) return '';
  const tiles = shown.map(item => `<g transform="translate(${n(item.point[0])} ${n(item.point[1])}) rotate(${n(item.angle * 180 / Math.PI)}) scale(${OV_SCALE})" opacity="${n(item.opacity)}">${baseTile(item.base, 0, 0, item.side, 1, false)}</g>`).join('');
  const tail = (item: Placed, sign: number): Point => [item.point[0] + sign * Math.cos(item.angle) * 9, item.point[1] + sign * Math.sin(item.angle) * 9];
  const course = [tail(shown[0], -1), ...shown.map(item => item.point), tail(shown[shown.length - 1], 1)];
  let d = `M${n(course[0][0])} ${n(course[0][1])}`;
  for (let i = 1; i < course.length - 1; i += 1) {
    const mid = move(course[i], course[i + 1], .5);
    d += ` Q${n(course[i][0])} ${n(course[i][1])} ${n(mid[0])} ${n(mid[1])}`;
  }
  d += ` L${n(course[course.length - 1][0])} ${n(course[course.length - 1][1])}`;
  return tiles + backbone(d, 'rna', 9 * OV_SCALE);
}

const freeNucleotides: readonly [Base, number, number][] = [
  ['A', 160, 318], ['U', 236, 352], ['G', 318, 300], ['C', 400, 346], ['U', 470, 296], ['A', 210, 268], ['G', 452, 384], ['C', 120, 380],
];
const freeAcids: readonly [AminoAcid, number, number][] = [['Met', 640, 98], ['Ala', 700, 146], ['Phe', 1050, 72], ['Glu', 1080, 136], ['Ala', 770, 52]];

function overviewScene(position: number, labels: boolean) {
  const p = position;
  const placed = mrnaLayout(p);
  const codonPoint = (c: number) => placed[Math.min(BASES - 1, 3 * c + 1)].point;
  const reading = clamp((p - 2.85) / 1) * 4;
  const codonAt = (q: number): Point => move(codonPoint(Math.floor(Math.min(q, 4))), codonPoint(Math.ceil(Math.min(q, 4))), q - Math.floor(q));
  const riboX = codonAt(reading)[0];
  const wiggle = (k: number) => 3 * Math.sin(p * 2.4 + k * 1.7);

  let artwork = '<rect width="1120" height="430" fill="#fbf5dc"/>'
    + group(nucleus(), -7, 0)
    + path('M519 219H540V238H519Z', 'fill="#fbf5dc"')
    + group(helix(coding, 309, 44), 91, DNA_AXIS)
    + freeNucleotides.map(([base, x, y], k) => nucleotide(base, x + wiggle(k), y + wiggle(k + 3), .85 * (1 - .75 * phase(p, .1, .95)), false, .6)).join('')
    + freeAcids.map(([acid, x, y], k) => group(amino(acid, 0, 0, false), x + wiggle(k + 5), y + wiggle(k + 1), .62, .8)).join('')
    + group(trna('GAC', .34, false), 1040 + wiggle(2), 424, 1, .7)
    + group(trna('AAG', .34, false), 668 + wiggle(4), 112, 1, .7);

  // Ribosom: Seine Untereinheiten liegen zunächst getrennt im Zellplasma und fügen sich erst an der mRNA zusammen.
  const gather = phase(p, 2.3, 2.75);
  const settleLarge = phase(p, 2.5, 2.9);
  const idleLarge: Point = [930, 132];
  const idleSmall: Point = [972, 212];
  const assembled = codonAt(reading);
  const smallAt = move(idleSmall, [assembled[0], TRACK_Y + 34 * OV_SCALE], gather);
  const largeAt = move(idleLarge, [riboX, TRACK_Y - 4], settleLarge);
  const smallScale = mix(.32, OV_SCALE, gather);
  const largeScale = mix(.32, OV_SCALE, settleLarge);
  const turned = (body: string, [x, y]: Point, scale: number, degrees: number) =>
    `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(degrees)}) scale(${n(scale)})">${body}</g>`;
  artwork += turned(smallRibosome(), smallAt, smallScale, 9 * (1 - gather))
    + turned(largeRibosome(), largeAt, largeScale, -10 * (1 - settleLarge))
    + drawMrna(placed)
    + group(pore(), 528, 228, .97);

  // Translation: tRNAs kommen nacheinander an, übergeben die Aminosäure und lösen sich wieder.
  const exit: Point = [riboX + 8, TRACK_Y - 4 - 215 * OV_SCALE - 8];
  const seat = (c: number): Point => [codonPoint(c)[0], TRACK_Y - 2 * BASE * OV_SCALE];
  const grown = (c: number) => phase(reading, c + .45, c + .6);
  let full = 0;
  while (full < frame.peptide.length && grown(full) >= 1) full += 1;
  const partial = full < frame.peptide.length ? grown(full) : 0;
  const curl = phase(p, 3.85, 4);
  const chainAt = (k: number): Point => {
    const d = full - 1 - k + partial;
    return [exit[0] - 22 * d - curl * 5 * d * d, exit[1] - 17 * d + curl * 6 * d * Math.max(0, d - 1)];
  };
  const amino0 = (c: number): Point => [seat(c)[0], seat(c)[1] + AMINO_Y * .6];
  for (let c = 0; c < frame.peptide.length; c += 1) {
    const arrive = phase(reading, c, c + .45);
    const leave = phase(reading, c + .6, c + 1);
    const opacity = Math.min(clamp(arrive * 3), 1 - leave);
    if (opacity <= 0) continue;
    const [sx, sy] = seat(c);
    const point = move(move([sx + 48, sy - 74], [sx, sy], arrive), [sx - 56, sy - 70], leave);
    artwork += group(trna(anticodon3to5(frame.codons[c]), 1, false)
      + (grown(c) > 0 ? '' : amino(frame.peptide[c], 0, AMINO_Y, false)), point[0], point[1], .6, opacity);
  }
  const chain = range(full).map(chainAt);
  if (partial > 0) chain.push(move(amino0(full), exit, partial));
  if (chain.length) artwork += group(peptide(frame.peptide, chain.map(([x, y]): Point => [x / .62, y / .62]), labels), 0, 0, .62);

  // RNA-Polymerase: setzt an, wandert mit der wachsenden mRNA und löst sich danach.
  const made = clamp((p - .15) / .75) * BASES;
  const polymeraseAt = move(move([84, 112], [101, DNA_AXIS - 4], phase(p, 0, .15)), [101 + made * SPACING, DNA_AXIS - 4], phase(p, .12, .2));
  const polymerasePoint = move([101 + made * SPACING, DNA_AXIS - 4], [460, 80], phase(p, 1, 1.35));
  const polymeraseOpacity = .8 * (p < 1 ? phase(p, 0, .1) : 1 - phase(p, 1, 1.35));
  const placedPolymerase = p < 1 ? polymeraseAt : polymerasePoint;
  artwork += group(polymerase(), placedPolymerase[0], placedPolymerase[1], .43, polymeraseOpacity);

  if (labels) {
    const middle = placed[7];
    const side = middle.side;
    artwork += text('ZELLKERN', 36, 414, 'zone zone-nucleus', 'start') + text('ZELLPLASMA', 600, 414, 'zone zone-plasma', 'start')
      + leader('DNA', 92, 270, 122, 214)
      + leader('Kernpore', 610, 186, 538, 214)
      + text('Transkription', 300, 414, 'caption') + text('Translation', 870, 414, 'caption');
    // Liegt die mRNA am Ribosom, steht ihr Name an dem Ende, das das Ribosom gerade nicht verdeckt.
    const docked = phase(p, 2.5, 2.75);
    const late = phase(reading, 1.6, 2.4);
    const tail = placed[BASES - 1].point;
    const head = placed[0].point;
    if (middle.opacity > 0) {
      artwork += group(text('mRNA', middle.point[0], middle.point[1] + mix(-14, 48, (side + 1) / 2), 'label'), 0, 0, 1, 1 - docked)
        + group(text('mRNA', tail[0] + 48, tail[1] + 6, 'label'), 0, 0, 1, docked * (1 - late))
        + group(text('mRNA', head[0] - 48, head[1] + 6, 'label'), 0, 0, 1, docked * late);
    }
    if (polymeraseOpacity > .3) artwork += group(text('RNA-Polymerase', placedPolymerase[0], placedPolymerase[1] + 58, 'minor'), 0, 0, 1, (polymeraseOpacity - .3) / .5);
    const ribosomeLabel: Point = gather < .5 ? [idleSmall[0], idleSmall[1] + 42] : [smallAt[0] - 90, smallAt[1] + 62];
    artwork += text('Ribosom', ...ribosomeLabel, 'label');
    if (chain.length) artwork += group(text('Polypeptidkette', chain[0][0] - 10, chain[0][1] - 26, 'label'), 0, 0, 1, clamp(chain.length - 1 + partial));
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
