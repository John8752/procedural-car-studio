import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { pack } from '../src/pack.js';
import { designs, colors, sections } from '../src/recipes.js';
import { decode } from '../src/art.js';
import { initialFleet, generate, families, models, reference } from '../src/fleet.js';
import { makeCar, disposeModel, limits, validate, coat } from '../src/car.js';

test('Every bit-packed value round trips without changing the control points', () => {
  const bytes = pack();
  assert.equal(bytes.length, 379);
  const { presets, palette, profiles } = decode(bytes);
  assert.deepEqual(
    Object.values(presets).map((c) => [
      ...[c.wheelbase, c.width, c.height, c.radius].map((x) => Math.round(x * 1000)),
      c.style,
      c.kit,
      c.face,
      c.roofColor,
      c.stripe,
      c.color,
    ]),
    designs,
  );
  assert.deepEqual(
    palette.map((c) => parseInt(c.slice(1), 16)),
    colors,
  );
  for (const [name, points] of Object.entries(sections)) {
    assert.deepEqual(
      profiles[name],
      points.map((pair) => pair.map((n) => n / 1000)),
    );
  }
  assert.throws(() => decode(bytes.subarray(0, -1)), /Incomplete/);
});

test('Generation covers four styles with distinct paint choices per batch', () => {
  for (const key in families)
    for (let i = 0; i < 80; i++) {
      const cars = generate(key);
      assert.equal(cars.length, 7);
      assert.equal(new Set(cars.map((c) => c.color)).size, 7);
      for (const c of cars) {
        validate(c);
        if (key === 'sport') assert.equal(c.kit, 'sport');
        if (key === 'wild') assert.equal(c.kit, 'trail');
        if (key === 'classic') assert.equal(c.kit, 'street');
      }
    }
});

test('All bodies and extreme dimensions have finite geometry and four grounded wheels', () => {
  for (const base of initialFleet())
    for (const variation of [null, 0, 1]) {
      const c = { ...base };
      if (variation !== null) for (const [k, v] of Object.entries(limits)) c[k] = v[variation];
      const car = makeCar(c, variation !== null);
      let wheels = 0;
      car.traverse((m) => {
        if (m.name.endsWith(' wheel') && m.isGroup) {
          wheels++;
          assert.ok(Math.abs(new Box3().setFromObject(m).min.y) < 0.0001);
        }
        if (!m.geometry) return;
        for (const attr of Object.values(m.geometry.attributes))
          assert.ok(attr.array.every(Number.isFinite), m.name);
      });
      assert.equal(wheels, 4);
      assert.ok(new Box3().setFromObject(car).min.y > -0.0001);
      const material = car.lacquer;
      const gloss = material.roughness;
      coat(material, { ...c, gloss: 0 });
      assert.ok(material.roughness >= gloss);
      disposeModel(car);
    }
});

test('Stock body bounds and axle centres match the reference dimensions in mm', () => {
  const mm = (n) => Math.round(n * 1000);
  const links = new Set();
  for (const c of initialFleet()) {
    const g = makeCar(c);
    const bounds = new Box3(),
      axles = [];
    g.updateMatrixWorld(true);
    g.traverse((obj) => {
      if (obj.isGroup && /^(Front|Rear) wheel$/.test(obj.name)) axles.push(obj.position.x);
      if (obj.geometry && !/mirror|aerial|antenna|shark fin/i.test(obj.name))
        bounds.union(new Box3().setFromObject(obj, true));
    });
    const size = bounds.getSize(new Vector3());
    const expected = [models[c.type].length, mm(c.width), mm(c.height), mm(c.wheelbase)];
    const measured = [size.x, size.z, size.y, Math.max(...axles) - Math.min(...axles)].map(mm);
    assert.deepEqual(measured, expected, c.type);
    assert.equal(mm(g.userData.rear - g.userData.front), expected[0]);
    for (const side of [true, false]) links.add(reference(c.type, side));
    disposeModel(g);
  }
  assert.equal(links.size, 14);
});
