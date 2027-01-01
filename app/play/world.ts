import {
  west,
  barriers,
  crossings,
  westRoads,
  driftStart,
  coastStart,
  routePoints,
  onCurve,
  yard,
  mills,
  hills,
  park,
} from './coast';
// Metres. North is -Z. The renderer, road map and physics share this layout.
export type Point = { x: number; z: number };
export type Rect = Point & { w: number; d: number };
export type Building = Rect & {
  h: number;
  kind: 'tower' | 'house' | 'store' | 'depot';
  style: number;
  sign?: string;
};
export type Tree = Point & { h: number; pine: boolean };
export const spawn = { x: 3, z: 265, heading: 0 };
export const island = { x: 600, z: 0, w: 220, d: 240 };
export const bridge = { x: 420, z: 0, w: 140, d: 20 };
export const land: Rect[] = [{ x: 0, z: 0, w: 700, d: 700 }, bridge, island, west, ...crossings];
export const grid = [-300, -200, -100, 0, 100, 200, 300];
export const roads: Rect[] = grid.flatMap((v) => [
  { x: v, z: 0, w: 16, d: 616 },
  { x: 0, z: v, w: 616, d: 16 },
]);
roads.push({ x: 494, z: 0, w: 388, d: 16 }, { x: 600, z: 0, w: 16, d: 186 });
for (const s of [-1, 1]) {
  roads.push({ x: 600, z: s * 85, w: 176, d: 16 }, { x: 600 + s * 80, z: 0, w: 16, d: 170 });
}

roads.push(...westRoads);
export function paved(p: Point) {
  return roads.some((r) => bounds(p, r)) || bounds(p, yard) || onCurve(p);
}
export function district({ x, z }: Point) {
  if (x < -350) {
    if (x > -500) return 'West Crossing';
    if (bounds({ x, z }, yard)) return 'Drift Yard';
    if (z < -239) return 'Wind Coast';
    if (x < -1200) return 'Salt Airfield';
    if (z > 230) return 'Sunset Ridge';
    return 'Amber Canyon';
  }
  if (x > 350) return x < 490 ? 'Bay Bridge' : 'Moon Island';
  if (z < -200) return x > 100 ? 'North Port' : x < -100 ? 'Cedar Forest' : 'Atlas Heights';
  if (z > 200) return x < -100 ? 'Film Quarter' : x < 100 ? 'Palm Drive' : 'Sunset Beach';
  if (x < -200) return 'Red Dunes';
  if (x > 100) return z < 0 ? 'Signal Hill' : 'Kickflip Park';
  if (x < 0) return 'Old Medina';
  return 'Blue City';
}

