import { coding, template, type Base } from './biology';
import { helixScene } from './scenes';
import {
  BASE, arrow, backbone, baseTile, bondGlow, defs, group, helicase, leader, ligase, line, mix, move, nucleotide, polymerase,
  primase as primaseShape, spark, strand, sugarPhosphate, text, topoisomerase, type Point,
} from './svg';
import type { Caption, ModuleInfo } from './topic';

export type ReplicationModule = 'overview' | 'fork';
/** Reihenfolge, in der neue Nukleotide in einem Übergang ankommen. */
type Order = 'direction' | 'fork' | 'together';
export type Replication = Caption & {
  /** 1 zeigt die Doppelhelix, 0 die Strickleiter. */
  twist: number;
  /** Index des letzten vollständig geöffneten Basenpaars, -2 bei geschlossenem Doppelstrang. */
  fork: number;
  helicase: boolean;
  topoisomerase: boolean;
  /** Vorhandene Basen des neuen Strangs am oberen und am unteren alten Strang. */
  top: readonly boolean[];
  bottom: readonly boolean[];
  /** Basen, die noch als RNA-Primer vorliegen. */
  topPrimer: readonly boolean[];
  bottomPrimer: readonly boolean[];
  /** Je Nahtstelle des Folgestrangs: 1 = Lücke offen, 0 = von der Ligase verknüpft. */
  gaps: readonly number[];
  polymerases: boolean;
  /** Basenposition der DNA-Polymerase am Leitstrang und am Folgestrang. */
  leadAt: number;
  lagAt: number;
  /** Basenposition der Primase am oberen und am unteren alten Strang, -1 = nicht vorhanden. */
  primaseTop: number;
  primaseBottom: number;
  /** Nahtstelle, an der die Ligase sitzt, -1 = nicht vorhanden. */
  ligase: number;
  order: Order;
  /** Benennt die neuen Stränge nach ihrer Entstehung. */
  named: boolean;
};

const COUNT = coding.length;
/** Der Folgestrang entsteht in drei Okazaki-Fragmenten zu je fünf Basen. Die Nahtstellen liegen vor diesen Basen. */
export const PIECE = 5;
/** Länge eines RNA-Primers in Basen. */
export const PRIMER = 2;
export const GAPS: readonly number[] = [PIECE, 2 * PIECE];
const upTo = (count: number) => Array.from({ length: COUNT }, (_, i) => i < count);
const span = (...ranges: (readonly [number, number])[]) => Array.from({ length: COUNT }, (_, i) => ranges.some(([from, to]) => i >= from && i <= to));
const none = upTo(0);
const all = upTo(COUNT);

const closed: Replication = {
  title: '', detail: '', twist: 0, fork: -2, helicase: false, topoisomerase: false, top: none, bottom: none, topPrimer: none, bottomPrimer: none,
  gaps: [1, 1], polymerases: false, leadAt: 1.5, lagAt: 2.5, primaseTop: -1, primaseBottom: -1, ligase: -1, order: 'direction', named: false,
};

