import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createLot } from './lot.js';
import { makeCar, disposeModel, coat } from './car.js';

// An HDR studio made of long overhead diffusers and dark flags.
// Reflections stay aligned with the car as the viewer orbits it.
function environment(renderer) {
  const room = new T.Scene();
  room.background = new T.Color(0.018, 0.018, 0.021);
  const panel = (x, y, z, w, h, power, color = 0xffffff) => {
    const m = new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { tint: { value: new T.Color(color).multiplyScalar(power) } },
      vertexShader: `varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform vec3 tint;
        void main(){
          float k=(1.-smoothstep(.45,1.,abs(q.x)))*(1.-smoothstep(.55,1.,abs(q.y)));
          gl_FragColor=vec4(tint*mix(.04,1.,k),1.);
        }`,
    });
    const p = new T.Mesh(new T.PlaneGeometry(w, h), m);
    p.position.set(x, y, z);
    p.lookAt(0, 0, 0);
    room.add(p);
  };
  panel(0, 9, 0, 23, 20, 2.3);
  panel(0, -7, 0, 50, 50, 0.174, 0xe7e8ec);
  panel(2, 4.6, 9, 34, 1.75, 4.8, 0xf1f5ff);
  panel(0, 6, -9, 30, 2.5, 6.2);
  panel(-9, 5, -1, 19, 3.5, 4.5, 0xffefdb);
  panel(10, 3.35, 0, 25, 1.85, 4.7);
  panel(-3, 6, 6, 12, 1.2, 3.2);
  panel(0, -1, 6, 26, 1, 0.102);
  panel(4, -1, 6, 24, 2.1, 0.29);
  const pmrem = new T.PMREMGenerator(renderer);
  const target = pmrem.fromScene(room, 0);
  pmrem.dispose();
  disposeModel(room);
  return target.texture;
}

