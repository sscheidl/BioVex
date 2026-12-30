import { COLORS } from './division';
import { defs, group, mix, text } from './svg';
import type { Caption, ModuleInfo, PracticeHost } from './topic';

const clamp = (amount: number) => Math.min(1, Math.max(0, amount));
const smooth = (amount: number) => amount * amount * (3 - 2 * amount);
const n = (value: number) => Math.round(value * 100) / 100;

// Größe in Millionen Basenpaaren (gerundet) und Lage des Centromers als Anteil des kurzen Arms.
const SIZES: Record<string, readonly [number, number]> = {
  1: [249, .46], 2: [243, .38], 3: [198, .46], 4: [190, .28], 5: [181, .28], 6: [171, .36], 7: [159, .38], 8: [145, .32],
  9: [138, .34], 10: [134, .32], 11: [135, .40], 12: [133, .28], 13: [114, .14], 14: [107, .14], 15: [102, .16], 16: [90, .42],
  17: [83, .32], 18: [80, .24], 19: [59, .46], 20: [64, .44], 21: [47, .16], 22: [51, .18], X: [156, .38], Y: [57, .2],
};
const AUTOSOMES = Array.from({ length: 22 }, (_, i) => String(i + 1));
const SLOTS = [...AUTOSOMES, 'G'];
const SCALE = .36;
const ROWS = [100, 238, 352];
const slot = (name: string): readonly [number, number] => {
  const k = SLOTS.indexOf(name);
  return [112 + (k % 8) * 128, ROWS[Math.floor(k / 8)]];
};

/** Chromosomensatz als Liste: jedes Chromosom mit Art, Platz im Karyogramm und Herkunft. */
export type Karyotype = { sex: string; extra?: string };
type Item = { id: string; kind: string; place: string; offset: number; parent: string };
export function chromosomes({ sex, extra }: Karyotype): Item[] {
  const items: Item[] = [];
  const put = (place: string, kinds: readonly string[]) => kinds.forEach((kind, k) =>
    items.push({ id: `${place}${k}`, kind, place, offset: (k - (kinds.length - 1) / 2) * (kinds.length > 2 ? 19 : 24), parent: k === 0 ? 'm' : k === 1 ? 'p' : 'x' }));
  for (const name of AUTOSOMES) put(name, name === extra ? [name, name, name] : [name, name]);
  put('G', [...sex]);
  return items;
}
export const describe = (type: Karyotype) => ({ count: chromosomes(type).length, sex: type.sex, extra: type.extra ?? '' });

function chromosome(kind: string, colors: readonly [string, string]) {
  const [size, arm] = SIZES[kind];
  const [up, down] = [size * SCALE * arm, size * SCALE * (1 - arm)];
  const d = [-1, 1].map(side => `M${side * 4} ${n(-up)}L${side * 1.6} 0L${side * 4} ${n(down)}`).join('');
  const bar = (color: string, width: number) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return bar(colors[1], 7.4) + bar(colors[0], 5);
}
const NEUTRAL = ['#a9a3cc', '#5f588f'] as const;
const blend = (from: string, to: string, t: number) => `#${[1, 3, 5].map(k => Math.round(mix(parseInt(from.slice(k, k + 2), 16), parseInt(to.slice(k, k + 2), 16), t)).toString(16).padStart(2, '0')).join('')}`;
/** Feste, zufällig wirkende Lage eines Chromosoms im ungeordneten Bild. */
function loose(index: number): readonly [number, number, number] {
  let seed = (index + 3) * 7919;
  const next = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  next();
  const [angle, radius] = [next() * 2 * Math.PI, Math.sqrt(next())];
  return [560 + Math.cos(angle) * radius * 300, 205 + Math.sin(angle) * radius * 140, next() * 300 - 150];
}

