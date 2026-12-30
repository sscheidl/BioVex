import { defs, group, leader, mix, text } from './svg';
import type { Caption, ModuleInfo } from './topic';

export type DivisionModule = 'mitosis' | 'meiosis' | 'error' | 'compare';

const clamp = (amount: number) => Math.min(1, Math.max(0, amount));
const smooth = (amount: number) => amount * amount * (3 - 2 * amount);
const phase = (amount: number, from: number, to: number) => smooth(clamp((amount - from) / (to - from)));
const n = (value: number) => Math.round(value * 100) / 100;

// Die Modellzelle hat zwei Chromosomenpaare (2n = 4): ein langes und ein kurzes, je eines von Mutter und Vater.
export const CHROMOSOMES = ['Lm', 'Lp', 'Sm', 'Sp'] as const;
type Chromosome = typeof CHROMOSOMES[number];
const LENGTH: Record<string, number> = { L: 68, S: 44 };
// x = Chromosomen der zweiten Keimzelle bei der Befruchtung.
export const COLORS: Record<string, readonly [string, string]> = { m: ['#ee8fa0', '#b5405c'], p: ['#7fb2e2', '#2f6aa8'], x: ['#8fcf9a', '#3a8a50'] };

/** Ein Chromatid: Lage des Centromers, Drehung in Grad und Deckkraft. */
type Body = { x: number; y: number; a: number; o: number };
type Circle = readonly [x: number, y: number, r: number];
type Note = { text: string; x: number; y: number; to?: readonly [number, number]; kind?: string; anchor?: string };
export type Division = Caption & {
  /** Vier Teilzellen. Liegen zwei aufeinander, bilden sie eine Zelle; rücken sie auseinander, schnürt sich die Zelle durch. */
  lobes: readonly Circle[];
  nuclei: readonly (readonly [x: number, y: number, r: number, o: number])[];
  bodies: Record<string, Body>;
  /** 0 = lange, dünne Fäden (Interphase), 1 = kurze, dicke Transportform. */
  condense: number;
  spindles: readonly (readonly [number, number, number, number])[];
  spindle: number;
  notes: readonly Note[];
};

const C = [560, 215] as const;
type Placing = Partial<Record<Chromosome, readonly [x: number, y: number, angle: number]>>;
/** Setzt Chromosomen als X aus zwei Chromatiden. `second` = 0 zeigt Ein-Chromatid-Chromosomen. */
function joined(placing: Placing, second = 1, spread = 16): Record<string, Body> {
  const bodies: Record<string, Body> = {};
  for (const [id, [x, y, angle]] of Object.entries(placing)) {
    bodies[`${id}a`] = { x, y, a: angle + spread * second, o: 1 };
    bodies[`${id}b`] = { x, y, a: angle - spread * second, o: second };
  }
  return bodies;
}
/** Setzt einzelne Chromatiden, etwa nach der Trennung in der Anaphase. */
const single = (placing: Record<string, readonly [number, number, number]>): Record<string, Body> =>
  Object.fromEntries(Object.entries(placing).map(([id, [x, y, a]]) => [id, { x, y, a, o: 1 }]));
const scattered = (cx: number, cy: number, scale = 1): Placing => ({
  Lm: [cx - 40 * scale, cy - 32 * scale, 28], Lp: [cx + 36 * scale, cy - 40 * scale, -38],
  Sm: [cx - 32 * scale, cy + 42 * scale, 68], Sp: [cx + 44 * scale, cy + 30 * scale, -18],
});
const whole: Circle = [C[0], C[1], 150];
const one = [whole, whole, whole, whole];
const noNuclei = (...at: (readonly [number, number])[]) => [0, 1, 2, 3].map(k => [at[k % at.length][0], at[k % at.length][1], 60, 0] as const);
const across = [[C[0] - 132, C[1], C[0] + 132, C[1]], [C[0] - 132, C[1], C[0] + 132, C[1]]] as const;
const base = { lobes: one, nuclei: [0, 1, 2, 3].map(() => [C[0], C[1], 96, 1] as const), condense: 0, spindles: across, spindle: 0 };
const count = (label: string, x: number, y: number): Note => ({ text: label, x, y, kind: 'minor' });

// ---------------------------------------------------------------- Mitose

