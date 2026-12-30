import type { AminoAcid, Base, DnaBase } from './biology';
import { dnaComplement } from './biology';

export type Point = readonly [number, number];
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const move = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const n = (value: number) => Math.round(value * 100) / 100;
export const group = (body: string, x = 0, y = 0, scale = 1, opacity = 1) =>
  opacity > 0 ? `<g transform="translate(${n(x)} ${n(y)}) scale(${scale})" opacity="${n(opacity)}">${body}</g>` : '';
export const path = (d: string, attributes = '') => `<path d="${d}" ${attributes}/>`;
export const stroke = (d: string, color: string, width: number, extra = '', cap = 'round') =>
  path(d, `fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="round" ${extra}`);
export const line = (points: readonly Point[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join(' ');
export const text = (value: string, x: number, y: number, kind = 'label', anchor = 'middle') =>
  `<text class="${kind}" x="${n(x)}" y="${n(y)}" text-anchor="${anchor}">${value}</text>`;
export const arrow = (points: readonly Point[], color = '#2e2e2e', width = 2.2) =>
  stroke(line(points), color, width, 'marker-end="url(#arrow)"');
export function leader(value: string, x: number, y: number, toX: number, toY: number, anchor = 'middle') {
  const startX = anchor === 'start' ? x - 5 : anchor === 'end' ? x + 5 : x;
  const startY = toY < y - 22 ? y - 20 : y + 6;
  return stroke(line([[startX, startY], [startX, (startY + toY) / 2], [toX, toY]]), '#6f6f6f', 1.3)
    + `<circle cx="${n(toX)}" cy="${n(toY)}" r="2.4" fill="#6f6f6f"/>` + text(value, x, y, 'label', anchor);
}

/** Länge einer Base vom Rückgrat bis zur Paarungslinie. Gepaarte Rückgrate liegen 2 × BASE auseinander. */
export const BASE = 28;
/** Lage der Aminosäure über der Anticodon-Wurzel einer beladenen tRNA. */
export const AMINO_Y = -148;
const HALF = 7.5;

export const baseColors: Record<Base, readonly [string, string]> = {
  A: ['#f5937c', '#d8453a'],
  T: ['#62b98b', '#2d8a5b'],
  U: ['#c6e39f', '#7cb556'],
  G: ['#78cff3', '#1f9fd8'],
  C: ['#fed98d', '#e6a81f'],
};
// Formsignale: Rundung (A) passt in eine runde Aussparung (T, U), Spitze (G) in eine Kerbe (C).
const ends: Record<Base, string> = {
  A: `V${BASE} A${HALF} ${HALF} 0 0 0 ${HALF} ${BASE}`,
  T: `V${BASE} A${HALF} ${HALF} 0 0 1 ${HALF} ${BASE}`,
  U: `V${BASE} A${HALF} ${HALF} 0 0 1 ${HALF} ${BASE}`,
  G: `V${BASE} L0 ${BASE + 8} L${HALF} ${BASE}`,
  C: `V${BASE} L0 ${BASE - 8} L${HALF} ${BASE}`,
};

const linear = (id: string, from: string, to: string, x2 = '0%', y2 = '100%') =>
  `<linearGradient id="${id}" x1="0%" y1="0%" x2="${x2}" y2="${y2}"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
export const defs = '<defs>'
  + linear('ribo', '#c3daee', '#5d8dbb', '60%', '100%')
  + linear('lobe', '#ffffff', '#d6e7f5', '100%', '0%')
  + linear('enzyme', '#f8e6c9', '#e9c690')
  + linear('pore', '#cdbbe5', '#8e77ba')
  + '<radialGradient id="small" cx="50%" cy="42%" r="62%"><stop stop-color="#ffffff"/><stop offset=".5" stop-color="#dcf0fc"/><stop offset="1" stop-color="#98cdee"/></radialGradient>'
  + '<radialGradient id="nucleus" cx="32%" cy="45%" r="78%"><stop stop-color="#f7f3fc"/><stop offset=".68" stop-color="#e7ddf3"/><stop offset="1" stop-color="#cbb7e2"/></radialGradient>'
  + '<marker id="arrow" markerWidth="10" markerHeight="10" refX="7" refY="5" orient="auto" markerUnits="userSpaceOnUse"><path d="M1 1L8 5L1 9Z" fill="#2e2e2e"/></marker></defs>';

export function baseTile(base: Base, x: number, y: number, direction = 1, scale = 1, letters = true) {
  const [fill, outline] = baseColors[base];
  return group(path(`M-${HALF} -3 ${ends[base]} V-3 Z`, `transform="scale(1 ${direction})" fill="${fill}" stroke="${outline}" stroke-width="1.3" stroke-linejoin="round"`)
    + (letters ? text(base, 0, direction * BASE * .45 + 4.5, 'base-letter') : ''), x, y, scale);
}

/** Phosphat (orange) und Ribose (violett) eines freien Nukleotids. Beim Einbau gehen sie im Rückgrat auf. */
export const sugarPhosphate = () => stroke('M-14 -18L-5 -11', '#8f8f8f', 1.6)
  + '<circle cx="-16" cy="-20" r="5" fill="#fcc987" stroke="#e0963a" stroke-width="1.2"/>'
  + path('M0 -16L6.7 -11.2L4.1 -3.3H-4.1L-6.7 -11.2Z', 'fill="#a98bd0" stroke="#6f55a3" stroke-width="1.2" stroke-linejoin="round"');
export function nucleotide(base: Base, x: number, y: number, opacity: number, letters: boolean, scale = 1) {
  return group(baseTile(base, 0, 0, 1, 1, letters) + sugarPhosphate(), x, y, scale, opacity);
}

const bands = {
  coding: ['#857f93', '#c9b7e0'],
  template: ['#857f93', '#c5daee'],
  rna: ['#3d2c78', '#7d64bb'],
  fresh: ['#a8501c', '#f2a35e'],
} as const;
export type Band = keyof typeof bands;
/** `cap` = 'butt' lässt Teilstücke nahtlos aneinander anschließen. */
export function backbone(d: string, kind: Band, width: number, cap = 'round') {
  const [outline, fill] = bands[kind];
  return stroke(d, outline, width + 2.6, '', cap)
    + stroke(d, fill, width, '', cap)
    + stroke(d, '#fff', Math.max(1, width * .22), 'stroke-opacity=".35"', cap);
}
/** `reach` verlängert das Rückgrat über die letzte Base hinaus, ohne eine weitere Base zu zeichnen. */
export function strand(bases: readonly Base[], points: readonly Point[], kind: Band, direction = 1, scale = 1, letters = true, smooth = false, reach?: Point) {
  if (!points.length) return '';
  const first: Point = [points[0][0] - 16 * scale, points[0][1]];
  const course = reach ? [...points, reach] : points;
  const end = course[course.length - 1];
  const last: Point = [end[0] + 16 * scale, end[1]];
  const full = [first, ...course, last];
  const d = smooth ? full.slice(1).reduce((curve, p, i) => {
    const previous = full[i];
    const midpoint = n((previous[0] + p[0]) / 2);
    return curve + ` C${midpoint} ${n(previous[1])} ${midpoint} ${n(p[1])} ${n(p[0])} ${n(p[1])}`;
  }, line([first])) : line(full);
  return points.map(([x, y], i) => baseTile(bases[i], x, y, direction, scale, letters)).join('')
    + backbone(d, kind, 9 * scale);
}

/** Doppelhelix als verdrilltes Band mit hellblauer Rück- und lavendelfarbener Vorderseite. */
export function helix(coding: readonly DnaBase[], width: number, radius: number) {
  const segments = 144;
  const angle = (i: number) => Math.PI * (.3 + 4 * i / segments);
  const xyz = (i: number, side: number): Point => [width * i / segments, side * radius * Math.cos(angle(i))];
  const ribbons = (front: boolean) => [1, -1].map(side => {
    let runs = '';
    let points: Point[] = [];
    for (let i = 0; i <= segments; i += 1) {
      const visible = (side * Math.sin(angle(i)) >= 0) === front;
      if (visible) points.push(xyz(i, side));
      if (points.length && (!visible || i === segments)) {
        if (!visible) points.push(xyz(i, side));
        runs += stroke(line(points), '#857f93', 13) + stroke(line(points), front ? '#c9b7e0' : '#c5daee', 10);
        points = [];
      }
    }
    return runs;
  }).join('');
  const opposite = dnaComplement(coding);
  const pairs = coding.map((base, j) => {
    const i = segments * (j + .5) / coding.length;
    const [x, y] = xyz(i, 1);
    const bar = (b: DnaBase, from: number, to: number) => {
      const [fill, outline] = baseColors[b];
      return stroke(line([[x, from], [x, to]]), outline, 9, 'stroke-linecap="butt"') + stroke(line([[x, from], [x, to]]), fill, 6.4, 'stroke-linecap="butt"');
    };
    return bar(base, y, y > 0 ? 1.5 : -1.5) + bar(opposite[j], y > 0 ? -1.5 : 1.5, -y);
  }).join('');
  return ribbons(false) + pairs + ribbons(true);
}

/** Geschlossene, weich gewellte Kontur um eine Ellipse (Catmull-Rom als kubische Bézierkurven). */
function blob(rx: number, ry: number, wave: (angle: number) => number, count = 36) {
  const points = Array.from({ length: count }, (_, k): Point => {
    const angle = 2 * Math.PI * k / count;
    const r = wave(angle);
    return [rx * r * Math.cos(angle), ry * r * Math.sin(angle)];
  });
  const at = (k: number) => points[(k + count) % count];
  let d = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let k = 0; k < count; k += 1) {
    const [p0, p1, p2, p3] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)} ${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)} ${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])} ${n(p2[1])}`;
  }
  return d + 'Z';
}
const polymeraseOutline = blob(112, 88, a => 1 + .075 * Math.sin(5 * a + .6) + .045 * Math.sin(9 * a + 1.9) + .03 * Math.cos(3 * a));
/** RNA-Polymerase als durchscheinendes, globuläres Protein aus mehreren Domänen. Sandfarben, damit sie sich vom blauen Ribosom abhebt. */
export const polymerase = () => path(polymeraseOutline, 'fill="url(#enzyme)" fill-opacity=".82" stroke="#c39258" stroke-width="2"')
  + stroke('M-62 -70C-40 -40 -44 -8 -70 14M30 -78C18 -46 36 -20 70 -16M-20 72C-6 44 22 40 44 62', '#c39258', 1.6, 'stroke-opacity=".45"')
  + stroke('M-84 -26C-74 -52 -48 -68 -18 -70', '#fff7ea', 4, 'stroke-opacity=".6"');

