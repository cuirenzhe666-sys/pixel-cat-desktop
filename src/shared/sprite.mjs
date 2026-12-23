// Original pixel art. Coordinates are on a 64 × 52 logical pixel grid.
export const WIDTH = 64;
export const HEIGHT = 52;
export const PALETTES = {
  white: { ink: '#40334f', deep: '#8884aa', shade: '#b6b3d1', mid: '#dddced', fur: '#f6f3fa', light: '#ffffff', mark: '#c5bddd', ear: '#d78eaa', blush: '#efaac0', eye: '#507c86' },
  black: { ink: '#242139', deep: '#373350', shade: '#504968', mid: '#696383', fur: '#797393', light: '#a09ab8', mark: '#595474', ear: '#b57391', blush: '#cf87a5', eye: '#e7bc68' },
  orange: { ink: '#593849', deep: '#a35849', shade: '#d67b51', mid: '#efa65e', fur: '#ffc477', light: '#ffe0a1', mark: '#c96b44', ear: '#d77d91', blush: '#ef9b9c', eye: '#507d75' },
  cosmic: { ink: '#302247', deep: '#503b83', shade: '#7052ad', mid: '#936bd0', fur: '#ad8bef', light: '#e0caff', mark: '#7957b2', ear: '#d48bbf', blush: '#ef9ed0', eye: '#7de0dc' }
};

