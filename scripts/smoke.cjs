// Run with Electron, in an isolated local profile. Pass --screenshots to refresh documentation images.
const { app, BrowserWindow } = require('electron');
if (process.argv.includes('--screenshots')) app.disableHardwareAcceleration();
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const profile = path.join(root, '.smoke-profile');
fs.mkdirSync(profile, { recursive: true });
app.setPath('userData', profile);
const { openSettings } = require('../src/main.cjs');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function screenshot(win) {
  const debuggerApi = win.webContents.debugger;
  debuggerApi.attach('1.3');
  try {
    const result = await debuggerApi.sendCommand('Page.captureScreenshot', { format: 'png', fromSurface: false });
    return Buffer.from(result.data, 'base64');
  } finally { if (debuggerApi.isAttached()) debuggerApi.detach(); }
}
async function waitForWindow(count) {
  for (let i = 0; i < 150; i++) {
    const windows = BrowserWindow.getAllWindows();
    if (windows.length >= count && windows.every(win => !win.webContents.isLoading())) return windows;
    await sleep(100);
  }
  throw new Error('窗口加载超时');
}
async function run() {
  const [cat] = await waitForWindow(1);
  for (let i = 0; i < 100; i++) {
    if (await cat.webContents.executeJavaScript("document.querySelector('#pet')?.naturalWidth > 0")) break;
    await sleep(100);
  }
  const check = await cat.webContents.executeJavaScript(`({
    bridge: typeof window.pixelCat?.getState === 'function',
    painted: document.querySelector('#pet')?.naturalWidth > 0,
    node: typeof require
  })`);
  if (!check.bridge || !check.painted || check.node !== 'undefined') throw new Error('桌宠渲染检查失败 ' + JSON.stringify(check));
  openSettings();
  const windows = await waitForWindow(2);
  const settings = windows.find(win => win !== cat);
  const initial = await settings.webContents.executeJavaScript('window.pixelCat.getState()');
  await settings.webContents.executeJavaScript(`
    document.querySelector('[data-skin="dog"]').click();
    const scale = document.querySelector('#scale');
    scale.value = '1.25';
    scale.dispatchEvent(new Event('change'));
  `);
  await sleep(400);
  const changed = await cat.webContents.executeJavaScript('window.pixelCat.getState()');
  if (changed.skin !== 'dog' || changed.prefs.scale !== 1.25) throw new Error('设置 IPC 检查失败');
  const count = await settings.webContents.executeJavaScript('window.pixelCat.getCatalog().then(x => x.length)');
  if (count !== 1025) throw new Error('图鉴检查失败');
  if (process.argv.includes('--pokemon')) {
    await settings.webContents.executeJavaScript('window.pixelCat.selectPokemon(25)');
    const pokemon = await cat.webContents.executeJavaScript('window.pixelCat.getState()');
    if (pokemon.skin !== 'pokemon:25') throw new Error('宝可梦切换检查失败');
    let painted = false;
    for (let i = 0; i < 100; i++) {
      painted = await cat.webContents.executeJavaScript(
        "document.querySelector('#pet')?.src.startsWith('data:image/png') && document.querySelector('#pet').naturalWidth > 0"
      );
      if (painted) break;
      await sleep(100);
    }
    if (!painted) throw new Error('宝可梦原画渲染检查失败');
  }
  await settings.webContents.executeJavaScript(`window.pixelCat.setSkin(${JSON.stringify(initial.skin)}); window.pixelCat.setPrefs({scale: ${initial.prefs.scale}})`);
  await sleep(500);
  if (process.argv.includes('--screenshots')) {
    const dir = path.join(root, 'docs', 'screenshots');
    fs.mkdirSync(dir, { recursive: true });
    settings.setContentSize(560, 790);
    await sleep(400);
    fs.writeFileSync(path.join(dir, 'desktop-cat.png'), await screenshot(cat));
    fs.writeFileSync(path.join(dir, 'settings.png'), await screenshot(settings));
  }
  await cat.webContents.executeJavaScript('window.pixelCat.pet()');
  await sleep(150);
  const interaction = await cat.webContents.executeJavaScript('window.pixelCat.getState()');
  if (interaction.action !== 'happy') throw new Error('抚摸互动检查失败');
  console.log('Electron smoke: 渲染、安全隔离和设置 IPC 检查通过。');
}
app.whenReady().then(run).then(() => app.quit()).catch(error => {
  console.error(error);
  app.exit(1);
});
