import { readFile, writeFile } from 'node:fs/promises';
const base = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/';
async function read(name, local) {
  if (local) return readFile(local, 'utf8');
  const response = await fetch(base + name);
  if (!response.ok) throw new Error('数据下载失败 ' + name);
  return response.text();
}
const rows = text => text.trim().split(/\r?\n/).slice(1).map(line => line.split(','));
const names = new Map(rows(await read('type_names.csv', process.argv[3]))
  .filter(([id, lang]) => Number(id) <= 18 && lang === '12')
  .map(([id, , name]) => [Number(id), name.replace(/^"|"$/g, '')]));
const types = Array.from({ length: 1025 }, () => []);
for (const [rawId, rawType, slot] of rows(await read('pokemon_types.csv', process.argv[2]))) {
  const id = Number(rawId), name = names.get(Number(rawType));
  if (id >= 1 && id <= types.length && name) types[id-1][Number(slot)-1] = name;
}
if (types.some(t => !t[0])) throw new Error('属性数据不完整');
await writeFile(new URL('../src/shared/pokemon-types.json', import.meta.url), JSON.stringify(types), 'utf8');
console.log('已生成 ' + types.length + ' 种宝可梦的属性。');
