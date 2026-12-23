import test from 'node:test';
import assert from 'node:assert/strict';
import { renderFrame, WIDTH, HEIGHT } from '../src/shared/sprite.mjs';
import { ACTIONS } from '../src/shared/model.mjs';
const SKINS = ['white', 'black', 'orange', 'cosmic'];
import { readFileSync } from 'node:fs';

test('所有皮肤与动作生成透明、有效的像素帧', () => {
  for (const skin of SKINS) for (const action of ACTIONS) for (let frame = 0; frame < 8; frame++) {
    const pixels = renderFrame(skin, action, frame);
    assert.equal(pixels.length, WIDTH * HEIGHT);
    assert.ok(pixels.includes(null));
    assert.ok(pixels.filter(Boolean).length > 450, skin + '/' + action);
    assert.ok(pixels.every(p => p === null || /^#[0-9a-f]{6}$/i.test(p)));
  }
});
test('镜像保持像素且走路帧有变化', () => {
  const left = renderFrame('white', 'walk', 1, -1);
  const right = renderFrame('white', 'walk', 1, 1);
  for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
    assert.equal(left[y * WIDTH + x], right[y * WIDTH + WIDTH - 1 - x]);
  }
  assert.notDeepEqual(left, renderFrame('white', 'walk', 3, -1));
  assert.notDeepEqual(renderFrame('white', 'stretch', 0), renderFrame('white', 'stretch', 2));
});
test('提交的预览和图标具有正确文件头', () => {
  for (const skin of SKINS) {
    const png = readFileSync(new URL('../assets/' + skin + '.png', import.meta.url));
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), WIDTH * 3);
    assert.equal(png.readUInt32BE(20), HEIGHT * 3);
  }
  const ico = readFileSync(new URL('../assets/icon.ico', import.meta.url));
  assert.equal(ico.readUInt16LE(2), 1);
  assert.equal(ico.readUInt16LE(4), 4);
});
