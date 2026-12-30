import { INTRO_LENGTH, introFrame, introMarkup } from './intro';
import { Player } from './player';
import type { Topic } from './topic';

/** Startet die Simulation für ein Thema. Die Seite stellt Bühne, Schrittanzeige und Steuerung bereit. */
export function start(topic: Topic) {
const { modules, renderScene } = topic;
type Module = string;

function element<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T;
}
const scene = document.getElementById('scene') as unknown as SVGSVGElement;
const timeline = element<HTMLInputElement>('timeline');
const labels = element<HTMLInputElement>('labels');
const play = element<HTMLButtonElement>('play');
const next = element<HTMLButtonElement>('next');
const previous = element<HTMLButtonElement>('previous');
const fullscreen = element<HTMLButtonElement>('fullscreen');
const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-module]'));
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let current: Module = topic.first;
const player = new Player(modules[current].steps.length - 1, motion.matches);
player.duration = modules[current].duration;
player.pace = modules[current].pace;
let scenePosition = -1;
let description = -1;
let requested = 0;
let previousTime = 0;

// Einführung: Kamerafahrt in eine Zelle der Mundschleimhaut. Sie läuft einmal beim Laden und auf Wunsch erneut.
const skip = element<HTMLButtonElement>('skip-intro');
let intro: { time: number; last: number; frame: number; levels: SVGGElement[]; captions: SVGGElement[]; labels: SVGGElement[]; surface: SVGGElement | null; root: SVGGElement } | null = null;

function startIntro() {
  if (current !== topic.first) select(topic.first);
  player.reset();
  scene.innerHTML = renderScene(topic.first, 0, labels.checked) + introMarkup();
  const root = scene.querySelector<SVGGElement>('#intro')!;
  intro = {
    time: 0, last: 0, frame: 0, root,
    levels: Array.from(root.querySelectorAll<SVGGElement>('[data-level]')),
    captions: Array.from(root.querySelectorAll<SVGGElement>('[data-caption]')),
    labels: Array.from(root.querySelectorAll<SVGGElement>('[data-labels]')),
    surface: root.querySelector<SVGGElement>('[data-surface]'),
  };
  skip.hidden = false;
  drawIntro();
  intro.frame = requestAnimationFrame(stepIntro);
  refresh();
}

function drawIntro() {
  if (!intro) return;
  const frame = introFrame(intro.time, player.reducedMotion);
  frame.layers.forEach((layer, k) => {
    const group = intro!.levels[k];
    if (!layer) { group.style.display = 'none'; return; }
    group.style.display = '';
    group.setAttribute('transform', `matrix(${layer.scale} 0 0 ${layer.scale} ${layer.x} ${layer.y})`);
    group.setAttribute('opacity', String(layer.opacity));
  });
  if (intro.surface) intro.surface.style.display = frame.surface ? '' : 'none';
  intro.captions.forEach((caption, k) => caption.setAttribute('opacity', String(frame.captions[k])));
  intro.labels.forEach(group => group.setAttribute('opacity', String(frame.labels[Number(group.dataset.labels)])));
  intro.root.setAttribute('opacity', String(frame.opacity));
  scene.classList.toggle('hide-intro-labels', !labels.checked);
}

function stepIntro(now: number) {
  if (!intro) return;
  intro.time += (intro.last ? Math.min(42, now - intro.last) : 0) / 1000 * player.speed;
  intro.last = now;
  if (intro.time >= INTRO_LENGTH) { finishIntro(); return; }
  drawIntro();
  intro.frame = requestAnimationFrame(stepIntro);
}

/** Beendet die Einführung, etwa wenn die Lehrkraft eine Steuerung benutzt. */
function finishIntro() {
  if (!intro) return;
  cancelAnimationFrame(intro.frame);
  intro = null;
  skip.hidden = true;
  scenePosition = -1;
  refresh();
}

let exercise: { redraw(): void } | null = null;

function paint() {
  if (exercise) return;
  const position = player.position;
  if (!intro && position !== scenePosition) {
    const floor = Math.floor(position);
    const part = position - floor;
    scene.innerHTML = renderScene(current, floor + part * part * (3 - 2 * part), labels.checked);
    scenePosition = position;
  }
  if (description !== player.step) {
    const message = modules[current].steps[player.step];
    element('step-title').textContent = message.title;
    element('step-detail').textContent = message.detail;
    element('step-number').textContent = String(player.step + 1).padStart(2, '0');
    timeline.value = String(player.step);
    const progress = `Schritt ${player.step + 1} von ${player.last + 1}`;
    element('progress-label').textContent = progress;
    timeline.setAttribute('aria-valuetext', progress);
    timeline.style.setProperty('--progress', `${100 * player.step / player.last}%`);
    description = player.step;
  }
  previous.disabled = player.position <= 0;
  next.disabled = player.position >= player.last;
  const action = player.active ? 'Pause' : player.position === player.last ? 'Wiederholen' : 'Start';
  if (element('play-label').textContent !== action) {
    element('play-label').textContent = action;
    document.getElementById('play-icon')?.setAttribute('d', player.active ? 'M9 5v14m6-14v14' : 'M8 5l11 7-11 7z');
  }
}

