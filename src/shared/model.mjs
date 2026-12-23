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
export const ACTIONS = ['idle', 'walk', 'run', 'sleep', 'stretch', 'eat', 'happy', 'groom', 'curious', 'play', 'sniff', 'wave', 'listen'];
export const ACTION_NAMES = {
  idle: '休闲', walk: '散步', run: '小跑', sleep: '睡觉', stretch: '伸懒腰', eat: '进食', happy: '开心',
  groom: '整理毛发', curious: '好奇张望', play: '玩耍', sniff: '嗅闻', wave: '打招呼', listen: '侧耳倾听'
};
export const MOVING_ACTIONS = ['walk', 'run'];
export const SOCIAL_ACTIONS = Object.freeze([
  ['wave', 'happy'], ['play', 'play'], ['sniff', 'curious']
]);
export const ACTION_DURATION = {
  idle: 6000, walk: 12000, run: 7000, sleep: 30000, stretch: 5000, eat: 6000, happy: 4000,
  groom: 8000, curious: 6500, play: 7000, sniff: 6500, wave: 4500, listen: 6000
};
export const DEFAULT_PREFS = Object.freeze({ alwaysOnTop: true, autonomous: true, reducedMotion: false, speech: true, scale: 1 });
export const MAX_PETS = 8;
export const SCALES = [0.75, 1, 1.25, 1.5];
export const PET_AREA = Object.freeze({ width: 320, height: 220 });
export const BASE_SIZE = Object.freeze({ width: 320, height: 300 });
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
      speech: typeof p.speech === 'boolean' ? p.speech : true,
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

export function nextPetId(pets) {
  const used = new Set(pets.map(p => p.id));
  let n = 1;
  while (used.has('pet-' + n)) n++;
  return 'pet-' + n;
}

// Upgrade single-pet saves and discard invalid or duplicate entries.
export function normalizeDesktop(raw = {}, now = Date.now()) {
  if (!raw || typeof raw !== 'object') raw = {};
  const base = normalizeState(raw, now);
  const entries = Array.isArray(raw.pets) ? raw.pets.slice(0, MAX_PETS) : [raw];
  const pets = [];
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;
    const pet = normalizeState(entry, now);
    const id = typeof entry.id === 'string' && /^pet-[1-9]\d{0,5}$/.test(entry.id) &&
      !pets.some(p => p.id === entry.id) ? entry.id : nextPetId(pets);
    pets.push({ id, skin: pet.skin, stats: pet.stats, position: pet.position });
  }
  if (!pets.length) pets.push({ id: 'pet-1', skin: base.skin, stats: base.stats, position: base.position });
  return { version: 3, prefs: base.prefs, pets, updatedAt: base.updatedAt };
}

export function petDistance(a, b) {
  return Math.hypot(a.position.x - b.position.x, a.position.y - b.position.y);
}

export function advanceStats(stats, seconds, action = 'idle') {
  const minutes = clamp(number(seconds, 0), 0, 86400) / 60;
  const sleeping = action === 'sleep';
  const moving = MOVING_ACTIONS.includes(action) || action === 'play';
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
  if (action === 'play') { next.mood += 5; next.energy -= 3; }
  if (action === 'groom') next.mood += 2;
  return Object.fromEntries(Object.entries(next).map(([key, value]) => [key, clamp(value, 0, 100)]));
}

export function chooseBehavior(stats, random = Math.random) {
  if (stats.energy < 22) return 'sleep';
  const roll = random();
  if (roll < 0.13) return 'sleep';
  if (roll < 0.22) return 'stretch';
  if (roll < 0.64) return 'walk';
  if (roll < 0.80 && stats.energy > 45) return 'run';
  if (roll >= 0.80 && roll < 0.97) {
    const choices = ['groom', 'curious', 'play', 'sniff', 'wave', 'listen'];
    return choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))];
  }
  return 'idle';
}

// Destinations stay inside the current display's work area.
export function chooseDestination(position, size, area, random = Math.random) {
  const angle = random() * Math.PI * 2;
  const distance = 100 + random() * 240;
  let target = clampPosition({
    x: position.x + Math.cos(angle) * distance,
    y: position.y + Math.sin(angle) * distance * 0.65
  }, size, area);
  if (Math.hypot(target.x - position.x, target.y - position.y) < 20) {
    target = clampPosition({
      x: position.x < area.x + (area.width - size.width) / 2 ? area.x + area.width : area.x,
      y: position.y < area.y + (area.height - size.height) / 2 ? area.y + area.height : area.y
    }, size, area);
  }
  return target;
}
export function stepToward(position, target, step) {
  const dx = target.x - position.x, dy = target.y - position.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= step || distance === 0) return { position: { ...target }, arrived: true };
  return {
    position: { x: Math.round(position.x + dx / distance * step), y: Math.round(position.y + dy / distance * step) },
    arrived: false
  };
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
