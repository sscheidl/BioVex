// Einführung: eine Kamerafahrt von der Mundschleimhaut in eine Zelle, auf den Zellkern,
// in eine Kernpore und durch sie hindurch ins Kernplasma. Jede Ebene hat ihr eigenes
// Koordinatensystem (1120 × 430). Ebene k+1 liegt in Ebene k am Punkt TARGET[k] und ist
// dort um RATIO[k] verkleinert. Die Kamera zoomt logarithmisch, darum wirkt die Fahrt
// gleichmäßig, und die Ebenen passen an den Übergängen ohne Sprung aufeinander.
import { coding } from './biology';
import { helix, leader, path, stroke, text, type Point } from './svg';

const n = (value: number) => Math.round(value * 100) / 100;
const clamp = (amount: number) => Math.min(1, Math.max(0, amount));
const smooth = (amount: number) => amount * amount * (3 - 2 * amount);
const phase = (amount: number, from: number, to: number) => smooth(clamp((amount - from) / (to - from)));
const CENTER: Point = [560, 215];

/** Reproduzierbarer Zufall, damit jede Wiedergabe gleich aussieht. */
function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

/** Polygon mit abgerundeten Ecken. */
function rounded(points: readonly Point[], radius: number) {
  const count = points.length;
  let d = '';
  for (let k = 0; k < count; k += 1) {
    const [before, corner, after] = [points[(k + count - 1) % count], points[k], points[(k + 1) % count]];
    const toward = (target: Point): Point => {
      const [dx, dy] = [target[0] - corner[0], target[1] - corner[1]];
      const length = Math.hypot(dx, dy);
      const r = Math.min(radius, length * .42);
      return [corner[0] + dx / length * r, corner[1] + dy / length * r];
    };
    const [start, end] = [toward(before), toward(after)];
    d += `${k ? 'L' : 'M'}${n(start[0])} ${n(start[1])}Q${n(corner[0])} ${n(corner[1])} ${n(end[0])} ${n(end[1])}`;
  }
  return d + 'Z';
}