const helicaseOutline = blob(44, 60, a => 1 + .06 * Math.sin(6 * a + .3) + .04 * Math.sin(3 * a + 1.2) - .2 * Math.max(0, -Math.cos(a)) ** 6);
/** Helicase als rosafarbenes Protein mit Kerbe zur geöffneten Seite. Ursprung: Mitte. */
export const helicase = () => path(helicaseOutline, 'fill="#f7d3df" fill-opacity=".85" stroke="#b9607f" stroke-width="2"')
  + stroke('M-6 -44C10 -24 10 24 -6 44M16 -40C28 -18 28 18 16 40', '#b9607f', 1.5, 'stroke-opacity=".4"')
  + stroke('M4 -50C18 -46 28 -36 34 -22', '#fff5f8', 3.5, 'stroke-opacity=".7"');
const primaseOutline = blob(26, 22, a => 1 + .09 * Math.sin(4 * a + .6) + .05 * Math.sin(7 * a + 1.5));
/** Primase als kleines grünes Protein. Ursprung: Mitte. */
export const primase = () => path(primaseOutline, 'fill="#d4ebb5" fill-opacity=".9" stroke="#6a9a3a" stroke-width="2"')
  + stroke('M-13 -6C-6 -14 5 -15 13 -8', '#f6fbee', 3, 'stroke-opacity=".75"');