// The short descriptions are the pages of a pocket-sized portfolio.
export const finds = [
  {
    x: 3,
    z: 219,
    name: 'First commit',
    icon: '</>',
    interest: 'Programming',
    clue: 'Follow Palm Drive north from the starting line.',
    note: 'My favourite part of coding is turning an idea into something people can use.',
  },
  {
    x: 150,
    z: 150,
    name: 'Four wheels',
    icon: 'SK8',
    interest: 'Skating',
    clue: 'Look between the ramps in Kickflip Park.',
    note: 'Skating is what I do when I want to get away from the screen.',
  },
  {
    x: -150,
    z: 249,
    name: 'Last screening',
    icon: '24',
    interest: 'Cinema',
    clue: 'Slip behind the cinema in the Film Quarter.',
    note: 'I like getting lost in a film. This one’s for the end credits.',
  },
  {
    x: 253,
    z: 310,
    name: 'Side B',
    icon: '♫',
    interest: 'Music',
    clue: 'Search the shore under the big wheel.',
    note: 'A good playlist makes even a short trip feel like a movie.',
  },
  {
    x: 50,
    z: -48,
    name: 'The key',
    icon: '{ }',
    interest: 'Cybersecurity',
    clue: 'Check the four-way alley in Blue City, north of the bridge road.',
    note: 'I want to understand how the systems I use keep people’s data safe.',
  },
  {
    x: -150,
    z: 50,
    name: 'Zellige',
    icon: '✧',
    interest: 'Morocco',
    clue: 'Find the courtyard in the southwest part of the medina.',
    note: 'I’m from Morocco. This city borrows its colours from home.',
  },
  {
    x: -273,
    z: -152,
    name: 'Off the grid',
    icon: 'N',
    interest: 'Exploration',
    clue: 'Leave the asphalt in the northern Red Dunes.',
    note: 'Some of my favourite things started with a detour.',
  },
  {
    x: -222,
    z: -267,
    name: 'Quiet spot',
    icon: '△',
    interest: 'Self-discovery',
    clue: 'Get lost among the cedars near the northwest coast.',
    note: 'I’m still figuring out who I want to be. Sometimes the quiet helps.',
  },
  {
    x: 248,
    z: -250,
    name: 'One more episode',
    icon: 'TV',
    interest: 'Series',
    clue: 'Search the container yard at North Port.',
    note: 'I’d take a long drive just to talk about the ending of Better Call Saul.',
  },
  {
    x: 251,
    z: -57,
    name: 'On air',
    icon: 'FM',
    interest: 'Technology',
    clue: 'Drive to the foot of the mast on Signal Hill.',
    note: 'From servers to radio towers, I like knowing how things connect.',
  },
  {
    x: -50,
    z: -150,
    name: 'Outside class',
    icon: '01',
    interest: 'Building projects',
    clue: 'Explore the alley by the campus north of the medina.',
    note: 'One of my projects is a website for my school, Collège Anwal.',
  },
  {
    x: 600,
    z: -89,
    name: 'Beyond the bay',
    icon: '☾',
    interest: 'Curiosity',
    clue: 'Cross the bridge. Look north of Moon Island’s observatory.',
    note: 'There’s always something else to discover. Thanks for taking a drive through my world.',
  },
  {
    x: -742,
    z: -289,
    name: 'High frequency',
    icon: 'Hz',
    interest: 'Engineering',
    clue: 'Follow the row of turbines on the Wind Coast.',
    note: 'A wind turbine turns the motion of its blades into electricity.',
  },
  {
    x: -1270,
    z: 298,
    name: 'Departure',
    icon: 'GO',
    interest: 'Travel',
    clue: 'Check the south end of the runway at Salt Airfield.',
    note: 'From the runway, follow the coastal road north to the wind farm.',
  },
  {
    x: -1013,
    z: -22,
    name: 'Full lock',
    icon: 'GT',
    interest: 'Cars',
    clue: 'Look inside the western circle in the Drift Yard.',
    note: 'The fun part of drifting is catching the slide.',
  },
  {
    x: -1097,
    z: 401,
    name: 'Golden hour',
    icon: '35',
    interest: 'Visual effects',
    clue: 'Take the winding coast road to the southernmost bend.',
    note: 'Switch the sky to night for a different take on this view.',
  },
];
export const setups = [
  {
    name: 'Street',
    need: 0,
    acceleration: 17,
    max: 39,
    grip: 7,
    turn: 2.05,
    desc: 'Balanced grip and steering.',
  },
  {
    name: 'Rally',
    need: 3,
    acceleration: 19,
    max: 37,
    grip: 9.5,
    turn: 2.24,
    desc: 'Extra grip. Full speed off road.',
  },
  {
    name: 'Drift',
    need: 7,
    acceleration: 20,
    max: 43,
    grip: 5.2,
    turn: 2.42,
    desc: 'Loose rear axle for longer slides.',
  },
  {
    name: 'Track',
    need: 12,
    acceleration: 23,
    max: 49,
    grip: 8.2,
    turn: 2.15,
    desc: 'Quick acceleration and high grip.',
  },
];
export const paints = ['#219dff', '#fc3658', '#fbfcff', '#ffb52e', '#ab76ff', '#2df5b2'];
export const courses = [
  {
    name: 'Palm Sprint',
    target: 30,
    start: spawn,
    points: [
      [3, 200],
      [3, 100],
      [3, 0],
      [100, 0],
      [200, 0],
      [300, 0],
      [300, 100],
      [300, 200],
    ],
  },
  {
    name: 'Moon Run',
    target: 49,
    start: { x: 128, z: 3, heading: Math.PI / 2 },
    points: [
      [300, 0],
      [420, 0],
      [520, 0],
      [520, -85],
      [600, -85],
      [680, -85],
      [680, 0],
      [680, 85],
      [600, 85],
      [520, 85],
      [520, 0],
      [420, 0],
      [300, 0],
    ],
  },
  {
    name: 'Island Circuit',
    target: 82,
    start: { x: -300, z: 270, heading: 0 },
    points: [
      [-300, 0],
      [-300, -300],
      [0, -300],
      [300, -300],
      [300, 0],
      [300, 300],
      [0, 300],
      [-300, 300],
    ],
  },
  {
    name: 'Wind Coast Rally',
    target: 125,
    start: coastStart,
    points: [...routePoints, routePoints[0]].map((p) => [p.x, p.z]),
  },
].map((c) => ({ ...c, points: c.points.map(([x, z]) => ({ x, z })) }));