type View = { type: Karyotype; sorted: number; parents: number; focus?: readonly string[]; focusAmount?: number; male?: number };
/** Karyogramm oder ungeordnete Chromosomen. `sorted` 0 = wie im Mikroskopbild verstreut, 1 = nach Größe geordnet. */
export function karyogram(view: View, labels: boolean) {
  const items = chromosomes(view.type);
  const dim = view.focusAmount ?? 0;
  let art = '';
  items.forEach((item, index) => {
    const [sx, sy] = slot(item.place);
    const [lx, ly, angle] = loose(index);
    const t = smooth(clamp(view.sorted));
    const colors = [0, 1].map(k => blend(NEUTRAL[k], COLORS[item.parent][k], view.parents)) as [string, string];
    const focused = !view.focus || view.focus.includes(item.place);
    const body = (kind: string, opacity: number) => opacity <= 0 ? '' :
      `<g transform="translate(${n(mix(lx, sx + item.offset, t))} ${n(mix(ly, sy, t))}) rotate(${n(mix(angle, 0, t))})" opacity="${n(opacity * (focused ? 1 : 1 - .78 * dim))}">${chromosome(kind, colors)}</g>`;
    // Beim Wechsel von XX zu XY wird das zweite X durch ein Y ersetzt.
    const swap = item.place === 'G' && item.id === 'G1' ? view.male ?? 0 : 0;
    art += swap > 0 ? body(item.kind, 1 - swap) + body('Y', swap) : body(item.kind, 1);
  });
  if (labels && view.sorted > .6) {
    const shown = (view.sorted - .6) / .4;
    const sexLabel = view.male === undefined ? view.type.sex.split('').join(' ') : view.male > .5 ? 'X Y' : 'X X';
    art += group(SLOTS.map(name => {
      const [x, y] = slot(name);
      return text(name === 'G' ? sexLabel : name, x, y + (y === ROWS[0] ? 74 : y === ROWS[1] ? 58 : 52), 'minor');
    }).join(''), 0, 0, 1, shown);
  }
  return art;
}

// ---------------------------------------------------------------- Abschnitt Karyogramm

type Step = Caption & { sorted: number; parents: number; focus?: readonly string[]; male: number };
const female: Karyotype = { sex: 'XX' };
const orderly = { sorted: 1, parents: 0, male: 0 };
export const karyoSteps: readonly Step[] = [
  { sorted: 0, parents: 0, male: 0, title: 'Die Chromosomen einer Körperzelle', detail: 'In der Metaphase der Mitose sind die Chromosomen am stärksten verdichtet und gut zu erkennen. Jedes besteht aus zwei Chromatiden. Unter dem Mikroskop liegen sie ungeordnet. Eine Körperzelle des Menschen enthält 46 Chromosomen.' },
  { ...orderly, title: 'Das Karyogramm ordnet die Chromosomen', detail: 'Die Chromosomen werden nach Größe und Lage des Centromers sortiert und nummeriert. So entsteht ein Karyogramm. Je zwei Chromosomen sehen gleich aus: Sie bilden ein Paar.' },
  { ...orderly, parents: 1, title: 'Homologe Chromosomen', detail: 'Die beiden Chromosomen eines Paares heißen homologe Chromosomen. Eines stammt von der Mutter (rot), das andere vom Vater (blau). Der Mensch hat 23 Chromosomenpaare, also einen doppelten Chromosomensatz (2n = 46).' },
  { ...orderly, focus: AUTOSOMES, title: 'Autosomen', detail: 'Die Paare 1 bis 22 sind bei Frauen und Männern gleich. Diese 44 Chromosomen heißen Autosomen.' },
  { ...orderly, focus: ['G'], title: 'Gonosomen bei der Frau: XX', detail: 'Das 23. Paar bestimmt das Geschlecht. Diese beiden Chromosomen heißen Gonosomen oder Geschlechtschromosomen. Frauen haben zwei X-Chromosomen.' },
  { ...orderly, focus: ['G'], male: 1, title: 'Gonosomen beim Mann: XY', detail: 'Männer haben ein X-Chromosom und ein viel kleineres Y-Chromosom. Der Chromosomensatz wird kurz so angegeben: 46, XX bei der Frau und 46, XY beim Mann.' },
];
function karyoScene(a: Step, b: Step, t: number, labels: boolean) {
  const focus = a.focus ?? b.focus;
  const same = JSON.stringify(a.focus) === JSON.stringify(b.focus);
  // Wechselt die Hervorhebung, blendet die alte aus und die neue ein.
  const amount = same ? Number(Boolean(a.focus)) : a.focus && b.focus ? Math.abs(1 - 2 * t) : mix(Number(Boolean(a.focus)), Number(Boolean(b.focus)), t);
  const view: View = {
    type: female, sorted: mix(a.sorted, b.sorted, t), parents: mix(a.parents, b.parents, t), male: mix(a.male, b.male, t),
    focus: same ? focus : a.focus && b.focus ? (t < .5 ? a.focus : b.focus) : focus, focusAmount: amount,
  };
  return karyogram(view, labels);
}

