import test from 'node:test';
import assert from 'node:assert/strict';
import { Drive, idle, diff, parseSave, initialSave, type Controls } from '../app/play/drive';
import { bounds, setups, courses, dist, finds, land, obstacles } from '../app/play/world';

function drive(g: Drive, seconds: number, keys: Partial<Controls>) {
  for (let n = 0; n < seconds * 120; n++) g.step(1 / 120, { ...idle(), ...keys });
}
test('the first find is on the tutorial straight, cannot be collected twice, and persists', () => {
  const g = new Drive(initialSave());
  drive(g, 2.6, { gas: true });
  assert.deepEqual(g.save.found, [0]);
  assert.equal(g.target, null);
  g.reset();
  drive(g, 2.6, { gas: true });
  assert.deepEqual(g.save.found, [0]);
  assert.deepEqual(parseSave(JSON.stringify(g.save)), g.save);
  assert.deepEqual(parseSave('{}'), initialSave());
  assert.deepEqual(parseSave('bad JSON'), initialSave());
  assert.deepEqual(parseSave('{"found":[10,10,99],"car":3,"paint":-1}').found, [10]);
  assert.equal(parseSave('{"car":3}').setup, 0);
});
test('every token has a clear driving path from spawn', () => {
  // Search the map at car-sized intervals with additional clearance at each wall.
  const queue = [{ x: 4, z: 264 }],
    seen = new Set<number>(),
    left = new Set(finds);
  for (const p of queue) {
    for (const target of left) if (dist(p, target) < 4.7) left.delete(target);
    for (const [x, z] of [
      [p.x + 4, p.z],
      [p.x - 4, p.z],
      [p.x, p.z + 4],
      [p.x, p.z - 4],
    ]) {
      const k = x + z * 2000;
      if (seen.has(k)) continue;
      seen.add(k);
      if (!land.some((r) => bounds({ x, z }, r, -2)) && !(x > 340 && x < 500 && Math.abs(z) < 6)) continue;
      if (!obstacles.some((o) => bounds({ x, z }, o, 2.5))) queue.push({ x, z });
    }
  }
  assert.deepEqual([...left], []);
  const g = new Drive(initialSave());
  for (const f of finds) {
    g.reset({ ...f, heading: 0 });
    drive(g, 0.02, {});
  }
  assert.equal(g.save.found.length, finds.length);
  assert.ok(setups.every((c) => c.need <= g.save.found.length));
});
test('coast rails, recovery, reversing, drift, boost and jumps work', () => {
  const g = new Drive(initialSave());
  g.reset({ x: 3, z: 321, heading: Math.PI });
  drive(g, 3, { gas: true, boost: true });
  assert.ok(g.z <= 348.46 && g.z > 342);
  g.rescue();
  assert.equal(g.speed, 0);
  g.reset();
  drive(g, 0.8, { brake: true });
  assert.ok(g.z > 265);
  g.reset();
  drive(g, 1.2, { gas: true, boost: true });
  assert.ok(g.tank < 100 && g.boosting);
  drive(g, 0.4, { gas: true, right: true, drift: true });
  assert.ok(g.slide > 0 && g.heading > 0);
  g.reset({ x: 150, z: 210, heading: 0 });
  drive(g, 2.2, { gas: true });
  assert.ok(g.y > 1);
  drive(g, 1.4, { gas: true });
  assert.ok(g.save.jump > 10);
});
for (const [id, course] of courses.entries()) {
  test('complete ' + course.name + ' under steering and throttle control', () => {
    const g = new Drive(initialSave());
    g.startRace(id);
    drive(g, 2, {});
    assert.equal(g.race?.elapsed, 0);
    for (let n = 0; n < 120 * 130 && g.race; n++) {
      const a = g.destination!,
        b = course.points[g.race.next + 1] ?? a;
      const need = diff(Math.atan2(a.x - g.x, g.z - a.z), g.heading);
      const turn = Math.abs(diff(Math.atan2(b.x - a.x, a.z - b.z), g.heading));
      const speed = Math.abs(need) > 0.28 ? 12 : turn > 0.45 && dist(g, a) < 43 ? 16 : 39;
      g.step(1 / 120, {
        ...idle(),
        gas: g.speed < speed,
        brake: g.speed > speed + 1,
        right: need > 0.04,
        left: need < -0.04,
      });
    }
    assert.ok(g.finish?.record);
    assert.equal(g.save.bests[id], g.finish.elapsed);
    assert.equal(g.save.found.length, 0);
    g.startRace(id);
    drive(g, 2, { gas: true });
    g.rescue();
    assert.equal(g.race?.elapsed, 0);
  });
}
test('walk, find the parked GT, recover and re-enter the same car', () => {
  const g = new Drive(initialSave());
  g.interact();
  assert.equal(g.mode, 'foot');
  const car = { ...g.parked };
  assert.ok(g.canEnter);
  drive(g, 2, { gas: true, boost: true });
  assert.ok(!g.canEnter);
  g.board();
  assert.equal(g.mode, 'skate');
  drive(g, 1, { gas: true });
  g.interact();
  assert.ok(g.carPin);
  assert.deepEqual(g.destination, car);
  g.rescue();
  assert.ok(g.canEnter);
  assert.equal(g.mode, 'skate');
  g.interact();
  assert.equal(g.mode, 'car');
  assert.equal(g.x, car.x);
  assert.equal(g.z, car.z);
  drive(g, 1, { gas: true });
  g.interact();
  assert.equal(g.mode, 'car');
  drive(g, 2, { drift: true });
  g.interact();
  assert.equal(g.mode, 'foot');
  assert.ok(!g.carPin);
});
test('skate jam, kickflip, combo reset and saved best', () => {
  const g = new Drive(initialSave());
  g.startSession();
  drive(g, 4, {});
  assert.equal(g.skateTimer, 60);
  drive(g, 0.1, { drift: true, boost: true });
  assert.equal(g.stunt, 'Kickflip');
  assert.ok(g.y > 0);
  drive(g, 1, {});
  assert.equal(g.skateScore, 140);
  drive(g, 0.1, { drift: true, left: true });
  assert.equal(g.stunt, 'Pop shove-it');
  drive(g, 1, {});
  assert.equal(g.combo, 2);
  assert.equal(g.skateScore, 480);
  drive(g, 5, {});
  assert.equal(g.combo, 0);
  drive(g, 54, {});
  assert.equal(g.skateTimer, 0);
  assert.equal(parseSave(JSON.stringify(g.save)).jam, 480);
  assert.equal(g.skateScore, 0);
  g.startSession();
  g.startRace(0);
  assert.equal(g.skateTimer, 0);
  assert.ok(g.driving);
  g.board();
  assert.ok(g.driving);
});
test('launch off a ramp and grind a rail, with points on landing and on exit', () => {
  const g = new Drive(initialSave());
  g.travelTo(0);
  drive(g, 2.3, { gas: true });
  assert.ok(g.y > 2);
  assert.equal(g.stunt, 'Air');
  drive(g, 0.1, { gas: true, drift: true });
  assert.equal(g.stunt, 'Kickflip');
  drive(g, 1.6, { gas: true });
  assert.ok(g.skateScore >= 140);
  assert.equal(g.y, 0);
  g.reset({ x: 168, z: 168, heading: 0 });
  drive(g, 1.8, { gas: true });
  assert.ok(g.grind > 2);
  assert.equal(g.y, 0.66);
  const first = g.skateScore;
  drive(g, 0.1, { drift: true });
  assert.ok(!g.grind);
  assert.ok(g.skateScore > first);
  assert.equal(g.stunt, 'Kickflip');
});
test('slip depends on steering and traction, leaving two tyre traces only in a slide', () => {
  const g = new Drive(initialSave());
  g.travelTo(1);
  drive(g, 1.6, { gas: true });
  assert.equal(g.tracks.length, 0);
  drive(g, 0.6, { gas: true, right: true, drift: true });
  const slip = g.slip;
  assert.ok(slip > 0.17);
  assert.ok(g.tracks.length >= 4);
  assert.ok(g.slide > 0);
  drive(g, 0.32, { left: true });
  assert.ok(Math.abs(g.slip) < slip);
  drive(g, 1.4, {});
  assert.ok(!g.sliding);
  assert.ok(g.save.slide > 5);
  assert.equal(parseSave('{"car":2,"found":[0,1,2,3,4,5,6],"paint":4}').setup, 2);
});
test('speed trap records a run and the half-pipe returns the board to the bowl', () => {
  const g = new Drive(initialSave());
  g.travelTo(4);
  drive(g, 8, { gas: true });
  assert.ok(g.save.runway > 110);
  g.travelTo(5);
  drive(g, 2.55, { gas: true });
  assert.ok(g.y > 3);
  drive(g, 1.6, { gas: true });
  assert.ok(g.skateScore > 0);
  assert.ok(g.z > 122 && g.z < 151);
  assert.ok(Math.cos(g.heading) < -0.98);
});