const plate = { Lm: [C[0], C[1] - 88, 90], Lp: [C[0], C[1] - 10, 90], Sm: [C[0], C[1] + 54, 90], Sp: [C[0], C[1] + 106, 90] } as const;
const apart = (dx: number, bend = 0) => single(Object.fromEntries(CHROMOSOMES.flatMap(id => {
  // Zu den Polen hin rücken die Chromatiden enger zusammen, damit sie in der Zelle bleiben.
  const y = C[1] + (plate[id][1] - C[1]) * .74;
  return [[`${id}a`, [C[0] - dx, y, 90 - bend]], [`${id}b`, [C[0] + dx, y, 90 + bend]]];
})));
const daughters = (dx: number, scale: number) => {
  const left = scattered(C[0] - dx, C[1], scale);
  const right = scattered(C[0] + dx, C[1], scale);
  return single(Object.fromEntries(CHROMOSOMES.flatMap(id => [[`${id}a`, left[id]!], [`${id}b`, right[id]!]])));
};
const halves = (dx: number, r: number): Circle[] => [[C[0] - dx, C[1], r], [C[0] - dx, C[1], r], [C[0] + dx, C[1], r], [C[0] + dx, C[1], r]];
export const mitosisSteps: readonly Division[] = [
  { ...base, bodies: joined(scattered(C[0], C[1]), 0), title: 'Interphase: Die Zelle wächst',
    detail: 'Zwischen zwei Teilungen liegen die Chromosomen als lange, dünne Fäden im Zellkern. Die Modellzelle hat vier Chromosomen: zwei von der Mutter (rot) und zwei vom Vater (blau). Jedes besteht aus einem Chromatid.',
    notes: [{ text: 'Zellkern', x: 742, y: 96, to: [632, 152], anchor: 'start' }, { text: 'Chromosom (ein Chromatid)', x: 760, y: 300, to: [606, 246], anchor: 'start' }, count('2n = 4', C[0], 392)] },
  { ...base, bodies: joined(scattered(C[0], C[1])), title: 'Interphase: Die DNA wird verdoppelt',
    detail: 'Vor der Teilung wird die DNA jedes Chromosoms kopiert (Replikation). Jedes Chromosom besteht nun aus zwei gleichen Chromatiden, die am Centromer zusammenhängen.',
    notes: [{ text: 'Zwei-Chromatid-Chromosom', x: 760, y: 300, to: [606, 246], anchor: 'start' }, count('2n = 4', C[0], 392)] },
  { ...base, nuclei: noNuclei(C), condense: 1, spindle: 1, bodies: joined(scattered(C[0], C[1])), title: 'Prophase',
    detail: 'Die Chromosomen verkürzen und verdichten sich zur Transportform. Jetzt sind sie im Lichtmikroskop sichtbar. Die Kernhülle löst sich auf, und zwischen den Zellpolen entsteht die Spindel.',
    notes: [{ text: 'Spindelfasern', x: 760, y: 96, to: [650, 190], anchor: 'start' }, { text: 'Centromer', x: 760, y: 318, to: [C[0] + 44, C[1] + 30], anchor: 'start' }] },
  { ...base, nuclei: noNuclei(C), condense: 1, spindle: 1, bodies: joined(plate), title: 'Metaphase',
    detail: 'Die Spindelfasern ordnen alle Chromosomen in der Mitte der Zelle an, in der Äquatorialebene. An jedem Chromatid setzt eine Spindelfaser an.',
    notes: [{ text: 'Äquatorialebene', x: C[0], y: 34, kind: 'minor' }] },
  { ...base, nuclei: noNuclei(C), condense: 1, spindle: 1, bodies: apart(84, 10), title: 'Anaphase',
    detail: 'Die beiden Chromatiden jedes Chromosoms werden am Centromer getrennt. Die Spindelfasern ziehen sie zu den entgegengesetzten Zellpolen. Zu jedem Pol gelangt von jedem Chromosom ein Chromatid.',
    notes: [] },
  { ...base, lobes: halves(108, 132), nuclei: [[C[0] - 150, C[1], 72, .7], [C[0] - 150, C[1], 72, .7], [C[0] + 150, C[1], 72, .7], [C[0] + 150, C[1], 72, .7]],
    condense: .45, spindle: 0, bodies: daughters(150, .7), title: 'Telophase',
    detail: 'An beiden Polen bildet sich eine neue Kernhülle. Die Chromosomen werden wieder lang und dünn. Die Zelle beginnt sich in der Mitte durchzuschnüren.',
    notes: [] },
  { ...base, lobes: halves(182, 128), nuclei: [[C[0] - 182, C[1], 82, 1], [C[0] - 182, C[1], 82, 1], [C[0] + 182, C[1], 82, 1], [C[0] + 182, C[1], 82, 1]],
    bodies: daughters(182, .82), title: 'Zwei erbgleiche Tochterzellen',
    detail: 'Aus einer Zelle sind zwei Zellen mit denselben vier Chromosomen entstanden. Beide haben die gleiche Erbinformation wie die Mutterzelle. Durch Mitose wachsen Lebewesen und erneuern ihr Gewebe.',
    notes: [count('2n = 4', C[0] - 182, 392), count('2n = 4', C[0] + 182, 392)] },
];

