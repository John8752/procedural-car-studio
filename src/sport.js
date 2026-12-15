import { rearRadius } from './wheels.js';

// Two sports cars share the surface tessellator, with separate station maps,
// fender crowns, door sections, glass lines and front / rear treatments.
export function sportBody({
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
}) {
  const { sin, cos, PI, abs, max, min, pow, sqrt, exp } = Math;
  const { type, wheelbase, width, height: H, radius: r, style, stripe, kit, face } = config;
  const turbo = type === 'porsche',
    sport = kit === 'sport',
    trail = kit === 'trail';
  const W = width * 0.5,
    a = wheelbase * 0.5;
  const nose = -a - (turbo ? 1.028 : 0.958),
    tail = a + (turbo ? 1.056 : 0.952);
  Object.assign(car.userData, { front: nose, rear: tail });
  const front = nose + 0.14,
    rear = tail - 0.13;
  const ground = (turbo ? 0.144 : 0.138) + (trail ? 0.052 : sport ? 0 : 0.015);
  const rr = rearRadius(type, r);
  const clearance = trail ? 0.056 : sport ? 0.023 : 0.035;
  const arch = r + clearance, rearArch = rr + clearance;
  const archAt = (x) => x > 0 ? rearArch : arch;
  const radiusAt = (x) => x > 0 ? rr : r;
  const waist = min(H - 0.272, max(0.844 + (r - 0.34) * 0.65, r + arch + 0.085));
  const A = -a + (turbo ? 0.295 : 0.577),
    C = a + (turbo ? 0.481 : 0.477);
  const L = A + (turbo ? 0.723 : 0.732),
    R = C - (turbo ? 1.197 : 1.041);
  const B = turbo ? 0.473 : 0.758;
  // The crown of the front fenders, door scallop and haunches have independent
  // longitudinal profiles. Wheel openings trim the surfaces, never stretch them.
  const endX = (back, u) =>
    back
      ? rear - (turbo ? 0.246 : 0.216) * sin((u * PI) / 2) ** 5
      : front +
        (turbo ? 0.176 : 0.306) *
          ((turbo ? 0.26 : 0.48) * sin((u * PI) / 2) ** 2 + (turbo ? 0.74 : 0.52) * sin((u * PI) / 2) ** 8);
  const xf = endX(false, 1),
    xr = endX(true, 1);
  const center = (x) =>
    waist +
    0.014 -
    (turbo ? 0.283 : 0.184) * pow(max(0, (A - x) / (A - front)), turbo ? 1.57 : 2.25) +
    (turbo ? 0.047 : 0.066) * smooth((x - A) / (C - A)) +
    (turbo ? -0.06 * smooth((x - rear + 0.48) / 0.48) : 0.043 * bell((x - rear + 0.017) / 0.135));
  const flare = (x) => bell((x + a) / 0.592) + bell((x - a) / 0.632);
  const crown = (x) =>
    waist +
    0.012 +
    (turbo ? 0.02 : 0.028) * smooth((x - A) / (C - A)) +
    (turbo ? 0.054 : 0.04) * bell((x + a) / 0.493) +
    (turbo ? 0.051 : 0.065) * bell((x - a) / 0.589) -
    (turbo ? 0.349 : 0.20) * pow(max(0, (-x - a + 0.19) / (-front - a + 0.19)), turbo ? 3.28 : 2.09) -
    (turbo ? 0.104 * bell((x - headX + 0.076) / 0.196) : 0) -
    (turbo ? 0.097 : 0.122) * pow(max(0, (x - a) / (rear - a)), 2.72);
  const extent = (x) =>
    W -
    (turbo ? 0.057179 : 0.0663) +
    (turbo ? 0.054 : 0.061) * flare(x) -
    (turbo ? 0.033 : 0.005) * bell((x + a) / 0.72) -
    (turbo ? 0.015 : 0.046) * smooth((xf + 0.39 - x) / 0.39) -
    0.034 * smooth((x - xr + 0.37) / 0.37);
  // A little positive tumblehome at the belt, a highlight beneath it,
  // then a concave side flowing back out into the sill.
  const sideW = (x, y) => {
    const d = crown(x) - y,
      v = clamp(d / (crown(x) - ground));
    const archDist = Math.hypot(abs(x) - a, max(0, y - radiusAt(x))) - archAt(x);
    const inlet = turbo ? 0.032 * bell((x - a + 0.528 - 0.49 * (y - 0.63)) / 0.137)
      * bell((y - 0.646) / 0.159) : 0;
    const waistline = (turbo ? 0.002 : 0.004) * bell((d - 0.135) / 0.062);
    const scoop = (turbo ? 0.014 : 0.046) * bell((v - 0.65) / 0.28) * bell((x + 0.04) / 0.94);
    const kick = smooth((x - 0.126) / max(0.56, a - 0.28));
    const shoulder =
      (turbo ? 0.007 : 0.031) *
      bell((v - 0.79 + (turbo ? 0.04 : 0.475) * kick) / 0.105) *
      bell((x - 0.02) / 0.85);
    const lower = 0.057 * v ** 4 * smooth((abs(x) - a - 0.18) / 0.485);
    return (
      extent(x) -
      (turbo ? 0.105 - 0.085 * bell((x - headX) / 0.237) : 0.103) * exp(-max(0, d) * (turbo ? 15 : 21)) -
      0.022 * v * v +
      waistline -
      scoop - inlet -
      shoulder -
      lower +
      0.012 * bell((archDist - 0.023) / 0.044)
    );
  };
  const side = (s, x, y, offset = 0) => [x, y, s * (sideW(x, y) + offset)];
  const headX = front + 0.365, headY = waist - 0.122, headZ = 0.722 * W;
  const lensRun = 0.147, lensWidth = W * 0.132, lensRise = 0.115;
  const lean = -0.018, sweep = 0.024, flat = face === 'slim' ? 0.49 : 1;
  const det = lensRun * lensWidth + lean * sweep;
  const cover = turbo ? lens.clone() : null;
  windowMat.opacity = turbo ? 0.91 : 0.805;
  windowMat.color.set(turbo ? 0x07141c : 0x0d2537);
  windowMat.envMapIntensity = turbo ? 0.86 : 1.04;
  if (turbo) leather.color.set(0x551b19);
  if (turbo) {
    car.userData.headlamp = { x: headX, y: headY, z: headZ };
    cover.name = 'Headlamp crystal';
    cover.color.set(0x142436);
    cover.roughness = 0.053;
    cover.metalness = 0.16;
    cover.opacity = 0.163;
    cover.envMapIntensity = 1.7;
    cover.forceSinglePass = true;
    cover.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 V = normalize(vViewPosition);
        vec3 R = inverseTransformDirection(reflect(-V, normal), viewMatrix);
        float rim = pow(clamp(1.-abs(dot(V,normal)),0.,1.), 3.);
        float sky = smoothstep(.04,.085,R.y+.22*R.z)*(1.-smoothstep(.91,1.07,R.y));
        float strip = smoothstep(.48,.50,R.y+.21*R.z)*(1.-smoothstep(.71,.78,R.y+.21*R.z));
        float sun = pow(max(0.,dot(R,normalize(vec3(-.65,.71,.28)))),32.);
        outgoingLight *= .39;
        outgoingLight += vec3(.14,.207,.33)*sky + vec3(.07,.095,.14)*rim + vec3(.27,.38,.53)*strip + .53*sun;
        diffuseColor.a = clamp(.056 + .205*sky + .235*strip + .48*rim,.075,.74);
        #include <opaque_fragment>
      `);
    };
  }
  const top = (s, x, u, offset = 0, smoothLip = false) => {
    const c = center(x),
      v = crown(x),
      w = sideW(x, v);
    const f = sin((u * PI) / 2);
    const rise = smooth((f - (turbo ? 0.416 : 0.56)) / (turbo ? 0.584 : 0.44));
    const y =
      mix(c, v, rise) - (turbo ? 0 : 0.093 * f ** 2 * (1 - rise) * smooth((x - C) / 0.27)) +
      0.006 * sin(PI * f) ** 2 +
      (turbo ? 0.002 : 0.008) * bell((f - 0.631) / 0.094) * smooth((A - x) / 0.29);
    const z = w * f;
    if (!turbo || abs(x - headX) > 0.43) return [x, y + offset, s * z];
    // Invert the same two axes used by the lens. Recess the sheet metal inside
    // the rim, then roll it smoothly back out to the crown at the outer edge.
    const q = (lensRun * (z - headZ) + lean * (x - headX)) / det;
    const t = (lensWidth * (x - headX) - sweep * (z - headZ)) / det;
    const power = face === 'square' ? 3.33 : 2;
    const dist = (abs(q) ** power + abs(t / flat) ** power) ** (1 / power);
    const blend = (1 - smooth((dist - 1.001) / 0.659)) * smooth((1 - f) / 0.04)
      * smooth((x - endX(false, u)) / 0.068);
    const recess = smoothLip ? 0 : 0.154 * (1 - smooth((dist - 0.783) / 0.208));
    const socket = headY + lensRise * t - 0.005 * q - recess - 0.002 -
      0.031 * max(0, dist - 1) * smooth((q + 0.36) / 1.41);
    return [x, mix(y, socket, blend) + offset, s * z];
  };
  const archY = (x) => {
    const d = abs(abs(x) - a);
    const opening = archAt(x);
    return d < opening ? radiusAt(x) + sqrt(max(0, opening * opening - d * d)) : ground;
  };
  const wheel = makeWheel(r, style, type);
  const rearWheel = turbo ? makeWheel(rr, style, type, true) : wheel;
  for (const s of [1, -1]) {
    const xs = seq(preview ? 63 : 156, (t) => mix(xf, xr, t));
    for (const x0 of [-a, a]) {
      const arch = archAt(x0);
      xs.push(
        x0 - arch - 0.0003,
        x0 + arch + 0.0003,
        ...seq(preview ? 23 : 54, (t) => x0 + (arch - 0.000001) * cos(t * PI)),
      );
    }
    xs.sort((a, b) => a - b);
    const stations = xs.filter((x, i) => !i || x - xs[i - 1] > 0.0000003);
    const skin = stations.map((x) => {
      const end = archY(x),
        h = crown(x);
      return seq(preview ? 14 : 38, (t) => side(s, x, h - (h - end) * pow(t, 1.64)));
    });
    // Analytic normals prevent the arch sampling density showing up in the paint.
    const sidePanel = sheet('Bodyside', paint, skin);
    const normal = sidePanel.geometry.attributes.normal;
    if (!preview)
      for (const [i, [x, y]] of skin.flat().entries()) {
        const nx = (sideW(x - 0.0002, y) - sideW(x + 0.0002, y)) / 0.0004;
        const ny = (sideW(x, y - 0.0002) - sideW(x, y + 0.0002)) / 0.0004;
        const n = new T.Vector3(nx, ny, s).normalize().multiplyScalar(s);
        normal.setXYZ(i, n.x, n.y, n.z);
      }
    const deck = sheet(
      'Bonnet & deck',
      paint,
      seq(preview ? 61 : 165, (v) =>
        seq(preview ? 22 : 49, (u) => {
          const station = turbo ? v - (preview ? 0.39 : 0.6) * v * (1 - v) ** 2 : v;
          const x = mix(endX(false, u), endX(true, u), station);
          const p = top(s, x, u);
          // A recessed matte parcel shelf is visible through the tinted side windows.
          const drop =
            0.095 *
            smooth((x - A - 0.045) / 0.35) *
            smooth((C - x - 0.065) / 0.32) *
            smooth((0.748 - u) / 0.23);
          p[1] -= drop;
          return p;
        }),
      ),
    );
    if (turbo && !preview) {
      // The steep drop behind the seal is hidden. Do not average its normals
      // into the painted surround when a row straddles the seal.
      const { position: p, normal: n } = deck.geometry.attributes;
      const eps = 0.00025;
      const heightAt = (x, z) => {
        const u = 2 / PI * Math.asin(clamp(z / sideW(x, crown(x))));
        return top(s, x, u, 0, true)[1];
      };
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = abs(p.getZ(i));
        if (abs(x - headX) > 0.33 || abs(z - headZ) > 0.232) continue;
        const w = smooth((sideW(x, crown(x)) - z) / 0.025) *
          (1 - smooth((abs(x - headX) - 0.226) / 0.102)) *
          (1 - smooth((abs(z - headZ) - 0.182) / 0.047));
        const v = new T.Vector3(heightAt(x - eps, z) - heightAt(x + eps, z), 2 * eps,
          s * (heightAt(x, z - eps) - heightAt(x, z + eps))).normalize();
        v.multiplyScalar(s);
        v.lerp(new T.Vector3().fromBufferAttribute(n, i), 1 - w).normalize();
        n.setXYZ(i, v.x, v.y, v.z);
      }
    }
    for (const x0 of [-a, a]) {
      const arch = archAt(x0), radius = radiusAt(x0);
      const tire = (x0 > 0 ? rearWheel : wheel).clone();
      tire.name = x0 < 0 ? 'Front wheel' : 'Rear wheel';
      const inset = turbo ? (x0 < 0 ? 0.1585 : 0.15) * r / 0.345 : r * 0.33 + 0.011;
      tire.position.set(x0, radius, s * (W - inset));
      tire.rotation.y = s < 0 ? PI : 0;
      // On each side, mount the fixed caliper towards the cabin.
      tire.getObjectByName('Brake caliper').rotation.z = x0 * s < 0 ? PI : 0;
      car.add(tire);
      const arc = [
        [x0 + arch, ground],
        ...seq(56, (t) => [x0 + arch * cos(PI * t), radius + arch * sin(PI * t)]),
        [x0 - arch, ground],
      ];
      sheet(
        'Fender return',
        paint,
        arc.map(([x, y]) => [side(s, x, y, 0.0005), side(s, x, y, -0.023)]),
      );
      sheet(
        'Fender liner',
        black,
        arc.map(([x, y]) => [side(s, x, y, -0.022), [x, y, s * (W - 0.32)], [x, ground, s * (W - 0.32)]]),
      );
      if (trail)
        line(
          'Wheel molding',
          satin,
          arc.map(([x, y]) => side(s, x, y, 0.005)),
          0.023,
        );
    }
    const span = a - rearArch;
    patch('Rocker panel', sport ? trim : satin, 42, 6, (u, v) => {
      const x = mix(-span, span, u),
        y = ground + (0.055 + 0.058 * u ** 6) * v;
      return side(s, x, y, 0.004 + 0.019 * sin(PI * v) + 0.017 * (1 - v));
    });
    // Finish the lower edge of the door and return it towards the handle.
    line('Sill joint', black, seq(32, (u) => {
      const x = mix(max(-a + arch + 0.05, A + 0.045), B - (turbo ? 0.38 : 0.247), u);
      return side(s, x, ground + 0.083, 0.002);
    }), 0.002);
    if (stripe) {
      patch('Coach stripe', satin, 58, 4, (u, v) => {
        const x = mix(-span, span, u);
        return side(s, x, ground + 0.095 + 0.077 * u ** 4 + 0.039 * v, 0.003);
      });
    }
    line(
      'Bonnet seam',
      black,
      seq(52, (t) => {
        const u = mix(turbo ? 0.327 : 0.625, turbo ? 0.479 : 0.911, t);
        return top(s, mix(endX(false, u), A + 0.014, t), u, 0.0006);
      }),
      0.0022,
    );
  }
  box(
    'Underbody',
    black,
    [(rear + front) / 2, ground + 0.066, 0],
    [rear - front - 0.25, 0.135, width - 0.51],
    0.05,
  );

  // Canopy. X runs from cowl to tail. The side window's upper edge follows
  // the roof arc, so changing height does not disconnect the glazing.
  const baseY = (x) => waist + 0.009 + (turbo ? 0.047 : 0.04) * smooth((x - A) / (C - A));
  function arcHeight(x) {
    const z = (x - L) / (R - L);
    const lift = min(0.05, (R - L) * 0.046);
    const slope = (4 * lift) / (R - L);
    const deck = H + (turbo ? 0 : 0.008196) - lift + 4 * lift * z * (1 - z);
    if (x < L) {
      const t = clamp((x - A) / (L - A));
      const height = H + (turbo ? 0 : 0.008196) - lift - waist - 0.018;
      const ease = min(1, (slope * (L - A)) / height);
      return waist + 0.018 + height * mix(1 - (1 - t) ** 1.46, t, ease);
    }
    if (x > R) {
      const t = clamp((C - x) / (C - R));
      const height = H + (turbo ? 0 : 0.008196) - lift - waist - 0.093;
      const ease = min(1, (slope * (C - R)) / height);
      return waist + 0.093 + height * mix(1 - (1 - t) ** (turbo ? 1.53 : 1.34), t, ease);
    }
    return deck;
  }
  // Collapse each post onto the same belt seam at the ends of the glass.
  const beltY = (x) => mix(crown(x), baseY(x), smooth((x - A) / 0.24) * smooth((C - x) / 0.31));
  const capY = (x) => {
    const edge = smooth((x - A) / 0.24) * smooth((C - x) / 0.32);
    const y = arcHeight(x) - (turbo ? 0.053 : 0.048) - 0.009 * smooth((x - L) / (R - L));
    return max(beltY(x), mix(beltY(x), y, 1 - (1 - edge) ** 3));
  };
  const glassW = (x, y) =>
    W -
    (turbo ? 0.144 : 0.129) -
    (turbo ? 0.185 : 0.163) * clamp((y - baseY(x)) / max(0.16, H - baseY(x))) ** 1.36 -
    0.037 * pow((x - (A + C) / 2) / ((C - A) / 2), 2);
  const roofAt = (s, x, v, dy = 0) => {
    const y = capY(x);
    const dx =
      x < L ? (turbo ? -0.13 : -0.19) * pow((L - x) / (L - A), 1.3) : x > R ? 0.14 * pow((x - R) / (C - R), 1.3) : 0;
    const px = x + dx * (1 - v * v);
    const z = glassW(x, y) * v;
    let py = mix(arcHeight(x), y, v ** 2.75) + dy;
    if (!turbo)
      py -= 0.025 * bell(v / 0.293) * smooth((x - L + 0.14) / 0.28) * smooth((R + 0.24 - x) / 0.35);
    // Land the curved edge of each screen on the bonnet or deck.
    const end = min(x - A, C - x);
    if (end < 0.145) {
      const u = 2 / PI * Math.asin(clamp(z / sideW(px, crown(px))));
      py = mix(top(s, px, u)[1] + 0.002, py, smooth(end / 0.145));
    }
    return [px, py, s * z];
  };
  const roofStart = L - 0.11,
    roofEnd = R + (turbo ? 0.059 : 0.119);
  for (const s of [-1, 1]) {
    // A separate mask for each opening makes the painted rear quarters
    // grow inboard towards the lower screen corners, especially on the Supra.
    const limit = (x) => {
      if (x < roofStart + 0.0001) return 0.962 - 0.022 * smooth((x - A) / (roofStart - A));
      const u = clamp((x - roofEnd) / (C - roofEnd));
      return (turbo ? 0.825 : 0.868) - (turbo ? 0.155 : 0.345) * smooth(u)
        - (turbo ? 0.029 : 0.053) * (2 * u - 1) ** 10;
    };
    patch('Roof', roofPaint, 36, 23, (u, v) => roofAt(s, mix(roofStart, roofEnd, u), v));
    for (const [name, p, q] of [['Windscreen', A, roofStart], ['Rear glass', roofEnd, C]]) {
      const border = (x) => x === roofStart ? 0.94 : limit(x);
      patch(name, windowMat, 36, 19, (u, v) => {
        const x = mix(p, q, u);
        return roofAt(s, x, v * border(x));
      });
      patch('Screen pillar', paint, 36, 7, (u, v) => {
        const x = mix(p, q, u);
        return roofAt(s, x, mix(border(x), 1, v));
      });
      for (const x of [p, q]) line('Glazing edge', satin,
        seq(22, (v) => roofAt(s, x, v * border(x))), 0.007);
      line('Glass reveal', black, seq(36, (u) => {
        const x = mix(p, q, u);
        return roofAt(s, x, border(x), 0.001);
      }), 0.007);
    }
    const panel = (x, f, out = 0) => {
      const y = mix(beltY(x), capY(x), f);
      return [x, y, s * (glassW(x, y) + out)];
    };
    const start = A + (turbo ? 0.235 : 0.226),
      end = C - (turbo ? 0.534 : 0.636);
    const pane = (x, v, out = 0) => {
      const upper = capY(x) - (turbo ? 0.04 : 0.035);
      const lower = beltY(x) + 0.015 + (turbo ? 0.045 : 0.122) * smooth((x - B) / max(0.1, end - B));
      const edge = smooth((x - start) / 0.14) * smooth((end - x) / (turbo ? 0.19 : 0.135));
      const t = 0.5 + (v - 0.5) * sqrt(edge);
      const y = mix(lower, max(lower, upper), t);
      return [x, y, s * (glassW(x, y) + out)];
    };
    // Surrounds use shaped surfaces, leaving an opening for the interior.
    patch('Front post', paint, 12, 12, (u, v) => panel(mix(A, start, u), v));
    patch('C pillar', paint, 22, 18, (u, v) => panel(mix(end, C, u), v));
    for (const f of [0, 1]) {
      patch('Side rail', paint, 88, 6, (u, v) => {
        const x = mix(start, end, u),
          p = pane(x, f),
          q = panel(x, f);
        return [x, mix(p[1], q[1], v), mix(p[2], q[2], v) + s * 0.01 * sin(v * PI)];
      });
      line(
        'Window gasket',
        satin,
        seq(68, (t) => pane(mix(start, end, t), f, 0.002)),
        0.012,
      );
      if (!sport)
        line(
          'Satin window trim',
          metal,
          seq(68, (t) => pane(mix(start, end, t), f, 0.013)),
          0.0036,
        );
    }
    patch('Side glass', windowMat, 86, 14, (u, v) => pane(mix(start, end, u), v));
    for (const x of [B]) {
      if (x > end - 0.052) continue;
      patch('Glass divider', satin, 6, 14, (u, v) =>
        pane(x + (turbo ? 0.067 : 0.023) * (u - 0.5) + (turbo ? 0.103 : 0.06) * v, v, 0.004),
      );
    }
    line(
      'Cant rail',
      paint,
      seq(75, (t) => {
        const p = roofAt(s, mix(A, C, t), 1);
        p[1] -= 0.006;
        return p;
      }),
      0.012,
    );
    // Close the belt to the sheet metal below the window.
    patch('Beltline', paint, 106, 9, (u, v) => {
      const x = mix(A, C, u),
        p = panel(x, 0),
        t = top(s, x, 1);
      return [x, mix(p[1], t[1], v) + 0.007 * sin(v * PI), mix(p[2], t[2], v)];
    });
    const shut = [max(-a + arch + 0.05, A + 0.045), B - (turbo ? 0.38 : 0.247)];
    for (const [i, x] of shut.entries()) {
      const startX = i === 0 ? A + 0.155 : B;
      const points = seq(32, (t) => {
        const px =
          i === 1 && !turbo
            ? mix(x, startX, smooth(t)) + 0.072 * sin(PI * t) ** 1.3
            : i === 1 ? mix(x, startX, 1 - (1 - t ** 0.49) ** 1.84) + 0.039 * sin(PI * t)
            : mix(x, startX, smooth((t - 0.72) / 0.28));
        const y = mix(ground + 0.083, crown(px), t);
        return side(s, px, y, 0.001);
      });
      points.push([startX, baseY(startX) + 0.01, s * glassW(startX, baseY(startX))]);
      line('Panel gap', black, points, 0.00265);
      if (i) {
        const hx = startX - (turbo ? 0.129 : 0.15),
          hy = crown(hx) - 0.115;
        pod('Handle recess', satin, side(s, hx, hy, 0.002), [0.096, 0.019, 0.012]);
        pod('Flush handle', paint, side(s, hx, hy, 0.009), [0.086, 0.011, 0.009]);
      }
    }
    if (turbo) {
      if (s === -1)
        line(
          'Fuel door',
          trim,
          seq(50, (u) => {
            const x = -a + 0.319 + 0.082 * cos(2 * PI * u);
            return top(s, x, 0.755 + 0.103 * sin(2 * PI * u), 0.002);
          }).slice(0, -1),
          0.0022,
          true,
        );
      const marker = (u, v, lift = 0) => {
        const x = xf + 0.001 + u * min(0.248, -a - arch - xf + 0.015);
        return side(s, x, r + 0.248 + 0.023 * u + v * 0.011 * sin(PI * u) ** 0.48, 0.003 + lift);
      };
      patch('Side marker frame', satin, 20, 4, (u, v) => marker(u, 2 * v - 1));
      patch('Side marker', metal, 16, 3, (u, v) => marker(0.09 + 0.81 * u, v - 0.5, 0.002));
      // A rolled cutline trails off the rear of the door into the quarter.
      const slot = (u, v, lift = 0) => {
        const x = mix(a - 0.521, a - 0.357, u) - 0.129 * (1 - v);
        const y = ground + 0.409 + 0.267 * v - 0.017 * u + 0.022 * v * u;
        return side(s, x, y, 0.005 + lift);
      };
      const aperture = (u, v, depth = 0) => {
        const w =
          (0.52 + 0.48 * smooth(v / 0.86)) * sqrt(smooth(v / 0.143) * (1 - smooth((v - 0.856) / 0.144)));
        return slot(0.41 + (u - 0.41) * w, v, depth);
      };
      patch('Side scoop', black, 16, 28, (u, v) => aperture(u, v));
      patch('Intake fairing', paint, 6, 28, (u, v) => {
        const p = aperture(1, v),
          x = p[0] + u * 0.18;
        return side(s, x, p[1], 0.003 + 0.022 * sin(PI * v) ** 0.55 * (1 - u) ** 2);
      });
      line(
        'Air guide',
        trim,
        seq(30, (v) => aperture(0.742, v, 0.006)),
        0.004,
      );
      line(
        'Air guide',
        trim,
        seq(30, (v) => aperture(0.453, v, 0.005)),
        0.004,
      );
    }
    const mx = A + (turbo ? 0.43 : 0.521),
      my = baseY(mx) + (turbo ? 0.075 : 0.067);
    // Section loft. The inner wall is tall and the lower edge turns up towards the tip.
    const mirror = (u, v, d = 0) => {
      const tip = 1 - (1 - u) ** 4;
      const bow = 1 - (2 * u - 1) ** 2;
      const h = (turbo ? 0.07 : 0.064) * (0.92 + 0.14 * bow - 0.24 * u);
      return [mx - 0.019 + 0.047 * u + d, my + (turbo ? -0.018 : 0.008) +
        0.019 * u + v * h, s * (W + (turbo ? -0.036 : -0.011) +
          (turbo ? 0.183 : 0.197) * u + (v < 0 ? 0.009 : -0.006) * tip * v * v)];
    };
    bar('Mirror stalk', satin, [mx + 0.036, my - 0.107, s * (W - 0.116)], mirror(0.21, -0.74), 0.021);
    bar('Mirror mount', satin, [mx + 0.065, my - 0.101, s * (W - 0.085)], mirror(0.35, -0.78), 0.024);
    const loop = (t, scale, depth) => {
      const e = (x) => Math.sign(x) * abs(x) ** 0.51;
      const ang = t * PI * 2;
      return mirror(0.5 + 0.5 * scale * e(cos(ang)), scale * e(sin(ang)), depth);
    };
    const cap = (name, m, rings) =>
      sheet(name, m, seq(preview ? 14 : 36, (t) => rings.map(([scale, depth]) => loop(t, scale, depth))));
    cap('Mirror base', satin, [[1.008,0.039],[1,0.058],[0.932,0.061],[0.9,0.057]]);
    cap('Mirror glass', metal, [[0.904,0.056],[0.65,0.06],[0,0.061]]);
    cap('Mirror shell', turbo ? paint : trim, [[1.006,0.04],[1,0.004],[0.936,-0.031],
      [0.803,-0.051],[0.605,-0.062],[0.319,-0.07],[0,-0.073]]);
    const seam = (u, dy, depth) => {
      const a = 2 * u - 1;
      return mirror(u, -0.36 + dy, -0.07 * sqrt(max(0,1 - a * a)) + depth);
    };
    patch('Mirror undercut', satin, 26, 4, (u, v) =>
      seam(0.038 + 0.93 * u, -0.456 * v, -0.007 + 0.023 * v * v));
    line('Mirror indicator', metal, seq(18, (u) => seam(0.07 + 0.844 * u, 0, -0.009)), 0.0036);
    // Interior reduced to silhouettes and highlights that are visible through glass.
    const seatX = min(0.254, B - 0.086),
      h = min(H - 0.237, waist + 0.463);
    const seatBottom = waist - 0.046;
    box(
      'Seat back',
      leather,
      [seatX, (h + seatBottom) / 2, s * 0.365],
      [0.195, h - seatBottom, 0.441],
      0.091,
    ).rotation.z = -0.16;
    box(
      'Headrest',
      leather,
      [seatX + 0.039, h + 0.017, s * 0.365],
      [0.153, 0.201, 0.237],
      0.062,
    ).rotation.z = -0.105;
    box('Seat bolster', satin, [seatX - 0.062, h - 0.195, s * 0.54], [0.154, 0.31, 0.093], 0.042);
    if (trail && R - L > 0.42) {
      line(
        'Roof rail',
        trim,
        seq(34, (t) => roofAt(s, mix(L, R, t), 0.805, 0.03 * sin(PI * t))),
        0.017,
      );
    }
  }
  box(
    'Cabin liner',
    black,
    [(A + C) / 2 + 0.023, waist + 0.005, 0],
    [C - A - 0.363, 0.102, width - 0.411],
    0.045,
  );
  box('Dashboard', black, [A + 0.233, waist - 0.014, 0], [0.45, 0.125, width - 0.485], 0.061);
  const steering = mesh('Steering wheel', satin, new T.TorusGeometry(0.163, 0.017, 10, 44));
  steering.position.set(A + 0.472, Math.min(waist + 0.038, arcHeight(A + 0.39) - 0.195), 0.364);
  steering.rotation.y = PI / 2;
  steering.rotation.x = 0.32;
  if (turbo) {
    // Vents and a raised, cambered wing over the 992's rear engine.
    const wing = (u, v, t = 0) => [
      rear - 0.209 + 0.247 * v - 0.113 * u * u,
      waist + 0.096 + 0.024 * v - 0.025 * u * u + t,
      u * W * 0.753,
    ];
    const lid = (u, v) => [
      rear - 0.357 + 0.25 * v - 0.036 * u * u,
      waist + 0.076 - 0.019 * v - 0.014 * u * u,
      u * W * 0.599,
    ];
    patch('Engine cover', satin, 46, 10, (u, v) => lid(2 * u - 1, v));
    patch('Spoiler base', paint, 46, 9, (u, v) => {
      const f = 2 * u - 1;
      const p = wing(f, 0.16 + 0.65 * v, -0.018);
      return [p[0], p[1] - 0.043 * (1 - v) - 0.035 * f ** 6, p[2] * 0.96];
    });
    // A painted spoiler pedestal flares towards the deck.
    patch('Wing pedestal', paint, 42, 9, (u, v) => {
      const w = 2 * u - 1;
      return [rear + 0.037 - 0.111 * w ** 2 - 0.051 * v + 0.022 * cos(v * PI),
        waist - 0.03 + 0.145 * v - 0.016 * w * w, W * w * (0.566 - 0.084 * v)];
    });
    for (let i = -16; i <= 16; i++)
      line(
        'Engine cooling fin',
        trim,
        seq(8, (v) => lid(i / 17, v)),
        0.0066,
      );
    for (const t of [0, 0.023]) patch('Turbo wing', paint, 50, 11, (u, v) => wing(2 * u - 1, v, t));
    for (const j of [0, 1]) {
      patch('Spoiler edge', paint, 46, 3, (u, v) => wing(2 * u - 1, j, 0.023 * v));
      patch('Wing end', paint, 10, 3, (u, v) => wing(j * 2 - 1, u, 0.023 * v));
      box(
        'Wing mount',
        paint,
        [rear - 0.127, waist + 0.057, (j * 2 - 1) * 0.391],
        [0.157, 0.053, 0.064],
        0.023,
      );
    }
    line(
      'Wing stop lamp',
      ruby,
      seq(20, (u) => wing(0.69 * (u - 0.5), 1, 0.011)),
      0.0054,
    );
  } else {
    for (const s of [-1, 1]) {
      patch('Bonnet outlet', satin, 16, 5, (u, v) => {
        const x = -a + 0.302 + 0.195 * u + 0.031 * v;
        return side(s, x, crown(x) - 0.026 - 0.099 * u ** 1.5 - 0.025 * sin(PI * u) * v, 0.003);
      });
      patch('Door scallop', satin, 39, 4, (t, u) => {
        const x = mix(-0.104, B + 0.066, t);
        const width = 0.011 * sin(PI * t) ** 0.6 * smooth(t / 0.78);
        return side(s, x, ground + 0.217 + 0.429 * t ** 3.45 + width * (u - 0.5), 0.002);
      });
    }
  }
  const ductLiner = turbo ? null : material('Duct liner', 0x24272c, 0.54, 0.26, { emissive: 0x111216 });
  // Fascia coordinates follow the rounded nose all the way into the fenders.
  for (const back of [false, true]) {
    const d = back ? 1 : -1;
    for (const s of [-1, 1]) {
      function fascia(u, v, out = 0) {
        const k = (2 * Math.asin(clamp(u))) / PI;
        const x = endX(back, k),
          t = top(s, x, k),
          y =
            mix(ground, t[1], v) +
            (turbo && !back
              ? (0.54 - t[1]) * v * (1 - smooth((v - 0.65) / 0.35)) * smooth((1 - u) / 0.096)
              : 0);
        const edge = back ? xr : xf,
          edgeH = crown(edge);
        const dz = sideW(edge, mix(ground, edgeH, v)) - sideW(edge, edgeH);
        const z = t[2] + s * (u * dz + 0.802 * (1 - u) * u ** 5 * (1 - v ** 6));
        const sculpt = turbo
          ? back
            ? -0.033 * bell((v - 0.45) / 0.131)
            : 0.018 * bell((v - 0.57) / 0.091) -
              0.048 * bell((v - 0.309) / 0.143) * bell((u - 0.714) / 0.207)
          : back
            ? -0.021 * bell((v - 0.36) / 0.21)
              : 0.026 * bell((v - 0.092 - 0.421 * smooth((u - 0.774) / 0.197)) / 0.096) * smooth(u / 0.38) -
                0.074 * bell((u - 0.576) / 0.23) * bell((v - 0.348) / 0.181) -
                0.063 * bell(u / 0.247) * bell((v - 0.312) / 0.218) +
                0.032 * bell((u - 0.369 + 0.138 * v) / 0.046) * bell((v - 0.31) / 0.241) +
                0.021 * bell((u - 0.847 + 0.24 * v) / 0.064) * bell((v - 0.378) / 0.233);
        const pocket = back
          ? (turbo ? 0.021 : 0.028) * (1 - smooth((u - (turbo ? 0.441 : 0.208)) / 0.095)) *
            (1 - smooth((abs(y - ground - (turbo ? 0.398 : 0.425)) - 0.083) / 0.033))
          : 0;
        const roll = back
          ? (turbo ? 0.028 : 0.011) * bell((v - 0.765) / 0.081) - 0.014 * bell((v - 0.86) / 0.06)
          : 0;
        const round =
          ((back ? 0.105 : 0.094) * pow(max(0, sin(PI * v)), 0.59) + 0.019 * bell((v - 0.34) / 0.192) + sculpt - pocket + roll) *
          (1 - u ** 5);
        return [x + d * (round + out), y, z];
      }
      const bumper = patch('Bumper', paint, 88, 52, (u, v) => fascia(sin((u * PI) / 2), v));
      const g = bumper.geometry.attributes;
      const edge = back ? xr : xf;
      for (let i = 0; i < g.normal.count; i++) {
        const u = sin((Math.floor(i / 53) * PI) / 176);
        if (u < 0.847) continue;
        const y = g.position.getY(i);
        const nx = (sideW(edge - 0.0002, y) - sideW(edge + 0.0002, y)) / 0.0004;
        const ny = (sideW(edge, y - 0.0002) - sideW(edge, y + 0.0002)) / 0.0004;
        const n = new T.Vector3(nx, ny, s).normalize().multiplyScalar(s * d);
        n.lerp(
          new T.Vector3().fromBufferAttribute(g.normal, i),
          1 - smooth((u - 0.846) / 0.154),
        ).normalize();
        g.normal.setXYZ(i, n.x, n.y, n.z);
      }
      const ribbon = (name, m, lo, hi, lower, upper, out = 0) => {
        patch(name, m, 42, 8, (t, f) => {
          const u = mix(lo, hi, t);
          return fascia(u, mix(lower(t), upper(t), f), out + 0.0015 * sin(PI * f));
        });
      };
      const blade = (name, m, lo, hi, fn, lift = 0.01, thick = 0.005) => {
        line(
          name,
          m,
          seq(34, (t) => fascia(mix(lo, hi, t), fn(t), lift)),
          thick,
        );
      };
      // Dark openings with a rolled surround and recessed slats.
      function intake(x1, x2, x3, x4, y1, y2) {
        const sideInlet = !turbo && !back && x1 > 0;
        const point = (u, v, depth = 0) => {
          const round = !turbo && !back
            ? (sideInlet ? 0.048 : 0.014) * (1 - sqrt(max(0, 1 - (2 * v - 1) ** 10)))
            : 0.033 * (1 - Math.pow(sin(PI * v), 0.35));
          const x = mix(mix(x1, x3, v) + round, mix(x2, x4, v) - round, u);
          const lift = sideInlet
            ? 0.016 * u * v - 0.068 * smooth((u - 0.765) / 0.235) * (1 - v)
            : turbo && !back && x1 > 0 ? 0.109 * (smooth(u) - 0.582) * v : 0;
          return fascia(x, mix(y1, y2, v) + lift, depth);
        };
        patch('Air intake', black, 35, 18, (u, v) => point(u, v, 0.006));
        if (sideInlet) {
          if (preview) {
            // Back the acute outer corner even when the mesh is decimated.
            sheet('Duct floor', black, seq(8, (t) =>
              [0.005, 0.116, 0.226].map((v) => point(0.722 + 0.273 * t, v, 0.016))));
          }
          // The outer brake duct runs down to the splitter. The inner sill
          // stops short of it, exposing the painted lower return.
          const shroud = (t, v, out) =>
            point(mix(0.033 + 0.147 * (1 - v) ** 2, 0.971, t), 0.462 + 0.495 * v, out);
          patch('Cooling shroud', ductLiner, 26, 7, (t, v) => shroud(t, v, 0.018));
          patch('Shroud bevel', lamp, 20, 3, (t, v) => shroud(t, 0.056 * v, 0.021 + 0.005 * v));
          if (!preview) {
            for (let k = 1; k < 5; k++)
              patch('Shroud ridge', satin, 14, 2, (t, f) =>
                shroud(0.023 + 0.963 * t, 0.19 * k + 0.048 * f, 0.02));
          }
          patch('Sill return', paint, 28, 4, (t, v) =>
            point(0.901 * t, -0.027 + (0.159 - 0.134 * t ** 5) * v, 0.025 + 0.006 * v));
        }
        for (const j of [0, 1]) {
          if (j || x1 > 0)
            line(
              'Duct edge',
              satin,
              seq(20, (v) => point(j, v, 0.009)),
              0.009,
            );
          line(
            'Duct lip',
            satin,
            seq(24, (u) => point(u, j, 0.01)),
            0.009,
          );
        }
        if (!back) {
          // Rolled entrance to a deep opening, attached to the curved fascia.
          for (const j of [0, 1]) {
            const rim = (v) => 0.009 + (turbo ? 0.015 : 0.025) * sin(PI * v) ** 0.75;
            if (j || x1 > 0) patch('Inlet wall', trim, 18, 3, (v, t) =>
              point(mix(j, 0.5, 0.078 * t), v, mix(rim(v), 0.007, t)));
            patch('Inlet shelf', satin, 20, 3, (u, t) =>
              point(u, mix(j, 0.5, 0.136 * t), mix(rim(u), 0.007, t)));
          }
        }
        if (!turbo && !preview) {
          // Staggered slanted ribs, joined in a single indexed mesh.
          const points = [],
            indices = [];
          const cols = x2 - x1 > 0.41 ? 19 : 15;
          for (let i = 0; i < cols; i++)
            for (let j = 0; j < 11; j++) {
              const base = points.length / 3;
              for (let k = 0; k < 2; k++)
                for (let h = 0; h < 2; h++)
                  points.push(
                    ...point((i + 0.22 + 0.1 * h + 0.43 * ((j + k) % 2)) / cols, (j + k) / 11, 0.009),
                  );
              indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
            }
          const lattice = new T.BufferGeometry();
          lattice.setAttribute('position', new T.Float32BufferAttribute(points, 3));
          lattice.setIndex(indices);
          lattice.computeVertexNormals();
            mesh('Grille lattice', back ? satin : ductLiner, lattice);
        }
        for (let i = 1; i < (sideInlet ? 4 : 7); i++)
          line(
            'Vane',
            turbo ? trim : satin,
            seq(16, (u) => point(u, i / 7, 0.011)),
            0.004,
          );
      }
      ribbon(
        'Diffuser',
        satin,
        0,
        1,
        (t) => 0.001,
        (t) => 0.079 + 0.016 * sin(t * PI),
        0.008,
      );
      blade('Chin', trim, 0, 1, (t) => 0.026 + 0.022 * t, 0.004, 0.012);
      patch('Apron', satin, 22, 4, (u, v) => {
        const x = mix(edge, d * (a + archAt(d)), u);
        return side(s, x, ground + (0.048 - 0.016 * u) * v, 0.005 + 0.009 * (1 - v));
      });
      if (!back && sport) {
        // Wrap the front splitter back to the leading edge of the tyre.
        sheet('Splitter', trim, [
          ...seq(34, (t) => {
            const p = fascia(t, 0.012);
            return [
              [p[0] - 0.023, p[1] - 0.003, p[2] + s * 0.018 * t],
              [p[0] + 0.046, p[1], p[2] - s * 0.024 * t],
            ];
          }),
          ...seq(12, (t) => {
            const x = mix(edge - 0.004, -a - arch, t);
            return [side(s, x, ground - 0.001, 0.018), side(s, x, ground + 0.003, -0.058)];
          }),
        ]);
      }
      if (!back) {
        if (turbo) {
          // The side mouths wrap into the corners. Each sits under one
          // long bridge that also supports the plate at the car centre.
          const edgeAt = (u, v, depth) => {
            const outer = 0.939 - 0.038 * v - 0.051 * v ** 10;
            const inner = 0.439 - 0.057 * v - 0.046 * smooth((v - 0.63) / 0.29)
              + 0.041 * (1 - v) ** 11;
            const x = mix(inner, outer, u);
            const y = mix(0.245 + 0.05 * u - 0.057 * u ** 8,
              0.728 + 0.127 * smooth(u) - 0.013 * u ** 8, v);
            return fascia(x, y, depth);
          };
          const throat = (u, v, h) => fascia(u * (0.384 - 0.018 * v), 0.134 + 0.409 * v, h);
          patch('Air intake', black, 28, 12, (u, v) => throat(u, v, 0.004));
          patch('Air intake', black, 30, 18, (u, v) => edgeAt(u, v, 0.006));
          for (const end of [0, 1]) {
            patch('Duct edge', end ? satin : trim, 20, 3, (v, k) =>
              edgeAt(mix(end, 0.5, k * (end ? 0.16 : 0.076)), v, mix(0.027, 0.007, k)));
            patch('Duct lip', satin, 25, 4, (u, k) =>
              edgeAt(u, mix(end, 0.5, k * 0.125), mix(0.018, 0.007, k)));
          }
          patch('Intake bridge', satin, 39, 4, (u, v) =>
            fascia(0.853 * u, 0.501 + 0.118 * v + 0.091 * smooth(u), 0.018 + 0.006 * sin(v * PI)));
          patch('Inlet wall', trim, 10, 4, (v, t) => throat(0.779 + 0.219 * t, v, 0.008 + 0.019 * t));
          patch('Inlet shelf', satin, 21, 4, (u, v) => throat(u, v * 0.164, 0.018 - v * 0.012));
          // Blades carry a bevel facing the sky and a dark downturned face.
          for (const h of [0.137, 0.299, 0.461, 0.623]) {
            sheet('Vane', trim, seq(preview ? 7 : 19, (u) =>
              [[-0.048,0.011],[0.005,0.023],[0.016,0.021],[0.018,0.008]].map(
                ([y,d]) => edgeAt(0.019 + u * 0.916, h + y, d))));
          }
          if (!preview) for (let i = 1; i < 7; i++)
            patch('Radiator core', satin, 10, 1, (u, k) =>
              throat(0.083 + 0.724 * u, (i + 0.134 * k) / 7, 0.006));
          for (const u of [0.29, 0.645]) patch('Air guide', satin, 10, 3, (v, t) =>
            edgeAt(u + 0.024 * t, 0.009 + 0.689 * v, 0.012 + 0.004 * sin(t * PI)));
          blade('Bumper marker', metal, 0.545, 0.86, (t) => 0.654 + 0.071 * t, 0.026, 0.006);
          blade('Strip lamp', led, 0.55, 0.861, (t) => 0.601 + 0.066 * t, 0.026, 0.004);
          ribbon('Front spoiler', satin, 0, 1, () => 0.011, (t) => 0.122 + 0.039 * t, 0.019);
          blade('Splitter bead', trim, 0, 1, (t) => 0.12 + 0.039 * t, 0.021, 0.006);
          // Thin stamped seam between headlamp and bumper, swept up to the marker.
          line('Fender joint', satin, seq(40, (u) => {
            const x = 0.49 + 0.51 * u;
            const expected = center(front) + 0.018 + 0.025 * u ** 5;
            const k = 2 / PI * Math.asin(x);
            const topY = top(s, endX(false, k), k)[1];
            const v = 1 - max(0, topY - expected) / max(0.13, topY - ground);
            return fascia(x, min(0.999, v), 0.001);
          }), 0.0016);
          // Face the projectors down the road. Only the cover follows the raked wing.
          const optic = (u, v, h = 0) => {
            const x = headX + lensRun * v + sweep * u, z = headZ + lensWidth * u - lean * v;
            return [x - h * 0.624, headY + lensRise * v - 0.005 * u + h * 0.747, s * (z + h * 0.224)];
          };
          const at = (t, r, h) => {
            const power = face === 'square' ? 0.6 : 1;
            const edge = (x) => Math.sign(x) * abs(x) ** power;
            return optic(edge(cos(2 * PI * t)) * r, edge(sin(2 * PI * t)) * r * flat, h);
          };
          const shell = (name, m, bands, segments = 60) =>
            sheet(name, m, seq(preview ? 24 : segments, (t) => bands.map(([r, h]) => at(t, r, h))));
          shell('Fender lip', paint, [[1.05, -0.003], [1.028, 0.0005], [1.018, 0.0015], [1.002, 0.001]]);
          shell('Lamp gasket', black, [[1.013, 0], [1, 0.005], [0.95, 0.009], [0.926, 0.005]]);
          shell('Lamp rim', metal, [[0.951, 0.009], [0.94, 0.011], [0.927, 0.01]]);
          shell('Headlamp bowl', black, [[0.936, 0.009], [0.899, 0.003], [0.868, -0.009],
            [0.742, -0.034], [0.56, -0.045], [0, -0.056]]);
          if (!preview) {
            shell('Optical lining', satin, [[0.903, 0.004], [0.879, 0.001], [0.846, -0.009], [0.823, -0.017]]);
            shell('Optical bead', metal, [[0.861, -0.004], [0.85, -0.005]]);
          }
          const module = (u, v, depth = 0) => [
            headX - 0.019 + 0.052 * v + 0.022 * u + depth,
            headY + lensRise * (v + 0.027) * flat,
            s * (headZ + lensWidth * u),
          ];
          // An annular shroud ties the four reflector cups to the central module.
          if (!preview && flat === 1) {
            sheet('Matrix carrier', black, seq(48, (t) =>
              [[0.817, 0.042], [0.755, 0.023], [0.667, 0.018], [0.42, 0.013]].map(([r, d]) =>
                module(r * cos(2 * PI * t), 0.806 * r * sin(2 * PI * t), d))));
            // Fins under the projection unit and short returns behind the DRLs.
            for (let k = 0; k < 7; k++) {
              const x = (k - 3) * 0.061;
              patch('Cooling fin', trim, 3, 3, (u, v) =>
                module(x + 0.02 * u, -0.382 - v * (0.185 - abs(x) * 0.33), 0.005 + 0.018 * v));
            }
            for (const side of [-1, 1]) {
              patch('Optical side', trim, 12, 4, (u, v) =>
                module(side * (0.486 + 0.152 * v - 0.055 * cos(u * 2 * PI)), (u - 0.5) * 0.484,
                  0.009 + 0.019 * v ** 2));
              line('Optical trim', metal, seq(14, (u) => module(
                side * (0.559 + 0.092 * sin(u * PI)), (u - 0.5) * 0.69, 0.009)), 0.0018);
            }
          }
          const bezel = (name, m, cx, cy, rw, rh, bands) => {
            const corner = (val) => Math.sign(val) * abs(val) ** 0.67;
            sheet(name, m, seq(preview ? 12 : 32, (t) =>
              bands.map(([r, d]) => module(cx + r * rw * corner(cos(2 * PI * t)),
                cy + r * rh * corner(sin(2 * PI * t)), d))));
          };
          for (const cx of face === 'twin' ? [-0.309, 0.309] : [0]) {
            const k = face === 'twin' ? 0.62 : 1;
            const frame = (name, m, bands) => bezel(name, m, cx, -0.05, 0.352 * k, 0.325 * k, bands);
            frame('Matrix surround', black, [[1.12, 0.049], [1.065, 0], [0.9, -0.004], [0.02, 0.019]]);
            frame('Projector bezel', trim, [[1.05, -0.001], [1, -0.004], [0.84, 0.003]]);
            if (!preview) {
              frame('Projector trim', metal, [[1.02, -0.004], [0.994, -0.005]]);
              frame('Projector seal', black, [[0.902, 0.001], [0.863, 0.003], [0.816, 0.002]]);
            }
            patch('Matrix projector', lamp, 32, 8, (u, v) => module(
              cx + k * 0.296 * v * cos(2 * PI * u), -0.05 + k * 0.26 * v * sin(2 * PI * u),
              0.004 - 0.024 * (1 - v * v),
            ));
            if (!preview)
              line('Optical glint', metal, seq(12, (t) => module(cx + k * (t - 0.5) * 0.35,
                0.092 * k + k * 0.036 * sin(PI * t), -0.012)), 0.0017);
          }
          if (face !== 'slim') {
            if (!preview) {
              bezel('High beam reflector', trim, 0, 0.4, 0.268, 0.11,
                [[1, 0.018], [0.945, 0.008], [0.749, 0.009], [0.02, 0.023]]);
              bezel('High beam optic', lamp, 0, 0.4, 0.219, 0.082,
                [[1, 0.008], [0.5, 0.004], [0.001, 0.003]]);
              // Short ribs across the lower tray inside the housing.
              for (let row = 0; row < 8; row++) {
                const v = -0.51 - row * 0.036, width = 0.724 * sqrt(0.81 - v * v);
                patch('Lens rib', trim, 9, 1, (t, k) =>
                  optic((2 * t - 1) * width, v - 0.011 * k, -0.041 + 0.026 * (row / 7) + 0.009 * (t * 2 - 1) ** 2));
              }
            }
            for (const j of [-1, 1]) for (const i of [-1, 1]) {
              const tab = (u, v, d) => module(
                i * (0.201 + u * 0.421 + 0.06 * (1 - v) - 0.038 * u ** 3),
                j * (0.16 + 0.046 * u + (0.169 + 0.105 * u) * v) - 0.005, d);
              if (!preview) {
                patch('DRL reflector', trim, 10, 4, (u, v) => tab(u, v, 0.004 + 0.012 * sin(PI * v)));
                for (const edge of [0, 1]) patch('DRL bevel', metal, 10, 2, (u, v) =>
                  tab(u, edge + 0.068 * (v - 0.5), 0.002 + v * 0.002));
                patch('DRL side', satin, 6, 2, (u, v) => tab(1, u, 0.004 + v * 0.029));
              }
              patch('Four point light', led, 12, 3, (u, v) =>
                tab(0.02 + 0.93 * u, 0.627 + 0.29 * v, -0.002 * sin(PI * v)));
              if (!preview) patch('DRL return', led, 4, 2, (u, v) =>
                tab(0.053 + 0.062 * v, 0.104 + 0.728 * u, -0.0006));
            }
          }
          patch('Curved headlamp glass', cover, 64, 19, (u, v) =>
            at(u, 0.96 * v, 0.012 + 0.041 * (1 - v * v)));
          blade('Bonnet shut line', black, 0, 0.493, (t) => 0.99 + 0.009 * t, 0.002, 0.0024);
        } else {
          const sportFace = face === 'slim';
          intake(-0.016, sportFace ? 0.286 : 0.351, -0.016, sportFace ? 0.209 : 0.302,
            0.076, sportFace ? 0.548 : 0.573);
          intake(0.384, 0.843, 0.296, 0.691, 0.119, 0.503);
          // The vertical air curtain curls inward under the outer lamp.
          const outlet = (t, v, depth) =>
            fascia(0.816 + 0.111 * t + 0.023 * sin(PI * t) + (v - 0.5) * 0.071 * sin(PI * t) ** 0.48,
              0.413 + 0.295 * t, depth);
          patch('Bumper outlet', black, 23, 6, (t, v) => outlet(t, v, 0.012));
          patch('Curtain lip', satin, 23, 3, (t, v) => outlet(t, 0.19 * v, 0.017 - v * 0.005));
          if (!preview) for (let k = 1; k < 8; k++)
            patch('Air guide', ductLiner, 5, 2, (u, v) => outlet(k / 9 + v * 0.024, u, 0.015));
          ribbon(
            'Apron blade',
            trim,
            0.774,
            1,
            () => 0.041,
            (t) => 0.064 + 0.166 * smooth((t - 0.35) / 0.65),
            0.012,
          );
          const narrow = face === 'slim' || face === 'square';
          const left = narrow ? 0.296 : 0.48, right = 0.953;
          // The lower edge stays nearly level in a frontal view. The crown
          // rises sharply from a long, thin inner point into the six lamps.
          const low = (t) => 0.725 + 0.047 * smooth((t - 0.14) / 0.69) + 0.017 * t ** 8;
          const thickness = (t) => narrow
            ? (0.026 + 0.217 * smooth((t - 0.175) / 0.368) - 0.058 * t ** 3)
              * sqrt(max(0, 1 - t ** 10)) * smooth(t / 0.095)
            : 0.245 * pow(max(0, sin(PI * t)), 0.52);
          const y = (t) => low(t) + thickness(t) * 0.49;
          const glass = (t, f, d) => fascia(mix(left, right, t), low(t) + thickness(t) * f, d);
          patch('Lamp bezel', black, 48, 10, (t, v) => glass(t, v, 0.008));
          patch('Smoked optic', satin, 42, 8, (t, v) => glass(0.013 + 0.976 * t, 0.07 + 0.851 * v, 0.014));
          if (narrow) {
            if (s === -1) {
              lens.color.set(0x334b65);
              lens.opacity = 0.337;
              lens.roughness = 0.079;
              lens.forceSinglePass = true;
            }
            for (const [i, t] of [0.433, 0.511, 0.589, 0.679, 0.756, 0.838].entries()) {
              const mid = y(t) + 0.006, u = mix(left, right, t);
              const corner = (x) => Math.sign(x) * abs(x) ** 0.62;
              const point = (angle, scale, depth) => fascia(
                u + (i > 3 ? 0.027 : 0.021) * scale * corner(cos(angle)),
                mid + (i ? 0.048 : 0.04) * scale * corner(sin(angle)), 0.015 + 0.71 * (depth - 0.015),
              );
              const ring = (name, m, bands) =>
                sheet(name, m, seq(preview ? 12 : 20, (v) =>
                  bands.map(([r, d]) => point(2 * PI * v, r, d))));
              ring('Projector bezel', trim, [[1, 0.015], [0.969, 0.033], [0.753, 0.031], [0, 0.019]]);
              if (!preview) {
                ring('Lamp insert', metal, [[0.986, 0.033], [0.954, 0.034]]);
                ring('Projector cup', black, [[0.782, 0.033], [0.654, 0.027], [0, 0.024]]);
                line('Lens rib', metal, seq(6, (v) => point(PI*(0.24+0.52*v), 0.57, 0.036)), 0.0015);
              }
              ring('Projection lens', lamp, [[0.611, 0.032], [0.37, 0.039], [0, 0.041]]);
            }
            const run = (t) => low(t) + 0.013 + 0.01 * smooth((t - 0.82) / 0.18);
            blade('Running light', led, left + 0.006, right - 0.027, (t) => run(0.95 * t), 0.038, 0.0044);
            patch('Headlight lens', lens, 52, 12, (t, v) =>
              glass(t, v, 0.019 + 0.023 * sin(PI * v) * smooth(t / 0.24)));
            const halo = patch('Light scatter', glow, 30, 10, (u, v) =>
              fascia(mix(left + 0.01, right - 0.024, u), run(0.95*u) + 0.063 * (v - 0.5), 0.052));
            halo.geometry.setAttribute(
              'uv',
              new T.Float32BufferAttribute(seq(30, (u) => seq(10, (v) => [u, v])).flat(2), 2),
            );
            if (face === 'square')
              blade('Upper light', led, 0.625, 0.837, (t) => y(0.5 + t * 0.3) + 0.076, 0.042, 0.0065);
          } else {
            for (const t of face === 'round' ? [0.55] : [0.364, 0.667]) {
              const u = mix(left, right, t),
                p = fascia(u, y(t) + 0.015, 0.039);
              const ring = mesh(
                'Light ring',
                led,
                new T.TorusGeometry(face === 'round' ? 0.055 : 0.039, 0.006, 8, 40),
              );
              ring.position.set(...p);
              ring.rotation.y = PI / 2 + s * 0.27;
              pod('Projector', metal, p, [0.035, 0.035, 0.035]);
            }
          }
          line('Bonnet shut line', satin, seq(34, (u) =>
            top(s, endX(false, 0.625 * u) + 0.002, 0.625 * u, 0.0012)), 0.0018);
        }
      } else {
        const level = (u, y) => {
          const k = (2 * Math.asin(u)) / PI;
          return (y - ground) / (top(s, endX(true, k), k)[1] - ground);
        };
        const rearStrip = (name, m, lo, hi, y0, y1, out = 0.011) =>
          ribbon(
            name,
            m,
            lo,
            hi,
            (t) => level(mix(lo, hi, t), y0(t)),
            (t) => level(mix(lo, hi, t), y1(t)),
            out,
          );
        const barAt = (name, m, lo, hi, fn, lift = 0.02, rad = 0.006) =>
          blade(name, m, lo, hi, (t) => level(mix(lo, hi, t), fn(t)), lift, rad);
        const high = waist - (turbo ? 0.03 : 0.045);
        const panelPoint = (u, y, lift) => fascia(u, level(u, y), lift);
        const graphite = car.getObjectByName('Rear valance')?.material ??
          material('Diffuser graphite', 0x3c4046, 0.38, 0.27, { emissive: 0x16191c, emissiveIntensity: 0.65 });
        const reflex = car.getObjectByName('Rear reflector')?.material ??
          material('Reflector lens', 0xa40710, 0.23, 0.26, { emissive: 0x920409, emissiveIntensity: 0.37 });
        if (turbo) {
          // Thin continuous blade, with a deeper dark lens at each outer corner.
          const ledY = (t) => high - 0.015 * t ** 6;
          rearStrip(
            'Light bridge', satin, 0, 0.991,
            (t) => ledY(t) - 0.045 - 0.028 * smooth((t - 0.48) / 0.24) + 0.046 * t ** 11,
            (t) => ledY(t) + 0.017,
          );
          rearStrip(
            'Brake LED', reflex, 0.43, 0.975,
            (t) => high - 0.031 - 0.016 * t ** 2 - 0.009 * sin(PI * t),
            (t) => high - 0.021 - 0.018 * t ** 2, 0.018,
          );
          barAt('Lightbar', ruby, 0, 0.965, ledY, 0.022, 0.007);
          if (s === 1 && !preview) {
            // Individual bright letter strokes sit just beneath the light bar.
            const script = [0b110101110100100, 0b111101101101111, 0b110101110101101,
              0b111100111001111, 0b111100100100111, 0b101101111101101, 0b111100110100111];
            const strokes = [];
            script.forEach((mask, i) => {
              for (let j = 0; j < 15; j++) {
                if (!(mask & (1 << (14 - j)))) continue;
                const u = (3 - i) * 0.064 + (1 - j % 3) * 0.011;
                const y = high - 0.027 + (2 - Math.floor(j / 3)) * 0.0061;
                const p = panelPoint(abs(u), y, 0.02);
                strokes.push(new T.Matrix4().makeTranslation(p[0], y, Math.sign(u) * p[2]));
              }
            });
            const letters = new T.InstancedMesh(new T.BoxGeometry(0.002, 0.0062, 0.0097), ivory, strokes.length);
            letters.name = 'Rear script';
            strokes.forEach((m, i) => letters.setMatrixAt(i, m));
            car.add(letters);
          }
          // Each extraction vent follows the outward turn of the lower bumper.
          const outlet = (u, v, lift) => {
            const r = 0.022 * (2 * v - 1) ** 6;
            return panelPoint(mix(0.719 - 0.068 * v + r, 0.953 - r, u),
              ground + 0.05 + 0.15 * v - 0.008 * u, lift);
          };
          patch('Rear vent', black, 10, 12, (u, v) => outlet(u, v, 0.009));
          // Join the fins behind the dark opening so each side is one surface.
          sheet('Vertical vent fins', graphite, seq(preview ? 2 : 5, (t) =>
            seq(7, (i) => (7 * i + 1) / 9).flatMap((center) =>
              [[-0.019, 0.005], [0, 0.019], [0.014, 0.019], [0.024, 0.005]]
                .map(([du, lift]) => outlet(center + du, 0.04 + t * 0.91, lift)))));
          rearStrip('Reflector bezel', black, 0.603, 0.953, () => ground + 0.19, () => ground + 0.237, 0.014);
          rearStrip('Rear reflector', reflex, 0.617, 0.941,
            (t) => ground + 0.201 + 0.009 * t ** 5, () => ground + 0.226, 0.022);
        } else {
          // The Supra's narrow inner tips fan out into a curved corner vent.
          const edge = (t) => high + 0.014 * sin(t * PI) - 0.073 * t ** 8;
          const depth = (t) => 0.014 + 0.088 * sin(t * PI) ** 0.68;
          rearStrip(
            'Lamp frame', satin, 0.334, 0.954,
            (t) => edge(t) - depth(t) * 0.78 - 0.027 * t ** 5,
            (t) => edge(t) + depth(t) * 0.19,
          );
          rearStrip('Smoked tail lens', reflex, 0.358, 0.941,
            (t) => edge(t) - depth(t) * 0.67, (t) => edge(t) + depth(t) * 0.08, 0.015);
          const arc = (t) => high + 0.016 * sin(PI * t) - 0.042 * t ** 8;
          rearStrip('Tail optic', ruby, 0.373, 0.916,
            (t) => arc(t) - 0.019 * (1 - (1 - t) ** 4), (t) => arc(t), 0.02);
          line('Return light', ruby, [[0.917,-0.051],[0.886,-0.054],[0.822,-0.052],
            [0.736,-0.05],[0.659,-0.049],[0.59,-0.041],[0.549,-0.018],[0.537,0.002]]
            .map(([u, dy]) => panelPoint(u, high + dy, 0.024)), 0.0057);
          barAt('Turn signal', trim, 0.512, 0.85, (t) => high - 0.029 + 0.004 * t, 0.021, 0.007);
          patch('Rear vertical outlet', satin, 20, 4, (t, u) => {
            const w = 0.022 * (1 - t * 0.64);
            return panelPoint(0.914 + 0.031 * (1 - (1 - t) ** 3) + w * (2 * u - 1),
              high - 0.056 - 0.257 * t, 0.015);
          });
          barAt('Ducktail seam', black, 0, 0.344, (t) => high - 0.009 + 0.008 * t, 0.01, 0.0026);
          if (!preview && s === 1) {
            // Trace the connected strokes on the curved hatch, under the shut line.
            const strokes = [
              [[-16,4],[-19,6],[-28,5],[-23,2],[-14,-1],[-21,-2],[-29,0]],
              [[-12,3],[-14,-1],[-10,-1],[-6,3],[-8,-1],[-4,0],[0,3],[-5,-6]],
              [[-1,2],[5,3],[6,1],[3,-1],[0,0],[6,1],[11,3],[9,-1],[13,2],[17,3]],
              [[24,2],[19,3],[16,0],[18,-1],[23,1],[25,3],[23,-1],[30,0]],
            ];
            for (const stroke of strokes) line('Hatch script', metal, stroke.map(([dx, dy]) => {
              const p = panelPoint(abs(dx) * 0.004, high - 0.059 + dy * 0.0035, 0.009);
              return [min(tail - 0.004, p[0]), p[1], -Math.sign(dx) * p[2]];
            }), 0.003);
          }
          if (!preview && s === -1) {
            const badgeY = ground + 0.402;
            for (const [m, lo, hi, half, lift] of [[metal, 0.355, 0.436, 0.019, 0.006],
              [black, 0.357, 0.434, 0.017, 0.008], [reflex, 0.395, 0.434, 0.017, 0.01]])
              patch('Sport badge', m, 4, 2, (u, v) =>
                panelPoint(mix(lo, hi, u), badgeY + (2 * v - 1) * half, lift));
            for (const stroke of [[[15,9],[-4,9],[-9,-11],[10,-11],[12,0],[5,0]],
              [[25,-11],[30,9],[46,9],[43,0],[33,0],[43,-11]]])
              line('Sport badge script', ivory, stroke.map(([x, y]) =>
                panelPoint(0.376 + x * 0.0012, badgeY + y * 0.001, 0.013)), 0.0023);
          }
        }

        const cut = turbo ? 0.689 : 0.939;
        const rimY = (t) => ground + (turbo ? 0.262 : 0.321)
          - (turbo ? 0.201 : 0.256) * smooth((t - (turbo ? 0.761 : 0.802)) / (turbo ? 0.24 : 0.2));
        sheet('Rear valance', graphite, seq(preview ? 26 : 48, (t) => {
          const h = rimY(t);
          return [[ground + 0.008, 0.006], [h - 0.044, 0.009], [h - 0.022, 0.019],
            [h - 0.009, 0.019], [h, 0.003]].map(([y, x]) => panelPoint(t * cut, y, x));
        }));
        barAt('Diffuser edge', satin, 0, cut, rimY, 0.011, 0.005);
        rearStrip('Lower diffuser', black, 0, cut, () => ground + 0.016,
          (t) => rimY(t) - (turbo ? 0.053 : 0.081) * (1 - t ** 6), 0.017);
        const shelf = turbo ? 0.312 : 0.48;
        sheet('Diffuser lip', graphite, seq(16, (u) =>
          [[0.019, 0.01], [0.031, 0.029], [0.042, 0.031], [0.049, 0.02]].map(([y, x]) =>
            panelPoint(u * shelf, ground + y + (turbo ? 0.03 : 0.01) + 0.009 * u ** 4, x))));
        if (turbo) {
          sheet('Diffuser bridge', graphite, seq(18, (t) => {
            const low = 0.134 - 0.043 * t ** 5;
            return [[low, 0.017], [low + 0.014, 0.028], [0.18, 0.029], [0.194, 0.017]]
              .map(([y, x]) => panelPoint(0.321 * t, ground + y, x));
          }));
        } else {
          rearStrip('Rear reflector frame', graphite, 0.383, 0.696,
            () => ground + 0.176, () => ground + 0.226, 0.022);
          rearStrip('Rear reflector', reflex, 0.395, 0.685,
            (t) => ground + 0.19 + 0.005 * t ** 6, () => ground + 0.217, 0.027);
          // Tapered central reversing-light pocket with a small matrix of lenses.
          for (const [m, scale, lift] of [[graphite, 1, 0.021], [black, 0.84, 0.025]]) {
            patch('Reverse lamp surround', m, 8, 6, (u, v) =>
              panelPoint(u * scale * (0.084 + 0.105 * v), ground + 0.158 + (v - 0.5) * 0.189 * scale, lift));
          }
          if (!preview && s === 1) {
            const dots = new T.InstancedMesh(new T.BoxGeometry(0.003, 0.012, 0.012), metal, 15);
            dots.name = 'Reversing lens array';
            for (let k = 0; k < dots.count; k++) {
              const y = ground + 0.124 + 0.027 * Math.floor(k / 5);
              const p = panelPoint(0.029 * abs((k % 5) - 2), y, 0.029);
              dots.setMatrixAt(k, new T.Matrix4().makeTranslation(p[0], y, Math.sign((k % 5) - 2) * p[2]));
            }
            car.add(dots);
          }
        }
        for (const u of (turbo ? [0.158, 0.294] : [0.358])) {
          const p = panelPoint(u, ground + 0.096, 0.027);
          box('Diffuser strake', graphite, [min(tail - 0.047, p[0] - 0.04), ground + 0.096, p[2]],
            [0.089, turbo ? 0.084 : 0.127, 0.012], 0.003);
        }

        // Form the rolled lip and the bore from one contour. The 992 has
        // two slanted rectangular outlets per side and the Supra one round.
        const y = ground + (turbo ? 0.111 : 0.088);
        const mouth = panelPoint(turbo ? 0.482 : 0.589, y, 0);
        for (const shift of turbo ? [-0.073, 0.073] : [0]) {
          const cx = min(tail - 0.017, mouth[0] + 0.068 - shift * 0.19);
          const contour = (size, dx) => seq(preview ? 16 : 36, (t) => {
            const ang = 2 * PI * t;
            const shaper = (a) => turbo ? Math.sign(a) * abs(a) ** 0.37 : a;
            const h = shaper(sin(ang)) * size;
            const z = shaper(cos(ang)) * size;
            return [cx + dx - 0.009 * z, y + (turbo ? 0.046 : 0.062) * h,
              mouth[2] + s * (shift + (turbo ? 0.063 * z - 0.011 * h : 0.062 * z))];
          });
          sheet('Exhaust', turbo ? trim : metal,
            [contour(1, -0.062), contour(1, -0.004), contour(0.98, 0), contour(0.875, 0)]);
          if (turbo) sheet('Polished rim', metal, [contour(0.99, -0.001), contour(0.97, 0.001)]);
          sheet('Pipe wall', trim, [contour(0.875, 0), contour(0.834, -0.028)]);
          sheet('Exhaust insert', black, [contour(0.834, -0.028), contour(0, -0.029)]);
        }
      }
    }
    const px = back ? tail - 0.01742 : nose + 0.01742,
      py = ground + (back ? (turbo ? 0.398 : 0.425) : (turbo ? 0.305 : 0.343));
    if (!back && turbo) {
      pod('Radar bezel', satin, [nose + 0.027, ground + 0.168, 0], [0.019, 0.044, 0.046]);
      pod('Radar lens', lamp, [nose + 0.013, ground + 0.168, 0], [0.01, 0.026, 0.026]);
    }
    if (back)
      box('Plate plinth', satin, [px - 0.053, py, 0], [0.082, 0.151, turbo ? 0.501 : 0.389], 0.016);
    if (back && !turbo)
      box('Plate rim', metal, [px + 0.009, py, 0], [0.009, 0.14, 0.372], 0.004);
    box('Number plate', turbo ? ivory : satin, [px, py, 0], [0.034, 0.132, turbo ? 0.512 : 0.363], 0.01);
    if (!preview) {
      // Plate letters are 15-bit masks. Instance the dots to share a single draw call.
      const letters = turbo ? '911 TURBO S' : 'SUPRA';
      const glyph = {
        9: 0x7bc9,
        1: 0x2c97,
        T: 0x7492,
        U: 0x5b6f,
        R: 0x6bad,
        B: 0x6bae,
        O: 0x7b6f,
        S: 0x79cf,
        P: 0x6ba4,
        A: 0x2bed,
      };
      const dots = [];
      const unit = turbo ? 0.008 : 0.009;
      for (let i = 0; i < letters.length; i++)
        for (let j = 0; j < 15; j++)
          if ((glyph[letters[i]] || 0) & (1 << (14 - j))) {
            const row = 2 - Math.floor(j / 3),
              z = ((i - (letters.length - 1) * 0.5) * 4 + (j % 3) - 1 + row * 0.26) * unit;
            dots.push([px + d * 0.01692, py + row * unit, -d * z]);
          }
      const lettering = new T.InstancedMesh(
        new T.BoxGeometry(0.001, unit * 1.02, unit * 1.03),
        turbo ? black : back ? ivory : metal,
        dots.length,
      );
      dots.forEach((p, i) => lettering.setMatrixAt(i, new T.Matrix4().makeTranslation(...p)));
      lettering.name = 'Lettering';
      car.add(lettering);
    }
    for (const z of [-1, 1])
      pod(
        'Plate bolt',
        metal,
        [px + 0.0158 * d, py + 0.044, z * (turbo ? 0.212 : 0.151)],
        [0.0012, 0.005, 0.005],
      );
    if (!turbo) {
      const sign = mesh('Oval emblem', metal, new T.TorusGeometry(0.031, 0.004, 7, 32));
      sign.position.set(back ? rear + 0.071 : front - 0.071, back ? waist + 0.029 : waist - 0.279, 0);
      sign.rotation.y = PI / 2;
      sign.scale.set(1.35, 0.794, 1);
      pod('Oval badge', trim, sign.position.toArray(), [0.005, 0.021, 0.036]);
      for (const [dy, ry, rz] of [
        [0.002, 0.017, 0.009],
        [0.007, 0.007, 0.031],
      ]) {
        line(
          'Oval insert',
          metal,
          seq(32, (t) => [
            sign.position.x + 0.006 * d,
            sign.position.y + dy + ry * sin(2 * PI * t),
            rz * cos(2 * PI * t),
          ]).slice(0, -1),
          0.0025,
          true,
        );
      }
    } else if (!back) {
      pod(
        'Bonnet badge',
        material('Enamel', 0xb58643, 0.24, 0.61),
        [front + 0.094, center(front + 0.094) + 0.003, 0],
        [0.029, 0.004, 0.022],
      ).rotation.z = 0.416;
    }
  }
}