const topoOutline = blob(40, 46, a => 1 + .07 * Math.sin(3 * a + .9) + .05 * Math.sin(6 * a + .2));
/** Topoisomerase als graublaues Protein, das den Doppelstrang vor der Gabel umgreift. Ursprung: Mitte. */
export const topoisomerase = () => path(topoOutline, 'fill="#d5dbe8" fill-opacity=".8" stroke="#67769a" stroke-width="2"')
  + stroke('M-22 -22C-10 -34 10 -34 24 -22', '#f4f6fb', 3.5, 'stroke-opacity=".75"');
const ligaseOutline = blob(30, 25, a => 1 + .08 * Math.sin(5 * a + 1) + .05 * Math.sin(8 * a + .4));
/** Ligase als kleines türkisfarbenes Protein. Ursprung: Mitte. */
export const ligase = () => path(ligaseOutline, 'fill="#c4e8e1" fill-opacity=".88" stroke="#3f9488" stroke-width="2"')
  + stroke('M-16 -6C-8 -16 6 -17 16 -8', '#f2fbf9', 3, 'stroke-opacity=".75"');

const dome = 'M-230 -4C-246 -112 -194 -238 0 -238C194 -238 246 -112 230 -4C150 6 -150 6 -230 -4Z';
/** Große Untereinheit als Glocke mit drei fächerförmig geneigten Kammern. Ursprung: Mitte der Unterkante. */
export const largeRibosome = () => `<clipPath id="dome"><path d="${dome}"/></clipPath>`
  + path(dome, 'fill="url(#ribo)" stroke="#55799b" stroke-width="2"')
  + `<g clip-path="url(#dome)">${[[-165, -24, 168], [0, 0, 214], [165, 24, 168]].map(([x, tilt, height]) =>
    `<rect x="${x - 36}" y="${-12 - height}" width="72" height="${height}" rx="36" fill="url(#lobe)" opacity=".34" transform="rotate(${tilt} ${x} -12)"/>`).join('')}</g>`;
