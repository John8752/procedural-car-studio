import test from 'node:test';
import assert from 'node:assert/strict';
import { createBatch } from '../src/instances.js';
import { hz, phaseAt, traffic } from '../src/traffic.js';

test('Signal countdown reaches the next phase, including all-red intervals', () => {
  for (let tick = 0; tick < 28 * hz; tick++) {
    const lights = phaseAt(tick);
    assert.ok(lights.ns === 'red' || lights.ew === 'red');
    for (const axis of ['ns', 'ew']) {
      const seconds = lights[axis + 'Left'];
      assert.ok(seconds >= 1);
      assert.equal(phaseAt(tick + (seconds - 1) * hz)[axis], lights[axis]);
      assert.notEqual(phaseAt(tick + seconds * hz)[axis], lights[axis]);
    }
  }
});

test('Every vehicle clears the junction, keeping gaps and respecting red lights', () => {
  for (const seed of [1, 2, 7, 37, 101]) {
    const sim = traffic(createBatch(seed));
    const lanes = Map.groupBy(sim.cars, (c) => [c.axis, c.offset].join('/'));
    assert.equal(lanes.size, 16);
    const ahead = new Map();
    for (const lane of lanes.values()) lane.forEach((c, i) => ahead.set(c, lane.at(i - 1)));
    const edges = new Float64Array(sim.cars.length);
    for (let t = 0; t < 2 * 28 * hz; t++) {
      const lights = sim.lights;
      for (const c of sim.cars) edges[c.id] = c.s + c.length / 2;
      sim.step();
      let occupied;
      for (const c of sim.cars) {
        const leader = ahead.get(c);
        const gap = ((140 + leader.s - c.s) % 140) - (c.length + leader.length) / 2;
        assert.ok(gap > 1.34);
        assert.ok(c.v >= 0 && Number.isFinite(c.v));
        if (edges[c.id] < -21 && c.s + c.length / 2 >= -21) assert.notEqual(lights[c.axis], 'red');
        if (Math.abs(c.s) < 15.2 + c.length / 2) {
          if (occupied) assert.equal(occupied, c.axis);
          occupied = c.axis;
        }
      }
      if (t === 28 * hz - 1) assert.ok(sim.cars.every((c) => c.passed > 0));
    }
    assert.ok(sim.cars.every((c) => c.passed >= 2));
    assert.equal(
      sim.passed,
      sim.cars.reduce((sum, c) => sum + c.passed, 0),
    );
  }
});
