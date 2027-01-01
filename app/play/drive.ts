import {
  bounds,
  cars,
  courses,
  dist,
  finds,
  land,
  nearby,
  pads,
  paints,
  ramps,
  roads,
  spawn,
  type Point,
} from './world';

export const saveKey = 'bouya-bay:v1';
export type Controls = {
  gas: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  drift: boolean;
  boost: boolean;
};
export const idle = (): Controls => ({
  gas: false,
  brake: false,
  left: false,
  right: false,
  drift: false,
  boost: false,
});
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const diff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const time = (s: number) => {
  const hundredths = Math.round(s * 100);
  return Math.floor(hundredths / 6000) + ':' + ((hundredths % 6000) / 100).toFixed(2).padStart(5, '0');
};
export const initialSave = () => ({
  found: [] as number[],
  car: 0,
  paint: 0,
  night: false,
  sound: true,
  bests: courses.map(() => 0),
  jump: 0,
  slide: 0,
});
export type Save = ReturnType<typeof initialSave>;
export function parseSave(raw: string | null): Save {
  const data = initialSave();
  try {
    const v = JSON.parse(raw || '{}');
    if (Array.isArray(v.found)) data.found = finds.map((_, i) => i).filter((i) => v.found.includes(i));
    if (Number.isInteger(v.car) && cars[v.car]?.need <= data.found.length) data.car = v.car;
    if (Number.isInteger(v.paint) && paints[v.paint]) data.paint = v.paint;
    const record = (v: number) => (Number.isFinite(v) && v > 0 && v < 86400 ? v : 0);
    data.night = v.night === true;
    data.sound = v.sound !== false;
    data.bests = courses.map((_, i) => record(v.bests?.[i]));
    data.jump = record(v.jump);
    data.slide = record(v.slide);
  } catch {
    /* A bad or outdated save should never block a new drive. */
  }
  return data;
}
export type Sound = 'pickup' | 'boost' | 'crash' | 'race' | 'gate' | 'jump' | 'horn';
type Traffic = Point & { heading: number; velocity: number; axis: 'x' | 'z' };
export function createTraffic(): Traffic[] {
  return Array.from({ length: 20 }, (_, i) => {
    const horizontal = i % 2 === 0,
      line = [-300, -200, -100, 100, 200, 300, 0, -100, 200, -200][Math.floor(i / 2)];
    const side = i % 4 < 2 ? 1 : -1;
    const moving = ((i * 157) % 565) - 277;
    return {
      x: horizontal ? moving : line + side * 3.6,
      z: horizontal ? line + side * 3.6 : moving,
      heading: horizontal ? (side * Math.PI) / 2 : side > 0 ? 0 : Math.PI,
      velocity: (horizontal ? 1 : -1) * side * (9 + (i % 7)),
      axis: horizontal ? 'x' : 'z',
    };
  });
}