// ---------------------------------------------------------------- Abschnitt Üben

type Task = { type: Karyotype; finding: string };
export const FINDINGS = ['unauffällig', 'Trisomie 21', 'ein Gonosom fehlt', 'ein Gonosom zu viel'] as const;
export const TASKS: readonly Task[] = [
  { type: { sex: 'XY' }, finding: 'unauffällig' },
  { type: { sex: 'XX', extra: '21' }, finding: 'Trisomie 21' },
  { type: { sex: 'XX' }, finding: 'unauffällig' },
  { type: { sex: 'XY', extra: '21' }, finding: 'Trisomie 21' },
  { type: { sex: 'X' }, finding: 'ein Gonosom fehlt' },
  { type: { sex: 'XXY' }, finding: 'ein Gonosom zu viel' },
];
export const REQUIRED = 3;
export function check(task: Task, count: string, sex: string, finding: string) {
  const solution = describe(task.type);
  return { count: Number(count) === solution.count, sex: sex === solution.sex, finding: finding === task.finding };
}
const HINTS = [
  'Hilfe 1: Zähle die Chromosomen. 23 Paare ergeben 46. Prüfe, ob an einer Stelle drei Chromosomen oder nur eines liegen.',
  'Hilfe 2: Die Gonosomen sind in der Zeichnung hervorgehoben. Zwei große X-Chromosomen bedeuten weiblich, ein X und ein kleines Y männlich.',
  'Hilfe 3: Die auffällige Stelle ist hervorgehoben. Ist dort nichts hervorgehoben, ist der Chromosomensatz vollständig.',
];
function practiceScene(task: Task, hints: number, solved: boolean, labels: boolean) {
  const unusual = task.type.extra ? [task.type.extra] : task.type.sex.length !== 2 ? ['G'] : undefined;
  const focus = solved || hints >= 3 ? unusual : hints >= 2 ? ['G'] : undefined;
  // Die Beschriftung der Gonosomen würde die Lösung verraten und erscheint erst mit Hilfe oder Lösung.
  const view: View = { type: task.type, sorted: 1, parents: 0, focus, focusAmount: focus ? 1 : 0, male: solved || hints >= 2 ? undefined : 0 };
  let art = karyogram(view, labels);
  if (!(solved || hints >= 2) && labels) art = art.replace('>X X<', '>Gonosomen<');
  return defs + art;
}