/** Weiche Kurve durch Punkte (Catmull-Rom). */
function curve(points: readonly Point[]) {
  let d = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let k = 0; k < points.length - 1; k += 1) {
    const [p0, p1, p2, p3] = [points[Math.max(0, k - 1)], points[k], points[k + 1], points[Math.min(points.length - 1, k + 2)]];
    d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)} ${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)} ${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])} ${n(p2[1])}`;
  }
  return d;
}

/** Zufällige, gewundene Fäden, etwa Chromatin. */
function threads(seed: number, count: number, area: (r: () => number) => Point, step: number, length: number) {
  const r = random(seed);
  return Array.from({ length: count }, () => {
    let [x, y] = area(r);
    let heading = r() * Math.PI * 2;
    const points: Point[] = [[x, y]];
    for (let k = 0; k < length; k += 1) {
      heading += (r() - .5) * 2.2;
      x += Math.cos(heading) * step;
      y += Math.sin(heading) * step;
      points.push([x, y]);
    }
    return curve(points);
  });
}

/** Viele kleine Punkte als ein einziger Pfad (runde Linienenden der Länge 0). */
const dots = (points: readonly Point[], radius: number, color: string, extra = '') =>
  path(points.map(([x, y]) => `M${n(x)} ${n(y)}h0`).join(''), `stroke="${color}" stroke-width="${radius * 2}" stroke-linecap="round" ${extra}`);

const gradients = '<defs>'
  + '<radialGradient id="in-cell" cx="50%" cy="46%" r="60%"><stop stop-color="#fde6e2"/><stop offset=".7" stop-color="#f6c6c3"/><stop offset="1" stop-color="#eaa9ab"/></radialGradient>'
  + '<radialGradient id="in-nuc" cx="40%" cy="36%" r="66%"><stop stop-color="#d2bff0"/><stop offset=".6" stop-color="#a587d6"/><stop offset="1" stop-color="#7b5db2"/></radialGradient>'
  + '<radialGradient id="in-nucleolus" cx="40%" cy="38%" r="65%"><stop stop-color="#9273c4"/><stop offset="1" stop-color="#5f4392"/></radialGradient>'
  + '<radialGradient id="in-inside" cx="44%" cy="40%" r="62%"><stop stop-color="#f1e9f9"/><stop offset=".72" stop-color="#ddcff0"/><stop offset="1" stop-color="#bea8e0"/></radialGradient>'
  + '<radialGradient id="in-surface" gradientUnits="userSpaceOnUse" cx="-140" cy="665" r="2900"><stop stop-color="#f0e8f9"/><stop offset=".45" stop-color="#e2d6f3"/><stop offset="1" stop-color="#c4b0e2"/></radialGradient>'
  + '<radialGradient id="in-plasma" gradientUnits="userSpaceOnUse" cx="156" cy="199" r="480"><stop stop-color="#f7f3fc"/><stop offset=".68" stop-color="#e7ddf3"/><stop offset="1" stop-color="#cbb7e2"/></radialGradient>'
  + '<radialGradient id="in-channel" cx="50%" cy="50%" r="50%"><stop offset=".72" stop-color="#4b3a78" stop-opacity="0"/><stop offset="1" stop-color="#4b3a78" stop-opacity=".75"/></radialGradient>'
  + '<linearGradient id="in-golgi" x1="0" x2="1"><stop stop-color="#f8be6a"/><stop offset="1" stop-color="#ec9532"/></linearGradient>'
  + '</defs>';

// ------------------------------------------------------------ Ebene 0: Gewebe

interface Cell { points: Point[]; center: Point; nucleus: readonly [number, number]; }
const TARGET_CELL: Point = [612, 232];
const CELL_SIZE: Point = [140, 72];

function cellPoints([cx, cy]: Point, [w, h]: Point, r: () => number): Point[] {
  const j = (size: number) => (r() - .5) * .1 * size;
  const [x0, x1, y0, y1] = [cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2];
  return [[x0 + j(w) * .4, cy + j(h)], [x0 + .2 * w + j(w), y0 + j(h) * .5], [x1 - .2 * w + j(w), y0 + j(h) * .5],
    [x1 + j(w) * .4, cy + j(h)], [x1 - .2 * w + j(w), y1 + j(h) * .5], [x0 + .2 * w + j(w), y1 + j(h) * .5]];
}

/** Mehrschichtiges Plattenepithel: unten hohe Basalzellen, nach oben immer flachere Zellen. */
const tissue: readonly Cell[] = (() => {
  const r = random(7);
  const rows: readonly [number, number, number, number][] = [
    [344, 402, 36, 46], [272, 340, 104, 128], [196, 268, 0, 0], [138, 192, 160, 190], [96, 134, 190, 230], [64, 92, 230, 270], [40, 60, 260, 320],
  ];
  const cells: Cell[] = [];
  const gap = 3;
  rows.forEach(([y0, y1, narrow, wide], row) => {
    const cy = (y0 + y1) / 2;
    const h = y1 - y0;
    const widths: number[] = [];
    if (row === 2) {
      // In dieser Reihe liegt die Zelle, in die die Kamera fliegt.
      let x = TARGET_CELL[0] - CELL_SIZE[0] / 2;
      while (x > -180) { const w = 128 + r() * 24; widths.unshift(w); x -= w; }
      const start = x;
      widths.push(CELL_SIZE[0]);
      x = TARGET_CELL[0] + CELL_SIZE[0] / 2;
      while (x < 1300) { const w = 128 + r() * 24; widths.push(w); x += w; }
      let left = start;
      for (const w of widths) {
        const center: Point = [left + w / 2, cy];
        const target = Math.abs(center[0] - TARGET_CELL[0]) < 1;
        cells.push({ points: cellPoints(target ? TARGET_CELL : center, target ? CELL_SIZE : [w - gap, h - gap], target ? random(41) : r), center: target ? TARGET_CELL : center, nucleus: [h * .17, h * .17] });
        left += w;
      }
      return;
    }
    let left = -r() * wide - 60;
    while (left < 1300) {
      const w = narrow + r() * (wide - narrow);
      const center: Point = [left + w / 2, cy + (r() - .5) * 3];
      const nucleus: readonly [number, number] = row === 0 ? [w * .28, h * .26] : row >= 4 ? [Math.min(w * .08, 16), h * .26] : [h * .17, h * .17];
      cells.push({ points: cellPoints(center, [w - gap, h - gap], r), center, nucleus });
      left += w;
    }
  });
  return cells;
})();

function tissueMarkup() {
  const r = random(3);
  const fibers = threads(11, 26, rr => [rr() * 1200 - 40, 410 + rr() * 40], 26, 5)
    .map(d => stroke(d, '#aeb8dc', 2.2, 'stroke-opacity=".7"')).join('');
  return '<rect x="-200" y="-200" width="1520" height="830" fill="#e39a9f"/>'
    + '<rect x="-200" y="-200" width="1520" height="236" fill="#fdf2ee"/>'
    + '<rect x="-200" y="404" width="1520" height="240" fill="#d3d9ef"/>' + fibers
    + stroke('M-200 405H1320', '#b6bfe0', 3)
    + tissue.map(({ points, center: [x, y], nucleus: [rx, ry] }) => {
      const tilt = n((r() - .5) * 16);
      return path(rounded(points, 9), 'fill="url(#in-cell)" stroke="#d88a8f" stroke-width="1"')
        + stroke(`M${n(points[0][0] + 3)} ${n(points[0][1] - 1)}L${n(points[1][0])} ${n(points[1][1] + 2)}L${n(points[2][0])} ${n(points[2][1] + 2)}`, '#fff', 1.4, 'stroke-opacity=".5"')
        + `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" transform="rotate(${tilt} ${n(x)} ${n(y)})" fill="url(#in-nuc)" stroke="#6f52a3" stroke-width=".7"/>`
        + `<ellipse cx="${n(x - rx * .3)}" cy="${n(y - ry * .38)}" rx="${n(rx * .32)}" ry="${n(ry * .2)}" fill="#fff" opacity=".45"/>`;
    }).join('');
}

