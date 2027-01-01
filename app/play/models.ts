import { buildCoast } from './scenery';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as T from 'three';
import { buildings, grid, island, pads, ramps, roads, seeded, trees } from './world';

const tau = Math.PI * 2;
const rand = seeded;
const ink = 0x10203c;
type Shape = 'flat' | 'box' | 'pole' | 'cone' | 'rock' | 'orb' | 'disc' | 'leaf';
const leaf = new T.BufferGeometry();
leaf.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    [
      0, 0, 0, 1.8, 0.9, -0.62, 2.5, 1, 0, 0, 0, 0, 2.5, 1, 0, 1.8, 0.9, 0.62, 1.8, 0.9, -0.62, 4.7, -0.4, 0,
      2.5, 1, 0, 2.5, 1, 0, 4.7, -0.4, 0, 1.8, 0.9, 0.62,
    ],
    3,
  ),
);
leaf.computeVertexNormals();
// Pack static objects into instanced draw calls. No per-window React or scene graph nodes.
export class Batch {
  shapes = {
    flat: new T.PlaneGeometry(),
    box: new T.BoxGeometry(),
    pole: new T.CylinderGeometry(0.5, 0.5, 1, 8),
    cone: new T.CylinderGeometry(0.04, 0.5, 1, 7),
    rock: new T.DodecahedronGeometry(0.5),
    orb: new T.SphereGeometry(0.5, 12, 8),
    disc: new T.CircleGeometry(0.5, 12),
    leaf: leaf.clone(),
  };
  material = new T.MeshLambertMaterial({ flatShading: true });
  leaves = new T.MeshLambertMaterial({ flatShading: true, side: T.DoubleSide });
  lit = new T.MeshBasicMaterial({ side: T.DoubleSide });
  shade = new T.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false });
  dummy = new T.Object3D();
  items = new Map<string, { shape: Shape; mat: T.Material; data: [T.Matrix4, number][] }>();
  add(
    shape: Shape,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    rx = 0,
    ry = 0,
    rz = 0,
    glow = false,
  ) {
    const object = this.dummy;
    object.position.set(x, y, z);
    object.scale.set(w, h, d);
    object.rotation.set(rx, ry, rz, 'YXZ');
    object.updateMatrix();
    const mat =
      shape === 'leaf' ? this.leaves : shape === 'disc' ? this.shade : glow ? this.lit : this.material;
    const key = shape + mat.uuid + '_' + Math.floor((x + 60) / 180) + '_' + Math.floor((z + 60) / 180);
    if (!this.items.has(key)) this.items.set(key, { shape, mat, data: [] });
    this.items.get(key)!.data.push([object.matrix.clone(), c]);
  }
  box = (x: number, y: number, z: number, w: number, h: number, d: number, c: number, glow = false) =>
    // Road markings need only a top face. Subpixel side walls can produce
    // stray pixels in software WebGL and add ten useless triangles per stripe.
    h < 0.06
      ? this.add('flat', x, y + h / 2, z, w, d, 1, c, -Math.PI / 2, 0, 0, glow)
      : this.add('box', x, y, z, w, h, d, c, 0, 0, 0, glow);
  shadow = (x: number, z: number, w: number, d: number) =>
    this.add('disc', x, 0.071, z, w, d, 1, 0x080e32, -Math.PI / 2);
  attach(scene: T.Object3D) {
    const color = new T.Color();
    for (const { shape, mat, data } of this.items.values()) {
      const mesh = new T.InstancedMesh(this.shapes[shape], mat, data.length);
      data.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, color.setHex(c));
      });
      mesh.castShadow = shape !== 'flat' && shape !== 'disc' && mat !== this.lit;
      mesh.receiveShadow = mat === this.material;
      mesh.computeBoundingSphere();
      scene.add(mesh);
    }
  }
}
export function lettering(value: string, bg: string, fg: string, square = false) {
  const canvas = document.createElement('canvas');
  canvas.width = square ? 256 : 768;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, 192);
  ctx.fillStyle = fg;
  ctx.lineWidth = 7;
  ctx.strokeStyle = fg;
  ctx.strokeRect(10, 10, canvas.width - 20, 172);
  ctx.font = 'italic 1000 ' + (square ? 98 : 110) + 'px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, canvas.width / 2 - 3, 103, canvas.width - 45);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, side: T.DoubleSide });
}
export function buildCity(scene: T.Scene) {
  const b = new Batch(),
    box = b.box,
    random = rand(871);
  const panel = (
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    ry = 0,
    alt = false,
  ) => {
    const sign = new T.Mesh(
      new T.PlaneGeometry(w, h),
      lettering(text, alt ? '#522049' : '#09245c', alt ? '#ffacbc' : '#8bf8ff'),
    );
    sign.position.set(x, y, z);
    sign.rotation.y = ry;
    scene.add(sign);
  };
  const rotors = buildCoast(scene, b, panel);
  // Quays, sand, breakwater and the eastern causeway
  box(0, -2.5, 0, 700, 5, 700, 0xda9965);
  box(island.x, -2.5, 0, island.w, 5, island.d, 0x999abd);
  box(0, -0.48, 0, 619, 1, 619, 0xab9cb4);
  box(-250, 0.026, 0, 84, 0.018, 400, 0xe9a570);
  box(-100, 0.026, -250, 397, 0.018, 90, 0x538d80);
  box(200, 0.026, 248, 195, 0.018, 88, 0xeeb572);
  box(420, -0.8, 0, 140, 1.6, 20, 0x435778);
  for (const s of [-1, 1]) {
    box(420, 0.55, s * 9, 146, 1.1, 0.5, 0x374466);
    box(420, 1.13, s * 9, 146, 0.14, 0.55, 0x89fcff, true);
    for (const x of [362, 408, 454, 482]) {
      box(x, 6, s * 9, 1, 17, 1, 0x435985);
      box(x, 13.6, 0, 1, 1.4, 19, 0x435985);
      box(x, 13, 0, 1.1, 0.12, 17, 0x9fffee, true);
    }
    for (let t = -330; t <= 330; t += 20) {
      if (s === -1 ? Math.abs(Math.abs(t) - 200) > 14 : Math.abs(t) > 11)
        box(s * 349, 0.25, t, 1, 0.6, 19.5, 0xf6d4ad);
      box(t, 0.25, s * 349, 19.5, 0.6, 1, 0xf6d4ad);
    }
  }
  function avenue(x: number, z: number, len: number, vert: boolean) {
    const line = (across: number, along: number, w: number, d: number, y: number, c: number) =>
      box(x + (vert ? across : along), y, z + (vert ? along : across), vert ? w : d, 0.008, vert ? d : w, c);
    for (let i = -len / 2 + 3; i < len / 2 - 2; i += 8) {
      const v = vert ? z + i : x + i;
      if ((vert ? x < 400 : v < 345) && grid.some((n) => Math.abs(v - n) < 9)) continue;
      line(0, i, 0.21, 4.3, 0.056, 0xffda86);
    }
    for (const s of [-1, 1]) {
      line(7.24 * s, 0, 0.15, len, 0.05, 0xb1cbde);
      line(7.86 * s, 0, 0.26, len, 0.051, 0x8491a7);
    }
  }
  for (const r of roads) {
    box(r.x, 0.032, r.z, r.w, 0.025, r.d, 0x384359);
    if (r.x !== -1270) avenue(r.x, r.z, Math.max(r.w, r.d), r.d > r.w);
  }
  // Remove overlapping lane lines at intersections; paint crossing stripes.
  for (const x of grid)
    for (const z of grid) {
      box(x, 0.058, z, 16, 0.006, 16, 0x384359);
      if (Math.abs(x) < 200 && Math.abs(z) < 300) {
        for (let i = -6; i <= 6; i += 1.6)
          for (const m of [-9.6, 9.6]) box(x + i, 0.062, z + m, 0.76, 0.009, 2.2, 0xc2cee2);
      }
    }
  for (const x of [520, 600, 680]) for (const z of [-85, 0, 85]) box(x, 0.06, z, 16, 0.006, 16, 0x384359);
  for (const { x, z } of pads) {
    box(x, 0.07, z, 6.5, 0.02, 6.5, 0x065086);
    for (let i = -2; i <= 2; i += 2)
      for (const s of [-1, 1])
        b.add('box', x + s * 1.22, 0.099, z + i, 2.94, 0.03, 0.48, 0x50faff, 0, -s * 0.47, 0, true);
  }
  for (const { x, z } of ramps) {
    box(x, 0.05, z, 10, 0.04, 14, ink);
    for (const s of [-1, 1]) {
      b.add('box', x, 1.25, z + s * 3.3, 9.7, 0.17, 7.05, 0x37426c, s * 0.363);
      for (const side of [-1, 1])
        b.add('box', x + side * 4.58, 1.36, z + s * 3.3, 0.38, 0.15, 7.05, 0xff6a89, s * 0.363, 0, 0, true);
      for (let j = 1; j <= 3; j++)
        b.add('box', x, 2.68 - j * 0.62, z + s * j * 1.64, 8.9, 0.1, 0.25, 0xffda73, s * 0.363, 0, 0, true);
    }
  }
  // Buildings with wrapped window strips, recessed doors, parapets and roof plant
  const palettes = {
    tower: [0x3d5788, 0x6380a4, 0x4e6087, 0x7387a1, 0x394971],
    house: [0xe9ac89, 0xd27465, 0xf3ceb0, 0xf8ba88, 0xef9981],
    store: [0xe1b7a3, 0xffdaac, 0xa8afcf, 0x73bac5, 0x9394ce],
    depot: [0xc45260, 0x4671a7, 0xd08645, 0x329296, 0x637e9b],
  };
  const accents = [0x68deff, 0xff94bc, 0xffcc76, 0x90fff2, 0xc0a5ff];
  for (const { x, z, w, d, h, style, kind, sign } of buildings) {
    const tower = kind === 'tower',
      house = kind === 'house',
      depot = kind === 'depot';
    const color = palettes[kind][style],
      trim = accents[style];
    box(x, 0.095, z, w + 2.4, 0.16, d + 2.4, 0x8796ac);
    box(x, 0.21, z, w + 0.5, 0.16, d + 0.5, 0x5d7294);
    b.add('disc', x, 0.2, z, w * 1.46, d * 1.38, 1, 0x192948, -Math.PI / 2);
    box(x, h / 2, z, w, h, d, color);
    box(x, h, z, w + 0.7, 0.57, d + 0.7, house ? 0xf9c29f : ink);
    box(x + 3, h + 1, z - 3, w * 0.44, 2.2, d * 0.36, color);
    if (!depot) box(x, h - 0.6, z, w + 0.15, 0.23, d + 0.15, trim, true);
    if (sign) panel(sign, x, 5, z + d / 2 + 0.58, Math.min(w - 2, 16), 3.8, 0, style % 2 === 1);
    for (const s of [-1, 1]) {
      const front = z + s * (d / 2 + 0.04),
        side = x + s * (w / 2 + 0.04);
      box(x, 1.7, front, depot ? w * 0.7 : 3, 3.4, 0.14, ink);
      box(side, 1.7, z, 0.14, 3.4, depot ? d * 0.7 : 3, ink);
      if (!depot) {
        for (const m of [-1, 1]) {
          box(x + m * 5.4, 1.68, front, 5.4, 2.17, 0.28, 0x345275);
          box(x + m * 5.4, 1.68, front, 0.17, 2.24, 0.34, ink);
          box(side, 1.68, z + m * 5.4, 0.28, 2.17, 5.4, 0x364975);
        }
      }
      if (depot) {
        for (let n = -10; n <= 10; n += 2) {
          box(x + n, h * 0.5, front, 0.14, h, 0.28, color);
          box(side, h * 0.5, z + n, 0.28, h, 0.14, color);
        }
        continue;
      }
      box(x, 3.36, front + s * 0.59, w * 0.77, 0.27, 1.45, house ? 0xb05646 : trim, !house);
      box(side + s * 0.59, 3.36, z, 1.45, 0.27, d * 0.77, house ? 0xb05646 : trim, !house);
      for (let row = 5; row < h - 1; row += tower ? 4.1 : 3.5) {
        if (sign && row === 5 && s === 1) continue;
        const hue = random() > 0.79 ? 0xffd5a9 : random() > 0.68 ? 0x7ebbe7 : 0x243555;
        if (tower) {
          box(x, row, front, w - 0.9, 2, 0.18, hue, hue !== 0x243555);
          box(side, row, z, 0.18, 2, d - 0.9, hue, hue !== 0x243555);
        } else {
          for (let n = -2; n <= 2; n++) {
            const lit = random() > 0.7,
              wall = lit ? 0xffda95 : ink;
            box(x + n * 4.5, row, front, 1.58, 2, 0.23, wall, lit);
            box(side, row, z + n * 4.5, 0.23, 2, 1.58, wall, lit);
          }
        }
      }
      if (tower)
        for (let i = -2; i <= 2; i++) {
          box(x + i * 4, h / 2, front, 0.45, h, 0.38, color);
          box(side, h / 2, z + i * 4, 0.38, h, 0.45, color);
        }
    }
  }
  for (const { x, z, h, pine } of trees) {
    b.shadow(x, z, h * 0.78, h * 0.54);
    b.add('disc', x + h * 0.3, 0.079, z - h * 0.15, h * 0.88, 0.71, 1, 0x13142b, -Math.PI / 2, 0.45);
    b.add('disc', x + h * 0.62, 0.082, z - h * 0.3, h * 0.61, h * 0.39, 1, 0x211b42, -Math.PI / 2, 0.45);
    b.add('pole', x, h / 2, z, 0.53, h, 0.53, 0x6f4140);
    if (pine)
      for (let i = 0; i < 3; i++)
        b.add(
          'cone',
          x,
          h * (0.51 + i * 0.205),
          z,
          h * (0.77 - i * 0.15),
          h * 0.59,
          h * (0.77 - i * 0.15),
          [0x135255, 0x237566, 0x378a73][i],
        );
    else {
      for (let j = 0; j < 10; j++)
        b.add(
          'leaf',
          x,
          h,
          z,
          1,
          1,
          1,
          [0x21877f, 0x0d736d, 0x46a488][j % 3],
          0,
          (tau * j) / 10,
          j % 2 ? 0.18 : -0.35,
        );
      b.add('rock', x, h - 0.2, z, 1.2, 1, 1.2, 0x603f36);
    }
  }
  // Light signals, gutters, sidewalk joints and raised road reflectors.
  for (const x of grid)
    for (const z of grid) {
      for (const s of [-1, 1]) {
        const tx = x + s * 9.6,
          tz = z - s * 9.6;
        b.add('pole', tx, 2.48, tz, 0.18, 5, 0.18, ink);
        box(tx, 4.87, tz, 0.61, 1.61, 0.53, ink);
        for (let n = 0; n < 3; n++) {
          b.add(
            'orb',
            tx,
            5.36 - 0.49 * n,
            tz + 0.27,
            0.34,
            0.34,
            0.15,
            n === 2 ? 0x46f5c4 : 0x253445,
            0,
            0,
            0,
            n === 2,
          );
          b.add(
            'orb',
            tx,
            5.36 - 0.49 * n,
            tz - 0.27,
            0.34,
            0.34,
            0.15,
            n === 2 ? 0x46f5c4 : 0x253445,
            0,
            0,
            0,
            n === 2,
          );
        }
        if (Math.abs(x) < 280 && Math.abs(z) < 280) {
          for (let i = 14; i < 88; i += 8) {
            box(x + s * 7.46, 0.087, z + i, 0.12, 0.042, 0.24, 0xeaf1ed, true);
            box(x + i, 0.087, z + s * 7.46, 0.24, 0.042, 0.12, 0xeaf1ed, true);
            box(x + s * 10.84, 0.041, z + i, 5.28, 0.013, 0.042, 0x716d83);
            box(x + i, 0.041, z + s * 10.84, 0.042, 0.013, 5.28, 0x716d83);
          }
          box(x + s * 8.17, 0.117, z + 50, 0.31, 0.14, 82, 0xcdc7c4);
          if (x === 100 && z === 200 && s === -1) {
            for (const a of [-1, 1]) box(150 + a * 24, 0.117, 191.83, 34, 0.14, 0.31, 0xcdc7c4);
          } else box(x + 50, 0.117, z + s * 8.17, 82, 0.14, 0.31, 0xcdc7c4);
          for (let k = 0; k < 8; k++) {
            box(x + s * 7.64, 0.067, z + 14 + k * 0.135, 0.5, 0.01, 0.073, ink);
            box(x + 14 + k * 0.135, 0.067, z + s * 7.64, 0.073, 0.01, 0.5, ink);
          }
        }
      }
    }
  // Lamps and roadside light pools along the main avenues
  for (const v of [-300, 0, 300])
    for (let i = -278; i <= 280; i += 50) {
      const s = i % 100 > 0 ? -1 : 1;
      for (const [x, z] of [
        [v + s * 8.7, i],
        [i, v + s * 8.7],
      ]) {
        box(x, 3.28, z, 0.14, 6.6, 0.14, ink);
        box(x, 6.76, z, 0.36, 0.81, 0.36, 0xfff3bf, true);
        box(x, 7.23, z, 0.57, 0.14, 0.57, ink);
      }
    }
  for (const s of [-1, 1]) {
    box(s * 9, 4.6, 180, 0.9, 9.2, 1.1, 0x172c56);
    box(s * 8.5, 4.5, 180, 0.2, 9, 0.6, 0x72f7ff, true);
  }
  box(0, 9, 180, 19, 3.9, 1, 0x152855);
  panel('BOUYA BAY', 0, 9, 180.55, 18.7, 3.8);
  panel('PALM DRIVE', 0, 9, 179.45, 18.7, 3.8, Math.PI);
  // Cables over the bridge and viewing stands beside the ramps
  for (const side of [-1, 1]) {
    for (const [from, to] of [
      [362, 408],
      [408, 454],
      [454, 482],
    ]) {
      const span = to - from;
      for (let i = 0; i < 10; i++) {
        const t = (i + 0.5) / 10;
        const y = 13.4 - 7 * Math.sin(Math.PI * t);
        const slope = ((-7 * Math.PI) / span) * Math.cos(Math.PI * t);
        b.add(
          'box',
          from + t * span,
          y,
          side * 9,
          (span / 10) * Math.hypot(1, slope) + 0.05,
          0.14,
          0.14,
          0xffaacd,
          0,
          0,
          Math.atan(slope),
          true,
        );
        box(from + t * span, y / 2, side * 9, 0.08, y, 0.08, 0x426984);
      }
    }
  }
  for (const x of [150, 250]) {
    for (const s of [-1, 1]) box(x + s * 8, 3.4, 110, 0.43, 6.8, 0.43, ink);
    box(x, 6.9, 110, 17, 3.1, 0.55, ink);
    panel(x === 150 ? 'KICKFLIP' : 'BIG AIR', x, 6.9, 110.31, 16.8, 3, 0, true);
    for (let n = 0; n < 5; n++) {
      box(x - (x === 250 ? 37 : 28), 1 + n * 0.46, 126 + n * 2.3, 15, 2 + n * 0.92, 2.3, 0x485173);
      box(
        x - (x === 250 ? 37 : 28),
        2.1 + n * 0.92,
        126 + n * 2.3,
        15,
        0.2,
        2.4,
        n % 2 ? 0x78eafa : 0xff89a5,
        true,
      );
    }
  }
  // Spectators at both bleachers, with caps, bright jackets and sneakers.
  for (const center of [122, 213]) {
    const crowd = seeded(center);
    for (let j = 0; j < 5; j++)
      for (let i = -6; i <= 6; i++) {
        if (crowd() < 0.42) continue;
        const x = center + i,
          z = 126 + j * 2.3,
          y = 2.2 + j * 0.92;
        const shirt = [0xef6658, 0x1857ac, 0xfcc854, 0x2dc6ba, 0xefe8da][Math.floor(crowd() * 5)];
        b.add('orb', x, y + 0.72, z, 0.34, 0.36, 0.35, 0xb37958);
        b.add('orb', x, y + 0.84, z, 0.38, 0.18, 0.4, ink);
        box(x, y + 0.3, z, 0.48, 0.58, 0.36, shirt);
        for (const side of [-1, 1]) {
          box(x + side * 0.142, y + 0.07, z + 0.25, 0.19, 0.18, 0.58, ink);
          box(x + side * 0.142, y - 0.19, z + 0.45, 0.18, 0.56, 0.19, ink);
          box(x + side * 0.142, y - 0.4, z + 0.5, 0.19, 0.11, 0.28, 0xe5eaf1);
        }
      }
  }
  // Red dunes and hand-built landmarks
  for (let i = 0; i < 46; i++) {
    const x = -244 - random() * 37,
      z = -171 + random() * 347;
    if (
      Math.abs(z % 100) < 22 ||
      Math.abs(z % 100) > 78 ||
      Math.abs(x + 250) < 11 ||
      Math.hypot(x + 273, z + 152) < 12
    )
      continue;
    b.add('rock', x, 0, z, 7, 2 + random() * 5, 6, 0xc27656);
  }
  for (const [x, z, h, c] of [
    [319, -323, 27, 0xef616d],
    [250, -40, 46, 0xe87077],
  ]) {
    for (let i = 0; i < 8; i++)
      b.add('pole', x, (h * (i + 0.5)) / 8, z, 6 - i * 0.46, h / 8, 6 - i * 0.46, i % 2 ? 0xf5f0d5 : c);
    b.add('pole', x, h, z, 6, 1, 6, ink);
    b.add('orb', x, h + 1.6, z, 3, 3, 3, 0xffdea6, 0, 0, 0, true);
    if (h > 30)
      for (let i = 0; i < 3; i++)
        b.add('pole', x, h - 4 - i * 5, z, 7 + i * 2, 0.38, 7 + i * 2, 0x7bfaff, 0, 0, 0, true);
  }
  b.add('pole', 645, 5, -43, 28, 10, 28, 0xc7c6ef);
  b.add('orb', 645, 10, -43, 28, 28, 28, 0x6883b0);
  b.add('pole', 645, 10, -43, 29, 0.5, 29, 0x8dfaff, 0, 0, 0, true);
  b.add('pole', 645, 24, -43, 4, 21, 4, 0x1e2b49, 0, 0, -0.75);
  panel('ORBIT', 645, 5, -28.96, 13, 3.2);
  for (const s of [-1, 1]) b.add('box', 250 + s * 5.5, 10, 322, 1.25, 24, 1.25, ink, 0, 0, s * 0.51);
  // Boats offshore
  for (let i = 0; i < 30; i++) {
    const x = random() * 784 - 375,
      z = (i % 2 ? 1 : -1) * (375 + random() * 80),
      n = 1 + random();
    box(x, -0.7, z, n * 3.6, 2, n * 7, 0xe1dfed);
    box(x, 1, z, n * 2.9, 1.5, n * 3.3, 0x6883a4);
    box(x, 3.1, z, 0.18, 4.7, 0.18, ink);
    box(x + 0.86, 5, z, 1.7, 1, 0.1, i % 2 ? 0xff715e : 0x90f6ff, true);
  }
  // Tile a fine aggregate texture in world space so adjacent pieces join seamlessly.
  const pixels = new Uint8Array(128 * 128);
  for (let i = 0; i < pixels.length; i++) pixels[i] = Math.floor(255 * random());
  const grain = new T.DataTexture(pixels, 128, 128, T.RedFormat);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.minFilter = T.LinearMipMapLinearFilter;
  grain.magFilter = T.LinearFilter;
  grain.generateMipmaps = true;
  grain.needsUpdate = true;
  b.material.userData.grain = grain;
  b.material.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: grain };
    shader.vertexShader =
      'varying vec3 worldPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n worldPos=(instanceMatrix*vec4(position,1.)).xyz;',
      );
    shader.fragmentShader =
      'varying vec3 worldPos;uniform sampler2D grain;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
    if(worldPos.y<0.2){float gravel=texture2D(grain,worldPos.xz*.26).r;
    float patches=texture2D(grain,worldPos.xz*.0075).r;
    diffuseColor.rgb*=.79+.29*gravel+.12*patches;}`,
      );
  };
  b.attach(scene);
  const wheel = new T.Group();
  const rim = new T.MeshBasicMaterial({ color: 0xff9cba });
  wheel.add(new T.Mesh(new T.TorusGeometry(19, 0.36, 5, 40), rim));
  for (let j = 0; j < 14; j++) {
    const angle = (tau * j) / 14;
    const arm = new T.Mesh(new T.BoxGeometry(0.22, 38, 0.25), rim);
    arm.rotation.z = angle / 2;
    wheel.add(arm);
    const pod = new T.Mesh(
      new T.SphereGeometry(1.54, 8, 6),
      new T.MeshBasicMaterial({ color: accents[j % 5] }),
    );
    pod.position.set(19 * Math.sin(angle), 19 * Math.cos(angle), 0);
    wheel.add(pod);
  }
  wheel.position.set(250, 21, 322);
  scene.add(wheel);
  return { wheel, rotors };
}

export function makeCar(style: number, paint: string, simple = false) {
  const root = new T.Group(),
    chassis = new T.Group();
  root.add(chassis);
  const body = new T.MeshPhongMaterial({ color: paint, specular: 0x97cfff, shininess: 56 });
  const dark = new T.MeshLambertMaterial({ color: 0x121930 });
  const glass = new T.MeshPhongMaterial({ color: 0x142949, specular: 0x6da2d6, shininess: 26 });
  // Soft sky reflection along grazing angles of the clear coat and the glass.
  if (!simple)
    for (const mat of [glass, body]) {
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec3 refl=reflect(-normalize(vViewPosition),normal);
        float sheen=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.);
        vec3 skyTint=mix(vec3(.08,.15,.26),vec3(.72,.85,1.),smoothstep(.0,.43,refl.y));
        outgoingLight+=skyTint*(.012+.33*sheen);
        #include <opaque_fragment>`,
        );
      };
    }
  const red = new T.MeshBasicMaterial({ color: 0xff274a });
  const white = new T.MeshBasicMaterial({ color: 0xfff9d1 });
  const ice = new T.MeshBasicMaterial({ color: 0x82eeff });
  const silver = new T.MeshLambertMaterial({ color: 0xb6cbe2 });
  const cube = new T.BoxGeometry();
  function part(material: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const curve = !simple && Math.min(w, h, d) > 0.095;
    const obj = new T.Mesh(
      curve ? new RoundedBoxGeometry(w, h, d, 2, Math.min(0.138, h * 0.25)) : cube,
      material,
    );
    if (!curve) obj.scale.set(w, h, d);
    obj.castShadow = true;
    obj.receiveShadow = true;
    obj.position.set(x, y, z);
    chassis.add(obj);
    return obj;
  }
  const suv = style === 1,
    sport = style === 3,
    rs = style === 2;
  const base = suv ? 0.97 : sport ? 0.6 : 0.74,
    roof = base + (suv ? 1.04 : sport ? 0.66 : 0.81);
  const width = suv ? 2.26 : sport ? 2.36 : 2.18;
  part(body, 0, base, 0, width, 0.73, 4.48);
  part(dark, 0, base - 0.29, 0, width + 0.04, 0.24, 4.6);
  part(body, 0, base + 0.32, 0.01, width - 0.13, 0.16, 4.34);
  part(glass, 0, base + 0.52, suv ? 0.32 : 0.14, width - 0.28, roof - base - 0.23, suv ? 3.4 : 2.36);
  part(body, 0, roof, suv ? 0.38 : 0.15, width - 0.3, 0.15, suv ? 3.22 : 1.83);
  part(dark, 0, base, 2.248, width - 0.14, 0.36, 0.06);
  for (const s of [-1, 1]) {
    part(red, s * width * 0.32, base + 0.027, 2.297, 0.58, 0.16, 0.04);
    part(white, s * width * 0.32, base + 0.04, -2.26, 0.61, 0.19, 0.08);
  }
  if (simple) {
    for (const s of [-1, 1])
      for (const z of [-1.42, 1.42]) part(dark, s * width * 0.44, 0.37, z, 0.32, 0.76, 0.72);
    return { root, chassis, body, red, tires: [] as T.Group[] };
  }
  // Raked front and rear screens and matching A pillars
  const tires: T.Group[] = [];
  const rad = suv ? 0.51 : sport ? 0.355 : 0.4;
  for (const s of [-1, 1]) {
    const windZ = suv ? (s === 1 ? 2 : -1.33) : s * 1.12 + 0.14;
    const incline = suv ? s * 0.16 : s * 0.77;
    part(
      glass,
      0,
      (base + 0.29 + roof) / 2,
      windZ,
      width - 0.25,
      (roof - base - 0.22) / Math.cos(incline),
      0.12,
    ).rotation.x = -incline;
    part(body, s * (width / 2 - 0.08), base + 0.29, 0.18, 0.06, 0.17, suv ? 3.46 : 2.84);
    part(dark, s * width * 0.507, base - 0.16, 0, 0.05, 0.16, 1.88);
    part(body, s * width * 0.55, base + 0.45, -0.76, 0.27, 0.15, 0.27);
    part(dark, s * width * 0.55, base + 0.45, -0.615, 0.22, 0.096, 0.03);
    for (const side of [-1, 1]) {
      part(
        body,
        side * (width / 2 - 0.144),
        (base + 0.34 + roof) / 2,
        windZ,
        0.085,
        (roof - base - 0.27) / Math.cos(incline),
        0.11,
      ).rotation.x = -incline;
    }
    part(body, s * (width / 2 - 0.135), base + 0.61, 0.38, 0.065, roof - base - 0.15, 0.12);
    part(ice, s * 0.28, base + 0.41, 1.76, 0.21, 0.016, 0.8);
    part(ice, s * 0.28, roof + 0.08, 0.15, 0.21, 0.016, suv ? 3.15 : 1.82);
    part(ice, s * 0.28, base + 0.405, -1.78, 0.21, 0.016, 0.76);
    part(white, s * 0.707, base + 0.02, 2.326, 0.41, 0.023, 0.012);
    part(red, s * 0.83, base - 0.096, 2.3, 0.23, 0.048, 0.06);
    part(dark, s * 0.78, base - 0.335, 2.331, 0.32, 0.166, 0.15);
    for (const offset of [-0.076, 0.076]) {
      const tip = new T.Mesh(new T.TorusGeometry(0.062, 0.012, 6, 16), silver);
      tip.position.set(s * 0.78 + offset, base - 0.345, 2.414);
      chassis.add(tip);
    }
    part(dark, s * 1.086, base - 0.17, 0.03, 0.076, 0.16, 2.15);
    part(silver, s * 1.04, base + 0.21, 0.56, 0.035, 0.052, 0.29);
    part(red, s * 0.81, base + 0.735, 2.149, 0.25, 0.05, 0.03);
    for (const axle of [-1.49, 1.48]) {
      const arch = new T.Mesh(new T.TorusGeometry(0.464, 0.043, 7, 22, Math.PI), body);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(s * 1.09, 0.425, axle);
      chassis.add(arch);
    }
    if (!suv) part(dark, s * 0.76, base + 0.51, 1.94, 0.083, rs ? 0.64 : 0.4, 0.31);
    if (suv) part(dark, s * 0.73, roof + 0.12, 0.32, 0.08, 0.15, 3.1);
    for (const z of [-1.49, 1.48]) {
      const wheel = new T.Group();
      tires.push(wheel);
      wheel.position.set(s * (width / 2 - 0.077), rad, z);
      for (const [r, mat, t] of [
        [rad, dark, 0.35],
        [rad * 0.68, silver, 0.362],
        [rad * 0.54, dark, 0.378],
      ] as const) {
        const item = new T.Mesh(new T.CylinderGeometry(r, r, t, 28), mat);
        item.rotation.z = Math.PI / 2;
        wheel.add(item);
      }
      for (let i = 0; i < 5; i++) {
        const spoke = new T.Mesh(cube, sport ? ice : silver);
        spoke.scale.set(0.386, rad, 0.032);
        spoke.rotation.x = (i * Math.PI) / 5;
        wheel.add(spoke);
      }
      root.add(wheel);
    }
  }
  if (!suv) {
    part(sport ? ice : dark, 0, base + (rs ? 0.86 : 0.72), 1.97, width + 0.1, 0.1, 0.35);
    for (const side of [-1, 1])
      part(body, side * (width / 2 + 0.046), base + (rs ? 0.87 : 0.73), 1.95, 0.06, 0.19, 0.48);
  }
  part(dark, 0, base - 0.33, -2.24, width + 0.18, 0.12, 0.33);
  part(red, 0, base + 0.119, 2.298, width - 0.37, 0.027, 0.015);
  part(dark, 0, base - 0.381, 2.28, 1.45, 0.136, 0.21);
  for (let i = -2; i <= 2; i++) part(dark, i * 0.22, base - 0.416, 2.363, 0.036, 0.19, 0.16);
  const plate = new T.Mesh(new T.PlaneGeometry(0.72, 0.23), lettering('SCOMY', '#edf6ff', '#10253d'));
  plate.position.set(0, base - 0.02, 2.32);
  chassis.add(plate);
  return { root, chassis, body, red, tires };
}

