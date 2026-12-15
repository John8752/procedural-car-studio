import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { disposeModel } from './car.js';
import { rearRadius } from './wheels.js';
import { models } from './fleet.js';
import { buildModel, createBatch, placeModel, count } from './instances.js';

import { traffic, hz } from './traffic.js';
import { signals } from './signals.js';
import { intersection } from './intersection.js';

const $ = (id) => document.getElementById(id);
const nextFrame = () => new Promise(requestAnimationFrame);

// Two transition bands prevent a crawling car from flipping levels near a boundary.
export function levelAt(distance, previous) {
  if (distance < (previous === 0 ? 34 : 30)) return 0;
  if (distance < (previous === 1 ? 88 : 80)) return 1;
  return 2;
}

// Wheel vertices are baked in vehicle coordinates. Spin each axle around
// its own hub, using the same distance travelled for both tyre sizes.
export function rollWheels({ body, front, rear }, { type, radius, wheelbase }, travel) {
  const rearR = rearRadius(type, radius);
  const half = wheelbase / 2;
  front.makeRotationZ(travel / radius);
  if (rearR === radius) rear.copy(front);
  else rear.makeRotationZ(travel / rearR);
  rollAxle(front, body, -half, radius);
  rollAxle(rear, body, half, rearR);
}

function rollAxle(matrix, body, x, y) {
  // T(pivot) R T(-pivot) without allocating temporary matrices each frame.
  const a = 1 - matrix.elements[0],
    b = matrix.elements[1];
  matrix.setPosition(x * a + y * b, y * a - x * b, 0).premultiply(body);
}

function contactShadows() {
  const shadows = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p;void main(){
      p=position.xz;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
      fragmentShader: `varying vec2 p;void main(){
      vec2 d=abs(p*vec2(6.4,3.5))-vec2(1.68,.48);
      float k=length(max(d,0.))+min(max(d.x,d.y),0.);
      float alpha=.62*(1.-smoothstep(.21,.65,k))+.36*(1.-smoothstep(.22,1.25,k));
      gl_FragColor=vec4(.009,.01,.016,alpha);
    }`,
    }),
    count,
  );
  shadows.renderOrder = -1;
  shadows.frustumCulled = false;
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return shadows;
}

