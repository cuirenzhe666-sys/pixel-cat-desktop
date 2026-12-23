const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { loadPokemonArt } = require('./pokemon-art.cjs');
const catalog = require('./shared/pokemon-catalog.json');
const pokemonTypes = require('./shared/pokemon-types.json');

const root = path.join(__dirname, '..');
const catPage = path.join(__dirname, 'renderer', 'cat.html');
const settingsPage = path.join(__dirname, 'renderer', 'settings.html');
const preload = path.join(__dirname, 'preload.cjs');
const pets = new Map();
const pairCooldowns = new Map();
let model, dialogue, state, settings, tray, modelFile, selectedId;
let visible = true, quitting = false, motionTimer, behaviorTimer, statsTimer, lastStats;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (app.isReady()) showPets(); });
  app.whenReady().then(start).catch(error => {
    console.error('星伴桌宠启动失败', error);
    app.quit();
  });
}

function secureOptions() {
  return { preload, contextIsolation: true, nodeIntegration: false, sandbox: true,
    webSecurity: true, backgroundThrottling: true };
}
function guardWindow(win, page) {
  const expected = pathToFileURL(page).href;
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => { if (url !== expected) event.preventDefault(); });
}
function isSender(event, win) {
  return !!win && !win.isDestroyed() && event.sender === win.webContents &&
    event.senderFrame === win.webContents.mainFrame;
}
function senderPet(event) {
  for (const pet of pets.values()) if (isSender(event, pet.win)) return pet;
  return null;
}
function areas() { return screen.getAllDisplays().map(display => display.workArea); }
function size() { return model.windowSize(state.prefs.scale); }
function areaFor(point) {
  const s = size();
  return model.nearestArea({ x: point.x + s.width / 2, y: point.y + s.height / 2 }, areas());
}
function safePosition(point) { return model.clampPosition(point, size(), areaFor(point)); }
function sameArea(a, b) {
  const x = areaFor(a.position), y = areaFor(b.position);
  return x.x === y.x && x.y === y.y && x.width === y.width && x.height === y.height;
}
function petData(p) {
  return { id: p.id, skin: p.skin, stats: { ...p.stats }, position: { ...p.position } };
}
function save() {
  if (!state || !modelFile) return;
  try {
    const data = { version: 3, prefs: state.prefs, pets: [...pets.values()].map(petData), updatedAt: Date.now() };
    fs.mkdirSync(path.dirname(modelFile), { recursive: true });
    const temp = modelFile + '.tmp';
    fs.writeFileSync(temp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(temp, modelFile);
  } catch (error) { console.error('保存状态失败', error); }
}
function nameOf(p) {
  const id = model.pokemonId(p.skin);
  return id === null ? model.PET_NAMES[p.skin] : (catalog[id - 1]?.zh || '伙伴');
}
function snapshot(p) {
  return { id: p.id, skin: p.skin, prefs: { ...state.prefs }, stats: { ...p.stats },
    action: p.action, direction: p.direction, visible, speech: p.speech };
}
function settingsSnapshot() {
  const p = pets.get(selectedId) || pets.values().next().value;
  return { ...snapshot(p), selectedId: p.id, pets: [...pets.values()].map(q => ({
    ...petData(q), name: nameOf(q)
  })) };
}
function send(win, data) {
  if (win && !win.isDestroyed() && !win.webContents.isLoading()) win.webContents.send('cat:state', data);
}
function broadcast() {
  for (const p of pets.values()) send(p.win, snapshot(p));
  if (settings && !settings.isDestroyed()) send(settings, settingsSnapshot());
}
function clearSpeech(p) {
  clearTimeout(p.speechTimer);
  p.speech = '';
}
function say(p, line) {
  if (!state.prefs.speech || !visible || p.drag || !line) return;
  clearSpeech(p);
  p.speech = line;
  p.lastSpoken = Date.now();
  p.nextSpeechAt = Date.now() + 45000 + Math.random() * 55000;
  p.speechTimer = setTimeout(() => { p.speech = ''; broadcast(); }, Math.min(7500, 4200 + line.length * 80));
  broadcast();
}
function speak(p, context = p.action, force = false) {
  if (!p || !state.prefs.speech || !visible || p.drag || (!force && Date.now() - p.lastSpoken < 12000)) return;
  const id = model.pokemonId(p.skin);
  const line = dialogue.makeDialogue(p.skin, nameOf(p), id === null ? [] : (pokemonTypes[id - 1] || []),
    context, Math.random, p.previousLine);
  p.previousLine = line;
  say(p, line);
}
function setAction(p, action, duration = 0) {
  p.action = action;
  p.until = duration ? Date.now() + duration : 0;
  p.target = null;
  p.friendId = null;
  if (model.MOVING_ACTIONS.includes(action)) {
    p.target = model.chooseDestination(p.position, size(), areaFor(p.position));
  }
  ensureMotion();
  broadcast();
}
function interact(p, kind) {
  if (!p || !model.ACTIONS.includes(kind)) return;
  if (p.drag) finishDrag(p);
  if (kind === 'sleep' && p.action === 'sleep') { setAction(p, 'idle'); return; }
  p.stats = model.applyInteraction(p.stats, kind);
  setAction(p, kind, kind === 'sleep' ? 90000 : model.ACTION_DURATION[kind]);
  speak(p, kind);
  save();
}
function pairKey(a, b) { return [a.id, b.id].sort().join(':'); }
function socialize(a, b, mode = null) {
  if (!a || !b || a === b || !visible || a.drag || b.drag || !sameArea(a, b)) return false;
  const key = pairKey(a, b), now = Date.now();
  if (a.socialUntil > now || b.socialUntil > now) return false;
  if ((pairCooldowns.get(key) || 0) > now) return false;
  pairCooldowns.set(key, now + 45000 + Math.random() * 30000);
  a.socialUntil = b.socialUntil = now + 6500;
  a.direction = b.position.x >= a.position.x ? 1 : -1;
  b.direction = -a.direction;
  a.stats = model.applyInteraction(a.stats, 'play');
  b.stats = model.applyInteraction(b.stats, 'play');
  const actions = model.SOCIAL_ACTIONS[mode ?? Math.floor(Math.random() * model.SOCIAL_ACTIONS.length)] || model.SOCIAL_ACTIONS[0];
  setAction(a, actions[0], 6500);
  setAction(b, actions[1], 6500);
  const id = model.pokemonId(a.skin);
  say(a, dialogue.makeSocialDialogue(a.skin, nameOf(a), nameOf(b), id === null ? [] : (pokemonTypes[id - 1] || [])));
  say(b, dialogue.makeSocialDialogue(b.skin, nameOf(b), nameOf(a), [], true));
  save();
  return true;
}
function findBuddy(p, automatic = false) {
  const candidates = [...pets.values()].filter(q => q !== p && sameArea(p, q) &&
    (!automatic || (!q.drag && q.action !== 'sleep')) &&
    !(q.socialUntil > Date.now()) &&
    (pairCooldowns.get(pairKey(p, q)) || 0) <= Date.now());
  candidates.sort((a, b) => model.petDistance(p, a) - model.petDistance(p, b));
  const buddy = candidates[0];
  if (!buddy) { if (!automatic) say(p, '等伙伴准备好了再一起玩吧。'); return; }
  if (model.petDistance(p, buddy) <= size().width * 0.65) { socialize(p, buddy); return; }
  setAction(p, 'walk', 60000);
  p.friendId = buddy.id;
  ensureMotion();
}
function ensureMotion() {
  const needed = visible && [...pets.values()].some(p => p.drag || model.MOVING_ACTIONS.includes(p.action));
  if (needed && !motionTimer) motionTimer = setInterval(tickMotion, 50);
  if (!needed && motionTimer) { clearInterval(motionTimer); motionTimer = null; }
}
function tickMotion() {
  for (const p of pets.values()) {
    if (!p.win || p.win.isDestroyed()) continue;
    if (p.drag) {
      const cursor = screen.getCursorScreenPoint();
      if (Math.hypot(cursor.x - p.drag.startX, cursor.y - p.drag.startY) > 4) p.drag.moved = true;
      if (p.drag.moved) movePet(p, safePosition({ x: cursor.x - p.drag.dx, y: cursor.y - p.drag.dy }));
      continue;
    }
    if (!model.MOVING_ACTIONS.includes(p.action)) continue;
    if (p.friendId) {
      const buddy = pets.get(p.friendId);
      if (!buddy || !sameArea(p, buddy)) { setAction(p, 'idle', 3000); continue; }
      if (model.petDistance(p, buddy) <= size().width * 0.65 && socialize(p, buddy)) continue;
      const offset = p.position.x < buddy.position.x ? -1 : 1;
      p.target = safePosition({ x: buddy.position.x + offset * size().width * 0.55, y: buddy.position.y });
    }
    if (!p.target) continue;
    const target = model.clampPosition(p.target, size(), areaFor(p.position));
    const dx = target.x - p.position.x;
    const facing = dx < -2 ? -1 : dx > 2 ? 1 : p.direction;
    if (facing !== p.direction) { p.direction = facing; broadcast(); }
    const step = model.stepToward(p.position, target, p.action === 'run' ? 5 : 2);
    movePet(p, step.position);
    if (step.arrived && !p.friendId) p.target = model.chooseDestination(p.position, size(), areaFor(p.position));
    if (step.arrived && p.friendId) setAction(p, 'idle', 3000);
  }
  ensureMotion();
}
function movePet(p, pos) {
  p.position = pos;
  if (p.win && !p.win.isDestroyed()) p.win.setPosition(pos.x, pos.y);
}
function beginDrag(p) {
  if (!p || !visible) return false;
  const cursor = screen.getCursorScreenPoint();
  setAction(p, 'idle');
  p.drag = { dx: cursor.x - p.position.x, dy: cursor.y - p.position.y,
    startX: cursor.x, startY: cursor.y, moved: false };
  ensureMotion();
  return true;
}
function finishDrag(p) {
  if (!p || !p.drag) return false;
  const d = p.drag, cursor = screen.getCursorScreenPoint();
  if (Math.hypot(cursor.x - d.startX, cursor.y - d.startY) > 4) {
    d.moved = true;
    movePet(p, safePosition({ x: cursor.x - d.dx, y: cursor.y - d.dy }));
  }
  p.drag = null;
  ensureMotion(); save();
  return d.moved;
}
function createPet(data) {
  const p = { ...data, position: safePosition(data.position), action: 'idle', direction: -1,
    until: 0, target: null, friendId: null, drag: null, speech: '', lastSpoken: 0,
    previousLine: '', nextSpeechAt: Date.now() + 12000 + Math.random() * 30000,
    nextSocialAt: Date.now() + 20000 + Math.random() * 30000, socialUntil: 0 };
  const win = new BrowserWindow({ ...size(), ...p.position, transparent: true, frame: false,
    resizable: false, movable: false, hasShadow: false, skipTaskbar: true,
    alwaysOnTop: state.prefs.alwaysOnTop, show: false, backgroundColor: '#00000000',
    webPreferences: secureOptions() });
  p.win = win;
  pets.set(p.id, p);
  guardWindow(win, catPage);
  win.webContents.on('did-finish-load', () => { if (visible) win.showInactive(); broadcast(); });
  win.on('close', event => { if (!quitting && pets.has(p.id)) { event.preventDefault(); hidePets(); } });
  win.loadFile(catPage);
  return p;
}
function addPet(skin) {
  if (pets.size >= model.MAX_PETS || !model.isPetId(skin)) return false;
  const reference = pets.get(selectedId) || pets.values().next().value;
  const distance = size().width * 0.75;
  const candidates = [[-1, 0], [1, 0], [0, -0.7], [0, 0.7], [-0.7, -0.5], [0.7, -0.5]]
    .map(([x, y]) => safePosition({ x: reference.position.x + x * distance, y: reference.position.y + y * distance }));
  const separation = position => Math.min(...[...pets.values()].map(p => model.petDistance({ position }, p)));
  const pos = candidates.reduce((best, candidate) => separation(candidate) > separation(best) ? candidate : best);
  const base = model.normalizeState({ skin });
  const p = createPet({ id: model.nextPetId([...pets.values()]), skin, stats: base.stats, position: pos });
  selectedId = p.id;
  save(); rebuildMenus(); broadcast();
  return true;
}
function removePet(id) {
  const p = pets.get(id);
  if (!p || pets.size <= 1) return false;
  finishDrag(p); clearSpeech(p);
  pets.delete(id);
  if (p.win && !p.win.isDestroyed()) p.win.destroy();
  for (const key of pairCooldowns.keys()) if (key.split(':').includes(id)) pairCooldowns.delete(key);
  for (const q of pets.values()) if (q.friendId === id) setAction(q, 'idle', 3000);
  if (selectedId === id) selectedId = pets.keys().next().value;
  ensureMotion(); save(); rebuildMenus(); broadcast();
  return true;
}
function setSkin(p, skin) {
  if (!p || !model.isPetId(skin)) return;
  p.skin = skin;
  clearSpeech(p); p.previousLine = '';
  save(); rebuildMenus(); broadcast();
  speak(p, 'greet', true);
}
async function getPetArt(p) {
  const skin = p.skin, id = model.pokemonId(skin);
  if (id !== null) {
    const bytes = await loadPokemonArt(id, path.join(app.getPath('userData'), 'pokemon-art'));
    return { skin, src: 'data:image/png;base64,' + bytes.toString('base64') };
  }
  const bytes = fs.readFileSync(path.join(root, 'assets', 'pets', skin + '.svg'));
  return { skin, src: 'data:image/svg+xml;base64,' + bytes.toString('base64'), svg: bytes.toString('utf8') };
}
function showPets() {
  visible = true;
  for (const p of pets.values()) if (!p.win.isDestroyed()) p.win.showInactive();
  ensureMotion(); rebuildMenus(); broadcast();
}
function hidePets() {
  for (const p of pets.values()) {
    finishDrag(p); clearSpeech(p);
    if (!p.win.isDestroyed()) p.win.hide();
  }
  visible = false;
  ensureMotion(); save(); rebuildMenus(); broadcast();
}
function openSettings() {
  if (settings && !settings.isDestroyed()) { settings.show(); settings.focus(); return; }
  settings = new BrowserWindow({ width: 560, height: 760, minWidth: 440, minHeight: 520,
    resizable: true, title: '星伴桌宠 · 设置', backgroundColor: '#211834',
    icon: path.join(root, 'assets', 'icon.ico'), webPreferences: secureOptions() });
  guardWindow(settings, settingsPage);
  settings.webContents.on('did-finish-load', broadcast);
  settings.on('closed', () => { settings = null; });
  settings.loadFile(settingsPage);
}
function petMenu(p) {
  return Menu.buildFromTemplate([
    { label: '喂食', click: () => interact(p, 'eat') },
    { label: '抚摸', click: () => interact(p, 'happy') },
    { label: p.action === 'sleep' ? '叫醒伙伴' : '睡觉', click: () => interact(p, 'sleep') },
    { label: '找伙伴玩', enabled: pets.size > 1, click: () => findBuddy(p) },
    { label: '伙伴动作', submenu: model.ACTIONS.filter(a => !['eat', 'sleep', 'happy'].includes(a)).map(a => ({
      label: model.ACTION_NAMES[a], click: () => interact(p, a)
    })) },
    { label: '说句话', enabled: state.prefs.speech, click: () => speak(p, p.action, true) },
    { type: 'separator' },
    { label: '添加同款伙伴', enabled: pets.size < model.MAX_PETS, click: () => addPet(p.skin) },
    { label: '移除此伙伴', enabled: pets.size > 1, click: () => removePet(p.id) },
    { label: '设置与伙伴管理', click: () => { selectedId = p.id; openSettings(); broadcast(); } },
    { label: '退出', click: () => app.quit() }
  ]);
}
function rebuildMenus() {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: visible ? '隐藏全部伙伴' : '显示全部伙伴', click: visible ? hidePets : showPets },
    { label: '添加白猫', enabled: pets.size < model.MAX_PETS, click: () => { addPet('white'); if (!visible) showPets(); } },
    { label: '设置与伙伴管理', click: openSettings },
    { type: 'separator' }, { label: '退出', click: () => app.quit() }
  ]));
}
function applyPrefs(patch) {
  if (!patch || typeof patch !== 'object') return;
  const prefs = { ...state.prefs };
  for (const key of ['alwaysOnTop', 'autonomous', 'reducedMotion', 'speech']) {
    if (typeof patch[key] === 'boolean') prefs[key] = patch[key];
  }
  if (model.SCALES.includes(patch.scale)) prefs.scale = patch.scale;
  const scaleChanged = prefs.scale !== state.prefs.scale;
  state.prefs = prefs;
  for (const p of pets.values()) {
    p.win.setAlwaysOnTop(prefs.alwaysOnTop, 'floating');
    if (scaleChanged) {
      p.position = safePosition(p.position);
      p.win.setBounds({ ...p.position, ...size() });
      if (model.MOVING_ACTIONS.includes(p.action)) setAction(p, p.action, Math.max(1000, p.until - Date.now()));
    }
    if (!prefs.autonomous && model.MOVING_ACTIONS.includes(p.action)) setAction(p, 'idle');
    if (!prefs.speech) clearSpeech(p);
  }
  save(); rebuildMenus(); broadcast();
}
function registerIPC() {
  ipcMain.handle('cat:get', event => {
    const p = senderPet(event);
    if (p) return snapshot(p);
    if (isSender(event, settings)) return settingsSnapshot();
    throw new Error('Invalid sender');
  });
  ipcMain.handle('cat:drag-start', event => beginDrag(senderPet(event)));
  ipcMain.handle('cat:drag-end', event => finishDrag(senderPet(event)));
  ipcMain.on('cat:hit', (event, hit) => {
    const p = senderPet(event);
    if (p && typeof hit === 'boolean' && !p.drag) p.win.setIgnoreMouseEvents(!hit, { forward: true });
  });
  ipcMain.on('cat:menu', event => { const p = senderPet(event); if (p) petMenu(p).popup({ window: p.win }); });
  ipcMain.on('cat:pet', event => interact(senderPet(event), 'happy'));
  ipcMain.on('cat:double', event => interact(senderPet(event), 'stretch'));
  ipcMain.on('cat:prefs', (event, patch) => { if (isSender(event, settings)) applyPrefs(patch); });
  ipcMain.on('cat:skin', (event, skin) => { if (isSender(event, settings)) setSkin(pets.get(selectedId), skin); });
  ipcMain.handle('cat:select-pet', (event, id) => {
    if (!isSender(event, settings) || !pets.has(id)) return false;
    selectedId = id; broadcast(); return true;
  });
  ipcMain.handle('cat:add-pet', (event, skin) => {
    if (!isSender(event, settings)) return false;
    const added = addPet(skin || pets.get(selectedId).skin);
    if (added && !visible) showPets();
    return added;
  });
  ipcMain.handle('cat:remove-pet', (event, id) => isSender(event, settings) && removePet(id));
  ipcMain.handle('cat:art', event => {
    const p = senderPet(event) || (isSender(event, settings) ? pets.get(selectedId) : null);
    if (!p) throw new Error('Invalid sender');
    return getPetArt(p);
  });
  ipcMain.handle('cat:catalog', event => {
    if (!isSender(event, settings)) throw new Error('Invalid sender');
    return catalog;
  });
  ipcMain.handle('cat:select-pokemon', async (event, id) => {
    if (!isSender(event, settings) || !Number.isInteger(id) || !catalog.some(p => p.id === id)) {
      throw new Error('无效宝可梦编号');
    }
    const target = pets.get(selectedId);
    await loadPokemonArt(id, path.join(app.getPath('userData'), 'pokemon-art'));
    if (pets.get(target.id) === target) setSkin(target, 'pokemon:' + id);
    return true;
  });
}
function reposition() {
  for (const p of pets.values()) movePet(p, safePosition(p.position));
  save();
}
async function start() {
  model = await import('./shared/model.mjs');
  dialogue = await import('./shared/dialogue.mjs');
  app.setAppUserModelId('io.github.endlessillusion.pixelcat');
  modelFile = path.join(app.getPath('userData'), 'cat-state.json');
  let raw = {};
  try { raw = JSON.parse(fs.readFileSync(modelFile, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') console.error('读取状态失败，使用默认值', error); }
  state = model.normalizeDesktop(raw);
  const area = screen.getPrimaryDisplay().workArea, s = size();
  const elapsed = Math.max(0, (Date.now() - state.updatedAt) / 1000);
  for (const data of state.pets) {
    data.stats = model.advanceStats(data.stats, elapsed, 'idle');
    data.position ||= { x: area.x + area.width - s.width - 24, y: area.y + area.height - s.height - 12 };
    createPet(data);
  }
  selectedId = pets.keys().next().value;
  registerIPC();
  tray = new Tray(nativeImage.createFromPath(path.join(root, 'assets', 'tray.png')));
  tray.setToolTip('星伴桌宠');
  tray.on('double-click', () => visible ? hidePets() : showPets());
  rebuildMenus();
  lastStats = Date.now();
  statsTimer = setInterval(() => {
    const now = Date.now();
    for (const p of pets.values()) p.stats = model.advanceStats(p.stats, (now - lastStats) / 1000, p.action);
    lastStats = now;
    save(); broadcast();
  }, 15000);
  behaviorTimer = setInterval(() => {
    if (!visible) return;
    const now = Date.now();
    for (const p of pets.values()) {
      if (p.drag) continue;
      if (state.prefs.autonomous && pets.size > 1 && now >= p.nextSocialAt && !(p.socialUntil > now) &&
        p.stats.energy > 30 && !p.friendId && ['idle', 'walk', 'run', 'curious'].includes(p.action)) {
        p.nextSocialAt = now + 55000 + Math.random() * 55000;
        findBuddy(p, true);
      }
      if (state.prefs.autonomous && now >= p.nextSpeechAt && p.action !== 'sleep') {
        speak(p); p.nextSpeechAt = now + 45000 + Math.random() * 55000;
      }
      if (p.until && now >= p.until) setAction(p, 'idle');
      else if (!p.until && state.prefs.autonomous) {
        const next = model.chooseBehavior(p.stats);
        setAction(p, next, model.ACTION_DURATION[next]);
      }
    }
    if (!state.prefs.autonomous) return;
    const list = [...pets.values()];
    const socialReady = p => !p.drag && ['idle', 'walk', 'run', 'curious', 'sniff'].includes(p.action);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (socialReady(a) && socialReady(b) && sameArea(a, b) &&
        model.petDistance(a, b) <= size().width * 0.65 && Math.random() < 0.35) socialize(a, b);
    }
  }, 1000);
  screen.on('display-metrics-changed', reposition);
  screen.on('display-removed', reposition);
  screen.on('display-added', reposition);
  if (process.argv.includes('--dev')) openSettings();
}
app.on('before-quit', () => {
  quitting = true;
  for (const p of pets.values()) { finishDrag(p); clearSpeech(p); }
  clearInterval(motionTimer); clearInterval(statsTimer); clearInterval(behaviorTimer);
  save();
  if (tray) tray.destroy();
});
app.on('window-all-closed', () => { /* The tray keeps the application available. */ });
module.exports = { openSettings, findBuddy: id => findBuddy(pets.get(id)),
  socialize: (a, b, mode) => socialize(pets.get(a), pets.get(b), mode),
  interact: (id, kind) => interact(pets.get(id), kind), speak: (id, context) => speak(pets.get(id), context, true) };
