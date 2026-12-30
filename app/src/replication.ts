import { coding, template, type Base } from './biology';
import { helixScene } from './scenes';
import {
  BASE, backbone, baseTile, bondGlow, defs, group, helicase, leader, ligase, line, mix, move, nucleotide, polymerase,
  spark, strand, sugarPhosphate, text, type Point,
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
  /** Vorhandene Basen des neuen Strangs am oberen und am unteren alten Strang. */
  top: readonly boolean[];
  bottom: readonly boolean[];
  /** 1 lässt die Lücken zwischen den Stücken des diskontinuierlichen Strangs offen, 0 schließt sie. */
  gaps: number;
  polymerases: boolean;
  /** Basenposition der DNA-Polymerase am kontinuierlichen und am diskontinuierlichen Strang. */
  leadAt: number;
  lagAt: number;
  ligase: boolean;
  order: Order;
  /** Benennt die neuen Stränge nach ihrer Entstehung. */
  named: boolean;
};

const COUNT = coding.length;
/** Der diskontinuierliche Strang entsteht in drei Stücken zu je fünf Basen. Die Lücken liegen vor diesen Basen. */
export const PIECE = 5;
export const GAPS: readonly number[] = [PIECE, 2 * PIECE];
const upTo = (count: number) => Array.from({ length: COUNT }, (_, i) => i < count);
const none = upTo(0);
const all = upTo(COUNT);

const closed: Replication = {
  title: '', detail: '', twist: 0, fork: -2, helicase: false, top: none, bottom: none, gaps: 1,
  polymerases: false, leadAt: 0, lagAt: PIECE - 1, ligase: false, order: 'direction', named: false,
};

const fork: Replication[] = [
  { ...closed, twist: 1, title: 'Die DNA liegt als Doppelhelix vor', detail: 'Vor jeder Zellteilung wird die gesamte DNA verdoppelt. So erhalten beide Tochterzellen die vollständige Erbinformation. Diesen Vorgang nennt man Replikation.' },
  { ...closed, title: 'Die Doppelhelix wird zur Strickleiter entwunden', detail: 'Das Modell zeigt die DNA ab hier vereinfacht als Strickleiter. Die Sprossen sind die Basenpaare: A passt zu T, G passt zu C.' },
  { ...closed, helicase: true, title: 'Die Helicase lagert sich an', detail: 'Das Enzym Helicase bindet an den DNA-Doppelstrang.' },
];
const opened = { ...closed, helicase: true, fork: PIECE - 1 };
const working = { ...opened, polymerases: true };
fork.push(
  { ...opened, title: 'Die Helicase öffnet den Doppelstrang', detail: 'Wie bei einem Reißverschluss trennt sie die Basenpaare. Es entsteht eine Replikationsgabel mit zwei Einzelsträngen. Beide dienen als Vorlage.' },
  { ...working, title: 'DNA-Polymerasen lagern sich an', detail: 'An jedem Einzelstrang arbeitet eine DNA-Polymerase. Sie kann einen neuen Strang nur in eine Richtung aufbauen: von 5′ nach 3′.' },
  { ...working, bottom: upTo(PIECE), leadAt: PIECE - 1, title: 'Kontinuierliche Replikation', detail: 'Am unteren Strang folgt die DNA-Polymerase der Helicase. Ohne Unterbrechung setzt sie passende DNA-Nukleotide an: A zu T und G zu C.' },
  { ...working, bottom: upTo(PIECE), leadAt: PIECE - 1, top: upTo(PIECE), lagAt: 0, title: 'Diskontinuierliche Replikation', detail: 'Am oberen Strang muss die DNA-Polymerase von der Gabel weg arbeiten. Sie kann deshalb nur ein kurzes Stück bauen.' },
  { ...working, fork: 2 * PIECE - 1, bottom: upTo(2 * PIECE), leadAt: 2 * PIECE - 1, top: upTo(PIECE), lagAt: 2 * PIECE - 1, title: 'Die Replikationsgabel wandert weiter', detail: 'Die Helicase öffnet den nächsten Abschnitt. Der kontinuierliche Strang wächst direkt hinterher. Oben setzt die DNA-Polymerase an der Gabel neu an.' },
  { ...working, fork: 2 * PIECE - 1, bottom: upTo(2 * PIECE), leadAt: 2 * PIECE - 1, top: upTo(2 * PIECE), lagAt: PIECE, title: 'Ein zweites Stück entsteht', detail: 'Wieder baut die DNA-Polymerase von der Gabel weg. Zwischen dem ersten und dem zweiten Stück bleibt eine Lücke.' },
  { ...working, fork: COUNT - 1, bottom: all, leadAt: COUNT - 1, top: upTo(2 * PIECE), lagAt: COUNT - 1, title: 'Der kontinuierliche Strang ist fertig', detail: 'Die Helicase hat den Ausschnitt vollständig geöffnet. Unten ist der neue Strang in einem Zug entstanden.' },
  { ...working, fork: COUNT - 1, bottom: all, leadAt: COUNT - 1, top: all, lagAt: 2 * PIECE, title: 'Das letzte Stück entsteht', detail: 'Der obere neue Strang besteht jetzt aus drei Stücken. Fachleute nennen sie Okazaki-Fragmente.' },
  { ...closed, fork: COUNT - 1, bottom: all, top: all, leadAt: COUNT - 1, lagAt: 2 * PIECE, ligase: true, title: 'Die Ligase lagert sich an die Lücken', detail: 'Helicase und DNA-Polymerasen lösen sich von der DNA. Das Enzym Ligase bindet dort, wo zwei Stücke aneinanderstoßen.' },
  { ...closed, fork: COUNT - 1, bottom: all, top: all, leadAt: COUNT - 1, lagAt: 2 * PIECE, ligase: true, gaps: 0, title: 'Die Ligase verknüpft die Stücke', detail: 'Aus den einzelnen Stücken wird ein durchgehender Strang.' },
  { ...closed, fork: COUNT - 1, bottom: all, top: all, leadAt: COUNT - 1, lagAt: 2 * PIECE, gaps: 0, title: 'Zwei identische DNA-Doppelstränge', detail: 'Jeder Doppelstrang besteht aus einem alten und einem neuen Strang. Deshalb heißt die Replikation semikonservativ, das bedeutet „zur Hälfte bewahrend“.' },
);
export const forkSteps: readonly Replication[] = fork.map((step, i) => ({ ...step, named: i >= 5 }));

