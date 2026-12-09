import { Player } from './player';
import { renderScene } from './scenes';
import { modules, type Module } from './steps';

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
let current: Module = 'overview';
const player = new Player(modules[current].steps.length - 1, motion.matches);
player.duration = modules[current].duration;
let scenePosition = -1;
let description = -1;
let requested = 0;
let previousTime = 0;

function paint() {
  const position = player.position;
  if (position !== scenePosition) {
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
  timeline.max = String(player.last);
  element('module-name').textContent = modules[current].name;
  element('model-note').textContent = modules[current].note;
  element('legend').hidden = current === 'overview';
  element('thymine').hidden = current === 'translation';
  element('lab').dataset.module = current;
  for (const tab of tabs) {
    if (tab.dataset.module === current) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  scenePosition = description = -1;
  refresh();
}
for (const tab of tabs) tab.addEventListener('click', () => {
  if (current !== tab.dataset.module) select(tab.dataset.module as Module);
});
play.addEventListener('click', () => { player.toggle(); refresh(); });
next.addEventListener('click', () => { player.next(); refresh(); });
previous.addEventListener('click', () => { player.previous(); refresh(); });
element('reset').addEventListener('click', () => { player.reset(); refresh(); });
timeline.addEventListener('input', () => { player.jump(Number(timeline.value)); refresh(); });
labels.addEventListener('change', () => { scenePosition = -1; refresh(); });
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
  if ((event.target as HTMLElement).closest('button, input, select') || event.altKey || event.ctrlKey || event.metaKey) return;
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
