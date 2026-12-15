import { profiles } from './art.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;

// The 992.1 Turbo S pairs 255/35 R20 fronts with 315/30 R21 rears.
const turboDiameterRatio = 1.052;
export function rearRadius(type, radius) {
  return type === 'porsche' ? radius * turboDiameterRatio : radius;
}

// Profiles are [distance from axle, distance outwards], in units of tyre radius.
function turn(profile, segments = 64) {
  const points = profile.map(([r, z]) => new THREE.Vector2(r, z));
  const geometry = new THREE.LatheGeometry(points, segments).rotateX(Math.PI / 2);
  geometry.normalizeNormals();
  return geometry;
}

function plate(radius, depth, z, segments = 48) {
  return new THREE.CylinderGeometry(radius, radius, depth, segments).rotateX(Math.PI / 2).translate(0, 0, z);
}

function billet(points, z, depth, bevel) {
  const outline = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(outline, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 1,
  }).translate(0, 0, z);
}

// Merge radial copies into one draw call per finish.
function radial(geometry, count, phase = 0) {
  return mergeGeometries(
    Array.from({ length: count }, (_, i) => geometry.clone().rotateZ(phase + (TAU * i) / count)),
  );
}

function finish(name, color, metalness, roughness) {
  return new THREE.MeshStandardMaterial({ name, color, metalness, roughness });
}

// Both factory options have five pairs. Each half of the fork is cast
// in charcoal, then only the raised land is machined back to bare alloy.
function splitSpoke(turbo, machined) {
  const shape = turbo
    ? machined
      ? [
          [0.014, 0.178],
          [0.041, 0.164],
          [0.104, 0.433],
          [0.13, 0.677],
          [0.107, 0.681],
          [0.079, 0.446],
        ]
      : [
          [-0.01, 0.144],
          [0.047, 0.157],
          [0.116, 0.432],
          [0.143, 0.679],
          [0.061, 0.689],
          [0.028, 0.374],
          [-0.01, 0.241],
        ]
    : machined
      ? [
          [0.004, 0.199],
          [0.046, 0.178],
          [0.089, 0.32],
          [0.158, 0.666],
          [0.105, 0.681],
          [0.069, 0.517],
          [0.057, 0.369],
        ]
      : [
          [-0.014, 0.136],
          [0.065, 0.156],
          [0.124, 0.314],
          [0.192, 0.662],
          [0.079, 0.687],
          [0.036, 0.495],
          [0.015, 0.339],
          [-0.014, 0.278],
        ];
  const halves = [1, -1].map((sign) => {
    const profile = shape.map(([x, y]) => [x * sign, y]);
    const g = machined ? billet(profile, 0.247, 0.012, 0.003) : billet(profile, 0.151, 0.082, 0.009);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = Math.max(0, Math.min(1, (p.getY(i) - 0.17) / 0.47));
      p.setZ(i, p.getZ(i) + 0.054 * (1 - (1 - k) ** 2));
    }
    g.computeVertexNormals();
    return g;
  });
  return radial(mergeGeometries(halves), 5, turbo ? 0 : -0.15);
}

function monobloc(turbo) {
  const body = billet(
    [
      [-0.534, -0.155],
      [-0.474, -0.231],
      [-0.388, -0.204],
      [-0.356, -0.126],
      [-0.356, 0.126],
      [-0.388, 0.204],
      [-0.474, 0.231],
      [-0.534, 0.155],
      [-0.549, 0.064],
      [-0.549, -0.064],
    ],
    -0.035,
    0.129,
    0.012,
  );
  const lobes = [-1, 1].map((sign) =>
    billet(
      [
        [-0.541, 0.054],
        [-0.49, 0.173],
        [-0.412, 0.188],
        [-0.382, 0.119],
        [-0.41, 0.054],
        [-0.491, 0.028],
      ].map(([x, y]) => [x, y * sign]),
      0.086,
      0.018,
      0.009,
    ),
  );
  const bridge = billet(
    [
      [-0.545, -0.025],
      [-0.396, -0.025],
      [-0.396, 0.025],
      [-0.545, 0.025],
    ],
    0.089,
    0.021,
    0.006,
  );
  return mergeGeometries([body, ...lobes, bridge]).scale(1, turbo ? 1.19 : 0.95, 1);
}

