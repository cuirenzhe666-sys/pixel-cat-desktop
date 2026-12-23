// Run with Electron, in an isolated local profile. Pass --screenshots to refresh documentation images.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const profile = path.join(root, '.smoke-profile');
fs.mkdirSync(profile, { recursive: true });
app.setPath('userData', profile);
const { openSettings } = require('../src/main.cjs');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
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
  const check = await cat.webContents.executeJavaScript(`({
    bridge: typeof window.pixelCat?.getState === 'function',
    painted: document.querySelector('canvas')?.getContext('2d').getImageData(0,0,64,52).data.some(v => v > 0),
    node: typeof require
  })`);
  if (!check.bridge || !check.painted || check.node !== 'undefined') throw new Error('桌宠渲染检查失败 ' + JSON.stringify(check));
  openSettings();
  const windows = await waitForWindow(2);
  const settings = windows.find(win => win !== cat);
  const initial = await settings.webContents.executeJavaScript('window.pixelCat.getState()');
  await settings.webContents.executeJavaScript(`
    document.querySelector('[data-skin="cosmic"]').click();
    const scale = document.querySelector('#scale');
    scale.value = '1.25';
    scale.dispatchEvent(new Event('change'));
  `);
  await sleep(400);
  const changed = await cat.webContents.executeJavaScript('window.pixelCat.getState()');
  if (changed.skin !== 'cosmic' || changed.prefs.scale !== 1.25) throw new Error('设置 IPC 检查失败');
  await settings.webContents.executeJavaScript(`window.pixelCat.setSkin(${JSON.stringify(initial.skin)}); window.pixelCat.setPrefs({scale: ${initial.prefs.scale}})`);
  await sleep(500);
  if (process.argv.includes('--screenshots')) {
    const dir = path.join(root, 'docs', 'screenshots');
    fs.mkdirSync(dir, { recursive: true });
    settings.setContentSize(490, 790);
    await sleep(400);
    fs.writeFileSync(path.join(dir, 'desktop-cat.png'), (await cat.webContents.capturePage()).toPNG());
    fs.writeFileSync(path.join(dir, 'settings.png'), (await settings.webContents.capturePage()).toPNG());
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