function backdrop() {
  // The cyclorama is finite so the light banks show real parallax during an orbit.
  const wall = new T.Mesh(
    new T.CylinderGeometry(6.25, 6.25, 10, 128, 1, true),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 p;
      void main(){
        float u=atan(p.x,-p.z),y=p.y+5.;
        float a=sin(u*2.+2.389);
        float b=sin(4.*u-1.4);
        vec3 wall=vec3(.004,.004,.005)+.007*(1.+b)+.004*sin(8.*u);
        float panel=1.-smoothstep(.735,.742,abs(a));
        
        float softbox=panel*smoothstep(.01,.04,y)*(1.-smoothstep(3.6,3.64,y));
        float value=mix(.072,.215,.5+.5*cos(u*5.+.48*y));
        wall+=softbox*value*vec3(.96,.98,1.);
        gl_FragColor=vec4(wall,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  wall.position.y = 5;
  return wall;
}

// Signed distance to the underbody and tyre footprints, no shadow bitmap.
function shadow() {
  const uniforms = {
    size: { value: new T.Vector2() },
    center: { value: 0 },
    wheel: { value: new T.Vector2() },
    axle: { value: 0 },
    beam: { value: 0 },
    studioFloor: { value: 0 },
    mirrorImage: { value: null },
    screen: { value: new T.Vector2(1, 1) },
  };
  const plane = new T.Mesh(
    new T.PlaneGeometry(120, 120),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 p;
      uniform vec2 size,wheel;
      uniform float axle,beam,studioFloor,center;
      uniform vec2 screen;
      uniform sampler2D mirrorImage;
      float footprint(vec2 point,vec2 extent,float corner){
        vec2 d=abs(point)-extent+corner;
        return min(max(d.x,d.y),0.)+length(max(d,0.))-corner;
      }
      void main(){
        vec2 localPos=p-vec2(center,0.);
        float d=footprint(localPos,size-vec2(.074,.035),.48);
        float near=1.-smoothstep(-.40,.39,d);
        float outer=1.-smoothstep(-.46,1.,footprint(localPos-vec2(-.12,.075),size,.69));
        vec2 contact=abs(p)-vec2(axle,wheel.x);
        float tire=1.-smoothstep(-.047,.153,footprint(contact,vec2(.152,wheel.y),.083));
        float alpha=min(.998,max(tire,.72*near+.39*outer+.123*exp(-dot(contact,contact)*3.)));
        float dx=-localPos.x-size.x;
        vec2 q=vec2((dx-1.25)/1.29,(abs(p.y)-size.y*.65)/(.34+.26*max(dx,0.)));
        float pool=beam*(1.-smoothstep(.05,1.,dot(q,q)));
        float tail=beam*(1.-smoothstep(.0,1.,length(vec2((localPos.x-size.x-.36)*1.6,(abs(p.y)-size.y*.57)*2.))));
        gl_FragColor=vec4(mix(vec3(.002,.002,.002),vec3(1.,.8,.52),pool)+vec3(tail,0.,0.),max(alpha,max(pool,tail)*.56));
        if(studioFloor>1.5){
          float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
          float intensity=.18+.65*exp(-.065*dot(p,p))+.034*sin(3.*p.x+1.5*p.y);
          float pool=1.-.55*smoothstep(3.7,6.4,length(p));
          vec3 light=vec3(.93,.957,1.)*intensity*pool*(.97+.06*grain);
          gl_FragColor=vec4(light*(1.-alpha*.991),1.);
        }else if(studioFloor>.5){
          vec2 uv=gl_FragCoord.xy/screen;
          uv.y=1.-uv.y;
          float spread=.003+.015*smoothstep(1.,3.5,d);
          vec3 refl=vec3(0.);
          for(int i=0;i<9;i++){
            float a=float(i)*2.4;
            refl+=texture2D(mirrorImage,uv+vec2(cos(a),sin(a))*sqrt(float(i))*spread*.34).rgb;
          }
          float spot=exp(-1.51*dot(p/vec2(3.05,1.91),p/vec2(3.05,1.91)));
          float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
          vec3 gray=vec3(.391,.387,.382)*spot*(.977+noise*.045)+.004;
          gl_FragColor=vec4((gray+min(refl,vec3(6.))*.0073*exp(-.56*max(d,0.)))*(1.-alpha),1.-smoothstep(4.,10.,length(p)));
        }
        #include <colorspace_fragment>
      }`,
    }),
  );
  plane.rotation.x = -Math.PI / 2;
  function update({ type, wheelbase, width, radius, front, rear }) {
    uniforms.size.value.set((rear - front) * 0.5, width / 2);
    uniforms.wheel.value.set(width / 2 - radius * (type === 'porsche' ? 0.448 : 0.32), radius * 0.32);
    uniforms.axle.value = wheelbase / 2;
    uniforms.center.value = (front + rear) / 2;
  }
  return { plane, update, beam: uniforms.beam, uniforms };
}

export function studio(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene();
  scene.environment = environment(renderer);
  const floor = shadow();
  const wall = backdrop();
  scene.add(floor.plane, wall);
  const camera = new T.PerspectiveCamera(20, 1, 0.05, 70);
  const mirrorCamera = new T.PerspectiveCamera();
  const reflection = new T.WebGLRenderTarget(1, 1, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
  });
  floor.uniforms.mirrorImage.value = reflection.texture;
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.493;
  controls.minPolarAngle = 0.05;
  controls.autoRotateSpeed = 1.5;
  const key = new T.DirectionalLight(),
    rim = new T.DirectionalLight();
  key.position.set(-5, 7, 4);
  rim.position.set(6, 3, -1);
  scene.add(key, rim);
  let lot,
    seed = 1,
    current,
    config,
    raf = 0,
    fitDistance = 0,
    preset = 0;
  function light(mode) {
    const [power, tint, back, backPower, env, exposure] = {
      studio: [1.01, 0xfffaf2, 0xf2f6ff, 1.32, 0.51, 0.992],
      day: [1.34, 0xf1f5ff, 0xeaf3ff, 1.78, 0.824, 1.007],
      dusk: [2.9, 0xffab67, 0xffdb90, 3.5, 0.47, 1.01],
      night: [0.78, 0x8abcff, 0x93c5ff, 3.5, 0.31, 0.89],
    }[mode];
    wall.visible = mode === 'day';
    floor.uniforms.studioFloor.value = wall.visible ? 2 : +(mode === 'studio');
    key.position.set(-5, 7, mode === 'day' ? -3 : 4);
    rim.position.set(6, 3, mode === 'day' ? 2 : -1);
    scene.environmentRotation.y = mode === 'day' ? 0.78 : 0;
    floor.beam.value = mode === 'night' ? 0.82 : mode === 'dusk' ? 0.26 : 0;
    key.color.set(tint);
    key.intensity = power;
    rim.color.set(back);
    rim.intensity = backPower;
    scene.environmentIntensity = env;
    renderer.toneMappingExposure = exposure;
    lot?.light(mode);
    request();
  }
  function render(t) {
    raf = 0;
    if (lot) return lot.render(t);
    controls.update();
    if (floor.uniforms.studioFloor.value === 1) {
      mirrorCamera.copy(camera);
      mirrorCamera.position.y *= -1;
      mirrorCamera.lookAt(controls.target.x, -controls.target.y, controls.target.z);
      floor.plane.visible = false;
      renderer.setRenderTarget(reflection);
      renderer.render(scene, mirrorCamera);
      renderer.setRenderTarget(null);
      floor.plane.visible = true;
    }
    renderer.render(scene, camera);
    if (controls.autoRotate) request();
  }
  function request() {
    if (!raf) raf = requestAnimationFrame(render);
  }
  function frame(reset = false, rearView = false) {
    if (lot || !config) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const { front, rear } = current.userData;
    const length = rear - front;
    const ratio = fitDistance ? controls.getDistance() / fitDistance : 1;
    camera.aspect = w / h;
    const turbo = config.type === 'porsche';
    const sports = turbo || config.type === 'coupe';
    // Approximate fits against the wheel centres, plate and roof in the photo set.
    // Angle, elevation, distance, then focal length and principal point in a
    // 900 x 600 frame. Lateral shift crops without changing vanishing points.
    const poses = turbo ? [
      [0, 3.4, 8.65], [43.7, 0.35, 5.33, 866, 482, 308],
      [90, 0.48, 19.8, 2910, 435, 319], [153.2, 0.5, 6.23, 1110, 387, 299],
      [180, 1.1, 7.93, 1965, 453, 305], [-166, 1.55, 6.3, 1270, 438, 294],
      [-90, 0.48, 19.8, 2910, 465, 319], [50.1, 13.15, 5.04, 749, 476, 267],
    ] : config.type === 'coupe' ? [
      [0, 0.45, 12.9, 4710, 450, 319], [50.6, -1.22, 9.8, 2000, 484, 340],
      [90, 0.5, 24.6, 4840, 457, 317], [130, 1, 16, 3310, 415, 354],
      [180, 0.52, 12.5, 4220, 456, 328], [-130, 1, 16, 3310, 485, 354],
      [-90, 0.5, 24.6, 4840, 443, 317], [-46.3, 29.1, 18.75, 3205, 445, 254],
    ] : [
      [0, 1.3, 11.2], [57, 1.4, 9.5], [90, 1.2, 14.5], [126, 2.1, 9.7],
      [180, 1.6, 11.2], [-138, 8, 9.5], [-90, 1.2, 14.5], [-49, 17, 8.3],
    ];
    const detail = turbo && preset >= 9;
    const pose = detail ? (preset === 9 ? [31, 21, 1.43] : [0, 4, 1.65]) : poses[preset - 1];
    const rad = Math.PI / 180;
    const yaw = pose && pose[0] * rad, pitch = pose && pose[1] * rad;
    camera.clearViewOffset();
    controls.maxPolarAngle = pitch < 0 ? Math.PI * 0.512 : Math.PI * (pose && sports ? 0.499 : 0.493);
    camera.fov = turbo ? 19.2 : sports ? 17.4 : 18.6;

    fitDistance = Math.max(
      (length + 0.16) / (0.352 * camera.aspect * (w < 700 ? 0.86 : 0.75)),
      (config.height + 0.86) / 0.241,
    );
    fitDistance *= Math.tan(Math.PI / 18) / Math.tan((Math.PI * camera.fov) / 360);
    if (w >= 700 && config.type === 'pickup') fitDistance *= 0.948;
    if (detail) {
      fitDistance = pose[2];
      camera.fov = 2 / rad * Math.atan(Math.max(0.273, 0.319 / camera.aspect) / fitDistance);
    } else if (pose && pose.length > 3) {
      const size = Math.max(length / (turbo ? 4.534 : 4.38), config.width / (turbo ? 1.9 : 1.865),
        config.height / (turbo ? 1.303 : 1.295));
      fitDistance = pose[2] * size;
      const scale = Math.min(w / 900, h / 600);
      camera.fov = 2 / rad * Math.atan(h / (2 * pose[3] * scale));
      camera.setViewOffset(w, h, scale * (450 - pose[4]), scale * (300 - pose[5]), w, h);
    } else if (pose) {
      const x = Math.abs(Math.cos(yaw)), z = Math.abs(Math.sin(yaw));
      const width = length * z + config.width * x;
      const depth = length * x + config.width * z;
      const height = config.height * Math.cos(pitch) + depth * Math.sin(pitch);
      const margin = Math.max(width / ((x > 0.99 ? 0.74 : 0.88) * camera.aspect), height / 0.74);
      fitDistance = pose[2] * length / 4.45;
      camera.fov = 2 / rad * Math.atan(margin / (2 * (fitDistance - depth * 0.225)));
    } else if (sports && w >= 700) fitDistance *= 0.975;
    camera.updateProjectionMatrix();
    const dir = camera.position.clone().sub(controls.target);
    if (reset) {
      if (pose) dir.set(-Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch));
      else if (rearView) dir.set(sports ? 0.895 : 1.1, 0.069, -1);
      else if (sports) dir.set(turbo ? -0.874 : -0.81, turbo ? 0.131 : 0.105, wall.visible ? -1 : 1);
      else if (wall.visible) dir.set(-0.986, 0.062, -1);
      else dir.set(
        config.type === 'suv' ? -1.02 : config.type === 'pickup' ? -1.09 : -1.13,
        config.type === 'pickup' ? 0.054 : 0.072,
        1,
      );
    }
    controls.target.set((front + rear) / 2 - 0.092, config.height * (wall.visible ? 0.52 : 0.481), 0);
    if (pose) controls.target.set((front + rear) / 2, config.height * 0.5, 0);
    if (detail) {
      const { x, y, z } = current.userData.headlamp;
      controls.target.set(x, y, z);
    }
    controls.minDistance = fitDistance * (detail ? 0.62 : 0.36);
    controls.maxDistance = Math.min(65, fitDistance * 1.85);
    camera.position
      .copy(controls.target)
      .addScaledVector(dir.normalize(), fitDistance * (reset ? 1 : ratio));
    controls.update();
    request();
  }
  function resize() {
    renderer.setPixelRatio(
      Math.min(Math.max(devicePixelRatio, 1.5), 2, 2160 / Math.max(1, canvas.clientWidth)),
    );
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    if (lot) return lot.resize();
    renderer.getDrawingBufferSize(floor.uniforms.screen.value);
    reflection.setSize(Math.ceil(canvas.clientWidth * 0.55), Math.ceil(canvas.clientHeight * 0.55));
    frame();
  }
  new ResizeObserver(resize).observe(canvas);
  controls.addEventListener('change', request);
  light('studio');
  resize();
  function show(c, reset = false) {
    if (current) {
      scene.remove(current);
      disposeModel(current);
    }
    if (reset || (preset >= 9 && c.type !== 'porsche')) {
      preset = 0;
      reset = true;
    }
    config = c;
    current = makeCar(c);
    scene.add(current);
    floor.update(current.userData);
    frame(reset);
    request();
  }
  // Reuse the same WebGL context and lighting for all thumbnails.
  const preview = new T.PerspectiveCamera(21, 2.3, 0.05, 60);
  const thumbTarget = new T.WebGLRenderTarget(368, 160, { samples: 4 });
  thumbTarget.texture.colorSpace = T.SRGBColorSpace;
  const pixels = new Uint8Array(368 * 160 * 4);
  function thumbnail(c, out) {
    const temp = c === config ? current : makeCar(c, true);
    if (temp !== current) {
      current.visible = false;
      scene.add(temp);
      floor.update(temp.userData);
    }
    const height = c.height;
    const { front, rear } = temp.userData;
    const dist = Math.max((rear - front + 0.295) / 0.69, (height + 0.86) / 0.316);
    preview.position.set(-0.44 * dist, height * 0.44 + 0.193 * dist, 0.9 * dist);
    preview.lookAt((rear + front) / 2 - 0.1, height * 0.41, 0);
    renderer.setRenderTarget(thumbTarget);
    const saved = floor.uniforms.studioFloor.value;
    floor.uniforms.studioFloor.value = 0;
    wall.visible = false;
    renderer.render(scene, preview);
    floor.uniforms.studioFloor.value = saved;
    wall.visible = saved === 2;
    renderer.readRenderTargetPixels(thumbTarget, 0, 0, 368, 160, pixels);
    renderer.setRenderTarget(null);
    const ctx = out.getContext('2d');
    const data = ctx.createImageData(368, 160);
    for (let i = 0; i < 160; i++)
      data.data.set(pixels.subarray(i * 1472, (i + 1) * 1472), (159 - i) * 1472);
    ctx.putImageData(data, 0, 0);
    if (temp !== current) {
      scene.remove(temp);
      disposeModel(temp);
      current.visible = true;
      floor.update(current.userData);
    }
  }
  function repaint() {
    coat(current.lacquer, config);
    request();
  }
  return {
    enterLot() {
      if (lot) return;
      controls.disconnect();
      controls.autoRotate = false;
      lot = createLot({
        renderer,
        canvas,
        environment: scene.environment,
        request,
        seed,
        onSeed: (n) => (seed = n),
      });
      resize();
      lot.load();
    },
    exitLot() {
      if (!lot) return;
      lot.dispose();
      lot = null;
      controls.connect();
      resize();
    },
    show,
    light,
    thumbnail,
    repaint,
    reset(rear = false, view = 0) {
      preset = view;
      frame(true, rear);
    },
    rotate(on) {
      controls.autoRotate = on;
      request();
    },
  };
}