const simple = { ...closed, gaps: 0 };
const HALF = 7;
export const overviewSteps: readonly Replication[] = [
  { ...simple, title: 'Die DNA wird vor der Zellteilung verdoppelt', detail: 'Der DNA-Doppelstrang besteht aus zwei Einzelsträngen. Ihre Basen passen paarweise zusammen: A zu T und G zu C.' },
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
  return before.fork !== step.fork || before.gaps !== step.gaps ? 2.5 : 1.4;
});

export const modules: Record<ReplicationModule, ModuleInfo> = {
  overview: { name: 'Überblick', steps: overviewSteps, duration: 570, pace: paceOf(overviewSteps), note: 'Vereinfachtes Modell ohne Enzyme. Es zeigt das Prinzip der Verdopplung.', hiddenBases: 'U' },
  fork: { name: 'Replikationsgabel', steps: forkSteps, duration: 570, pace: paceOf(forkSteps), note: 'Gezeigt wird ein kurzer Ausschnitt. Startstücke (Primer) und weitere Enzyme sind ausgelassen.', hiddenBases: 'U' },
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

/** Rückgrat eines neuen Strangs als zusammenhängende Abschnitte. Lücken trennen die Stücke, bis die Ligase sie schließt. */
function freshBackbone(bases: readonly Fresh[], y: (i: number) => number, gap: number) {
  let d = '';
  let start = -1;
  const flush = (end: number) => {
    // Ein Ende wächst mit seiner Base. An einer offenen Lücke bleibt es etwas vor der Mitte zwischen zwei Basen stehen.
    const edge = (i: number, sign: number, split: boolean) =>
      x(i) + sign * (split ? mix(STEP / 2, 16, gap) : 16 * bases[i].join - STEP / 2 * (1 - bases[i].join));
    const left = edge(start, -1, gap > 0 && gap < 1 && GAPS.includes(start) && start > 0 && bases[start - 1].join > 0);
    const right = edge(end, 1, gap > 0 && gap < 1 && GAPS.includes(end + 1) && bases[end + 1].join > 0);
    if (right > left) {
      const inner = range(end - start + 1).map(k => start + k).filter(i => x(i) > left && x(i) < right).map((i): Point => [x(i), y(i)]);
      d += backbone(line([[left, y(start)], ...inner, [right, y(end)]]), 'fresh', 9);
    }
  };
  for (let i = 0; i < COUNT; i += 1) {
    const on = bases[i].join > 0;
    if (on && start < 0) start = i;
    const last = i === COUNT - 1 || bases[i + 1].join <= 0 || (gap > 0 && GAPS.includes(i + 1));
    if (on && last) { flush(i); start = -1; }
  }
  return d;
}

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
  const at = (i: number, y: (i: number) => number) => mix(y(Math.floor(i)), y(Math.min(COUNT - 1, Math.ceil(i))), i - Math.floor(i));
  const growing = (from: readonly boolean[], to: readonly boolean[]) => to.filter(Boolean).length >= from.filter(Boolean).length ? b : a;
  const upper = progress(a.top, b.top, t, growing(a.top, b.top).order, true, opensAt);
  const lower = progress(a.bottom, b.bottom, t, growing(a.bottom, b.bottom).order, false, opensAt);
  const gap = mix(a.gaps, b.gaps, t);
  const upperY = (i: number) => topY(i) + 2 * BASE;
  const lowerY = (i: number) => bottomY(i) - 2 * BASE;

  // Enzyme liegen wie in der Transkription durchscheinend hinter den Strängen.
  const helicaseOn = visible(a.helicase, b.helicase, t);
  const helicaseX = x(forkAt + 1.5);
  const enzymes = visible(a.polymerases, b.polymerases, t);
  const leadAt = mix(a.leadAt, b.leadAt, t);
  const lagAt = mix(a.lagAt, b.lagAt, t);
  // Rückt die Polymerase am oberen Strang zur Gabel vor, löst sie sich kurz und setzt neu an.
  const hop = a.polymerases && b.polymerases && b.lagAt > a.lagAt ? Math.sin(Math.PI * t) : 0;
  const leadPoint: Point = [x(leadAt), at(leadAt, bottomY) - BASE];
  const lagPoint: Point = [x(lagAt), at(lagAt, topY) + BASE + 44 * hop];
  const ligaseOn = visible(a.ligase, b.ligase, t);
  let artwork = group(helicase(), helicaseX, AXIS - 90 * (1 - helicaseOn), 1, .9 * helicaseOn)
    + group(polymerase(), leadPoint[0], leadPoint[1] + 50 * (1 - enzymes), .5, .78 * enzymes)
    + group(polymerase(), lagPoint[0], lagPoint[1] - 50 * (1 - enzymes), .5, .78 * enzymes * (1 - .35 * hop));

  const tiles = (bases: readonly Base[], states: readonly Fresh[], y: (i: number) => number, direction: number) => states.map((state, i) => {
    if (state.present <= 0) return '';
    const dock: Point = [x(i), y(i)];
    const point = move([dock[0] + 44, dock[1] - direction * 52], dock, state.arrive);
    return group(baseTile(bases[i], 0, 0, direction, 1, labels), ...point, 1, state.present)
      + group(`<g transform="scale(1 ${direction})">${sugarPhosphate()}</g>`, ...point, 1, state.present * (1 - state.join));
  }).join('');
  artwork += strand(coding, range(COUNT).map((i): Point => [x(i), topY(i)]), 'coding', 1, 1, labels, true)
    + strand(template, range(COUNT).map((i): Point => [x(i), bottomY(i)]), 'template', -1, 1, labels, true)
    + tiles(template, upper, upperY, -1) + tiles(coding, lower, lowerY, 1);

  // Die Ligase schließt die Lücken. Die neue Verknüpfung leuchtet auf wie die Peptidbindung in der Translation.
  const joined = a.gaps === b.gaps ? Number(a.gaps === 0 && a.ligase && b.ligase) : phase(a.gaps > b.gaps ? t : 1 - t, .45, 1);
  const flashing = t === 0 ? 'class="bond-flash"' : '';
  const joints = GAPS.map((i): Point => [x(i) - STEP / 2, upperY(i)]);
  if (joined > 0) artwork += joints.map(([jx, jy]) => group(bondGlow([jx - 15, jy], [jx + 15, jy], flashing), 0, 0, 1, joined)).join('');
  artwork += freshBackbone(upper, upperY, gap) + freshBackbone(lower, lowerY, 0)
    + joints.map(([jx, jy]) => group(ligase(), jx, jy + 16 + 60 * (1 - ligaseOn), 1, .9 * ligaseOn)).join('');
  if (joined > 0) artwork += joints.map(([jx, jy]) => group(spark([jx, jy - 15], flashing), 0, 0, 1, joined)).join('');

  const free = Math.max(enzymes, a.order === 'together' || b.order === 'together' ? Math.sin(Math.PI * t) : 0);
  artwork += (['A', 'T', 'G', 'C'] as const).map((base, i) => nucleotide(base, 660 + i * 47, 32 + (i % 2) * 9, free * .85, labels)).join('');

  if (labels) {
    const last = COUNT - 1;
    const state = t < .5 ? a : b;
    artwork += text('5′', 111, topY(0) + 6, 'end-label') + text('3′', 989, topY(last) + 6, 'end-label')
      + text('3′', 111, bottomY(0) + 6, 'end-label') + text('5′', 989, bottomY(last) + 6, 'end-label')
      + text('Alter Strang', 1008, topY(last) + 5, 'minor', 'start') + text('Alter Strang', 1008, bottomY(last) + 5, 'minor', 'start')
      // Der obere neue Strang wächst nach links, sein 3′-Ende liegt deshalb links. Der untere wächst nach rechts.
      + group(text('3′', 111, upperY(0) + 6, 'end-label'), 0, 0, 1, upper[0].join) + group(text('5′', 989, upperY(last) + 6, 'end-label'), 0, 0, 1, upper[last].join)
      + group(text('5′', 111, lowerY(0) + 6, 'end-label'), 0, 0, 1, lower[0].join) + group(text('3′', 989, lowerY(last) + 6, 'end-label'), 0, 0, 1, lower[last].join);
    const names = state.named ? (state.gaps && !state.ligase ? ['Neuer Strang · in Stücken', 'Neuer Strang · kontinuierlich'] : ['Neuer Strang', 'Neuer Strang']) : null;
    if (names) {
      artwork += group(text(names[0], 151, upperY(0) + 42, 'label', 'start'), 0, 0, 1, upper[0].join)
        + group(text(names[1], 151, lowerY(0) - 30, 'label', 'start'), 0, 0, 1, lower[PIECE - 1].join);
    }
    const helicaseLabel = helicaseOn * clamp((800 - helicaseX - 108) / 40);
    if (helicaseLabel > 0) artwork += group(leader('Helicase', helicaseX + 108, 160, helicaseX + 22, AXIS - 34, 'start'), 0, 0, 1, helicaseLabel);
    if (enzymes > .3) {
      const shown = (enzymes - .3) / .7;
      // Die Namen stehen außerhalb der Stränge. Nahe dem rechten Rand wechseln sie auf die linke Seite des Enzyms.
      const beside = (point: Point, y: number) => point[0] > x(10) ? text('DNA-Polymerase', point[0] - 50, y, 'minor', 'end') : text('DNA-Polymerase', point[0] + 50, y, 'minor', 'start');
      artwork += group(beside(lagPoint, lagPoint[1] - 42), 0, 0, 1, shown * (1 - hop))
        + group(beside(leadPoint, leadPoint[1] + 46), 0, 0, 1, shown);
    }
    if (ligaseOn > 0) artwork += group(leader('Ligase', x(GAPS[1]) + 60, upperY(0) + 84, joints[1][0] + 8, joints[1][1] + 34, 'start'), 0, 0, 1, ligaseOn);
    if (free > 0) artwork += group(text('Freie DNA-Nukleotide', 632, 42, 'minor', 'end'), 0, 0, 1, free);
  }
  return artwork;
}

export function renderScene(module: ReplicationModule, index: number, labels: boolean) {
  const steps = module === 'overview' ? overviewSteps : forkSteps;
  const i = Math.floor(index);
  const t = index - i;
  return defs + replicationScene(steps[i], steps[t === 0 ? i : i + 1], t, labels);
}
