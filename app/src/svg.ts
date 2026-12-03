import type { AminoAcid, Base, DnaBase } from './biology';
import { dnaComplement } from './biology';

export type Point = readonly [number, number];
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const move = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const n = (value: number) => Math.round(value * 100) / 100;
export const group = (body: string, x = 0, y = 0, scale = 1, opacity = 1) =>
  opacity > 0 ? `<g transform="translate(${n(x)} ${n(y)}) scale(${scale})" opacity="${n(opacity)}">${body}</g>` : '';
export const path = (d: string, attributes = '') => `<path d="${d}" ${attributes}/>`;
export const stroke = (d: string, color: string, width: number, extra = '') =>
  path(d, `fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}`);
export const line = (points: readonly Point[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join(' ');
export const text = (value: string, x: number, y: number, kind = 'label', anchor = 'middle') =>
  `<text class="${kind}" x="${n(x)}" y="${n(y)}" text-anchor="${anchor}">${value}</text>`;
export const arrow = (points: readonly Point[], color = '#5c6e7c', width = 2) =>
  stroke(line(points), color, width, 'marker-end="url(#arrow)"');
export function leader(value: string, x: number, y: number, toX: number, toY: number, anchor = 'middle') {
  const startX = anchor === 'start' ? x - 5 : anchor === 'end' ? x + 5 : x;
  const startY = toY < y - 22 ? y - 20 : y + 6;
  return stroke(line([[startX, startY], [startX, (startY + toY) / 2], [toX, toY]]), '#80919c', 1.4)
    + `<circle cx="${toX}" cy="${toY}" r="2.4" fill="#80919c"/>` + text(value, x, y, 'label', anchor);
}

const colors = {
  A: ['#ffbda9', '#ec9179'], T: ['#a4ddba', '#6db88a'], G: ['#ade3f5', '#71bfdc'],
  C: ['#ffedab', '#efc561'], U: ['#e7efb0', '#bed17e'], dna: ['#c5afd9', '#9279af'],
  rna: ['#b2d8d0', '#649c91'], enzyme: ['#f5d9b2', '#e3b787'],
  ribo: ['#d3eaf5', '#93bed6'], small: ['#b2d5e7', '#72a9c7'], trna: ['#849bd7', '#526bb0'],
  nucleus: ['#f0eef9', '#e8e4f4'], pore: ['#c5b7df', '#8c7eb2'],
  Met: ['#f8b8ba', '#e38992'], Ala: ['#f8d49f', '#dfac66'],
  Phe: ['#ddc1ed', '#ba95d2'], Glu: ['#a9d8bd', '#73ad92'],
};
export const defs = '<defs>' + Object.entries(colors).map(([id, [light, dark]]) =>
  `<linearGradient id="${id}" x1="0%" y1="0%" x2="75%" y2="100%"><stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>`).join('')
  + '<marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto" markerUnits="userSpaceOnUse"><path d="M1 1L6 4L1 7" fill="none" stroke="#647889" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>';

const tips: Record<Base, string> = {
  A: 'V18 H6 C6 25 -6 25 -6 18 H-12',
  T: 'V22 H6 C6 15 -6 15 -6 22 H-12',
  U: 'V22 H6 C6 15 -6 15 -6 22 H-12',
  G: 'V17 H7 L0 24 L-7 17 H-12',
  C: 'V22 H7 L0 15 L-7 22 H-12',
};
export function baseTile(base: Base, x: number, y: number, direction = 1, scale = 1, letters = true) {
  return group(path(`M-12 0 H12 ${tips[base]} Z`, `transform="scale(1 ${direction})" fill="url(#${base})" stroke="#46424f" stroke-opacity=".27" stroke-width=".85" stroke-linejoin="round"`)
    + (letters ? text(base, 0, direction * 11 + 4, 'base-letter') : ''), x, y, scale);
}

export function nucleotide(base: Base, x: number, y: number, opacity: number, letters: boolean) {
  return group(stroke('M-16 -10L0 -5', '#74a59c', 4)
    + '<circle cx="-19" cy="-11" r="5" fill="#b9dcd4" stroke="#608e84"/>'
    + path('M-8 -8L0 -13L8 -8L5 0H-5Z', 'fill="url(#rna)" stroke="#648c86"')
    + baseTile(base, 0, 0, 1, 1, letters), x, y, 1, opacity);
}

function backbone(d: string, kind: 'dna' | 'rna', width: number) {
  return stroke(d, kind === 'dna' ? '#705987' : '#396d67', width + 2)
    + stroke(d, kind === 'dna' ? '#a58cbe' : '#78ad9f', width)
    + stroke(d, '#fff', Math.max(1, width * .19), 'stroke-opacity=".28"');
}
export function strand(bases: readonly Base[], points: readonly Point[], kind: 'dna' | 'rna', direction = 1, scale = 1, letters = true, smooth = false) {
  if (!points.length) return '';
  const first: Point = [points[0][0] - 15 * scale, points[0][1]];
  const end = points[points.length - 1];
  const last: Point = [end[0] + 15 * scale, end[1]];
  const full = [first, ...points, last];
  const d = smooth ? full.slice(1).reduce((curve, p, i) => {
    const previous = full[i];
    const midpoint = n((previous[0] + p[0]) / 2);
    return curve + ` C${midpoint} ${n(previous[1])} ${midpoint} ${n(p[1])} ${n(p[0])} ${n(p[1])}`;
  }, line([first])) : line(full);
  return points.map(([x, y], i) => baseTile(bases[i], x, y, direction, scale, letters)).join('')
    + backbone(d, kind, 6 * scale);
}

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
        runs += stroke(line(points), front ? '#705987' : '#8e7c9f', front ? 11 : 9)
          + stroke(line(points), front ? 'url(#dna)' : '#b6a4c7', front ? 8 : 6);
        points = [];
      }
    }
    return runs;
  }).join('');
  const opposite = dnaComplement(coding);
  const pairs = coding.map((base, j) => {
    const i = segments * (j + .5) / coding.length;
    const [x, y] = xyz(i, 1);
    return stroke(line([[x, y], [x, 0]]), colors[base][1], 6)
      + stroke(line([[x, 0], [x, -y]]), colors[opposite[j]][1], 6);
  }).join('');
  return ribbons(false) + pairs + ribbons(true);
}

