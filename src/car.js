import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeWheel } from './wheels.js';

import { coachbuilders } from './coachbuilders.js';
import { presets } from './art.js';
import { codes } from './schema.js';

// Model space in metres: +Y up, -X facing forward, +/-Z left and right.
export { presets };
export function defaultConfig(type = 'coupe') {
  return { ...presets[type], gloss: 0.9, metallic: 0.55 };
}
export const limits = {
  wheelbase: [2.1, 3.9],
  width: [1.4, 2.5],
  height: [1.15, 2.17],
  radius: [0.25, 0.5],
  gloss: [0, 1],
  metallic: [0, 1],
};
export function validate(c) {
  if (
    Object.entries(codes).some(([field, values]) => !values.includes(c[field])) ||
    !/^#[0-9a-f]{6}$/i.test(c.color) ||
    typeof c.stripe !== 'boolean'
  )
    throw Error('无效的车型、配色或轮毂');
  for (const [k, [min, max]] of Object.entries(limits)) {
    if (!Number.isFinite(c[k]) || c[k] < min || c[k] > max) throw Error('参数超出范围 ' + k);
  }
}
export function disposeModel(model) {
  const geometries = new Set(),
    materials = new Set();
  model.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry) geometries.add(o.geometry);
    if (o.material) for (const m of [o.material].flat()) materials.add(m);
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}

// The same coordinate functions drive both the panels and the lines on them.
const { max, exp } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));
const bell = (t) => exp(-t * t);
const seq = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i));
const vec = (p) => new T.Vector3(...p);

export function coat(paint, { color, gloss, metallic }) {
  paint.color.set(color);
  paint.metalness = metallic;
  paint.roughness = 0.8 - 0.64 * gloss;
  paint.clearcoat = 1 - 0.999 * (1 - gloss) ** 2;
  paint.clearcoatRoughness = 0.54 - 0.528 * gloss;
  paint.envMapIntensity = 0.45 + 0.61 * gloss;
}