export function createLot({ renderer, canvas, environment, request, seed, onSeed }) {
  const scene = new T.Scene();
  scene.environment = environment;
  const camera = new T.PerspectiveCamera(20, 1, 0.25, 800);
  const controls = new OrbitControls(camera, canvas);
  controls.minPolarAngle = 0.06;
  controls.maxPolarAngle = 1.37;
  controls.screenSpacePanning = false;
  controls.minDistance = 5;
  controls.maxDistance = 700;
  controls.maxTargetRadius = 90;
  const altitude = $('altitude');
  let cameraChanged = true,
    preset = true;
  const viewVector = new T.Vector3();
  const frustum = new T.Frustum(),
    clipMatrix = new T.Matrix4(),
    sphere = new T.Sphere();
  const ground = intersection(),
    poles = signals(),
    shadows = contactShadows(),
    key = new T.DirectionalLight(),
    rim = new T.DirectionalLight();
  scene.add(ground.group, poles.group, shadows, key, rim);
  key.position.set(-5, 7, 4);
  rim.position.set(6, 3, -1);
  const stats = $('lotStats'),
    stress = $('stress'),
    loading = $('loading');
  const types = Object.keys(models);
  let fleet = createBatch(seed),
    groups = [],
    mode,
    aspect = 1,
    sim,
    slots,
    lastTime,
    accumulator = 0,
    running = true,
    closeUp = false,
    liveStart,
    liveFrames = 0,
    revision = 0,
    loaded = false,
    timing = null;
  const set = (id, value) => {
    const el = $(id);
    if (el.textContent !== value) el.textContent = value;
  };

  function resetTraffic() {
    sim = traffic(fleet);
    slots = new Map(types.map((type) => [type, [[], [], []]]));
    for (const c of sim.cars) {
      c.matrix = { body: new T.Matrix4(), front: new T.Matrix4(), rear: new T.Matrix4() };
      c.shade = new T.Matrix4()
        .makeRotationY(c.yaw)
        .scale(new T.Vector3(c.length * 1.41, 1, c.config.width * 1.88));
      c.matrix.body.makeRotationY(c.yaw);
      c.center = groups.find((g) => g.name === c.config.type).userData.center;
    }
    accumulator = 0;
    lastTime = undefined;
    updateTraffic(true);
    request();
  }
  function updateTraffic(recolor = false) {
    const { ns, ew, nsLeft, ewLeft } = sim.lights;
    poles.update(ns, ew);
    for (const bins of slots.values()) for (const bin of bins) bin.length = 0;
    const counts = [0, 0, 0];
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(
      clipMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    let submitted = 0;
    const fixed = { full: 0, medium: 1, balanced: 2 }[mode];
    for (const c of sim.cars) {
      const alongX = c.axis === 'ew';
      const x = alongX ? c.s * c.sign : -c.offset,
        z = alongX ? c.offset : c.s * c.sign;
      const { body } = c.matrix;
      const offset = c.center * c.sign;
      const distance = Math.hypot(camera.position.x - x, camera.position.y - 1, camera.position.z - z);
      const level = fixed ?? levelAt(distance, c.level);
      if (c.level !== level) recolor = true;
      c.level = level;
      counts[level]++;
      // Use a slightly oversized bound so mirrors and underbody shadows do not pop at the edge.
      sphere.center.set(x, 1, z);
      sphere.radius = c.length * 0.5 + 1.45;
      const visible = frustum.intersectsSphere(sphere);
      if (c.visible !== visible) recolor = true;
      c.visible = visible;
      if (!visible) continue;
      slots.get(c.config.type)[level].push(c);
      body.setPosition(x + (alongX ? offset : 0), 0, z + (alongX ? 0 : offset));
      rollWheels(c.matrix, c.config, c.travel);
      shadows.setMatrixAt(submitted++, c.shade.setPosition(x, 0.014, z));
    }
    shadows.count = submitted;
    set('inView', String(submitted));
    for (const group of groups) placeModel(group, slots.get(group.name)[group.userData.level], recolor);
    counts.forEach((n, i) => set('lod' + i, String(n)));
    cameraChanged = false;
    shadows.instanceMatrix.needsUpdate = true;
    const names = { red: '红灯', amber: '黄灯', green: '绿灯' };
    for (const [axis, state, seconds] of [
      ['ns', ns, nsLeft],
      ['ew', ew, ewLeft],
    ]) {
      const lamp = $(axis);
      if (lamp.dataset.state !== state) lamp.dataset.state = state;
      set(axis + 'Text', names[state] + ' ' + seconds + 's');
    }
    set('through', String(sim.passed));
  }
  // The altitude control and mouse controls move the same perspective camera.
  // Widen the lens on descent so a low viewpoint still shows the crossing.
  function projection() {
    const height = T.MathUtils.clamp(camera.position.y, 6, 180);
    const overviewTilt = Math.asin(T.MathUtils.clamp(0.96 / aspect, 0.415, 0.88));
    const distance = 91 / Math.sin(overviewTilt);
    const span = Math.max(151, aspect * (130 * Math.sin(overviewTilt) + 6));
    const farFov = (2 * Math.atan(span / (2 * aspect * distance)) * 180) / Math.PI;
    camera.aspect = aspect;
    camera.fov = T.MathUtils.lerp(farFov, Math.max(farFov, 49), Math.max(0, (92 - height) / 86) ** 2);
    camera.updateProjectionMatrix();
    altitude.value = String(Math.round(height));
    set('metres', altitude.value + ' m');
    cameraChanged = true;
    request();
  }
  function moved() {
    const y = T.MathUtils.clamp(camera.position.y, 6, 180);
    if (Math.abs(camera.position.y - y) > 0.0001) {
      viewVector.copy(camera.position).sub(controls.target);
      camera.position
        .copy(controls.target)
        .addScaledVector(viewVector, (y - controls.target.y) / viewVector.y);
    }
    projection();
  }
  function adjustHeight(height) {
    const az = controls.getAzimuthalAngle();
    const tilt = T.MathUtils.lerp(
      0.345 + 0.22 * T.MathUtils.smoothstep(height, 6, 24),
      Math.asin(T.MathUtils.clamp(0.96 / aspect, 0.415, 0.88)),
      T.MathUtils.smoothstep(height, 38, 80),
    );
    // Offset the focus slightly toward the near edge in overview to centre the projected roads.
    if (preset) {
      const shift = 12 * T.MathUtils.smoothstep(height, 35, 85);
      controls.target.set(shift * Math.sin(az), 1, shift * Math.cos(az));
    }
    camera.position
      .setFromSphericalCoords((height - 1) / Math.sin(tilt), Math.PI / 2 - tilt, az)
      .add(controls.target);
    controls.update();
    projection();
  }
  function fit() {
    preset = true;
    controls.target.set(0, 1, 0);
    camera.position.set(65, 90, 65);
    controls.update();
    adjustHeight(closeUp ? 42 : 92);
    $('detail').setAttribute('aria-pressed', closeUp);
    set('detail', closeUp ? '全景' : '路口特写');
  }
  function home() {
    closeUp = false;
    fit();
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    aspect = w / h;
    set('resolution', canvas.width + ' × ' + canvas.height);
    if (!loaded) fit();
    else if (preset) adjustHeight(+altitude.value);
    else projection();
  }
  function light(mode) {
    ground.light(mode);
    scene.background = ground.horizon;
    scene.environmentIntensity = { studio: 0.85, day: 1.02, dusk: 0.53, night: 0.33 }[mode];
    scene.environmentRotation.y = mode === 'day' ? 0.78 : 0.12;
    key.color.set({ studio: 0xfffaf2, day: 0xf1f6ff, dusk: 0xffac69, night: 0x8dc0ff }[mode]);
    rim.color.set({ studio: 0xe9f0ff, day: 0xfff9f2, dusk: 0xffe1a1, night: 0x84b5ff }[mode]);
    key.intensity = { studio: 1.52, day: 1.87, dusk: 3.3, night: 0.99 }[mode];
    rim.intensity = mode === 'night' ? 3.5 : 1.7;
    request();
  }

  function report(ms, frames, average) {
    if (!frames || ms <= 0) return;
    set('fps', ((frames * 1000) / ms).toFixed(1));
    set('frameTime', (ms / frames).toFixed(1));
    set('fpsLabel', average ? '平均 FPS' : '实时 FPS');
  }

  function play(on) {
    running = on;
    lastTime = liveStart = undefined;
    liveFrames = 0;
    if (!on && $('fpsLabel').textContent === '实时 FPS') set('fpsLabel', '暂停前 FPS');
    set('playLabel', on ? '暂停' : '继续');
    $('play').setAttribute('aria-pressed', on);
    request();
  }
  function stop() {
    if (!timing) return;
    report(timing.last - timing.start, timing.frames, true);
    timing = null;
    stress.setAttribute('aria-pressed', 'false');
    stress.firstElementChild.textContent = '开始压测';
    play(false);
  }
  function resetStats() {
    stop();
    set('fps', '—');
    set('frameTime', '—');
    set('fpsLabel', 'FPS');
  }
  function toggle() {
    if (timing) return stop();
    if (!loaded) return;
    resetStats();
    resetTraffic();
    play(true);
    timing = { frames: 0, sampleFrames: 0 };
    stress.setAttribute('aria-pressed', 'true');
    stress.firstElementChild.textContent = '停止 · 60s';
    request();
  }
  function render(t) {
    if (!loaded) return;
    if (running && !document.hidden) {
      if (!timing) {
        if (lastTime !== undefined && t - lastTime > 400) {
          liveStart = undefined;
          liveFrames = 0;
        }
        if (liveStart === undefined) liveStart = t;
        else liveFrames++;
        if (t - liveStart >= 500) {
          report(t - liveStart, liveFrames, false);
          liveFrames = 0;
          liveStart = t;
        }
      }
      if (lastTime !== undefined) accumulator += (Math.min(250, t - lastTime) * hz) / 1000;
      lastTime = t;
      if (accumulator >= 1) {
        do {
          sim.step();
          accumulator--;
        } while (accumulator >= 1);
        updateTraffic();
      }
      request();
    }
    if (timing) {
      const b = timing;
      if (b.start === undefined) b.start = b.sample = t;
      else {
        b.frames++;
        b.sampleFrames++;
      }
      b.last = t;
      const elapsed = t - b.start;

      if (t - b.sample >= 500) {
        report(t - b.sample, b.sampleFrames, false);
        b.sampleFrames = 0;
        b.sample = t;
        stress.firstElementChild.textContent =
          '停止 · ' + Math.max(0, 60 - Math.floor(elapsed / 1000)) + 's';
      }
      if (elapsed >= 60000) stop();
    }
    if (cameraChanged) updateTraffic();
    renderer.render(scene, camera);
    const { triangles, calls } = renderer.info.render;
    set('tris', (triangles / 10000).toFixed(1));
    set('draws', String(calls));
    if (stats.dataset.ready !== 'true') {
      set('totalCars', String(fleet.length));
      loading.hidden = true;
      stats.dataset.ready = 'true';
      stress.disabled = $('regenerate').disabled = $('play').disabled = $('quality').disabled = false;
    }
  }
  function clear() {
    loaded = false;
    for (const g of groups) {
      scene.remove(g);
      disposeModel(g);
    }
    groups = [];
    stats.dataset.ready = 'false';
    stats.dataset.lodReady = 'false';
  }
  async function load() {
    const rev = ++revision;
    resetStats();
    mode = $('quality').value;
    if (groups.length === types.length * 3 && loaded) {
      for (const c of sim.cars) c.level = undefined;
      updateTraffic(true);
      request();
      return;
    }
    clear();
    stress.disabled = $('regenerate').disabled = $('play').disabled = $('quality').disabled = true;
    for (const key of ['totalCars', 'tris', 'draws']) set(key, '—');
    loading.hidden = false;
    try {
      // Cache all 21 model variants once. A camera move only updates the
      // instance lists, never the underlying vertex/index buffers.
      for (const level of [2, 1, 0])
        for (const type of types) {
          loading.textContent =
            '正在生成' +
            ['高', '中', '低'][level] +
            '精度模型  ' +
            (groups.length + 1) +
            ' / ' +
            types.length * 3;
          await nextFrame();
          if (rev !== revision) return;
          const g = buildModel(type, level);
          groups.push(g);
          scene.add(g);
        }
      loaded = true;
      stats.dataset.lodReady = 'true';
      resetTraffic();
      play(true);
    } catch (err) {
      console.error(err);
      $('quality').disabled = false;
      clear();
      loading.textContent = '车辆加载失败，请切换精度或刷新网页。';
    }
  }
  function shuffle() {
    if (!loaded) return;
    resetStats();
    onSeed(++seed);
    fleet = createBatch(seed);
    stats.dataset.ready = 'false';
    resetTraffic();
    play(true);
  }
  function hidden() {
    liveStart = lastTime = undefined;
    liveFrames = 0;
    if (document.hidden) stop();
    else request();
  }
  document.addEventListener('visibilitychange', hidden);
  controls.addEventListener('change', moved);
  controls.addEventListener('start', () => {
    preset = false;
  });
  altitude.oninput = () => adjustHeight(+altitude.value);
  $('play').onclick = () => {
    if (timing) stop();
    else {
      if (!running) resetStats();
      play(!running);
    }
  };
  $('detail').onclick = () => {
    closeUp = !closeUp;
    fit();
  };
  $('quality').onchange = load;
  $('lotHome').onclick = home;
  $('regenerate').onclick = shuffle;
  stress.onclick = toggle;
  light(document.body.dataset.light);
  function dispose() {
    revision++;
    stop();
    clear();
    document.removeEventListener('visibilitychange', hidden);
    controls.dispose();
    altitude.oninput = null;
    $('detail').onclick =
      $('play').onclick =
      $('quality').onchange =
      $('lotHome').onclick =
      $('regenerate').onclick =
      stress.onclick =
        null;
    disposeModel(scene);
  }
  return { render, resize, light, load, dispose };
}