// Der obere alte Strang verläuft von 5′ (links) nach 3′ (rechts), die Gabel wandert nach rechts. Die DNA-Polymerase
// verlängert nur am 3′-Ende. Am unteren Strang wächst der neue Strang deshalb zur Gabel hin (Leitstrang), am oberen
// von der Gabel weg in Stücken (Folgestrang). Jedes Stück beginnt mit einem RNA-Primer an seinem rechten Ende.
const [P1, P2, P3] = [[PIECE - PRIMER, PIECE - 1], [2 * PIECE - PRIMER, 2 * PIECE - 1], [COUNT - PRIMER, COUNT - 1]] as const;
const leadPrimer = span([0, PRIMER - 1]);
const open1 = { ...closed, helicase: true, topoisomerase: true, fork: PIECE - 1 };
const run1 = { ...open1, polymerases: true, bottom: upTo(PIECE), bottomPrimer: leadPrimer, leadAt: PIECE - 1, primaseTop: PIECE - .4 };
const run2 = { ...run1, fork: 2 * PIECE - 1, bottom: upTo(2 * PIECE), leadAt: 2 * PIECE - 1, primaseTop: 2 * PIECE - 1.5 };
const run3 = { ...run2, fork: COUNT - 1, bottom: all, leadAt: COUNT - 1, primaseTop: COUNT - 1.5, gaps: [0, 1] };
const fork: Replication[] = [
  { ...closed, twist: 1, title: 'Die DNA liegt als Doppelhelix vor', detail: 'Vor jeder Zellteilung wird die gesamte DNA verdoppelt. So erhalten beide Tochterzellen die vollständige Erbinformation. Diesen Vorgang nennt man Replikation.' },
  { ...closed, title: 'Die Doppelhelix wird zur Strickleiter entwunden', detail: 'Das Modell zeigt die DNA ab hier vereinfacht als Strickleiter. Die beiden Stränge verlaufen gegenläufig: Der obere von 5′ nach 3′, der untere von 3′ nach 5′.' },
  { ...closed, helicase: true, topoisomerase: true, title: 'Topoisomerase und Helicase lagern sich an', detail: 'Die Topoisomerase entwindet die Doppelhelix vor der Gabel. Die Helicase bindet an den Doppelstrang.' },
  { ...open1, title: 'Die Helicase öffnet den Doppelstrang', detail: 'Wie bei einem Reißverschluss trennt die Helicase die Basenpaare. Es entsteht eine Replikationsgabel, die hier nach rechts wandert. Beide Einzelstränge dienen als Vorlage (Matrize).' },
  { ...open1, top: span(P1), topPrimer: span(P1), bottom: upTo(PRIMER), bottomPrimer: leadPrimer, primaseTop: PIECE - PRIMER / 2 - .5, primaseBottom: PRIMER / 2 - .5,
    title: 'Die Primase setzt RNA-Primer', detail: 'Die DNA-Polymerase kann einen Strang nicht neu beginnen. Sie kann nur ein vorhandenes 3′-Ende verlängern. Deshalb baut die Primase an beiden Einzelsträngen ein kurzes Startstück aus RNA, den Primer (violett).' },
  { ...run1, top: upTo(PIECE), topPrimer: span(P1), lagAt: 0,
    title: 'Beide DNA-Polymerasen verlängern von 5′ nach 3′', detail: 'Die DNA-Polymerasen knüpfen DNA-Nukleotide an das 3′-Ende der Primer. Unten wächst der neue Strang zur Gabel hin: Das ist der Leitstrang. Oben wächst er von der Gabel weg: Das ist der Folgestrang.' },
  { ...run2, top: span([0, PIECE - 1], P2), topPrimer: span(P1, P2), lagAt: 2 * PIECE - PRIMER - .5,
    title: 'Der Leitstrang wächst kontinuierlich', detail: 'Die Helicase öffnet den nächsten Abschnitt. Am Leitstrang folgt die DNA-Polymerase der Gabel ohne Unterbrechung. Am Folgestrang ist ein neuer Abschnitt frei geworden. Die Primase setzt dort einen neuen Primer, und die DNA-Polymerase setzt neu an.' },
  { ...run2, top: upTo(2 * PIECE), topPrimer: span(P1, P2), lagAt: PIECE,
    title: 'Der Folgestrang wächst diskontinuierlich', detail: 'Die DNA-Polymerase verlängert den neuen Primer von der Gabel weg, bis sie auf das vorige Stück trifft. Diese Stücke heißen Okazaki-Fragmente.' },
  { ...run2, top: upTo(2 * PIECE), topPrimer: span(P2), lagAt: PIECE - PRIMER,
    title: 'Der Primer wird durch DNA ersetzt', detail: 'Eine DNA-Polymerase entfernt den RNA-Primer des ersten Fragments und füllt die Stelle mit DNA-Nukleotiden. Zwischen den beiden Fragmenten bleibt eine Lücke im Rückgrat.' },
  { ...run2, top: upTo(2 * PIECE), topPrimer: span(P2), lagAt: PIECE - PRIMER, ligase: 0, gaps: [0, 1],
    title: 'Die Ligase verknüpft die Fragmente', detail: 'Das Enzym Ligase schließt die Lücke im Rückgrat. Aus zwei Okazaki-Fragmenten wird ein durchgehender Strang.' },
  { ...run3, top: span([0, 2 * PIECE - 1], P3), topPrimer: span(P2, P3), lagAt: COUNT - PRIMER - .5,
    title: 'Die Gabel wandert weiter', detail: 'Alle Enzyme arbeiten gleichzeitig: Helicase und Topoisomerase öffnen, der Leitstrang wächst kontinuierlich, und am Folgestrang beginnt mit einem neuen Primer das nächste Okazaki-Fragment.' },
  { ...run3, top: all, topPrimer: span(P2, P3), lagAt: 2 * PIECE,
    title: 'Das dritte Okazaki-Fragment entsteht', detail: 'Wieder verlängert die DNA-Polymerase den Primer von 5′ nach 3′, also von der Gabel weg, bis zum vorigen Fragment.' },
  { ...run3, top: all, topPrimer: none, bottomPrimer: none, lagAt: 2 * PIECE - PRIMER, primaseTop: -1,
    title: 'Die übrigen Primer werden ersetzt', detail: 'Auch die restlichen RNA-Primer werden entfernt und durch DNA ersetzt, am Folgestrang wie am Leitstrang. Die neuen Stränge bestehen jetzt vollständig aus DNA.' },
  { ...run3, top: all, topPrimer: none, bottomPrimer: none, lagAt: 2 * PIECE - PRIMER, primaseTop: -1, ligase: 1, gaps: [0, 0],
    title: 'Die Ligase schließt die letzte Lücke', detail: 'Der Folgestrang ist jetzt ebenfalls durchgehend.' },
  { ...closed, fork: COUNT - 1, bottom: all, top: all, leadAt: COUNT - 1, lagAt: 2 * PIECE - PRIMER, gaps: [0, 0],
    title: 'Zwei identische DNA-Doppelstränge', detail: 'Die Enzyme lösen sich. Jeder Doppelstrang besteht aus einem alten und einem neuen Strang. Deshalb heißt die Replikation semikonservativ, das bedeutet „zur Hälfte bewahrend“.' },
];
export const forkSteps: readonly Replication[] = fork.map((step, i) => ({ ...step, named: i >= 5 }));

