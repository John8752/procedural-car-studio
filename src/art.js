import { codes, sectionNames } from './schema.js';
import { pack } from './pack.js';

export function decode(bytes) {
  let bits = 0;
  function read(width) {
    if (bits + width > bytes.length * 8) throw Error('Incomplete art data');
    let n = 0;
    for (let i = 0; i < width; i++, bits++) n = (n << 1) | ((bytes[bits >> 3] >> (7 - (bits % 8))) & 1);
    return n;
  }
  const color = () => '#' + read(24).toString(16).padStart(6, '0');
  const presets = {};
  for (const type of codes.type) {
    presets[type] = {
      type,
      wheelbase: (read(11) + 2000) / 1000,
      width: (read(10) + 1400) / 1000,
      height: (read(10) + 1150) / 1000,
      radius: (read(8) + 250) / 1000,
      style: codes.style[read(2)],
      kit: codes.kit[read(2)],
      face: codes.face[read(2)],
      roofColor: codes.roofColor[read(2)],
      stripe: !!read(1),
      color: color(),
    };
  }
  const palette = Array.from({ length: read(8) }, color);
  const profiles = {};
  for (const name of sectionNames) {
    profiles[name] = Array.from({ length: read(4) }, () => [
      (read(11) - 524) / 1000,
      (read(10) - 300) / 1000,
    ]);
  }
  return { presets, palette, profiles };
}
// esbuild substitutes a binary module for pack.js. Node tests can run from source.
export const { presets, palette, profiles } = decode(pack());
