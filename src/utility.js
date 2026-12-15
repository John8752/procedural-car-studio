// Dimensions and panel stations are in metres. X runs from nose to tail.
// The F-150 uses a separate cargo box. The Jimny has a continuous cabin.
export function utility(ctx) {
  const {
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
    roofPaint,
    windowMat,
    lamp,
    lens,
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
  } = ctx;
  const { sin, cos, PI, abs, max, min, pow } = Math;
  const truck = config.type === 'pickup';
  const { radius, height, width, wheelbase, face, kit, style, stripe } = config;
  const a = truck ? 1.693 : 1.125;
  const nose = truck ? -0.965 : -0.71;
  const tail = truck ? 1.252 : 0.591;
  const f = -a + nose,
    e = a + tail;
  car.userData.front = -wheelbase / 2 + nose;
  car.userData.rear = wheelbase / 2 + tail;
  const H = truck ? 1.994 : 1.73;
  const W = truck ? 1.096 : 0.823;
  const belt = truck ? 1.39 : 1.13;
  const ground = truck ? 0.474 : 0.417;
  const cabA = truck ? -1.151 : -0.766;
  const cabC = truck ? 0.985 : 1.526;
  const cabB = truck ? 0.168 : 0.416;
  const roofA = truck ? -0.582 : -0.558;
  const roofC = truck ? 0.739 : 1.386;
  const bodyEnd = truck ? e - 0.145 : e - 0.149;
  const frontEdge = f + (truck ? 0.238 : 0.117);
  const sides = [-1, 1];
  const plastic = material('Textured cladding', 0x39393c, 0.44, 0.19, {
    emissive: 0x131315,
    emissiveIntensity: 0.51,
  });
  const graphite = material('Grille frame', 0x242526, 0.36, 0.23);
  const amber = material('Amber reflector', 0xcf5522, 0.25, 0.55, {
    emissive: 0x9f3302,
    emissiveIntensity: 0.24,
  });
  const headGlass = lens.clone();
  headGlass.opacity = 0.157;
  const tailRed = material('Tinted red', 0x940910, 0.18, 0.55, {
    emissive: 0x3e0204,
    emissiveIntensity: 0.67,
  });
  const chromeBadge = material('Silver badge', 0xcdced1, 0.2, 0.78, {
    emissive: 0x45454a,
    emissiveIntensity: 0.55,
  });
  const polished = material('Bright reflector', 0xdfe2e3, 0.105, 0.89, {
    emissive: 0x24242b,
    emissiveIntensity: 0.22,
  });
  const optic = material('Reflector edge', 0xe0e2e3, 0.16, 0.8, {
    emissive: 0xababaf,
    emissiveIntensity: 0.4,
  });
  const skid = material('Skid plate', 0xa4a3a2, 0.37, 0.46);

  // The ring is expressed in local panel UV, so that the glass, mouldings
  // and the painted surround share the curvature of the pillars.
  const direction = (v, p) => Math.sign(v) * pow(abs(v), p);
  function panel(fn, power = 0.14) {
    return (u, v) => {
      const t = u * PI * 2;
      const d = pow(pow(abs(cos(t)), 2 / power) + pow(abs(sin(t)), 2 / power), power / 2);
      return fn(0.5 + (0.5 * v * cos(t)) / d, 0.5 + (0.5 * v * sin(t)) / d);
    };
  }
  function glass(fn) {
    const ring = panel(fn, 0.129);
    const n = preview ? 36 : 84;
    const points = (v) => seq(n, (u) => ring(u, v));
    sheet(
      'Window',
      windowMat,
      seq(preview ? 5 : 15, (t) => points(0.001 + t * 0.971)),
    );
    sheet('Window frit', satin, [0.972, 0.998].map(points));
    const square = panel(fn, 0.009);
    sheet('Window reveal', paint, [points(0.998), seq(n, (u) => square(u, 1))]);
    line('Weatherstrip', black, points(0.997).slice(0, -1), 0.007, true);
  }
  function disc(name, m, x, y, z, r, d, across = false) {
    const axis = across ? [0, 0, d / 2] : [d / 2, 0, 0];
    const p = [x, y, z];
    return bar(
      name,
      m,
      p.map((v, i) => v - axis[i]),
      p.map((v, i) => v + axis[i]),
      r,
    );
  }
  function ring(name, m, x, y, z, r, thickness, across = false) {
    const o = mesh(name, m, new T.TorusGeometry(r, thickness, preview ? 5 : 9, preview ? 24 : 48));
    o.position.set(x, y, z);
    if (!across) o.rotation.y = PI / 2;
  }
  function reflector(x, y, z, r) {
    disc('Lamp well', black, x + 0.013, y, z, r * 1.18, 0.048);
    ring('Headlight rim', graphite, x - 0.015, y, z, r * 1.065, r * 0.085);
    ring('Chrome retainer', optic, x - 0.023, y, z, r * 0.99, r * 0.041);
    patch('Parabola', polished, 60, 8, (u, v) => [
      x - 0.012 - 0.01 * v * v,
      y + sin(u * PI * 2) * r * v,
      z + cos(u * PI * 2) * r * v,
    ]);
    pod('Lamp shield', trim, [x - 0.014, y, z], [0.006, r * 0.32, r * 0.32]);
    patch('Reflector facets', optic, 18, 3, (u, v) => {
      const t = PI * (1.16 + 0.57 * u);
      return [x - 0.023, y + sin(t) * r * (0.53 + 0.272 * v), z + cos(t) * r * (0.53 + 0.272 * v)];
    });
    ring('Projector', metal, x - 0.019, y, z, r * 0.384, r * 0.028);
    pod('Reflector bulb', optic, [x - 0.022, y, z], [0.004, r * 0.078, r * 0.141]);
    pod('Domed lens', headGlass, [x - 0.022, y, z], [r * 0.124, r, r]);
  }

  // Wheel travel changes the depth of the openings. The high crown of the
  // Ford is circular, the Suzuki uses broad flat-topped trapezoidal flares.
  const lift = kit === 'trail' ? 0 : kit === 'sport' ? -0.075 : -0.035;
  const original = truck ? 0.436 : 0.347;
  const halfArch = min(-nose - 0.13, (truck ? 0.551 : 0.43) + 0.9 * (radius - original));
  const topArch = min(belt - 0.141, 2 * radius + (truck ? 0.186 : 0.095) - lift * 0.27);
  function archY(x) {
    const t = min(1, abs(abs(x) - a) / halfArch);
    return ground + (topArch - ground) * pow(max(0, 1 - pow(t, truck ? 2 : 2 / 0.69)), truck ? 0.5 : 0.275);
  }
  function side(x, y) {
    const t = clamp((y - ground) / (belt - ground));
    const flare = bell((abs(x) - a) / (truck ? 0.56 : 0.478));
    if (truck)
      return (
        0.97 +
        0.023 * sin(t * PI) -
        0.018 * bell((y - 0.512) / 0.056) -
        0.013 * bell((y - 0.757) / 0.017) -
        0.023 * bell((y - 0.924) / 0.118) +
        0.087 * flare * bell((y - 1.054) / 0.431) -
        0.032 * smooth((y - 1.23) / 0.16)
      );
    return (
      0.718 +
      0.012 * sin(t * PI) -
      0.021 * bell((y - 0.428) / 0.084) -
      0.009 * bell((y - 0.68) / 0.021) +
      0.012 * flare -
      0.016 * smooth((y - 1.062) / 0.068)
    );
  }
  const waist = (x) =>
    truck
      ? 1.334 + 0.056 * smooth((x - frontEdge) / 1.24) + 0.037 * smooth((x - cabA - 0.18) / 0.68)
      : 1.11 + 0.02 * smooth((x - frontEdge) / 0.73);
  const xSections = [frontEdge, -a - halfArch, -a, -a + halfArch, a - halfArch, a, a + halfArch, bodyEnd];
  for (const s of sides) {
    for (let k = 1; k < xSections.length; k++) {
      const lo = xSections[k - 1],
        hi = xSections[k];
      if (hi <= lo) continue;
      const count = preview ? 16 : 38;
      sheet(
        'Bodyside',
        paint,
        seq(count, (u) => {
          const x = mix(lo, hi, u);
          return seq(preview ? 14 : 38, (v) => {
            const y = mix(archY(x), waist(x), v);
            return [x, y, s * side(x, y)];
          });
        }),
      );
      sheet(
        'Sill return',
        black,
        seq(count, (u) => {
          const x = mix(lo, hi, u),
            y = archY(x);
          return [
            [x, y, s * side(x, y)],
            [x, y - 0.004, s * (W - 0.42)],
          ];
        }),
      );
    }
    for (const ax of [-a, a]) {
      const lip = truck ? 0.14 : 0.121;
      const profile = (u, v) => {
        const t = -PI / 2 + PI * u;
        const x = ax + (halfArch + lip * 0.92 * v) * direction(sin(t), truck ? 1 : 0.69);
        const y = ground + (topArch - ground + lip * v) * pow(max(0, cos(t)), truck ? 1 : 0.55);
        return [x, y];
      };
      sheet(
        'Arch cladding',
        plastic,
        seq(preview ? 23 : 72, (u) => {
          const [x, y] = profile(u, 0);
          return [
            [x, y, s * (W - 0.21)],
            [x, y, s * (W - 0.025)],
            ...[0.035, 0.087, 0.19, 0.36, 0.62, 0.79, 0.92, 1].map((v) => {
              const [px, py] = profile(u, v);
              const inset = min(W - 0.014, side(px, py) - 0.006);
              const w = v === 0.19 ? W : mix(W, inset, v ** 2.18) - 0.017 * bell(v / 0.104);
              return [px, py, s * w];
            }),
          ];
        }),
      );
      patch('Wheel well', black, 24, 3, (u, v) => {
        const [x, y] = profile(u, 0);
        return [x, mix(ground - 0.008, y, v), s * (W - 0.413)];
      });
      bar('Axle tube', black, [ax, original, 0], [ax, original, s * (W - 0.11)], 0.052);
      bar('Damper', trim, [ax, original, s * (W - 0.24)], [ax + 0.079, 0.865, s * (W - 0.5)], 0.033);
    }
    const stepEnd = truck ? cabC - 0.055 : a - halfArch - 0.056;
    const stepStart = -a + halfArch + 0.055;
    const stepZ = truck ? 0.989 : 0.741;
    box(
      'Running board',
      plastic,
      [(stepStart + stepEnd) / 2, ground - 0.026, s * stepZ],
      [stepEnd - stepStart, 0.069, truck ? 0.214 : 0.151],
      0.024,
    );
    if (!preview)
      for (let k = 0; k < 4; k++)
        box(
          'Step rib',
          graphite,
          [(stepStart + stepEnd) / 2, ground + 0.009, s * (stepZ + 0.02 * k)],
          [stepEnd - stepStart - 0.046, 0.006, 0.007],
          0.002,
        );
    box('Chassis rail', black, [0, ground - 0.045, s * W * 0.49], [e - f - 0.625, 0.136, 0.137], 0.019);
  }
  box('Underside', black, [(f + e) / 2, ground + 0.067, 0], [e - f - 0.59, 0.19, 2 * (W - 0.407)], 0.039);
  for (const x of [-a, a]) pod('Differential', black, [x, original, 0.018], [0.15, 0.132, 0.15]);

  // Bonnet and wings. The Raptor's two raised vents sit on the same surface
  // function as the shut lines and the stripes, including the curved nose.
  const hood = (u, v) => {
    const z = abs(v);
    const x = mix(
      frontEdge - (truck ? 0.171 : 0.054) * (1 - z ** 5),
      cabA - (truck ? 0.114 : 0.034) * (1 - z * z),
      u,
    );
    const endZ = side(x, waist(x));
    const scoop = truck
      ? (0.065 * bell(z / 0.63) + 0.049 * bell((z - 0.678) / 0.125)) * (0.65 + 0.35 * sin(u * PI))
      : 0.017 * (1 - z * z);
    const y =
      waist(x) +
      scoop * (1 - z ** 16) +
      (truck ? 0.036 : 0.048) * (1 - z ** 12) -
      (truck ? 0.049 : 0.026) * bell(u / 0.084) * (1 - z ** 12);
    return [x, y, v * endZ];
  };
  patch('Bonnet', paint, 40, 98, (u, v) => hood(u, 2 * v - 1));
  for (const s of sides) {
    line(
      'Hood joint',
      black,
      seq(30, (t) => hood(t, s * (truck ? 0.752 : 0.901))),
      0.0023,
    );
    if (truck) {
      patch('Heat extractor', satin, 10, 14, (u, v) => {
        const [x, y, z] = hood(0.416 + 0.309 * u, s * (0.58 + 0.16 * v));
        return [x, y + 0.004, z];
      });
      for (let k = 0; k < 8; k++) {
        const vent = seq(7, (t) => {
          const [x, y, z] = hood(0.44 + 0.037 * k, s * (0.586 + 0.15 * t));
          return [x, y + 0.008, z];
        });
        line('Louvre', trim, vent, 0.008);
      }
    }
    if (stripe)
      patch('Bonnet stripe', satin, 38, 6, (u, v) => {
        const [x, y, z] = hood(u, s * (0.039 + 0.155 * v));
        return [x, y + 0.003, z];
      });
  }

  // Frame the cabin with a swept windscreen, inset side glass and a separate roof skin.
  const top = H - (truck ? 0.078 : 0.06);
  const footY = waist(cabA);
  function cabinSide(s, x, t) {
    const bottom = waist(x);
    const z = mix(side(x, bottom), truck ? 0.786 : 0.674, t) + (truck ? 0.027 : 0.009) * sin(PI * t);
    return [x, mix(bottom, top, t), s * z];
  }
  const post = (back, t) =>
    back
      ? mix(cabC, roofC, t) + (truck ? 0.034 : 0.007) * sin(PI * t)
      : mix(cabA, roofA, t) - (truck ? 0.029 : 0.005) * sin(PI * t);
  function endGlass(back, u, t) {
    const x = post(back, t);
    const [, y, w] = cabinSide(1, x, t);
    const q = 1 - u * u;
    return [x + (back ? 0.026 : truck ? -0.124 : -0.044) * q, y + 0.014 * q, u * w];
  }
  function inset(fn, u, v, du, dv) {
    return fn(du + u * (1 - 2 * du), dv + v * (1 - 2 * dv));
  }
  const intervals = (fn, u0, v0, u1, v1) =>
    patch('Pillar', paint, 12, 7, (u, v) => fn(mix(u0, u1, u), mix(v0, v1, v)));
  function frame(fn, du, dv) {
    intervals(fn, 0, 0, du, 1);
    intervals(fn, 1 - du, 0, 1, 1);
    intervals(fn, du, 0, 1 - du, dv);
    intervals(fn, du, 1 - dv, 1 - du, 1);
    glass((u, v) => inset(fn, u, v, du, dv));
  }
  for (const back of [false, true]) {
    const fn = (u, v) => endGlass(back, 2 * u - 1, v);
    frame(fn, back ? 0.068 : 0.034, back ? 0.085 : 0.04);
    sheet(
      'Scuttle',
      back ? paint : graphite,
      seq(42, (u) => {
        const p = fn(u, 0);
        return [p, back ? [truck ? cabC : bodyEnd, waist(cabC), p[2]] : hood(1, 2 * u - 1)];
      }),
    );
    if (!back)
      for (const s of sides) {
        const point = (u, t) => {
          const [x, y, z] = fn(u, t);
          return [x - 0.028, y + 0.026, z];
        };
        const start = s > 0 ? 0.488 : 0.085;
        line(
          'Wiper blade',
          black,
          seq(9, (t) => point(start + t * 0.385, 0.067 + 0.039 * t)),
          0.009,
        );
        bar('Wiper arm', satin, point(start + 0.202, 0.081), point(start + 0.389, 0.014), 0.007);
      }
  }
  for (const s of sides) {
    const doorSplit = (t) => cabB - (truck ? 0.152 : 0.07) * t;
    const doorPanel = (ax, bx) => (u, t) => cabinSide(s, mix(ax(t), bx(t), u), t);
    const left = (t) => post(false, t),
      right = (t) => post(true, t);
    const first = doorPanel(left, doorSplit),
      second = doorPanel(doorSplit, right);
    frame(first, truck ? 0.059 : 0.052, 0.064);
    frame(second, truck ? 0.142 : 0.103, 0.077);
    if (truck)
      patch('Pillar garnish', graphite, 6, 9, (u, v) => {
        const t = 0.065 + 0.865 * v;
        const p = cabinSide(s, doorSplit(t) - 0.057 + 0.148 * u, t);
        p[2] += s * 0.004;
        return p;
      });
    const cornerX = cabA + 0.011;
    const cornerB = truck ? cabB : cabB - 0.006;
    const handleX = cornerB - 0.153;
    const handleY = truck ? 1.237 : 1.026;
    const handleZ = side(handleX, handleY);
    const at = (x, y) => [x, y, s * (side(x, y) + 0.0044)];
    line(
      'Door shut line',
      black,
      [
        ...seq(25, (t) => at(cornerX, mix(waist(cornerX), 0.77, t))),
        at(cornerX, 0.701),
        at(cornerX + 0.01, ground + 0.12),
        at(cornerX + 0.045, ground + 0.039),
        at(cornerX + 0.18, ground + 0.028),
        at(cornerB - 0.16, ground + 0.028),
        at(cornerB - 0.035, ground + 0.078),
        ...seq(31, (t) => at(cornerB, mix(0.67, waist(cornerB), t))),
      ],
      0.0026,
    );
    if (truck)
      line(
        'Cab joint',
        black,
        seq(26, (t) => at(cabC, mix(ground, waist(cabC), t))),
        0.007,
      );
    box(
      'Interior trim',
      black,
      [(cabA + cabC) / 2, 0.937, s * (W - 0.27)],
      [cabC - cabA - 0.095, 0.416, 0.057],
      0.026,
    );
    box(
      'Handle recess',
      truck ? graphite : plastic,
      [handleX, handleY, s * handleZ],
      [truck ? 0.191 : 0.145, truck ? 0.135 : 0.058, 0.019],
      0.009,
    );
    box(
      'Door handle',
      truck ? trim : paint,
      [handleX, handleY + 0.011, s * (handleZ + 0.016)],
      [truck ? 0.161 : 0.145, truck ? 0.038 : 0.035, 0.042],
      0.016,
    );
    disc('Door lock', metal, handleX + 0.103, handleY - 0.019, s * handleZ, 0.015, 0.021, true);
    const mirrorX = cabA + (truck ? 0.257 : 0.137);
    const mirrorY = footY + (truck ? 0.105 : 0.113);
    const mirrorZ = truck ? 1.112 : 0.845;
    const stem = [mirrorX - 0.057, footY + 0.032, s * (side(mirrorX, footY) - 0.027)];
    bar('Mirror stalk', graphite, stem, [mirrorX, mirrorY - 0.046, s * mirrorZ], 0.044);
    const size = truck ? 0.252 : 0.195;
    box('Mirror', graphite, [mirrorX, mirrorY, s * mirrorZ], [0.125, size * 0.87, size], 0.044);
    box(
      'Mirror cap',
      truck ? paint : trim,
      [mirrorX - 0.011, mirrorY + 0.056, s * mirrorZ],
      [0.131, size * 0.358, size + 0.003],
      0.032,
    );
    box(
      'Mirror glass',
      metal,
      [mirrorX + 0.06, mirrorY, s * mirrorZ],
      [0.011, size * 0.703, size * 0.862],
      0.005,
    );
    box(
      'Mirror repeater',
      truck ? amber : metal,
      [mirrorX - 0.067, mirrorY - 0.009, s * (mirrorZ + size * 0.153)],
      [0.008, 0.019, size * 0.611],
      0.004,
    );
    for (const [x, y] of [
      [truck ? -0.31 : -0.16, 0.94],
      [truck ? 0.525 : 0.798, 0.948],
    ]) {
      box('Seat', leather, [x, y, s * W * 0.43], [0.476, 0.166, 0.409], 0.065);
      box(
        'Seat back',
        leather,
        [x + 0.23, y + 0.216, s * W * 0.43],
        [0.119, 0.555, 0.444],
        0.055,
      ).rotation.z = -0.135;
      box('Head restraint', leather, [x + 0.27, y + 0.55, s * W * 0.43], [0.128, 0.213, 0.285], 0.061);
    }
  }
  box('Dashboard', plastic, [cabA + 0.114, footY - 0.092, 0], [0.37, 0.186, W * 1.61], 0.065);
  ring('Steering wheel', black, cabA + 0.369, footY - 0.071, (truck ? 1 : -1) * W * 0.47, 0.179, 0.017);
  function roof(u, v) {
    const q = 1 - v * v;
    const x = mix(roofA - (truck ? 0.124 : 0.044) * q, roofC + 0.026 * q, u);
    const z = v * (truck ? 0.786 : 0.674);
    const y = top + 0.014 * q + (H - top - 0.014) * (1 - v ** 8) * (1 - (u * 2 - 1) ** 8);
    return [x, y, z];
  }
  patch('Roof', roofPaint, 46, 52, (u, v) => roof(u, v * 2 - 1));
  for (const s of sides) {
    line(
      'Roof gutter',
      truck ? paint : plastic,
      seq(12, (t) => roof(t, s)),
      truck ? 0.012 : 0.018,
    );
    if (stripe)
      patch('Roof stripe', satin, 32, 5, (u, v) => {
        const [x, y, z] = roof(u, s * (0.045 + 0.18 * v));
        return [x, y + 0.003, z];
      });
  }

  // Bent letters and grille perforations are cut directly into the front detail,
  // without decals, text fonts or texture maps.
  function emblem(name, m, x, y, z, outline, size = 1) {
    const g = new T.ShapeGeometry(new T.Shape(outline.map(([u, v]) => new T.Vector2(u * size, v * size))));
    g.rotateY(-PI / 2);
    g.translate(x, y, z);
    mesh(name, m, g);
  }
  function grilleMesh(x, y, w, h, step) {
    if (preview) return;
    const vertices = [];
    for (let i = 0; i * step * 0.8 < h; i++) {
      const cy = y - h / 2 + step * 0.8 * i;
      for (let j = 0; j * step < w; j++) {
        const cz = -w / 2 + step * (j + 0.5 * (i % 2));
        const point = (n, r) => [
          x,
          cy + sin(((n + 0.5) * PI) / 3) * step * r,
          cz + cos(((n + 0.5) * PI) / 3) * step * r,
        ];
        for (let k = 0; k < 6; k++)
          vertices.push(
            ...point(k, 0.544),
            ...point(k + 1, 0.544),
            ...point(k, 0.449),
            ...point(k, 0.449),
            ...point(k + 1, 0.449),
            ...point(k + 1, 0.544),
          );
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    g.computeVertexNormals();
    mesh('Hexagonal mesh', plastic, g);
  }
  function numberPlate(x, y, z, dir) {
    box('Registration plate', truck ? chromeBadge : graphite, [x, y, z], [0.018, 0.125, 0.349], 0.008);
    if (!preview) {
      const glyph = {
        F: 0x79a4,
        1: 0x2c97,
        5: 0x79cf,
        0: 0x7b6f,
        '-': 0x1c0,
        J: 0x126a,
        I: 0x7497,
        M: 0x5f6d,
        N: 0x5ffd,
        Y: 0x5a92,
      };
      const text = truck ? 'F-150' : 'JIMNY',
        unit = 0.0093;
      for (let i = 0; i < text.length; i++) {
        const mask = glyph[text[i]];
        for (let j = 0; j < 15; j++) {
          if (!(mask & (1 << (14 - j))) || (j % 3 && mask & (1 << (15 - j)))) continue;
          let n = 1;
          while ((j % 3) + n < 3 && mask & (1 << (14 - j - n))) n++;
          const row = 2 - Math.floor(j / 3);
          box(
            'Plate script',
            truck ? black : chromeBadge,
            [
              x + dir * 0.0103,
              y + row * unit,
              z - dir * ((i - 2) * 4 + (j % 3) - 1 + row * 0.27 + (n - 1) * 0.5) * unit,
            ],
            [0.002, 0.0095, unit * n],
            0.0006,
          );
        }
      }
    }
    for (const s of sides)
      disc('Plate screw', metal, x + dir * 0.01, y + 0.042, z + s * 0.129, 0.004, 0.006);
  }
  function customLamp(x, y, z, r) {
    if (face === 'round') reflector(x, y, z, r);
    else if (face === 'twin') {
      for (const s of sides) reflector(x, y, z + s * r * 0.543, r * 0.462);
    } else {
      const h = face === 'slim' ? 0.045 : 0.14;
      box('Dark bezel', lamp, [x, y, z], [0.033, h + 0.025, r * 2.12], 0.011);
      box('Daylight', led, [x - 0.022, y + h * 0.156, z], [0.013, 0.011, r * 1.67], 0.006);
      box('Square lens', lens, [x - 0.026, y, z], [0.013, h, r * 1.93], 0.006);
    }
  }
  if (truck) {
    // Early F-150 SVT fascia. Tall grille, split lamps, exposed lower bash plate.
    box('Nose', paint, [f + 0.188, 1.092, 0], [0.239, 0.534, 1.839], 0.064);
    sheet(
      'Bonnet lip',
      paint,
      seq(84, (u) => {
        const [x, y, z] = hood(0, 2 * u - 1);
        return [
          [x, y, z],
          [x - 0.01, y - 0.012, z],
          [x - 0.02, 1.338, z],
          [x + 0.084, 1.302, z],
        ];
      }),
    );
    box('Grille surround', graphite, [f + 0.079, 1.137, 0], [0.098, 0.409, 1.219], 0.039);
    box('Radiator', black, [f + 0.053, 1.137, 0], [0.075, 0.36, 1.174], 0.029);
    grilleMesh(f + 0.01, 1.137, 1.14, 0.31, 0.043);
    box('Grille bar', plastic, [f + 0.017, 1.139, 0], [0.027, 0.127, 1.167], 0.01);
    for (const i of [-1, 0, 1])
      box('Amber marker', amber, [f + 0.025, 1.319, i * 0.253], [0.009, 0.015, 0.059]);
    const letters = [
      [
        [0, 0],
        [0, 1],
        [2.1, 1],
        [2.1, 0.72],
        [0.41, 0.72],
        [0.41, 0.59],
        [1.75, 0.59],
        [1.75, 0.31],
        [0.41, 0.31],
        [0.41, 0],
      ],
      [
        [0, 0.14],
        [0, 0.85],
        [0.13, 1],
        [1.94, 1],
        [2.11, 0.86],
        [2.11, 0.14],
        [1.97, 0],
        [0.13, 0],
      ],
      [
        [0, 0],
        [0, 1],
        [1.94, 1],
        [2.11, 0.86],
        [2.11, 0.51],
        [1.94, 0.39],
        [1.67, 0.39],
        [2.14, 0],
        [1.46, 0],
        [1, 0.39],
        [0.41, 0.39],
        [0.41, 0],
      ],
      [
        [0, 0],
        [0, 1],
        [1.77, 1],
        [2.11, 0.74],
        [2.11, 0.26],
        [1.77, 0],
      ],
    ];
    letters.forEach((o, i) => {
      const z = -0.47 + 0.241 * i;
      emblem('Grille script', satin, f + 0.002, 1.092, z, o, 0.101);
      if (i)
        emblem(
          'Letter counter',
          plastic,
          f + 0.001,
          1.092,
          z,
          [
            [0.42, i === 2 ? 0.622 : 0.286],
            [0.42, 0.721],
            [1.598, 0.721],
            [1.67, 0.641],
            [1.67, i === 2 ? 0.622 : 0.36],
            [1.598, i === 2 ? 0.622 : 0.286],
          ],
          0.101,
        );
    });
    box('Front bumper', plastic, [f + 0.217, 0.718, 0], [0.313, 0.257, 1.999], 0.074);
    box('Bumper lip', plastic, [f + 0.129, 0.815, 0], [0.177, 0.062, 1.962], 0.029);
    box('Lower radiator', black, [f + 0.057, 0.707, 0], [0.094, 0.125, 0.614], 0.031);
    grilleMesh(f + 0.005, 0.705, 0.56, 0.083, 0.031);
    box('Bumper blade', skid, [f + 0.079, 0.572, 0], [0.145, 0.137, 1.241], 0.046);
    box('Bash plate', skid, [f + 0.324, 0.475, 0], [0.581, 0.055, 1.139], 0.026).rotation.z = -0.297;
    for (const s of sides) {
      box('Tow slot', black, [f + 0.017, 0.572, s * 0.443], [0.029, 0.078, 0.201], 0.014);
      box(
        'End intake surround',
        graphite,
        [f + 0.127, 0.715, s * 0.795],
        [0.171, 0.165, 0.353],
        0.061,
      ).rotation.y = s * 0.132;
      box('End intake', black, [f + 0.083, 0.721, s * 0.796], [0.109, 0.124, 0.279], 0.046).rotation.y =
        s * 0.132;
      box('Bumper return', plastic, [f + 0.285, 0.736, s * 0.951], [0.221, 0.204, 0.142], 0.047);
      box('Overrider', graphite, [f + 0.0425, 0.713, s * 0.453], [0.085, 0.14, 0.292], 0.037);

      // Wrap the return of the headlight around a flared front wing.
      const corner = (u, v) => {
        const t = (u * PI) / 2;
        const x = f + 0.073 + 0.165 * (1 - cos(t));
        const y = mix(0.82, waist(frontEdge), v);
        const z = mix(0.872, side(frontEdge, y), sin(t));
        return [x, y, s * z];
      };
      patch('Wing return', paint, 22, 25, corner);
      patch('Lamp return', satin, 16, 11, (u, v) => {
        const t = u * (0.545 + 0.274 * v);
        const [x, y, z] = corner(t, 0.452 + 0.475 * v);
        return [x - 0.006, y, z + s * 0.006];
      });
      patch('Corner reflector', amber, 10, 8, (u, v) => {
        const [x, y, z] = corner(0.335 * u + 0.196, 0.518 + 0.361 * v);
        return [x - 0.012, y, z + s * 0.018];
      });
      box('Headlamp pot', black, [f + 0.12, 1.175, s * 0.764], [0.134, 0.313, 0.356], 0.032);
      if (face === 'square') {
        box('Reflector housing', satin, [f + 0.079, 1.186, s * 0.737], [0.068, 0.24, 0.271], 0.03);
        for (const row of [-1, 1]) {
          pod('Lamp bowl', polished, [f + 0.048, 1.178 + row * 0.051, s * 0.739], [0.028, 0.056, 0.106]);
          box(
            'Chrome return',
            row > 0 ? metal : optic,
            [f + 0.021, 1.141 + row * 0.051, s * 0.739],
            [0.012, row > 0 ? 0.009 : 0.025, 0.167],
            0.006,
          );
          box(
            'Eyebrow',
            graphite,
            [f + 0.027, 1.205 + row * 0.047, s * 0.738],
            [0.022, 0.024, 0.215],
            0.009,
          );
        }
        box('Indicator', amber, [f + 0.053, 1.191, s * 0.903], [0.055, 0.216, 0.072], 0.016);
        box('Headlamp lens', headGlass, [f + 0.031, 1.179, s * 0.765], [0.022, 0.257, 0.338], 0.011);
        box('Low beam reflector', optic, [f + 0.053, 0.985, s * 0.689], [0.054, 0.119, 0.181], 0.022);
        box('Low beam lens', headGlass, [f + 0.026, 0.991, s * 0.689], [0.021, 0.096, 0.161], 0.009);
      } else customLamp(f + 0.03, 1.161, s * 0.782, 0.128);
      disc('Side marker', amber, f + 0.057, 0.932, s * 0.921, 0.024, 0.044);
      const x = cabA - 0.13;
      box('Side vent', graphite, [x, 1.267, s * side(x, 1.267)], [0.215, 0.133, 0.042], 0.018);
      for (let i = -1; i < 2; i++)
        box(
          'Wing vent',
          trim,
          [x + 0.015 * i, 1.267 - 0.032 * i, s * (side(x, 1.267) + 0.023)],
          [0.155, 0.012, 0.006],
        );
      box(
        'Engine badge',
        chromeBadge,
        [cabA + 0.191, 0.842, s * side(cabA + 0.191, 0.842)],
        [0.167, 0.049, 0.015],
      );
      if (s > 0) disc('Fuel door', graphite, 1.253, 1.146, s * side(1.253, 1.146), 0.1, 0.009, true);
      if (s > 0)
        disc('Fuel cap', paint, 1.253, 1.146, s * (side(1.253, 1.146) + 0.004), 0.094, 0.009, true);
    }

    // Ribbed cargo floor and inner bed walls, independent from the cabin.
    const mid = (bodyEnd + cabC) / 2,
      span = bodyEnd - cabC,
      y = waist(cabC);
    box('Cargo floor', black, [mid, 0.91, 0], [span, 0.069, 1.783], 0.022);
    for (let i = -8; i <= 8; i++)
      box('Bed rib', graphite, [mid, 0.95, i * 0.087], [span - 0.093, 0.017, 0.036], 0.008);
    box('Headboard', paint, [cabC + 0.047, 1.197, 0], [0.087, 0.456, 1.882], 0.027);
    box('Cab rear', paint, [cabC - 0.049, 1.183, 0], [0.093, 0.493, 1.872], 0.029);
    for (const s of sides) {
      box('Wheel tub', graphite, [a, 1.015, s * 0.775], [0.903, 0.166, 0.261], 0.078);
      box('Bed side', graphite, [mid, 1.177, s * 0.846], [span, 0.493, 0.11], 0.03);
      box('Bed rail', plastic, [mid, y, s * 0.895], [span, 0.036, 0.169], 0.017);
      box('Rear lamp', tailRed, [bodyEnd - 0.031, 1.142, s * 0.897], [0.187, 0.403, 0.192], 0.057);
      box('Reverse light', chromeBadge, [bodyEnd + 0.048, 1.139, s * 0.892], [0.044, 0.101, 0.14], 0.019);
      box('Stop light', ruby, [bodyEnd + 0.054, 1.265, s * 0.887], [0.033, 0.032, 0.144], 0.016);
      box('Exhaust hanger', black, [bodyEnd - 0.526, 0.43, s * 0.584], [0.34, 0.06, 0.156]);
    }
    for (const s of sides) {
      for (let i = 0; i < 5; i++)
        box(
          'Lamp rib',
          satin,
          [bodyEnd + 0.016, 1.178 + i * 0.031, s * 0.989],
          [0.108, 0.014, 0.009],
          0.004,
        );
      box('Tailgate seam', trim, [bodyEnd + 0.026, 1.024, s * 0.777], [0.004, 0.737, 0.006], 0.002);
      box('Tailgate script', chromeBadge, [bodyEnd + 0.027, 1.016, s * 0.595], [0.009, 0.044, 0.24], 0.004);
      for (let j = 0; j < 5; j++)
        box(
          'Badge detail',
          satin,
          [bodyEnd + 0.033, 1.014, s * 0.595 + (j - 2) * 0.046],
          [0.006, 0.03, 0.031],
          0.002,
        );
      line(
        'Step pad',
        graphite,
        [
          [e - 0.124, 0.683, s * 0.292],
          [e - 0.124, 0.683, s * 0.82],
        ],
        0.018,
      );
    }
    for (const x of [bodyEnd - 0.366, bodyEnd - 0.486]) {
      bar('Twin pipe', trim, [x, 0.391, -0.641], [x, 0.386, -0.983], 0.047);
      disc('Tailpipe opening', black, x, 0.386, -0.983, 0.042, 0.012, true);
      ring('Tailpipe rim', metal, x, 0.386, -0.985, 0.046, 0.004, true);
    }
    box('Tailgate', paint, [bodyEnd - 0.027, 0.972, 0], [0.103, 0.908, 1.884], 0.045);
    box('Tailgate cap', plastic, [bodyEnd - 0.023, 1.421, 0], [0.117, 0.036, 1.824], 0.016);
    box('Tailgate latch', graphite, [bodyEnd + 0.024, 1.288, 0], [0.033, 0.093, 0.259], 0.015);
    pod('Oval trim', metal, [bodyEnd + 0.026, 0.99, 0], [0.018, 0.059, 0.144]);
    pod('Oval centre', lamp, [bodyEnd + 0.033, 0.99, 0], [0.018, 0.05, 0.134]);
    box('Rear step', plastic, [e - 0.153, 0.579, 0], [0.254, 0.213, 1.966], 0.05);
    numberPlate(e - 0.013, 0.58, 0, 1);
    box('Step recess', black, [e - 0.034, 0.571, 0], [0.019, 0.166, 0.442], 0.009);
    box('Tow receiver', graphite, [e - 0.146, 0.413, 0], [0.274, 0.09, 0.113], 0.008);
    box('Hitch', black, [e - 0.018, 0.413, 0], [0.029, 0.058, 0.069], 0.005);
    box('Cab marker', ruby, [roofC + 0.042, H - 0.092, 0], [0.055, 0.041, 0.355], 0.017);
  } else {
    // Sierra JC: five separate grille ports, outboard indicators, small fog lamps.
    box('Nose', paint, [f + 0.16, 0.917, 0], [0.186, 0.434, 1.442], 0.047);
    box('Grille surround', plastic, [f + 0.077, 0.933, 0], [0.094, 0.269, 1.349], 0.043);
    for (let i = -2; i <= 2; i++) {
      box('Grille slot', graphite, [f + 0.033, 0.941, i * 0.136], [0.043, 0.201, 0.089], 0.021);
      box('Slot shadow', black, [f + 0.028, 0.941, i * 0.136], [0.041, 0.178, 0.074], 0.019);
      if (!preview)
        for (let j = -3; j <= 3; j++)
          box('Slat', plastic, [f + 0.007, 0.941 + 0.02 * j, i * 0.136], [0.007, 0.006, 0.064], 0.003);
    }
    emblem(
      'Suzuki monogram',
      chromeBadge,
      f + 0.002,
      0.937,
      0,
      [
        [0, 0.96],
        [-0.935, 0.25],
        [0.248, -0.451],
        [0.124, -0.53],
        [-0.548, -0.146],
        [-0.803, -0.37],
        [0, -0.985],
        [0.947, -0.267],
        [-0.257, 0.454],
        [-0.124, 0.53],
        [0.561, 0.133],
        [0.81, 0.378],
      ],
      0.069,
    );
    box('Front bumper', plastic, [f + 0.166, 0.602, 0], [0.231, 0.285, 1.549], 0.058);
    box('Bumper lip', plastic, [f + 0.125, 0.713, 0], [0.195, 0.054, 1.482], 0.026);
    box('Lower intake surround', graphite, [f + 0.053, 0.621, 0], [0.094, 0.168, 0.836], 0.035);
    box('Intake', black, [f + 0.032, 0.628, 0], [0.058, 0.138, 0.751], 0.027);
    grilleMesh(f + 0.001, 0.615, 0.687, 0.094, 0.035);
    box('Under guard', graphite, [f + 0.117, 0.494, 0], [0.216, 0.123, 0.903], 0.045);
    numberPlate(f + 0.013, 0.493, 0, -1);
    for (const s of sides) {
      customLamp(f + 0.035, 0.924, s * 0.485, 0.093);
      box('Fog surround', graphite, [f + 0.088, 0.61, s * 0.614], [0.109, 0.148, 0.244], 0.047);
      reflector(f + 0.034, 0.61, s * 0.619, 0.046);
      ring('Indicator ring', black, f + 0.032, 1.014, s * 0.613, 0.037, 0.008);
      pod('Indicator', amber, [f + 0.031, 1.014, s * 0.613], [0.022, 0.031, 0.031]);
      disc('Wing marker', amber, cabA - 0.115, 0.998, s * side(cabA - 0.115, 0.998), 0.025, 0.018, true);
      box('Bumper corner', plastic, [bodyEnd - 0.056, 0.561, s * 0.699], [0.244, 0.248, 0.14], 0.046);
    }
    box('Rear door', paint, [bodyEnd - 0.024, 0.789, 0], [0.088, 0.698, 1.461], 0.038);
    box('Rear bumper', plastic, [e - 0.145, 0.56, 0], [0.226, 0.255, 1.557], 0.048);
    numberPlate(e - 0.013, 0.545, 0, 1);
    for (const s of sides) {
      box('Lamp housing', graphite, [e - 0.04, 0.563, s * 0.548], [0.062, 0.151, 0.376], 0.027);
      box('Tail lens', tailRed, [e - 0.03, 0.56, s * 0.583], [0.057, 0.126, 0.253], 0.027);
      box('Tail strip', ruby, [e - 0.021, 0.592, s * 0.574], [0.041, 0.012, 0.212]);
      box('Back-up light', chromeBadge, [e - 0.029, 0.557, s * 0.392], [0.056, 0.091, 0.078], 0.021);
      box('Hinge', graphite, [bodyEnd + 0.005, 0.949 + s * 0.122, 0.554], [0.065, 0.052, 0.161], 0.023);
    }
    box('Spare carrier trim', plastic, [e - 0.018, 0.953, 0.045], [0.034, 0.055, 0.372], 0.014);
    for (const s of sides) {
      box('Lamp divider', satin, [e - 0.006, 0.567, s * 0.455], [0.01, 0.12, 0.008], 0.004);
      box('Side reflector', chromeBadge, [e - 0.013, 0.566, s * 0.492], [0.022, 0.077, 0.058], 0.006);
    }
    box('Door pull', graphite, [bodyEnd + 0.021, 0.916, -0.516], [0.035, 0.063, 0.132], 0.015);
    box('Overhead brake lamp', ruby, [roofC + 0.044, top - 0.04, 0], [0.061, 0.038, 0.247], 0.016);
    disc('Spare wheel carrier', black, e - 0.101, 0.954, 0.045, 0.227, 0.196);
    ring('Spare tyre', plastic, e - 0.085, 0.954, 0.045, 0.264, 0.082);
    disc('Spare cover', graphite, e - 0.066, 0.954, 0.045, 0.238, 0.132);
    ring('Cover lip', trim, e - 0.008, 0.954, 0.045, 0.215, 0.008);
    ring('Spare moulding', black, e - 0.006, 0.954, 0.045, 0.264, 0.005);
  }

  // Stretch the cabin between the axles, preserving axle centres and overhangs.
  // A second mapping scales the glasshouse independently of tyre clearance.
  const delta = wheelbase / 2 - a;
  const span = min(a - 0.575, wheelbase / 2 - 0.575);
  const beltTarget = min(height * 0.804, max(0.98, (belt * height) / H, 0.22 + 2 * radius));
  const scale = (x, y, z) => [
    x + delta * max(-1, min(1, x / (delta > 0 ? span : a - 0.575))),
    y < belt ? mix(lift, beltTarget, y / belt) : mix(beltTarget, height, (y - belt) / (H - belt)),
    (z * width) / (W * 2),
  ];
  for (const obj of car.children) {
    obj.updateMatrix();
    const g = obj.geometry;
    g.applyMatrix4(obj.matrix);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...scale(p.getX(i), p.getY(i), p.getZ(i)));
    obj.position.set(0, 0, 0);
    obj.rotation.set(0, 0, 0);
    obj.scale.set(1, 1, 1);
    g.computeBoundingSphere();
  }
  const sourceWheel = makeWheel(radius, style, config.type);
  for (const s of sides)
    for (const dir of sides) {
      const wheel = sourceWheel.clone();
      wheel.name = dir < 0 ? 'Front wheel' : 'Rear wheel';
      if (s < 0) wheel.rotation.y = PI;
      wheel.position.set((dir * wheelbase) / 2, radius, s * (width / 2 - radius * (truck ? 0.423 : 0.354)));
      car.add(wheel);
    }
}