const simple = { ...closed, gaps: [0, 0] };
const HALF = 7;
export const overviewSteps: readonly Replication[] = [
  { ...simple, twist: 1, title: 'Die DNA liegt als Doppelhelix vor', detail: 'Vor jeder Zellteilung wird die DNA verdoppelt. Die beiden Stränge der Doppelhelix sind über die Basenpaare verbunden.' },
  { ...simple, title: 'Die Doppelhelix wird zur Strickleiter entwunden', detail: 'Das Modell zeigt die DNA vereinfacht als Strickleiter. Der Doppelstrang besteht aus zwei Einzelsträngen. Ihre Basen passen paarweise zusammen: A zu T und G zu C.' },
  { ...simple, fork: HALF - 1, title: 'Der Doppelstrang öffnet sich', detail: 'Die beiden Einzelstränge trennen sich wie ein Reißverschluss. An den freien Basen können sich neue Nukleotide anlagern.' },
  { ...simple, fork: HALF - 1, top: upTo(HALF), bottom: upTo(HALF), order: 'together', title: 'Passende Nukleotide lagern sich an', detail: 'Jeder Einzelstrang dient als Vorlage. Zu jeder Base gibt es nur einen passenden Partner. So entsteht an beiden Strängen dieselbe Basenfolge wie zuvor.' },
  { ...simple, fork: COUNT - 1, top: all, bottom: all, order: 'fork', title: 'Zwei Doppelstränge entstehen', detail: 'Der Doppelstrang öffnet sich vollständig. Beide Einzelstränge werden zu Doppelsträngen ergänzt.' },
  { ...simple, fork: COUNT - 1, top: all, bottom: all, order: 'fork', named: true, title: 'Die Replikation ist semikonservativ', detail: 'Beide Doppelstränge sind gleich. Jeder enthält einen alten und einen neuen Strang. Semikonservativ bedeutet „zur Hälfte bewahrend“.' },
];

