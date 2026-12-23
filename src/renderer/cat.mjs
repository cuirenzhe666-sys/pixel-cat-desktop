import { paint } from './paint.mjs';
import { WIDTH, HEIGHT } from '../shared/sprite.mjs';

const canvas = document.querySelector('#cat');
let state, image, timer, lastKey = '', started = Date.now();
let hit = null, pointer = null, pendingClick = null;
const api = window.pixelCat;
const sequences = {
  idle: [[0,350],[1,350],[2,350],[1,350],[0,1500],[7,160],[0,800]],
  walk: Array.from({length: 8}, (_, i) => [i, 120]),
  run: Array.from({length: 8}, (_, i) => [i, 75]),
  sleep: [[0,700],[1,700],[2,700],[1,700]],
  stretch: [[0,500],[1,500],[2,500],[3,500]],
  eat: [[0,220],[1,220],[2,220],[3,220]],
  happy: [[0,130],[1,130],[2,130],[3,130]]
};
function draw() {
  clearTimeout(timer);
  if (!state || !state.visible || document.hidden) return;
  const seq = sequences[state.action] || sequences.idle;
  const duration = seq.reduce((sum, item) => sum + item[1], 0);
  let time = (Date.now() - started) % duration;
  let frame = 0, delay = 1000;
  if (!state.prefs.reducedMotion) {
    for (const [f, ms] of seq) {
      if (time < ms) { frame = f; delay = ms - time; break; }
      time -= ms;
    }
  }
  const key = [state.skin, state.action, frame, state.direction].join('/');
  if (key !== lastKey) {
    image = paint(canvas, state.skin, state.action, frame, state.direction);
    lastKey = key;
  }
  if (!state.prefs.reducedMotion) timer = setTimeout(draw, Math.max(16, delay));
}
function receive(next) {
  if (!state || next.action !== state.action) started = Date.now();
  state = next;
  draw();
}
api.onState(receive);
api.getState().then(receive);
document.addEventListener('visibilitychange', draw);
function isOpaque(event) {
  if (!image) return false;
  const bounds = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - bounds.left) / bounds.width * WIDTH);
  const y = Math.floor((event.clientY - bounds.top) / bounds.height * HEIGHT);
  return x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT && image.data[(y * WIDTH + x) * 4 + 3] > 0;
}
function updateHit(value) {
  if (value !== hit) { hit = value; api.hit(value); }
}
window.addEventListener('mousemove', event => { if (!pointer) updateHit(isOpaque(event)); });
document.documentElement.addEventListener('mouseleave', () => { if (!pointer) updateHit(false); });
canvas.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !isOpaque(event) || pointer) return;
  event.preventDefault();
  canvas.setPointerCapture(event.pointerId);
  pointer = { id: event.pointerId, started: api.dragStart() };
});
async function endPointer(event) {
  if (!pointer || pointer.id !== event.pointerId) return;
  const current = pointer;
  pointer = null;
  await current.started;
  const moved = await api.dragEnd();
  if (moved || event.type === 'pointercancel' || event.type === 'lostpointercapture') return;
  if (pendingClick) {
    clearTimeout(pendingClick); pendingClick = null; api.double();
  } else {
    pendingClick = setTimeout(() => { pendingClick = null; api.pet(); }, 270);
  }
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('lostpointercapture', endPointer);
canvas.addEventListener('contextmenu', event => {
  event.preventDefault();
  if (isOpaque(event)) api.menu();
});