// ---------------------------------------------------------------- Meiose

const [LEFT, RIGHT, UP, DOWN] = [370, 750, 112, 318];
const pairs = (gap: number): Placing => ({ Lm: [C[0] - gap, C[1] - 52, 90], Lp: [C[0] + gap, C[1] - 52, 90], Sp: [C[0] - gap, C[1] + 60, 90], Sm: [C[0] + gap, C[1] + 60, 90] });
const two = (r: number, dy = 0): Circle[] => [[LEFT, C[1] - dy, r], [LEFT, C[1] + dy, r], [RIGHT, C[1] - dy, r], [RIGHT, C[1] + dy, r]];
const upright = [[LEFT, C[1] - 100, LEFT, C[1] + 100], [RIGHT, C[1] - 100, RIGHT, C[1] + 100]] as const;
const second: Placing = { Lm: [LEFT - 36, C[1], 0], Sp: [LEFT + 36, C[1], 0], Lp: [RIGHT - 36, C[1], 0], Sm: [RIGHT + 36, C[1], 0] };
const split = (dy: number, bend = 0) => single(Object.fromEntries(Object.entries(second).flatMap(([id, [x]]) =>
  [[`${id}a`, [x, C[1] - dy, bend]], [`${id}b`, [x, C[1] + dy, -bend]]])));
const gametes = single(Object.fromEntries(Object.entries(second).flatMap(([id, [x]], k) =>
  [[`${id}a`, [x + (k % 2 ? -8 : 8), UP + (k % 2 ? 12 : -10), k % 2 ? 62 : -34]], [`${id}b`, [x + (k % 2 ? -8 : 8), DOWN + (k % 2 ? -10 : 12), k % 2 ? -52 : 40]]])));
const haploidNote = (text: string) => [count(text, LEFT, 392), count(text, RIGHT, 392)];
export const meiosisSteps: readonly Division[] = [
  { ...base, bodies: joined(scattered(C[0], C[1]), 0), title: 'Eine Zelle vor der Meiose',
    detail: 'Keimzellen (Eizellen und Spermien) entstehen durch Meiose. Die Ausgangszelle hat den doppelten Chromosomensatz: Jedes Chromosom ist zweimal vorhanden, einmal von der Mutter (rot) und einmal vom Vater (blau).',
    notes: [{ text: 'Zellkern', x: 742, y: 96, to: [632, 152], anchor: 'start' }, count('2n = 4 (diploid)', C[0], 392)] },
  { ...base, bodies: joined(scattered(C[0], C[1])), title: 'Interphase: Die DNA wird verdoppelt',
    detail: 'Wie vor der Mitose wird die DNA kopiert. Jedes Chromosom besteht danach aus zwei Chromatiden.',
    notes: [{ text: 'Zwei-Chromatid-Chromosom', x: 760, y: 300, to: [606, 246], anchor: 'start' }, count('2n = 4', C[0], 392)] },
  { ...base, nuclei: noNuclei(C), condense: 1, spindle: 1, bodies: joined(pairs(19)), title: '1. Reifeteilung: Die Chromosomen paaren sich',
    detail: 'Die Chromosomen verdichten sich, die Kernhülle löst sich auf. Anders als bei der Mitose legen sich die einander entsprechenden Chromosomen von Mutter und Vater zu Paaren zusammen (homologe Chromosomen).',
    notes: [{ text: 'Homologes Chromosomenpaar', x: 760, y: 96, to: [C[0] + 30, C[1] - 70], anchor: 'start' }] },
  { ...base, nuclei: noNuclei(C), condense: 1, spindle: 1, bodies: joined(pairs(26)), title: '1. Reifeteilung: Die Paare ordnen sich in der Mitte an',
    detail: 'Die Chromosomenpaare liegen in der Äquatorialebene. Welches Chromosom eines Paares zu welchem Pol zeigt, ist Zufall. Hier liegt beim langen Paar das mütterliche links, beim kurzen das väterliche.',
    notes: [{ text: 'Äquatorialebene', x: C[0], y: 34, kind: 'minor' }] },
  { ...base, nuclei: noNuclei(C), condense: 1, spindle: 1, bodies: joined(pairs(98)), title: '1. Reifeteilung: Die Paare werden getrennt',
    detail: 'Die Spindelfasern ziehen ganze Chromosomen zu den Polen. Die Chromatiden bleiben verbunden. Jeder Pol erhält von jedem Paar nur ein Chromosom.',
    notes: [] },
  { ...base, lobes: two(122), nuclei: noNuclei([LEFT, C[1]], [LEFT, C[1]], [RIGHT, C[1]], [RIGHT, C[1]]), condense: 1, spindles: upright,
    bodies: joined({ Lm: [LEFT - 30, C[1] - 10, 78], Sp: [LEFT + 32, C[1] + 14, 104], Lp: [RIGHT - 30, C[1] - 10, 78], Sm: [RIGHT + 32, C[1] + 14, 104] }),
    title: 'Zwei Zellen mit einfachem Chromosomensatz',
    detail: 'Jede Zelle enthält nur noch zwei Chromosomen, von jedem Paar eines. Der Chromosomensatz ist halbiert (haploid). Die Chromosomen bestehen noch aus zwei Chromatiden. Die DNA wird jetzt nicht noch einmal verdoppelt.',
    notes: haploidNote('n = 2 (haploid)') },
  { ...base, lobes: two(122), nuclei: noNuclei([LEFT, C[1]], [LEFT, C[1]], [RIGHT, C[1]], [RIGHT, C[1]]), condense: 1, spindles: upright, spindle: 1, bodies: joined(second),
    title: '2. Reifeteilung: Anordnung in der Mitte',
    detail: 'Die zweite Teilung läuft wie eine Mitose ab. In beiden Zellen ordnen sich die Chromosomen in der Äquatorialebene an.',
    notes: [] },
  { ...base, lobes: two(112, 34), nuclei: noNuclei([LEFT, UP], [LEFT, DOWN], [RIGHT, UP], [RIGHT, DOWN]), condense: 1, spindles: upright, spindle: 1, bodies: split(70, 10),
    title: '2. Reifeteilung: Die Chromatiden werden getrennt',
    detail: 'Jetzt trennen sich die beiden Chromatiden jedes Chromosoms und wandern zu den entgegengesetzten Polen. Die Zellen beginnen sich durchzuschnüren.',
    notes: [] },
  { ...base, lobes: [[LEFT, UP, 92], [LEFT, DOWN, 92], [RIGHT, UP, 92], [RIGHT, DOWN, 92]],
    nuclei: [[LEFT, UP, 58, 1], [LEFT, DOWN, 58, 1], [RIGHT, UP, 58, 1], [RIGHT, DOWN, 58, 1]], spindles: upright, bodies: gametes,
    title: 'Vier Keimzellen',
    detail: 'Aus einer Zelle sind vier Keimzellen mit einfachem Chromosomensatz entstanden. Mütterliche und väterliche Chromosomen sind neu gemischt: Links enthalten die Zellen ein rotes langes und ein blaues kurzes Chromosom, rechts ist es umgekehrt. Bei der Befruchtung entsteht wieder ein doppelter Chromosomensatz.',
    notes: [{ text: 'n = 2', x: C[0], y: UP + 6, kind: 'minor' }, { text: 'n = 2', x: C[0], y: DOWN + 6, kind: 'minor' }] },
];

