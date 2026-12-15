import { test } from 'node:test';
import assert from 'node:assert/strict';
import { disposeModel, validate } from '../src/car.js';
import { models } from '../src/fleet.js';
import { buildModel, createBatch, placeModel } from '../src/instances.js';
import { levelAt } from '../src/lot.js';
import { Matrix4, Color } from 'three';

const types = Object.keys(models);

test('A seeded lot covers all seven models with 100 distinct model and paint combinations', () => {
  assert.equal(types.length, 7);
  assert.deepEqual(createBatch(), createBatch(1));
  assert.notDeepEqual(createBatch(1), createBatch(2));
  for (const seed of [1, 2, 7, 37, 101]) {
    const cars = createBatch(seed);
    assert.equal(cars.length, 100);
    for (const car of cars) validate(car);
    assert.deepEqual(new Set(cars.map((car) => car.type)), new Set(types));
    const pairs = cars.map((car) => car.type + '/' + car.color.toLowerCase());
    assert.equal(new Set(pairs).size, cars.length, 'Repeated model and paint for seed ' + seed);
  }
});

for (const type of types) {
  test('Balanced lot geometry and instancing for ' + type, () => {
    const group = buildModel(type, 2);
    try {
      assert.ok(group.isGroup);
      const names = new Set(group.children.map((mesh) => mesh.name));
      for (const name of ['Lacquer', 'Roof lacquer', 'Stripe']) assert.ok(names.has(name), name);
      let triangles = 0;
      for (const mesh of group.children) {
        assert.ok(mesh.isInstancedMesh, mesh.name);
        // The active instance count may be zero until the first batch is applied.
        const capacity = mesh.instanceMatrix.count;
        assert.ok(capacity >= 15 && mesh.count <= capacity, mesh.name);
        assert.ok(mesh.instanceMatrix.array.every(Number.isFinite), mesh.name);
        const { attributes, index } = mesh.geometry;
        assert.equal(attributes.position.itemSize, 3, mesh.name);
        const vertices = attributes.position.count;
        assert.ok(vertices > 0, mesh.name);
        for (const attr of Object.values(attributes)) {
          assert.equal(attr.count, vertices, mesh.name);
          assert.ok(attr.array.every(Number.isFinite), mesh.name);
        }
        if (index)
          assert.ok(
            index.array.every((i) => i >= 0 && i < vertices),
            mesh.name,
          );
        const count = index?.count ?? vertices;
        assert.ok(count > 0 && count % 3 === 0, mesh.name);
        triangles += count / 3;
      }
      // Count one car. The smallest of the seven full models exceeds 187k triangles.
      assert.ok(triangles < 180_000, type + ' balanced triangles: ' + triangles);
    } finally {
      disposeModel(group);
    }
  });
}

test('LOD switching has separate entry and exit distances', () => {
  let level = 2;
  const path = [120, 81, 79, 83, 78, 31, 29, 32, 33, 35, 82, 89, 86, 10, 150];
  const levels = path.map((d) => (level = levelAt(d, level)));
  assert.deepEqual(levels, [2, 2, 1, 1, 1, 1, 0, 0, 0, 1, 1, 2, 2, 0, 2]);
});

test('LODs have distinct geometry and preserve paint and placement on slot reassignment', () => {
  const groups = [0, 1, 2].map((level) => buildModel('coupe', level));
  const cars = createBatch()
    .filter((c) => c.type === 'coupe')
    .slice(0, 2)
    .map((config, i) => {
      const m = new Matrix4().makeTranslation(3 * i, 0, -1);
      return { config, matrix: { body: m, front: m, rear: m } };
    });
  const triangles = groups.map((g) => g.children.reduce((n, o) => n + o.geometry.index.count / 3, 0));
  assert.ok(triangles[0] > triangles[1] && triangles[1] > triangles[2]);
  for (const g of groups) {
    placeModel(g, cars);
    const paint = g.getObjectByName('Lacquer');
    assert.equal(paint.count, 2);
    placeModel(g, []);
    assert.equal(g.visible, false);
    placeModel(g, [cars[1]]);
    assert.equal(paint.count, 1);
    const m = new Matrix4(),
      color = new Color();
    paint.getMatrixAt(0, m);
    paint.getColorAt(0, color);
    assert.ok(m.equals(cars[1].matrix.body));
    assert.equal('#' + color.getHexString(), cars[1].config.color);
    disposeModel(g);
  }
});