// ------------------------------------------------------------ Ebene 1: eine Zelle

const ZOOM_CELL = 6;
const NUCLEUS_CELL = CELL_SIZE[1] * .17 * ZOOM_CELL;
const toCell = ([x, y]: Point): Point => [CENTER[0] + (x - TARGET_CELL[0]) * ZOOM_CELL, CENTER[1] + (y - TARGET_CELL[1]) * ZOOM_CELL];

function cellMarkup(labels: string) {
  const target = tissue.find(cell => cell.center === TARGET_CELL)!;
  const outline = target.points.map(toCell);
  const [cx, cy] = CENTER;
  const rings = [.84, .7, .56].map(scale => rounded(outline.map(([x, y]): Point => [cx + (x - cx) * scale, cy + (y - cy) * scale * .96]), 60))
    .map((d, k) => stroke(d, '#fff', 4 - k, 'stroke-opacity=".28"') + stroke(d, '#e4a0a5', 2, 'stroke-opacity=".22" transform="translate(0 5)"')).join('');
  const r = random(19);
  const spots = Array.from({ length: 150 }, (): Point => {
    const angle = r() * Math.PI * 2;
    const radius = NUCLEUS_CELL + 26 + r() * 300;
    return [cx + Math.cos(angle) * radius * 1.25, cy + Math.sin(angle) * radius * .55];
  });
  const granules = dots(spots.filter((_, k) => k % 2), 2.6, '#fff', 'opacity=".5"') + dots(spots.filter((_, k) => !(k % 2)), 2, '#e7a2a7', 'opacity=".5"');
  const blotches = Array.from({ length: 34 }, () => {
    const angle = r() * Math.PI * 2;
    const radius = Math.sqrt(r()) * (NUCLEUS_CELL - 10);
    return `<ellipse cx="${n(cx + Math.cos(angle) * radius)}" cy="${n(cy + Math.sin(angle) * radius)}" rx="${n(3 + r() * 5)}" ry="${n(2 + r() * 4)}" fill="#6c4ea3" opacity=".3"/>`;
  }).join('');
  const edge: Point = [outline[3][0] + (outline[4][0] - outline[3][0]) * .45, outline[3][1] + (outline[4][1] - outline[3][1]) * .45];
  return `<use href="#in-tissue" transform="translate(${CENTER[0]} ${CENTER[1]}) scale(${ZOOM_CELL}) translate(${-TARGET_CELL[0]} ${-TARGET_CELL[1]})"/>`
    + rings + granules
    + `<circle cx="${cx}" cy="${cy}" r="${n(NUCLEUS_CELL + 24)}" fill="#fde7e3" opacity=".65"/>`
    + `<circle cx="${cx}" cy="${cy}" r="${n(NUCLEUS_CELL)}" fill="url(#in-nuc)" stroke="#6f52a3" stroke-width="2.4"/>`
    + blotches
    + `<circle cx="${cx - 8}" cy="${cy + 4}" r="18" fill="url(#in-nucleolus)" opacity=".85"/>`
    + stroke(`M${cx - 52} ${cy - 30}A60 60 0 0 1 ${cx - 12} ${cy - 60}`, '#fff', 5, 'stroke-opacity=".55"')
    + `<g data-labels="1" class="${labels}">`
    + leader('Zellkern', 700, 342, cx + 46, cy + 56, 'start')
    + leader('Zellplasma', 300, 96, 360, 168)
    + leader('Zellmembran', 1092, 404, edge[0] - 2, edge[1], 'end')
    + '</g>';
}

