import { PET_AREA } from '../shared/model.mjs';
const stage = document.querySelector('#stage');
const artwork = document.querySelector('#artwork');
const pet = document.querySelector('#pet');
const bubble = document.querySelector('#speech');
const api = window.pixelCat;
const mask = document.createElement('canvas');
mask.width = PET_AREA.width; mask.height = PET_AREA.height;
const ctx = mask.getContext('2d', { willReadFrequently: true });
let state, artSkin, loadVersion = 0, alpha, hit = null, pointer = null, pendingClick = null;
function makeMask(image) {
  ctx.clearRect(0, 0, mask.width, mask.height);
  const ratio = Math.min(mask.width / image.naturalWidth, mask.height / image.naturalHeight);
  const w = image.naturalWidth * ratio, h = image.naturalHeight * ratio;
  ctx.drawImage(image, (mask.width-w)/2, (mask.height-h)/2, w, h);
  try { alpha = ctx.getImageData(0, 0, mask.width, mask.height).data; }
  catch { alpha = null; }
}
async function loadArt(skin) {
  const version = ++loadVersion;
  try {
    const art = await api.getPetArt();
    if (version !== loadVersion || art.skin !== state.skin) return;
    artwork.querySelector('#pet-art')?.remove();
    pet.hidden = !!art.svg;
    if (art.svg) {
      const parsed = new DOMParser().parseFromString(art.svg, 'image/svg+xml');
      if (parsed.querySelector('parsererror')) throw new Error('插画格式错误');
      const svg = document.importNode(parsed.documentElement, true);
      svg.id = 'pet-art';
      artwork.append(svg);
    } else {
      pet.src = art.src;
    }
    const maskImage = new Image();
    maskImage.onload = () => { if (version === loadVersion) makeMask(maskImage); };
    maskImage.src = art.src;
  } catch (error) {
    if (version !== loadVersion) return;
    console.error('宠物图片加载失败', error);
    artwork.querySelector('#pet-art')?.remove();
    pet.hidden = false;
    pet.src = '../../assets/pets/white.svg';
    alpha = null;
  }
}
function receive(next) {
  state = next;
  stage.dataset.action = state.action;
  stage.classList.toggle('flip', state.direction > 0);
  stage.classList.toggle('still', state.prefs.reducedMotion);
  const text = state.speech || '';
  if (bubble.firstElementChild.textContent !== text) bubble.firstElementChild.textContent = text;
  bubble.hidden = !text || !state.visible;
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
