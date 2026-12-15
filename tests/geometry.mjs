// From the repository root: node tests/geometry.mjs > output/geometry.json
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { DoubleSide } from 'three';
import { buildModel, createBatch } from '../src/instances.js';
import { disposeModel, defaultConfig, makeCar } from '../src/car.js';
import { models } from '../src/fleet.js';
import { simplify } from '../src/simplify.js';
import { pack } from '../src/pack.js';

const page = await readFile('index.html');
const base64 = page.toString().match(/const bytes=Uint8Array\.from\(atob\("([^"]+)"/)[1];
const gzip = Buffer.from(base64, 'base64');
const batch = createBatch(1);
// Count backing buffers once across all cached vehicle models, excluding instance data.
const meshBuffers = new WeakSet();
const report = {
  index: {
    file: 'index.html',
    bytes: page.length,
    sha256: createHash('sha256').update(page).digest('hex'),
    scriptBytes: gunzipSync(gzip).length,
    gzipScriptBytes: gzip.length,
    base64ScriptBytes: base64.length,
    fontBytes: (await readFile('src/display.woff2')).length,
    packedRecipeBytes: pack().length,
  },
  vehicleMeshBytes: 0,
  models: {},
  overview: { levels: [0, 1, 2].map((level) => ({
    level, vehicles: 0, stripes: 0, extraPass: 0, vehicleCalls: 0,
  })) },
};
for (const [type, { name }] of Object.entries(models)) {
  const group = batch.filter((car) => car.type === type);
  const cars = group.length;
  const stripes = group.filter((car) => car.stripe).length;
  const levels = [];
  for (const totals of report.overview.levels) {
    const { level } = totals;
    const model = buildModel(type, level);
    let base = 0, stripe = 0;
    try {
      for (const { name, geometry: g, material: m } of model.children) {
        for (const attribute of [...Object.values(g.attributes), g.index]) {
          const buffer = attribute?.array.buffer;
          if (!buffer || meshBuffers.has(buffer)) continue;
          meshBuffers.add(buffer);
          report.vehicleMeshBytes += buffer.byteLength;
        }
        const count = (g.index?.count ?? g.attributes.position.count) / 3;
        const optional = name === 'Stripe';
        const instances = optional ? stripes : cars;
        const twoPass = m.transparent && m.side === DoubleSide && !m.forceSinglePass;
        if (optional) stripe += count;
        else base += count;
        if (!instances) continue;
        if (twoPass) totals.extraPass += count * instances;
        totals.vehicleCalls += twoPass ? 2 : 1;
      }
    } finally {
      disposeModel(model);
    }
    totals.vehicles += base * cars;
    totals.stripes += stripe * stripes;
    levels.push({ level, base, stripe });
  }
  report.models[type] = { name, levels, seed1: { cars, stripes } };
}
// Both sides, including the painted rolled lip and the clear shield.
report.porscheHeadlamps = [0, 1, 2].map((level) => {
  const car = makeCar(defaultConfig('porsche'), level !== 0);
  if (level === 2) simplify(car);
  let inside = false, triangles = 0, count = 0;
  for (const part of car.children) {
    if (part.name === 'Fender lip') inside = true;
    if (inside) triangles += (part.geometry.index?.count ?? part.geometry.attributes.position.count) / 3;
    if (part.name === 'Curved headlamp glass') {
      inside = false;
      count++;
    }
  }
  disposeModel(car);
  if (count !== 2 || inside) throw Error('Check the headlamp assembly boundaries');
  return { level, triangles };
});
// Vehicle totals exclude intersection geometry, signal lights and contact shadows.
console.log(JSON.stringify(report, null, 2));
