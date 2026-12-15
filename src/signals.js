import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const lanes = [1.8, 5.4, 9, 12.6];
const phases = ['red', 'amber', 'green'];
const bright = [0xff2316, 0xffba08, 0x12ff89].map((c) => new T.Color(c));
const dark = [0x351d22, 0x302a1a, 0x12332c].map((c) => new T.Color(c));

// Build one corner facing traffic arriving from +Z, on the +X half of the road.
// The other three corners are quarter turns of this entire assembly.
function corner() {
  const parts = [],
    lenses = [];
  const steel = 0x77838c,
    charcoal = 0x283037,
    black = 0x0b1014;
  const pole = 15.64;
  function add(geometry, color) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const n = g.attributes.position.count;
    const colors = new T.BufferAttribute(new Float32Array(3 * n), 3);
    const c = new T.Color(color);
    for (let i = 0; i < n; i++) colors.setXYZ(i, c.r, c.g, c.b);
    g.setAttribute('color', colors);
    parts.push(g);
  }
  function tube(start, end, radius, color, top = radius) {
    const a = new T.Vector3(...start),
      b = new T.Vector3(...end);
    const axis = b.clone().sub(a);
    const g = new T.CylinderGeometry(top, radius, axis.length(), 10);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize()));
    add(g.translate(...a.lerp(b, 0.5).toArray()), color);
  }
  function post(y0, y1, radius, color, top) {
    tube([pole, y0, pole], [pole, y1, pole], radius, color, top);
  }
  post(0, 0.24, 0.31, steel);
  post(0.24, 1.14, 0.222, charcoal, 0.18);
  for (const y of [0.43, 0.82]) post(y, y + 0.14, 0.226, 0xeeb647);
  post(1.14, 7.72, 0.16, steel, 0.108);
  post(7.7, 7.85, 0.133, charcoal);
  post(6.04, 6.55, 0.195, charcoal);
  tube([pole, 6.3, pole], [0.48, 6.3, pole], 0.145, steel, 0.086);
  for (const x of [2.12, 7.62]) {
    tube([pole, 7.65, pole], [x, 6.36, pole], 0.033, steel);
  }
  for (const x of lanes) {
    tube([x, 6.3, pole], [x, 6.18, 15.99], 0.093, charcoal);
    const head = new T.Matrix4().makeRotationX(-0.32).setPosition(x, 6.09, 15.99);
    const housing = (w, h, d, r, z, color) =>
      add(new RoundedBoxGeometry(w, h, d, 1, r).translate(0, 0, z).applyMatrix4(head), color);
    housing(2.72, 1.04, 0.32, 0.13, 0, charcoal);
    housing(2.66, 0.986, 0.06, 0.029, 0.146, 0xd7d6bc);
    housing(2.54, 0.89, 0.06, 0.029, 0.18, black);
    for (let i = 0; i < 3; i++) {
      const offset = (i - 1) * 0.823;
      const lens = head.clone().multiply(new T.Matrix4().makeTranslation(offset, 0, 0.271));
      lenses.push(lens);
      add(
        new T.CylinderGeometry(0.363, 0.391, 0.106, 20)
          .rotateX(Math.PI / 2)
          .translate(0, 0, -0.018)
          .applyMatrix4(lens),
        0x303840,
      );
      // Keep the shades shallow so they do not hide the bulbs from above.
      add(
        new T.CylinderGeometry(0.372, 0.382, 0.144, 10, 1, true, -1.19, 2.38)
          .rotateX(-Math.PI / 2)
          .translate(0, 0, 0.037)
          .applyMatrix4(lens),
        charcoal,
      );
    }
  }
  return { structure: mergeGeometries(parts), lenses };
}

// A small illuminated repeater on top keeps the phase readable from the back
// in the overhead view. Both surfaces use the same instance colour.
function optics() {
  const bulb = new T.SphereGeometry(1, 16, 8).scale(0.334, 0.334, 0.094).translate(0, 0, 0.038);
  const repeater = new T.SphereGeometry(1, 12, 6).scale(0.324, 0.066, 0.128).translate(0, 0.512, -0.271);
  return mergeGeometries([bulb, repeater]);
}

function glow() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
    vertexShader: `
      varying vec2 disc;
      varying vec3 tint;
      void main(){
        mat4 mv=modelViewMatrix*instanceMatrix;
        vec4 p=mv*vec4(0.,0.,.135,1.);
        p.xy+=position.xy;
        disc=2.*uv-1.;
        tint=instanceColor*smoothstep(-.05,.58,mv[2].z);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 disc;
      varying vec3 tint;
      void main(){
        float r2=dot(disc,disc);
        gl_FragColor=vec4(tint,.58*exp(-5.5*r2)*(1.-smoothstep(.6,1.,r2)));
        #include <colorspace_fragment>
      }`,
  });
}

export function signals() {
  const group = new T.Group();
  group.name = 'Intersection signals';
  const { structure, lenses } = corner();
  const frames = new T.InstancedMesh(
    structure,
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.39, roughness: 0.47 }),
    4,
  );
  const lights = new T.InstancedMesh(
    optics(),
    new T.MeshBasicMaterial({ toneMapped: false }),
    4 * lenses.length,
  );
  const halos = new T.InstancedMesh(new T.PlaneGeometry(2.27, 2.27), glow(), 4 * lanes.length);
  frames.name = 'Masts and housings';
  lights.name = 'Signal lenses';
  halos.name = 'Signal glow';
  group.add(frames, lights, halos);
  const placements = [];
  for (let i = 0; i < 4; i++) {
    const turn = new T.Matrix4().makeRotationY((i * Math.PI) / 2);
    frames.setMatrixAt(i, turn);
    for (const lens of lenses) {
      const matrix = lens.clone().premultiply(turn);
      lights.setMatrixAt(placements.length, matrix);
      placements.push(matrix);
    }
  }
  // Matrix translations of active halos change with the phase.
  halos.frustumCulled = false;
  let lastNS, lastEW;
  function update(ns, ew) {
    if (ns === lastNS && ew === lastEW) return;
    lastNS = ns;
    lastEW = ew;
    let active = 0;
    for (let j = 0; j < placements.length; j++) {
      const phase = Math.floor(j / lenses.length) % 2 === 0 ? ns : ew;
      const i = j % 3;
      const lit = phases[i] === phase;
      lights.setColorAt(j, lit ? bright[i] : dark[i]);
      if (lit) {
        halos.setMatrixAt(active, placements[j]);
        halos.setColorAt(active++, bright[i]);
      }
    }
    halos.count = active;
    halos.instanceColor.needsUpdate = true;
    halos.instanceMatrix.needsUpdate = true;
    lights.instanceColor.needsUpdate = true;
  }
  update('red', 'red');
  return { group, update };
}
