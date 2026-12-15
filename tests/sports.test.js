import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { makeCar, defaultConfig, disposeModel } from '../src/car.js';

test('The sports car pillars taper into the belt without flipping over', () => {
  for (const type of ['porsche', 'coupe']) {
    const car = makeCar(defaultConfig(type));
    try {
      const pillars = car.children.filter((o) => ['Front post', 'C pillar'].includes(o.name));
      assert.equal(pillars.length, 4);
      for (const { geometry: g } of pillars) {
        const p = g.attributes.position, width = g.index.getX(5);
        for (let i = 0; i < p.count; i += width)
          assert.ok(p.getY(i) <= p.getY(i + width - 1) + 1e-6, type + ' inverted pillar');
      }
    } finally {
      disposeModel(car);
    }
  }
});

test('911 stock tracks, lens rims and DRLs stay clear of the painted body', () => {
  const car = makeCar(defaultConfig('porsche'));
  try {
    car.updateMatrixWorld(true);
    for (const [name, mm] of [['Front wheel', 1583], ['Rear wheel', 1600]]) {
      const wheels = car.children.filter((m) => m.name === name);
      assert.equal(Math.round(1000 * Math.abs(wheels[0].position.z - wheels[1].position.z)), mm);
    }
    const panels = car.children.filter((o) => ['Bodyside', 'Bonnet & deck', 'Bumper'].includes(o.name));
    const light = car.children.filter((o) => ['Lamp rim', 'Four point light'].includes(o.name));
    assert.equal(light.filter((o) => o.name === 'Lamp rim').length, 2);
    assert.equal(light.filter((o) => o.name === 'Four point light').length, 8);
    const ray = new Raycaster();
    ray.far = 0.36;
    const rad = Math.PI / 180;
    // From the light to the viewer. Sample both sides at a low approach,
    // the front-on and three-quarter detail presets, and an oblique angle.
    for (const o of light) {
      const p = o.geometry.attributes.position;
      const side = Math.sign(p.getZ(0));
      for (const [az, el] of [[0, 4], [31, 21], [48, 3], [60, 5]]) {
        const dir = new Vector3(-Math.cos(az * rad), Math.tan(el * rad), side * Math.sin(az * rad)).normalize();
        for (let i = 0; i < p.count; i += o.name === 'Lamp rim' ? 9 : 17) {
          ray.set(new Vector3().fromBufferAttribute(p, i), dir);
          const hit = ray.intersectObjects(panels, false)[0];
          assert.ok(!hit, o.name + ' obscured by ' + hit?.object.name + ' at ' + az + '/' + el);
        }
      }
    }
  } finally {
    disposeModel(car);
  }
});