export const polymerase = () => path('M-108 -1C-112 -41 -74 -79 -35 -77C-12 -94 43 -81 57 -62C87 -63 112 -34 108 -6C122 23 89 58 57 58C35 80 0 75 -22 67C-57 83 -92 57 -92 34C-112 28 -119 14 -108 -1Z',
  'fill="url(#enzyme)" stroke="#af7952" stroke-width="2"')
  + stroke('M-93 -19C-80 -49 -55 -63 -31 -61C-13 -76 24 -71 41 -60', '#fff1db', 4, 'stroke-opacity=".62"');

export const largeRibosome = () => path('M-131 6C-153 -19 -141 -55 -118 -66C-123 -102 -84 -137 -49 -129C-23 -160 26 -160 49 -138C78 -144 110 -121 111 -94C144 -78 154 -45 133 -18C148 6 118 26 92 19C69 34 46 14 26 14C8 14 -9 29 -28 23C-53 16 -62 12 -84 22C-103 29 -124 23 -131 6Z',
  'fill="url(#ribo)" stroke="#5d8ba6" stroke-width="2')
  + stroke('M-114 -40C-109 -57 -98 -65 -97 -76C-95 -100 -72 -120 -51 -116M-30 -130C-8 -144 21 -143 35 -131', '#edfaff', 4, 'stroke-opacity=".65"');
export const smallRibosome = () => path('M-138 -14C-146 -31 -120 -39 -96 -33C-56 -24 -34 -35 -3 -32C21 -34 43 -23 77 -29C109 -35 141 -29 139 -10C141 3 127 14 112 19C85 25 76 41 54 44C22 49 12 38 -9 39C-41 47 -52 37 -73 31C-102 34 -132 18 -138 -14Z',
  'fill="url(#small)" stroke="#53809c" stroke-width="2"')
  + stroke('M-124 -23C-100 -30 -80 -20 -56 -22M-34 -23C-12 -27 13 -25 28 -23', '#dbf0fa', 3, 'stroke-opacity=".7"');

export function trna(anticodon: string, scale = 1, letters = true) {
  const shape = path('M-8 -77Q0 -88 8 -77L9 -56Q13 -49 22 -61Q37 -72 48 -59Q57 -46 41 -36Q30 -31 17 -38Q14 -27 23 -17Q27 -10 20 1H-20Q-27 -10 -23 -17Q-14 -27 -17 -38Q-30 -31 -41 -36Q-57 -46 -48 -59Q-37 -72 -22 -61Q-13 -49 -9 -56Z',
    'fill="url(#trna)" stroke="#3b528e" stroke-width="1.8"')
    + stroke('M-34 -56Q-27 -59 -21 -53M-5 -74L-4 -57', '#c4d2f3', 2.5);
  return group(shape + [...anticodon].map((base, i) => baseTile(base as Base, (i - 1) * 29, 0, 1, .77, letters)).join('')
    + stroke('M-35 0H35', '#526bb0', 5), 0, 0, scale);
}

export function amino(acid: AminoAcid, x: number, y: number, letters = true) {
  const fill = acid in colors ? `url(#${acid})` : '#e8c9a8';
  return group(path('M-22 -3Q-23 -16 -11 -19Q1 -24 13 -17Q25 -12 23 2Q24 14 11 19Q-1 24 -13 17Q-24 13 -22 -3Z',
    `fill="${fill}" stroke="#735b6a" stroke-opacity=".65" stroke-width="1.4"`)
    + stroke('M-15 -9Q-11 -15 -3 -15', '#fff', 2.5, 'stroke-opacity=".53"')
    + (letters ? text(acid, 0, 5, 'acid-letter') : ''), x, y);
}
export function peptide(acids: readonly AminoAcid[], points: readonly Point[], letters = true) {
  return (points.length > 1 ? stroke(line(points), '#806879', 5) : '')
    + points.map(([x, y], i) => amino(acids[i], x, y, letters)).join('');
}
export const nucleus = () => path('M-34 -35H430C522 -35 567 33 560 112C552 196 511 228 528 305C545 368 500 447 431 485H-34Z',
  'fill="url(#nucleus)" stroke="#c5b9da" stroke-width="11"')
  + stroke('M430 -35C522 -35 567 33 560 112C552 196 511 228 528 305C545 368 500 447 431 485', '#f8f5fe', 3.5);
export const pore = () => path('M-18 -26C-3 -32 18 -28 23 -20L19 -11H-17ZM-18 25C-3 31 18 27 23 19L19 10H-17Z',
  'fill="url(#pore)" stroke="#8c7eab" stroke-width="2"')
  + stroke('M-18 -11H20M-18 10H20', '#fff', 4);
export const releaseFactor = () => path('M-25 -50Q-12 -66 -1 -48Q11 -69 27 -54Q40 -47 23 -32L9 -22V-4Q0 6 -9 -4V-24Q-36 -27 -25 -50Z',
  'fill="#eacfa4" stroke="#af8352" stroke-width="2"');