/** Kleine Untereinheit als kräftiges Kissen mit eingezogener Unterseite. Ursprung: Mitte. */
export const smallRibosome = () => path('M-200 -22C-204 -38 -160 -36 -110 -32C-40 -27 40 -27 110 -32C160 -36 204 -38 200 -22C206 22 186 46 146 44C96 41 48 28 0 28C-48 28 -96 41 -146 44C-186 46 -206 22 -200 -22Z',
  'fill="url(#small)" stroke="#6aa6cc" stroke-width="2"');

const spokes = (cx: number, cy: number, r: number, count: number) => Array.from({ length: count }, (_, k) => {
  const a = 2 * Math.PI * k / count;
  return `M${n(cx + Math.cos(a) * r * .38)} ${n(cy + Math.sin(a) * r * .38)}L${n(cx + Math.cos(a) * r * .72)} ${n(cy + Math.sin(a) * r * .72)}`;
}).join('');
/** tRNA als Kleeblatt mit Sprossen. Ursprung: Unterkante der Anticodon-Schleife, das Anticodon hängt nach unten. */
export function trna(anticodon: string, scale = 1, letters = true) {
  const blue = '#4a5fb0';
  const rung = '#6c6c6c';
  const loop = '#eef1fb';
  const shape = path('M-8 -36C-30 -36 -42 -18 -42 0H42C42 -18 30 -36 8 -36', `fill="${loop}" stroke="${blue}" stroke-width="3"`)
    + stroke('M-22 -8L-17 -13M22 -8L17 -13M0 -22V-15', rung, 2.4)
    + stroke('M-8 -44H8M-8 -52H8M-8 -60H8M-18 -66V-82M-26 -66V-82M-34 -66V-82M18 -66V-82M26 -66V-82M34 -66V-82M-8 -90H8M-8 -98H8M-8 -106H8M-8 -114H8', rung, 3, 'stroke-linecap="butt"')
    + `<circle cx="-53" cy="-74" r="13.5" fill="${loop}" stroke="${blue}" stroke-width="3"/><circle cx="53" cy="-74" r="13.5" fill="${loop}" stroke="${blue}" stroke-width="3"/>`
    + stroke(spokes(-53, -74, 13.5, 8) + spokes(53, -74, 13.5, 8), rung, 2)
    + stroke('M8 -126V-82H40M40 -66H8V-36M-8 -36V-66H-40M-40 -82H-8V-118', blue, 3)
    + '<circle cx="8" cy="-131" r="5" fill="#b9bcc2" stroke="#7d8088" stroke-width="1.2"/>';
  return group([...anticodon].map((base, i) => baseTile(base as Base, (i - 1) * 30, 0, 1, 1, letters)).join('') + shape, 0, 0, scale);
}