// ------------------------------------------------------------ Ebene 2: Zellkern

const NUCLEUS = 175;
const ZOOM_NUCLEUS = NUCLEUS / NUCLEUS_CELL;
const FACE_PORE = 6;
const TARGET_PORE: Point = [602, 188];

/** Kernporen auf der sichtbaren Oberfläche des Kerns. Zum Rand hin werden sie perspektivisch schmaler. */
const facePores: readonly Point[] = (() => {
  const r = random(23);
  const pores: Point[] = [];
  for (let row = -7; row <= 7; row += 1) {
    for (let column = -7; column <= 7; column += 1) {
      const exact = row === 0 && column === 0;
      const x = TARGET_PORE[0] + column * 31 + (row % 2) * 15 + (exact ? 0 : (r() - .5) * 14);
      const y = TARGET_PORE[1] + row * 28 + (exact ? 0 : (r() - .5) * 12);
      if (Math.hypot(x - CENTER[0], y - CENTER[1]) < NUCLEUS - 16) pores.push([x, y]);
    }
  }
  return pores;
})();

function facePore([x, y]: Point) {
  const [dx, dy] = [x - CENTER[0], y - CENTER[1]];
  const squash = Math.sqrt(Math.max(.12, 1 - (Math.hypot(dx, dy) / NUCLEUS) ** 2));
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(angle)}) scale(${n(squash)} 1)">`
    + `<circle r="${FACE_PORE}" fill="#c6b5e6" stroke="#7c62ae" stroke-width=".9"/><circle r="2.3" fill="#56408a"/></g>`;
}

function band(radius: number, from: number, to: number, seed: number): Point[] {
  const points: Point[] = [];
  for (let angle = from; angle <= to + 1e-6; angle += 7) {
    const a = angle * Math.PI / 180;
    const r = radius + 6 * Math.sin(a * 5 + seed) + 4 * Math.sin(a * 9 + seed * 2);
    points.push([CENTER[0] + Math.cos(a) * r, CENTER[1] + Math.sin(a) * r]);
  }
  return points;
}

