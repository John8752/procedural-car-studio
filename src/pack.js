import { designs, colors, sections } from './recipes.js';
import { codes, sectionNames } from './schema.js';

// MSB first. Refuse values outside the format instead of dropping high bits.
export function pack() {
  const bytes = [];
  let bits = 0;
  function write(n, width) {
    if (!Number.isInteger(n) || n < 0 || n >= 2 ** width)
      throw RangeError(n + ' exceeds ' + width + ' bits');
    for (let i = width - 1; i >= 0; i--, bits++) {
      if (bits % 8 === 0) bytes.push(0);
      bytes[bits >> 3] |= ((n >> i) & 1) << (7 - (bits % 8));
    }
  }
  if (designs.length !== codes.type.length) throw Error('One design per type required');
  for (const [base, width, height, radius, style, kit, face, roof, stripe, color] of designs) {
    write(base - 2000, 11);
    write(width - 1400, 10);
    write(height - 1150, 10);
    write(radius - 250, 8);
    write(codes.style.indexOf(style), 2);
    write(codes.kit.indexOf(kit), 2);
    write(codes.face.indexOf(face), 2);
    write(codes.roofColor.indexOf(roof), 2);
    write(+stripe, 1);
    write(parseInt(color.slice(1), 16), 24);
  }
  write(colors.length, 8);
  for (const color of colors) write(color, 24);
  for (const name of sectionNames) {
    const points = sections[name];
    write(points.length, 4);
    for (const [x, y] of points) {
      write(x + 524, 11);
      write(y + 300, 10);
    }
  }
  return Uint8Array.from(bytes);
}
