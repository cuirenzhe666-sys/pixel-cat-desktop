import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const source = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species_names.csv';
const csv = process.argv[2] ? await readFile(process.argv[2], 'utf8') : await fetch(source).then(response => {
  if (!response.ok) throw new Error('图鉴数据下载失败 ' + response.status);
  return response.text();
});
function fields(line) {
  const result = [];
  let value = '', quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (quoted && line[i + 1] === '"') { value += '"'; i++; }
      else quoted = !quoted;
    } else if (c === ',' && !quoted) { result.push(value); value = ''; }
    else value += c;
  }
  result.push(value);
  return result;
}
const entries = new Map();
for (const line of csv.split(/\r?\n/).slice(1)) {
  const [rawId, language, name] = fields(line);
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1 || !['9', '12'].includes(language)) continue;
  if (!entries.has(id)) entries.set(id, { id });
  entries.get(id)[language === '9' ? 'en' : 'zh'] = name;
}
const catalog = [...entries.values()].filter(p => p.en && p.zh).sort((a, b) => a.id - b.id);
if (!catalog.length) throw new Error('图鉴数据为空');
await writeFile(fileURLToPath(new URL('../src/shared/pokemon-catalog.json', import.meta.url)), JSON.stringify(catalog), 'utf8');
console.log('已生成 ' + catalog.length + ' 种宝可梦名称。');
