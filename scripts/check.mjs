import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? files(full) : [full];
  });
}
let count = 0;
for (const dir of ['src', 'scripts', 'tests']) for (const file of files(path.join(root, dir))) {
  if (/\.(mjs|cjs)$/.test(file)) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (result.status !== 0) throw new Error(result.stderr || '语法检查失败 ' + file);
    count++;
  }
  if (file.endsWith('.html')) {
    const html = readFileSync(file, 'utf8');
    if (!html.includes('Content-Security-Policy')) throw new Error('缺少 CSP ' + file);
    for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      if (!existsSync(path.resolve(path.dirname(file), match[1]))) throw new Error('资源不存在 ' + match[1]);
    }
  }
}
console.log('语法和页面资源检查通过，共 ' + count + ' 个脚本。');
