export const SKINS = ['white', 'black', 'orange', 'cosmic', 'dog', 'bunny', 'fox', 'owl', 'dragon'];
export const PET_NAMES = {
  white: '白猫', black: '黑猫', orange: '橘猫', cosmic: '星紫猫',
  dog: '奶油犬', bunny: '云朵兔', fox: '赤狐', owl: '林间猫头鹰', dragon: '薄荷龙'
};
export const MAX_POKEMON_ID = 1025;
export function pokemonId(skin) {
  if (typeof skin !== 'string' || !/^pokemon:[1-9]\d{0,3}$/.test(skin)) return null;
  const id = Number(skin.slice(8));
  return id <= MAX_POKEMON_ID ? id : null;
}
export function isPetId(skin) { return SKINS.includes(skin) || pokemonId(skin) !== null; }
export const ACTIONS = ['idle', 'walk', 'run', 'sleep', 'stretch', 'eat', 'happy'];
export const DEFAULT_PREFS = Object.freeze({ alwaysOnTop: true, autonomous: true, reducedMotion: false, scale: 1 });
export const SCALES = [0.75, 1, 1.25, 1.5];
export const BASE_SIZE = Object.freeze({ width: 264, height: 220 });
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const number = (n, fallback) => Number.isFinite(n) ? n : fallback;

export function normalizeState(raw = {}, now = Date.now()) {
  if (!raw || typeof raw !== 'object') raw = {};
  const p = raw.prefs && typeof raw.prefs === 'object' ? raw.prefs : {};
  const s = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  const pos = raw.position;
  return {
    version: 2,
    skin: isPetId(raw.skin) ? raw.skin : 'white',
    prefs: {
      alwaysOnTop: typeof p.alwaysOnTop === 'boolean' ? p.alwaysOnTop : true,
      autonomous: typeof p.autonomous === 'boolean' ? p.autonomous : true,
      reducedMotion: typeof p.reducedMotion === 'boolean' ? p.reducedMotion : false,
      scale: SCALES.includes(p.scale) ? p.scale : 1
    },
    stats: {
      hunger: clamp(number(s.hunger, 25), 0, 100),
      mood: clamp(number(s.mood, 75), 0, 100),
      energy: clamp(number(s.energy, 80), 0, 100)
    },
    position: pos && Number.isFinite(pos.x) && Number.isFinite(pos.y)
      ? { x: Math.round(pos.x), y: Math.round(pos.y) } : null,
    updatedAt: clamp(number(raw.updatedAt, now), 0, now)
  };
}

export function advanceStats(stats, seconds, action = 'idle') {
  const minutes = clamp(number(seconds, 0), 0, 86400) / 60;
  const sleeping = action === 'sleep';
  const moving = action === 'walk' || action === 'run';
  return {
    hunger: clamp(stats.hunger + minutes * (sleeping ? 0.8 : 1.6), 0, 100),
    mood: clamp(stats.mood - minutes * (stats.hunger >= 75 ? 1 : 0.25), 0, 100),
    energy: clamp(stats.energy + minutes * (sleeping ? 6 : moving ? -2.5 : -0.8), 0, 100)
  };
}

export function applyInteraction(stats, action) {
  const next = { ...stats };
  if (action === 'eat') { next.hunger -= 25; next.mood += 7; }
  if (action === 'happy') { next.mood += 12; next.energy -= 2; }
  if (action === 'stretch') next.energy += 3;
  return Object.fromEntries(Object.entries(next).map(([key, value]) => [key, clamp(value, 0, 100)]));
}

export function chooseBehavior(stats, random = Math.random) {
  if (stats.energy < 22) return 'sleep';
  const roll = random();
  if (roll < 0.22) return 'sleep';
  if (roll < 0.40) return 'stretch';
  if (roll < 0.70) return 'walk';
  if (roll < 0.80 && stats.energy > 45) return 'run';
  return 'idle';
}

export function windowSize(scale) {
  return { width: Math.round(BASE_SIZE.width * scale), height: Math.round(BASE_SIZE.height * scale) };
}

// Select the nearest work area by distance to its rectangle. Negative desktop coordinates are valid.
export function nearestArea(point, areas) {
  if (!areas.length) throw new Error('No display work areas');
  const distance = a => {
    const dx = point.x - clamp(point.x, a.x, a.x + a.width);
    const dy = point.y - clamp(point.y, a.y, a.y + a.height);
    return dx * dx + dy * dy;
  };
  return areas.reduce((best, a) => distance(a) < distance(best) ? a : best);
}

export function clampPosition(point, size, area) {
  return {
    x: Math.round(clamp(point.x, area.x, Math.max(area.x, area.x + area.width - size.width))),
    y: Math.round(clamp(point.y, area.y, Math.max(area.y, area.y + area.height - size.height)))
  };
}