export const spots = [
  { name: 'Kickflip Park', position: park, mode: 'skate' },
  { name: 'Drift Yard', position: driftStart, mode: 'car' },
  { name: 'Wind Coast', position: coastStart, mode: 'car' },
  { name: 'Palm Drive', position: spawn, mode: 'car' },
  { name: 'Salt Airfield', position: { x: -1270, z: 283, heading: 0 }, mode: 'car' },
  { name: 'Half-pipe', position: { x: 234, z: 136, heading: 0 }, mode: 'skate' },
] as const;
export const ramps = [
  { x: 150, z: 180, dir: -1 },
  { x: 150, z: 120, dir: 1 },
  { x: 250, z: 163, dir: -1 },
  { x: -250, z: 69, dir: -1 },
  { x: -250, z: -32, dir: 1 },
  { x: 330, z: -130, dir: 1 },
  { x: -1270, z: -42, dir: -1 },
  { x: -1270, z: 217, dir: 1 },
  { x: -585, z: 75, dir: 1 },
  { x: 553, z: 45, dir: -1 },
  { x: 50, z: -253, dir: 1 },
];
export const pads = [
  { x: 3, z: 154 },
  { x: 200, z: 3 },
  { x: 400, z: 0 },
  { x: 300, z: -100 },
  { x: -300, z: 122 },
  { x: -100, z: -300 },
  { x: 150, z: 192 },
  { x: 2, z: 300 },
  { x: -250, z: 90 },
];
export const bounds = (p: Point, r: Rect, margin = 0) =>
  Math.abs(p.x - r.x) <= r.w / 2 + margin && Math.abs(p.z - r.z) <= r.d / 2 + margin;
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export const buildings: Building[] = [];
export const trees: Tree[] = [];
const dice = seeded(1977);
const signs = new Map([
  ['-150,250', 'CINEMA'],
  ['-50,-150', 'ANWAL'],
  ['50,-50', 'SECURE'],
  ['50,250', 'SCOMY'],
  ['-50,250', 'RECORDS'],
  ['-150,50', 'MEDINA'],
  ['-50,50', 'RIAD'],
  ['50,150', 'ARCADE'],
  ['50,50', 'BOUYA'],
  ['-150,-150', 'CAFÉ'],
  ['150,-150', 'RADIO'],
]);
export const landmarks = {
  westStand: { x: 122, z: 130.6, w: 15, d: 11.6 },
  eastStand: { x: 213, z: 130.6, w: 15, d: 11.6 },
  wheel: { x: 250, z: 322, w: 23, d: 4 },
  tower: { x: 250, z: -40, w: 7, d: 7 },
  beacon: { x: 319, z: -323, w: 8, d: 8 },
  dome: { x: 645, z: -43, w: 30, d: 28 },
};
for (let x = -250; x <= 250; x += 100)
  for (let z = -250; z <= 250; z += 100) {
    const area = district({ x, z });
    if (['Kickflip Park', 'Sunset Beach', 'Red Dunes', 'Cedar Forest', 'Atlas Heights'].includes(area))
      continue;
    if (area === 'Signal Hill' && x === 250 && z === -50) continue;
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const style = Math.floor(dice() * 5);
        const kind =
          area === 'North Port'
            ? 'depot'
            : area === 'Blue City'
              ? 'tower'
              : ['Film Quarter', 'Palm Drive', 'Signal Hill'].includes(area)
                ? 'store'
                : 'house';
        const sign = a === 1 && b === -1 ? signs.get(x + ',' + z) : undefined;
        const h =
          kind === 'tower'
            ? 16 + Math.round(dice() * 44)
            : kind === 'depot'
              ? 5 + style
              : kind === 'house'
                ? 6 + style * 2
                : 10 + style;
        buildings.push({
          x: x + a * 21,
          z: z + b * 21,
          w: 22 + style * 2,
          d: 23 + Math.floor(dice() * 7),
          h,
          kind,
          style,
          sign,
        });
      }
  }