function nucleusMarkup(labels: string) {
  const [cx, cy] = CENTER;
  const r = random(29);
  const er: Point[][] = [];
  [205, 238, 272, 306, 342, 380, 420].forEach((radius, k) => {
    let angle = 96 + r() * 14;
    while (angle < 258) {
      const end = Math.min(264, angle + 46 + r() * 50);
      er.push(band(radius, angle, end, k * 1.7));
      angle = end + 7 + r() * 9;
    }
  });
  const ribosomeDots: Point[] = [];
  const sheets = er.map(points => {
    const d = curve(points);
    for (let k = 1; k < points.length; k += 1) {
      const [[x0, y0], [x1, y1]] = [points[k - 1], points[k]];
      const length = Math.hypot(x1 - x0, y1 - y0);
      const [nx, ny] = [-(y1 - y0) / length, (x1 - x0) / length];
      for (let s = 0; s < length; s += 9) {
        for (const side of [-1, 1]) {
          if (r() < .25) continue;
          const t = s / length;
          ribosomeDots.push([x0 + (x1 - x0) * t + nx * side * 9.6, y0 + (y1 - y0) * t + ny * side * 9.6]);
        }
      }
    }
    return stroke(d, '#5f97c8', 17) + stroke(d, '#9ccaee', 13) + stroke(d, '#d2eafb', 3, 'transform="translate(-1 -2)"');
  }).join('');
  const connectors = [148, 214].map(angle => {
    const a = angle * Math.PI / 180;
    const d = `M${n(cx + Math.cos(a) * (NUCLEUS + 4))} ${n(cy + Math.sin(a) * (NUCLEUS + 4))}L${n(cx + Math.cos(a) * 206)} ${n(cy + Math.sin(a) * 206)}`;
    return stroke(d, '#5f97c8', 17) + stroke(d, '#9ccaee', 13);
  }).join('');
  const golgi = [0, 1, 2, 3, 4].map(k => {
    const radius = 236 + k * 17;
    const spread = 24 - k * 1.5;
    const points = Array.from({ length: 9 }, (_, i): Point => {
      const a = (180 - spread + i * spread / 4) * Math.PI / 180;
      return [1190 + Math.cos(a) * radius, 215 + Math.sin(a) * radius];
    });
    const d = curve(points);
    const [first, last] = [points[0], points[points.length - 1]];
    return stroke(d, '#cf7d25', 13) + stroke(d, 'url(#in-golgi)', 9.5)
      + [first, last].map(([x, y], side) => `<circle cx="${n(x + (side ? 6 : 6))}" cy="${n(y + (side ? 14 : -14))}" r="${n(6 + k % 2 * 2)}" fill="#f5b257" stroke="#cf7d25" stroke-width="1.5"/>`).join('');
  }).join('');
  const free = Array.from({ length: 110 }, (): Point => {
    let x = 0;
    let y = 0;
    do { x = -300 + r() * 1720; y = -260 + r() * 950; } while (Math.hypot(x - cx, y - cy) < NUCLEUS + 18);
    return [x, y];
  });
  const chromatin = threads(31, 30, rr => {
    const a = rr() * Math.PI * 2;
    const radius = Math.sqrt(rr()) * (NUCLEUS - 40);
    return [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius];
  }, 16, 6).map(d => stroke(d, '#9c83c9', 1.8, 'stroke-opacity=".45"')).join('');
  const blotches = Array.from({ length: 22 }, () => {
    const a = r() * Math.PI * 2;
    const radius = Math.sqrt(r()) * 32;
    return `<circle cx="${n(cx - 19 + Math.cos(a) * radius)}" cy="${n(cy + 10 + Math.sin(a) * radius)}" r="${n(3 + r() * 5)}" fill="#4e357f" opacity=".35"/>`;
  }).join('');
  const rimPores = Array.from({ length: 16 }, (_, k) => {
    const a = (k / 16 + .02) * Math.PI * 2;
    const [x, y] = [cx + Math.cos(a) * NUCLEUS, cy + Math.sin(a) * NUCLEUS];
    return `<circle cx="${n(x)}" cy="${n(y)}" r="8" fill="#8f75c2" stroke="#6a509c" stroke-width="1.2"/><circle cx="${n(x)}" cy="${n(y)}" r="3.2" fill="#4c3780"/>`;
  }).join('');
  const marked = ribosomeDots.reduce((best, dot) => Math.hypot(dot[0] - 215, dot[1] - 118) < Math.hypot(best[0] - 215, best[1] - 118) ? dot : best);
  return '<rect x="-700" y="-500" width="2520" height="1430" fill="#fce8e2"/>'
    + golgi + dots(free, 2.5, '#49418f', 'opacity=".75"')
    + connectors + sheets + dots(ribosomeDots, 2.5, '#3b3486')
    + `<circle cx="${cx}" cy="${cy}" r="${NUCLEUS}" fill="url(#in-inside)"/>`
    + chromatin
    + `<circle cx="${cx - 19}" cy="${cy + 10}" r="44" fill="url(#in-nucleolus)" opacity=".7"/>` + blotches
    + facePores.map(facePore).join('')
    + `<circle cx="${cx}" cy="${cy}" r="${NUCLEUS}" fill="none" stroke="#a089cc" stroke-width="11"/>`
    + `<circle cx="${cx}" cy="${cy}" r="${NUCLEUS}" fill="none" stroke="#efe8f8" stroke-width="3"/>`
    + rimPores
    + `<g data-labels="2" class="${labels}">`
    + leader('Kernhülle', 860, 96, cx + 128, cy - 120, 'start')
    + leader('Kernpore', 860, 372, cx + 90, cy + 66, 'start')
    + leader('Ribosomen', 120, 40, n(marked[0]), n(marked[1]), 'start')
    + '</g>';
}

