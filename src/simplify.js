import * as T from 'three';

// Work in the source mesh's coordinates. Some builders bake transforms and
// non-linear panel adjustments into positions before handing the car back.
function subset(source, vertices, indices) {
  const g = new T.BufferGeometry();
  for (const name of ['position', 'normal']) {
    const src = source.attributes[name];
    if (!src) continue;
    const data = new Float32Array(3 * vertices.length);
    for (let i = 0; i < vertices.length; i++) {
      const j = vertices[i];
      data[i * 3] = src.getX(j);
      data[i * 3 + 1] = src.getY(j);
      data[i * 3 + 2] = src.getZ(j);
    }
    g.setAttribute(name, new T.BufferAttribute(data, 3));
  }
  if (indices) g.setIndex(indices);
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

function samples(last, count) {
  count = Math.max(1, Math.min(last, count));
  return Array.from({ length: count + 1 }, (_, i) => Math.round((last * i) / count));
}

// Preserve winding, endpoint positions and the original smooth normals. The
// lathe, torus, tube and coachbuilder sheet each use a different cell order.
function grid(g, width, rows, cols, lockEdges = false) {
  const dstWidth = cols.length;
  const vertices = [],
    idx = [];
  const cell = Array.from(g.index.array.slice(0, 6), (i) => (i < width ? i : dstWidth + i - width));
  for (const row of rows) for (const col of cols) vertices.push(row * width + col);
  const lastY = rows.length - 2,
    lastX = cols.length - 2;
  for (let j = 0; j <= lastY; j++) {
    for (let k = 0; k <= lastX; k++) {
      const base = j * dstWidth + k;
      if (!lockEdges || (j > 0 && j < lastY && k > 0 && k < lastX)) {
        for (const offset of cell) idx.push(base + offset);
        continue;
      }
      // Neighbouring panels need not have the same sampling density. Keep
      // their original perimeter and fan the extra points to an inside corner.
      const corners = [base, base + 1, base + dstWidth + 1, base + dstWidth];
      const steps = [j === 0 ? 1 : 0, k === lastX ? width : 0, j === lastY ? -1 : 0, k === 0 ? -width : 0];
      const anchor = j === 0 ? (k === 0 ? 2 : 3) : k === 0 ? 1 : 0;
      const origin = corners[anchor];
      for (let s = 1; s <= 2; s++) {
        const e = (anchor + s) % 4,
          from = corners[e],
          to = corners[(e + 1) % 4],
          step = steps[e];
        let prev = from;
        if (step)
          for (let i = vertices[from] + step; i !== vertices[to]; i += step) {
            idx.push(origin, prev, vertices.length);
            prev = vertices.push(i) - 1;
          }
        idx.push(origin, prev, to);
      }
    }
  }
  return subset(g, vertices, idx);
}

function sheet(g, name) {
  const a = g.index?.array;
  if (!a || a[0] !== 0 || a[1] !== 1 || a[3] !== 0 || a[4] !== a[2] || a[5] !== a[2] - 1) return g;
  const w = a[5],
    h = g.attributes.position.count / w;
  if (!Number.isInteger(h) || a.length !== (w - 1) * (h - 1) * 6) return g;
  const stride = (n) => (n > 40 ? 3 : n > 5 ? 2 : 1);
  const pick = (n) => samples(n - 1, Math.ceil((n - 1) / stride(n)));
  const rows = pick(h),
    cols = pick(w);
  const lockEdges = w * h > 160 && rows.length > 2 && cols.length > 2;
  if (name === 'Bodyside' && h > 30) {
    // The vertical transitions at the ends of a wheel opening can be only a
    // fraction of a millimetre apart. Keep both sides of each such transition.
    const p = g.attributes.position;
    for (let i = 1; i < h; i++) {
      if (Math.abs(p.getY(i * w) - p.getY((i - 1) * w)) > 0.085) rows.push(i - 1, i);
    }
    return grid(
      g,
      w,
      [...new Set(rows)].sort((a, b) => a - b),
      cols,
      lockEdges,
    );
  }
  return grid(g, w, rows, cols, lockEdges);
}

// A rounded box in preview has six non-indexed 3x3 faces. Its constructor
// dimensions are always 1, so take actual corners instead of rebuilding it.
function box(g) {
  if (g.index || g.attributes.position.count !== 324) return g;
  const v = [],
    idx = [];
  for (let i = 0; i < 6; i++) {
    const b = v.length,
      j = i * 54;
    v.push(j, j + 37, j + 14, j + 52);
    idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  }
  const out = subset(g, v, idx);
  out.computeVertexNormals();
  return out;
}

const profiles = {
  Tyre: [0, 2, 7, 20, 23, 25, 27, 28],
  'Rolled lip': [0, 2, 4, 7],
  'Wheel cover': [0, 1, 4, 6, 8],
  'Turbine centre': [0, 2, 4, 6, 8],
  'Hub shoulder': [0, 2, 4],
};

function wheelPart(g, name) {
  if (g.type === 'LatheGeometry' && Object.hasOwn(profiles, name)) {
    return grid(g, g.parameters.points.length, samples(g.parameters.segments, 16), profiles[name]);
  }
  if (name === 'Rim barrel') {
    const p = g.attributes.position;
    return new T.CylinderGeometry(Math.abs(p.getY(0)), Math.abs(p.getY(0)), 0.42, 16)
      .rotateX(Math.PI / 2)
      .translate(0, 0, -0.084);
  }
  if (name === 'Centre cap' || name === 'Centre lock') {
    const p = g.attributes.position;
    return new T.CircleGeometry(Math.abs(p.getY(0)), 10).translate(0, 0, p.getZ(0));
  }
  if (
    /^(Austin diamond cut|Forked faces|Milled spoke edge|Machined spoke border|Diamond cut spoke faces|Swept cooling vanes|Vent slots)$/.test(
      name,
    )
  ) {
    // Each spoke is already bevelled. Only its outward face contributes at
    // traffic distances. Keep the individual outline of each wheel design.
    const v = [],
      n = g.attributes.normal,
      a = g.index;
    for (let i = 0; i < (a?.count ?? n.count); i += 3) {
      const u = a ? a.getX(i) : i;
      if (n.getZ(u) > 0.8) v.push(u, a ? a.getX(i + 1) : i + 1, a ? a.getX(i + 2) : i + 2);
    }
    return v.length ? subset(g, v) : null;
  }
  return null;
}

const fine =
  /Steering|Plate bolt|Head restraint|Vortex generator|Badge detail|Lamp rib|Grip recess|Bed rib|Engine cooling fin|^Detail$|Lock|^Vane$|Inlet wall|Spoiler base|Polished rim|Pipe wall|Radar bezel|Radar lens|Optical glint|Inlet shelf|wiper|Dashboard|Cabin liner|Interior trim|Parcel shelf/i;

function reduce(mesh) {
  const { name, geometry: g, material: m } = mesh;
  if (/^(Front|Rear) wheel$/.test(mesh.parent.name)) return wheelPart(g, name);
  if (m.isShaderMaterial || m.name === 'Upholstery' || fine.test(name)) return null;
  if (m.name === 'Tinted glass') {
    m.transparent = false;
    m.opacity = 1;
    m.depthWrite = true;
  }
  const p = g.parameters;
  switch (g.type) {
    case 'BoxGeometry':
      if (
        /^(Nose|Front bumper|Rear bumper|Impact beam|Lower valance|Bed side|Tailgate|Rear door|Grille surround)$/.test(
          name,
        )
      )
        return g;
      return box(g);
    case 'TubeGeometry':
      if (p.radius < 0.007 && !/LED|Ruby|lamp|Light/i.test(m.name + ' ' + name)) return null;
      return grid(
        g,
        p.radialSegments + 1,
        samples(p.tubularSegments, Math.max(4, Math.ceil(p.tubularSegments * 0.46))),
        samples(p.radialSegments, 4),
      );
    case 'TorusGeometry':
      return grid(g, p.tubularSegments + 1, samples(p.radialSegments, 3), samples(p.tubularSegments, 12));
    case 'SphereGeometry':
      // Keep the transformed centre and diameter of each sphere.
      g.computeBoundingBox();
      const center = g.boundingBox.getCenter(new T.Vector3()),
        size = g.boundingBox.getSize(new T.Vector3());
      return new T.SphereGeometry(0.5, 6, 4).scale(...size.toArray()).translate(...center.toArray());
    case 'BufferGeometry':
      return sheet(g, name);
    default:
      return g;
  }
}

// This consumes a dedicated preview group; never mutate geometry shared with
// another copy of a wheel. Paint and optional accent materials stay intact.
export function simplify(car) {
  const objects = [],
    replacements = new Map(),
    removed = new Set(),
    kept = new Set();
  car.traverse((o) => {
    if (o.isMesh) objects.push(o);
  });
  for (const obj of objects) {
    const g = obj.geometry;
    if (!replacements.has(g)) replacements.set(g, reduce(obj));
    const result = replacements.get(g);
    if (!result) {
      removed.add(obj.material);
      obj.removeFromParent();
    } else {
      obj.geometry = result;
      kept.add(obj.material);
    }
  }
  for (const [g, r] of replacements) if (g !== r) g.dispose();
  for (const m of removed) if (!kept.has(m)) m.dispose();
  return car;
}
