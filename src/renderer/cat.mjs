import { BASE_SIZE } from '../shared/model.mjs';
const stage = document.querySelector('#stage');
const pet = document.querySelector('#pet');
const api = window.pixelCat;
const mask = document.createElement('canvas');
mask.width = BASE_SIZE.width; mask.height = BASE_SIZE.height;
const ctx = mask.getContext('2d', { willReadFrequently: true });
let state, artSkin, loadVersion = 0, alpha, hit = null, pointer = null, pendingClick = null;
function makeMask() {
  ctx.clearRect(0, 0, mask.width, mask.height);
  const ratio = Math.min(mask.width / pet.naturalWidth, mask.height / pet.naturalHeight);
  const w = pet.naturalWidth * ratio, h = pet.naturalHeight * ratio;
  ctx.drawImage(pet, (mask.width-w)/2, (mask.height-h)/2, w, h);
  try { alpha = ctx.getImageData(0, 0, mask.width, mask.height).data; }
  catch { alpha = null; }
}
pet.addEventListener('load', makeMask);
async function loadArt(skin) {
  const version = ++loadVersion;
  try {
    const art = await api.getPetArt();
    if (version !== loadVersion || art.skin !== state.skin) return;
    pet.src = art.src;
  } catch (error) {
    if (version !== loadVersion) return;
    console.error('宠物图片加载失败', error);
    pet.src = '../../assets/pets/white.svg';
  }
}
function receive(next) {
  state = next;
  stage.dataset.action = state.action;
  stage.classList.toggle('flip', state.direction > 0);
  stage.classList.toggle('still', state.prefs.reducedMotion);
  if (artSkin !== state.skin) { artSkin = state.skin; loadArt(state.skin); }
}
api.onState(receive);
api.getState().then(receive);
function opaque(event) {
  const bounds = stage.getBoundingClientRect();
  let x = Math.floor((event.clientX - bounds.left) / bounds.width * mask.width);
  const y = Math.floor((event.clientY - bounds.top) / bounds.height * mask.height);
  if (state?.direction > 0) x = mask.width - 1 - x;
  if (x < 0 || y < 0 || x >= mask.width || y >= mask.height) return false;
  return alpha ? alpha[(y * mask.width + x) * 4 + 3] > 20 : x > 40 && x < 230 && y > 30 && y < 190;
}
function updateHit(value) { if (value !== hit) { hit = value; api.hit(value); } }
window.addEventListener('mousemove', event => { if (!pointer) updateHit(opaque(event)); });
document.documentElement.addEventListener('mouseleave', () => { if (!pointer) updateHit(false); });
stage.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !opaque(event) || pointer) return;
  event.preventDefault();
  stage.setPointerCapture(event.pointerId);
  pointer = { id: event.pointerId, started: api.dragStart() };
});
async function endPointer(event) {
  if (!pointer || pointer.id !== event.pointerId) return;
  const current = pointer; pointer = null;
  await current.started;
  const moved = await api.dragEnd();
  if (moved || event.type === 'pointercancel' || event.type === 'lostpointercapture') return;
  if (pendingClick) { clearTimeout(pendingClick); pendingClick = null; api.double(); }
  else pendingClick = setTimeout(() => { pendingClick = null; api.pet(); }, 270);
}
for (const name of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(name, endPointer);
stage.addEventListener('contextmenu', event => { event.preventDefault(); if (opaque(event)) api.menu(); });
