const { app, BrowserWindow, nativeImage } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
app.disableHardwareAcceleration();
const assets = path.join(__dirname, '..', 'assets');
async function render() {
  const cat = fs.readFileSync(path.join(assets, 'pets', 'white.svg'), 'utf8')
    .replace('<svg ', '<svg x="25" y="36" ')
    .replace('width="205" height="188"', 'width="206" height="189"');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">' +
    '<defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#63439a"/><stop offset="1" stop-color="#211936"/></linearGradient></defs>' +
    '<rect x="4" y="4" width="248" height="248" rx="58" fill="url(#bg)"/>' +
    '<path d="M36 43l3 8 8 3-8 3-3 8-3-8-8-3 8-3z M214 34l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#ead7ff"/>' +
    cat + '</svg>';
  fs.writeFileSync(path.join(assets, 'brand.svg'), svg);
  const win = new BrowserWindow({ width: 256, height: 256, useContentSize: true, frame: false,
    transparent: true, backgroundColor: '#00000000', show: true });
  const html = '<html><body style="margin:0;background:transparent">' + svg + '</body></html>';
  await win.loadURL('data:text/html;base64,' + Buffer.from(html).toString('base64'));
  await new Promise(resolve => setTimeout(resolve, 400));
  const debug = win.webContents.debugger;
  debug.attach('1.3');
  try {
    await debug.sendCommand('Emulation.setDefaultBackgroundColorOverride', { color: { r:0,g:0,b:0,a:0 } });
    const { data } = await debug.sendCommand('Page.captureScreenshot', { format: 'png', fromSurface: false });
    const image = nativeImage.createFromBuffer(Buffer.from(data, 'base64')).resize({ width: 256, height: 256 });
    if (image.isEmpty()) throw new Error('图标渲染失败');
    fs.writeFileSync(path.join(assets, 'tray.png'), image.resize({ width: 32, height: 32 }).toPNG());
    const sizes = [16,32,48,256];
    const pngs = sizes.map(size => image.resize({ width: size, height: size }).toPNG());
    const header = Buffer.alloc(6 + sizes.length * 16);
    header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
    let offset = header.length;
    pngs.forEach((png, i) => {
      const at = 6 + i * 16;
      header[at] = header[at+1] = sizes[i] === 256 ? 0 : sizes[i];
      header.writeUInt16LE(1, at+4); header.writeUInt16LE(32, at+6);
      header.writeUInt32LE(png.length, at+8); header.writeUInt32LE(offset, at+12); offset += png.length;
    });
    fs.writeFileSync(path.join(assets, 'icon.ico'), Buffer.concat([header, ...pngs]));
  } finally { if (debug.isAttached()) debug.detach(); win.destroy(); }
}
app.whenReady().then(render).then(() => app.quit()).catch(error => { console.error(error); app.exit(1); });
