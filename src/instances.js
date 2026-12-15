import * as T from 'three';
import { palette } from './art.js';
import { defaultConfig, makeCar } from './car.js';
import { simplify } from './simplify.js';
import { models } from './fleet.js';

export const count = 100;
const types = Object.keys(models);
const capacity = Math.ceil(count / types.length);

// Reproducible cars and slots let the two detail levels share the exact same workload.
export function createBatch(seed = 1) {
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  const colors = shuffle([...palette]);
  const order = shuffle([...types]);
  return shuffle(
    Array.from({ length: count }, (_, i) => {
      const c = defaultConfig(order[i % order.length]);
      // 7 and 37 are coprime. Every car of a given type gets a different paint.
      c.color = colors[i % colors.length];
      c.roofColor = ['black', 'ivory', 'black', 'body', 'body', 'body', 'body', 'body'][
        Math.floor(random() * 8)
      ];
      c.stripe = random() < 0.28;
      return c;
    }),
  );
}

// Bake each subassembly into car space once. Keep shared indices and transform
// normals separately, since mirror, tyre and lamp parts can have nonuniform scale.
function joined(parts, withUV) {
  let vertices = 0,
    indices = 0;
  for (const { geometry: g } of parts) {
    vertices += g.attributes.position.count;
    indices += g.index?.count ?? g.attributes.position.count;
  }
  const positions = new Float32Array(vertices * 3);
  const normals = new Float32Array(vertices * 3);
  const uv = withUV ? new Float32Array(vertices * 2) : null;
  const elements = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
  let base = 0,
    offset = 0;
  const v = new T.Vector3(),
    normalMatrix = new T.Matrix3();
  for (const { geometry: g, matrix } of parts) {
    const { position, normal } = g.attributes;
    normalMatrix.getNormalMatrix(matrix);
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i)
        .applyMatrix4(matrix)
        .toArray(positions, 3 * (base + i));
      v.fromBufferAttribute(normal, i)
        .applyNormalMatrix(normalMatrix)
        .toArray(normals, 3 * (base + i));
    }
    if (uv && g.attributes.uv) uv.set(g.attributes.uv.array, base * 2);
    const n = g.index?.count ?? position.count;
    const inverted = matrix.determinant() < 0;
    for (let i = 0; i < n; i++) {
      const j = inverted ? i + 2 - 2 * (i % 3) : i;
      elements[offset++] = base + (g.index ? g.index.getX(j) : j);
    }
    base += position.count;
  }
  const out = new T.BufferGeometry();
  out.setIndex(new T.BufferAttribute(elements, 1));
  out.setAttribute('position', new T.BufferAttribute(positions, 3));
  out.setAttribute('normal', new T.BufferAttribute(normals, 3));
  if (uv) out.setAttribute('uv', new T.BufferAttribute(uv, 2));
  return out;
}

export function buildModel(type, level) {
  const car = makeCar({ ...defaultConfig(type), color: '#ffffff', stripe: true }, level !== 0, true);
  if (level === 2) simplify(car);
  car.updateMatrixWorld(true);
  const result = new T.Group();
  result.name = type;
  result.userData.level = level;
  const { front, rear } = car.userData;
  result.userData.center = (rear + front) / 2;
  const buckets = { body: new Map(), front: new Map(), rear: new Map() };
  const stripe = new T.MeshStandardMaterial({
    name: 'Stripe',
    side: T.DoubleSide,
    roughness: 0.31,
    metalness: 0.36,
  });
  car.traverseVisible((o) => {
    if (!o.isMesh) return;
    const mat = /stripe/i.test(o.name) ? stripe : o.material;
    // Keep calipers fixed. Rotate the two sets of rims around their own axle centres.
    const pivot =
      o.name === 'Brake caliper'
        ? 'body'
        : o.parent.name === 'Front wheel'
          ? 'front'
          : o.parent.name === 'Rear wheel'
            ? 'rear'
            : 'body';
    const bucket = buckets[pivot];
    if (!bucket.has(mat)) bucket.set(mat, []);
    const parts = bucket.get(mat);
    if (o.isInstancedMesh) {
      // Plate glyphs are themselves tiny instances. Flatten just this inner level.
      for (let i = 0; i < o.count; i++) {
        const matrix = new T.Matrix4();
        o.getMatrixAt(i, matrix);
        parts.push({ geometry: o.geometry, matrix: matrix.premultiply(o.matrixWorld) });
      }
    } else parts.push({ geometry: o.geometry, matrix: o.matrixWorld });
  });
  for (const [pivot, bucket] of Object.entries(buckets))
    for (const [material, parts] of bucket) {
      const mesh = new T.InstancedMesh(joined(parts, material.isShaderMaterial), material, capacity);
      mesh.name = material.name;
      mesh.userData.pivot = pivot;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      // Culling is performed per car before instances are assigned to this group.
      mesh.frustumCulled = false;
      result.add(mesh);
    }
  // The source geometry was never uploaded. The GPU sees only these merged buffers.
  return result;
}

export function placeModel(group, slots, recolor = true) {
  group.visible = slots.length > 0;
  if (!group.visible) return;
  const tint = new T.Color();
  for (const mesh of group.children) {
    let i = 0;
    for (const { config: c, matrix } of slots) {
      if (mesh.name === 'Stripe' && !c.stripe) continue;
      mesh.setMatrixAt(i, matrix[mesh.userData.pivot]);
      if (!recolor) {
        i++;
        continue;
      }
      if (mesh.name === 'Lacquer') mesh.setColorAt(i, tint.set(c.color));
      if (mesh.name === 'Roof lacquer')
        mesh.setColorAt(
          i,
          tint.set(c.roofColor === 'body' ? c.color : c.roofColor === 'ivory' ? 0xf7f3e5 : 0x202127),
        );
      if (mesh.name === 'Stripe') {
        tint.set(c.color);
        const dark = tint.r * 0.25 + tint.g * 0.6 + tint.b * 0.15 < 0.23;
        mesh.setColorAt(i, tint.set(dark ? 0xf4f1e5 : 0x191a20));
      }
      i++;
    }
    mesh.visible = i > 0;
    mesh.count = i;
    mesh.instanceMatrix.needsUpdate = true;
    if (recolor && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
}
