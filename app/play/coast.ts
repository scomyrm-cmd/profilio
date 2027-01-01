import type { Point, Rect } from './world';

// Two separate crossings keep the entire western loop accessible from the city.
export const west = { x: -1000, z: 0, w: 1000, d: 1020 };
export const crossings = [-200, 200].map((z) => ({ x: -425, z, w: 160, d: 24 }));
export const yard = { x: -948, z: 18, w: 278, d: 236 };
export const barriers: Rect[] = [];
for (const s of [-1, 1])
  for (const edge of [-1, 1]) {
    barriers.push({ x: yard.x + edge * 76, z: yard.z + s * 117, w: 112, d: 0.68 });
    barriers.push({ x: yard.x + s * 138, z: yard.z + edge * 64.6, w: 0.68, d: 95.2 });
  }
export const park = { x: 150, z: 194, heading: 0 };
export const coastStart = { x: -598, z: 200, heading: -Math.PI / 2 };
export const driftStart = { x: -950, z: 106, heading: 0 };
export const railSpots = [
  { x: 168, z: 150, length: 24 },
  { x: 134, z: 157, length: 16 },
  { x: 264, z: 146, length: 26 },
];
export const mills = [
  [-670, -310],
  [-742, -264],
  [-803, -330],
  [-866, -289],
  [-949, -252],
].map(([x, z]) => ({ x, z }));
export const westRoads: Rect[] = [
  ...[-200, 200].map((z) => ({ x: -497, z, w: 394, d: 16 })),
  { x: -683, z: 0, w: 16, d: 416 },
  { x: -936, z: 16, w: 508, d: 16 },
  { x: -951, z: 26, w: 16, d: 572 },
  { x: -1270, z: 110, w: 26, d: 414 },
];
export const routePoints = [
  [-690, 200],
  [-797, 319],
  [-954, 312],
  [-1097, 402],
  [-1318, 341],
  [-1400, 220],
  [-1360, 43],
  [-1430, -134],
  [-1344, -319],
  [-1180, -383],
  [-1076, -288],
  [-942, -321],
  [-804, -416],
  [-667, -385],
  [-569, -280],
  [-593, -200],
  [-670, -112],
  [-657, 47],
].map(([x, z]) => ({ x, z }));
// A sampled closed Catmull-Rom spline shared by the mesh, surface grip and navigation.
function smooth(nodes: Point[]) {
  const curve: Point[] = [];
  for (let j = 0; j < nodes.length; j++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => nodes[(j + k + nodes.length) % nodes.length]);
    for (let n = 0; n < 16; n++) {
      const t = n / 16;
      const axis = (k: keyof Point) =>
        0.5 *
        (2 * b[k] +
          (-a[k] + c[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t * t * t);
      curve.push({ x: axis('x'), z: axis('z') });
    }
  }
  return curve;
}
export const ribbon = smooth(routePoints);
export const segments = ribbon.map((a, i) => {
  const b = ribbon[(i + 1) % ribbon.length],
    x = b.x - a.x,
    z = b.z - a.z;
  return { a, x, z, length: x * x + z * z };
});
export function onCurve(p: Point, r = 10) {
  if (p.x > -520) return false;
  for (const s of segments) {
    const x = p.x - s.a.x,
      z = p.z - s.a.z;
    if (Math.abs(x) > r + 23 || Math.abs(z) > r + 23) continue;
    const t = Math.min(1, Math.max(0, (x * s.x + z * s.z) / s.length));
    if ((x - s.x * t) ** 2 + (z - s.z * t) ** 2 < r * r) return true;
  }
  return false;
}
export const driftCircles = [
  { x: -1013, z: -22 },
  { x: -883, z: 54 },
];
export const hills = [
  [-1147, -138, 67, 48],
  [-1265, -201, 59, 69],
  [-1194, -220, 35, 41],
  [-1025, -196, 54, 41],
  [-1115, 205, 58, 48],
  [-765, 246, 26, 28],
  [-1160, 111, 32, 38],
  [-774, -86, 39, 54],
  [-671, 406, 67, 76],
  [-947, 422, 39, 38],
  [-646, -480, 26, 47],
  [-1442, 380, 36, 45],
].map(([x, z, r, h]) => ({ x, z, r, h }));
// Bones of a curved half-pipe. The physics and 3D surface use the same profile.
export const pipe = { x: 234, z: 135, w: 15, d: 46 };
export function pipeHeight(z: number) {
  const delta = Math.abs(z - pipe.z);
  if (delta > 16) return Math.max(0, (23 - delta) / 7) * 3.25;
  const t = Math.max(0, (delta - 9) / 7);
  return 3.25 * t * t;
}
export function pipeSlope(z: number) {
  return Math.sign(z - pipe.z) * (Math.abs(z - pipe.z) > 16 ? -3.25 / 7 : Math.sqrt(pipeHeight(z)) * 0.515);
}