function animate(now: number) {
  requested = 0;
  player.tick(previousTime ? Math.min(42, now - previousTime) : 0);
  previousTime = now;
  refresh();
}

function refresh() {
  paint();
  if (player.active && !requested) requested = requestAnimationFrame(animate);
  if (!player.active) previousTime = 0;
}

function select(module: Module) {
  current = module;
  player.reset(modules[current].steps.length - 1);
  player.duration = modules[current].duration;
  player.pace = modules[current].pace;
  timeline.max = String(player.last);
  element('module-name').textContent = modules[current].name;
  element('model-note').textContent = modules[current].note;
  const hidden = modules[current].hiddenBases;
  element('legend').hidden = hidden === 'all';
  element('thymine').hidden = hidden === 'T';
  element('uracil').hidden = hidden === 'U';
  element('lab').dataset.module = current;
  for (const tab of tabs) {
    if (tab.dataset.module === current) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  // Ein Übungsabschnitt ersetzt Schritttext und Wiedergabe durch eigene Eingaben.
  const practice = modules[current].practice;
  const panel = element('practice');
  panel.hidden = !practice;
  panel.innerHTML = '';
  document.querySelector<HTMLElement>('.lesson')!.hidden = Boolean(practice);
  document.querySelector<HTMLElement>('.controls')!.hidden = Boolean(practice);
  exercise = practice ? practice({
    panel,
    draw: svg => { scene.innerHTML = svg; },
    labels: () => labels.checked,
    progress: (done, total) => { element('progress-label').textContent = `Schritt ${done} von ${total}`; },
  }) : null;
  scenePosition = description = -1;
  refresh();
}
for (const tab of tabs) tab.addEventListener('click', () => {
  finishIntro();
  if (current !== tab.dataset.module) select(tab.dataset.module as Module);
});
play.addEventListener('click', () => { finishIntro(); player.toggle(); refresh(); });
next.addEventListener('click', () => { finishIntro(); player.next(); refresh(); });
previous.addEventListener('click', () => { finishIntro(); player.previous(); refresh(); });
element('reset').addEventListener('click', () => { finishIntro(); player.reset(); refresh(); });
timeline.addEventListener('input', () => { finishIntro(); player.jump(Number(timeline.value)); refresh(); });
labels.addEventListener('change', () => { scenePosition = -1; drawIntro(); exercise?.redraw(); refresh(); });
skip.addEventListener('click', finishIntro);
element('intro-replay').hidden = !topic.intro;
element('intro-replay').addEventListener('click', startIntro);
const auto = element<HTMLInputElement>('auto');
player.auto = auto.checked;
auto.addEventListener('change', () => { player.auto = auto.checked; refresh(); });
element<HTMLSelectElement>('speed').addEventListener('change', event => { player.speed = Number((event.target as HTMLSelectElement).value); });
motion.addEventListener('change', () => { player.reducedMotion = motion.matches; refresh(); });

function setExpanded(expanded: boolean) {
  document.body.classList.toggle('expanded', expanded);
  const action = expanded ? 'Großansicht schließen' : 'Großansicht öffnen';
  fullscreen.setAttribute('aria-label', action);
  fullscreen.title = action;
  fullscreen.querySelector('span')!.textContent = expanded ? 'Großansicht schließen' : 'Großansicht';
}
fullscreen.addEventListener('click', async () => {
  if (document.body.classList.contains('expanded')) {
    setExpanded(false);
    if (document.fullscreenElement) await document.exitFullscreen();
    return;
  }
  setExpanded(true);
  try { await document.documentElement.requestFullscreen?.(); } catch { /* CSS fills the available viewport. */ }
});
document.addEventListener('fullscreenchange', () => setExpanded(Boolean(document.fullscreenElement)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('expanded') && !document.fullscreenElement) setExpanded(false);
  if (exercise || (event.target as HTMLElement).closest('button, input, select') || event.altKey || event.ctrlKey || event.metaKey) return;
  if (intro && ['Escape', 'Enter', ' ', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
    finishIntro();
    event.preventDefault();
    return;
  }
  if (event.key === 'ArrowLeft') player.previous();
  else if (event.key === 'ArrowRight') player.next();
  else if (event.code === 'Space') {
    if (player.auto) player.toggle();
    else player.next();
  }
  else return;
  event.preventDefault();
  refresh();
});
select(current);
// Bei reduzierter Bewegung startet die Einführung nicht von selbst.
if (topic.intro && !motion.matches) startIntro();
}
