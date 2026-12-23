import { SKINS, PET_NAMES, pokemonId } from '../shared/model.mjs';
const api = window.pixelCat;
const pets = document.querySelector('#pets');
const select = document.querySelector('#catalog');
const search = document.querySelector('#search');
const consent = document.querySelector('#consent');
const button = document.querySelector('#select-pokemon');
const message = document.querySelector('#message');
const preview = document.querySelector('#current-art');
let catalog = [], currentSkin, loading = false, previewVersion = 0;
for (const skin of SKINS) {
  const card = document.createElement('button');
  card.type = 'button'; card.className = 'pet-card'; card.dataset.skin = skin;
  card.setAttribute('aria-pressed', 'false');
  const image = document.createElement('img');
  image.src = '../../assets/pets/' + skin + '.svg'; image.alt = '';
  const label = document.createElement('span'); label.textContent = PET_NAMES[skin];
  card.append(image, label);
  card.addEventListener('click', () => api.setSkin(skin));
  pets.append(card);
}
function options() {
  const query = search.value.trim().toLocaleLowerCase();
  const previous = Number(select.value) || 25;
  const matches = catalog.filter(p => !query || p.zh.includes(query) ||
    p.en.toLocaleLowerCase().includes(query) || String(p.id).padStart(4, '0').includes(query));
  const fragment = document.createDocumentFragment();
  for (const p of matches) {
    const item = document.createElement('option');
    item.value = String(p.id); item.textContent = '#' + String(p.id).padStart(4, '0') + '  ' + p.zh + ' · ' + p.en;
    fragment.append(item);
  }
  select.replaceChildren(fragment);
  if (matches.some(p => p.id === previous)) select.value = String(previous);
  button.disabled = loading || !consent.checked || !select.value;
  if (!matches.length) message.textContent = '没有匹配的伙伴。';
  else if (message.textContent === '没有匹配的伙伴。') message.textContent = '';
}
search.addEventListener('input', options);
consent.addEventListener('change', () => { button.disabled = loading || !consent.checked || !select.value; });
select.addEventListener('change', () => { button.disabled = loading || !consent.checked || !select.value; });
button.addEventListener('click', async () => {
  if (loading || !consent.checked || !select.value) return;
  loading = true; button.disabled = true; search.disabled = select.disabled = true;
  for (const card of pets.children) card.disabled = true;
  message.textContent = '正在加载原画…';
  try {
    await api.selectPokemon(Number(select.value));
    message.textContent = '伙伴已切换。';
  } catch (error) {
    message.textContent = '加载失败，请检查网络或选择其他伙伴。';
    console.error(error);
  } finally {
    loading = false; search.disabled = select.disabled = false;
    for (const card of pets.children) card.disabled = false;
    button.disabled = !consent.checked || !select.value;
  }
});
for (const key of ['alwaysOnTop','autonomous','reducedMotion']) {
  document.getElementById(key).addEventListener('change', event => api.setPrefs({ [key]: event.target.checked }));
}
document.querySelector('#scale').addEventListener('change', event => api.setPrefs({ scale: Number(event.target.value) }));
function update(state) {
  for (const key of ['hunger','mood','energy']) {
    const value = Math.round(state.stats[key]);
    document.getElementById(key).value = value;
    document.getElementById(key + '-value').textContent = value + '%';
  }
  for (const card of pets.children) card.setAttribute('aria-pressed', String(card.dataset.skin === state.skin));
  for (const key of ['alwaysOnTop','autonomous','reducedMotion']) document.getElementById(key).checked = state.prefs[key];
  document.querySelector('#scale').value = String(state.prefs.scale);
  const id = pokemonId(state.skin);
  const entry = id === null ? null : catalog.find(p => p.id === id);
  document.querySelector('#current-name').textContent = id === null ? PET_NAMES[state.skin] : (entry?.zh || '#' + id);
  if (currentSkin === state.skin) return;
  currentSkin = state.skin;
  const version = ++previewVersion;
  if (id === null) preview.src = '../../assets/pets/' + state.skin + '.svg';
  else api.getPetArt().then(art => {
    if (version === previewVersion && art.skin === currentSkin) preview.src = art.src;
  }).catch(() => { if (version === previewVersion) preview.removeAttribute('src'); });
}
api.onState(update);
api.getState().then(update);
api.getCatalog().then(data => {
  catalog = data; options();
  if (currentSkin && pokemonId(currentSkin) !== null) {
    document.querySelector('#current-name').textContent = catalog.find(p => p.id === pokemonId(currentSkin))?.zh || currentSkin;
  }
}).catch(() => { message.textContent = '图鉴加载失败，请重启应用。'; });