// ---------------------------------------------------------------- Meiosefehler

// Das kurze Chromosomenpaar steht im Modell für das Chromosomenpaar 21. Es wird in der 1. Reifeteilung nicht getrennt.
const AWAY = 1400;
const partner = (x: number, y: number, o: number): Record<string, Body> => ({ Lxa: { x: x - 16, y: y - 8, a: 34, o }, Sxa: { x: x + 20, y: y + 14, a: -48, o } });
const five = (lobes: readonly Circle[], extra: Circle): Circle[] => [...lobes, extra];
const outside: Circle = [AWAY, C[1], 80];
const errorBase = { ...base, lobes: five(one, outside) };
const stuck: Placing = { Lm: [LEFT - 52, C[1], 90], Sp: [LEFT + 4, C[1], 90], Sm: [LEFT + 52, C[1], 90], Lp: [RIGHT, C[1], 90] };
/** In den kleinen Keimzellen rücken die Chromosomen näher an die Zellmitte. */
const mid = (x: number) => (x < C[0] ? LEFT : RIGHT) + (x - (x < C[0] ? LEFT : RIGHT)) * .62;
const stuckSplit = (up: number, down: number) => single(Object.fromEntries(Object.entries(stuck).flatMap(([id, [x]], k) =>
  [[`${id}a`, [mid(x), up, k % 2 ? 58 : -52]], [`${id}b`, [mid(x), down, k % 2 ? -50 : 56]]])));
