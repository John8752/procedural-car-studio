// Longitudinal lofts in metres, with the origin midway between the axles.
// The estate has a separate projecting impact bar and a nearly upright end.
// The GTI uses the same panel tools with a curved nose and a swept C pillar.
export function touring(ctx) {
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
  const { type, style, kit, face, stripe, radius: r, height: H } = config;
  const { PI, abs, min, max, hypot, sin, cos, sqrt } = Math;
  const estate = type === 'wagon',
    sport = kit === 'sport',
    trail = kit === 'trail';
  const a = config.wheelbase / 2,
    W = config.width / 2;
  // The plates and rubber bumper caps project past the pressed end panels.
  const f = -a - (estate ? 0.93 : 0.875),
    z = a + (estate ? 1.21 : 0.769);
  const front = f + (estate ? 0.02165 : 0.02675),
    rear = z - (estate ? 0.002 : 0.02175);
  Object.assign(car.userData, { front: f, rear: z });
  const amber = material('Amber indicator', 0xe26908, 0.22, 0.31);
  const garnet = material('Tail lamp housing', 0x730309, 0.16, 0.42);
  const red = material('GTI enamel', 0xc01814, 0.21, 0.24);
  const vinyl = material('Impact strip', 0x24262a, 0.47, 0.17);
  const silver = material('Satin alloy', 0xbdbfc2, 0.31, 0.52);
  const ink = material('Badge inlay', 0x101218, 0.26, 0.29);
  const rubber = material('Weatherseal', 0x121416, 0.5, 0.28);
  const edge = (m, f, n = 16, d = 0.003) => line('Reveal', m, seq(n, f), d);
  const stroke = (m, p, d = 0.003) => {
    for (let i = 1; i < p.length; i++) bar('Detail', m, p[i - 1], p[i], d);
  };
  const sides = [-1, 1],
    A = -a + (estate ? 0.383 : 0.165),
    D = rear - (estate ? 0.17 : 0.208);
  const L = A + (estate ? 0.539 : 0.863),
    R = D - (estate ? 0.207 : 0.349);
  const base = (estate ? 0.183 : 0.159) + (trail ? 0.045 : sport ? -0.014 : 0);
  const arch = r + (trail ? 0.058 : sport ? 0.021 : 0.039);
  const belt = min(
    H - 0.22,
    max(r + arch + 0.098, (estate ? 0.926 : 0.893) + 0.37 * (H - 1.45) + 0.41 * (r - 0.32)),
  );
  const nose = front + (estate ? 0.135 : 0),
    tail = rear - (estate ? 0.146 : 0);
  const inset = (back, u) =>
    back
      ? min(estate ? 0.041 : 0.202, tail - a - arch - 0.016) * (0.36 * u * u + 0.64 * u ** 8)
      : min(estate ? 0.108 : 0.311, -nose - a - arch - 0.016) * (0.34 * u * u + 0.66 * u ** 8);
  const end = (back, u) => (back ? tail : nose) + (back ? -1 : 1) * inset(back, u);
  const X = end(false, 1),
    Z = end(true, 1);
  const hood = (t) => clamp((A - t) / (A - X));
  const top = (x) =>
    belt +
    ((estate ? 0.036 : 0.129) * (x - A)) / (Z - A) -
    (estate ? 0.067 : 0.149) * hood(x) ** 2.3 +
    (estate ? 0 : 0.018) * bell((x + a) / 0.338);
  // Independent cross sections keep shoulder creases level above the wheel cuts.
  const section = (x) => smooth((X + 0.485 - x) / 0.485) + 0.84 * smooth((x - Z + 0.45) / 0.45);
  const width = (x, v) => {
    const cut = section(x);
    const fold = estate ? 0.8 : 0.77;
    return (
      W -
      (estate ? 0.02 : 0.021) -
      cut * (estate ? 0.022 : 0.041) -
      (estate ? 0.046 : 0.035) * smooth((v - 0.9) / 0.1) -
      0.045 * smooth((0.245 - v) / 0.25) -
      0.017 * (1 - v) -
      (estate ? 0.006 : 0.019) * bell((v - 0.34) / 0.27) +
      (estate ? 0.005 : 0.009) * bell((v - fold) / 0.055) +
      0.005 * bell((v - 0.16) / 0.051)
    );
  };
  const side = (s, x, v, d = 0) => [x, mix(base, top(x), v), s * (width(x, v) + d)];
  const archX = (x) => abs(abs(x) - a);
  const bottom = (x) => {
    const dx = archX(x);
    return dx > arch ? 0 : clamp((r + sqrt(max(0, arch * arch - dx * dx)) - base) / (top(x) - base));
  };
  const swell = (x, y) => smooth(1 - abs(hypot(archX(x), max(y - r, 0)) - arch) / 0.079) * 0.018;
  const cross = [
    0, 0.06, 0.115, 0.14, 0.16, 0.18, 0.21, 0.27, 0.37, 0.49, 0.6, 0.67, 0.706, 0.738, 0.763, 0.779, 0.797,
    0.818, 0.85, 0.88, 0.9, 0.925, 0.947, 0.965, 0.986, 1,
  ];
  const wheel = makeWheel(r, style, type);
  for (const s of sides) {
    const stations = [];
    let last = X;
    for (const ax of [-a, a]) {
      stations.push(...seq(preview ? 10 : 26, (t) => mix(last, ax - arch - 0.0001, t)));
      stations.push(...seq(preview ? 26 : 62, (t) => ax - arch * cos(PI * t)));
      last = ax + arch + 0.0001;
      const tire = wheel.clone();
      tire.name = ax < 0 ? 'Front wheel' : 'Rear wheel';
      tire.position.set(ax, r, s * (W - r * 0.33 - (estate ? 0.044 : 0.033)));
      tire.rotation.y = s < 0 ? PI : 0;
      car.add(tire);
      const wheelRim = (angle, dr, out) => {
        const x = ax - (arch + dr) * cos(angle),
          y = r + (arch + dr) * sin(angle);
        const v = clamp((y - base) / (top(x) - base));
        return [x, y, s * (width(x, v) + out)];
      };
      const path = seq(preview ? 26 : 62, (t) => PI * t);
      const arc = (dr, out) => {
        const p = path.map((t) => wheelRim(t, dr, out));
        for (const k of sides) {
          const x = ax + k * (arch + dr),
            leg = (r - base) / (top(x) - base);
          for (let i = 1; i <= 8; i++) {
            const point = side(s, x, leg * (1 - i / 8), out);
            if (k < 0) p.unshift(point);
            else p.push(point);
          }
        }
        return p;
      };
      sheet('Wheel tub', black, [arc(0, -0.325), arc(0, -0.007)]);
      sheet('Wheel well liner', black, [arc(0, -0.269), arc(0, -0.269).map(([x, , z]) => [x, base, z])]);
      sheet('Rolled fender', trail ? vinyl : paint, [
        arc(0, -0.007),
        arc(0, 0.023),
        arc(0.006, 0.026),
        arc(0.021, 0.024),
        arc(0.057, 0.005),
      ]);
      if (estate)
        box('Mud flap', vinyl, [ax + arch + 0.016, 0.177, s * (W - 0.126)], [0.023, 0.179, 0.171]);
    }
    stations.push(...seq(preview ? 10 : 24, (t) => mix(last, Z, t)));
    const panels = stations.map((x) =>
      cross.map((t) => {
        const v = max(t, bottom(x));
        return side(s, x, v, swell(x, mix(base, top(x), v)));
      }),
    );
    const skin = sheet('Bodyside', paint, panels);
    // Evaluate the same section above and below a sample. Clipping the face
    // at the wheel aperture must not tilt or interrupt its reflected streaks.
    if (!preview) {
      const dz = (x, y) => s * (width(x, (y - base) / (top(x) - base)) + swell(x, y));
      const norm = skin.geometry.attributes.normal,
        h = 0.00025;
      let i = 0;
      for (const row of panels)
        for (const [x, y] of row)
          norm.setXYZ(i++, dz(x + h, y) - dz(x - h, y), dz(x, y + h) - dz(x, y - h), -2 * h);
      skin.geometry.normalizeNormals();
    }
    const skirt = (t, v) => side(s, mix(-a + arch, a - arch, t), v, 0.01);
    patch('Sill', estate || trail ? vinyl : paint, 32, 8, (t, v) => skirt(t, v * (estate ? 0.156 : 0.088)));
    edge(trim, (t) => skirt(t, 0.045), 28, 0.008);
    if (estate) {
      patch('Rubbing strip', vinyl, 66, 4, (t, v) =>
        side(s, mix(X + 0.02, Z - 0.014, t), 0.753 + v * 0.048, 0.009),
      );
      edge(metal, (t) => side(s, mix(X + 0.02, Z - 0.014, t), 0.802, 0.011), 42, 0.006);
    }
  }
  box('Floorpan', black, [0, base + 0.06, 0], [2 * a + 0.13, 0.118, 2 * W - 0.59], 0.027);
  box('Interior', leather, [(A + D) * 0.5, belt - 0.117, 0], [D - A, 0.235, 2 * W - 0.226], 0.039);
  // The end section bends into the fenders. Project lamp artwork on that same
  // section so the outer lights turn the corner with the body.
  function cap(back, t, v, d = 0) {
    const k = back ? 1 : -1,
      x = back ? Z : X;
    const corner = t * (1 + 0.96 * t ** 8 * (1 - abs(t)));
    const curve = estate
      ? 0.011 * (v - 0.5) ** 2 * (1 - t ** 8)
      : (back
          ? 0.073 * smooth((v - 0.376) / 0.358) +
            0.043 * smooth((0.28 - v) / 0.28) +
            0.036 * smooth((0.69 - abs(t)) / 0.083) * smooth((v - 0.435) / 0.109) +
            0.024 * smooth((0.439 - abs(t)) / 0.036) * bell((v - 0.307) / 0.099)
          : 0.082 * smooth((v - 0.576) / 0.446) +
            0.025 * smooth((0.25 - v) / 0.25) +
            0.018 * bell((v - 0.441) / 0.061)) *
        (1 - t ** 6);
    return [
      end(back, t) + k * (d * (1 - 0.98 * t ** 8) - curve),
      mix(base, top(x), v) + crown(t, back) * v ** 5,
      corner * width(x, v) + d * t ** 7,
    ];
  }
  const crown = (t, back) =>
    (estate ? 0.018 : back ? 0.026 : 0.048) * (1 - t * t) +
    (estate ? 0.005 : 0.009) * bell((abs(t) - 0.72) / 0.131) * (1 - t ** 8);
  // Roof and all four glazing boundaries share the same four corner curves.
  const at = (back, v) => (back ? mix(D, R, v) - 0.022 * sin(PI * v) : mix(A, L, v) - 0.041 * sin(PI * v));
  const rim = (x) =>
    H -
    (estate ? 0.051 : 0.069) -
    (estate ? 0.038 : 0.092) * clamp((L + 0.95 - x) / 0.95) ** 2 -
    (estate ? 0.025 : 0.047) * clamp((x - R + 0.79) / 0.79) ** 2;
  const glassWidth = (x, v) => mix(width(x, 1), W - (estate ? 0.18 : 0.223), v) + 0.019 * sin(PI * v);
  const windowPoint = (s, x, v, d = 0) => [x, mix(top(x), rim(x), v), s * (glassWidth(x, v) + d)];
  const glazing = (back, t, v) => {
    const x = at(back, v),
      k = back ? 1 : -1;
    const camber = mix(
      crown(t, back),
      (H - rim(x)) * (1 - 0.38 * t * t - 0.62 * t ** 8) - 0.029 * (1 - t * t),
      v,
    );
    return [
      x + k * (1 - t * t) * mix(back ? 0.023 : estate ? 0.072 : 0.161, estate ? 0.046 : 0.092, v),
      mix(top(x), rim(x), v) + camber,
      t * glassWidth(x, v),
    ];
  };
  const deck = (back, t, u, d = 0) => {
    const a0 = cap(back, t, 1),
      a1 = glazing(back, t, 0);
    const x = mix(a0[0], a1[0], u),
      q = mix(back ? Z : X, back ? D : A, u);
    const y =
      top(q) + crown(t, back) + d + (back ? 0 : (estate ? 0.009 : 0.024) * sin(PI * u) * (1 - t * t));
    return [x, y, t * width(q, 1) + (a0[2] - t * width(back ? Z : X, 1)) * (1 - u)];
  };
  for (const back of [false, true]) {
    sheet(
      'End panel',
      paint,
      seq(preview ? 42 : 88, (u) => cross.map((v) => cap(back, u * 2 - 1, v))),
    );
    patch('Deck', paint, 60, 30, (t, u) => deck(back, t * 2 - 1, u));
    const inner = back ? 0.916 : 0.941;
    patch(back ? 'Rear glass' : 'Windshield', windowMat, 44, 22, (t, v) =>
      glazing(back, (t * 2 - 1) * inner, v * 0.935),
    );
    for (const s of sides) {
      patch('Pillar', paint, 22, 7, (v, u) => glazing(back, s * (1 - u * (1 - inner)), v * 0.935));
      edge(black, (v) => glazing(back, s * inner, v * 0.935), 20, 0.008);
      if (!back) {
        edge(black, (u) => deck(false, s * mix(estate ? 0.735 : 0.578, 0.83, u), u, 0.001), 32, 0.0026);
        if (stripe)
          patch('Bonnet stripe', ivory, 24, 3, (u, v) => deck(false, s * (0.11 + 0.13 * v), u, 0.002));
        if (!preview) {
          const w = s === 1 ? 0.45 : -0.39;
          edge(rubber, (u) => glazing(false, w + mix(-0.32, 0.32, u), 0.065 + u * 0.027), 15, 0.009);
          bar('Wiper arm', satin, glazing(false, w + 0.284, 0.022), glazing(false, w, 0.081), 0.009);
        }
      }
    }
    edge(rubber, (t) => glazing(back, (t * 2 - 1) * inner, 0), 27, 0.012);
    patch('Header panel', roofPaint, 42, 6, (t, v) => glazing(back, t * 2 - 1, 0.935 + 0.065 * v));
    edge(rubber, (t) => glazing(back, (t * 2 - 1) * inner, 0.934), 31, 0.007);
  }
  const roof = (u, t, d = 0) => {
    const l = glazing(false, t, 1),
      h = glazing(true, t, 1);
    const x = mix(L, R, u),
      y = mix(rim(x), H, 1 - 0.38 * t * t - 0.62 * t ** 8) - 0.029 * (1 - t * t) * (2 * u - 1) ** 4;
    return [mix(l[0], h[0], u), y + d, l[2]];
  };
  patch('Roof', roofPaint, 40, 40, (u, t) => roof(u, 2 * t - 1));
  for (const s of sides) {
    if (stripe) {
      patch('Roof stripe', ivory, 28, 4, (u, v) => roof(u, s * (0.11 + 0.13 * v), 0.002));
      for (const back of [false, true])
        patch('Header stripe', ivory, 4, 4, (u, v) => {
          const p = glazing(back, s * (0.11 + 0.13 * v), 0.935 + 0.065 * u);
          p[1] += 0.002;
          return p;
        });
    }
    edge(
      estate ? metal : trim,
      (u) => roof(u, s * (estate ? 0.991 : 0.91), 0.002),
      32,
      estate ? 0.007 : 0.0037,
    );
    const B = estate ? 0.07 : 0.332;
    const C = a - (estate ? 0.131 : 0.042);
    const spans = estate
      ? [
          [(v) => at(false, v) + 0.078, (v) => B + 0.003 * v],
          [(v) => B + 0.086, (v) => C - 0.083 * v],
          [(v) => C + 0.088 - 0.083 * v, (v) => at(true, v) - 0.084],
        ]
      : [
          [(v) => at(false, v) + 0.068 + 0.036 * v, (v) => B - 0.13 * v],
          [(v) => B + 0.091 - 0.13 * v, (v) => C + 0.154 - 0.199 * v - 0.11 * smooth((0.38 - v) / 0.38)],
        ];
    const pane = (m, left, right, low, high, d, round = 0) => {
      const pt = (u, v) => {
        const q = mix(low, high, v);
        const radius = round * (1 - sqrt(max(0, 1 - clamp((abs(v - 0.5) - 0.389) * 9) ** 2)));
        return windowPoint(s, mix(left(q) + radius, right(q) - radius, u), q, d);
      };
      patch('Side glazing', m, 18, 24, pt);
      if (round) {
        for (const k of [0, 1]) {
          patch('Window radius', rubber, 24, 1, (u, v) => {
            const q = mix(low, high, u);
            return windowPoint(s, mix(k ? right(q) : left(q), pt(k, u)[0], v), q, d - 0.001);
          });
        }
      }
      if (m === windowMat) {
        for (const k of [0, 1]) {
          edge(rubber, (u) => pt(u, k), 22, 0.011);
          edge(rubber, (v) => pt(k, v), 22, 0.012);
        }
      }
    };
    const last = spans.at(-1)[1];
    pane(paint, (v) => at(false, v), spans[0][0], 0, 1, 0);
    pane(paint, last, (v) => at(true, v), 0, 1, 0);
    pane(paint, spans[0][0], last, 0, 0.038, 0);
    pane(paint, spans[0][0], last, 0.921, 1, 0);
    for (const [i, [lo, hi]] of spans.entries()) {
      pane(windowMat, lo, hi, 0.038, 0.921, 0, estate ? 0.025 : 0.04);
      if (i) pane(satin, spans[i - 1][1], lo, 0.034, 0.929, 0.002);
    }
    const details = (x, v, d = 0.003) => side(s, x, v, d);
    const start = -a + arch + 0.084,
      middle = B + 0.049,
      doorEnd = estate ? C + 0.043 : middle;
    const hinge = (x, f) => edge(black, (v) => details(x + f(v), 0.086 + v * 0.914, 0.005), 29, 0.0026);
    hinge(start, (v) => -0.01 * sin(v * PI));
    hinge(middle, (v) => 0.036 * sin(v * PI));
    if (estate) {
      edge(
        black,
        (v) => {
          const q = 0.169 + 0.831 * v;
          const y = mix(base, top(doorEnd), q);
          const x = min(doorEnd, a - sqrt(max(0, (arch + 0.052) ** 2 - max(0, y - r) ** 2)));
          return details(x, q, 0.007 + swell(x, y));
        },
        40,
        0.0026,
      );
    }
    edge(
      black,
      (t) => details(mix(start, estate ? a - arch - 0.039 : middle, t), estate ? 0.163 : 0.093, 0.012),
      25,
      0.0029,
    );
    for (const x of estate ? [middle - 0.151, doorEnd - 0.192] : [middle - 0.186]) {
      const point = details(x, estate ? 0.896 : 0.867, 0.002);
      if (estate) {
        box('Pull recess', black, point, [0.149, 0.064, 0.024], 0.007);
        box('Handle', satin, [x, point[1] + 0.009, point[2] + s * 0.009], [0.143, 0.021, 0.019], 0.005);
      } else {
        pod('Handle pocket', trim, point, [0.091, 0.018, 0.006]);
        box('Handle', paint, [x, point[1] + 0.008, point[2] + s * 0.0078], [0.174, 0.031, 0.027], 0.016);
      }
    }
    const mirrorX = at(false, 0.104) + 0.149;
    bar(
      'Mirror stem',
      rubber,
      windowPoint(s, mirrorX - 0.069, 0.057),
      [mirrorX, belt + 0.097, s * (W + 0.07)],
      0.027,
    );
    box(
      'Mirror housing',
      estate ? vinyl : paint,
      [mirrorX, belt + 0.119, s * (W + 0.066)],
      [0.146, estate ? 0.131 : 0.098, 0.218],
      0.048,
    );
    box(
      'Mirror glass',
      lamp,
      [mirrorX + 0.071, belt + 0.121, s * (W + 0.066)],
      [0.008, 0.076, 0.157],
      0.003,
    );
    if (!estate)
      box('Mirror base', satin, [mirrorX, belt + 0.082, s * (W + 0.066)], [0.15, 0.042, 0.216], 0.019);
    const seatX = estate ? -0.111 : 0.128;
    for (const x of [seatX, seatX + 0.807]) {
      box('Seat', leather, [x, belt - 0.008, s * W * 0.46], [0.184, 0.453, W * 0.508], 0.077).rotation.z =
        -0.19;
      box(
        'Head restraint',
        leather,
        [x + 0.061, belt + 0.267, s * W * 0.46],
        [0.139, 0.173, W * 0.29],
        0.056,
      );
    }
    if (!preview) {
      const p = side(s, start - 0.113, estate ? 0.705 : 0.776, 0.004);
      box('Fender badge', estate ? amber : metal, p, [estate ? 0.051 : 0.114, 0.021, 0.007]);
      if (!estate) box('Badge accent', red, [p[0] - 0.041, p[1], p[2] + s * 0.005], [0.052, 0.018, 0.005]);
    }
  }
  box('Fascia', leather, [A + 0.125, belt - 0.07, 0], [0.36, 0.184, 1.63 * W], 0.077);
  box('Parcel shelf', leather, [(a + D) / 2, belt + 0.004, 0], [D - a, 0.046, 1.68 * W], 0.021);
  const steering = mesh('Steering rim', satin, new T.TorusGeometry(0.17, 0.019, 8, 36));
  steering.rotation.y = PI / 2;
  steering.rotation.x = -0.35;
  steering.position.set(A + 0.402, belt + 0.031, sides[estate ? 0 : 1] * W * 0.46);
  const rearWiper = glazing(true, 0, 0.096);
  edge(vinyl, (t) => glazing(true, -0.59 * t, 0.097 + 0.02 * t), 14, 0.012);
  bar('Rear wiper', satin, glazing(true, -0.23, 0.115), rearWiper, 0.016);
  if (!preview) {
    const x = a + (estate ? 0.445 : 0.061),
      v = estate ? 0.598 : 0.815;
    const round = (t) => Math.sign(t) * abs(t) ** 0.51;
    const door = seq(32, (t) =>
      side(-1, x + 0.092 * round(cos(2 * PI * t)), v + 0.095 * round(sin(2 * PI * t)), 0.006),
    );
    line('Fuel door', satin, door.slice(0, -1), 0.0021, true);
    for (const s of sides) {
      const x = estate ? 0.118 : 0.36;
      edge(
        rubber,
        (u) => windowPoint(s, x - (estate ? 0.01 : 0.124) * u, 0.044 + 0.911 * u, 0.005),
        23,
        0.003,
      );
    }
  }
  const panel = (back, m, t0, t1, v0, v1, d = 0.007, n = 26, k = 5) =>
    patch('Fascia detail', m, n, k, (t, v) => cap(back, mix(t0, t1, t), mix(v0, v1, v), d));
  const plate = (back, x, y) => {
    box('Plate rim', satin, [x, y, 0], [0.014, 0.128, 0.493], 0.006);
    box('Plate', estate ? ink : ivory, [x + (back ? 0.008 : -0.008), y, 0], [0.005, 0.114, 0.478], 0.002);
  };
  const strokeText = (text, back, x, y, h, m, offset = 0) => {
    // Tiny monoline lettering for the two showroom plates and tailgate scripts.
    const glyphs = {
      2: ['025368'],
      4: ['035', '28'],
      0: ['02860'],
      G: ['206854'],
      O: ['02860'],
      L: ['068'],
      F: ['602', '34'],
      V: ['07', '27'],
      T: ['02', '17'],
      I: ['17'],
      ' ': [],
    };
    if (preview) return;
    const glyphWidth = 0.79 * h,
      p = (i, n) => [
        x,
        y + h * (0.5 - Math.floor(n / 3) / 2),
        offset + (back ? -1 : 1) * glyphWidth * (i + 0.34 * (n % 3) - text.length / 2 + 0.18),
      ];
    [...text].forEach((char, i) =>
      glyphs[char]?.forEach((path) =>
        stroke(
          m,
          [...path].map((n) => p(i, +n)),
          h * 0.053,
        ),
      ),
    );
  };
  function volkswagen(back, x, y, r0) {
    const k = back ? 1 : -1;
    const point = (u, v) => [x + k * 0.009, y + v * r0, k * u * r0];
    pod('Badge enamel', ink, [x, y, 0], [0.013, r0, r0]);
    line(
      'Badge rim',
      metal,
      seq(31, (t) => [x + k * 0.009, y + cos(t * 2 * PI) * r0, sin(t * 2 * PI) * r0]).slice(0, -1),
      0.006,
      true,
    );
    const logo = (u, v) => {
      const p = point(u, v);
      p[0] += k * 0.009;
      return p;
    };
    stroke(silver, [logo(-0.39, 0.88), logo(0, 0.109), logo(0.39, 0.88)], r0 * 0.094);
    stroke(
      silver,
      [logo(-0.84, 0.407), logo(-0.37, -0.775), logo(0, -0.088), logo(0.37, -0.775), logo(0.84, 0.407)],
      r0 * 0.09,
    );
  }
  // Each projector follows the local normal of its own portion of the curved
  // cover. The radius is reduced near the outside as the lens turns the corner.
  const projector = (s, t, v, dt, dv, halo) => {
    const point = (u, k, d) =>
      cap(false, s * (t + dt * cos(u * PI * 2) * k), v + dv * sin(u * PI * 2) * k, d);
    patch('Reflector ring', silver, 24, 3, (u, w) =>
      point(u, 0.62 + 0.38 * w, 0.016 + 0.009 * sin(w * PI)),
    );
    patch('Projector', lamp, 22, 7, (u, w) => point(u, 0.63 * w, 0.017 + 0.014 * (1 - w * w)));
    if (halo) edge(led, (u) => point(0.464 + 0.572 * u, 1, 0.031), 20, 0.0053);
  };
  if (estate) {
    for (const back of [false, true]) {
      const x0 = back ? rear : front,
        k = back ? 1 : -1;
      const y = base + (back ? 0.248 : 0.254);
      box('Impact beam', vinyl, [x0 - k * 0.154, y, 0], [0.308, 0.167, 2 * W - 0.009], 0.057);
      box('Lower valance', vinyl, [x0 - k * 0.193, y - 0.096, 0], [0.285, 0.112, 2 * W - 0.067], 0.038);
      box('Bumper moulding', rubber, [x0 - k * 0.139, y + 0.008, 0], [0.282, 0.038, 2 * W - 0.007], 0.017);
      box('Bumper brightwork', metal, [x0 - k * 0.122, y + 0.084, 0], [0.148, 0.013, 2 * W - 0.048], 0.005);
      for (const s of sides) {
        const x = x0 - k * 0.275;
        box('Corner guard', vinyl, [x, y, s * (W - 0.055)], [0.353, 0.159, 0.11], 0.039);
        box('Bumper return', metal, [x, y + 0.079, s * (W - 0.03)], [0.293, 0.013, 0.041], 0.006);
      }
      if (!back) box('Air dam', vinyl, [x0 + 0.228, base + 0.057, 0], [0.219, 0.122, 1.65 * W], 0.022);
      const px = back ? tail + 0.015 : x0 - 0.006,
        py = back ? mix(base, top(Z), 0.683) : y + 0.005;
      plate(back, px, py);
      strokeText('240', back, px + k * 0.012, py, 0.069, silver);
    }
    const grille = (u, v, d) => cap(false, (u * 2 - 1) * (0.391 + 0.048 * v), mix(0.551, 0.965, v), d);
    patch('Chrome surround', metal, 28, 8, (u, v) => grille(u, v, 0.012));
    patch('Radiator grille', black, 28, 8, (u, v) => grille(0.021 + 0.958 * u, 0.038 + 0.924 * v, 0.017));
    if (!preview)
      for (let i = 1; i < 28; i++) edge(trim, (v) => grille(i / 28, 0.049 + 0.901 * v, 0.021), 6, 0.005);
    edge(silver, (u) => grille(mix(0.228, 0.76, u), 0.05 + 0.909 * u, 0.027), 14, 0.009);
    const logo = grille(0.5, 0.516, 0.031);
    box('Iron mark', silver, logo, [0.018, 0.102, 0.103], 0.004);
    box('Badge', ink, [logo[0] - 0.012, logo[1], 0], [0.008, 0.089, 0.093], 0.004);
    line(
      'Emblem',
      metal,
      seq(17, (t) => [logo[0] - 0.018, logo[1] + 0.031 * cos(t * 2 * PI), 0.031 * sin(t * 2 * PI)]).slice(
        0,
        -1,
      ),
      0.0034,
      true,
    );
    box('Badge band', silver, [logo[0] - 0.021, logo[1], 0], [0.004, 0.014, 0.065], 0.001);
    for (const s of sides) {
      const frontLight = (u, v, d) =>
        cap(false, s * mix(0.404 + 0.046 * v, 0.826 + 0.054 * v, u), mix(0.574, 0.947, v), d);
      patch('Lamp frame', satin, 18, 7, (u, v) => frontLight(u, v, 0.009));
      patch('Headlight', lamp, 18, 7, (u, v) => frontLight(0.027 + 0.942 * u, 0.041 + 0.92 * v, 0.014));
      if (face === 'twin' || face === 'round') {
        for (const t of face === 'twin' ? [0.543, 0.739] : [0.638])
          projector(s, t, 0.769, 0.092, 0.111, true);
      } else {
        patch('Reflector', silver, 34, 22, (u, v) =>
          frontLight(
            0.048 + 0.906 * u,
            0.081 + 0.861 * v,
            0.014 + 0.014 * sin(PI * v) * sin(PI * u) + 0.005 * sin(3 * PI * v),
          ),
        );
        if (!preview)
          for (let i = 1; i < 29; i++)
            edge(
              i % 2 ? lamp : metal,
              (t) => frontLight(0.036 + i * 0.032, 0.081 + 0.86 * t, 0.034),
              6,
              0.001,
            );
        patch('Diffuser', lens, 21, 10, (u, v) => frontLight(u, v, 0.036 + 0.008 * sin(v * PI)));
        edge(face === 'slim' ? led : silver, (u) => frontLight(u, 0.951, 0.028), 18, 0.009);
      }
      edge(rubber, (t) => frontLight(t, 0.103, 0.044), 10, 0.007);
      bar('Headlight wiper', vinyl, frontLight(0.441, -0.068, 0.025), frontLight(0.5, 0.103, 0.044), 0.009);
      for (const [v0, v1, m] of [
        [0.563, 0.594, trim],
        [0.594, 0.727, amber],
        [0.727, 0.747, trim],
        [0.747, 0.932, silver],
        [0.932, 0.953, trim],
      ]) {
        patch('Wraparound indicator', m, 18, 4, (u, v) => {
          const q = mix(v0, v1, v);
          return cap(false, s * mix(0.819 + (0.06 * (q - 0.56)) / 0.405, 1, u), q, 0.01);
        });
      }
      for (const [v0, v1, m] of [
        [0.464, 0.529, garnet],
        [0.536, 0.642, ruby],
        [0.65, 0.738, garnet],
        [0.746, 0.835, silver],
        [0.844, 0.962, garnet],
      ]) {
        panel(true, m, s * 0.868, s, v0, v1, 0.015, 14, 5);
        patch('Tail light corner', m, 6, 4, (u, v) => side(s, Z - 0.054 * u, mix(v0, v1, v), 0.005));
      }
      edge(black, (v) => cap(true, s * 0.844, 0.462 + 0.536 * v, 0.004), 18, 0.003);
      edge(black, (v) => cap(true, s * 0.847 * v, 0.465, 0.005), 23, 0.003);
      edge(black, (t) => glazing(true, s * 0.899, t), 24, 0.012);
      box('Tailgate hinge', metal, roof(0.978, s * 0.78, 0.003), [0.123, 0.018, 0.044]);
    }
    const handle = cap(true, 0, 0.823, 0.023);
    box('Tailgate pull', satin, handle, [0.035, 0.041, 0.328], 0.012);
    for (const s of sides)
      box('Cargo vent', rubber, side(s, rear - 0.426, 0.892, 0.004), [0.185, 0.065, 0.014]);
    const aerial = roof(0.935, -0.978, 0.008);
    bar('Power aerial', trim, aerial, [aerial[0] + 0.038, aerial[1] + 0.302, aerial[2]], 0.0036);
    if (!preview) {
      const p = cap(true, 0.597, 0.538, 0.012);
      strokeText('VOLVO', true, p[0] + 0.006, p[1], 0.029, silver, p[2]);
      strokeText('240', true, p[0] + 0.006, p[1] + 0.003, 0.028, silver, -p[2]);
    }
    const exhaust = [rear - 0.033, base - 0.007, -W * 0.62];
    bar('Silencer', trim, [rear - 0.347, base + 0.026, -W * 0.62], exhaust, 0.029);
    pod('Outlet', black, exhaust, [0.004, 0.024, 0.024]);
  } else {
    const intake = (u, v, d) =>
      cap(false, (u * 2 - 1) * (0.541 + 0.092 * v - 0.03 * (1 - smooth(v / 0.32))), 0.109 + v * 0.312, d);
    patch('Intake', black, 38, 12, (u, v) => intake(u, v, 0.009));
    for (const k of [0, 1]) edge(trim, (u) => intake(u, k, 0.013), 26, 0.006);
    const grille = (u, v, d) => cap(false, (u * 2 - 1) * (0.434 + 0.079 * v), 0.779 + 0.214 * v, d);
    patch('Honeycomb grille', black, 36, 9, (u, v) => grille(u, v, 0.008));
    edge(red, (u) => grille(u, 0.243, 0.018), 36, 0.012);
    if (!preview) {
      // A single mesh for all the hexagonal ribs, without texture maps.
      const buffer = [];
      for (const [f, n, m] of [
        [intake, 27, 5],
        [grille, 23, 3],
      ]) {
        for (let i = 0; i < n - 1; i++)
          for (let j = 0; j < m; j++) {
            const h = (k, scale) =>
              f(
                (i + 0.66 + 0.5 * (j % 2) + 0.58 * scale * cos(((k + 0.5) * PI) / 3)) / n,
                clamp((j + 0.5 + 0.644 * scale * sin(((k + 0.5) * PI) / 3)) / m),
                0.011,
              );
            for (let k = 0; k < 6; k++)
              buffer.push(
                ...h(k, 1),
                ...h(k + 1, 1),
                ...h(k, 0.821),
                ...h(k, 0.821),
                ...h(k + 1, 1),
                ...h(k + 1, 0.821),
              );
          }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(buffer, 3));
      g.computeVertexNormals();
      mesh('Grille screen', vinyl, g);
    }
    const emblem = grille(0.5, 0.581, 0.039);
    if (!preview) {
      const p = grille(0.843, 0.674, 0.014);
      strokeText('GTI', false, p[0] - 0.014, p[1], 0.034, ivory, p[2]);
    }
    volkswagen(false, emblem[0], emblem[1], 0.081);
    const y0 = cap(false, 0, 0.511)[1],
      y1 = cap(true, 0, 0.303)[1];
    plate(false, front - 0.011, y0);
    plate(true, rear + 0.005, y1);
    strokeText('GOLF GTI', false, front - 0.024, y0, 0.052, ink);
    strokeText('GOLF GTI', true, rear + 0.019, y1, 0.052, ink);
    const emblem2 = cap(true, 0, 0.749, 0.021);
    volkswagen(true, emblem2[0], emblem2[1], 0.076);
    for (const s of sides) {
      const optic = (u, v, d) => {
        const t = mix(0.436 + 0.066 * v, 0.936 + 0.075 * v - 0.058 * smooth((v - 0.77) / 0.23), u);
        const lo = 0.775 - 0.036 * sin(PI * u) + 0.045 * u ** 4;
        const hi = 0.981 + 0.007 * sin(PI * u) - 0.014 * u ** 4;
        return cap(false, s * t, mix(lo, hi, v), d);
      };
      patch('Smoke headlamp', ink, 32, 10, (u, v) => optic(u, v, 0.011));
      patch('Upper reflector', trim, 25, 7, (u, v) => optic(0.027 + u * 0.93, 0.421 + 0.506 * v, 0.015));
      edge(satin, (u) => optic(u, 1, 0.019), 29, 0.008);
      edge(silver, (u) => optic(u, 0.064, 0.019), 30, 0.005);
      edge(red, (u) => optic(u, 0.242, 0.027), 30, 0.009);
      if (face === 'twin' || face === 'round') {
        for (const t of face === 'round' ? [0.741] : [0.594, 0.781]) {
          projector(s, t, 0.876, 0.062, 0.058, false);
          edge(
            led,
            (u) => {
              const angle = PI * (0.943 + u * 1.113);
              return cap(
                false,
                s * (t + 0.078 * Math.sign(cos(angle)) * abs(cos(angle)) ** 0.63),
                0.889 + 0.064 * Math.sign(sin(angle)) * abs(sin(angle)) ** 0.72,
                0.034,
              );
            },
            24,
            0.005,
          );
        }
      } else if (face === 'slim') edge(led, (u) => optic(u, 0.521, 0.026), 24, 0.007);
      else
        patch('Lamp reflector', silver, 18, 6, (u, v) =>
          optic(0.131 + 0.739 * u, 0.449 + 0.369 * v, 0.022),
        );
      patch('Headlight cover', lens, 28, 9, (u, v) => optic(u, v, 0.039));
      const corner = (u, v, d) =>
        cap(false, s * mix(0.827 + 0.039 * v, 0.967 + 0.014 * v, u), 0.109 + 0.311 * v, d);
      patch('Side intake', black, 16, 8, (u, v) => corner(u, v, 0.011));
      for (const t of [0.236, 0.492, 0.751]) {
        edge(
          satin,
          (u) =>
            cap(
              false,
              s * mix(0.625 + 0.065 * t, 0.971, u),
              0.109 + 0.311 * t,
              0.008 + 0.007 * sin(u * PI),
            ),
          25,
          0.009,
        );
        edge(lamp, (u) => corner(0.653 + u * 0.223, t + 0.115, 0.017), 7, 0.009);
      }
      const tailLight = (u, v, d) =>
        cap(
          true,
          s * mix(0.386 + 0.074 * (2 * v - 1) ** 2, 1, u),
          mix(0.701 - 0.014 * u + 0.068 * (1 - u) ** 6, 0.865 + 0.068 * u - 0.019 * u ** 5, v),
          d,
        );
      patch('Tail light', garnet, 30, 9, (u, v) => tailLight(u, v, 0.01));
      patch('Clear lens', lamp, 20, 4, (u, v) => tailLight(0.119 + 0.793 * u, 0.329 + 0.171 * v, 0.015));
      edge(ruby, (u) => tailLight(0.066 + 0.921 * u, 0.729 + 0.079 * sin(u * PI), 0.022), 28, 0.006);
      edge(ruby, (v) => tailLight(0.094 + 0.179 * v, 0.157 + 0.608 * v, 0.024), 16, 0.006);
      edge(ruby, (v) => tailLight(0.44 + 0.108 * v, 0.145 + 0.625 * v, 0.024), 16, 0.006);
      edge(ruby, (u) => tailLight(0.057 + 0.911 * u, 0.126, 0.022), 26, 0.005);
      edge(garnet, (u) => tailLight(0.367, u, 0.023), 10, 0.008);
      patch('Tail light return', garnet, 15, 5, (u, v) =>
        side(s, Z - 0.135 * u, mix(0.687 + 0.077 * u, 0.915 - 0.101 * u, v), 0.008),
      );
      edge(ruby, (u) => side(s, Z - 0.131 * u, 0.852 - 0.053 * u, 0.012), 14, 0.009);
      edge(
        black,
        (u) => cap(true, s * (0.669 - 0.157 * smooth(u / 0.41)), 0.487 + 0.51 * (1 - u), 0.02),
        22,
        0.003,
      );
      edge(black, (u) => cap(true, s * 0.517 * u, 0.486, 0.014), 18, 0.003);
      edge(garnet, (u) => cap(true, s * mix(0.639, 0.966, u), 0.172 + 0.016 * u, 0.013), 18, 0.012);
      bar(
        'Tailpipe',
        metal,
        [rear - 0.237, 0.177, W * 0.628 * s],
        [rear - 0.035, 0.177, W * 0.628 * s],
        0.048,
      );
      pod('Outlet', black, [rear - 0.031, 0.177, W * 0.628 * s], [0.009, 0.042, 0.042]);
    }
    panel(true, vinyl, -0.735, 0.735, 0, 0.119, 0.012, 36, 6);
    panel(false, satin, -0.989, 0.989, 0.022, 0.071, 0.018, 50, 3);
    const spoiler = (u, v, d) => {
      const p = roof(0.963 + 0.037 * u, v * 0.972, d);
      return [p[0] + u * 0.142, p[1] + u * 0.003, p[2]];
    };
    patch('Roof spoiler', roofPaint, 12, 34, (u, v) => spoiler(u, v * 2 - 1, 0.006));
    patch('Spoiler edge', vinyl, 5, 34, (u, v) => spoiler(1, v * 2 - 1, -u * 0.041 + 0.007));
    patch('Spoiler underside', vinyl, 8, 34, (u, v) => spoiler(u, 2 * v - 1, -0.034));
    for (const s of sides) patch('Spoiler end', roofPaint, 8, 4, (u, v) => spoiler(u, s, 0.006 - v * 0.04));
    edge(garnet, (u) => spoiler(1, u - 0.5, -0.017), 25, 0.009);
    pod('Antenna', satin, roof(0.848, 0, 0.012), [0.054, 0.025, 0.021]);
    bar('Shark fin', satin, roof(0.846, 0, 0.013), roof(0.869, 0, 0.045), 0.014);
  }
}
