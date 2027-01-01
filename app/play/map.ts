import { barriers, ribbon, yard, driftCircles, hills, mills, railSpots, pipe } from './coast';
import {
  buildings,
  dist,
  finds,
  land,
  landmarks,
  paints,
  pads,
  ramps,
  roads,
  trees,
  type Point,
} from './world';
import type { Drive } from './drive';

export function streetMap() {
  const map = document.createElement('canvas');
  map.width = 2300;
  map.height = 1120;
  const c = map.getContext('2d')!;
  c.fillStyle = '#113664';
  c.fillRect(0, 0, map.width, map.height);
  c.translate(1545, 560);
  for (const r of land) {
    c.fillStyle = '#1c5278';
    c.fillRect(r.x - r.w / 2 - 5, r.z - r.d / 2 - 5, r.w + 10, r.d + 10);
    c.fillStyle = '#283958';
    c.fillRect(r.x - r.w / 2, r.z - r.d / 2, r.w, r.d);
  }
  c.fillStyle = '#38555f';
  c.fillRect(-311, -310, 406, 105);
  c.fillStyle = '#635067';
  c.fillRect(-305, -205, 104, 415);
  c.fillStyle = '#615b76';
  c.fillRect(102, 210, 206, 96);
  for (const p of [...buildings, ...Object.values(landmarks)]) {
    c.fillStyle = '#14233e';
    c.fillRect(p.x - p.w / 2, p.z - p.d / 2, p.w, p.d);
    c.fillStyle = '#35486c';
    c.fillRect(p.x - p.w / 2 + 1, p.z - p.d / 2 + 1, p.w - 3, p.d - 3);
  }
  for (const t of trees) {
    c.fillStyle = '#41968b';
    c.beginPath();
    c.arc(t.x, t.z, 2.8, 0, 2 * Math.PI);
    c.fill();
  }
  for (const r of roads) {
    c.fillStyle = '#6d89ab';
    c.fillRect(r.x - r.w / 2, r.z - r.d / 2, r.w, r.d);
  }
  for (const r of hills) marker(c, r, r.r * 0.72, '#735f6a');
  for (const p of mills) marker(c, p, 6, '#fff');
  westDetail(c, false);
  for (const p of ramps) {
    c.fillStyle = '#ff8ca2';
    c.fillRect(p.x - 5, p.z - 7, 10, 14);
  }
  for (const p of pads) {
    c.fillStyle = '#57ebff';
    c.fillRect(p.x - 4, p.z - 4, 8, 8);
  }
  return map;
}
function westDetail(c: CanvasRenderingContext2D, flat: boolean) {
  c.save();
  c.beginPath();
  for (const p of ribbon) c.lineTo(p.x, p.z);
  c.closePath();
  c.strokeStyle = '#91aabe';
  c.lineWidth = 20;
  c.stroke();
  if (flat) {
    c.strokeStyle = '#34445f';
    c.lineWidth = 19;
    c.stroke();
    c.strokeStyle = '#ffdb8a';
    c.lineWidth = 0.3;
    c.setLineDash([6, 6]);
    c.stroke();
  }
  c.fillStyle = flat ? '#475064' : '#527295';
  c.fillRect(yard.x - yard.w / 2, yard.z - yard.d / 2, yard.w, yard.d);
  c.fillStyle = '#f8ebe2';
  for (const b of barriers) c.fillRect(b.x - b.w / 2, b.z - b.d / 2, Math.max(1.4, b.w), Math.max(1.4, b.d));
  for (const p of driftCircles) {
    for (const r of [18, 32]) {
      c.beginPath();
      c.arc(p.x, p.z, r, 0, 2 * Math.PI);
      c.strokeStyle = r === 18 ? '#ffbd4d' : '#ffffff';
      c.lineWidth = flat ? 0.48 : 3;
      c.stroke();
    }
  }
  c.fillStyle = '#d7896d';
  c.fillRect(pipe.x - pipe.w / 2, pipe.z - pipe.d / 2, pipe.w, pipe.d);
  c.fillStyle = '#ffae60';
  for (const p of railSpots) c.fillRect(p.x - 0.45, p.z - p.length / 2, 0.9, p.length);
  c.restore();
}
function marker(c: CanvasRenderingContext2D, p: Point, rad: number, color: string) {
  c.beginPath();
  c.arc(p.x, p.z, rad, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
  c.strokeStyle = '#0b1c37';
  c.lineWidth = rad * 0.32;
  c.stroke();
}
export function drawMap(
  canvas: HTMLCanvasElement,
  base: HTMLCanvasElement,
  g: Drive,
  mode: 'radar' | 'atlas' | 'flat',
) {
  const c = canvas.getContext('2d')!;
  const full = mode === 'atlas',
    flat = mode === 'flat',
    w = canvas.width,
    h = canvas.height;
  const scale = full
    ? Math.min(w / 2300, h / 1120)
    : flat
      ? Math.min(w / (g.driving ? 65 : 32), h / (g.driving ? 87 : 43))
      : w / 226;
  c.save();
  c.fillStyle = g.save.night ? '#0a2247' : '#113664';
  c.fillRect(0, 0, w, h);
  c.translate(w / 2, h * (flat ? 0.59 : 0.5));
  c.scale(scale, scale);
  if (!full) c.rotate(-g.heading);
  const origin = full ? { x: -395, z: 0 } : g;
  c.translate(-origin.x, -origin.z);
  c.drawImage(base, -1545, -560, 2300, 1120);
  if (full) {
    c.textAlign = 'center';
    c.font = 'bold 44px sans-serif';
    c.lineWidth = 8;
    c.strokeStyle = '#132b4c';
    c.fillStyle = '#edfaff';
    for (const [x, z, s] of [
      [-911, -295, 'WIND COAST'],
      [-949, 17, 'DRIFT YARD'],
      [-1267, 107, 'AIRFIELD'],
      [-1102, 310, 'SUNSET RIDGE'],
      [-181, -242, 'CEDARS'],
      [188, -260, 'PORT'],
      [-280, 45, 'DUNES'],
      [-93, -34, 'MEDINA'],
      [122, 56, 'CITY'],
      [210, 173, 'PARK'],
      [-162, 263, 'CINEMA'],
      [0, 371, 'PALM DRIVE'],
      [594, 154, 'MOON ISLAND'],
    ] as const) {
      c.strokeText(s, x, z);
      c.fillText(s, x, z);
    }
  }
  if (flat) overhead(c, g, (Math.hypot(w, h) * 0.64) / scale + 28);
  if (!g.driving) {
    if (flat) {
      c.save();
      c.translate(g.parked.x, g.parked.z);
      c.rotate(g.parked.heading);
      c.scale(0.67, 0.71);
      carTop(c, paints[g.save.paint]);
      c.restore();
    } else marker(c, g.parked, full ? 22 : 6, '#ff94d4');
  }
  const goal = g.destination;
  if (!g.race)
    finds.forEach((p, i) => {
      if (g.save.found.includes(i)) {
        if (full) marker(c, p, 8, '#70ffbb');
        return;
      }
      if (!full && dist(g, p) < 67) marker(c, p, flat ? 3 : 4.6, '#ffdc68');
    });
  if (goal) {
    let x = goal.x,
      z = goal.z;
    if (!full && !flat) {
      const t = Math.min(1, 100 / Math.max(0.1, dist(g, goal)));
      x = g.x + (x - g.x) * t;
      z = g.z + (z - g.z) * t;
    }
    c.beginPath();
    c.moveTo(g.x, g.z);
    c.lineTo(x, z);
    c.setLineDash([5, 6]);
    c.lineWidth = full ? 4 : flat ? 0.42 : 1.6;
    c.strokeStyle = '#fff59b';
    c.stroke();
    c.setLineDash([]);
    marker(c, { x, z }, full ? 19 : g.race ? 8 : flat ? 2.6 : 5, '#ffcf4e');
  }
  if (flat && !g.race) {
    finds.forEach((p, i) => {
      if (g.save.found.includes(i) || dist(g, p) > 89) return;
      c.save();
      c.translate(p.x, p.z);
      c.rotate(g.heading);
      marker(c, { x: 0, z: 0 }, 3.72, '#ffd651');
      c.textAlign = 'center';
      c.fillStyle = '#1c2551';
      c.font = 'bold 3px sans-serif';
      c.fillText(p.icon, 0, 1, 6);
      c.restore();
    });
  }
  c.translate(g.x, g.z);
  c.rotate(g.heading);
  if (flat && !g.driving) {
    c.scale(1 + g.y * 0.18, 1 + g.y * 0.18);
    if (g.onBoard) {
      c.fillStyle = '#ffb957';
      c.fillRect(-0.4, -1.6, 0.8, 3.2);
    }
    const stride = g.onBoard ? 0.64 : Math.sin(g.kick) * 0.56;
    for (const a of [-1, 1]) {
      c.fillStyle = 'white';
      c.fillRect(a * 0.27 - 0.19, a * stride - 0.27, 0.38, 0.54);
    }
    c.fillStyle = '#337ee0';
    c.fillRect(-0.84, -0.35, 1.68, 0.7);
    marker(c, { x: 0, z: 0 }, 0.51, '#95faff');
    c.fillStyle = '#e4efff';
    c.fillRect(-0.32, -0.82, 0.64, 0.31);
  } else if (flat) {
    c.scale(1 + g.y * 0.08, 1 + g.y * 0.08);
    if (g.save.night) {
      const beam = c.createLinearGradient(0, -3, 0, -21);
      beam.addColorStop(0, '#ffefa666');
      beam.addColorStop(1, '#ffefa600');
      c.fillStyle = beam;
      c.beginPath();
      c.moveTo(-1.5, -3);
      c.lineTo(-7, -21);
      c.lineTo(7, -21);
      c.lineTo(1.5, -3);
      c.fill();
    }
    carTop(c, paints[g.save.paint]);
    if (g.boosting) {
      c.fillStyle = '#8fffff';
      c.fillRect(-1, 3.21, 2, 3);
    }
  } else {
    const r = full ? 32 : 9;
    c.beginPath();
    c.moveTo(0, -r);
    c.lineTo(r * 0.76, r * 0.76);
    c.lineTo(0, r * 0.45);
    c.lineTo(-r * 0.76, r * 0.76);
    c.closePath();
    c.fillStyle = '#51eaff';
    c.fill();
    c.lineWidth = r * 0.19;
    c.strokeStyle = '#08254b';
    c.stroke();
  }
  c.restore();
}
// Draw near detail at screen resolution. The overview map stays small in memory.
function overhead(c: CanvasRenderingContext2D, g: Drive, range: number) {
  const close = (p: Point) => Math.abs(p.x - g.x) < range && Math.abs(p.z - g.z) < range;
  for (const r of roads) {
    const x = r.x - r.w / 2,
      z = r.z - r.d / 2;
    c.fillStyle = '#b2c6dd';
    c.fillRect(x - 0.24, z - 0.24, r.w + 0.48, r.d + 0.48);
    c.fillStyle = '#34445f';
    c.fillRect(x, z, r.w, r.d);
    c.beginPath();
    c.setLineDash([4, 5]);
    c.lineWidth = 0.24;
    c.strokeStyle = '#ffdb8a';
    c.moveTo(r.w > r.d ? x : r.x, r.w < r.d ? z : r.z);
    c.lineTo(r.w > r.d ? x + r.w : r.x, r.w < r.d ? z + r.d : r.z);
    c.stroke();
    c.setLineDash([]);
  }
  westDetail(c, true);
  for (const p of g.tracks) {
    if (g.clock - p.clock > 16 || !close(p)) continue;
    c.save();
    c.translate(p.x, p.z);
    c.rotate(p.heading);
    c.fillStyle = '#162033';
    for (const s of [-1, 1]) c.fillRect(s - 0.21, 0.41, 0.42, 2.15);
    c.restore();
  }
  for (const p of buildings) {
    if (!close(p)) continue;
    const x = p.x - p.w / 2,
      z = p.z - p.d / 2;
    c.fillStyle = '#05143077';
    c.fillRect(x + 1, z + 1, p.w + 1, p.d + 1);
    c.fillStyle = ['#7687b7', '#be877c', '#4f83af', '#bc9d96', '#6e75a5'][p.style];
    c.fillRect(x, z, p.w, p.d);
    c.fillStyle = '#20294655';
    c.fillRect(x + 0.74, z + 0.74, p.w - 1.48, p.d - 1.48);
    c.fillStyle = '#b8dfff';
    c.fillRect(x, z, p.w, 0.26);
    c.fillStyle = '#23365c';
    c.fillRect(x + 2, z + 2, p.w * 0.35, 5);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#6c91ae';
      c.fillRect(x + 2.5 + i * 1.7, z + 2.4, 1.4, 4.2);
      c.fillStyle = '#fcd8aa';
      c.fillRect(p.x - 6 + i * 3, z + p.d, 2, 0.39);
    }
    if (p.sign) {
      c.fillStyle = '#f7faff';
      c.textAlign = 'center';
      c.font = 'bold 3px sans-serif';
      c.fillText(p.sign, p.x, p.z + 3, p.w - 1);
    }
  }
  for (const t of trees) {
    if (!close(t)) continue;
    c.save();
    c.translate(t.x, t.z);
    c.fillStyle = '#041b3260';
    c.beginPath();
    c.arc(1, 1, 3.7, 0, Math.PI * 2);
    c.fill();
    c.rotate(t.h);
    for (let j = 0; j < 9; j++) {
      c.rotate(0.704);
      c.fillStyle = j % 2 ? '#47c7a1' : '#1e927b';
      c.beginPath();
      c.moveTo(-1, 0);
      c.lineTo(0, 3.98);
      c.lineTo(1, 1);
      c.lineTo(0, -1);
      c.fill();
    }
    c.restore();
  }
  if (g.save.night) {
    c.fillStyle = '#03103e68';
    c.fillRect(g.x - range, g.z - range, 2 * range, 2 * range);
  }
  for (const r of ramps) {
    c.fillStyle = '#ff789b';
    c.fillRect(r.x - 5, r.z - 7, 10, 14);
    c.fillStyle = '#263565';
    c.fillRect(r.x - 4, r.z - 7, 8, 14);
    for (let n = -6; n <= 6; n += 2) {
      c.fillStyle = '#ffc87c';
      c.fillRect(r.x - 4, r.z + n, 8, 0.5);
    }
  }
  for (const p of pads) {
    c.fillStyle = '#00dde8';
    c.fillRect(p.x - 3.2, p.z - 3.2, 6.4, 6.4);
    for (let n = -2; n <= 2; n += 2) {
      c.fillStyle = '#cdffff';
      c.fillRect(p.x - 3.2, p.z + n, 6.4, 0.68);
    }
  }
  for (const t of g.traffic) {
    if (!close(t)) continue;
    c.save();
    c.translate(t.x, t.z);
    c.rotate(t.heading);
    carTop(c, t.velocity > 0 ? '#ffb362' : '#e1e9fc');
    c.restore();
  }
}
function carTop(c: CanvasRenderingContext2D, color: string) {
  c.fillStyle = '#071331';
  c.fillRect(-1.95, -3.16, 3.9, 6.4);
  c.fillStyle = color;
  c.fillRect(-1.7, -3, 3.4, 6);
  c.fillStyle = '#1b2a5a';
  c.fillRect(-1.4, -1.9, 2.8, 1.3);
  c.fillRect(-1.4, 1.1, 2.8, 0.68);
  for (const s of [-1, 1]) {
    c.fillStyle = '#ff5376';
    c.fillRect(s * 1.1 - 0.5, 2.6, 1, 0.46);
    c.fillStyle = '#fffad6';
    c.fillRect(s * 1.1 - 0.5, -3, 1, 0.4);
    c.fillStyle = '#a8edff';
    c.fillRect(s * 0.38 - 0.1, -0.55, 0.2, 1.6);
  }
}
