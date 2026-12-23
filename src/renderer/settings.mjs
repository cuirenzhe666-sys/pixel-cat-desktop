import { paint } from './paint.mjs';

const api = window.pixelCat;
const skinButtons = [...document.querySelectorAll('[data-skin]')];
for (const button of skinButtons) {
  paint(button.querySelector('canvas'), button.dataset.skin, 'idle', 0);
  button.addEventListener('click', () => api.setSkin(button.dataset.skin));
}
for (const key of ['alwaysOnTop', 'autonomous', 'reducedMotion']) {
  document.getElementById(key).addEventListener('change', event => api.setPrefs({ [key]: event.target.checked }));
}
document.getElementById('scale').addEventListener('change', event => api.setPrefs({ scale: Number(event.target.value) }));
function update(state) {
  for (const key of ['hunger', 'mood', 'energy']) {
    const value = Math.round(state.stats[key]);
    document.getElementById(key).value = value;
    document.getElementById(key + '-value').textContent = value + '%';
  }
  for (const button of skinButtons) button.setAttribute('aria-pressed', String(button.dataset.skin === state.skin));
  for (const key of ['alwaysOnTop', 'autonomous', 'reducedMotion']) document.getElementById(key).checked = state.prefs[key];
  document.getElementById('scale').value = String(state.prefs.scale);
}
api.onState(update);
api.getState().then(update);