// ------------------------------------------------------------ Ebene 3: Kernpore

const PORE = 100;
const ZOOM_PORE = PORE / FACE_PORE;
const CHANNEL = 30;
const ZOOM_CHANNEL = 22;

/** Kernporenkomplex in Aufsicht mit achtzähliger Symmetrie. */
function poreComplex(hole: boolean) {
  const ring = (outer: number, inner: number) => `M${outer} 0A${outer} ${outer} 0 1 0 ${-outer} 0A${outer} ${outer} 0 1 0 ${outer} 0Z`
    + `M${inner} 0A${inner} ${inner} 0 1 1 ${-inner} 0A${inner} ${inner} 0 1 1 ${inner} 0Z`;
  const eight = (draw: (angle: number) => string) => Array.from({ length: 8 }, (_, k) => draw(k * 45 + 22.5)).join('');
  const filaments = eight(angle => {
    const a = angle * Math.PI / 180;
    const bend = (k: number) => (k % 2 ? 1 : -1) * 18;
    const points: Point[] = [[82, 0], [118, bend(angle / 45 | 0) * .6], [150, -bend(angle / 45 | 0) * .4], [178, bend(angle / 45 | 0) * .5]];
    const d = curve(points.map(([x, y]): Point => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]));
    return stroke(d, '#8f77c0', 13) + stroke(d, '#bba5e2', 9) + stroke(d, '#e2d6f6', 2.5, 'transform="translate(-1 -1)"');
  });
  return filaments
    + path(ring(PORE, CHANNEL), 'fill="#ece4f8" stroke="#a993d4" stroke-width="2.5" fill-rule="evenodd"')
    + path(ring(62, CHANNEL), 'fill="#7a64ab" fill-rule="evenodd"')
    + eight(angle => `<rect x="${CHANNEL + 2}" y="-7" width="27" height="14" rx="7" fill="#a891d6" transform="rotate(${angle + 22.5})"/>`)
    + eight(angle => `<circle cx="91" r="10" fill="#f6f2fc" stroke="#c9b9e7" stroke-width="1.5" transform="rotate(${angle + 22.5})"/>`)
    + eight(angle => `<ellipse cx="76" rx="15" ry="22" fill="#9a83c8" stroke="#6f57a2" stroke-width="2" transform="rotate(${angle})"/>`
      + `<ellipse cx="72" cy="-6" rx="6" ry="9" fill="#fff" opacity=".35" transform="rotate(${angle})"/>`)
    + (hole ? '' : `<circle r="${CHANNEL}" fill="#4b3a78"/>`)
    + `<circle r="${CHANNEL}" fill="url(#in-channel)"/>`
    + `<circle r="${CHANNEL}" fill="none" stroke="#4b3a78" stroke-width="3"/>`;
}

function poreMarkup(inside: string) {
  const [cx, cy] = CENTER;
  const neighbours = facePores.filter(point => point !== facePores.find(p => p[0] === TARGET_PORE[0] && p[1] === TARGET_PORE[1]))
    .map(([x, y]): Point => [cx + (x - TARGET_PORE[0]) * ZOOM_PORE, cy + (y - TARGET_PORE[1]) * ZOOM_PORE])
    .filter(([x, y]) => x > -900 && x < 2020 && y > -700 && y < 1130);
  const texture = threads(37, 46, r => [-700 + r() * 2520, -500 + r() * 1430], 60, 6)
    .map(d => stroke(d, '#b29fd8', 7, 'stroke-opacity=".28"')).join('');
  const hole = `M${cx + CHANNEL} ${cy}A${CHANNEL} ${CHANNEL} 0 1 0 ${cx - CHANNEL} ${cy}A${CHANNEL} ${CHANNEL} 0 1 0 ${cx + CHANNEL} ${cy}Z`;
  return `<g transform="translate(${cx} ${cy}) scale(${1 / ZOOM_CHANNEL}) translate(${-cx} ${-cy})">${inside}</g>`
    + `<g data-surface="1"><path d="M-900 -700H2020V1130H-900Z${hole}" fill="url(#in-surface)" fill-rule="evenodd"/>`
    + `<g clip-path="url(#in-hole-clip)">${texture}</g>`
    + `<defs><g id="in-pore">${poreComplex(false)}</g></defs>`
    + neighbours.map(([x, y]) => `<use href="#in-pore" x="${n(x)}" y="${n(y)}"/>`).join('')
    + `<g transform="translate(${cx} ${cy})">${poreComplex(true)}</g></g>`
    + `<clipPath id="in-hole-clip"><path d="M-900 -700H2020V1130H-900Z${hole}" clip-rule="evenodd"/></clipPath>`;
}

