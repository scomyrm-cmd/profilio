import * as T from 'three';
import type { Drive } from './drive';
import { clamp } from './drive';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Pivot the limbs at the shoulders, hips, knees and elbows. Local forward is -Z.
export function createRider() {
  const root = new T.Group(),
    body = new T.Group(),
    deck = new T.Group();
  root.add(body, deck);
  const hoodie = 0x135292,
    light = 0x82dcff,
    navy = 0x08152b,
    jeans = 0x243444,
    sole = 0xf4f7f5,
    skin = 0xaa6546;
  function joint(parent: T.Object3D, x: number, y: number, z = 0) {
    const part = new T.Group();
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }
  const materials = new Map<number, T.MeshStandardMaterial>();
  function mesh(p: T.Object3D, geo: T.BufferGeometry, c: number, x: number, y: number, z: number) {
    if (!materials.has(c)) materials.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.78 }));
    const m = new T.Mesh(geo, materials.get(c));
    m.position.set(x, y, z);
    p.add(m);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
  function round(
    p: T.Object3D,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.035,
  ) {
    return mesh(p, new RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z);
  }
  function ball(p: T.Object3D, c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const m = mesh(p, new T.SphereGeometry(1, 14, 10), c, x, y, z);
    m.scale.set(w, h, d);
    return m;
  }
  const core = joint(body, 0, 0.88),
    chest = joint(core, 0, 0.04);
  round(core, jeans, 0, 0.01, 0, 0.42, 0.21, 0.31, 0.08);
  round(chest, hoodie, 0, 0.303, 0, 0.51, 0.65, 0.348, 0.125);
  round(chest, navy, 0, 0.039, 0.01, 0.5, 0.087, 0.344);
  round(chest, hoodie, 0, 0.206, -0.169, 0.31, 0.137, 0.044);
  round(chest, light, 0, 0.182, 0.176, 0.255, 0.035, 0.012);
  const patch = round(chest, sole, 0, 0.309, 0.178, 0.204, 0.204, 0.013, 0.01);
  patch.rotation.z = 0.785;
  const patch2 = round(chest, hoodie, 0, 0.309, 0.187, 0.115, 0.115, 0.013, 0.009);
  patch2.rotation.z = 0.785;
  round(chest, light, 0, 0.309, 0.2, 0.059, 0.059, 0.013);
  ball(chest, 0x123a6f, 0, 0.536, 0.138, 0.25, 0.169, 0.143);
  ball(chest, hoodie, 0, 0.56, 0.143, 0.21, 0.131, 0.148);
  const head = joint(chest, 0, 0.622, -0.04);
  ball(head, skin, 0, 0.134, 0, 0.146, 0.18, 0.149);
  ball(head, navy, 0, 0.18, 0.046, 0.156, 0.171, 0.132);
  round(head, skin, 0, 0.114, -0.145, 0.044, 0.053, 0.039);
  ball(head, navy, 0, 0.248, 0, 0.172, 0.118, 0.177);
  round(head, 0x153460, 0, 0.224, -0.128, 0.31, 0.038, 0.32, 0.02);
  round(head, light, 0, 0.24, 0.173, 0.124, 0.029, 0.01);
  const legs: { hip: T.Group; knee: T.Group; shoe: T.Group; s: number }[] = [],
    arms: { shoulder: T.Group; elbow: T.Group; s: number }[] = [];
  for (const s of [-1, 1]) {
    ball(head, skin, 0.14 * s, 0.131, 0.01, 0.035, 0.052, 0.032);
    round(head, navy, s * 0.061, 0.15, -0.134, 0.025, 0.029, 0.015);
    round(chest, sole, s * 0.067, 0.49, -0.172, 0.012, 0.19, 0.012);
    const shoulder = joint(chest, 0.281 * s, 0.514);
    ball(shoulder, hoodie, 0, -0.135, 0, 0.119, 0.222, 0.127);
    const elbow = joint(shoulder, 0, -0.285);
    round(elbow, hoodie, 0, -0.125, 0, 0.174, 0.318, 0.195, 0.08);
    round(elbow, navy, 0, -0.25, 0, 0.15, 0.08, 0.16);
    ball(elbow, skin, 0, -0.337, 0, 0.066, 0.092, 0.075);
    arms.push({ s, shoulder, elbow });
    const hip = joint(core, 0.119 * s, -0.009);
    round(hip, jeans, 0, -0.19, 0, 0.21, 0.479, 0.25, 0.075);
    const knee = joint(hip, 0, -0.383);
    round(knee, 0x1c2c42, 0, -0.17, 0, 0.204, 0.424, 0.221, 0.062);
    const shoe = joint(knee, 0, -0.363);
    round(shoe, navy, 0, -0.03, -0.057, 0.169, 0.133, 0.306, 0.042);
    round(shoe, sole, 0, -0.088, -0.059, 0.18, 0.042, 0.329, 0.018);
    round(shoe, light, 0, 0.012, -0.091, 0.148, 0.05, 0.064);
    legs.push({ hip, knee, shoe, s });
  }
  // Curved wooden deck, grip tape, trucks and four rolling wheels.
  round(deck, 0xffac58, 0, 0, 0, 0.276, 0.04, 0.88, 0.015);
  round(deck, 0x142232, 0, 0.018, 0, 0.277, 0.019, 0.86, 0.009);
  for (const s of [-1, 1]) {
    round(deck, light, 0, 0.016, s * 0.451, 0.275, 0.039, 0.135, 0.017).rotation.x = -s * 0.28;
    round(deck, sole, 0, -0.045, s * 0.307, 0.28, 0.043, 0.064);
    for (const a of [-1, 1])
      mesh(
        deck,
        new T.CylinderGeometry(0.05, 0.05, 0.05, 10),
        sole,
        a * 0.122,
        -0.071,
        s * 0.307,
      ).rotation.z = Math.PI / 2;
  }
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 24),
    new T.MeshBasicMaterial({ color: 0x061324, transparent: true, opacity: 0.56, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(0.48, 0.68, 1);
  root.add(shadow);
  function animate(g: Drive, preview: boolean, clock: number) {
    const stage = preview && g.driving;
    root.visible = !g.driving || stage;
    if (!root.visible) return;
    root.position.set(g.x - (stage ? 1.93 : 0), 0.106 + (stage ? 0 : g.y), g.z + (stage ? 0.55 : 0));
    root.rotation.set(g.pitch, stage ? Math.PI - 0.48 : -g.heading, 0, 'YXZ');
    const skate = g.onBoard && !stage,
      jump = !!g.jumpStart && !stage;
    const speed = stage ? 0 : Math.min(1, g.speed / 5.5),
      stride = g.kick;
    const phase = clamp(g.air / 0.7, 0, 1),
      tuck = jump ? Math.sin(phase * Math.PI) : 0;
    const flip = g.stunt === 'Kickflip' ? phase * Math.PI * 2 : 0,
      shove = g.stunt === 'Pop shove-it' ? phase * Math.PI * 2 : 0;
    const push =
      skate && !jump && !g.grind && g.forward > 0
        ? Math.max(0, Math.sin(stride)) * Math.min(1, g.speed / 3) * clamp((10.8 - g.speed) / 3, 0, 1)
        : 0;
    const bend = skate ? 0.36 + tuck * 0.48 + 0.32 * (g.landing / 0.26) : jump ? 0.54 : 0;
    body.rotation.y = skate ? -1.29 : 0;
    core.position.y =
      0.88 +
      (skate ? 0.147 : 0) -
      0.78 * (1 - Math.cos(bend)) +
      (skate || jump ? 0 : Math.abs(Math.sin(stride)) * 0.054 * speed);
    chest.rotation.set(
      -0.05 - (skate ? 0.13 : speed * 0.2) - tuck * 0.31 + (stage ? 0.02 * Math.cos(clock) : 0),
      skate ? 0.34 : Math.sin(stride) * speed * 0.14,
      skate ? -0.22 * g.steer : 0,
    );
    head.rotation.y = skate ? 0.91 : stage ? 0.26 : 0;
    head.rotation.x = -chest.rotation.x * 0.8;
    for (const { s, hip, knee, shoe } of legs) {
      const swing = skate ? 0 : Math.sin(stride) * speed * s * 0.64;
      const flex = skate ? 0 : Math.max(0, -s * Math.cos(stride)) * speed * 0.68;
      hip.rotation.x = bend + swing + flex * 0.32;
      knee.rotation.x = -bend * 2 - flex;
      hip.rotation.z = skate ? s * 0.195 + (s === 1 ? push * 0.47 : 0) : s * 0.059;
      if (s === 1) hip.rotation.x += push * 0.27;
      shoe.rotation.x = bend - flex * 0.1;
      shoe.rotation.z = -hip.rotation.z;
    }
    for (const { s, shoulder, elbow } of arms) {
      shoulder.rotation.z = s * (skate ? 0.46 + 0.73 * tuck + Math.abs(g.steer) * 0.54 : 0.139);
      shoulder.rotation.x = skate ? 0.3 * s : -Math.sin(stride) * s * speed * 0.7 - 0.19;
      elbow.rotation.x = skate ? 0.24 : 0.44 + speed * 0.37;
    }
    deck.visible = skate || stage;
    if (stage) {
      deck.position.set(0.43, 0.53, 0);
      deck.rotation.set(1.51, 0, 0);
    } else {
      deck.position.set(0, 0.124 + 0.09 * tuck, 0);
      deck.rotation.set(-tuck * 0.13, shove, flip, 'YXZ');
    }
    shadow.position.y = jump ? -0.01 - g.y : 0;
    shadow.material.opacity = 0.5 / (1 + g.y * 0.7);
  }
  return { root, animate };
}
