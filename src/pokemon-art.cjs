const fs = require('node:fs/promises');
const path = require('node:path');
const { net } = require('electron');
const pending = new Map();
const MAX_BYTES = 8 * 1024 * 1024;
const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
function validPng(bytes) {
  return bytes.length > 8 && bytes.length <= MAX_BYTES && bytes.subarray(0, 8).equals(signature);
}
async function readOrDownload(id, cacheDir) {
  const file = path.join(cacheDir, id + '.png');
  try {
    const cached = await fs.readFile(file);
    if (validPng(cached)) return cached;
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
  // The renderer cannot choose a host or path. Only a validated species ID reaches this URL.
  const url = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/' + id + '.png';
  const response = await net.fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error('原画暂不可用（HTTP ' + response.status + '）');
  if (Number(response.headers.get('content-length')) > MAX_BYTES) throw new Error('原画文件过大');
  const chunks = [];
  let length = 0;
  for await (const chunk of response.body) {
    length += chunk.length;
    if (length > MAX_BYTES) throw new Error('原画文件过大');
    chunks.push(Buffer.from(chunk));
  }
  const bytes = Buffer.concat(chunks);
  if (!validPng(bytes)) throw new Error('原画格式无效');
  await fs.mkdir(cacheDir, { recursive: true });
  await fs.writeFile(file + '.tmp', bytes);
  await fs.rename(file + '.tmp', file);
  return bytes;
}
function loadPokemonArt(id, cacheDir) {
  if (!Number.isInteger(id) || id < 1 || id > 1025) return Promise.reject(new Error('无效编号'));
  const key = path.join(cacheDir, String(id));
  if (!pending.has(key)) pending.set(key, readOrDownload(id, cacheDir).finally(() => pending.delete(key)));
  return pending.get(key);
}
module.exports = { loadPokemonArt };