const eggAt = (x: number, y: number) => ({ Lma: { x: x - 44, y: y - 26, a: -32, o: 1 }, Spa: { x: x + 6, y: y + 36, a: 58, o: 1 }, Sma: { x: x + 44, y: y - 20, a: -62, o: 1 } });
const gone = (bodies: Record<string, Body>) => Object.fromEntries(Object.entries(bodies).map(([id, body]) => [id, { ...body, y: body.y + 420 }]));
const fourCells = stuckSplit(UP, DOWN);
const rest = Object.fromEntries(Object.entries(fourCells).filter(([id]) => !['Lma', 'Spa', 'Sma'].includes(id)));
export const errorSteps: readonly Division[] = [
  { ...errorBase, bodies: { ...joined(scattered(C[0], C[1])), ...partner(AWAY, C[1], 0) }, title: 'Eine Zelle vor der Meiose',
    detail: 'Bei der Meiose können Fehler auftreten. Im Modell steht das kurze Chromosomenpaar für das Chromosomenpaar 21 des Menschen. Die DNA ist bereits verdoppelt.',
    notes: [{ text: 'Chromosomenpaar 21 (im Modell)', x: 770, y: 318, to: [C[0] + 48, C[1] + 34], anchor: 'start' }, count('2n = 4', C[0], 392)] },
  { ...errorBase, nuclei: noNuclei(C), condense: 1, spindle: 1, bodies: { ...joined(pairs(26)), ...partner(AWAY, C[1], 0) }, title: '1. Reifeteilung: Die Paare ordnen sich an',
    detail: 'Zunächst läuft alles normal: Die homologen Chromosomen liegen als Paare in der Äquatorialebene.',
    notes: [{ text: 'Äquatorialebene', x: C[0], y: 34, kind: 'minor' }] },
  { ...errorBase, nuclei: noNuclei(C), condense: 1, spindle: 1,
    bodies: { ...joined({ Lm: [C[0] - 98, C[1] - 52, 90], Lp: [C[0] + 98, C[1] - 52, 90], Sp: [C[0] - 112, C[1] + 56, 90], Sm: [C[0] - 78, C[1] + 70, 90] }), ...partner(AWAY, C[1], 0) },
    title: 'Der Fehler: Ein Paar wird nicht getrennt',
    detail: 'Das lange Paar wird richtig getrennt. Die beiden Chromosomen des kurzen Paares wandern aber gemeinsam zum selben Pol. Dem anderen Pol fehlt dieses Chromosom.',
    notes: [{ text: 'beide Chromosomen 21', x: 150, y: 330, to: [C[0] - 104, C[1] + 78], anchor: 'start' }] },
  { ...errorBase, lobes: five(two(122), outside), nuclei: noNuclei([LEFT, C[1]], [LEFT, C[1]], [RIGHT, C[1]], [RIGHT, C[1]]), condense: 1, spindles: upright,
    bodies: { ...joined({ Lm: [LEFT - 42, C[1] - 8, 80], Sp: [LEFT + 8, C[1] + 40, 104], Sm: [LEFT + 50, C[1] - 26, 96], Lp: [RIGHT, C[1], 84] }), ...partner(AWAY, C[1], 0) },
    title: 'Zwei Zellen mit falscher Chromosomenzahl',
    detail: 'Die linke Zelle hat ein Chromosom zu viel, der rechten fehlt eines.',
    notes: [count('n + 1 = 3', LEFT, 392), count('n − 1 = 1', RIGHT, 392)] },
  { ...errorBase, lobes: five(two(122), outside), nuclei: noNuclei([LEFT, C[1]], [LEFT, C[1]], [RIGHT, C[1]], [RIGHT, C[1]]), condense: 1, spindles: upright, spindle: 1,
    bodies: { ...joined(stuck), ...partner(AWAY, C[1], 0) }, title: '2. Reifeteilung: Die Chromatiden werden getrennt',
    detail: 'Die zweite Teilung verläuft ohne Fehler. Sie trennt nur die Chromatiden und kann die falsche Verteilung nicht mehr ausgleichen.',
    notes: [] },
  { ...errorBase, lobes: five([[LEFT, UP, 92], [LEFT, DOWN, 92], [RIGHT, UP, 92], [RIGHT, DOWN, 92]], outside),
    nuclei: [[LEFT, UP, 62, 1], [LEFT, DOWN, 62, 1], [RIGHT, UP, 58, 1], [RIGHT, DOWN, 58, 1]], spindles: upright,
    bodies: { ...fourCells, ...partner(AWAY, C[1], 0) }, title: 'Vier fehlerhafte Keimzellen',
    detail: 'Zwei Keimzellen enthalten das Chromosom 21 doppelt, zwei enthalten es gar nicht. Solche Fehler können auch in der 2. Reifeteilung entstehen, wenn sich Chromatiden nicht trennen.',
    notes: [{ text: 'Chromosom 21 doppelt', x: LEFT, y: C[1] + 5, kind: 'minor' }, { text: 'Chromosom 21 fehlt', x: RIGHT, y: C[1] + 5, kind: 'minor' }] },
  { ...errorBase, lobes: five([[440, C[1], 104], [LEFT, DOWN + 420, 92], [RIGHT, UP + 420, 92], [RIGHT, DOWN + 420, 92]], [700, C[1], 78]),
    nuclei: [[440, C[1], 70, 1], [LEFT, DOWN + 420, 62, 1], [RIGHT, UP + 420, 58, 1], [700, C[1], 50, 1]], spindles: upright,
    bodies: { ...gone(rest), ...eggAt(440, C[1]), ...partner(700, C[1], 1) }, title: 'Befruchtung',
    detail: 'Eine Keimzelle mit zwei Chromosomen 21 trifft auf eine normale Keimzelle des anderen Elternteils (grün). Diese bringt von jedem Chromosom eines mit.',
    notes: [count('n + 1', 440, 356), count('n', 700, 330), { text: 'normale Keimzelle', x: 812, y: 150, to: [744, 180], anchor: 'start' }] },
  { ...errorBase, lobes: five([[C[0], C[1], 148], [LEFT, DOWN + 420, 92], [RIGHT, UP + 420, 92], [RIGHT, DOWN + 420, 92]], [C[0], C[1], 148]),
    nuclei: [[C[0], C[1], 100, 1], [LEFT, DOWN + 420, 62, 1], [RIGHT, UP + 420, 58, 1], [C[0], C[1], 100, 1]], spindles: upright,
    bodies: { ...gone(rest), ...eggAt(C[0] - 14, C[1] - 6), Lxa: { x: C[0] + 6, y: C[1] - 58, a: 22, o: 1 }, Sxa: { x: C[0] - 44, y: C[1] + 50, a: -18, o: 1 } },
    title: 'Trisomie: Ein Chromosom ist dreifach vorhanden',
    detail: 'Die befruchtete Eizelle enthält das Chromosom 21 dreimal statt zweimal. Beim Menschen sind es dann 47 statt 46 Chromosomen. Alle Körperzellen, die daraus entstehen, tragen diese Trisomie 21 (Down-Syndrom).',
    notes: [{ text: 'drei Chromosomen 21', x: 770, y: 318, to: [C[0] + 2, C[1] + 34], anchor: 'start' }, count('2n + 1 = 5', C[0], 392)] },
];