export function renderFrame(skin = 'white', action = 'idle', frame = 0, direction = -1) {
  const p = PALETTES[skin] || PALETTES.white;
  const pixels = Array(WIDTH * HEIGHT).fill(null);
  const put = (x, y, c) => {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT) pixels[y * WIDTH + x] = c;
  };
  const rect = (x, y, w, h, c) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(i, j, c);
  };
  const ellipse = (x, y, rx, ry, c) => {
    for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
      if ((i * i) / (rx * rx) + (j * j) / (ry * ry) <= 1) put(x + i, y + j, c);
    }
  };
  const poly = (points, c) => {
    const ys = points.map(q => q[1]);
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
      const xs = [];
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [x1, y1] = points[j], [x2, y2] = points[i];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) xs.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        for (let x = Math.ceil(xs[i]); x <= Math.floor(xs[i + 1]); x++) put(x, y, c);
      }
    }
  };
  const line = (x1, y1, x2, y2, c) => {
    const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let k = 0; k <= n; k++) put(x1 + (x2 - x1) * k / n, y1 + (y2 - y1) * k / n, c);
  };
  const star = (x, y, c) => {
    rect(x, y - 2, 1, 5, c); rect(x - 2, y, 5, 1, c);
    put(x - 1, y - 1, c); put(x + 1, y + 1, c);
  };
  const f = ((frame % 8) + 8) % 8;
  const moving = action === 'walk' || action === 'run';
  const asleep = action === 'sleep';
  const stretch = action === 'stretch';
  const eating = action === 'eat';
  const happy = action === 'happy';
  const bob = moving ? (f % 2 ? -1 : 0) : happy ? [0, -2, -3, -1][f % 4] : 0;
  const wave = [0, 1, 2, 1, 0, -1, -2, -1][f];
  const tailY = asleep ? 4 : wave;
  // Tail, curled behind the body.
  poly([[43,32],[49,34],[54,32],[57,27+tailY],[58,23+tailY],[61,23+tailY],[63,27+tailY],[62,33+tailY],[58,38],[52,41],[44,40]], p.ink);
  poly([[45,34],[50,36],[56,33],[59,28+tailY],[59,25+tailY],[61,26+tailY],[61,32+tailY],[57,36],[52,39],[45,38]], p.shade);
  line(57, 33, 60, 29 + tailY, p.fur);
  rect(59, 25 + tailY, 2, 3, p.light);
  // Far feet.
  const stride = moving ? [0, 2, 4, 2, 0, -2, -4, -2][f] * (action === 'run' ? 1.5 : 1) : 0;
  const foot = (x, y, c) => {
    ellipse(x, y, 5, 3, p.ink);
    ellipse(x, y - 1, 4, 2, c);
    rect(x - 2, y - 2, 2, 1, p.light);
  };
  const nearLift = moving ? [0, 2, 2, 1, 0, 0, 0, 0][f] : 0;
  const farLift = moving ? [0, 0, 0, 0, 0, 2, 2, 1][f] : 0;
  foot(26 - stride, 43 - farLift, p.shade); foot(43 + stride, 43 - nearLift, p.shade);
  // Body silhouette and layered fur.
  const stretchAmount = stretch ? [1, 3, 5, 3, 1, 0, 0, 0][f] : 0;
  const by = bob + (stretch ? 3 + Math.floor(stretchAmount / 2) : asleep ? 3 + (f === 2 ? 1 : 0) : 0);
  ellipse(37, 32 + by, stretch ? 16 : 15, stretch ? 8 : asleep ? 9 : 11, p.ink);
  ellipse(37, 31 + by, stretch ? 15 : 14, stretch ? 7 : asleep ? 8 : 10, p.shade);
  ellipse(36, 29 + by, stretch ? 13 : 12, stretch ? 5 : 8, p.mid);
  ellipse(34, 27 + by, 9, stretch ? 4 : 6, p.fur);
  rect(39, 23 + by, 3, 2, p.mark); rect(42, 25 + by, 2, 3, p.mark);
  rect(45, 27 + by, 2, 3, p.mark);
  if (skin === 'cosmic') {
    star(38, 29 + by, p.light); put(44, 31 + by, '#ffe4a0'); put(35, 34 + by, p.light);
  }
  // Near feet and toe marks.
  const fy = asleep ? 43 : stretch ? 44 : 44 + bob;
  foot((stretch ? 23 - stretchAmount : 23) + stride, fy - nearLift, p.fur);
  foot(42 - stride, fy - farLift, p.fur);
  put(21 + stride, fy - nearLift, p.deep); put(24 + stride, fy - nearLift, p.deep);
  put(40 - stride, fy - farLift, p.deep); put(43 - stride, fy - farLift, p.deep);
  // Head is drawn on top of the shoulders.
  const hy = bob + (asleep ? 8 : eating ? 4 + (f % 2) : stretch ? 2 + stretchAmount : 0);
  const hx = stretch ? -stretchAmount : 0;
  const P = (pts, c) => poly(pts.map(([x,y]) => [x+hx,y+hy]), c);
  const R = (x,y,w,h,c) => rect(x+hx,y+hy,w,h,c);
  const E = (x,y,rx,ry,c) => ellipse(x+hx,y+hy,rx,ry,c);
  // Ears with stepped edges and inner ear highlights.
  P([[10,19],[9,8],[10,5],[13,5],[21,12],[29,11],[35,5],[38,6],[40,17],[37,21]], p.ink);
  P([[11,17],[11,8],[12,7],[19,13],[20,16]], p.fur);
  P([[30,14],[36,7],[38,9],[38,17]], p.mid);
  P([[12,10],[13,10],[18,15],[13,15]], p.ear);
  P([[32,14],[36,10],[37,15]], p.ear);
  R(12, 8, 2, 1, p.light); R(35, 8, 2, 1, p.light);
  // Cheek silhouette.
  P([[13,15],[18,12],[28,12],[34,14],[38,18],[40,23],[40,28],[37,32],[32,35],[19,35],[13,32],[9,28],[9,22]], p.ink);
  P([[13,17],[19,14],[28,14],[34,16],[37,19],[38,25],[37,29],[33,32],[27,33],[19,33],[14,30],[11,27],[11,22]], p.shade);
  P([[13,18],[19,15],[28,15],[34,17],[36,20],[36,26],[33,29],[27,31],[18,30],[13,27],[12,23]], p.fur);
  R(16, 17, 5, 1, p.light); R(14, 19, 3, 1, p.light);
  // Forehead stripes and optional stars.
  R(21, 14, 2, 3, p.mark); R(24, 14, 2, 4, p.mark); R(27, 15, 2, 2, p.mark);
  if (skin === 'cosmic') { put(25+hx,16+hy,'#ffe6a8'); put(31+hx,19+hy,p.light); }
  const closed = asleep || happy || (!moving && !eating && f === 7);
  if (closed) {
    if (happy) {
      line(15+hx,24+hy,17+hx,22+hy,p.ink); line(17+hx,22+hy,19+hx,24+hy,p.ink);
      line(29+hx,24+hy,31+hx,22+hy,p.ink); line(31+hx,22+hy,33+hx,24+hy,p.ink);
    } else {
      R(15,24,5,1,p.ink); R(29,24,5,1,p.ink);
      R(16,25,3,1,p.ink); R(30,25,3,1,p.ink);
    }
  } else {
    E(18,24,3,4,p.ink); E(31,24,3,4,p.ink);
    R(16,24,4,3,p.eye); R(29,24,4,3,p.eye);
    R(17,21,2,2,p.light); R(30,21,2,2,p.light);
    R(18,24,1,2,p.ink); R(31,24,1,2,p.ink);
  }
  R(13,27,4,2,p.blush); R(33,27,4,2,p.blush);
  R(23,27,3,1,p.ear); R(24,28,1,1,p.ink);
  R(21,29,2,1,p.deep); R(26,29,2,1,p.deep);
  line(8+hx,26+hy,13+hx,27+hy,p.deep); line(8+hx,30+hy,13+hx,29+hy,p.deep);
  line(36+hx,27+hy,41+hx,26+hy,p.deep); line(36+hx,29+hy,41+hx,30+hy,p.deep);
  // A tiny collar bell.
  rect(29+hx, 34+hy, 4, 1, '#c07399');
  rect(30+hx, 35+hy, 3, 3, p.ink); rect(30+hx, 35+hy, 2, 2, '#f3c76f');
  if (eating) {
    poly([[8,43],[29,43],[27,48],[12,48]],p.ink);
    poly([[10,44],[27,44],[25,47],[13,47]],'#81a9cc');
    rect(10,42,18,2,p.deep); rect(12,42,14,1,'#b97b51');
  }
  if (happy) {
    star(7, 12 + wave, '#f3c76f'); star(46, 12 - wave, p.light);
    rect(46, 17 - wave, 2, 1, '#f3c76f');
  }
  if (asleep) {
    const z = f < 4 ? 0 : 1;
    line(43, 12-z, 47, 12-z, p.deep); line(47, 12-z, 43, 16-z, p.deep); line(43, 16-z, 47, 16-z, p.deep);
    line(49, 7-z, 53, 7-z, p.deep); line(53, 7-z, 49, 10-z, p.deep); line(49, 10-z, 53, 10-z, p.deep);
  }
  if (direction < 0) return pixels;
  const flipped = Array(pixels.length);
  for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
    flipped[y * WIDTH + x] = pixels[y * WIDTH + WIDTH - 1 - x];
  }
  return flipped;
}