// ------------------------------------------------------------ Ebene 4: Kernplasma

function plasmaMarkup(labels: string) {
  const chromatin = threads(43, 60, r => [-400 + r() * 1920, -300 + r() * 1030], 24, 9);
  return '<rect x="-900" y="-700" width="2920" height="1830" fill="url(#in-plasma)"/>'
    + chromatin.map((d, k) => stroke(d, k % 3 ? '#b8a3dc' : '#a38ad0', k % 3 ? 4 : 6, 'stroke-opacity=".5"')).join('')
    + `<circle cx="930" cy="330" r="112" fill="url(#in-nucleolus)" opacity=".55"/>`
    + `<g transform="translate(91 178)">${helix(coding, 309, 44)}</g>`
    + `<g data-labels="4" class="${labels}">${leader('DNA', 92, 270, 122, 214)}</g>`;
}

// ------------------------------------------------------------ Kamera

/** Lage der nächsten Ebene in der aktuellen Ebene und ihr Maßstab. */
const TARGET: readonly Point[] = [TARGET_CELL, CENTER, TARGET_PORE, CENTER];
const RATIO = [ZOOM_CELL, ZOOM_NUCLEUS, ZOOM_PORE, ZOOM_CHANNEL];
/** Logarithmische Zoomtiefe, an der jede Station im Bild steht (Ebene 4 liegt in Ebene 3). */
export const STOPS = RATIO.reduce<number[]>((stops, ratio) => [...stops, stops[stops.length - 1] + Math.log(ratio)], [0]);
const LEVELS = 4;

/** Zeitplan in Sekunden bei Tempo 1×: [Zeitpunkt, Station]. Zwischen zwei Einträgen gleitet die Kamera. */
const SCHEDULE: readonly [number, number][] = [[0, 0], [2.4, 0], [6, 1], [8.4, 1], [10.6, 2], [13.2, 2], [16.8, 3], [18.6, 3], [22, 4], [25, 4]];
const FADE = 1.3;
export const INTRO_LENGTH = SCHEDULE[SCHEDULE.length - 1][0] + FADE;

export const CAPTIONS: readonly [string, string][] = [
  ['Mundschleimhaut', 'Viele Schichten von Zellen kleiden die Wange innen aus.'],
  ['Eine Zelle der Mundschleimhaut', 'In ihrer Mitte liegt der Zellkern.'],
  ['Zellkern', 'Seine Hülle ist von vielen Kernporen durchbrochen.'],
  ['Kernpore', 'Durch die Kernporen gelangen Stoffe in den Zellkern und wieder hinaus.'],
  ['Kernplasma', 'Im Zellkern liegt die DNA. Sie trägt die Erbinformation.'],
];

/** Zoomtiefe zur Zeit `time`. Bei reduzierter Bewegung springt die Kamera von Station zu Station. */
export function depth(time: number, reduced = false) {
  let k = 0;
  while (k < SCHEDULE.length - 2 && time >= SCHEDULE[k + 1][0]) k += 1;
  const [[t0, from], [t1, to]] = [SCHEDULE[k], SCHEDULE[k + 1]];
  const amount = smooth(clamp((time - t0) / (t1 - t0)));
  if (reduced) return STOPS[amount < .5 ? from : to];
  return STOPS[from] + (STOPS[to] - STOPS[from]) * amount;
}

export interface Layer { scale: number; x: number; y: number; opacity: number; }