const aminoShapes: Partial<Record<AminoAcid, string>> = {
  Met: '<ellipse rx="21" ry="15" fill="#fcd46e" stroke="#d9a11d"',
  Ala: '<path d="M-18 0L-9 -15.6H9L18 0L9 15.6H-9Z" fill="#cdb0e6" stroke="#8a5bb0"',
  Phe: '<rect x="-20" y="-14" width="40" height="28" rx="9" fill="#f6a58f" stroke="#cf5236"',
  Glu: '<circle r="16" fill="#a8d0ea" stroke="#4f93bf"',
};
export function amino(acid: AminoAcid, x: number, y: number, letters = true, scale = 1) {
  const shape = aminoShapes[acid] ?? '<path d="M0 -17C12 -17 16 -4 10 8C6 16 -6 16 -10 8C-16 -4 -12 -17 0 -17Z" fill="#d8bc98" stroke="#9a7a52"';
  return group(`${shape} stroke-width="1.6"/>`
    + (letters ? text(acid, 0, 4.5, 'acid-letter') : ''), x, y, scale);
}
/** Leuchtender Saum, der eine gerade geknüpfte Peptidbindung hervorhebt. */
export const bondGlow = (from: Point, to: Point, extra = '') =>
  `<g ${extra}>${stroke(line([from, to]), '#ffb703', 20, 'stroke-opacity=".35"') + stroke(line([from, to]), '#ffe066', 11)}</g>`;
/** Kleiner Lichtstern in der Mitte einer neuen Peptidbindung. */
export function spark([x, y]: Point, extra = '') {
  const rays = Array.from({ length: 8 }, (_, k) => {
    const a = Math.PI * k / 4;
    const r = k % 2 ? 7 : 13;
    return `M${n(x + Math.cos(a) * 3)} ${n(y + Math.sin(a) * 3)}L${n(x + Math.cos(a) * r)} ${n(y + Math.sin(a) * r)}`;
  }).join('');
  return `<g ${extra}>${stroke(rays, '#f59f00', 4.2) + stroke(rays, '#fff3bf', 1.8)}</g>`;
}
export function peptide(acids: readonly AminoAcid[], points: readonly Point[], letters = true, scale = 1, glow?: string) {
  return (glow ?? '') + (points.length > 1 ? stroke(line(points), '#8e9096', 3.5) : '')
    + points.map(([x, y], i) => amino(acids[i], x, y, letters, scale)).join('');
}
export const nucleus = () => path('M-34 -35H430C522 -35 567 33 560 112C552 196 511 228 528 305C545 368 500 447 431 485H-34Z',
  'fill="url(#nucleus)" stroke="#b8a3d8" stroke-width="12"')
  + stroke('M430 -35C522 -35 567 33 560 112C552 196 511 228 528 305C545 368 500 447 431 485', '#f3eefb', 3.5);
export const pore = () => path('M-18 -26C-3 -32 18 -28 23 -20L19 -11H-17ZM-18 25C-3 31 18 27 23 19L19 10H-17Z',
  'fill="url(#pore)" stroke="#7f68a8" stroke-width="2"')
  + stroke('M-18 -11H20M-18 10H20', '#fff', 4);
const releaseOutline = blob(30, 58, a => 1 + .07 * Math.sin(4 * a + .4) + .05 * Math.sin(7 * a + 2.1) - .12 * Math.max(0, Math.sin(a)) ** 3);
/** Freisetzungsfaktor als Protein in Größe einer tRNA, gezeichnet wie die RNA-Polymerase. Ursprung: Unterkante. */
export const releaseFactor = () => group(path(releaseOutline, 'fill="#f0d5a8" stroke="#b9874f" stroke-width="2"')
  + stroke('M-18 -26C-4 -18 8 -22 20 -34M-14 22C0 12 10 16 18 6', '#b9874f', 1.4, 'stroke-opacity=".45"')
  + stroke('M-20 -40C-16 -52 -6 -58 4 -58', '#fff7ea', 3.5, 'stroke-opacity=".6"'), 0, -56);