for (const side of [-1, 1]) {
  for (let i = 0; i < 30; i++) {
    const t = -290 + i * 20;
    trees.push(
      { x: side * 12, z: t, h: 6 + dice() * 3, pine: false },
      { x: t, z: side * 313, h: 6 + dice() * 3, pine: false },
    );
  }
}
for (let i = 0; i < 520; i++) {
  const p = { x: dice() * 680 - 340, z: dice() * 680 - 340 };
  const area = district(p);
  const pine = area === 'Cedar Forest' || area === 'Atlas Heights';
  if ((!pine && i > 200) || area === 'Kickflip Park' || area === 'North Port' || area === 'Red Dunes')
    continue;
  if (
    roads.some((r) => bounds(p, r, 4)) ||
    buildings.some((r) => bounds(p, r, 4)) ||
    Object.values(landmarks).some((r) => bounds(p, r, 5)) ||
    finds.some((r) => dist(p, r) < 7) ||
    trees.some((r) => dist(p, r) < 7) ||
    ramps.some((r) => dist(p, r) < 14)
  )
    continue;
  trees.push({ ...p, h: 5 + dice() * 7, pine });
}
for (const [x, z, sign] of [
  [-1212, 40, 'HANGAR'],
  [-1212, 127, 'FLIGHT'],
  [-1318, 160, 'AERO'],
  [-831, 165, 'GARAGE'],
  [-907, 163, 'SCOMY'],
  [-1025, 170, 'APEX'],
  [-1130, -61, 'ROUTE 7'],
  [-606, 131, 'OASIS'],
] as const) {
  buildings.push({ x, z, sign, w: 45, d: 29, h: 12, style: Math.floor(dice() * 4), kind: 'depot' });
}
for (let i = 0; i < 320; i++) {
  const p = { x: -1466 + dice() * 912, z: -485 + dice() * 972 };
  if (
    onCurve(p, 22) ||
    roads.some((r) => bounds(p, r, 6)) ||
    bounds(p, yard, 15) ||
    buildings.some((b) => bounds(p, b, 5)) ||
    hills.some((h) => dist(p, h) < h.r + 2) ||
    finds.some((f) => dist(p, f) < 8) ||
    ramps.some((r) => dist(r, p) < 16)
  )
    continue;
  trees.push({ ...p, h: 6 + dice() * 10, pine: p.z < -200 });
}
export const obstacles: Rect[] = [
  ...barriers,
  ...mills.map((p) => ({ ...p, w: 4, d: 4 })),
  ...hills.map((p) => ({ ...p, w: p.r * 1.44, d: p.r * 1.44 })),
  ...buildings,
  ...Object.values(landmarks),
  ...trees.map((t) => ({ ...t, w: 0.65, d: 0.65 })),
];
// Spatial bins keep collision and camera costs independent of city size.
const bins = new Map<string, Rect[]>();
const cell = (v: number) => Math.floor(v / 40);
for (const r of obstacles) {
  for (let i = cell(r.x - r.w / 2 - 19); i <= cell(r.x + r.w / 2 + 19); i++)
    for (let j = cell(r.z - r.d / 2 - 19); j <= cell(r.z + r.d / 2 + 19); j++) {
      const k = i + ',' + j;
      if (!bins.has(k)) bins.set(k, []);
      bins.get(k)!.push(r);
    }
}
export const nearby = (p: Point) => bins.get(cell(p.x) + ',' + cell(p.z)) ?? [];