export class Drive {
  x = spawn.x;
  z = spawn.z;
  heading = 0;
  vx = 0;
  vz = 0;
  steer = 0;
  speed = 0;
  forward = 0;
  y = 0;
  lift = 0;
  pitch = 0;
  travel = 0;
  tank = 100;
  boosting = false;
  boostTime = 0;
  sliding = false;
  slide = 0;
  clock = 0;
  crashTime = 0;
  flash = 0;
  jumpStart: Point | null = null;
  traffic = createTraffic();
  target: number | null = null;
  race: { course: number; next: number; elapsed: number; started: boolean } | null = null;
  finish: { course: number; elapsed: number; record: boolean } | null = null;
  toast = '';
  detail = '';
  toastTime = 0;
  constructor(
    public save: Save,
    public persist: () => void = () => {},
    public sound: (s: Sound) => void = () => {},
  ) {
    if (!save.found.includes(0)) this.target = 0;
  }
  get destination() {
    if (this.race) return courses[this.race.course].points[this.race.next];
    return this.target === null ? null : finds[this.target];
  }
  say(title: string, detail = '', duration = 3) {
    this.toast = title;
    this.detail = detail;
    this.toastTime = duration;
  }
  reset(p = spawn) {
    this.x = p.x;
    this.z = p.z;
    this.heading = p.heading;
    this.travel = 0;
    this.crashTime = 0;
    this.speed =
      this.vx =
      this.vz =
      this.forward =
      this.steer =
      this.pitch =
      this.lift =
      this.y =
      this.slide =
      this.boostTime =
        0;
    this.boosting = this.sliding = false;
    this.jumpStart = null;
    this.tank = 100;
    this.toastTime = 0;
  }
  startRace(i: number) {
    this.reset(courses[i].start);
    this.race = { course: i, next: 0, elapsed: 0, started: false };
    this.finish = null;
  }
  rescue() {
    if (this.race) {
      this.startRace(this.race.course);
      return;
    }
    // Choose the closest stretch of asphalt, including the bridge and Moon Island.
    const nearest = roads
      .map((r) => ({
        x: clamp(this.x, r.x - r.w / 2 + 6, r.x + r.w / 2 - 6),
        z: clamp(this.z, r.z - r.d / 2 + 6, r.z + r.d / 2 - 6),
        heading: r.d > r.w ? 0 : Math.PI / 2,
      }))
      .sort((a, b) => dist(a, this) - dist(b, this))[0];
    this.reset(nearest);
    this.say('Back on the road', '', 1.5);
  }
  private collect(i: number) {
    this.save.found.push(i);
    if (this.target === i) this.target = null;
    const prize = cars.find((c) => c.need === this.save.found.length);
    this.say(
      finds[i].name + '  ·  ' + finds[i].interest,
      prize
        ? prize.name + ' unlocked in Garage!'
        : this.save.found.length === 1
          ? 'Open the map for your next clue.'
          : finds[i].note,
      4,
    );
    if (this.save.found.length === finds.length)
      this.say('All 12 found!', 'Orbit X unlocked. Take it for a spin in Garage.', 6);
    this.flash = 0.65;
    this.tank = 100;
    this.sound('pickup');
    this.persist();
  }
  private checkpoint() {
    const r = this.race!;
    r.next++;
    this.tank = Math.min(100, this.tank + 22);
    if (r.next < courses[r.course].points.length) {
      this.sound('gate');
      return;
    }
    const old = this.save.bests[r.course];
    const record = !old || r.elapsed < old;
    if (record) {
      this.save.bests[r.course] = r.elapsed;
      this.persist();
    }
    this.finish = { course: r.course, elapsed: r.elapsed, record };
    this.race = null;
    this.sound('race');
  }
  private bump(nx: number, nz: number) {
    const vec = nx * this.vx + nz * this.vz;
    if (vec >= 0) return;
    this.vx -= nx * vec * 1.2;
    this.vz -= nz * vec * 1.2;
    if (vec < -6 && this.crashTime <= 0) {
      this.crashTime = 0.45;
      this.sound('crash');
      this.boostTime = 0;
    }
  }
  private resolve() {
    // Project the car back onto land. Adjacent pieces overlap at the bridge ends.
    if (
      !land.some((r) => bounds(this, r, -1.55)) &&
      !(this.x > 345 && this.x < 495 && Math.abs(this.z) < 8.45)
    ) {
      let best = Infinity,
        x = this.x,
        z = this.z;
      for (const r of land) {
        const px = clamp(this.x, r.x - r.w / 2 + 1.55, r.x + r.w / 2 - 1.55);
        const pz = clamp(this.z, r.z - r.d / 2 + 1.55, r.z + r.d / 2 - 1.55);
        const d = Math.hypot(px - this.x, pz - this.z);
        if (d < best) {
          best = d;
          x = px;
          z = pz;
        }
      }
      if (best > 0) this.bump((x - this.x) / best, (z - this.z) / best);
      this.x = x;
      this.z = z;
    }
    for (const b of nearby(this)) {
      const dx = this.x - b.x,
        dz = this.z - b.z;
      const a = b.w * 0.5 + 1.48 - Math.abs(dx),
        c = b.d * 0.5 + 1.48 - Math.abs(dz);
      if (a <= 0 || c <= 0) continue;
      if (a < c) {
        const side = dx < 0 ? -1 : 1;
        this.x += side * a;
        this.bump(side, 0);
      } else {
        const side = dz < 0 ? -1 : 1;
        this.z += side * c;
        this.bump(0, side);
      }
    }
  }
  // Called at a fixed 120 Hz so boost, turn radius and collisions don't depend on display refresh.
  step(dt: number, k: Controls) {
    this.clock += dt;
    this.toastTime -= dt;
    this.crashTime -= dt;
    this.flash = Math.max(0, this.flash - dt);
    this.boostTime = Math.max(0, this.boostTime - dt);
    if (this.race) {
      if (k.gas || k.brake) this.race.started = true;
      if (this.race.started) this.race.elapsed += dt;
    }
    const car = cars[this.save.car];
    const road = roads.some((r) => bounds(this, r));
    const grounded = this.y <= 0 && !this.jumpStart;
    const turn = Number(k.right) - Number(k.left);
    this.steer += (turn - this.steer) * dt * 10;
    const reverse = this.forward < -0.4;
    this.sliding = grounded && k.drift && this.speed > 7 && Math.abs(this.steer) > 0.12;
    this.heading +=
      this.steer *
      car.turn *
      (reverse ? -1 : 1) *
      Math.min(1, this.speed / 5) *
      (1 - 0.38 * Math.min(1, this.speed / 38)) *
      (this.sliding ? 1.5 : 1) *
      (grounded ? 1 : 0.32) *
      dt;
    const sx = Math.sin(this.heading),
      cz = Math.cos(this.heading);
    let f = this.vx * sx - this.vz * cz,
      l = this.vx * cz + this.vz * sx;
    const throttle = Number(k.gas) - Number(k.brake);
    this.boosting = this.boostTime > 0 || (k.boost && f > 2 && this.tank > 0 && k.gas);
    this.tank = clamp(
      this.tank + dt * (this.boosting && this.boostTime <= 0 ? -32 : this.sliding ? 24 : k.boost ? 0 : 9),
      0,
      100,
    );
    if (grounded) {
      const cap = car.max * (road || this.save.car === 1 ? 1 : 0.79) + (this.boosting ? 17 : 0);
      if (throttle && throttle * f < 0) f += throttle * dt * 36;
      else if (throttle)
        f += throttle * dt * (throttle < 0 ? 11 : car.acceleration + (this.boosting ? 14 : 0));
      else f = Math.sign(f) * Math.max(0, Math.abs(f) - dt * (3.9 + 0.12 * Math.abs(f)));
      if (f > cap) f = Math.max(cap, f - dt * 36);
      f = Math.max(f, -13);
      if (k.drift) f *= 1 - (k.gas ? 0.48 : 1.9) * dt;
      l *= 1 - Math.min(1, dt * (this.sliding ? 2.8 : car.grip));
    }
    this.vx = f * sx + l * cz;
    this.vz = -f * cz + l * sx;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    for (const t of this.traffic) {
      t[t.axis] += t.velocity * dt;
      if (Math.abs(t[t.axis]) > 336) t[t.axis] = -Math.sign(t[t.axis]) * 336;
      if (this.y > 1.5 || dist(this, t) > 3.35 || this.crashTime > 0 || this.speed < 3) continue;
      this.crashTime = 1;
      this.sound('horn');
      this.vx *= 0.68;
      this.vz *= 0.68;
    }
    this.resolve();
    this.forward = this.vx * sx - this.vz * cz;
    this.speed = Math.hypot(this.vx, this.vz);
    this.travel += this.forward * dt;
    if (this.sliding) this.slide += this.speed * dt;
    else if (this.slide > 0) {
      if (this.slide > this.save.slide && this.slide > 5) {
        this.save.slide = this.slide;
        this.persist();
        if (this.toastTime <= 0) this.say('Best drift · ' + Math.floor(this.slide) + ' m', '', 1.7);
      }
      this.slide = 0;
    }
    if (!this.jumpStart) {
      this.y = 0;
      this.pitch = 0;
      for (const r of ramps) {
        const along = (this.z - r.z) * r.dir;
        if (Math.abs(this.x - r.x) > 4.6 || Math.abs(along) > 6.6) continue;
        this.y = 2.5 * (1 - Math.abs(along) / 6.6);
        this.pitch = -Math.sign(along) * r.dir * -cz * 0.32;
        if (Math.abs(along) < 0.55 && Math.abs(this.vz) > 9) {
          this.lift = 5 + Math.abs(this.vz) * 0.15;
          this.jumpStart = { x: this.x, z: this.z };
          this.sound('jump');
        }
      }
    } else {
      this.lift -= 18 * dt;
      this.y += this.lift * dt;
      this.pitch = clamp(this.lift * 0.027, -0.24, 0.28);
      if (this.y <= 0) {
        const d = dist(this, this.jumpStart);
        this.jumpStart = null;
        this.pitch = this.y = this.lift = 0;
        if (d > this.save.jump) {
          this.save.jump = d;
          this.persist();
        }
        if (this.toastTime <= 0) this.say('Air time · ' + Math.round(d) + ' m', '', 1.75);
      }
    }
    if (this.speed > 4 && this.boostTime <= 0 && pads.some((p) => dist(this, p) < 4)) {
      this.boostTime = 1.6;
      this.tank = 100;
      this.sound('boost');
    }
    if (this.race) {
      if (this.race.started && dist(this, this.destination!) < 12) this.checkpoint();
    } else
      finds.forEach((item, i) => {
        if (!this.save.found.includes(i) && dist(this, item) < 4.8) this.collect(i);
      });
  }
}
