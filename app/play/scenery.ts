import * as T from 'three';
import {
  crossings,
  driftCircles,
  hills,
  mills,
  pipe,
  pipeHeight,
  railSpots,
  ribbon,
  west,
  yard,
} from './coast';
import type { Batch } from './models';
import { seeded } from './world';

type Sign = (
  label: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  a?: number,
  alt?: boolean,
) => void;

export function buildCoast(scene: T.Scene, b: Batch, sign: Sign) {
  const box = b.box,
    rand = seeded(112);
  const white = 0xd8e0e1,
    yellow = 0xffbf47,
    slate = 0x23324c,
    blue = 0x53cfe8;
  for (const r of [west, ...crossings]) box(r.x, -2.5, r.z, r.w, 5, r.d, r === west ? 0x799577 : 0x7c869d);
  for (const { x, z } of crossings) {
    for (const s of [-1, 1]) {
      box(x, 0.72, z + 11 * s, 150, 0.38, 0.54, slate);
      box(x, 0.94, z + 11 * s, 150, 0.08, 0.54, blue, true);
      for (let i = -69; i < 70; i += 6) box(x + i, 0.45, z + 11 * s, 0.32, 1.1, 0.32, white);
      box(x, 4.3, z + 10 * s, 0.65, 9, 0.7, slate);
    }
    box(x, 8.6, z, 0.75, 3.2, 21, slate);
    sign('WIND COAST', x + 0.41, 8.6, z, 18, 3, Math.PI / 2);
    sign('BOUYA BAY', x - 0.41, 8.6, z, 18, 3, -Math.PI / 2);
  }
  // Tessellated road surface. Each vertex pair is perpendicular to the route's local tangent.
  function strip(path: number[], idx: number[], color: number) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(path, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const obj = new T.Mesh(geo, new T.MeshLambertMaterial({ color, side: T.DoubleSide }));
    obj.receiveShadow = true;
    scene.add(obj);
  }
  const n = ribbon.length;
  function offset(i: number, d: number) {
    const p = ribbon[i % n],
      a = ribbon[(i + n - 1) % n],
      q = ribbon[(i + 1) % n];
    const length = Math.hypot(q.x - a.x, q.z - a.z);
    return { x: p.x + (d * (q.z - a.z)) / length, z: p.z - (d * (q.x - a.x)) / length };
  }
  function lane(left: number, right: number, height: number, color: number, dotted = false) {
    const coords: number[] = [],
      tri: number[] = [];
    for (let i = 0; i <= n; i++) {
      for (const d of [left, right]) {
        const p = offset(i, d);
        coords.push(p.x, height, p.z);
      }
      const j = 2 * i;
      if (i < n && (!dotted || i % 2 === 0)) tri.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
    }
    strip(coords, tri, color);
  }
  lane(-11, 11, 0.024, 0x997864);
  lane(-10, 10, 0.061, 0x343e50);
  lane(-0.12, 0.12, 0.073, yellow, true);
  for (const s of [-1, 1]) {
    lane(9.35 * s, 9.61 * s, 0.075, white);
    for (let i = 1; i < n; i += 2) {
      const p = offset(i, s * 11.9);
      if (p.x > -718 || Math.abs(p.x + 951) < 18 || Math.abs(p.x + 1270) < 25) continue;
      box(p.x, 0.41, p.z, 0.18, 0.82, 0.17, white);
      box(p.x, 0.71, p.z, 0.19, 0.18, 0.18, s < 0 ? 0xff6253 : yellow, true);
    }
  }
  box(yard.x, 0.059, yard.z, yard.w, 0.021, yard.d, 0x434957);
  for (const { x, z } of driftCircles) {
    for (let i = 0; i < 76; i++) {
      const a = (Math.PI * i) / 38,
        s = Math.sin(a),
        c = Math.cos(a);
      for (const r of [18, 32])
        b.add('box', x + s * r, 0.084, z + c * r, r * 0.076, 0.012, 0.21, r === 18 ? yellow : white, 0, a);
      if (i % 4 === 0) {
        box(x + s * 16, 0.12, z + c * 16, 0.55, 0.12, 0.55, slate);
        b.add('cone', x + s * 16, 0.56, z + c * 16, 0.47, 0.89, 0.47, 0xff631b);
        b.add('pole', x + s * 16, 0.66, z + c * 16, 0.23, 0.12, 0.23, white);
      }
    }
    b.add('pole', x, 0.36, z, 7, 0.65, 7, slate);
    b.add('pole', x, 0.68, z, 7, 0.16, 7, yellow);
  }
  // Safety barriers leave openings at the four entrances.
  for (const s of [-1, 1]) {
    for (let i = -16; i <= 16; i++) {
      if (Math.abs(i) < 3) continue;
      const red = i % 2 === 0 ? 0xf8ebe2 : 0xca4934;
      box(yard.x + i * 8, 0.44, yard.z + s * 117, 7.9, 0.85, 0.68, red);
      box(yard.x + s * 138, 0.44, yard.z + i * 6.8, 0.68, 0.85, 6.72, red);
    }
    for (const x of [-1050, -840]) {
      box(x, 8, 27 * s + 16, 0.59, 16, 0.59, slate);
      box(x, 16, 27 * s + 16, 4.2, 1.5, 0.54, slate);
      for (let a = 0; a < 4; a++) box(x + a - 1.5, 16, 27 * s + 16, 0.83, 1, 0.64, 0xffedbd, true);
    }
    for (let z = -95; z <= 315; z += 9) {
      box(-1270 + s * 12.3, 0.065, z, 0.31, 0.013, 9, white);
      box(-1270 + s * 13.6, 0.18, z, 0.29, 0.39, 0.29, z < 0 ? 0xff6c4c : blue, true);
    }
    for (let i = 0; i < 6; i++) box(-1270 + s * (2 + i * 1.6), 0.065, 110 + 184 * s, 0.88, 0.014, 14, white);
  }
  // The timing line runs between the orange runway gantries.
  for (const s of [-1, 1]) {
    box(-1270 + s * 14, 5.9, 43, 0.63, 11.8, 0.63, slate);
    box(-1270 + s * 13.61, 5.9, 43, 0.16, 11.8, 0.68, yellow, true);
  }
  box(-1270, 11.7, 43, 29, 3.4, 0.65, slate);
  sign('SPEED TRAP', -1270, 11.7, 43.37, 16, 3);
  sign('SPEED TRAP', -1270, 11.7, 42.63, 16, 3, Math.PI);
  for (let i = 0; i < 26; i++) box(-1282.5 + i, 0.062, 43 + (i % 2), 1, 0.01, 1, white);
  for (const { x, z, r, h } of hills) {
    b.add('rock', x, 0, z, r * 1.78, h * 1.74, r * 1.78, 0x876c65, 0, rand());
    b.add('rock', x, h * 0.53, z, r * 1.36, h * 0.82, r * 1.27, 0xb7856c, 0, rand() * 2);
    b.add('rock', x, h * 0.79, z, r * 0.93, h * 0.45, r * 0.98, 0x8b9d6a, 0, rand());
    for (let i = 0; i < 14; i++) {
      const a = i * 0.45;
      b.add(
        'rock',
        x + r * 0.69 * Math.cos(a),
        0,
        z + r * 0.69 * Math.sin(a),
        r * 0.31,
        h * rand() * 0.77,
        r * 0.35,
        0x9b745c,
        0,
        a,
      );
    }
  }
  const rotors = mills.map(({ x, z }, i) => {
    b.add('pole', x, 21, z, 2.6, 42, 2.6, white);
    box(x, 42, z, 3, 3.25, 7, white);
    b.add('orb', x, 42, z + 4, 3.36, 3.36, 3.36, slate);
    const rotor = new T.Group();
    rotor.position.set(x, 42, z + 4);
    for (let k = 0; k < 3; k++) {
      const a = (Math.PI * 2 * k) / 3;
      const blade = new T.Mesh(
        new T.CylinderGeometry(0.28, 1.08, 24, 5),
        new T.MeshLambertMaterial({ color: white }),
      );
      blade.rotation.z = a;
      blade.position.set(-Math.sin(a) * 12, Math.cos(a) * 12, 0);
      blade.scale.z = 0.55;
      rotor.add(blade);
    }
    rotor.rotation.z = i;
    scene.add(rotor);
    return rotor;
  });

  // Sun-bleached concrete, blue coping, a curved half-pipe and steel grind rails.
  for (const x of [150, 250]) {
    box(x, 0.038, 150, 79, 0.018, 79, 0x9ba9bb);
    for (let i = -35; i <= 35; i += 7) {
      box(x + i, 0.049, 150, 0.044, 0.004, 79, 0x758196);
      box(x, 0.049, 150 + i, 79, 0.004, 0.044, 0x758196);
    }
    for (const s of [-1, 1]) {
      box(x + 38 * s, 0.05, 150, 0.34, 0.012, 79, 0x0c97bc);
      for (const z of [114, 184]) {
        b.add('pole', x + 35 * s, 5, z, 0.24, 10, 0.24, slate);
        box(x + 35 * s, 10, z, 3, 0.8, 0.38, slate);
        box(x + 35 * s, 10, z, 2.8, 0.55, 0.41, 0xecfcff, true);
      }
    }
  }
  for (const r of railSpots) {
    for (let j = -r.length / 2; j <= r.length / 2; j += 4) box(r.x, 0.35, r.z + j, 0.095, 0.6, 0.09, slate);
    box(r.x, 0.65, r.z, 0.19, 0.14, r.length, 0xf67240);
    box(r.x, 0.73, r.z, 0.18, 0.025, r.length, white);
  }
  const path: number[] = [],
    tri: number[] = [],
    walls = [[] as number[], [] as number[]];
  for (let i = 0; i <= 92; i++) {
    const z = pipe.z - 23 + i * 0.5,
      y = pipeHeight(z) + 0.08;
    for (const s of [-1, 1]) {
      const x = pipe.x + (s * pipe.w) / 2;
      path.push(x, y, z);
      walls[s === 1 ? 0 : 1].push(x, 0, z, x, y, z);
    }
    const j = 2 * i;
    if (i < 92) tri.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
  }
  strip(path, tri, 0xe3ab77);
  for (const side of walls) strip(side, tri, 0x2852a1);
  for (const s of [-1, 1]) {
    b.add('pole', pipe.x, 3.33, pipe.z + 16 * s, 0.18, pipe.w + 0.4, 0.18, slate, 0, 0, Math.PI / 2);
    box(pipe.x, 0.085, pipe.z + 7 * s, pipe.w, 0.018, 0.58, 0x1d57b4);
  }
  return rotors;
}