/** Lage aller Ebenen auf dem Bildschirm für die Zoomtiefe `lambda`. Unsichtbare Ebenen sind `null`. */
export function camera(lambda: number): (Layer | null)[] {
  let level = 0;
  while (level < LEVELS - 1 && STOPS[level + 1] <= lambda + 1e-9) level += 1;
  const progress = clamp((lambda - STOPS[level]) / (STOPS[level + 1] - STOPS[level]));
  const scale = Math.exp(lambda - STOPS[level]);
  // Das Ziel wandert auf gerader Linie zur Bildmitte, während die Kamera zoomt.
  const toward = phase(progress, 0, .6);
  const target = TARGET[level];
  const focus: Point = [target[0] - (1 - toward) * (target[0] - CENTER[0]) / scale, target[1] - (1 - toward) * (target[1] - CENTER[1]) / scale];
  const layers: { scale: number; x: number; y: number }[] = [];
  layers[level] = { scale, x: CENTER[0] - scale * focus[0], y: CENTER[1] - scale * focus[1] };
  for (let j = level + 1; j < LEVELS; j += 1) {
    const above = layers[j - 1];
    layers[j] = { scale: above.scale / RATIO[j - 1], x: above.x + above.scale * (TARGET[j - 1][0] - CENTER[0] / RATIO[j - 1]), y: above.y + above.scale * (TARGET[j - 1][1] - CENTER[1] / RATIO[j - 1]) };
  }
  for (let j = level - 1; j >= 0; j -= 1) {
    const below = layers[j + 1];
    layers[j] = { scale: below.scale * RATIO[j], x: below.x + below.scale * (CENTER[0] - RATIO[j] * TARGET[j][0]), y: below.y + below.scale * (CENTER[1] - RATIO[j] * TARGET[j][1]) };
  }
  const fadeIn = (j: number) => j === 0 ? 1 : phase(lambda, STOPS[j] - .6, STOPS[j] - .05);
  return layers.map((layer, j) => {
    const opacity = fadeIn(j);
    const covered = j + 1 < LEVELS && fadeIn(j + 1) >= 1;
    return opacity > 0 && !covered ? { ...layer, opacity } : null;
  });
}

export interface IntroFrame {
  layers: (Layer | null)[];
  /** Die Porenoberfläche verschwindet, sobald der Kanal das ganze Bild füllt. */
  surface: boolean;
  captions: number[];
  labels: number[];
  /** Deckkraft der ganzen Einführung über dem Überblick. */
  opacity: number;
}

export function introFrame(time: number, reduced = false): IntroFrame {
  const lambda = depth(time, reduced);
  const layers = camera(lambda);
  const pore = layers[3];
  const near = (stop: number, width: number) => clamp(1 - Math.abs(lambda - STOPS[stop]) / width);
  return {
    layers,
    surface: !pore || pore.scale * CHANNEL < 640,
    captions: CAPTIONS.map((_, k) => near(k, .32) * (1 - phase(time, INTRO_LENGTH - FADE - .9, INTRO_LENGTH - FADE))),
    labels: CAPTIONS.map((_, k) => near(k, .22)),
    opacity: 1 - phase(time, INTRO_LENGTH - FADE, INTRO_LENGTH),
  };
}

/** Statisches SVG der Einführung. Pro Bild ändern sich nur Transformationen und Deckkraft. */
export function introMarkup() {
  const hidden = 'intro-labels';
  const captions = CAPTIONS.map(([title, detail], k) => `<g data-caption="${k}" opacity="0">`
    + text(title, 28, 380, 'intro-title', 'start') + text(detail, 28, 408, 'intro-detail', 'start') + '</g>').join('');
  const layers = [
    '<use href="#in-tissue"/>' + `<g data-labels="0" class="${hidden}">${text('Mundhöhle', 560, 26, 'label')}${text('Bindegewebe', 1092, 424, 'label', 'end')}</g>`,
    cellMarkup(hidden),
    nucleusMarkup(hidden),
    poreMarkup(plasmaMarkup(hidden)),
  ];
  return `<g id="intro">${gradients}<defs><g id="in-tissue">${tissueMarkup()}</g></defs><rect width="1120" height="430" fill="#fdf2ee"/>`
    + layers.map((body, k) => `<g data-level="${k}" style="display:none">${body}</g>`).join('')
    + `<g class="intro-captions">${captions}</g></g>`;
}