/** Übergänge, in denen Nukleotide nacheinander eingebaut werden, brauchen mehr Zeit. */
const paceOf = (steps: readonly Replication[]) => steps.slice(1).map((step, i) => {
  const before = steps[i];
  if (before.twist !== step.twist) return 6;
  const added = step.top.filter((present, k) => present !== before.top[k]).length + step.bottom.filter((present, k) => present !== before.bottom[k]).length;
  if (added) return step.order === 'together' ? 2.5 : 4.5;
  const changed = (a: readonly (boolean | number)[], b: readonly (boolean | number)[]) => a.some((value, k) => value !== b[k]);
  if (changed(before.topPrimer, step.topPrimer) || changed(before.gaps, step.gaps)) return 3;
  return before.fork !== step.fork ? 2.5 : 1.6;
});

export const modules: Record<ReplicationModule, ModuleInfo> = {
  overview: { name: 'Überblick', steps: overviewSteps, duration: 570, pace: paceOf(overviewSteps), note: 'Vereinfachtes Modell ohne Enzyme. Es zeigt das Prinzip der Verdopplung.', hiddenBases: 'U' },
  fork: { name: 'Replikationsgabel', steps: forkSteps, duration: 570, pace: paceOf(forkSteps), note: 'Gezeigt wird ein kurzer Ausschnitt. Einzelstrang-bindende Proteine sind ausgelassen.', hiddenBases: 'U' },
};

// ---------------------------------------------------------------- Zeichnung

const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const clamp = (amount: number) => Math.min(1, Math.max(0, amount));
const smooth = (amount: number) => amount * amount * (3 - 2 * amount);
const phase = (amount: number, from: number, to: number) => smooth(clamp((amount - from) / (to - from)));
const visible = (a: boolean, b: boolean, t: number) => mix(Number(a), Number(b), t);

const STEP = 57;
const x = (i: number) => 151 + i * STEP;
const TOP = 196;
const BOTTOM = TOP + 2 * BASE;
const AXIS = TOP + BASE;
/** So weit rücken die alten Stränge an der Gabel auseinander. Dazwischen haben beide neuen Stränge Platz. */
const SPREAD = 96;
const NAMES = ['Alter Strang', 'Alter Strang'] as const;

/** Anteil eines Übergangs, in dem die Gabel wandert, wenn gleichzeitig Nukleotide eingebaut werden. */
const OPENING = .7;
type Fresh = { present: number; arrive: number; join: number };
/** Fortschritt jeder Base eines neuen Strangs: Ankunft am Paarungsplatz und Aufgehen im Rückgrat. */
function progress(from: readonly boolean[], to: readonly boolean[], t: number, order: Order, descending: boolean, opensAt?: (i: number) => number): Fresh[] {
  const changing = range(COUNT).filter(i => from[i] !== to[i]);
  if (descending && order === 'direction') changing.reverse();
  const span = order === 'together' || changing.length < 2 ? 1 : Math.min(1, 2.2 / changing.length);
  return range(COUNT).map(i => {
    if (from[i] === to[i]) return { present: Number(from[i]), arrive: Number(from[i]), join: Number(from[i]) };
    const amount = to[i] ? t : 1 - t;
    const rank = order === 'together' ? 0 : changing.indexOf(i) / Math.max(1, changing.length - 1);
    // Wandert die Gabel im selben Übergang, kommt ein Nukleotid erst an, wenn sein Platz geöffnet ist.
    const own = opensAt ? clamp((amount - opensAt(i)) / (1 - OPENING)) : clamp((amount - rank * (1 - span)) / span);
    return { present: clamp(own * 4), arrive: phase(own, 0, .6), join: phase(own, .6, 1) };
  });
}

