import { createRider } from './rider';
import * as T from 'three';
import { buildCity, horizon, lettering, makeCar } from './models';
import { dist, finds, nearby, paints } from './world';
import { clamp, diff, type Drive } from './drive';

function dispose(root: T.Object3D) {
  root.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Sprite) {
      if (o instanceof T.InstancedMesh) o.dispose();
      if (o instanceof T.Mesh) o.geometry.dispose();
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        m.map?.dispose();
        m.userData.grain?.dispose();
        m.dispose();
      }
    }
  });
}

export function createView(canvas: HTMLCanvasElement, g: Drive) {
  const gl = canvas.getContext('webgl2')!;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const software =
    !!ext && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(59, 1, 0.14, 1200);
  const sky = horizon(scene),
    { wheel, rotors } = buildCity(scene);
  const still = software || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const car = makeCar(0, paints[g.save.paint]),
    rider = createRider();
  scene.add(car.root, rider.root);
  const marks = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ color: 0x0c101d, transparent: true, opacity: 0.6, depthWrite: false }),
    300,
  );
  marks.frustumCulled = false;
  scene.add(marks);
  const smokeTexture = document.createElement('canvas');
  smokeTexture.width = smokeTexture.height = 64;
  const ctx = smokeTexture.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
  grad.addColorStop(0, '#f5f8ff');
  grad.addColorStop(1, '#f5f8ff00');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new T.CanvasTexture(smokeTexture);
  const smoke = Array.from({ length: 44 }, () => {
    const puff = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    scene.add(puff);
    return puff;
  });
  const headlamps = new T.SpotLight(0xfff2cc, 225, 34, 0.56, 0.65, 1.5);
  headlamps.position.set(0, 1.05, -2.32);
  headlamps.target.position.set(0, -0.24, -10);
  car.root.add(headlamps, headlamps.target);
  const sectors = scene.children.filter(
    (o): o is T.InstancedMesh => o instanceof T.InstancedMesh && o.boundingSphere !== null,
  );
  const traffic = g.traffic.map((_, i) => {
    const body = makeCar(i % 3, paints[(i + 2) % paints.length], true);
    scene.add(body.root);
    return body.root;
  });
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 18),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.6, color: 0x080d25, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1.52, 2.91, 1);
  scene.add(shadow);
  const rewards = finds.map((p) => {
    const token = new T.Group();
    token.position.set(p.x, 0, p.z);
    scene.add(token);
    const ring = new T.Mesh(
      new T.TorusGeometry(1.83, 0.13, 6, 32),
      new T.MeshBasicMaterial({ color: 0xffdd74 }),
    );
    const icon = new T.Mesh(new T.PlaneGeometry(2.42, 1.88), lettering(p.icon, '#12285c', '#ffdf70', true));
    ring.add(icon);
    token.add(ring);
    const base = new T.Mesh(
      new T.RingGeometry(2.35, 2.58, 28),
      new T.MeshBasicMaterial({ color: 0xffe696, side: T.DoubleSide }),
    );
    base.rotation.x = -Math.PI / 2;
    base.position.y = 0.23;
    token.add(base);
    const beam = new T.Mesh(
      new T.CylinderGeometry(0.05, 0.25, 14, 6),
      new T.MeshBasicMaterial({ color: 0xffeaba, transparent: true, opacity: 0.55 }),
    );
    beam.position.y = 11;
    token.add(beam);
    return { token, ring, beam };
  });
  const gate = new T.Mesh(new T.TorusGeometry(8, 0.34, 6, 36), new T.MeshBasicMaterial({ color: 0xffdf42 }));
  scene.add(gate);
  const light = new T.Mesh(
    new T.CylinderGeometry(0.9, 0.9, 42, 8),
    new T.MeshBasicMaterial({ color: 0xffea86, transparent: true, opacity: 0.42 }),
  );
  scene.add(light);
  const burst = new T.InstancedMesh(
    new T.OctahedronGeometry(0.13),
    new T.MeshBasicMaterial({ color: 0xffdd6b }),
    25,
  );
  burst.frustumCulled = false;
  scene.add(burst);
  const spark = new T.Object3D();
  const streaks = Array.from({ length: 32 }, (_, i) => {
    const mat = new T.MeshBasicMaterial({
      color: i % 2 ? 0x9ffeff : 0xffffff,
      transparent: true,
      opacity: 0,
    });
    const mesh = new T.Mesh(new T.BoxGeometry(0.045, 0.045, 1), mat);
    scene.add(mesh);
    return mesh;
  });
  let orbit = 0,
    heading = 0,
    clock = 0,
    w = 0,
    h = 0,
    quality = 1,
    elapsed = 0,
    frames = 0;
  let hq = g.save.hq;
  let lastPose = '';

  function render(dt: number, preview: boolean, high: boolean, running: boolean) {
    const pose = [
      g.x,
      g.z,
      g.heading,
      g.orbit,
      g.target,
      g.save.night,
      g.save.paint,
      g.save.hq,
      g.mode,
      g.y,
      g.air,
      g.kick,
      g.carPin,
      g.braking,
      preview,
      high,
      canvas.clientWidth,
      canvas.clientHeight,
      g.race?.next,
    ].join('/');
    if ((still || (!running && !preview)) && pose === lastPose && w === canvas.clientWidth) return;
    lastPose = pose;
    clock += dt;
    if (running && dt > 0) {
      elapsed += dt;
      frames++;
      if (elapsed > 2) {
        if (frames / elapsed < 30 && quality > 0.61) {
          quality = Math.max(0.6, quality - 0.2);
          w = 0;
        }
        frames = elapsed = 0;
      }
    }
    if (w !== canvas.clientWidth || h !== canvas.clientHeight || hq !== g.save.hq) {
      hq = g.save.hq;
      w = canvas.clientWidth || 1;
      h = canvas.clientHeight || 1;
      renderer.setPixelRatio(
        Math.min(
          devicePixelRatio,
          hq ? 1.85 : 1.12,
          Math.sqrt((software ? 520000 : hq ? 2350000 : 920000) / (w * h)),
        ) * quality,
      );
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
    }
    const vehicle = g.driving ? g : g.parked;
    const lift = g.driving ? g.y : 0;
    rider.animate(g, preview, clock);
    headlamps.visible = g.driving && g.save.night;
    let streakCount = 0,
      smokeCount = 0;
    for (let i = g.tracks.length - 1; i >= 0; i--) {
      const p = g.tracks[i],
        age = g.clock - p.clock;
      if (age > 16) break;
      for (const side of [-1, 1]) {
        const x = p.x + side * 0.96 * Math.cos(p.heading) - 1.48 * Math.sin(p.heading);
        const z = p.z + side * 0.96 * Math.sin(p.heading) + 1.48 * Math.cos(p.heading);
        if (age < 0.98 && smokeCount < smoke.length && g.save.hq) {
          const puff = smoke[smokeCount++];
          puff.visible = true;
          puff.position.set(x + 0.35 * age * side, 0.28 + age * 1.07, z + 0.31 * age);
          puff.scale.setScalar(1.04 + age * 2.6);
          puff.material.opacity = 0.38 * (1 - age);
        }
        const last = g.tracks[i + 1];
        if (!last || last.clock - p.clock > 0.09) continue;
        const dx = last.x + side * 0.96 * Math.cos(last.heading) - 1.48 * Math.sin(last.heading) - x;
        const dz = last.z + side * 0.96 * Math.sin(last.heading) + 1.48 * Math.cos(last.heading) - z;
        if (Math.hypot(dx, dz) > 4) continue;
        spark.position.set(x + dx * 0.5, 0.107, z + dz * 0.5);
        spark.rotation.set(-Math.PI / 2, Math.atan2(dx, dz), 0, 'YXZ');
        spark.scale.set(0.36, Math.hypot(dx, dz) + 0.035, 1);
        spark.updateMatrix();
        marks.setMatrixAt(streakCount++, spark.matrix);
      }
    }
    marks.count = streakCount;
    marks.instanceMatrix.needsUpdate = true;
    for (let i = smokeCount; i < smoke.length; i++) smoke[i].visible = false;
    car.body.color.set(paints[g.save.paint]);
    car.red.color.setHex(g.braking ? 0xff8a65 : 0xf41037);
    car.root.position.set(vehicle.x, lift + 0.074, vehicle.z);
    car.root.rotation.set(g.driving ? g.pitch : 0, -vehicle.heading, 0, 'YXZ');
    car.chassis.rotation.z = g.driving ? -g.steer * Math.min(1, g.speed / 28) * 0.061 : 0;
    for (const t of car.tires) {
      t.rotation.order = 'YXZ';
      t.rotation.x = g.driving ? -g.travel / 0.4 : 0;
      t.rotation.y = g.driving && t.position.z < 0 ? -g.steer * 0.44 : 0;
    }
    shadow.position.set(vehicle.x, 0.138, vehicle.z);
    shadow.rotation.set(-Math.PI / 2, -vehicle.heading, 0, 'YXZ');
    shadow.material.opacity = 0.55 / (1 + lift * 0.3);
    g.traffic.forEach((t, i) => {
      const model = traffic[i];
      model.visible = dist(g, t) < 165;
      model.position.set(t.x, 0.1, t.z);
      model.rotation.y = -t.heading;
    });
    for (const rotor of rotors) {
      rotor.rotation.z += dt * 0.38;
      rotor.visible = dist(g, rotor.position) < (software ? 183 : hq ? 350 : 236);
    }
    wheel.rotation.z = still ? 0 : clock * 0.18;
    const portrait = camera.aspect < 0.87;
    const wide = clamp(camera.aspect, 0.44, 2.4);
    const goal = g.destination;
    // Chase cam shortens its boom against solid walls rather than clipping through them.
    heading +=
      diff(g.heading - (g.sliding ? clamp(g.slip, -0.9, 0.9) * 0.57 : 0), heading) *
      (still ? 1 : 1 - Math.exp(-dt * 10));
    if (g.speed < 0.2 || Math.abs(diff(g.heading, heading)) > 1.6) heading = g.heading;
    orbit += diff(g.orbit, orbit) * (still ? 1 : 1 - Math.exp(-dt * 15));
    const yaw = preview
      ? g.heading + (portrait ? 0.34 : 0.47) + (still ? 0 : Math.sin(clock * 0.29) * (portrait ? 0.07 : 0.12))
      : heading + orbit + (g.onBoard ? 0.115 : 0);
    let range = preview
      ? portrait
        ? 10.55
        : 8.6
      : !g.driving
        ? high
          ? 8
          : portrait
            ? 5.35
            : 4.36
        : high
          ? 14
          : portrait
            ? 10.6
            : 9.05;
    const dx = -Math.sin(yaw),
      dz = Math.cos(yaw);
    for (const b of nearby(g)) {
      if (b.w < 1) continue;
      for (let i = 1; i < range; i += 0.55)
        if (Math.abs(g.x + dx * i - b.x) < b.w / 2 + 0.4 && Math.abs(g.z + dz * i - b.z) < b.d / 2 + 0.4) {
          range = Math.max(1.18, i - 0.6);
          break;
        }
    }
    const height = preview ? (portrait ? 1.85 : 2.24) : !g.driving ? (high ? 6.4 : 2.32) : high ? 10.2 : 3.85;
    camera.position.set(g.x + dx * range, height + g.y * 0.73, g.z + dz * range);
    const shift = preview ? (portrait ? -0.36 : -1.08 * wide) : 0;
    const lead = preview ? 0.03 : !g.driving ? 1.07 : range < 4 ? 1.6 : 4.8;
    camera.lookAt(
      g.x - dx * lead + dz * shift,
      g.y * 0.62 + (preview ? (portrait ? 1.7 : 1.22) : g.driving ? 0.78 : 1.02),
      g.z - dz * lead - dx * shift,
    );
    camera.fov =
      (preview ? (portrait ? 58 : 45) : high ? 61 : 59) +
      (portrait ? (1 - wide) * 11 : 0) +
      (g.boosting && !still ? 6 : 0);
    camera.updateProjectionMatrix();
    sky(camera.position, g.save.night, clock, g.save.hq && !software);
    rewards.forEach(({ token, ring, beam }, i) => {
      token.visible = !g.race && !g.save.found.includes(i) && (g.target === i || dist(g, finds[i]) < 77);
      if (!token.visible) return;
      ring.position.y = 2.65 + (still ? 0 : Math.sin(clock * 2.6 + i) * 0.32);
      ring.quaternion.copy(camera.quaternion);
      beam.visible = g.target === i;
    });
    gate.visible = !!g.race;
    light.visible = !!g.race;
    if (g.race && goal) {
      gate.position.set(goal.x, 1.6, goal.z);
      gate.rotation.y = Math.atan2(camera.position.x - goal.x, camera.position.z - goal.z);
      light.position.set(goal.x, 21, goal.z);
    }
    burst.visible = g.flash > 0 && !still;
    if (burst.visible) {
      const phase = 1 - g.flash / 0.65;
      for (let i = 0; i < 25; i++) {
        spark.position.set(
          g.x + Math.sin(i * 2.4) * phase * 5,
          1 + phase * (3 + (i % 6)) - phase * phase * 3,
          g.z + Math.cos(i * 2.4) * phase * 5,
        );
        spark.rotation.set(phase * i, i, 0);
        spark.scale.setScalar(1.6 - phase * 1.6);
        spark.updateMatrix();
        burst.setMatrixAt(i, spark.matrix);
      }
      burst.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < streaks.length; i++) {
      const s = streaks[i],
        active = g.boosting;
      if (!active || still) {
        s.visible = false;
        continue;
      }
      const a = (clock * (g.boosting ? 2.3 : 1.8) + i / 32) % 1;
      const side = i % 2 ? 1 : -1,
        x = side * (0.78 + a * 0.35),
        z = 2.26 + a * (g.boosting ? 4.3 : 2.7);
      s.visible = true;
      s.position.set(
        g.x + x * Math.cos(g.heading) - z * Math.sin(g.heading),
        g.y + 0.37 + a * a * 0.71,
        g.z + x * Math.sin(g.heading) + z * Math.cos(g.heading),
      );
      s.rotation.y = -g.heading;
      s.scale.setScalar(g.boosting ? 1 : 0.31);
      s.material.opacity = (1 - a) * 0.9;
      s.material.color.setHex(g.boosting ? 0x66faff : 0xffd17e);
    }
    for (const mesh of sectors) {
      const b = mesh.boundingSphere!;
      mesh.visible = camera.position.distanceTo(b.center) - b.radius < (software ? 170 : hq ? 355 : 225);
    }
    renderer.render(scene, camera);
  }
  return {
    render,
    software,
    dispose: () => {
      scene.traverse((o) => {
        if (o instanceof T.DirectionalLight) o.dispose();
      });
      dispose(scene);
      renderer.dispose();
    },
  };
}
