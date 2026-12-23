const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { loadPokemonArt } = require('./pokemon-art.cjs');
const catalog = require('./shared/pokemon-catalog.json');

const root = path.join(__dirname, '..');
const catPage = path.join(__dirname, 'renderer', 'cat.html');
const settingsPage = path.join(__dirname, 'renderer', 'settings.html');
const preload = path.join(__dirname, 'preload.cjs');
let model, state, cat, settings, tray, modelFile;
let action = 'idle', direction = -1, until = 0, visible = true;
let movementTimer, dragTimer, drag, behaviorTimer, statsTimer, lastStats;
let quitting = false;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (app.isReady()) showCat(); });
  app.whenReady().then(start).catch(error => {
    console.error('Pixel Cat 启动失败', error);
    app.quit();
  });
}

function secureOptions() {
  return {
    preload, contextIsolation: true, nodeIntegration: false, sandbox: true,
    webSecurity: true, backgroundThrottling: true
  };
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
function areas() { return screen.getAllDisplays().map(display => display.workArea); }
function safePosition(point) {
  const size = model.windowSize(state.prefs.scale);
  const center = { x: point.x + size.width / 2, y: point.y + size.height / 2 };
  return model.clampPosition(point, size, model.nearestArea(center, areas()));
}
function save() {
  if (!state || !modelFile) return;
  state.updatedAt = Date.now();
  try {
    fs.mkdirSync(path.dirname(modelFile), { recursive: true });
    const temp = modelFile + '.tmp';
    fs.writeFileSync(temp, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(temp, modelFile);
  } catch (error) { console.error('保存状态失败', error); }
}
function load() {
  let raw = {};
  try { raw = JSON.parse(fs.readFileSync(modelFile, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') console.error('读取状态失败，使用默认值', error); }
  state = model.normalizeState(raw);
  if (raw && raw.updatedAt) {
    state.stats = model.advanceStats(state.stats, (Date.now() - state.updatedAt) / 1000, 'idle');
  }
  const area = screen.getPrimaryDisplay().workArea;
  const size = model.windowSize(state.prefs.scale);
  state.position = safePosition(state.position || {
    x: area.x + area.width - size.width - 24,
    y: area.y + area.height - size.height - 12
  });
}
function snapshot() {
  return { skin: state.skin, prefs: { ...state.prefs }, stats: { ...state.stats }, action, direction, visible };
}
function broadcast() {
  const data = snapshot();
  for (const win of [cat, settings]) {
    if (win && !win.isDestroyed() && !win.webContents.isLoading()) win.webContents.send('cat:state', data);
  }
}
function setAction(next, duration = 0) {
  const sleepChanged = (action === 'sleep') !== (next === 'sleep');
  action = next;
  until = duration ? Date.now() + duration : 0;
  updateMovement();
  if (sleepChanged) rebuildMenus();
  broadcast();
}
function stopMovement() {
  if (movementTimer) clearInterval(movementTimer);
  movementTimer = null;
}
function updateMovement() {
  stopMovement();
  if (!visible || drag || !['walk', 'run'].includes(action)) return;
  movementTimer = setInterval(() => {
    if (!cat || cat.isDestroyed()) return;
    const [x, y] = cat.getPosition();
    const size = model.windowSize(state.prefs.scale);
    const center = { x: x + size.width / 2, y: y + size.height / 2 };
    const area = model.nearestArea(center, areas());
    const step = action === 'run' ? 5 : 2;
    const target = model.clampPosition({ x: x + direction * step, y }, size, area);
    if (target.x === x) {
      direction *= -1;
      broadcast();
    } else {
      cat.setPosition(target.x, target.y);
      state.position = target;
    }
  }, 50);
}
function interact(kind) {
  if (!['eat', 'happy', 'sleep', 'stretch'].includes(kind)) return;
  if (drag) finishDrag();
  if (kind === 'sleep' && action === 'sleep') { setAction('idle'); return; }
  state.stats = model.applyInteraction(state.stats, kind);
  const durations = { eat: 6000, happy: 3500, sleep: 90000, stretch: 4500 };
  setAction(kind, durations[kind]);
  save();
}
function showCat() {
  if (!cat || cat.isDestroyed()) return;
  visible = true;
  cat.showInactive();
  updateMovement();
  rebuildMenus();
  broadcast();
}
function hideCat() {
  if (!cat || cat.isDestroyed()) return;
  if (drag) finishDrag();
  visible = false;
  stopMovement();
  cat.hide();
  save();
  rebuildMenus();
  broadcast();
}
function setSkin(skin) {
  if (!model.isPetId(skin)) return;
  state.skin = skin;
  save(); rebuildMenus(); broadcast();
}
async function getPetArt() {
  const skin = state.skin;
  const id = model.pokemonId(skin);
  if (id !== null) {
    const bytes = await loadPokemonArt(id, path.join(app.getPath('userData'), 'pokemon-art'));
    return { skin, src: 'data:image/png;base64,' + bytes.toString('base64') };
  }
  const bytes = fs.readFileSync(path.join(root, 'assets', 'pets', skin + '.svg'));
  return { skin, src: 'data:image/svg+xml;base64,' + bytes.toString('base64') };
}
function openSettings() {
  if (settings && !settings.isDestroyed()) { settings.show(); settings.focus(); return; }
  settings = new BrowserWindow({
    width: 560, height: 720, minWidth: 440, minHeight: 520, resizable: true,
    title: '星伴桌宠 · 设置', backgroundColor: '#211834',
    icon: path.join(root, 'assets', 'icon.ico'), webPreferences: secureOptions()
  });
  guardWindow(settings, settingsPage);
  settings.webContents.on('did-finish-load', broadcast);
  if (process.argv.includes('--dev')) settings.webContents.openDevTools({ mode: 'detach' });
  settings.on('closed', () => { settings = null; });
  settings.loadFile(settingsPage);
}
function makeMenu(includeVisibility) {
  const items = [];
  if (includeVisibility) items.push({ label: visible ? '隐藏猫咪' : '显示猫咪', click: visible ? hideCat : showCat }, { type: 'separator' });
  items.push(
    { label: '喂食', click: () => interact('eat') },
    { label: '抚摸', click: () => interact('happy') },
    { label: action === 'sleep' ? '叫醒猫咪' : '睡觉', click: () => interact('sleep') },
    { label: '切换宠物', submenu: [
      ...model.SKINS.map(skin => ({
        label: model.PET_NAMES[skin], type: 'radio', checked: state.skin === skin, click: () => setSkin(skin)
      })),
      { type: 'separator' }, { label: '打开宝可梦图鉴…', click: openSettings }
    ] },
    { type: 'separator' },
    { label: '设置', click: openSettings },
    { label: '退出', click: () => app.quit() }
  );
  return Menu.buildFromTemplate(items);
}
function rebuildMenus() { if (tray) tray.setContextMenu(makeMenu(true)); }
function popupMenu() {
  rebuildMenus();
  if (cat && !cat.isDestroyed()) makeMenu(false).popup({ window: cat });
}
function applyPrefs(patch) {
  if (!patch || typeof patch !== 'object') return;
  const prefs = { ...state.prefs };
  for (const key of ['alwaysOnTop', 'autonomous', 'reducedMotion']) {
    if (typeof patch[key] === 'boolean') prefs[key] = patch[key];
  }
  if (model.SCALES.includes(patch.scale)) prefs.scale = patch.scale;
  const scaleChanged = prefs.scale !== state.prefs.scale;
  state.prefs = prefs;
  if (cat && !cat.isDestroyed()) {
    cat.setAlwaysOnTop(prefs.alwaysOnTop, 'floating');
    if (scaleChanged) {
      const size = model.windowSize(prefs.scale);
      const pos = safePosition(state.position);
      cat.setBounds({ ...pos, ...size });
      state.position = pos;
    }
  }
  if (!prefs.autonomous && ['walk', 'run', 'sleep', 'stretch'].includes(action)) setAction('idle');
  save(); broadcast();
}
function beginDrag() {
  if (!cat || !visible) return false;
  if (drag) finishDrag();
  const cursor = screen.getCursorScreenPoint();
  const [x, y] = cat.getPosition();
  drag = { dx: cursor.x - x, dy: cursor.y - y, startX: cursor.x, startY: cursor.y, moved: false };
  stopMovement();
  setAction('idle');
  dragTimer = setInterval(() => {
    if (!drag || !cat || cat.isDestroyed()) return;
    const point = screen.getCursorScreenPoint();
    if (Math.hypot(point.x - drag.startX, point.y - drag.startY) > 4) drag.moved = true;
    if (drag.moved) {
      const pos = safePosition({ x: point.x - drag.dx, y: point.y - drag.dy });
      cat.setPosition(pos.x, pos.y);
      state.position = pos;
    }
  }, 30);
  return true;
}
function finishDrag() {
  if (!drag) return false;
  const point = screen.getCursorScreenPoint();
  if (Math.hypot(point.x - drag.startX, point.y - drag.startY) > 4) {
    drag.moved = true;
    if (cat && !cat.isDestroyed()) {
      const pos = safePosition({ x: point.x - drag.dx, y: point.y - drag.dy });
      cat.setPosition(pos.x, pos.y);
      state.position = pos;
    }
  }
  const moved = drag.moved;
  clearInterval(dragTimer);
  drag = null;
  save();
  updateMovement();
  return moved;
}
function registerIPC() {
  ipcMain.handle('cat:get', event => {
    if (!isSender(event, cat) && !isSender(event, settings)) throw new Error('Invalid sender');
    return snapshot();
  });
  ipcMain.handle('cat:drag-start', event => isSender(event, cat) && beginDrag());
  ipcMain.handle('cat:drag-end', event => isSender(event, cat) && finishDrag());
  ipcMain.on('cat:hit', (event, hit) => {
    if (isSender(event, cat) && typeof hit === 'boolean' && !drag) {
      cat.setIgnoreMouseEvents(!hit, { forward: true });
    }
  });
  ipcMain.on('cat:menu', event => { if (isSender(event, cat)) popupMenu(); });
  ipcMain.on('cat:pet', event => { if (isSender(event, cat)) interact('happy'); });
  ipcMain.on('cat:double', event => { if (isSender(event, cat)) interact('stretch'); });
  ipcMain.on('cat:prefs', (event, patch) => { if (isSender(event, settings)) applyPrefs(patch); });
  ipcMain.on('cat:skin', (event, skin) => {
    if (isSender(event, settings) && model.SKINS.includes(skin)) setSkin(skin);
  });
  ipcMain.handle('cat:art', event => {
    if (!isSender(event, cat) && !isSender(event, settings)) throw new Error('Invalid sender');
    return getPetArt();
  });
  ipcMain.handle('cat:catalog', event => {
    if (!isSender(event, settings)) throw new Error('Invalid sender');
    return catalog;
  });
  ipcMain.handle('cat:select-pokemon', async (event, id) => {
    if (!isSender(event, settings) || !Number.isInteger(id) || !catalog.some(p => p.id === id)) {
      throw new Error('无效宝可梦编号');
    }
    await loadPokemonArt(id, path.join(app.getPath('userData'), 'pokemon-art'));
    setSkin('pokemon:' + id);
    return true;
  });
}
async function start() {
  model = await import('./shared/model.mjs');
  app.setAppUserModelId('io.github.endlessillusion.pixelcat');
  modelFile = path.join(app.getPath('userData'), 'cat-state.json');
  load();
  registerIPC();
  cat = new BrowserWindow({
    ...model.windowSize(state.prefs.scale), ...state.position,
    transparent: true, frame: false, resizable: false, movable: false,
    hasShadow: false, skipTaskbar: true, alwaysOnTop: state.prefs.alwaysOnTop,
    show: false, backgroundColor: '#00000000', webPreferences: secureOptions()
  });
  guardWindow(cat, catPage);
  cat.webContents.on('did-finish-load', () => { cat.showInactive(); broadcast(); });
  cat.on('close', event => { if (!quitting) { event.preventDefault(); hideCat(); } });
  cat.loadFile(catPage);
  tray = new Tray(nativeImage.createFromPath(path.join(root, 'assets', 'tray.png')));
  tray.setToolTip('星伴桌宠');
  tray.on('double-click', () => visible ? hideCat() : showCat());
  rebuildMenus();
  lastStats = Date.now();
  statsTimer = setInterval(() => {
    const now = Date.now();
    state.stats = model.advanceStats(state.stats, (now - lastStats) / 1000, action);
    lastStats = now;
    save(); broadcast();
  }, 15000);
  behaviorTimer = setInterval(() => {
    if (!visible || drag) return;
    if (until && Date.now() >= until) { setAction('idle'); return; }
    if (!until && state.prefs.autonomous) {
      const next = model.chooseBehavior(state.stats);
      if (['walk', 'run'].includes(next)) direction = Math.random() < 0.5 ? -1 : 1;
      const duration = next === 'sleep' ? 30000 : next === 'run' ? 3500 : next === 'walk' ? 8000 : 6000;
      setAction(next, duration);
    }
  }, 4000);
  screen.on('display-metrics-changed', reposition);
  screen.on('display-removed', reposition);
  screen.on('display-added', reposition);
  if (process.argv.includes('--dev')) openSettings();
}
function reposition() {
  if (!cat || cat.isDestroyed()) return;
  state.position = safePosition(state.position);
  cat.setPosition(state.position.x, state.position.y);
  save();
}
app.on('before-quit', () => {
  quitting = true;
  if (drag) finishDrag();
  stopMovement();
  clearInterval(statsTimer); clearInterval(behaviorTimer);
  save();
  if (tray) tray.destroy();
});
app.on('window-all-closed', () => { /* The tray keeps the application available. */ });
module.exports = { openSettings };