// ---------------------------------------------------------------- Zeichnung

const lerp = (a: Division, b: Division, t: number) => ({
  lobes: a.lobes.map((lobe, k) => lobe.map((value, i) => mix(value, b.lobes[k][i], t))),
  nuclei: a.nuclei.map((nucleus, k) => nucleus.map((value, i) => mix(value, b.nuclei[k][i], t))),
  // Taucht ein Spindelapparat an neuer Stelle auf, steht er dort schon, bevor er sichtbar wird.
  spindles: (a.spindle > 0 ? a : b).spindles.map((spindle, k) => a.spindle > 0 && b.spindle > 0 ? spindle.map((value, i) => mix(value, b.spindles[k][i], t)) : [...spindle]),
  spindle: mix(a.spindle, b.spindle, t),
  condense: mix(a.condense, b.condense, t),
  bodies: Object.fromEntries(Object.keys(a.bodies).map(id => {
    const [from, to] = [a.bodies[id], b.bodies[id]];
    return [id, { x: mix(from.x, to.x, t), y: mix(from.y, to.y, t), a: mix(from.a, to.a, t), o: mix(from.o, to.o, t) }];
  })),
});

function chromatid(id: string, body: Body, condense: number) {
  if (body.o <= 0) return '';
  const [fill, outline] = COLORS[id[1]];
  const half = LENGTH[id[0]] * mix(1.3, 1, condense) / 2;
  const width = mix(3.4, 11, condense);
  const bar = (color: string, w: number) => `<path d="M${n(-half)} 0H${n(half)}" fill="none" stroke="${color}" stroke-width="${n(w)}" stroke-linecap="round"/>`;
  return `<g transform="translate(${n(body.x)} ${n(body.y)}) rotate(${n(body.a)})" opacity="${n(body.o)}">${bar(outline, width + 2.6)}${bar(fill, width)}`
    + `<circle r="${n(mix(1.6, 3.4, condense))}" fill="${outline}"/></g>`;
}

