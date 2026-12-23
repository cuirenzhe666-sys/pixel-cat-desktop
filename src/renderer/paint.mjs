import { renderFrame, WIDTH, HEIGHT } from '../shared/sprite.mjs';

const cache = new Map();
const colors = new Map();
function rgba(hex) {
  if (!colors.has(hex)) colors.set(hex, [parseInt(hex.slice(1,3),16), parseInt(hex.slice(3,5),16), parseInt(hex.slice(5,7),16), 255]);
  return colors.get(hex);
}
export function paint(canvas, skin, action, frame, direction = -1) {
  const key = [skin, action, frame, direction].join('/');
  let image = cache.get(key);
  if (!image) {
    const pixels = renderFrame(skin, action, frame, direction);
    image = new ImageData(WIDTH, HEIGHT);
    pixels.forEach((color, index) => { if (color) image.data.set(rgba(color), index * 4); });
    if (cache.size >= 160) cache.delete(cache.keys().next().value);
    cache.set(key, image);
  }
  canvas.getContext('2d', { alpha: true }).putImageData(image, 0, 0);
  return image;
}
