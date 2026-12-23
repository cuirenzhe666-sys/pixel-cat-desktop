import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeState, advanceStats, applyInteraction, chooseBehavior,
  windowSize, nearestArea, clampPosition, SKINS, SCALES, BASE_SIZE, pokemonId
} from '../src/shared/model.mjs';

test('缺失或损坏的存档恢复安全默认值', () => {
  const state = normalizeState({ skin: 'unknown', prefs: { scale: 900, autonomous: 'yes' },
    stats: { hunger: -10, mood: 180, energy: NaN }, position: { x: Infinity, y: 3 } }, 1000);
  assert.equal(state.skin, 'white');
  assert.equal(state.prefs.scale, 1);
  assert.equal(state.prefs.autonomous, true);
  assert.deepEqual(state.stats, { hunger: 0, mood: 100, energy: 80 });
  assert.equal(state.position, null);
  assert.equal(normalizeState(null, 1000).updatedAt, 1000);
});
test('合法皮肤、偏好与负坐标可以恢复', () => {
  for (const skin of SKINS) for (const scale of SCALES) {
    const state = normalizeState({ skin, prefs: { scale, alwaysOnTop: false }, position: { x: -1200.2, y: 35.6 } }, 1000);
    assert.equal(state.skin, skin);
    assert.equal(state.prefs.scale, scale);
    assert.equal(state.prefs.alwaysOnTop, false);
    assert.deepEqual(state.position, { x: -1200, y: 36 });
  }
});
test('时间推进与睡眠恢复体力并限制数值', () => {
  const stats = { hunger: 20, mood: 80, energy: 50 };
  assert.equal(advanceStats(stats, 60, 'sleep').energy, 56);
  assert.equal(advanceStats(stats, 60, 'walk').energy, 47.5);
  assert.ok(advanceStats(stats, 60).hunger > stats.hunger);
  const long = advanceStats(stats, 1e9, 'sleep');
  assert.equal(long.hunger, 100);
  assert.equal(long.energy, 100);
  assert.deepEqual(advanceStats(stats, -1), stats);
});
test('互动改善状态且不超出范围', () => {
  assert.deepEqual(applyInteraction({ hunger: 10, mood: 98, energy: 1 }, 'eat'), { hunger: 0, mood: 100, energy: 1 });
  assert.deepEqual(applyInteraction({ hunger: 10, mood: 98, energy: 1 }, 'happy'), { hunger: 10, mood: 100, energy: 0 });
  assert.equal(applyInteraction({ hunger: 10, mood: 50, energy: 99 }, 'stretch').energy, 100);
});
test('自主行为优先照顾低体力', () => {
  assert.equal(chooseBehavior({ energy: 10 }, () => 0.9), 'sleep');
  assert.equal(chooseBehavior({ energy: 80 }, () => 0.5), 'walk');
  assert.equal(chooseBehavior({ energy: 80 }, () => 0.75), 'run');
  assert.equal(chooseBehavior({ energy: 30 }, () => 0.75), 'idle');
});
test('多显示器工作区支持负坐标与边缘约束', () => {
  const left = { x: -1920, y: 0, width: 1920, height: 1040 };
  const right = { x: 0, y: 0, width: 2560, height: 1400 };
  assert.equal(nearestArea({ x: -400, y: 500 }, [right, left]), left);
  assert.deepEqual(windowSize(1.25), { width: 330, height: 275 });
  assert.deepEqual(clampPosition({ x: -2100, y: 1100 }, windowSize(1), left), { x: -1920, y: 1040 - BASE_SIZE.height });
  assert.deepEqual(clampPosition({ x: 3000, y: -10 }, windowSize(1), right), { x: 2560 - BASE_SIZE.width, y: 0 });
});
test('宝可梦编号严格验证并可从存档恢复', () => {
  for (const value of ['pokemon:0','pokemon:1026','pokemon:01','pokemon:../2','pokemon:1e2']) assert.equal(pokemonId(value), null);
  assert.equal(pokemonId('pokemon:1025'), 1025);
  assert.equal(normalizeState({ skin: 'pokemon:25' }).skin, 'pokemon:25');
});