/** Rückgrat eines neuen Strangs als zusammenhängende Abschnitte. Lücken trennen die Fragmente, bis die Ligase sie schließt. */
function freshBackbone(bases: readonly Fresh[], y: (i: number) => number, gaps: readonly number[]) {
  let d = '';
  let start = -1;
  const gapAt = (i: number) => GAPS.includes(i) ? gaps[GAPS.indexOf(i)] : 0;
  const flush = (end: number) => {
    // Ein Ende wächst mit seiner Base. An einer offenen Lücke bleibt es etwas vor der Mitte zwischen zwei Basen stehen.
    const edge = (i: number, sign: number, gap: number, neighbour: boolean) =>
      x(i) + sign * (gap > 0 && gap < 1 && neighbour ? mix(STEP / 2, 16, gap) : 16 * bases[i].join - STEP / 2 * (1 - bases[i].join));
    const left = edge(start, -1, gapAt(start), start > 0 && bases[start - 1].join > 0);
    const right = edge(end, 1, gapAt(end + 1), end + 1 < COUNT && bases[end + 1].join > 0);
    if (right > left) {
      const inner = range(end - start + 1).map(k => start + k).filter(i => x(i) > left && x(i) < right).map((i): Point => [x(i), y(i)]);
      d += backbone(line([[left, y(start)], ...inner, [right, y(end)]]), 'fresh', 9);
    }
  };
  for (let i = 0; i < COUNT; i += 1) {
    const on = bases[i].join > 0;
    if (on && start < 0) start = i;
    const last = i === COUNT - 1 || bases[i + 1].join <= 0 || gapAt(i + 1) > 0;
    if (on && last) { flush(i); start = -1; }
  }
  return d;
}

const rnaBase = (base: Base): Base => base === 'T' ? 'U' : base;

