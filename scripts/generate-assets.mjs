import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { renderFrame, WIDTH, HEIGHT } from '../src/shared/sprite.mjs';
import { SKINS, ACTIONS } from '../src/shared/model.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'assets');
mkdirSync(out, { recursive: true });
const crcTable = Array.from({length: 256}, (_, i) => {
  let c = i;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const name = Buffer.from(type), len = Buffer.alloc(4), end = Buffer.alloc(4);
  len.writeUInt32BE(data.length); end.writeUInt32BE(crc(Buffer.concat([name, data])));
  return Buffer.concat([len, name, data, end]);
}
function png(width, height, pixels) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4);
  header[8] = 8; header[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const color = pixels[y * width + x];
    if (!color) continue;
    const i = y * (width * 4 + 1) + 1 + x * 4;
    raw[i] = parseInt(color.slice(1,3),16);
    raw[i+1] = parseInt(color.slice(3,5),16);
    raw[i+2] = parseInt(color.slice(5,7),16); raw[i+3] = 255;
  }
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
function resize(pixels, w, h, scale) {
  const result = Array(w * h * scale * scale);
  for (let y = 0; y < h * scale; y++) for (let x = 0; x < w * scale; x++) {
    result[y * w * scale + x] = pixels[Math.floor(y / scale) * w + Math.floor(x / scale)];
  }
  return result;
}
for (const skin of SKINS) {
  const preview = renderFrame(skin, 'idle', 0);
  writeFileSync(path.join(out, skin + '.png'), png(WIDTH * 3, HEIGHT * 3, resize(preview, WIDTH, HEIGHT, 3)));
  const sw = WIDTH * 8, sh = HEIGHT * ACTIONS.length;
  const sheet = Array(sw * sh).fill(null);
  ACTIONS.forEach((action, row) => {
    for (let frame = 0; frame < 8; frame++) {
      const pixels = renderFrame(skin, action, frame);
      for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
        sheet[(row * HEIGHT + y) * sw + frame * WIDTH + x] = pixels[y * WIDTH + x];
      }
    }
  });
  writeFileSync(path.join(out, skin + '-sheet.png'), png(sw, sh, sheet));
}
const face = renderFrame('white', 'idle', 0);
function icon(size) {
  const pixels = Array(size * size).fill(null);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const nx = (x + .5) / size, ny = (y + .5) / size;
    const dx = Math.max(0, Math.abs(nx - .5) - .32);
    const dy = Math.max(0, Math.abs(ny - .5) - .32);
    if (dx * dx + dy * dy > .16 * .16) continue;
    const sx = Math.floor(nx * 36 + 7), sy = Math.floor(ny * 36 + 3);
    pixels[y * size + x] = face[sy * WIDTH + sx] || '#392850';
  }
  return png(size, size, pixels);
}
writeFileSync(path.join(out, 'tray.png'), icon(32));
const sizes = [16, 32, 48, 256], images = sizes.map(icon);
const icoHeader = Buffer.alloc(6 + 16 * sizes.length);
icoHeader.writeUInt16LE(1, 2); icoHeader.writeUInt16LE(sizes.length, 4);
let offset = icoHeader.length;
images.forEach((data, i) => {
  const at = 6 + i * 16;
  icoHeader[at] = sizes[i] === 256 ? 0 : sizes[i];
  icoHeader[at+1] = icoHeader[at];
  icoHeader.writeUInt16LE(1, at+4); icoHeader.writeUInt16LE(32, at+6);
  icoHeader.writeUInt32LE(data.length, at+8); icoHeader.writeUInt32LE(offset, at+12);
  offset += data.length;
});
writeFileSync(path.join(out, 'icon.ico'), Buffer.concat([icoHeader, ...images]));
console.log('已生成四套皮肤、精灵图和 Windows 图标。');
