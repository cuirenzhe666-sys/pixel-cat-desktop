// Run with Electron in an isolated profile. Add --screenshots or --pokemon as needed.
const { app, BrowserWindow } = require('electron');
if (process.argv.includes('--screenshots')) app.disableHardwareAcceleration();
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const profiles = path.join(root, '.smoke-profile');
fs.mkdirSync(profiles, { recursive: true });
const profile = fs.mkdtempSync(path.join(profiles, 'run-'));
app.setPath('userData', profile);
const main = require('../src/main.cjs');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const assert = (value, message) => { if (!value) throw new Error(message); };
async function waitFor(check, message) {
  for (let i = 0; i < 150; i++) {
    const value = await check();
    if (value) return value;
    await sleep(100);
  }
  throw new Error(message);
}
async function windows() {
  return waitFor(() => {
    const list = BrowserWindow.getAllWindows();
    return list.length && list.every(w => !w.webContents.isLoading()) ? list : null;
  }, '窗口加载超时');
}
const evaluate = (win, script) => win.webContents.executeJavaScript(script);
const getState = win => evaluate(win, 'window.pixelCat.getState()');
async function screenshot(win) {
  const debuggerApi = win.webContents.debugger;
  debuggerApi.attach('1.3');
  try {
    const result = await debuggerApi.sendCommand('Page.captureScreenshot', { format: 'png', fromSurface: false });
    return Buffer.from(result.data, 'base64');
  } finally { if (debuggerApi.isAttached()) debuggerApi.detach(); }
}
async function run() {
  const [cat] = await windows();
  const first = await getState(cat);
  assert(first.id === 'pet-1' && !('voice' in first.prefs), '初始状态或朗读移除检查失败');
  const bridge = await evaluate(cat, "({ node: typeof require, art: !!document.querySelector('#artwork') })");
  assert(bridge.node === 'undefined' && bridge.art, '渲染隔离检查失败');
  main.openSettings();
  await waitFor(() => BrowserWindow.getAllWindows().length === 2, '设置窗口未打开');
  const settings = await waitFor(() => BrowserWindow.getAllWindows().find(w =>
    w.webContents.getURL().endsWith('/settings.html') && !w.webContents.isLoading()), '设置加载超时');
  await evaluate(settings, 'window.pixelCat.setPrefs({autonomous:false,voice:true})');
  await waitFor(async () => !(await getState(cat)).prefs.autonomous, '设置通信失败');
  assert(!('voice' in (await getState(cat)).prefs), '不应保留朗读设置');
  await evaluate(settings, "window.pixelCat.setSkin('dog')");
  await waitFor(async () => (await getState(cat)).skin === 'dog', '切换形象失败');
  assert(await evaluate(settings, 'window.pixelCat.addPet()'), '添加伙伴失败');
  await waitFor(() => BrowserWindow.getAllWindows().length === 3, '第二位伙伴窗口未创建');
  await windows();
  const other = BrowserWindow.getAllWindows().find(w => w !== cat && w !== settings);
  const second = await getState(other);
  assert(second.id !== first.id && second.skin === 'dog', '伙伴独立状态检查失败');
  await evaluate(settings, "window.pixelCat.setSkin('cosmic')");
  await waitFor(async () => (await getState(other)).skin === 'cosmic', '独立切换形象失败');
  assert((await getState(cat)).skin === 'dog', '切换影响了其他伙伴');
  main.interact(first.id, 'walk');
  const before = cat.getPosition();
  await sleep(600);
  const after = cat.getPosition();
  assert(before[0] !== after[0] || before[1] !== after[1], '移动检查失败');
  main.interact(first.id, 'idle');
  main.findBuddy(first.id);
  await waitFor(async () => {
    const state = await getState(cat);
    return ['wave', 'play', 'sniff'].includes(state.action) && state.speech;
  }, '寻找伙伴与互动失败');
  const a = await getState(cat), b = await getState(other);
  assert(['happy', 'play', 'curious'].includes(b.action) && a.speech && b.speech, '互动动作或对白失败');
  assert(!main.socialize(first.id, second.id), '互动冷却失败');
  const saved = JSON.parse(fs.readFileSync(path.join(profile, 'cat-state.json'), 'utf8'));
  assert(saved.pets.length === 2 && saved.pets[1].skin === 'cosmic', '多伙伴保存失败');
  const count = await evaluate(settings, 'window.pixelCat.getCatalog().then(x => x.length)');
  assert(count === 1025, '图鉴检查失败');
  if (process.argv.includes('--pokemon')) {
    await evaluate(settings, 'window.pixelCat.selectPokemon(25)');
    await waitFor(async () => (await getState(other)).skin === 'pokemon:25', '宝可梦切换失败');
    await waitFor(() => evaluate(other, "document.querySelector('#pet')?.src.startsWith('data:image/png') && document.querySelector('#pet').naturalWidth > 0"), '宝可梦渲染失败');
  }
  if (process.argv.includes('--screenshots')) {
    const dir = path.join(root, 'docs', 'screenshots');
    fs.mkdirSync(dir, { recursive: true });
    settings.setContentSize(560, 790);
    await sleep(500);
    fs.writeFileSync(path.join(dir, 'desktop-cat.png'), await screenshot(cat));
    fs.writeFileSync(path.join(dir, 'settings.png'), await screenshot(settings));
  }
  assert(await evaluate(settings, 'window.pixelCat.removePet(' + JSON.stringify(second.id) + ')'), '移除伙伴失败');
  await waitFor(() => BrowserWindow.getAllWindows().length === 2, '伙伴窗口未关闭');
  await evaluate(cat, 'window.pixelCat.pet()');
  await waitFor(async () => (await getState(cat)).action === 'happy', '抚摸检查失败');
  console.log('Electron smoke: 多伙伴、互动、保存、隔离和设置检查通过。');
}
app.whenReady().then(run).then(() => app.quit()).catch(error => {
  console.error(error);
  app.exit(1);
});