function replicationScene(a: Replication, b: Replication, t: number, labels: boolean) {
  const twist = mix(a.twist, b.twist, t);
  if (twist > 0) return helixScene(twist, labels, NAMES);
  const added = (from: readonly boolean[], to: readonly boolean[]) => from.some((present, i) => present !== to[i]);
  const moving = a.fork !== b.fork && (added(a.top, b.top) || added(a.bottom, b.bottom));
  // Die Gabel öffnet sich zuerst. Rückwärts läuft derselbe Ablauf in umgekehrter Reihenfolge.
  const travel = (amount: number) => moving ? clamp(amount / OPENING) : amount;
  const forkAt = a.fork <= b.fork ? mix(a.fork, b.fork, travel(t)) : mix(b.fork, a.fork, travel(1 - t));
  const [low, high] = [Math.min(a.fork, b.fork), Math.max(a.fork, b.fork)];
  const opensAt = moving ? (i: number) => OPENING * clamp((i + .6 - low) / (high - low)) : undefined;
  const open = (i: number) => smooth(clamp((forkAt + 2 - i) / 2));
  const topY = (i: number) => TOP - SPREAD * open(i);
  const bottomY = (i: number) => BOTTOM + SPREAD * open(i);
  const at = (i: number, y: (i: number) => number) => {
    const inside = Math.min(COUNT - 1, Math.max(0, i));
    return mix(y(Math.floor(inside)), y(Math.ceil(inside)), inside - Math.floor(inside));
  };
  const growing = (from: readonly boolean[], to: readonly boolean[]) => to.filter(Boolean).length >= from.filter(Boolean).length ? b : a;
  const upper = progress(a.top, b.top, t, growing(a.top, b.top).order, true, opensAt);
  const lower = progress(a.bottom, b.bottom, t, growing(a.bottom, b.bottom).order, false, opensAt);
  const gaps = a.gaps.map((gap, k) => mix(gap, b.gaps[k], t));
  const upperY = (i: number) => topY(i) + 2 * BASE;
  const lowerY = (i: number) => bottomY(i) - 2 * BASE;
  // Anteil RNA je Base: Ein Primer wird Base für Base durch DNA ersetzt, in Laufrichtung der Polymerase.
  const primer = (from: readonly boolean[], to: readonly boolean[], descending: boolean) => {
    const changing = range(COUNT).filter(i => from[i] !== to[i]);
    if (descending) changing.reverse();
    return range(COUNT).map(i => {
      if (from[i] === to[i]) return Number(from[i]);
      const k = changing.indexOf(i) / changing.length;
      const amount = phase(from[i] ? t : 1 - t, k, k + 1 / changing.length);
      return from[i] ? 1 - amount : amount;
    });
  };
  const upperRna = primer(a.topPrimer, b.topPrimer, true);
  const lowerRna = primer(a.bottomPrimer, b.bottomPrimer, false);

  // Enzyme liegen wie in der Transkription durchscheinend hinter den Strängen.
  const helicaseOn = visible(a.helicase, b.helicase, t);
  const helicaseX = x(forkAt + 1.5);
  const topoX = x(forkAt + 4.7);
  const topoOn = visible(a.topoisomerase, b.topoisomerase, t) * clamp((x(COUNT + .4) - topoX) / 70);
  const enzymes = visible(a.polymerases, b.polymerases, t);
  const leadAt = mix(a.leadAt, b.leadAt, t);
  const lagAt = mix(a.lagAt, b.lagAt, t);
  // Rückt die Polymerase am Folgestrang zur Gabel vor, löst sie sich kurz und setzt am neuen Primer an.
  const hop = a.polymerases && b.polymerases && b.lagAt > a.lagAt ? Math.sin(Math.PI * t) : 0;
  const leadPoint: Point = [x(leadAt), at(leadAt, bottomY) - BASE];
  const lagPoint: Point = [x(lagAt), at(lagAt, topY) + BASE + 44 * hop];
  const primase = (from: number, to: number, y: (i: number) => number, side: number) => {
    const on = visible(from >= 0, to >= 0, t);
    const place = from >= 0 && to >= 0 ? mix(from, to, travel(t)) : Math.max(from, to);
    return { on, point: [x(place), at(place, y) + side * (6 + 40 * (1 - on))] as Point };
  };
  const primaseTop = primase(a.primaseTop, b.primaseTop, topY, -1);
  const primaseBottom = primase(a.primaseBottom, b.primaseBottom, bottomY, 1);
  let artwork = group(topoisomerase(), topoX, AXIS, 1, .85 * topoOn)
    + group(helicase(), helicaseX, AXIS - 90 * (1 - helicaseOn), 1, .9 * helicaseOn)
    + group(polymerase(), leadPoint[0], leadPoint[1] + 50 * (1 - enzymes), .5, .78 * enzymes)
    + group(polymerase(), lagPoint[0], lagPoint[1] - 50 * (1 - enzymes), .5, .78 * enzymes * (1 - .35 * hop));

  const tiles = (bases: readonly Base[], states: readonly Fresh[], rna: readonly number[], y: (i: number) => number, direction: number) => states.map((state, i) => {
    if (state.present <= 0) return '';
    const dock: Point = [x(i), y(i)];
    const point = move([dock[0] + 44, dock[1] - direction * 52], dock, state.arrive);
    return group(baseTile(bases[i], 0, 0, direction, 1, labels), ...point, 1, state.present * (rna[i] < 1 ? 1 : 0))
      + group(baseTile(rnaBase(bases[i]), 0, 0, direction, 1, labels), ...point, 1, state.present * rna[i])
      + group(`<g transform="scale(1 ${direction})">${sugarPhosphate()}</g>`, ...point, 1, state.present * (1 - state.join));
  }).join('');
  // RNA-Abschnitte liegen violett über dem orangefarbenen Rückgrat des neuen Strangs.
  const rnaBackbone = (states: readonly Fresh[], rna: readonly number[], y: (i: number) => number) => states.map((state, i) => {
    const opacity = rna[i] * state.join;
    if (opacity <= 0) return '';
    const reach = (k: number) => k >= 0 && k < COUNT && states[k].join > 0 && !(gaps[GAPS.indexOf(Math.max(i, k))] > 0) ? STEP / 2 : 16;
    return group(backbone(line([[x(i) - reach(i - 1), y(i)], [x(i) + reach(i + 1), y(i)]]), 'rna', 9), 0, 0, 1, opacity);
  }).join('');
  artwork += strand(coding, range(COUNT).map((i): Point => [x(i), topY(i)]), 'coding', 1, 1, labels, true)
    + strand(template, range(COUNT).map((i): Point => [x(i), bottomY(i)]), 'template', -1, 1, labels, true)
    + tiles(template, upper, upperRna, upperY, -1) + tiles(coding, lower, lowerRna, lowerY, 1);

  // Die Ligase schließt eine Lücke. Die neue Verknüpfung leuchtet auf wie die Peptidbindung in der Translation.
  const flashing = t === 0 ? 'class="bond-flash"' : '';
  const joints = GAPS.map((i): Point => [x(i) - STEP / 2, upperY(i)]);
  const joined = GAPS.map((_, k) => a.gaps[k] === b.gaps[k]
    ? Number(a.gaps[k] === 0 && a.ligase === k && b.ligase === k) : phase(a.gaps[k] > b.gaps[k] ? t : 1 - t, .45, 1));
  const ligaseOn = GAPS.map((_, k) => visible(a.ligase === k, b.ligase === k, t));
  artwork += joints.map(([jx, jy], k) => joined[k] > 0 ? group(bondGlow([jx - 15, jy], [jx + 15, jy], flashing), 0, 0, 1, joined[k]) : '').join('')
    + freshBackbone(upper, upperY, gaps) + freshBackbone(lower, lowerY, [0, 0])
    + rnaBackbone(upper, upperRna, upperY) + rnaBackbone(lower, lowerRna, lowerY)
    + joints.map(([jx, jy], k) => group(ligase(), jx, jy + 16 + 60 * (1 - ligaseOn[k]), 1, .9 * ligaseOn[k])).join('')
    + group(primaseShape(), ...primaseTop.point, 1, .9 * primaseTop.on) + group(primaseShape(), ...primaseBottom.point, 1, .9 * primaseBottom.on)
    + joints.map(([jx, jy], k) => joined[k] > 0 ? group(spark([jx, jy - 15], flashing), 0, 0, 1, joined[k]) : '').join('');

  // Pfeile zeigen die Syntheserichtung: am Leitstrang zur Gabel hin, an jedem Okazaki-Fragment von ihr weg.
  const working = Math.max(enzymes, visible(a.primaseTop >= 0, b.primaseTop >= 0, t)) * visible(a.fork >= 0, b.fork >= 0, t);
  if (working > 0) {
    const pieces = [[0, PIECE - 1], [PIECE, 2 * PIECE - 1], [2 * PIECE, COUNT - 1]];
    const arrows = pieces.map(([from, to]) => {
      const made = range(to - from + 1).map(k => from + k).filter(i => upper[i].join > .5);
      return made.length > 1 ? group(arrow([[x(to) + 8, upperY(to) + 17], [x(made[0]) - 8, upperY(made[0]) + 17]], '#a8501c', 2.4), 0, 0, 1, 1) : '';
    }).join('');
    const reached = range(COUNT).filter(i => lower[i].join > .5);
    const lead = reached.length > 1 ? arrow([[x(0) - 8, lowerY(0) - 15], [x(reached[reached.length - 1]) + 8, lowerY(reached[reached.length - 1]) - 15]], '#a8501c', 2.4) : '';
    artwork += group(arrows + lead, 0, 0, 1, working);
  }

  const free = Math.max(enzymes, a.order === 'together' || b.order === 'together' ? Math.sin(Math.PI * t) : 0);
  artwork += (['A', 'T', 'G', 'C'] as const).map((base, i) => nucleotide(base, 336 + i * 47, 386 + (i % 2) * 8, free * .85, labels)).join('');

  if (labels) {
    const last = COUNT - 1;
    const state = t < .5 ? a : b;
    artwork += text('5′', 111, topY(0) + 6, 'end-label') + text('3′', 989, topY(last) + 6, 'end-label')
      + text('3′', 111, bottomY(0) + 6, 'end-label') + text('5′', 989, bottomY(last) + 6, 'end-label')
      + text('Alter Strang', 1008, topY(last) + 5, 'minor', 'start') + text('Alter Strang', 1008, bottomY(last) + 5, 'minor', 'start')
      // Der obere neue Strang wächst nach links, sein 3′-Ende liegt deshalb links. Der untere wächst nach rechts.
      + group(text('3′', 111, upperY(0) + 6, 'end-label'), 0, 0, 1, upper[0].join) + group(text('5′', 989, upperY(last) + 6, 'end-label'), 0, 0, 1, upper[last].join)
      + group(text('5′', 111, lowerY(0) + 6, 'end-label'), 0, 0, 1, lower[0].join) + group(text('3′', 989, lowerY(last) + 6, 'end-label'), 0, 0, 1, lower[last].join);
    const active = state.polymerases || state.ligase >= 0;
    const names = state.named ? (active ? ['Folgestrang · diskontinuierlich', 'Leitstrang · kontinuierlich'] : ['Neuer Strang', 'Neuer Strang']) : null;
    if (names) {
      artwork += group(text(names[0], 151, upperY(0) + 46, 'label', 'start'), 0, 0, 1, upper[0].join)
        + group(text(names[1], 151, lowerY(0) - 34, 'label', 'start'), 0, 0, 1, lower[PIECE - 1].join);
    }
    const helicaseLabel = helicaseOn * clamp((800 - helicaseX - 108) / 40);
    if (helicaseLabel > 0) {
      // Der Pfeil neben dem Namen zeigt, wohin die Replikationsgabel wandert.
      artwork += group(leader('Helicase', helicaseX + 108, 160, helicaseX + 22, AXIS - 34, 'start')
        + arrow([[helicaseX + 190, 154], [helicaseX + 236, 154]]), 0, 0, 1, helicaseLabel);
    }
    if (topoOn > 0) artwork += group(text('Topoisomerase', topoX, BOTTOM + 44, 'minor'), 0, 0, 1, topoOn * clamp((x(COUNT - .6) - topoX) / 40));
    if (enzymes > .3) {
      const shown = (enzymes - .3) / .7;
      // Die Namen stehen außerhalb der Stränge. Nahe dem rechten Rand wechseln sie auf die linke Seite des Enzyms.
      const beside = (point: Point, y: number) => point[0] > x(10) ? text('DNA-Polymerase', point[0] - 50, y, 'minor', 'end') : text('DNA-Polymerase', point[0] + 50, y, 'minor', 'start');
      artwork += group(beside(lagPoint, lagPoint[1] - 42), 0, 0, 1, shown * (1 - hop))
        + group(beside(leadPoint, leadPoint[1] + 46), 0, 0, 1, shown);
    }
    if (primaseTop.on > 0) artwork += group(text('Primase', primaseTop.point[0] - 30, primaseTop.point[1] - 38, 'minor', 'end'), 0, 0, 1, primaseTop.on);
    if (primaseBottom.on > 0) artwork += group(text('Primase', primaseBottom.point[0] + 34, primaseBottom.point[1] + 12, 'minor', 'start'), 0, 0, 1, primaseBottom.on);
    const primerShown = Math.max(...upperRna.map((amount, i) => amount * upper[i].join), ...lowerRna.map((amount, i) => amount * lower[i].join));
    if (primerShown > 0 && state.primaseBottom >= 0) artwork += group(leader('RNA-Primer', x(2.6), lowerY(0) - 40, x(.5), lowerY(0) - 7, 'start'), 0, 0, 1, primerShown);
    GAPS.forEach((_, k) => {
      if (ligaseOn[k] > 0) artwork += group(leader('Ligase', joints[k][0] + 62, joints[k][1] + 86, joints[k][0] + 8, joints[k][1] + 34, 'start'), 0, 0, 1, ligaseOn[k]);
    });
    if (free > 0) artwork += group(text('Freie DNA-Nukleotide', 312, 404, 'minor', 'end'), 0, 0, 1, free);
    if (working > 0) artwork += group(arrow([[640, 408], [700, 408]], '#a8501c', 2.4) + text('Syntheserichtung 5′ → 3′', 712, 413, 'minor', 'start'), 0, 0, 1, working);
  }
  return artwork;
}

export function renderScene(module: ReplicationModule, index: number, labels: boolean) {
  const steps = module === 'overview' ? overviewSteps : forkSteps;
  const i = Math.floor(index);
  const t = index - i;
  return defs + replicationScene(steps[i], steps[t === 0 ? i : i + 1], t, labels);
}