/** A wheel with its axle along Z and its visible face towards +Z. Radius in metres. */
export function makeWheel(radius, style = 'star', type, rear = false) {
  if (!Number.isFinite(radius) || radius <= 0) throw new RangeError('Expected a positive wheel radius');
  const wheel = new THREE.Group();
  wheel.name = 'Wheel_' + style;
  wheel.scale.setScalar(radius);
  // The supplied rear radius already includes the diameter increase. Scale
  // the section width and rim separately to avoid applying that factor twice.
  if (type === 'porsche' && rear) wheel.scale.z *= 315 / 255 / turboDiameterRatio;

  // Wheel rim diameter and tyre section are independent. Remap the bead
  // inward for tall sidewalls while keeping the tread tangent to the ground.
  const turbo = type === 'porsche',
    sports = turbo || type === 'coupe';
  const utility = type === 'pickup' || type === 'suv';
  const size =
    {
      coupe: 0.742,
      porsche: rear ? (0.767 * 21) / 20 / turboDiameterRatio : 0.767,
      pickup: 0.523,
      suv: 0.578,
      wagon: 0.575,
      hatch: 0.734,
      sedan: 0.698,
    }[type] ?? 0.71;
  const rimScale = size / 0.71;
  function part(name, geometry, material) {
    if (material !== rubber) {
      geometry.scale(rimScale, rimScale, 1);
    } else {
      const p = geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const r = Math.hypot(p.getX(i), p.getY(i));
        const factor = (r + (size - 0.71) * Math.max(0, (0.982 - r) / 0.286)) / r;
        p.setXYZ(i, p.getX(i) * factor, p.getY(i) * factor, p.getZ(i));
      }
      geometry.computeVertexNormals();
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    wheel.add(mesh);
  }

  const rubber = finish('Tyre compound', 0x17181b, 0.035, 0.7);
  const inset = finish('Wheel recesses', 0x101216, 0.16, 0.64);
  const graphite = finish('Graphite alloy', 0x4d4e52, 0.8, 0.25);
  const alloy = finish('Machined aluminium', 0x94969c, 0.84, 0.24);
  const bright = finish('Polished wheel lip', 0x484b52, 0.92, 0.21);
  const steel = finish('Brake steel', 0x383a3c, 0.65, 0.45);
  const red = finish('Brake enamel', 0xe8ac08, 0.23, 0.3);

  if (type === 'coupe' || type === 'hatch' || type === 'sedan') red.color.set(0xc91c14);
  if (utility || type === 'wagon') red.color.set(0x404044);
  if (type === 'hatch') graphite.color.set(0x24252a);
  if (type === 'sedan' || type === 'suv' || type === 'hatch' || utility) alloy.color.set(0xc2c4c7);
  if (type === 'wagon') {
    alloy.color.set(0xd1d2d1);
    alloy.metalness = 0.43;
  }
  if (sports) {
    graphite.color.set(turbo ? 0x35363b : 0x474958);
    alloy.color.set(turbo ? 0xf0f2f6 : 0xdee2ed);
    alloy.metalness = 0.48;
    alloy.emissive.set(0x27282c);
    rubber.color.set(0x222326);
    rubber.roughness = 0.63;
    alloy.roughness = 0.22;
    bright.color.set(0xa5a8ae);
    red.emissive.set(turbo ? 0x714700 : 0x650400);
    steel.color.set(turbo ? 0x69696e : 0x82858b);
    steel.roughness = 0.5;
    steel.metalness = 0.52;
  }
  // Contact occlusion shared by all four tyres.
  for (const m of [rubber, inset, graphite, alloy, bright, steel, red]) {
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying float level;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n level=position.y;');
      shader.fragmentShader =
        'varying float level;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          'outgoingLight*=.18+.78*smoothstep(-1.,.23,level);\n#include <opaque_fragment>',
        );
    };
  }
  const shoulder = profiles.shoulder;
  const tread = [-0.12, 0, 0.12].flatMap((z) => [
    [1, z - 0.015],
    [0.982, z - 0.009],
    [0.982, z + 0.009],
    [1, z + 0.015],
  ]);
  part(
    'Tyre',
    turn([...shoulder.map(([r, z]) => [r, -z]), ...tread, ...shoulder.slice().reverse(), [0.696, -0.292]]),
    rubber,
  );
  part('Sidewall moulding', turn(profiles.sidewall), rubber);
  part(
    'Tyre shoulder ring',
    turn([
      [0.792, 0.33],
      [0.798, 0.337],
      [0.806, 0.337],
      [0.811, 0.33],
    ]),
    rubber,
  );
  part('Rim barrel', turn(profiles.barrel), graphite);
  part('Rolled lip', turn(profiles.lip), bright);

  part('Brake rotor', plate(sports && !turbo ? 0.511 : 0.554, 0.048, 0.015), steel);
  if (sports) {
    if (turbo) {
      const holes = [0, 0.048, 0.095, 0.142].map((t, i) =>
        new THREE.CircleGeometry(0.009, 6).translate(0, 0.373 + t, 0.04).rotateZ(i * 0.053),
      );
      part('Rotor vents', radial(mergeGeometries(holes), 19), inset);
    }
    part(
      'Disc bell',
      turn(
        [
          [0.17, 0.036],
          [0.19, 0.063],
          [0.261, 0.063],
          [0.289, 0.046],
          [0.307, 0.045],
          [0.317, 0.038],
        ],
        40,
      ),
      graphite,
    );
    part('Disc fasteners', radial(plate(0.012, 0.007, 0.064, 6).translate(0, 0.246, 0), 10), alloy);
    part('Brake caliper', monobloc(turbo), red);
    const groove = new THREE.BufferGeometry();
    // Moulded shoulder sipes, clipped to the outer tread. One batch per tyre.
    groove.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
          [
            -0.035, 0.999, 0.19, -0.024, 0.999, 0.19,
            -0.014, 0.991, 0.235, -0.003, 0.991, 0.235,
            0.008, 0.954, 0.298, 0.019, 0.954, 0.298,
          ],
        3,
      ),
    );
    groove.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5]);
    groove.computeVertexNormals();
    const sipes = radial(groove, 63);
    // Use the unscaled tyre radius, as for the shoulder profile.
    const cut = new THREE.Mesh(sipes, inset);
    cut.name = 'Tyre shoulder sipes';
    wheel.add(cut);
    part(
      'Sidewall rib',
      turn(
        [
          [0.86, 0.328],
          [0.864, 0.336],
          [0.87, 0.335],
          [0.874, 0.329],
        ],
        64,
      ),
      rubber,
    );
  } else {
    part('Rotor vents', radial(new THREE.CircleGeometry(0.017, 8).translate(0, 0.426, 0.04), 24), inset);
    const caliper = billet(profiles.caliper, -0.018, 0.125, 0.018);

    part('Brake caliper', caliper, red);
  }
  part('Axle hub', plate(0.226, 0.239, 0.113), graphite);

  if (utility) {
    const treadBlock = new THREE.BoxGeometry(0.046, 0.025, 0.096).translate(0, 0.979, 0.188);
    part(
      'All terrain blocks',
      radial(mergeGeometries([treadBlock, treadBlock.clone().translate(0, 0, -0.376)]), 67),
      rubber,
    );
  }
  if (type === 'wagon' && style === 'disc') {
    part(
      'Wheel cover',
      turn(
        [
          [0.002, 0.337],
          [0.24, 0.337],
          [0.283, 0.356],
          [0.455, 0.321],
          [0.5, 0.289],
          [0.64, 0.29],
          [0.672, 0.326],
          [0.709, 0.318],
          [0.71, 0.24],
        ].reverse(),
      ),
      alloy,
    );
    part(
      'Vent slots',
      radial(new THREE.BoxGeometry(0.128, 0.103, 0.022).translate(0, 0.57, 0.294), 18),
      inset,
    );
    return wheel;
  }
  if (type === 'hatch' && style === 'star') {
    const machined = [
      [-0.069, 0.135],
      [0.098, 0.16],
      [0.12, 0.366],
      [0.07, 0.49],
      [-0.117, 0.671],
      [-0.255, 0.622],
      [-0.147, 0.468],
    ];
    part('Austin casting', radial(billet(machined, 0.146, 0.103, 0.02), 5), graphite);
    part('Austin diamond cut', radial(billet(machined, 0.264, 0.024, 0.006), 5), alloy);
  } else if (type === 'suv' && style === 'star') {
    part(
      'Five pairs',
      radial(
        billet(
          [
            [-0.12, 0.12],
            [0.12, 0.12],
            [0.193, 0.642],
            [-0.193, 0.642],
          ],
          0.14,
          0.099,
          0.016,
        ),
        5,
      ),
      graphite,
    );
    part(
      'Forked faces',
      radial(
        billet(
          [
            [-0.089, 0.248],
            [0.089, 0.248],
            [0.176, 0.648],
            [0.083, 0.658],
            [0.054, 0.49],
            [-0.054, 0.49],
            [-0.083, 0.658],
            [-0.176, 0.648],
          ],
          0.249,
          0.018,
          0.004,
        ),
        5,
      ),
      alloy,
    );
  } else if (style === 'mesh') {
    if (sports) {
      part('Split spokes', splitSpoke(turbo, false), graphite);
      part(turbo ? 'Machined spoke border' : 'Milled spoke edge', splitSpoke(turbo, true), alloy);
    } else {
      const blade = profiles.blade;
      const pair = mergeGeometries([
        billet(blade, 0.143, 0.088, 0.009),
        billet(
          blade.map(([x, y]) => [-x, y]),
          0.143,
          0.088,
          0.009,
        ),
      ]);
      // A forged Y pattern. The outer end of each spoke rises to meet the lip.
      const ridge = mergeGeometries(
        [1, -1].map((sign) =>
          billet(
            blade.map(([x, y], i) => [sign * (x + (i === 1 || i === 2 ? -0.014 : 0.012)), y]),
            0.236,
            0.009,
            0.004,
          ),
        ),
      );
      for (const geom of [pair, ridge]) {
        const v = geom.attributes.position;
        for (let i = 0; i < v.count; i++) {
          const t = Math.max(0, (v.getY(i) - 0.18) / 0.45);
          v.setXYZ(
            i,
            type === 'sedan'
              ? v.getX(i) * 0.58 + Math.sign(v.getX(i)) * 0.017 * (1 - t)
              : type === 'pickup'
                ? v.getX(i) * 1.05 + Math.sign(v.getX(i)) * 0.006
                : v.getX(i) * 1.18,
            v.getY(i),
            v.getZ(i) + 0.061 * t * t,
          );
        }
        geom.computeVertexNormals();
      }
      const spokes = type === 'sedan' ? 8 : type === 'pickup' ? 6 : 5;
      part('Split spokes', radial(pair, spokes), graphite);
      part('Milled spoke edge', radial(ridge, spokes), type === 'pickup' ? bright : alloy);
    }
    part(
      'Rim edge',
      turn([
        [0.698, 0.318],
        [0.697, 0.323],
        [0.686, 0.324],
        [0.682, 0.318],
      ]),
      alloy,
    );
    if (type !== 'porsche' && type !== 'coupe')
      part('Rim fasteners', radial(plate(0.011, 0.011, 0.318, 6).translate(0, 0.687, 0), 33), graphite);
  } else if (style === 'disc') {
    part('Turbine centre', turn(profiles.disc), alloy);
    part('Swept cooling vanes', radial(billet(profiles.vanes, 0.144, 0.085, 0.009), 22), bright);
    part('Turbine trim', turn(profiles.trim), graphite);
  } else {
    part('Star spoke castings', radial(billet(profiles.star, 0.143, 0.083, 0.016), 5), graphite);
    part('Diamond cut spoke faces', radial(billet(profiles.face, 0.243, 0.021, 0.009), 5), alloy);
  }

  part('Hub shoulder', turn(profiles.hub, 40), sports ? graphite : alloy);
  if (type === 'porsche') {
    part('Centre lock', plate(0.145, 0.048, 0.279, 12), bright);
    part('Centre lock recess', plate(0.119, 0.016, 0.302), inset);
    part(
      'Centre lock ring',
      turn(
        [
          [0.154, 0.298],
          [0.153, 0.308],
          [0.143, 0.308],
          [0.138, 0.303],
        ],
        40,
      ),
      alloy,
    );
    part(
      'Enamel',
      billet(
        [
          [-0.04, 0.042],
          [0, 0.048],
          [0.04, 0.042],
          [0.035, -0.014],
          [0, -0.046],
          [-0.035, -0.014],
        ],
        0.312,
        0.006,
        0.003,
      ),
      red,
    );
    part('Lock tabs', radial(plate(0.011, 0.011, 0.31, 6).translate(0, 0.089, 0), 9), graphite);
    return wheel;
  }
  part(
    'Lug sockets',
    radial(plate(0.035, 0.007, 0.274, 12).translate(0, 0.164, 0), type === 'pickup' ? 6 : 5),
    inset,
  );
  part(
    'Lug nuts',
    radial(plate(0.023, 0.028, 0.282, 6).translate(0, 0.164, 0), type === 'pickup' ? 6 : 5),
    bright,
  );
  part('Centre cap', plate(0.114, 0.07, 0.263, 32), graphite);
  part('Cap bezel', turn(profiles.cap, 32), bright);
  if (type === 'coupe') {
    const oval = (w, h, y = 0) =>
      new THREE.TorusGeometry(1, 0.065, 4, 24).scale(w, h, 0.047).translate(0, y, 0.308);
    part(
      'Hub emblem',
      mergeGeometries([oval(0.077, 0.052), oval(0.026, 0.05), oval(0.058, 0.018, 0.018)]),
      alloy,
    );
  } else part('Hub emblem', plate(0.049, 0.009, 0.299, 12), bright);
  return wheel;
}
