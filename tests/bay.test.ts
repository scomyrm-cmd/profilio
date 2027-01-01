import test from 'node:test';
import assert from 'node:assert/strict';
import { Drive, idle, diff, parseSave, initialSave, type Controls } from '../app/play/drive';
import { bounds, cars, courses, dist, finds, land, obstacles } from '../app/play/world';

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
  assert.equal(parseSave('{"car":3}').car, 0);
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
  assert.ok(cars.every((c) => c.need <= g.save.found.length));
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