export function makeCar(config, preview = false, separateRoof = false) {
  validate(config);
  const { type, roofColor } = config;
  const car = new T.Group();
  car.name = 'Forma ' + type;
  car.userData = { ...config };
  const material = (name, color, roughness, metalness, extra = {}) =>
    new T.MeshStandardMaterial({
      name,
      color,
      roughness,
      metalness,
      side: T.DoubleSide,
      ...extra,
    });
  const paint = new T.MeshPhysicalMaterial({ name: 'Lacquer', side: T.DoubleSide });
  coat(paint, config);
  // Long softboxes resolve as continuous specular bands on the clear coat.
  paint.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 eye=normalize(vViewPosition);
      vec3 refl=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float fres=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
      float horizon=exp(-pow(abs(refl.y+.19)*5.5,2.));
      float edge=exp(-pow(abs(refl.y-.305)*14.,2.));
      float sweep=exp(-pow(abs(refl.y-.09)*4.25,2.));
      outgoingLight+=clearcoat*diffuseColor.rgb*(.10*sweep+.068*horizon);
      outgoingLight+=clearcoat*(vec3(.021,.023,.028)+diffuseColor.rgb*.055)*edge*smoothstep(.1,.84,abs(refl.z));
      outgoingLight+=clearcoat*vec3(.037,.038,.04)*horizon*fres;
      vec3 nWorld=inverseTransformDirection(normal,viewMatrix);
      outgoingLight*=.66+.34*smoothstep(-.27,.32,nWorld.y);
      float hood=smoothstep(.49,.94,nWorld.y);
      outgoingLight*=1.-.28*hood;
      outgoingLight+=diffuseColor.rgb*.24*hood;
      outgoingLight+=(vec3(.009,.01,.012)+.097*diffuseColor.rgb)*clearcoat*exp(-pow(abs(refl.y+.36)*4.4,2.))*smoothstep(.12,.77,abs(refl.z));
      #include <opaque_fragment>
    `,
    );
  };
  const satin = material('Black anodized', 0x141519, 0.34, 0.62);
  const black = material('Recess', 0x07080b, 0.86, 0.12);
  const trim = material('Smoked chrome', 0x323339, 0.18, 0.76);
  const metal = material('Chrome', 0xb7bbc3, 0.21, 0.9);
  const ivory = material('Pearl', 0xf7f3e5, 0.19, 0.28);
  // Batch rendering tints the roof independently of the other body panels.
  const roofPaint = separateRoof
    ? paint.clone()
    : roofColor === 'black'
      ? trim
      : roofColor === 'ivory'
        ? ivory
        : paint;
  if (separateRoof) {
    roofPaint.name = 'Roof lacquer';
    roofPaint.onBeforeCompile = paint.onBeforeCompile;
  }
  const windowMat = material('Tinted glass', 0x08101a, 0.082, 0.18, {
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    envMapIntensity: 1.4,
    forceSinglePass: true,
  });
  const lamp = material('Optic', 0x4a555d, 0.18, 0.54);
  const lens = material('Crystal', 0xb1bbc9, 0.12, 0.27, {
    transparent: true,
    opacity: 0.355,
    depthWrite: false,
  });
  const glow = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 g;void main(){g=uv;vec4 p=vec4(position,1.);
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*p;}`,
    fragmentShader: `varying vec2 g;void main(){
      gl_FragColor=vec4(.76,.87,1.,pow(1.-abs(g.y*2.-1.),2.5)*.86*sin(3.14159*g.x));
    }`,
  });
  const led = material('Daytime LED', 0xf2fbff, 0.3, 0.33, { emissive: 0xe2f5ff, emissiveIntensity: 3.7 });
  const ruby = material('Ruby', 0x9e0005, 0.21, 0.5, { emissive: 0xe90000, emissiveIntensity: 1.05 });
  const tinted = type === 'coupe' || type === 'porsche';
  windowMat.customProgramCacheKey = () => tinted ? 'sports-glass' : 'standard-glass';
  windowMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 eye=normalize(vViewPosition);
      vec3 refl=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      outgoingLight*=${tinted ? '.088' : '.225'};
      vec3 nW=inverseTransformDirection(normal,viewMatrix);
      float wind=pow(abs(nW.x),1.14)*smoothstep(.035,.615,abs(nW.y));
      outgoingLight+=vec3(.052,.056,.059)*smoothstep(.23,1.,refl.y);
      outgoingLight+=vec3(0.56,0.64,0.66)*${tinted ? '.29' : '1.'}*wind*smoothstep(-.25,.96,-refl.z)*smoothstep(.145,.82,refl.y);
      #include <opaque_fragment>
    `,
    );
  };
  const leather = material('Upholstery', 0x272326, 0.57, 0.07);
  function mesh(name, m, g) {
    const o = new T.Mesh(g, m);
    o.name = name;
    car.add(o);
    return o;
  }
  function box(name, m, p, size, rad = 0.008) {
    const o = mesh(name, m, new RoundedBoxGeometry(...size, preview ? 1 : 2, rad));
    o.position.set(...p);
    return o;
  }
  function pod(name, m, p, size) {
    const o = mesh(name, m, new T.SphereGeometry(1, preview ? 12 : 32, preview ? 7 : 18));
    o.scale.set(...size);
    o.position.set(...p);
    return o;
  }
  function sheet(name, m, rows) {
    const g = new T.BufferGeometry(),
      idx = [],
      n = rows[0].length;
    g.setAttribute('position', new T.Float32BufferAttribute(rows.flat(2), 3));
    for (let i = 1; i < rows.length; i++)
      for (let j = 1; j < n; j++) {
        const k = i * n + j;
        idx.push(k - n - 1, k - n, k, k - n - 1, k, k - 1);
      }
    g.setIndex(idx);
    g.computeVertexNormals();
    return mesh(name, m, g);
  }
  function patch(name, m, n, k, fn) {
    if (preview && !['Bumper', 'Light scatter'].includes(name)) {
      n = Math.max(3, Math.ceil(n * 0.42));
      k = Math.max(2, Math.ceil(k * 0.54));
    }
    return sheet(
      name,
      m,
      seq(n, (u) => seq(k, (v) => fn(u, v))),
    );
  }
  function line(name, m, points, radius = 0.003, closed = false) {
    const path = new T.CatmullRomCurve3(points.map(vec), closed);
    return mesh(
      name,
      m,
      new T.TubeGeometry(
        path,
        preview ? max(6, Math.ceil(points.length * 0.47)) : max(10, points.length * 2),
        radius,
        preview ? 4 : radius > 0.01 ? 10 : 6,
        closed,
      ),
    );
  }
  function bar(name, m, p, q, radius) {
    const delta = vec(q).sub(vec(p)),
      o = mesh(name, m, new T.CylinderGeometry(radius, radius, delta.length(), 12));
    o.position.copy(vec(p).lerp(vec(q), 0.5));
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
    return o;
  }
  car.lacquer = paint;
  coachbuilders[type]({
    T,
    config,
    preview,
    car,
    material,
    paint,
    satin,
    black,
    trim,
    metal,
    ivory,
    roofPaint,
    windowMat,
    lamp,
    lens,
    glow,
    led,
    ruby,
    leather,
    mesh,
    box,
    pod,
    sheet,
    patch,
    line,
    bar,
    makeWheel,
    seq,
    mix,
    smooth,
    clamp,
    bell,
  });
  return car;
}