function mountPractice(host: PracticeHost) {
  let task = 0;
  let hints = 0;
  let solved = false;
  const done = new Set<number>();
  const options = (values: readonly string[]) => '<option value="">Bitte wählen</option>' + values.map(value => `<option>${value}</option>`).join('');
  host.panel.innerHTML = `<div class="practice-task"><h3 id="practice-title"></h3><p>Werte das Karyogramm aus: Wie viele Chromosomen sind es, welche Gonosomen liegen vor, und was fällt auf?</p></div>
    <div class="practice-fields practice-three">
      <label for="practice-count">Anzahl der Chromosomen</label><input id="practice-count" type="number" inputmode="numeric" min="40" max="50" placeholder="z. B. 46">
      <label for="practice-sex">Gonosomen</label><select id="practice-sex">${options(['XX', 'XY', 'X', 'XXY'])}</select>
      <label for="practice-finding">Befund</label><select id="practice-finding">${options(FINDINGS)}</select>
    </div>
    <p id="practice-feedback" class="practice-feedback" aria-live="polite"></p>
    <div class="practice-actions">
      <button type="button" id="practice-check" class="primary">Prüfen</button>
      <button type="button" id="practice-hint" class="quiet">Hilfe</button>
      <button type="button" id="practice-solution" class="quiet">Lösung zeigen</button>
      <button type="button" id="practice-next" class="quiet">Nächste Aufgabe</button>
    </div>`;
  const find = <T extends HTMLElement>(id: string) => host.panel.querySelector<T>(`#${id}`)!;
  const [count, sex, finding] = [find<HTMLInputElement>('practice-count'), find<HTMLSelectElement>('practice-sex'), find<HTMLSelectElement>('practice-finding')];
  const feedback = find('practice-feedback');
  const hint = find<HTMLButtonElement>('practice-hint');
  const redraw = () => host.draw(practiceScene(TASKS[task], hints, solved, host.labels()));
  const show = () => {
    find('practice-title').textContent = `Aufgabe ${task + 1} von ${TASKS.length}`;
    hint.textContent = hints < HINTS.length ? `Hilfe ${hints + 1} von ${HINTS.length}` : 'Keine weitere Hilfe';
    hint.disabled = hints >= HINTS.length || solved;
    host.progress(Math.min(done.size, REQUIRED), REQUIRED);
    redraw();
  };
  const formula = (current: Task) => {
    const solution = describe(current.type);
    return `${solution.count}, ${solution.sex}${solution.extra ? `, +${solution.extra}` : ''}`;
  };
  find('practice-check').addEventListener('click', () => {
    const result = check(TASKS[task], count.value, sex.value, finding.value);
    if (result.count && result.sex && result.finding) {
      if (!solved) done.add(task);
      solved = true;
      feedback.textContent = `Richtig! Der Chromosomensatz lautet ${formula(TASKS[task])}.`;
    } else {
      const wrong = [!result.count && 'die Anzahl', !result.sex && 'die Gonosomen', !result.finding && 'der Befund'].filter(Boolean);
      feedback.textContent = `Noch nicht richtig: ${wrong.join(', ')}. Sieh dir das Karyogramm noch einmal genau an oder nimm eine Hilfe.`;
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
    const solution = describe(TASKS[task].type);
    solved = true;
    count.value = String(solution.count);
    sex.value = solution.sex;
    finding.value = TASKS[task].finding;
    feedback.textContent = `Lösung: ${formula(TASKS[task])}. Befund: ${TASKS[task].finding}.`;
    show();
  });
  find('practice-next').addEventListener('click', () => {
    task = (task + 1) % TASKS.length;
    hints = 0;
    solved = false;
    count.value = sex.value = finding.value = '';
    feedback.textContent = '';
    show();
  });
  show();
  return { redraw };
}

export const karyoModules: Record<'karyogram' | 'karyoPractice', ModuleInfo> = {
  karyogram: { name: 'Karyogramm', steps: karyoSteps, duration: 570, pace: [5, 2.5, 2, 2, 2], note: 'Chromosomensatz des Menschen, schematisch nach Größe und Centromerlage.', hiddenBases: 'all' },
  karyoPractice: { name: 'Üben', steps: [{ title: 'Üben', detail: '' }], duration: 570, pace: [], note: 'Werte Karyogramme aus und erkenne Abweichungen.', hiddenBases: 'all', practice: mountPractice },
};
export function renderKaryo(module: 'karyogram' | 'karyoPractice', index: number, labels: boolean) {
  if (module === 'karyoPractice') return practiceScene(TASKS[0], 0, false, labels);
  const i = Math.floor(index);
  const t = index - i;
  return defs + karyoScene(karyoSteps[i], karyoSteps[t === 0 ? i : i + 1], t, labels);
}
export const renderKaryoPractice = practiceScene;
