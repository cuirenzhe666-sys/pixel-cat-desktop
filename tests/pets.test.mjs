import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SKINS, PET_NAMES, MAX_POKEMON_ID } from '../src/shared/model.mjs';
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
test('每位原创伙伴都有对应的矢量插画', () => {
  for (const skin of SKINS) {
    assert.ok(PET_NAMES[skin]);
    const svg = read('../assets/pets/' + skin + '.svg');
    assert.match(svg, /<svg/);
    assert.match(svg, /<linearGradient/);
    assert.doesNotMatch(svg, /<script|<image|https?:\/\/(?!www\.w3\.org)/);
  }
});
test('本地图鉴编号完整且中英文名称齐全', () => {
  const catalog = JSON.parse(read('../src/shared/pokemon-catalog.json'));
  assert.equal(catalog.length, MAX_POKEMON_ID);
  catalog.forEach((entry, index) => {
    assert.equal(entry.id, index + 1);
    assert.ok(entry.zh && entry.en);
  });
});
