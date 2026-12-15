import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Matrix4, Vector3 } from 'three';
import { defaultConfig, disposeModel } from '../src/car.js';
import { rollWheels } from '../src/lot.js';
import { makeWheel, rearRadius } from '../src/wheels.js';

test('911 rear tyre width, diameter and rim scale independently', () => {
  const { type, radius, style } = defaultConfig('porsche');
  const front = makeWheel(radius, style, type);
  const rear = makeWheel(rearRadius(type, radius), style, type, true);
  try {
    const size = (wheel, part) => {
      wheel.updateMatrixWorld();
      return new Box3().setFromObject(wheel.getObjectByName(part), true).getSize(new Vector3());
    };
    const frontTyre = size(front, 'Tyre');
    const rearTyre = size(rear, 'Tyre');
    assert.ok(Math.abs(frontTyre.y - 2 * radius) < 1e-6);
    assert.ok(Math.abs(rearTyre.y / frontTyre.y - 1.052) < 1e-6);
    assert.ok(Math.abs(rearTyre.z / frontTyre.z - 315 / 255) < 1e-6);
    assert.ok(Math.abs(size(rear, 'Rolled lip').y / size(front, 'Rolled lip').y - 21 / 20) < 1e-6);
  } finally {
    disposeModel(front);
    disposeModel(rear);
  }
});

test('Traffic wheel pivots remain fixed and roll one road distance on both axles', () => {
  for (const type of ['porsche', 'coupe']) {
    const config = defaultConfig(type);
    const { radius, wheelbase } = config;
    const body = new Matrix4().makeRotationY(1.12).setPosition(17, 0, -12);
    const matrices = { body, front: new Matrix4(), rear: new Matrix4() };
    for (const travel of [0, 0.1, radius * 2 * Math.PI, 124.74]) {
      rollWheels(matrices, config, travel);
      for (const axle of ['front', 'rear']) {
        const r = type === 'porsche' && axle === 'rear' ? radius * 1.052 : radius;
        const x = wheelbase * (axle === 'front' ? -0.5 : 0.5);
        const hub = new Vector3(x, r, 0.8);
        const worldHub = hub.clone().applyMatrix4(body);
        assert.ok(hub.clone().applyMatrix4(matrices[axle]).distanceTo(worldHub) < 1e-9);
        const tread = new Vector3(x, 0, 0.8).applyMatrix4(matrices[axle]);
        const angle = travel / r;
        const expected = hub.add(new Vector3(r * Math.sin(angle), -r * Math.cos(angle), 0));
        assert.ok(tread.distanceTo(expected.applyMatrix4(body)) < 1e-9);
      }
    }
  }
});
