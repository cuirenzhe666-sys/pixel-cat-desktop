import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeDialogue } from '../src/shared/dialogue.mjs';
import { SKINS, PET_NAMES, MAX_POKEMON_ID } from '../src/shared/model.mjs';
const json = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const catalog = json('../src/shared/pokemon-catalog.json');
const types = json('../src/shared/pokemon-types.json');
test('每位原创伙伴都有对白且避免连续重复', () => {
  for (const skin of SKINS) {
    const first = makeDialogue(skin, PET_NAMES[skin], [], 'idle', () => 0);
    const second = makeDialogue(skin, PET_NAMES[skin], [], 'idle', () => 0, first);
    assert.ok(first && second);
    assert.notEqual(first, second);
  }
});
test('图鉴每个物种都有属性和身份对白', () => {
  assert.equal(types.length, MAX_POKEMON_ID);
  catalog.forEach(({id, zh}) => {
    assert.ok(types[id-1][0]);
    assert.ok(makeDialogue('pokemon:' + id, zh, types[id-1], 'idle', () => 0));
  });
  assert.match(makeDialogue('pokemon:25', '皮卡丘', types[24], 'idle', () => 0), /皮卡丘/);
});
