import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeState, advanceStats, applyInteraction, chooseBehavior,
  windowSize, nearestArea, clampPosition, SKINS, SCALES, BASE_SIZE, pokemonId,
  chooseDestination, stepToward, ACTIONS, ACTION_DURATION, normalizeDesktop, nextPetId, MAX_PETS, petDistance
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
  assert.deepEqual(windowSize(1.25), { width: 400, height: 375 });
  assert.deepEqual(clampPosition({ x: -2100, y: 1100 }, windowSize(1), left), { x: -1920, y: 1040 - BASE_SIZE.height });
  assert.deepEqual(clampPosition({ x: 3000, y: -10 }, windowSize(1), right), { x: 2560 - BASE_SIZE.width, y: 0 });
});
test('散步目标与移动始终位于显示器工作区', () => {
  const area = { x: -1920, y: -100, width: 1920, height: 1040 };
  const size = windowSize(1);
  for (const n of [0, .12, .25, .5, .8, .99]) {
    const start = { x: -1900, y: -80 };
    const dest = chooseDestination(start, size, area, () => n);
    assert.deepEqual(clampPosition(dest, size, area), dest);
    const step = stepToward(start, dest, 2);
    assert.deepEqual(clampPosition(step.position, size, area), step.position);
  }
  assert.deepEqual(stepToward({x: 0, y: 0}, {x: 1, y: 1}, 2), {position: {x: 1, y: 1}, arrived: true});
});
test('所有动作都有时长，新增行为可自主触发', () => {
  for (const action of ACTIONS) assert.ok(ACTION_DURATION[action] > 0);
  const expected = ['groom','curious','play','sniff','wave','listen'];
  expected.forEach((action, index) => {
    const rolls = [.85, (index + .1) / expected.length];
    assert.equal(chooseBehavior({ energy: 80 }, () => rolls.shift()), action);
  });
});
test('宝可梦编号严格验证并可从存档恢复', () => {
  for (const value of ['pokemon:0','pokemon:1026','pokemon:01','pokemon:../2','pokemon:1e2']) assert.equal(pokemonId(value), null);
  assert.equal(pokemonId('pokemon:1025'), 1025);
  assert.equal(normalizeState({ skin: 'pokemon:25' }).skin, 'pokemon:25');
});
test('旧版单伙伴存档迁移并移除朗读偏好', () => {
  const desktop = normalizeDesktop({ skin: 'fox', prefs: { voice: true, scale: 1.25 },
    stats: { mood: 42 }, position: { x: -100, y: 20 }, updatedAt: 1000 }, 2000);
  assert.equal(desktop.version, 3);
  assert.equal(desktop.pets[0].skin, 'fox');
  assert.equal(desktop.pets[0].stats.mood, 42);
  assert.deepEqual(desktop.pets[0].position, { x: -100, y: 20 });
  assert.equal(desktop.prefs.scale, 1.25);
  assert.ok(!('voice' in desktop.prefs));
});
test('多伙伴存档限制数量、修复重复编号并保留独立状态', () => {
  const pets = Array.from({ length: MAX_PETS + 3 }, (_, i) => ({
    id: 'pet-1', skin: i ? 'dog' : 'white', stats: { mood: i }, position: { x: i * 10, y: 0 }
  }));
  const desktop = normalizeDesktop({ pets }, 1000);
  assert.equal(desktop.pets.length, MAX_PETS);
  assert.equal(new Set(desktop.pets.map(p => p.id)).size, MAX_PETS);
  assert.equal(desktop.pets[2].stats.mood, 2);
  assert.equal(nextPetId(desktop.pets), 'pet-' + (MAX_PETS + 1));
  assert.equal(petDistance(desktop.pets[0], desktop.pets[2]), 20);
  assert.equal(normalizeDesktop({ pets: [] }, 1000).pets.length, 1);
});
