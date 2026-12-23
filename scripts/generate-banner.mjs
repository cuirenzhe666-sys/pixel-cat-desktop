import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function pet(skin, x, y, width, height) {
  const source = readFileSync(path.join(root, 'assets', 'pets', skin + '.svg'), 'utf8');
  const inner = source.slice(source.indexOf('>') + 1, source.lastIndexOf('</svg>'))
    .replace(/id="([^"]+)"/g, (_, id) => 'id="' + skin + '-' + id + '"')
    .replace(/url\(#([^)]+)\)/g, (_, id) => 'url(#' + skin + '-' + id + ')');
  const viewBox = source.match(/viewBox="([^"]+)"/)?.[1] || '0 0 256 216';
  return '<svg x="' + x + '" y="' + y + '" width="' + width + '" height="' + height +
    '" viewBox="' + viewBox + '">' + inner + '</svg>';
}
const stars = Array.from({ length: 78 }, (_, i) => {
  const x = 20 + (i * 137 + 43) % 1060, y = 14 + (i * 79 + 17) % 382;
  return '<circle cx="' + x + '" cy="' + y + '" r="' + (i % 5 === 0 ? 1.8 : 1) +
    '" fill="#e7d4ff" opacity="' + (0.22 + (i % 5) * 0.12).toFixed(2) + '"/>';
}).join('');
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="410" viewBox="0 0 1100 410" role="img" aria-label="Star Pals desktop companions">' +
  '<defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#171329"/><stop offset=".55" stop-color="#30214e"/><stop offset="1" stop-color="#17172f"/></linearGradient>' +
  '<radialGradient id="halo"><stop stop-color="#9b70e6" stop-opacity=".58"/><stop offset="1" stop-color="#9b70e6" stop-opacity="0"/></radialGradient>' +
  '<linearGradient id="line"><stop stop-color="#bd94ff" stop-opacity=".15"/><stop offset=".5" stop-color="#e3baff" stop-opacity=".75"/><stop offset="1" stop-color="#bd94ff" stop-opacity=".1"/></linearGradient></defs>' +
  '<rect width="1100" height="410" rx="24" fill="url(#bg)"/><ellipse cx="805" cy="204" rx="320" ry="210" fill="url(#halo)"/>' + stars +
  '<g fill="none" stroke="url(#line)"><ellipse cx="813" cy="290" rx="272" ry="66"/><ellipse cx="813" cy="290" rx="225" ry="48"/><path d="M515 336 Q790 390 1080 322"/></g>' +
  '<g fill="#ebd7ff"><path d="M620 54l3 10 10 3-10 3-3 10-3-10-10-3 10-3z"/><path d="M1015 83l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/></g>' +
  '<rect x="54" y="67" width="182" height="29" rx="14.5" fill="#694b99" fill-opacity=".48" stroke="#af8ce5" stroke-opacity=".6"/>' +
  '<text x="70" y="86" fill="#e7d6ff" font-family="Segoe UI,Arial,sans-serif" font-size="12" font-weight="700" letter-spacing="2">DESKTOP · V4</text>' +
  '<text x="50" y="178" fill="#fff4ff" font-family="Segoe UI,Arial,sans-serif" font-size="66" font-weight="800" letter-spacing="1">STAR PALS</text>' +
  '<text x="55" y="219" fill="#d6bafa" font-family="Segoe UI,Arial,sans-serif" font-size="23" font-weight="500">A little universe on your desktop.</text>' +
  '<path d="M55 249h378" stroke="#a67ce5" stroke-opacity=".65"/>' +
  '<text x="55" y="284" fill="#c2b6d9" font-family="Segoe UI,Arial,sans-serif" font-size="15" letter-spacing="1">WANDER  /  PLAY  /  CHAT</text>' +
  pet('cosmic', 568, 124, 204, 190) + pet('dog', 864, 130, 209, 191) + pet('white', 702, 111, 230, 222) +
  '</svg>';
writeFileSync(path.join(root, 'docs', 'banner.svg'), svg);
