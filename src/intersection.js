import * as T from 'three';

// The four approaches use the same coordinates rotated by 90 degrees.
// Positive t is the outbound half of the road. All distances are in metres.
const surface = `
varying vec3 local;
uniform vec3 sun;
uniform vec3 horizon;
uniform float lamps;
float hash(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float aa;
float fill(float d){return 1.-smoothstep(-aa,aa,d);}
float stripe(float d,float halfWidth){return fill(abs(d)-halfWidth);}
float repeatBand(float x,float span){return abs(mod(x+.5*span,span)-.5*span);}
float box(vec2 q,vec2 b){return fill(max(abs(q.x)-b.x,abs(q.y)-b.y));}
float tyre(vec2 p) {
  float side=repeatBand(p.y+.07*sin(.19*p.x),3.6);
  float d=side-1.03;
  return exp(-7.*d*d)+.48*exp(-42.*d*d);
}
float poleShade(vec2 r,vec2 ray,float radius){
  vec2 delta=r-ray*clamp(dot(r,ray)/dot(ray,ray),0.,1.);
  return 1.-smoothstep(radius*.24,radius+.118+aa,length(delta));
}

void main(){
  vec2 p=local.xz, q=abs(p);
  aa=max(.001,.61*max(length(dFdx(p)),length(dFdy(p))));
  vec2 arm=q.x>q.y?p:vec2(p.y,-p.x);
  float s=abs(arm.x), t=arm.y*sign(arm.x), lateral=abs(t);
  vec2 bend=16.4-q;
  float curb=1.2-length(max(bend,0.))-min(max(bend.x,bend.y),0.);
  float stone=noise(1.1*p)-.5, patchy=noise(.17*p)-.5;
  float grit=hash(floor(29.*p))-.5;
  float nearest=29.+28.*clamp(floor((s-15.)/28.),0.,2.);
  float along=abs(s-nearest);
  float pool=exp(-.019*along*along-.033*pow(abs(lateral-12.65),2.));
  vec3 color;
  if(local.y>.001) {
    // Large precast pavers, kerb blocks, tactile crossing pads and park verge.
    vec2 tile=p*vec2(1.25,1.25);
    tile.x+=.5*mod(floor(tile.y),2.);
    float joint=min(repeatBand(tile.x,1.),repeatBand(tile.y,1.))*.8;
    float seam=fill(joint-.009);
    vec3 slab=vec3(.448,.442,.405)*(.91+.105*hash(floor(tile))+.086*grit+.09*stone+.064*patchy);
    slab*=1.-seam*.43;
    float border=fill(curb-.245);
    vec3 cap=vec3(.51,.5,.46)*(.92+.05*grit-.4*fill(repeatBand(s,.96)-.011));
    color=mix(slab,cap,border);
    color*=1.-.22*stripe(curb-.255,.017);
    if(local.y<.134) color*=.46+.45*smoothstep(.075,.134,local.y);
    float crossing=box(vec2(s-17.85,curb-.59),vec2(1.72,.314));
    vec2 raised=mod(p,.071)-.0355;
    float dots=fill(length(raised)-.016)*(1.-smoothstep(.018,.065,aa));
    color=mix(color,vec3(.696,.424,.103)*(.92+.12*dots+.1*grit-.25*seam),crossing);
    vec2 corner=20.85-q;
    float garden=1.85-length(max(corner,0.))-min(max(corner.x,corner.y),0.);
    float lawn=smoothstep(-aa,aa,garden);
    if(lawn>0.){
      float mow=.5+.5*sin(.88*p.x-.53*p.y);
      vec3 leaf=mix(vec3(.074,.145,.051),vec3(.185,.252,.079),.55+patchy+.44*stone);
      leaf*=.85+.1*mow+.19*grit+.18*(noise(5.6*p)-.5);
      color=mix(color,leaf,lawn);
    }
    color*=1.-.25*exp(-6.*abs(garden));
    color*=1.-.34*exp(-1.1*along*along-3.1*pow(abs(curb-1.05),2.));
  }else{
    float approach=smoothstep(13.,19.,s);
    float track=(tyre(arm)+tyre(arm.yx)*(1.-approach))*(.23+.77*approach);
    float wear=noise(vec2(arm.x*.21,arm.y*2.4));
    float laneTint=hash(vec2(floor(arm.y/3.6),step(0.,arm.x)));
    color=vec3(.096,.106,.112)*(.99+.078*laneTint+.106*stone+.09*patchy+.174*grit);
    color*=1.-(.065+.052*wear)*track;
    color*=1.-.062*approach*stripe(repeatBand(t,3.6),.19);
    // Patch repairs follow asphalt seams; rain grates sit inside the gutter.
    float repair=box(vec2(repeatBand(s-37.,42.),lateral-10.6),vec2(1.14,.49));
    color*=1.-.118*repair;
    float gutter=fill(-curb-.54);
    color=mix(color,vec3(.152,.16,.165)*(.96+.12*stone+.14*grit),gutter);
    color*=1.-.52*exp(min(0.,curb)*5.4);
    color*=1.-.19*fill(repeatBand(s,2.4)-.016)*gutter;
    vec2 drain=vec2(repeatBand(s-24.,17.),lateral-14.91);
    float grate=box(drain,vec2(.405,.194));
    color=mix(color,vec3(.045,.052,.056)*(.61+.68*stripe(repeatBand(s,.074),.018)),grate);
    float cover=length(vec2(repeatBand(s-31.7+4.23*sign(t),41.),lateral-5.42));
    color=mix(color,vec3(.068,.073,.074)*(.75+.31*stripe(repeatBand(t+.61*s,.079),.018)),fill(cover-.326));
    color*=1.-.38*stripe(cover-.31,.017);
    float yellow=stripe(lateral-.132,.061)*fill(20.48-s);
    float paint=0.;
    if(s>15.5){
      // Lane dividers become solid at the approach to a stop line.
      float dividers=stripe(repeatBand(t,3.6),.082)*fill(.92-lateral)*fill(lateral-12.);
      float dash=fill(repeatBand(s-39.,9.)-1.55);
      float solid=fill(s-36.)*fill(t);
      paint=dividers*max(dash,solid)*fill(21.-s);
      paint=max(paint,stripe(lateral-14.42,.094)*fill(20.60-s));
      paint=max(paint,stripe(s-21.,.228)*fill(t+.19)*fill(lateral-14.51));
      float zebra=stripe(s-17.85,1.85)*fill(lateral-14.48)*stripe(repeatBand(t,.96),.264);
      paint=max(paint,zebra);
      float ax=min(abs(s-27.6),abs(s-51.6));
      if(ax<3.1 && t<-.23 && t>-14.39){
        float d=s-(s<39.?27.6:51.6);
        float w=repeatBand(t-1.8,3.6);
        float shaft=box(vec2(d-.62,w),vec2(1.73,.137));
        float head=fill(max(max(w-.353*(d+2.44),d+.43),-2.44-d));
        paint=max(paint,max(shaft,head));
      }
    }
    float fleck=hash(floor(p*12.));
    float opacity=clamp(.935+.121*grit-.123*track-.19*step(.934,fleck)-.108*wear,.28,.98);
    color=mix(color,vec3(.816,.824,.79),paint*opacity);
    color=mix(color,vec3(.968,.573,.057),yellow*opacity);
  }
  if(along<6. && lateral>8. && lateral<22.) {
    vec2 pole=sign(p)*(q.x>q.y?vec2(nearest,16.25):vec2(16.25,nearest));
    vec2 toRoad=sign(p)*(q.x>q.y?vec2(0.,-1.):vec2(-1.,0.));
    vec2 ray=vec2(4.86,-3.73);
    vec2 delta=p-pole;
    float shade=poleShade(delta,ray,.094);
    shade=max(shade,poleShade(delta-ray,toRoad*3.32,.082));
    shade=max(shade,poleShade(delta-ray-toRoad*2.63,toRoad*.93,.226));
    color*=1.-.45*shade*(1.-lamps);
  }
  color*=sun;
  color+=vec3(.19,.139,.078)*lamps*pool;
  // Match the clear colour beyond the visible strip of landscape at road level.
  float haze=smoothstep(80.,310.,length(p))*(1.-smoothstep(12.,95.,cameraPosition.y));
  gl_FragColor=vec4(mix(color,horizon,haze),1.);
  #include <colorspace_fragment>
}`;

