import {
  bounds,
  setups,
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
  spots,
  paved,
  type Point,
} from './world';

import { pipe, pipeHeight, pipeSlope, railSpots, ribbon, yard } from './coast';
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
  setup: 0,
  runway: 0,
  jam: 0,
  tricks: 0,
  hq: true,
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
    const setup = v.setup ?? v.car;
    if (Number.isInteger(setup) && setups[setup]?.need <= data.found.length) data.setup = setup;
    data.hq = v.hq !== false;
    data.runway = Number.isSafeInteger(v.runway) && v.runway > 0 && v.runway < 400 ? v.runway : 0;
    data.jam = Number.isSafeInteger(v.jam) && v.jam > 0 ? v.jam : 0;
    data.tricks = Number.isSafeInteger(v.tricks) && v.tricks > 0 ? v.tricks : 0;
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
  mode: 'car' | 'foot' | 'skate' = 'car';
  parked = { ...spawn };
  orbit = 0;
  carPin = false;
  yaw = 0;
  slip = 0;
  braking = false;
  air = 0;
  stunt = '';
  grind = 0;
  combo = 0;
  comboTime = 0;
  skateScore = 0;
  landing = 0;
  kick = 0;
  skateTimer = 0;
  sessionStarted = false;
  private edge = false;
  private grindLock = 0;
  private trailTime = 0;
  private pendingJump = false;
  queueJump() {
    if (!this.driving) this.pendingJump = true;
  }
  private halfTurn = 0;
  private banked = false;
  tracks: { x: number; z: number; heading: number; clock: number }[] = [];
  get onBoard() {
    return this.mode === 'skate';
  }
  get driving() {
    return this.mode === 'car';
  }
  get canEnter() {
    return !this.driving && dist(this, this.parked) <= 4.5;
  }
  get routeName() {
    return this.carPin ? 'Coast GT' : this.target === null ? '' : finds[this.target].name;
  }
  private exitSpot() {
    for (const [side, end] of [
      [-2.12, 0],
      [2.12, 0],
      [-2.1, 1.4],
      [2.1, 1.4],
      [0, 3.4],
      [0, -3.4],
      [-3.2, 0],
      [3.2, 0],
    ]) {
      const cos = Math.cos(this.heading),
        sin = Math.sin(this.heading);
      const p = {
        x: this.x + side * cos - end * sin,
        z: this.z + side * sin + end * cos,
        heading: this.heading,
      };
      if (land.some((r) => bounds(p, r, -0.6)) && !nearby(p).some((o) => bounds(p, o, 0.63))) return p;
    }
  }
  interact() {
    if (this.race) return this.say('Finish or leave the trial first');
    if (this.driving) {
      if (this.speed > 2 || this.y > 0.25 || this.jumpStart)
        return this.say('Stop on level ground to get out', 'Hold the handbrake to stop.', 1.8);
      const spot = this.exitSpot();
      if (!spot) return this.say('Park a little farther from the wall');
      this.parked = { x: this.x, z: this.z, heading: this.heading };
      this.reset(spot);
      this.mode = 'foot';
    } else if (this.canEnter && !this.jumpStart) {
      this.endSession();
      this.reset(this.parked);
      this.mode = 'car';
      this.carPin = false;
    } else {
      this.carPin = true;
      this.say('Car pinned', 'Follow the arrow, or use Recover to return.', 2);
    }
  }
  board() {
    if (this.driving) {
      this.interact();
      if (this.driving) return;
    }
    if (this.jumpStart || this.grind > 0) return;
    this.mode = this.onBoard ? 'foot' : 'skate';
    if (!this.onBoard) {
      this.endSession();
      this.speed = this.forward = this.vx = this.vz = 0;
    }
    this.toastTime = 0;
  }
  travelTo(i: number) {
    const spot = spots[i];
    this.endSession();
    this.race = null;
    this.finish = null;
    this.reset({ ...spot.position });
    this.target = null;
    this.carPin = false;
    this.mode = spot.mode;
    this.parked = { x: this.x - 6, z: this.z + 1, heading: this.heading };
  }
  startSession() {
    this.travelTo(0);
    this.skateScore = 0;
    this.combo = 0;
    this.comboTime = 0;
    this.skateTimer = 60;
    this.sessionStarted = false;
    this.say('60-second skate jam', 'Move to start. Chain tricks and grinds for a multiplier.', 3);
  }
  private endSession() {
    if (this.skateTimer > 0) this.skateScore = 0;
    this.skateTimer = 0;
    this.sessionStarted = false;
    this.combo = 0;
    this.comboTime = 0;
  }
  private award(label: string, points: number) {
    this.combo = this.comboTime > 0 ? Math.min(8, this.combo + 1) : 1;
    this.comboTime = 4.5;
    this.skateScore += points * this.combo;
    if (this.skateScore > this.save.tricks && !this.skateTimer) {
      this.save.tricks = this.skateScore;
      this.persist();
    }
    this.say(label + '  +' + points * this.combo, 'Combo ×' + this.combo, 1.3);
    this.sound('gate');
  }
  private launch(power: number, trick: string) {
    this.jumpStart = { x: this.x, z: this.z };
    this.air = 0;
    this.stunt = trick;
    this.lift = power;
    this.grind = 0;
    this.grindLock = 0.38;
    this.sound('jump');
  }
  private movePerson(dt: number, k: Controls) {
    const turn = +k.right - +k.left,
      skate = this.onBoard;
    const press = this.pendingJump || (k.drift && !this.edge);
    this.pendingJump = false;
    this.edge = k.drift;
    this.grindLock -= dt;
    this.landing = Math.max(0, this.landing - dt);
    this.comboTime = Math.max(0, this.comboTime - dt);
    if (!this.comboTime) this.combo = 0;
    if (this.skateTimer > 0) {
      if (k.gas || k.brake || press) this.sessionStarted = true;
      if (this.sessionStarted) this.skateTimer -= dt;
      if (this.skateTimer <= 0) {
        const record = this.skateScore > this.save.jam;
        if (record) {
          this.save.jam = this.skateScore;
          this.persist();
        }
        const finalScore = this.skateScore;
        this.skateScore = 0;
        this.endSession();
        this.say(
          'Jam finished · ' + finalScore + ' pts',
          record ? 'New personal best!' : 'Best · ' + this.save.jam + ' pts',
          5,
        );
        this.sound('race');
      }
    }
    const rail = railSpots.find(
      (r) => Math.abs(r.x - this.x) < 0.75 && Math.abs(this.z - r.z) < r.length / 2,
    );
    if (this.grind && (!rail || press || this.speed < 2 || turn)) {
      this.award('Rail grind', Math.max(45, Math.round(this.grind * 18)));
      this.launch(press ? 4.2 : 1.6, press ? 'Kickflip' : 'Rail out');
    }
    if (
      skate &&
      rail &&
      !this.grind &&
      this.grindLock <= 0 &&
      this.speed > 2 &&
      Math.abs(Math.cos(this.heading)) > 0.87 &&
      this.y < 0.86 &&
      this.lift <= 0
    ) {
      this.x = rail.x;
      this.heading = Math.cos(this.heading) > 0 ? 0 : Math.PI;
      this.grind = 0.01;
      this.y = 0.66;
      this.jumpStart = null;
      this.lift = 0;
      this.pitch = 0;
    }
    if (!this.jumpStart && !this.grind && press) {
      this.launch(
        skate ? 5.2 : 4.6,
        skate ? (turn ? 'Pop shove-it' : k.boost ? 'Kickflip' : 'Ollie') : 'Jump',
      );
    } else if (skate && this.jumpStart && press && this.stunt === 'Air' && this.lift > -0.75) {
      this.stunt = turn ? 'Pop shove-it' : 'Kickflip';
      this.air = 0;
    }
    this.steer += (turn - this.steer) * dt * 11;
    if (this.halfTurn > 0) {
      const a = Math.min(this.halfTurn, dt * 3.5);
      this.heading += a;
      this.halfTurn -= a;
    } else if (!this.grind)
      this.heading += this.steer * (skate ? 2.48 : 3.15) * dt * (this.jumpStart ? 0.5 : 1);
    const sx = Math.sin(this.heading),
      cz = Math.cos(this.heading);
    if (!this.jumpStart) {
      const max = skate ? (k.boost ? 15 : 10.7) : k.boost ? 8 : 4.3;
      const target = k.gas ? max : k.brake ? (skate ? -3 : -3.6) : 0;
      const a = skate ? (!k.gas && !k.brake ? 1.35 : k.brake ? 13 : 6.4) : 30;
      this.forward += clamp(target - this.forward, -a * dt, a * dt);
      this.vx = this.forward * sx;
      this.vz = -this.forward * cz;
    }
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.resolve();
    this.speed = Math.hypot(this.vx, this.vz);
    this.forward = this.vx * sx - this.vz * cz;
    this.travel += this.forward * dt;
    this.kick = (this.kick + this.speed * dt * (skate ? 0.83 : 2.2)) % (Math.PI * 2);
    if (this.grind) {
      this.grind += dt * this.speed;
      return;
    }
    const ramp = ramps.find((r) => Math.abs(this.x - r.x) < 4.7 && Math.abs(this.z - r.z) < 6.6);
    const inPipe = bounds(this, pipe);
    const height = ramp ? 2.5 * (1 - Math.abs(this.z - ramp.z) / 6.6) : inPipe ? pipeHeight(this.z) : 0;
    const slope = ramp ? -Math.sign(this.z - ramp.z) * 0.38 : inPipe ? pipeSlope(this.z) : 0;
    if (!this.jumpStart) {
      this.pitch = skate ? Math.atan(-slope * cz) : 0;
      if (
        skate &&
        this.speed > 4 &&
        inPipe &&
        Math.abs(this.z - pipe.z) <= 16 &&
        height > 2.8 &&
        this.vz * slope > 1
      ) {
        // Above the coping turn back towards the bowl and roll down the opposite way.
        this.launch(6.3, 'Air');
        this.halfTurn = Math.PI;
        this.banked = true;
        this.vx = 0;
        this.vz = 0;
      } else if (skate && this.speed > 4 && this.vz * slope > 1 && ramp && height > 2.42) {
        this.launch(5.6 + Math.min(4.6, this.speed * 0.32), 'Air');
      } else if (this.y - height > 0.17) this.launch(0, skate ? 'Drop' : 'Jump');
      else this.y = height;
    }
    if (this.jumpStart) {
      this.air += dt;
      this.lift -= 13.5 * dt;
      this.y += this.lift * dt;
      this.pitch *= 0.96;
      if (this.y <= height && this.lift < 0) {
        if (skate && this.stunt !== 'Rail out' && this.stunt !== 'Drop') {
          const score =
            this.stunt === 'Kickflip'
              ? 140
              : this.stunt === 'Pop shove-it'
                ? 170
                : this.stunt === 'Air'
                  ? 95
                  : 40;
          this.award(this.stunt, score + Math.round(dist(this.jumpStart, this) * 4));
        }
        if (this.banked) {
          this.banked = false;
          this.heading += this.halfTurn;
          this.halfTurn = 0;
          this.forward = 8;
          this.vx = Math.sin(this.heading) * 8;
          this.vz = -Math.cos(this.heading) * 8;
        }
        this.y = height;
        this.jumpStart = null;
        this.lift = this.air = 0;
        this.landing = 0.26;
        this.stunt = '';
      }
    }
  }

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
    if (this.carPin) return this.parked;
    return this.target === null ? null : finds[this.target];
  }
  say(title: string, detail = '', duration = 3) {
    this.toast = title;
    this.detail = detail;
    this.toastTime = duration;
  }
  reset(p = spawn) {
    this.pendingJump = false;
    this.banked = false;
    this.halfTurn = 0;
    this.yaw = this.slip = this.air = this.grind = this.grindLock = this.landing = 0;
    this.stunt = '';
    this.edge = false;
    this.braking = false;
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
    this.endSession();
    this.mode = 'car';
    this.carPin = false;
    this.reset(courses[i].start);
    this.race = { course: i, next: 0, elapsed: 0, started: false };
    this.finish = null;
  }
  rescue() {
    if (!this.driving) {
      if (this.skateTimer) {
        this.startSession();
        return;
      }
      const mode = this.mode;
      this.reset(this.parked);
      this.mode = 'car';
      this.interact();
      if (mode === 'skate' && !this.driving) this.board();
      this.carPin = false;
      this.say('Back at your car', '', 1.4);
      return;
    }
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
      .concat(
        ribbon.map((p, i) => {
          const q = ribbon[(i + 1) % ribbon.length];
          return { ...p, heading: Math.atan2(q.x - p.x, p.z - q.z) };
        }),
      )
      .sort((a, b) => dist(a, this) - dist(b, this))[0];
    if (bounds(this, yard)) this.travelTo(1);
    else this.reset(nearest);
    this.say('Back on the road', '', 1.5);
  }
  private collect(i: number) {
    this.save.found.push(i);
    if (this.target === i) this.target = null;
    const prize = setups.find((c) => c.need === this.save.found.length);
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
      this.say('All 16 found!', 'You explored every corner of Bouya Bay.', 6);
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
    if (this.driving && vec < -6 && this.crashTime <= 0) {
      this.crashTime = 0.45;
      this.sound('crash');
      this.boostTime = 0;
    }
  }
  private resolve() {
    // Project the car back onto land. Adjacent pieces overlap at the bridge ends.
    const clearance = this.driving ? 1.48 : 0.43;
    if (this.driving === false && this.y < 1.4) {
      const cos = Math.cos(this.parked.heading),
        sin = Math.sin(this.parked.heading),
        x = this.x - this.parked.x,
        z = this.z - this.parked.z;
      const dx = x * cos + z * sin,
        dz = z * cos - x * sin;
      const a = 1.56 - Math.abs(dx),
        b = 2.65 - Math.abs(dz);
      if (a > 0 && b > 0) {
        const nx = a < b ? Math.sign(dx || 1) * cos : -Math.sign(dz || 1) * sin;
        const nz = a < b ? Math.sign(dx || 1) * sin : Math.sign(dz || 1) * cos;
        this.x += nx * Math.min(a, b);
        this.z += nz * Math.min(a, b);
        this.bump(nx, nz);
      }
    }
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
      const a = b.w * 0.5 + clearance - Math.abs(dx),
        c = b.d * 0.5 + clearance - Math.abs(dz);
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
    if (!this.driving) this.movePerson(dt, k);
    else this.moveCar(dt, k);
    for (const t of this.traffic) {
      t[t.axis] += t.velocity * dt;
      if (Math.abs(t[t.axis]) > 336) t[t.axis] = -Math.sign(t[t.axis]) * 336;
      if (!this.driving || this.y > 1.5 || dist(this, t) > 3.35 || this.crashTime > 0 || this.speed < 3)
        continue;
      this.crashTime = 1;
      this.sound('horn');
      this.vx *= 0.68;
      this.vz *= 0.68;
    }
    if (this.race) {
      if (this.race.started && dist(this, this.destination!) < 12) this.checkpoint();
    } else
      finds.forEach((item, i) => {
        if (!this.save.found.includes(i) && dist(this, item) < 4.8) this.collect(i);
      });
  }
  private moveCar(dt: number, k: Controls) {
    const prevZ = this.z;
    const tune = setups[this.save.setup];
    const asphalt = paved(this);
    const grounded = !this.jumpStart;
    const turn = Number(k.right) - Number(k.left);
    this.steer += (turn - this.steer) * dt * 10;
    this.braking = k.brake || k.drift;
    const sx = Math.sin(this.heading),
      cz = Math.cos(this.heading);
    let f = this.vx * sx - this.vz * cz,
      l = this.vx * cz + this.vz * sx;
    const throttle = +k.gas - +k.brake;
    this.boosting = this.boostTime > 0 || (k.boost && f > 2 && this.tank > 0 && k.gas);
    this.tank = clamp(
      this.tank + dt * (this.boosting && this.boostTime <= 0 ? -32 : this.sliding ? 24 : k.boost ? 0 : 9),
      0,
      100,
    );
    if (grounded) {
      const cap = tune.max * (asphalt || this.save.setup === 1 ? 1 : 0.79) + (this.boosting ? 17 : 0);
      if (throttle && throttle * f < 0) f += throttle * dt * 32;
      else if (throttle)
        f += throttle * dt * (throttle < 0 ? 11 : tune.acceleration + (this.boosting ? 14 : 0));
      else f = Math.sign(f) * Math.max(0, Math.abs(f) - dt * (3.9 + 0.12 * Math.abs(f)));
      if (f > cap) f = Math.max(cap, f - dt * 36);
      f = Math.max(f, -13);
      if (k.drift) f = Math.sign(f) * Math.max(0, Math.abs(f) - dt * (k.gas ? 8 : 22));
      // Bicycle model. Resolve front and rear tyre slip at their separate
      // contact patches. The rear has less lateral grip under handbraking.
      const u = Math.max(4, Math.abs(f)),
        wheelbase = 2.94;
      const rack = this.steer * clamp((tune.turn * wheelbase) / (u + 2.6), 0.12, 0.59);
      const frontSlip = rack * Math.sign(f) - Math.atan2(l + 1.34 * this.yaw, u);
      const rearSlip = -Math.atan2(l - 1.6 * this.yaw, u);
      const grip = asphalt ? 1 : this.save.setup === 1 ? 0.91 : 0.72;
      const weight = k.brake && f > 0 ? 1.14 : 1;
      const frontLimit = 15.6 * grip * weight;
      const rearLimit = 16.8 * grip * (k.drift ? 0.14 : 1 / weight) * (this.save.setup === 2 ? 0.85 : 1);
      const front = frontLimit * Math.tanh(frontSlip * 9.1);
      const rear = rearLimit * Math.tanh(rearSlip * (6 + tune.grip * 0.6));
      const angle = Math.atan2(-l, u);
      const drift = k.drift && f > 5;
      const targetYaw = (Math.tan(rack) * f) / wheelbase;
      const restoring = drift ? 2.7 : 6.8;
      const yawAcceleration =
        (1.34 * front - 1.6 * rear) / 2.5 + (targetYaw - this.yaw) * restoring - angle * (drift ? 4 : 9);
      this.yaw = clamp(this.yaw + dt * yawAcceleration, -2.5, 2.5);
      if (Math.abs(f) < 5) this.yaw += (targetYaw - this.yaw) * dt * 22;
      // Keep velocity in world space as the chassis rotates under it.
      l += (front + rear) * dt;
      l *= Math.exp(-dt * (u <= 5 ? 9 : drift ? 0.14 : 1.65));
      this.vx = f * sx + l * cz;
      this.vz = -f * cz + l * sx;
      this.heading += this.yaw * dt;
    } else this.heading += this.yaw * dt * 0.28;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.resolve();
    if (Math.abs(this.x + 1270) < 13 && prevZ > 43 !== this.z > 43) {
      const kmh = Math.round(Math.hypot(this.vx, this.vz) * 3.6);
      if (kmh > this.save.runway) {
        this.save.runway = kmh;
        this.persist();
        this.sound('race');
      }
      this.say('Speed trap · ' + kmh + ' km/h', 'Best · ' + this.save.runway + ' km/h', 2.5);
    }
    this.forward = this.vx * Math.sin(this.heading) - this.vz * Math.cos(this.heading);
    this.speed = Math.hypot(this.vx, this.vz);
    this.travel += this.forward * dt;
    this.slip = Math.atan2(
      -this.vx * Math.cos(this.heading) - this.vz * Math.sin(this.heading),
      Math.max(1, Math.abs(this.forward)),
    );
    this.sliding =
      grounded && this.speed > 6 && this.forward > 2 && Math.abs(this.slip) > (this.sliding ? 0.105 : 0.17);
    if (this.sliding) {
      this.trailTime -= dt;
      if (this.trailTime <= 0) {
        this.tracks.push({ x: this.x, z: this.z, heading: this.heading, clock: this.clock });
        if (this.tracks.length > 150) this.tracks.shift();
        this.trailTime = 0.033;
      }
    }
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
      if (bounds(this, pipe)) {
        this.y = pipeHeight(this.z);
        this.pitch = -Math.atan(pipeSlope(this.z) * cz);
      }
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
  }
}
