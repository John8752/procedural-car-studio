// CT9A, Evolution IX MR. Stations measured from the midpoint of the two axles.
// The front and rear views are parametrised too, so the optics, shut lines and
// vents follow the actual curvature of the bumper instead of floating in space.
export function sedan(ctx) {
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
    ivory,
    roofPaint,
    windowMat,
    lamp,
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
  const { sin, cos, sqrt, abs, max, min, PI } = Math;
  const { radius: r, style, kit, face, height, width, wheelbase, stripe } = config;
  const sport = kit === 'sport',
    trail = kit === 'trail',
    a = wheelbase / 2,
    W = width / 2;
  const beam = W / 0.885,
    rise = 1 + (r - 0.322) * 2 + (trail ? 0.048 : 0),
    axle = 1.3125;
  const X = (x) => x + Math.sign(x) * (a - axle) * smooth(abs(x) / 0.81);
  const Y = (y) => (y <= 0.712 ? y * rise : mix(0.712 * rise, height, (y - 0.712) / 0.728));
  car.userData.front = -a - 0.933;
  car.userData.rear = a + 0.933;
  const sides = [1, -1],
    wheel = makeWheel(r, style, 'sedan');
  for (const s of sides)
    for (const x of [-a, a]) {
      const tire = wheel.clone();
      tire.name = x < 0 ? 'Front wheel' : 'Rear wheel';
      tire.position.set(x, r, s * (W - 0.021 - r * 0.33));
      tire.rotation.y = s < 0 ? PI : 0;
      car.add(tire);
    }
  // Construct in nominal metres. Axle spacing changes between the arches only.
  const start = car.children.length;
  const graphite = material('Intercooler', 0x515258, 0.45, 0.68);
  const red = material('Garnet', 0x760915, 0.21, 0.38);
  const amber = material('Repeater', 0xfe9228, 0.19, 0.51);
  const edge = material('Panel gap', 0x1d1713, 0.67, 0.42);

  const P = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
  const curve = (p, fn) => p.map(([x, y]) => fn(x, y));
  const crown = (x) =>
    0.949 +
    0.04 * x -
    0.12 * max(0, -x - 0.93) -
    0.11 * max(0, x - 1.62) +
    0.027 * bell((x + 1.3) / 0.55) +
    0.018 * bell((x - 1.65) / 0.5);
  const skirt = (x) => 0.18 + 0.012 * smooth((x + 0.96) / 1.7) + 0.074 * smooth((x - 1.63) / 0.47);
  const R = r / rise,
    arch = R + (trail ? 0.048 : 0.036);
  const dAx = (x) => abs(abs(x) - axle);
  // The blister is almost rectangular in side view, with a broad upper plane
  // meeting a much narrower return at the wheel opening.
  const flared = (x, y) => {
    const dx = dAx(x);
    return Math.exp(-((dx / 0.496) ** 8)) * (1 - 0.37 * smooth((y - 0.63) / 0.235));
  };
  const swage = (x) => 0.553 + 0.024 * x;
  function widthAt(x, y) {
    const shoulder = crown(x);
    const low = smooth((0.32 - y) / 0.036);
    const blend = clamp((shoulder - y) / (0.106 + 0.046 * bell(dAx(x) / 0.56)));
    const shell =
      0.822 +
      0.016 * bell((y - 0.583) / 0.233) -
      0.018 * smooth((y - 0.615) / 0.274) +
      0.004 * bell((y - swage(x)) / 0.033) +
      0.009 * low;
    const bulge = flared(x, y) * (0.88151 - shell);
    return mix(0.771, shell + bulge, Math.sqrt(2 * blend - blend * blend));
  }
  const side = (x, y, s, d = 0) => [x, y, s * (widthAt(x, y) + d)];
  // Parametric fascia. End stations coincide with the first and last
  // longitudinal sections, including the returns under the rockers.
  const F = -1.766,
    B = 1.826;
  function nose(end, u, y, d = 0) {
    const front = end === F,
      t = abs(u),
      sign = front ? -1 : 1;
    const x0 = front
      ? -2.212 + 0.085 * smooth((y - 0.54) / 0.194) - 0.02 * smooth((0.254 - y) / 0.055)
      : 2.229 -
        0.073 * smooth((y - 0.628) / 0.082) -
        0.037 * smooth((y - 0.863) / 0.165) -
        0.05 * smooth((0.41 - y) / 0.16);
    const round = 0.49 * t * t + 0.205 * t ** 5 + 0.305 * t ** 13;
    if (front) {
      const lower = smooth((0.838 - t) / 0.064) * smooth((y - 0.243) / 0.032) * smooth((0.461 - y) / 0.031);
      const upper =
        smooth((0.376 + 0.879 * (y - 0.56) - t) / 0.05) *
        smooth((y - 0.543) / 0.036) *
        smooth((0.704 - y) / 0.028);
      d -= 0.022 * lower + 0.014 * upper;
    }
    const z = widthAt(end, y) * (1.045 - 0.045 * t ** 11) * u;
    return [mix(x0, end, round) + sign * d * (1 - 0.9 * t ** 5), y, z + Math.sign(u) * d * t ** 3];
  }
  const top = (end, u) => mix(end === F ? 0.695 : 1.046, crown(end), abs(u) ** 3);
  const floor = (end, u) => (end === F ? 0.167 + 0.013 * abs(u) ** 4 : mix(0.304, skirt(B), abs(u) ** 4));
  for (const end of [F, B]) {
    sheet(
      'Bumper',
      paint,
      seq(preview ? 32 : 76, (t) => {
        const u = t * 2 - 1;
        return seq(preview ? 26 : 72, (v) => nose(end, u, mix(floor(end, u), top(end, u), v)));
      }),
    );
    patch('Undertray', satin, 42, 4, (v, t) => {
      const u = 2 * v - 1,
        p = nose(end, u, floor(end, u));
      return P(p, [end, p[1], p[2]], t);
    });
  }
  const deck = (x, u, d = 0) => {
    const t = abs(u),
      hood = smooth((-x - 0.85) / 0.34),
      hoodEdge = 0.46 + 0.054 * (x + 1.2);
    const height = crown(x) + 0.032 * (1 - t * t) + 0.009 * hood * bell((t - hoodEdge) / 0.088);
    return [x, height + d, 0.771 * u];
  };
  function lid(end, v, t, d = 0) {
    const u = 2 * v - 1;
    const start = nose(end, u, top(end, u));
    const finish = deck(end, u);
    const p = P(start, finish, t);
    p[1] += d + (end === F ? 0.049 : 0.012) * sin(PI * t) * (1 - u * u);
    return p;
  }
  const deckStart = -0.985,
    deckEnd = 1.698;
  for (const [x0, x1, end] of [
    [F, deckStart, F],
    [B, deckEnd, B],
  ]) {
    patch(end === F ? 'Bonnet' : 'Boot lid', paint, 36, 64, (t, v) => deck(mix(x0, x1, t), 2 * v - 1));
    patch('Edge roll', paint, 56, 12, (v, t) => lid(end, v, t));
    if (stripe)
      for (const s of sides) {
        const U = (t) => s * (0.082 + 0.115 * t);
        patch('Stripe', satin, 22, 4, (t, v) => deck(mix(x0, x1, t), U(v), 0.003));
        patch('Stripe', satin, 4, 10, (v, t) => lid(end, (U(v) + 1) / 2, t, 0.003));
      }
  }
  box('Floor pan', black, [0, 0.253, 0], [3.58, 0.118, 1.132], 0.052);
  box('Cabin floor', black, [0, 0.399, 0], [1.946, 0.393, 1.57], 0.06);
  const n = preview ? 25 : 66;
  const XS = [
    ...seq(8, (t) => mix(F, -axle - arch, t)),
    ...seq(n, (t) => -axle - arch * cos(PI * t)),
    ...seq(n, (t) => mix(-axle + arch, axle - arch, t)),
    ...seq(n, (t) => axle - arch * cos(PI * t)),
    ...seq(8, (t) => mix(axle + arch, B, t)),
  ];
  for (const s of sides) {
    const bottom = (x) => (dAx(x) <= arch + 1e-6 ? R + sqrt(max(0, arch ** 2 - dAx(x) ** 2)) : skirt(x));
    function section(x, base) {
      return seq(preview ? 20 : 40, (t) => side(x, mix(base, crown(x), 1 - (1 - t) ** 1.41), s));
    }
    const stations = [];
    for (let i = 0; i < XS.length; i++) {
      const x = XS[i],
        near = abs(dAx(x) - arch) < 1e-6;
      const before = i && abs(XS[i - 1] - x) < 1e-7;
      const exterior = near && dAx(x - 0.001) > arch !== !!before;
      stations.push(section(x, exterior ? skirt(x) : bottom(x)));
    }
    sheet('Bodyside', paint, stations);
    for (const x0 of [-axle, axle]) {
      const l = x0 - arch,
        h = x0 + arch;
      const arc = [
        [l, skirt(l)],
        ...seq(n, (t) => [x0 - arch * cos(PI * t), R + arch * sin(PI * t)]),
        [h, skirt(h)],
      ];
      const ring = curve(arc, (x, y) => side(x, y, s));
      sheet(
        'Wheel arch',
        paint,
        ring.map(([x, y, z]) => [
          [x, y, z],
          [x, y, z - s * 0.019],
        ]),
      );
      sheet(
        'Fender liner',
        black,
        ring.map(([x, y, z]) => [
          [x, y, z - s * 0.019],
          [x, y, s * 0.505],
        ]),
      );
      line('Rolled lip', trail ? satin : paint, ring, trail ? 0.013 : 0.004);
    }
    const sill = (t) => mix(-axle + arch, axle - arch, t);
    patch('Rocker', trail ? satin : paint, 48, 8, (t, v) => {
      const x = sill(t),
        y = mix(skirt(x), 0.307, v);
      return [x, y, s * (0.871 - 0.026 * bell((x - 0.28) / 0.62) + 0.009 * sin(PI * v))];
    });
    line(
      'Rocker reveal',
      edge,
      seq(36, (t) => side(sill(t), 0.31, s, 0.002)),
      0.002,
    );
    for (const [x0, x1, x2] of [
      [-0.862, -0.837, -0.811],
      [0.26, 0.217, 0.26],
      [1.19, 1.025, 0.929],
    ]) {
      const p = seq(25, (t) => {
        const x = mix(mix(x0, x1, t), mix(x1, x2, t), t);
        return side(x, mix(crown(x), 0.31, t), s, 0.0015);
      });
      line('Door seam', edge, p, 0.002);
    }
    for (const x of [0.07, 1.023]) {
      const y = 0.827 + 0.037 * x;
      const p = side(x, y, s, 0.001);
      pod('Grip well', satin, p, [0.067, 0.038, 0.006]);
      pod('Grip recess', paint, side(x, y - 0.005, s, 0.003), [0.062, 0.034, 0.006]);
      const grip = box('Pull handle', paint, side(x, y, s, 0.014), [0.175, 0.026, 0.026], 0.012);
      grip.rotation.z = 0.041;
      pod('Lock', trim, side(x + 0.069, y + 0.003, s, 0.027), [0.008, 0.008, 0.002]);
    }
    line(
      'Sculpted belt',
      paint,
      seq(48, (t) => {
        const x = mix(-0.926, 0.96, t);
        return side(x, swage(x), s, -0.0075);
      }),
      0.013,
    );
    pod('Side indicator', metal, side(-0.947, 0.708, s, 0.003), [0.036, 0.017, 0.007]);
    if (s === 1)
      line(
        'Fuel door',
        edge,
        seq(28, (t) => {
          const v = 2 * PI * t;
          const corner = (a) => Math.sign(a) * abs(a) ** 0.43;
          return side(1.56 + 0.085 * corner(cos(v)), 0.856 + 0.077 * corner(sin(v)), s, 0.001);
        }),
        0.002,
      );
  }

  // A continuous rail from the front cowl around the roof to the boot.
  // Values are the sill / A pillar / cant rail / C pillar stations.
  const rail = [
    [deckStart, crown(deckStart)],
    [-0.94, 0.937],
    [-0.835, 0.997],
    [-0.46, 1.234],
    [-0.299, 1.323],
    [-0.17, 1.361],
    [0.06, 1.386],
    [0.369, 1.399],
    [0.741, 1.392],
    [0.925, 1.37],
    [1.05, 1.326],
    [1.28, 1.219],
    [1.515, 1.101],
    [deckEnd, crown(deckEnd)],
  ];
  function spline(x) {
    const j = rail.findIndex((p) => p[0] >= x);
    if (j <= 0) return rail[j === 0 ? 0 : rail.length - 1][1];
    const [l, y] = rail[j - 1],
      [h, z] = rail[j];
    const [a, b] = rail[max(0, j - 2)],
      [c, d] = rail[min(rail.length - 1, j + 1)];
    const t = (x - l) / (h - l);
    return (
      mix(y, z, smooth(t)) +
      (h - l) * t * (1 - t) * (((1 - t) * (z - b)) / (h - a) - (t * (d - y)) / (c - l))
    );
  }
  const glassZ = (x, y) => 0.771 - 0.183 * (y - crown(x)) - 0.465 * (y - crown(x)) ** 2;
  const roof = (x, u, extra = 0) => {
    const v = 1 - u * u,
      y = spline(x);
    const rake =
      x < -0.328
        ? -0.069 * sin((PI * (x - deckStart)) / 0.657)
        : 0.027 * smooth((deckEnd - x) / 0.31) * smooth((x - 1.045) / 0.21);
    return [
      x + rake * v,
      y + v * (0.032 + 0.0087 * min(1, abs(y - crown(x)) * 3)) + extra,
      u * glassZ(x, y),
    ];
  };
  const joinA = -0.328,
    joinC = 1.045;
  for (const [a, b, m] of [
    [deckStart, joinA, windowMat],
    [joinA, joinC, roofPaint],
    [joinC, deckEnd, windowMat],
  ]) {
    patch(m === windowMat ? 'Screen' : 'Roof', m, 42, 44, (t, v) => roof(mix(a, b, t), v * 2 - 1));
    for (const x of [a, b])
      line(
        'Seal',
        black,
        seq(29, (t) => roof(x, t * 2 - 1, 0.001)),
        0.007,
      );
    if (m === roofPaint && stripe)
      for (const s of sides)
        patch('Stripe', satin, 24, 5, (t, v) => roof(mix(a, b, t), s * (0.085 + 0.134 * v), 0.003));
  }
  const glassA = -0.875,
    glassC = 1.225;
  for (const s of sides) {
    const low = (x) => crown(x) + 0.011,
      high = (x) => max(low(x) + 0.003, spline(x) - 0.048 - 0.17 * smooth((x - 1.029) / 0.224));
    const flank = (x, y, d = 0) => [x, y, s * (glassZ(x, y) + d)];
    const glass = (x, t, d = 0) => flank(x, mix(low(x), high(x), t), d);
    for (const [l, h] of [
      [deckStart, glassA],
      [glassC, deckEnd],
    ]) {
      patch('Pillar', paint, 24, 16, (t, v) => {
        const x = mix(l, h, t);
        return flank(x, mix(crown(x), spline(x), v));
      });
    }
    patch('Side glass', windowMat, 72, 14, (t, v) => glass(mix(glassA, glassC, t), v));
    patch('Body pillar', paint, 72, 9, (t, v) => {
      const x = mix(glassA, glassC, t);
      return flank(x, mix(high(x), spline(x), v), 0.003 * sin(PI * v));
    });
    patch('Glass channel', satin, 48, 4, (t, v) => {
      const x = mix(glassA, glassC, t);
      return flank(x, mix(crown(x), low(x), v));
    });
    for (const [x0, x1, span] of [
      [0.248, 0.31, 0.092],
      [1.072, 0.989, 0.021],
      [-0.808, -0.722, 0.12],
    ]) {
      patch('Glass divider', satin, 6, 16, (u, v) => glass(mix(x0, x1, v) + (u - 0.5) * span, v, 0.005));
    }
    for (const v of [0, 1])
      line(
        'Window reveal',
        satin,
        seq(42, (t) => glass(mix(glassA, glassC, t), v, 0.002)),
        0.007,
      );
    line(
      'Rear quarter',
      satin,
      seq(10, (t) => glass(glassC, t, 0.002)),
      0.006,
    );
    line(
      'Rain channel',
      satin,
      seq(45, (t) => roof(mix(deckStart, deckEnd, t), s * 0.978, 0.002)),
      0.0035,
    );
    // Mirror bases are black. The shell and cap use body paint.
    bar('Mirror stay', satin, [-0.741, 0.969, s * 0.733], [-0.747, 0.999, s * 0.889], 0.023);
    const shell = box('Mirror', paint, [-0.751, 1.036, s * 0.887], [0.138, 0.121, 0.23], 0.047);
    shell.rotation.z = -0.14;
    shell.rotation.y = 0.17 * s;
    const mirror = box('Mirror backing', satin, [-0.688, 1.036, s * 0.882], [0.026, 0.103, 0.183], 0.012);
    mirror.rotation.y = 0.17 * s;
    box('Mirror glass', metal, [-0.674, 1.035, s * 0.882], [0.007, 0.085, 0.169], 0.003).rotation.y =
      0.17 * s;
    line(
      'Wiper',
      satin,
      seq(21, (t) => roof(deckStart + 0.027 + 0.051 * t, s * (0.967 - 0.962 * t), 0.009)),
      0.006,
    );
    // High backed buckets and separate rear headrests.
    box('Recaro', leather, [0.073, 0.811, s * 0.353], [0.154, 0.533, 0.476], 0.062).rotation.z = -0.195;
    box('Rear bench', leather, [1.06, 0.823, s * 0.351], [0.174, 0.502, 0.641], 0.066).rotation.z = -0.239;
    for (const [x, y] of [
      [0.135, 1.127],
      [1.13, 1.097],
    ]) {
      box('Headrest', leather, [x, y, s * 0.346], [0.15, 0.188, 0.253], 0.057);
    }
  }
  box('Dash top', satin, [-0.717, 0.808, 0], [0.421, 0.216, 1.462], 0.074);
  box('Parcel shelf', satin, [1.37, 0.947, 0], [0.609, 0.106, 1.482], 0.045);
  const steering = mesh('Steering rim', satin, new T.TorusGeometry(0.166, 0.015, 8, 29));
  steering.position.set(-0.412, 0.899, 0.371);
  steering.rotation.y = 1.231;
  bar('Aerial', satin, [1.031, 1.373, 0], [1.194, 1.559, 0], 0.006);
  if (sport)
    for (let i = -4; i <= 4; i++) {
      const u = i * 0.195;
      const p = roof(1.021, u, 0.005);
      const fin = box('Vortex generator', paint, p, [0.063, 0.043, 0.009], 0.004);
      fin.rotation.z = 0.186;
      fin.rotation.y = -0.035 * i;
    }
  // Bonnet seams and the extractor opening use the same curved deck.
  for (const s of sides) {
    line(
      'Bonnet edge',
      edge,
      seq(23, (t) => deck(mix(F, deckStart, t), s * (0.699 + 0.261 * t), 0.002)),
      0.0023,
    );
    line(
      'Bonnet shut line',
      edge,
      seq(12, (t) => lid(F, (1 + s * (0.55 + 0.149 * t)) / 2, t, 0.002)),
      0.0023,
    );
  }
  // Thin surface strips share one buffer, avoiding a separate draw call
  // for every strand of wire in the intake, louvers and indicator lenses.
  const ribbons = new Map();
  function wire(m, n, point) {
    if (!ribbons.has(m)) ribbons.set(m, []);
    const p = ribbons.get(m);
    let l = point(0, -1),
      r = point(0, 1);
    for (let i = 1; i <= n; i++) {
      const a = point(i / n, -1),
        b = point(i / n, 1);
      p.push(...l, ...a, ...r, ...a, ...b, ...r);
      l = a;
      r = b;
    }
  }
  const vent = (u, v, d = 0.0025) => {
    const x = mix(-1.681 + 0.074 * u * u, -1.429 + 0.011 * u * u, v);
    const z = u * (0.343 + 0.037 * v);

    return deck(x, z / 0.771, d);
  };
  patch('Heat extractor', black, 54, 14, (u, v) => vent(2 * u - 1, v));
  for (const s of sides) {
    line(
      'Vent lip',
      paint,
      seq(26, (t) => vent(2 * t - 1, s > 0 ? 1 : 0, 0.007)),
      0.006,
    );
    line(
      'Vent flange',
      paint,
      seq(14, (t) => vent(s, t, 0.006)),
      0.006,
    );
  }
  for (let i = 1; i < 9; i++) wire(graphite, 24, (t, k) => vent(2 * t - 1, i / 9 + 0.009 * k, 0.006));
  if (!preview) for (let i = -18; i <= 18; i++) wire(trim, 8, (v, k) => vent(i / 19 + 0.003 * k, v, 0.007));

  // Bumper insets are bounded by paired lines. An inset can run around the
  // corner at the same curvature as the panel into which it is pressed.
  function inset(name, m, end, span, depth = 0.006, edgeMat = null, radius = 0.004) {
    const sample = (t, v, d = depth) => {
      const [u0, y0, u1, y1] = span(v);
      return nose(end, mix(u0, u1, t), mix(y0, y1, t), d);
    };
    patch(name, m, 50, 14, sample);
    if (edgeMat) {
      const p = [];
      for (const s of [0, 1]) {
        p.push(...seq(32, (t) => sample(s ? 1 - t : t, s, depth + 0.002)));
        p.push(...seq(9, (t) => sample(1 - s, s ? 1 - t : t, depth + 0.002)).slice(1, -1));
      }
      line(name + ' outline', edgeMat, p, radius, true);
    }
    return sample;
  }
  const symmetric = (l, h, w) => (v) => {
    const x = w(v),
      y = mix(l, h, v);
    return [-x, y, x, y];
  };
  const upper = inset(
    'Upper intake',
    black,
    F,
    symmetric(0.56, 0.694, (v) => 0.33 + 0.134 * v ** 1.32 - 0.036 * (1 - sqrt(v))),
    0.006,
    satin,
    0.006,
  );
  inset(
    'Cooling inlet',
    black,
    F,
    symmetric(0.247, 0.457, (v) => 0.812 - 0.052 * (1 - v) ** 9 - 0.059 * v ** 9),
    0.007,
    paint,
    0.006,
  );
  inset(
    'Slot',
    black,
    F,
    symmetric(0.476, 0.514, (v) => 0.31 - 0.012 * (2 * v - 1) ** 8),
  );
  inset(
    'Bumper divider',
    paint,
    F,
    symmetric(0.472, 0.517, () => 0.021),
    0.009,
  );
  inset(
    'Intercooler',
    graphite,
    F,
    symmetric(0.27, 0.45, () => 0.31),
    0.011,
  );
  if (!preview) {
    for (let i = 1; i < 14; i++) {
      wire(black, 13, (t, k) => nose(F, 0.62 * t - 0.31, 0.267 + i * 0.013 + 0.003 * k, 0.015));
    }
    for (const tilt of [-1, 1])
      for (let i = 0; i < 31; i++) {
        wire(graphite, 11, (v, k) => upper(i / 34 + 0.053 + tilt * 0.04 * (v - 0.5) + 0.002 * k, v, 0.01));
      }
    for (const s of sides)
      for (let i = 0; i < 14; i++) {
        wire(trim, 6, (v, k) => nose(F, s * (0.506 + 0.02 * i + 0.002 * k), 0.311 + 0.132 * v, 0.012));
      }
  }
  for (const s of sides) {
    inset(
      'Brake duct lip',
      paint,
      F,
      (v) => {
        const y = 0.26 + 0.048 * v;
        return [s * (0.353 + 0.093 * v), y, s * 0.797, y];
      },
      0.015,
    );
    inset(
      'Intercooler bracket',
      trim,
      F,
      (v) => {
        const y = 0.26 + 0.19 * v;
        return [s * 0.313, y, s * 0.359, y];
      },
      0.016,
    );
    inset(
      'Duct jamb',
      paint,
      F,
      (v) => {
        const y = 0.251 + 0.196 * v;
        return [s * 0.357, y, s * mix(0.456, 0.509, v), y];
      },
      0.02,
    );
    const mouth = (t, k, d) =>
      nose(F, s * (0.418 + 0.077 * k * cos(t * 2 * PI)), 0.33 + 0.05 * k * sin(t * 2 * PI), d);
    patch('Duct rim', trim, 24, 6, (t, v) => mouth(t, 0.78 + 0.22 * v, 0.031 + 0.009 * sin(PI * v)));
    patch('Duct opening', black, 24, 7, (t, v) => mouth(t, 0.795 * v, 0.025 + 0.006 * v ** 4));
  }
  line(
    'Bumper shut line',
    edge,
    seq(50, (t) => nose(F, t * 2 - 1, 0.526 + 0.025 * abs(t * 2 - 1) ** 3, 0.002)),
    0.002,
  );
  line(
    'Spoiler',
    sport ? satin : paint,
    seq(60, (t) => nose(F, t * 2 - 1, 0.177, 0.003)),
    0.011,
  );
  for (const s of sides) {
    line(
      'Splitter edge',
      sport ? satin : paint,
      seq(7, (t) => side(mix(F, -axle - arch, t), 0.177, s, -0.001)),
      0.008,
    );
    patch('Bumper return', paint, 23, 8, (t, v) => {
      const u = 0.799 + 0.201 * t;
      return nose(F, s * u, mix(0.19, 0.188 + 0.056 * t ** 0.36, v), 0.013 * sin(PI * v) * sin(PI * t));
    });
  }
  function diamonds(end, y, scale, d) {
    for (let i = 0; i < 3; i++) {
      patch('Diamond', metal, 6, 6, (u, v) => {
        const x = (u - v) * scale * 0.5,
          h = (u + v) * scale * 0.866;
        const a = (2 * PI * i) / 3;
        return nose(
          end,
          (x * cos(a) + h * sin(a)) / 0.857,
          y + h * cos(a) - x * sin(a),
          d + 0.004 * (1 - abs(u - v)),
        );
      });
    }
  }
  diamonds(F, 0.61, 0.049, 0.027);
  diamonds(B, 0.953, 0.042, 0.009);
  const plate = nose(F, 0.513, 0.452, 0.047);
  const lettering = material('Brushed metal letters', 0xd3d2cb, 0.33, 0.25, { emissive: 0x333338 });
  // Small lettering uses a 3 x 5 glyph encoded in fifteen bits.
  function label(p, angle, text, scale, offset, m, onDeck = false) {
    const glyph = {
      L: 0x4927,
      A: 0x2bed,
      N: 0x5ffd,
      C: 0x7927,
      E: 0x79a7,
      R: 0x6bad,
      V: 0x5b6a,
      O: 0x7b6f,
      U: 0x5b6f,
      T: 0x7492,
      I: 0x7497,
      X: 0x5aad,
      M: 0x5f6d,
    };
    const triangles = [],
      v = angle === 0 ? 1 : -1;
    const pt = (i, j) => {
      const z = (i - text.length * 2 + 0.45 + 0.185 * (2 - j)) * scale * -v;
      const y = p[1] + offset + (2.5 - j) * scale;
      if (onDeck) return nose(B, p[2] + z / 0.86, y, 0.005);
      return [
        p[0] + v * 0.011 * cos(angle) + z * sin(angle),
        y,
        p[2] - v * 0.011 * sin(angle) + z * cos(angle),
      ];
    };
    if (preview) return;
    for (let k = 0; k < text.length; k++)
      for (let dot = 0; dot < 15; dot++) {
        if (!(glyph[text[k]] & (1 << (14 - dot)))) continue;
        const i = k * 4 + (dot % 3),
          j = Math.floor(dot / 3);
        const a = pt(i, j),
          b = pt(i + 1, j),
          c = pt(i + 1, j + 1),
          d = pt(i, j + 1);
        triangles.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(triangles, 3));
    g.computeVertexNormals();
    mesh('Lettering', m, g);
  }
  function nameplate(p, angle) {
    const base = box('Plate', satin, p, [0.019, 0.163, 0.333], 0.007);
    base.rotation.y = angle;
    label(p, angle, 'LANCER', 0.005, 0.038, lettering);
    label(p, angle, 'EVOLUTION IX', 0.0063, 0, lettering);
    label(p, angle, 'MR', 0.0069, -0.042, red);
  }
  nameplate(plate, 0.275);
  nameplate([2.2345, 0.484, 0], 0);
  label([0, 0.751, 0.341], 0, 'LANCER', 0.0037, 0, metal, true);
  label([0, 0.725, 0.279], 0, 'EVOLUTION IX', 0.0045, 0, metal, true);
  label([0, 0.722, -0.325], 0, 'MR', 0.0065, 0, red, true);
  pod('Boot lock', trim, nose(B, -0.411, 0.823, 0.005), [0.007, 0.016, 0.016]);
  // Projector housings, bright parabolic cups, glass and a separate bulb.
  const lampCover = material('Smoked polycarbonate', 0x090b0c, 0.094, 0.28, {
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const ring = (end, s, u, y, radius, m, d = 0.013) => {
    function pt(t, scale, height) {
      const a = t * PI * 2;
      return nose(
        end,
        s * (u + (radius * scale * cos(a)) / 0.82),
        y + radius * scale * sin(a) * 0.91,
        height,
      );
    }
    patch('Reflector', m, 22, 5, (t, v) => pt(t, v, d + 0.008 * v ** 3));
    line(
      'Projector ring',
      m,
      seq(22, (t) => pt(t, 1, d + 0.01)),
      0.0035,
    );
    patch('Core', end === F ? trim : red, 22, 6, (t, v) => pt(t, v * 0.71, d + 0.016 - 0.007 * v ** 2));
    if (!preview) patch('Filament', end === F ? ivory : metal, 15, 4, (t, v) => pt(t, v * 0.16, d + 0.017));
  };
  for (const s of sides) {
    const head = (v) => {
      const inner = 0.365 + 0.112 * v + 0.027 * (1 - v) ** 9,
        outer = 0.91 + 0.083 * v - 0.006 * v ** 8;
      return [s * inner, 0.542 + 0.145 * v, s * outer, 0.562 + 0.175 * v];
    };
    const tail = (v) => [
      s * (0.467 + 0.132 * v),
      0.688 + 0.208 * v,
      s * (0.965 - 0.074 * v * v),
      0.706 + 0.146 * v,
    ];

    inset('Black headlamp housing', black, F, head, 0.005, satin, 0.005);
    inset('Black tail lamp housing', black, B, tail, 0.005, satin, 0.005);
    const clusters =
      face === 'round'
        ? [[0.618, 0.62, 0.062]]
        : face === 'twin'
          ? [
              [0.55, 0.616, 0.054],
              [0.69, 0.626, 0.06],
            ]
          : [
              [0.518, 0.597, 0.04],
              [0.645, 0.621, 0.058],
              [0.767, 0.64, 0.039],
            ];
    if (face === 'slim')
      inset(
        'LED blade',
        ivory,
        F,
        (v) => [s * 0.508, 0.612 + 0.018 * v, s * 0.911, 0.656 + 0.022 * v],
        0.024,
      );
    else for (const [x, y, radius] of clusters) ring(F, s, x, y, radius, lamp);
    inset(
      'Clear corner',
      metal,
      F,
      (v) => [s * (0.735 + 0.1 * v), 0.566 + 0.142 * v, s * (0.898 + 0.077 * v), 0.568 + 0.146 * v],
      0.013,
    );
    inset(
      'Turn signal',
      amber,
      F,
      (v) => [s * (0.746 + 0.115 * v), 0.557 + 0.027 * v, s * (0.885 + 0.016 * v), 0.56 + 0.024 * v],
      0.016,
    );
    if (!preview)
      for (let i = 1; i < 12; i++) {
        const v = i / 12;
        wire(metal, 8, (t, k) =>
          nose(F, s * (0.744 + 0.089 * v + 0.15 * t), 0.575 + 0.13 * v + 0.0012 * k, 0.017),
        );
      }
    inset('Headlight lens', lampCover, F, head, 0.032);
    for (const [u, y, radius] of [
      [0.576, 0.754, 0.035],
      [0.69, 0.812, 0.056],
      [0.819, 0.797, 0.045],
    ])
      ring(B, s, u, y, radius, red);
    inset(
      'Rear reflector',
      red,
      B,
      (v) => [s * (0.597 + 0.025 * v), 0.697 + 0.043 * v, s * 0.954, 0.711 + 0.041 * v],
      0.017,
    );
    inset('Rear lens', lampCover, B, tail, 0.03);
  }
  for (const [m, p] of ribbons) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    mesh('Wire mesh', m, g);
  }
  // CT9A rear apron with a recessed diffuser and single exhaust outlet.
  inset(
    'Diffuser',
    satin,
    B,
    symmetric(0.306, 0.437, (v) => 0.766 - 0.197 * v ** 1.34),
    0.009,
    trim,
  );
  for (let i = -1; i <= 1; i++) {
    box('Diffuser vane', satin, [2.085, 0.336, 0.27 * i], [0.251, 0.112, 0.022], 0.006).rotation.z = 0.209;
  }
  const exhaust = nose(B, -0.603, 0.302, 0.032);
  bar('Tailpipe', metal, [1.97, 0.297, exhaust[2]], exhaust, 0.06);
  pod('Pipe', black, [exhaust[0], 0.297, exhaust[2]], [0.004, 0.053, 0.053]);
  line(
    'Boot reveal',
    edge,
    seq(46, (t) => nose(B, 2 * t - 1, 0.664, 0.002)),
    0.002,
  );
  for (const s of sides) {
    line(
      'Trunk seam',
      edge,
      seq(20, (t) => nose(B, s * (0.467 + 0.219 * t), 0.668 + 0.339 * t, 0.002)),
      0.002,
    );
  }
  if (sport) {
    for (const s of sides) {
      // Tall painted endplates wrapping back over the carbon fibre aerofoil.
      const cheek = (t) => [
        1.769 + 0.205 * t + 0.064 * t ** 8,
        2.019 + 0.202 * t ** 0.6 - 0.029 * t ** 9,
        1.012 + 0.298 * t,
        s * (0.665 + 0.092 * t),
      ];
      for (const side of [-1, 1]) {
        patch('Rear wing stay', paint, 23, 12, (t, v) => {
          const [a, b, y, z] = cheek(t);
          return [mix(a, b, v), y, z + side * (0.014 + 0.011 * sin(v * PI))];
        });
      }
      for (const k of [0, 1])
        line(
          'Wing leading edge',
          paint,
          seq(20, (t) => {
            const p = cheek(t);
            return [p[k], p[2], p[3]];
          }),
          0.015,
        );
      const p = cheek(1);
      line(
        'Wing tip',
        paint,
        seq(8, (t) => [mix(p[0], p[1], t), p[2], p[3]]),
        0.018,
      );
    }
    for (const s of sides)
      patch('Carbon aerofoil', trim, 28, 13, (u, t) => [
        2.008 + 0.175 * t,
        1.276 + 0.018 * t + 0.014 * s * sin(PI * t),
        0.752 * (2 * u - 1),
      ]);
  } else
    line(
      'Deck lip',
      paint,
      seq(32, (t) => lid(B, t, 0.106, 0.012)),
      0.014,
    );

  // Transform the body once after assembling it. Wheel geometry is independent
  // of the body width and retains its circular profile at all ride heights.
  for (const part of car.children.slice(start)) {
    const { position: p, geometry: g } = part;
    if (p.lengthSq()) {
      p.set(X(p.x), Y(p.y), beam * p.z);
      part.scale.z *= beam;
    } else {
      const b = g.attributes.position;
      for (let i = 0; i < b.count; i++) b.setXYZ(i, X(b.getX(i)), Y(b.getY(i)), b.getZ(i) * beam);
      if (beam !== 1 || rise !== 1 || height !== 1.44 || wheelbase !== 2.625) g.computeVertexNormals();
    }
  }
}