export function horizon(scene: T.Scene) {
  const sky = new T.Mesh(
    new T.SphereGeometry(910, 32, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { night: { value: 0 }, time: { value: 0 } },
      vertexShader:
        'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `
  varying vec3 ray;uniform float night;uniform float time;
  float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973)); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
  void main(){
    vec3 v=normalize(ray);
    float y=max(0.,v.y);
    vec3 dusk=mix(vec3(1.,.68,.53),vec3(.6,.52,.92),smoothstep(0.,.28,y));
    dusk=mix(dusk,vec3(.08,.39,.86),smoothstep(.18,.63,y));
    vec3 dark=mix(vec3(.26,.24,.55),vec3(.012,.042,.16),smoothstep(0.,.41,y));
    float d=length(v-normalize(vec3(-.066,.175,-1.)));
    vec3 col=mix(dusk,dark,night);
    col+=.32*exp(-d*6.)*mix(vec3(1.,.57,.22),vec3(.12,.55,1.),night);
    vec2 uv=v.xz*2.8/max(.1,y)+vec2(time*.027,0.);
    float cover=.54*noise(uv)+.28*noise(uv*2.1)+.13*noise(uv*4.21)+.05*noise(uv*8.);
    col=mix(col,mix(vec3(1.,.86,.81),vec3(.33,.36,.59),night),smoothstep(.47,.74,cover)*smoothstep(.06,.26,y)*.68);
    float r=mix(.097,.061,night);
    col=mix(col,mix(vec3(1.,.95,.72),vec3(.82,.94,1.),night),1.-smoothstep(r-.001,r+.001,d));
    vec2 p=v.xz/max(.01,y+.16)*260.;
    float star=step(.997,fract(sin(dot(floor(p),vec2(137.1,23.4)))*43758.54))*(1.-smoothstep(.07,.3,length(fract(p)-.5)));
    gl_FragColor=vec4(col+night*star,1.);
  }`,
    }),
  );
  sky.renderOrder = -5;
  scene.add(sky);
  const m = new T.MeshBasicMaterial({ color: 0x9687c0, fog: false });
  const mountains = new T.Group();
  const dice = rand(21);
  for (let i = 0; i < 55; i++) {
    const a = (tau * i) / 55;
    const h = 48 + dice() * 64;
    const peak = new T.Mesh(new T.ConeGeometry(95 + dice() * 56, h, 5), m);
    peak.position.set(Math.sin(a) * 684, h * 0.5 - 17, Math.cos(a) * 684);
    mountains.add(peak);
  }
  scene.add(mountains);
  const water = new T.Mesh(
    new T.PlaneGeometry(5500, 5500),
    new T.ShaderMaterial({
      uniforms: sky.material.uniforms,
      vertexShader:
        'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: `varying vec3 p;uniform float time;uniform float night;
    void main(){
      vec3 ray=normalize(p-cameraPosition);
      float swell=sin(p.z*2.8+sin(p.x*.95+time)+time*1.62);
      float ripples=sin(p.z*6.3+sin(p.x*1.41-time)+time*2.8);
      float glow=pow(max(0.,dot(normalize(vec3(-.066,.175,-1.)),reflect(ray,normalize(vec3(.034*ripples,1.,swell*.11+ripples*.12))))),45.);
      vec3 sea=mix(vec3(.09,.53,.76),vec3(.035,.16,.33),night);
      sea+=vec3(.05,.08,.08)*swell+.065*ripples+vec3(1.,.81,.56)*glow;
      gl_FragColor=vec4(mix(sea,mix(vec3(.93,.67,.68),vec3(.20,.24,.47),night),smoothstep(30.,340.,distance(cameraPosition,p))),1.);
    }`,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.9;
  scene.add(water);
  const lights = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ color: 0x8bdffc }), 1400);
  for (let i = 0; i < lights.count; i++) {
    const obj = new T.Object3D();
    obj.position.set(dice() * 1400 - 610, -0.85, dice() * 1100 - 550);
    obj.scale.set(2 + dice() * 8, 0.02, 0.08 + dice() * 0.21);
    obj.updateMatrix();
    lights.setMatrixAt(i, obj.matrix);
  }
  scene.add(lights);
  const hemi = new T.HemisphereLight(0xfff6ff, 0x908cc9, 1.96),
    sun = new T.DirectionalLight(0xffe3cc, 2.05);
  sun.position.set(-50, 75, 30);
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 0.5, far: 235 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00022;
  sun.shadow.normalBias = 0.047;
  scene.add(hemi, sun, sun.target);
  const fog = new T.Fog(0xffbca2, 40, 310);
  scene.fog = fog;
  return (pos: T.Vector3, night: boolean, t: number, hq: boolean) => {
    sun.castShadow = hq;
    sun.position.set(pos.x - 48, 75, pos.z - 39);
    sun.target.position.set(pos.x, 0, pos.z);
    sky.material.uniforms.time.value = t;
    sky.position.copy(pos);
    mountains.position.set(pos.x, 0, pos.z);
    sky.material.uniforms.night.value = +night;
    lights.position.x = Math.sin(t * 0.41) * 1.5;
    hemi.intensity = night ? 1.25 : 1.96;
    sun.intensity = night ? 0.79 : 2.05;
    hemi.color.setHex(night ? 0x97aaff : 0xfff6ff);
    sun.color.setHex(night ? 0xa9cbff : 0xffe3cc);
    fog.color.setHex(night ? 0x353975 : 0xfdb5a2);
    m.color.setHex(night ? 0x222c59 : 0xb593bb);
  };
}