export function intersection() {
  const group = new T.Group();
  group.name = 'City junction';
  const horizon = new T.Color();
  const sun = { value: new T.Color() },
    lamps = { value: 0 };
  const ground = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { sun, lamps, horizon: { value: horizon } },
    vertexShader: `varying vec3 local;
    void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: surface,
  });
  function add(name, g, m) {
    const o = new T.Mesh(g, m);
    o.name = name;
    group.add(o);
  }
  // Rounded raised pavements in the four corners. Keep the asphalt and its
  // markings coplanar so that distant lines cannot flicker at a grazing angle.
  const d = 520,
    h = 0.14,
    points = [-d, 0, -d, d, 0, -d, d, 0, d, -d, 0, d],
    elements = [0, 2, 1, 0, 3, 2];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const corner = points.length / 3;
      points.push(sx * d, h, sz * d);
      const path = [[15.2, d]];
      for (let i = 0; i <= 14; i++) {
        const a = (Math.PI * i) / 28;
        path.push([16.4 - 1.2 * Math.cos(a), 16.4 - 1.2 * Math.sin(a)]);
      }
      path.push([d, 15.2]);
      for (const [x, z] of path) {
        const j = points.length / 3;
        points.push(x * sx, h, z * sz, x * sx, 0, z * sz);
        if (j > corner + 1) elements.push(corner, j - 2, j, j - 2, j - 1, j, j - 1, j + 1, j);
      }
    }
  const base = new T.BufferGeometry();
  base.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  base.setIndex(elements);
  add('Asphalt · raised sidewalks', base, ground);

  // Batch street furniture and foliage into one vertex-coloured draw.
  const positions = [],
    colors = [],
    normals = [],
    bulbs = [],
    shade = [],
    density = [];
  let seed = 37271;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const cube = new T.BoxGeometry(1, 1, 1),
    cylinder = new T.CylinderGeometry(1, 1, 1, 7);
  const ball = new T.IcosahedronGeometry(1, 0);
  const helper = new T.Object3D(),
    nmat = new T.Matrix3(),
    v = new T.Vector3(),
    radial = new T.Vector3();
  function part(g, x, y, z, w, ht, depth, color, ry = 0, rz = 0) {
    helper.position.set(x, y, z);
    helper.scale.set(w, ht, depth);
    helper.rotation.set(0, ry, rz);
    helper.updateMatrix();
    nmat.getNormalMatrix(helper.matrix);
    const c = new T.Color(color),
      src = g.attributes;
    for (let i = 0; i < (g.index?.count ?? src.position.count); i++) {
      const j = g.index ? g.index.getX(i) : i;
      v.fromBufferAttribute(src.position, j).applyMatrix4(helper.matrix);
      if (color === null) {
        bulbs.push(v.x, v.y, v.z);
        continue;
      }
      positions.push(v.x, v.y, v.z);
      v.fromBufferAttribute(src.normal, j);
      if (g === ball) v.lerp(radial.fromBufferAttribute(src.position, j), 0.77);
      v.applyMatrix3(nmat).normalize();
      normals.push(v.x, v.y, v.z);
      colors.push(c.r, c.g, c.b);
    }
  }
  function shadow(x, z, w, depth, power) {
    const b = shade.length / 3;
    shade.push(x, h + 0.006, z);
    density.push(power);
    let firstRadius;
    for (let i = 0; i <= 14; i++) {
      const a = (i * Math.PI) / 7;
      const r = i === 14 ? firstRadius : 0.95 + rand() * 0.13;
      if (i === 0) firstRadius = r;
      shade.push(x + w * Math.cos(a) * r, h + 0.006, z + depth * Math.sin(a) * r);
      density.push(0);
      if (i) shadowIndex.push(b, b + i, b + i + 1);
    }
  }
  const shadowIndex = [];
  const greens = [0x546c36, 0x648143, 0x476938, 0x587646, 0x6e8a48, 0x759049, 0x698749];
  function tree(x, z, scale) {
    const r = scale * (1.96 + rand() * 0.36);
    const y = 2.03 * scale + r;
    part(cylinder, x, y * 0.45, z, 0.128 * scale, y * 0.9, 0.128 * scale, 0x63503e);
    shadow(x, z, r * 1.58, r * 1.5, 0.62);
    shadow(x + scale * 2.12, z - 1.4 * scale, r * 1.47, r * 1.47, 0.65);
    part(ball, x, y, z, r, r * 1.07, r, 0x445f34, rand() * 6);
    const tint = Math.floor(rand() * greens.length);
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4,
        dist = i < 7 ? 0.69 : 0.39;
      const k = (0.39 + rand() * 0.38) * r;
      const b = greens[(tint + Math.floor(3 * rand())) % greens.length];
      part(
        ball,
        x + Math.cos(a) * r * dist,
        y + r * (i < 7 ? rand() * 0.57 - 0.13 : 0.68),
        z + Math.sin(a) * r * dist,
        k,
        k * (0.79 + rand() * 0.41),
        k,
        b,
        a,
        rand() * 1.6,
      );
    }
  }
  for (let j = 0; j < 4; j++) {
    const angle = Math.PI * 0.5 * j,
      a = Math.round(Math.cos(angle)),
      b = Math.round(Math.sin(angle));
    const point = (s, t) => [a * s - b * t, b * s + a * t];
    const block = (s, t, y, l, w, ht, color) => {
      const [x, z] = point(s, t);
      part(cube, x, y, z, l, ht, w, color, -angle);
    };
    for (const sign of [-1, 1]) {
      for (const s of [29, 57, 85]) {
        const [x, z] = point(s, 16.25 * sign);
        part(cylinder, x, 3.77, z, 0.079, 7.4, 0.079, 0x50575b);
        part(cylinder, x, 0.57, z, 0.137, 0.89, 0.137, 0x3b4141);
        block(s, 14.89 * sign, 7.39, 0.101, 2.87, 0.124, 0x4e5355);
        block(s, 13.12 * sign, 7.394, 0.404, 1.1, 0.151, 0x525b5c);
        block(s, 13.12 * sign, 7.316, 0.419, 1.104, 0.043, null);
        shadow(x, z, 0.72, 0.71, 0.58);
      }
      // Short bollards protect the corners outside the signal foundations.
      for (const s of [20.45, 22.18]) {
        const [x, z] = point(s, 15.86 * sign);
        part(cylinder, x, 0.594, z, 0.084, 0.91, 0.084, 0x454e52);
        part(cylinder, x, 0.964, z, 0.086, 0.076, 0.086, 0xc8c6b5);
        shadow(x, z, 0.49, 0.49, 0.63);
      }
      for (let k = 0; k < 7; k++) {
        const [x, z] = point(27 + k * 10.3 + 2.4 * rand(), (22.1 + rand() * 1.48) * sign);
        tree(x, z, 0.83 + rand() * 0.38);
      }
      for (let k = 0; k < 14; k++) {
        const [x, z] = point(24 + 2.9 * k, (19.98 + 0.4 * rand()) * sign);
        const scale = 0.72 + 0.24 * rand();
        part(ball, x, 0.47, z, scale * 1.21, 0.73 * scale, scale, greens[k % 4], rand() * 6, 0.12);
        shadow(x, z, 1.38, 1.42, 0.66);
      }
    }
    for (let k = 0; k < 15; k++) {
      const [x, z] = point(30 + rand() * 60, 30 + rand() * 60);
      tree(x, z, 0.86 + rand() * 0.6);
    }
  }
  cube.dispose();
  cylinder.dispose();
  ball.dispose();

  const scenery = new T.BufferGeometry();
  scenery.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  scenery.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  scenery.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const leaves = new T.MeshLambertMaterial({ vertexColors: true });
  leaves.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 streetPosition;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n streetPosition=position;',
      );
    shader.fragmentShader =
      'varying vec3 streetPosition;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        if(min(abs(streetPosition.x),abs(streetPosition.z))>18.8){
          vec3 v=streetPosition*vec3(1.,1.34,1.);
          float n=sin(dot(v,vec3(22.,29.,14.)))*sin(dot(v,vec3(26.,-39.,41.)));
          float grain=fract(dot(fract(v*vec3(13.7,15.8,11.9)),vec3(4.23,6.1,5.3)));
          outgoingLight=outgoingLight*(.95+.17*n+.38*(grain-.5))+.12*diffuseColor.rgb;
        }
        #include <opaque_fragment>`,
      );
  };
  add('Plane trees and street furniture', scenery, leaves);
  const lights = new T.BufferGeometry();
  lights.setAttribute('position', new T.Float32BufferAttribute(bulbs, 3));
  const lightboxes = new T.MeshBasicMaterial({ toneMapped: false });
  add('Street lighting', lights, lightboxes);
  const ao = new T.BufferGeometry();
  ao.setAttribute('position', new T.Float32BufferAttribute(shade, 3));
  ao.setAttribute('density', new T.Float32BufferAttribute(density, 1));
  ao.setIndex(shadowIndex);
  add(
    'Tree shadows',
    ao,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      uniforms: { lamps },
      vertexShader: `attribute float density;
      varying float strength;
      void main(){strength=density;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float lamps;
      varying float strength;
      void main(){gl_FragColor=vec4(.018,.026,.022,smoothstep(0.,.75,strength)*(.72-.21*lamps));
      #include <colorspace_fragment>
      }`,
    }),
  );
  function light(mode = 'studio') {
    const [tint, power] = {
      studio: [0xfffcf6, 0],
      day: [0xf6fbff, 0],
      dusk: [0xf7ae7e, 0.46],
      night: [0x516388, 1],
    }[mode];
    horizon.set({ studio: 0xc8d8e1, day: 0xbcdcf5, dusk: 0xffc392, night: 0x17263d }[mode]);
    sun.value.set(tint);
    lamps.value = power;
    leaves.color.set(mode === 'night' ? 0x8894c3 : mode === 'dusk' ? 0xf4c48e : 0xffffff);
    lightboxes.color.set(mode === 'night' || mode === 'dusk' ? 0xffefc5 : 0xcbd0cc);
  }
  light('studio');
  return { group, light, horizon };
}