function cells(a: Division, b: Division, t: number) {
  const s = lerp(a, b, t);
  // Erst alle Umrisse, dann alle Flächen: So verschmelzen überlappende Teilzellen zu einer Zelle.
  let art = s.lobes.map(([x, y, r]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#d9c27a" stroke="#c9ad5c" stroke-width="7"/>`).join('')
    + s.lobes.map(([x, y, r]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#fbf5dc"/>`).join('');
  s.nuclei.forEach(([x, y, r, o], k) => {
    if (o > 0 && s.nuclei.findIndex(other => other[0] === x && other[1] === y) === k) {
      art += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#e9e0f4" stroke="#b8a3d8" stroke-width="5" opacity="${n(o)}"/>`;
    }
  });
  if (s.spindle > 0) {
    let fibres = '';
    s.spindles.forEach(([x1, y1, x2, y2], k) => {
      if (s.spindles.findIndex(other => other.every((value, i) => value === [x1, y1, x2, y2][i])) !== k) return;
      const span = Math.hypot(x2 - x1, y2 - y1);
      for (const [id, body] of Object.entries(s.bodies)) {
        if (body.o < .5) continue;
        const [d1, d2] = [Math.hypot(body.x - x1, body.y - y1), Math.hypot(body.x - x2, body.y - y2)];
        // Jedes Chromatid gehört zum Spindelapparat seiner Zelle und hängt an dem Pol, zu dem es gezogen wird.
        if (d1 + d2 > span * 1.6) continue;
        const toFirst = Math.abs(d1 - d2) < 6 ? id.endsWith('a') : d1 < d2;
        fibres += `<path d="M${n(toFirst ? x1 : x2)} ${n(toFirst ? y1 : y2)}L${n(body.x)} ${n(body.y)}" stroke="#8f98a3" stroke-width="1.5" fill="none"/>`;
      }
      fibres += `<path d="M${n(x1)} ${n(y1)}Q${n((x1 + x2) / 2 + (y2 - y1) * .42)} ${n((y1 + y2) / 2 - (x2 - x1) * .42)} ${n(x2)} ${n(y2)}M${n(x1)} ${n(y1)}Q${n((x1 + x2) / 2 - (y2 - y1) * .42)} ${n((y1 + y2) / 2 + (x2 - x1) * .42)} ${n(x2)} ${n(y2)}" stroke="#b3bac2" stroke-width="1.3" fill="none"/>`
        + `<circle cx="${n(x1)}" cy="${n(y1)}" r="6" fill="#aab3bd" stroke="#6f7984" stroke-width="1.5"/><circle cx="${n(x2)}" cy="${n(y2)}" r="6" fill="#aab3bd" stroke="#6f7984" stroke-width="1.5"/>`;
    });
    art += group(fibres, 0, 0, 1, s.spindle);
  }
  const ids = Object.keys(s.bodies).sort((p, q) => Number(q.endsWith('b')) - Number(p.endsWith('b')));
  return art + ids.map(id => chromatid(id, s.bodies[id], s.condense)).join('');
}

const swatch = (x: number, y: number, kind: string) => `<path d="M${x} ${y}h26" stroke="${COLORS[kind][1]}" stroke-width="12.6" stroke-linecap="round"/><path d="M${x} ${y}h26" stroke="${COLORS[kind][0]}" stroke-width="10" stroke-linecap="round"/>`;
const key = (labels: boolean, other = 0) => swatch(34, 30, 'm') + swatch(34, 58, 'p') + group(swatch(34, 86, 'x'), 0, 0, 1, other)
  + (labels ? text('von der Mutter', 76, 35, 'minor', 'start') + text('vom Vater', 76, 63, 'minor', 'start') + group(text('anderer Elternteil', 76, 91, 'minor', 'start'), 0, 0, 1, other) : '');
function notes(a: Division, b: Division, t: number) {
  const draw = (step: Division, opacity: number) => opacity <= 0 ? '' : group(step.notes.map(note =>
    note.to ? leader(note.text, note.x, note.y, note.to[0], note.to[1], note.anchor ?? 'middle') : text(note.text, note.x, note.y, note.kind ?? 'label', note.anchor ?? 'middle')).join(''), 0, 0, 1, opacity);
  return a === b ? draw(a, 1) : draw(a, 1 - phase(t, 0, .3)) + draw(b, phase(t, .7, 1));
}
function divisionScene(steps: readonly Division[], index: number, labels: boolean) {
  const i = Math.floor(index);
  const t = index - i;
  const [a, b] = [steps[i], steps[t === 0 ? i : i + 1]];
  const equator = mix(Number(a.notes.some(note => note.text === 'Äquatorialebene')), Number(b.notes.some(note => note.text === 'Äquatorialebene')), t);
  return cells(a, b, t)
    + group(`<path d="M${C[0]} 46V396" stroke="#7a8590" stroke-width="1.6" stroke-dasharray="7 7" fill="none"/>`, 0, 0, 1, equator)
    + key(labels, mix(a.bodies.Lxa?.o ?? 0, b.bodies.Lxa?.o ?? 0, t)) + (labels ? notes(a, b, t) : '');
}

// ---------------------------------------------------------------- Vergleich

type Compare = Caption & { mitosis: number; meiosis: number };
const START = 1;
export const compareSteps: readonly Compare[] = [
  { mitosis: START, meiosis: START, title: 'Dieselbe Ausgangszelle', detail: 'Beide Teilungen beginnen mit einer Zelle mit doppeltem Chromosomensatz (2n = 4), deren DNA bereits verdoppelt ist.' },
  { mitosis: mitosisSteps.length - 1, meiosis: START, title: 'Mitose: zwei erbgleiche Zellen', detail: 'Eine Teilung. Die Chromatiden werden getrennt. Es entstehen zwei Zellen mit doppeltem Chromosomensatz und gleicher Erbinformation. So wachsen Lebewesen und erneuern Gewebe.' },
  { mitosis: mitosisSteps.length - 1, meiosis: meiosisSteps.length - 1, title: 'Meiose: vier verschiedene Keimzellen', detail: 'Zwei Teilungen. Zuerst werden die Chromosomenpaare getrennt, dann die Chromatiden. Es entstehen vier Zellen mit einfachem Chromosomensatz und neu gemischten Chromosomen.' },
  { mitosis: mitosisSteps.length - 1, meiosis: meiosisSteps.length - 1, title: 'Warum beide Teilungen nötig sind', detail: 'Die Mitose erhält die Chromosomenzahl in allen Körperzellen. Die Meiose halbiert sie in den Keimzellen. Bei der Befruchtung verschmelzen zwei Keimzellen, und die Chromosomenzahl ist wieder vollständig (n + n = 2n).' },
];
function compareScene(a: Compare, b: Compare, t: number, labels: boolean) {
  const half = (steps: readonly Division[], from: number, to: number) => {
    const index = mix(from, to, t);
    const i = Math.min(steps.length - 1, Math.floor(index));
    const part = index - i;
    return cells(steps[i], steps[part === 0 ? i : i + 1], smooth(part));
  };
  const done = (steps: readonly Division[], from: number, to: number) => mix(Number(from === steps.length - 1), Number(to === steps.length - 1), phase(t, .85, 1));
  const summary = mix(Number(a === compareSteps[3]), Number(b === compareSteps[3]), t);
  let art = `<g transform="translate(0 96) scale(.5)">${half(mitosisSteps, a.mitosis, b.mitosis)}</g>`
    + `<g transform="translate(560 96) scale(.5)">${half(meiosisSteps, a.meiosis, b.meiosis)}</g>`
    + '<path d="M560 24V406" stroke="#c9ced4" stroke-width="1.5" fill="none"/>' + key(false);
  if (labels) {
    art += text('Mitose', 280, 54, 'caption') + text('Meiose', 840, 54, 'caption')
      + group(text('2 Zellen · je 2n = 4 · erbgleich', 280, 356, 'label'), 0, 0, 1, done(mitosisSteps, a.mitosis, b.mitosis))
      + group(text('4 Zellen · je n = 2 · verschieden', 840, 356, 'label'), 0, 0, 1, done(meiosisSteps, a.meiosis, b.meiosis))
      + group(text('Wachstum und Erneuerung', 280, 386, 'minor') + text('Bildung von Keimzellen', 840, 386, 'minor'), 0, 0, 1, summary);
  }
  return art;
}

// ---------------------------------------------------------------- Thema

export const modules: Record<DivisionModule, ModuleInfo> = {
  mitosis: { name: 'Mitose', steps: mitosisSteps, duration: 570, pace: mitosisSteps.slice(1).map(() => 3.2), note: 'Modellzelle mit vier Chromosomen (2n = 4).', hiddenBases: 'all' },
  error: { name: 'Meiosefehler', steps: errorSteps, duration: 570, pace: errorSteps.slice(1).map(() => 3.2), note: 'Modell: Das kurze Chromosomenpaar steht für das Chromosomenpaar 21.', hiddenBases: 'all' },
  meiosis: { name: 'Meiose', steps: meiosisSteps, duration: 570, pace: meiosisSteps.slice(1).map(() => 3.2), note: 'Vereinfachtes Modell ohne Crossing-over.', hiddenBases: 'all' },
  compare: { name: 'Vergleich', steps: compareSteps, duration: 570, pace: [16, 22, 1.5], note: 'Beide Teilungen laufen verkleinert nebeneinander ab.', hiddenBases: 'all' },
};

export function renderScene(module: DivisionModule, index: number, labels: boolean) {
  if (module === 'compare') {
    const i = Math.floor(index);
    const t = index - i;
    return defs + compareScene(compareSteps[i], compareSteps[t === 0 ? i : i + 1], t, labels);
  }
  return defs + divisionScene(module === 'mitosis' ? mitosisSteps : module === 'error' ? errorSteps : meiosisSteps, index, labels);
}
