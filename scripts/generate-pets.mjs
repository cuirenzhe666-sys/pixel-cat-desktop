// Original, resolution-independent illustrations. No third-party character art is bundled.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const dir = fileURLToPath(new URL('../assets/pets/', import.meta.url));
mkdirSync(dir, { recursive: true });
const palettes = {
  white: ['#ffffff','#e9e6f8','#aaa6ce','#51496e','#82c9d4','#f2a4bc'],
  black: ['#8986a3','#514d70','#292640','#211c38','#f2c677','#d58da8'],
  orange: ['#ffe6b2','#f9ad66','#c46b45','#754053','#83c5b4','#f29d9e'],
  cosmic: ['#e8caff','#a985ef','#654ca9','#382753','#7fe3df','#ed9cd6'],
  dog: ['#fff0d2','#d9a478','#9e654e','#594052','#85baba','#e69a9c'],
  bunny: ['#fff7f3','#ead5df','#b99db6','#6a506e','#92b4da','#ed9fb3'],
  fox: ['#ffe2a3','#ed8650','#ad493a','#66364a','#83c7ba','#e995a5'],
  owl: ['#ffe4a6','#c9925c','#86604f','#533e56','#e4b65e','#e9a0ae'],
  dragon: ['#b3f3e7','#6bbbc6','#5582af','#394970','#e7bb71','#e7a1c2']
};
function svg(name, colors) {
  const [light, mid, shade, ink, iris, pink] = colors;
  const p = (d, fill = 'url(#fur)', stroke = ink, w = 2.2) =>
    '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const e = (x,y,rx,ry,fill,extra = '') => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" ' + extra + '/>';
  const eye = (x,y,scale = 1) => '<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ')">' +
    e(0,0,8,11,ink) + e(0,1,5.5,7.5,'url(#iris)') + e(0,-1,2.8,6,ink) +
    e(-2.7,-5,2.6,2.8,'#fff') + e(3,4,1.3,1.6,'#fff') + '</g>';
  const group = (name, content) => '<g class="' + name + '">' + content + '</g>';
  const paws = group('paw-front', p('M91 167 Q84 179 94 183 Q107 188 119 181 L121 167 Z') +
    p('M99 179 l1 4 M108 179 l1 4','none',shade,1.4)) +
    group('paw-back', p('M142 165 Q135 180 148 183 Q163 186 173 178 L170 164 Z') +
    p('M151 178 l1 4 M161 177 l1 4','none',shade,1.4));
  const cheeks = e(66,121,10,4,'url(#blush)') + e(127,121,10,4,'url(#blush)');
  const face = group('eyes', eye(77,105) + eye(115,105)) + cheeks +
    p('M91 117 Q96 114 101 117 Q97 123 94 121 Z',pink,ink,1.3) +
    p('M96 122 Q93 129 87 125 M96 122 Q100 129 106 125','none',ink,1.6);
  let back = '', head = '', details = '';
  if (['white','black','orange','cosmic'].includes(name)) {
    back = p('M157 153 C180 166 202 151 204 130 C205 119 195 115 189 124 C185 133 189 141 175 143 Z') +
      p('M190 128 Q196 121 200 128','none',light,2);
    head = p('M53 89 Q46 69 53 38 Q57 32 66 40 L84 59 Q100 53 113 60 L132 38 Q140 32 144 42 Q150 64 141 88 C157 104 149 129 132 139 Q98 156 64 138 C45 127 39 105 53 89 Z') +
      p('M57 48 Q55 66 63 78 L77 65 Z','url(#ear)',shade,1.4) +
      p('M137 48 L121 65 L137 77 Q142 63 137 48 Z','url(#ear)',shade,1.4) +
      p('M83 62 Q87 74 92 76 M95 59 Q99 71 100 76 M108 61 Q112 69 111 73','none',shade,2);
    details = face + p('M57 117 Q43 112 37 114 M58 124 Q45 123 39 128 M135 117 Q147 112 155 115 M134 124 Q146 123 152 128','none',shade,1.5);
    if (name === 'cosmic') details += p('M96 79 l2 4 5 1 -5 2 -2 5 -2 -5 -5 -2 5 -1 Z','#fff1bb','none',0);
  } else if (name === 'dog') {
    back = p('M158 151 Q185 158 193 136 Q199 121 207 129 Q212 140 201 153 Q187 171 163 165 Z');
    head = p('M61 77 Q74 58 98 61 Q129 60 143 82 Q155 107 139 131 Q120 151 91 145 Q57 143 48 119 Q42 95 61 77 Z') +
      p('M60 78 C38 69 32 92 38 119 Q43 139 56 131 Q66 125 67 106 Z','url(#coat)') +
      p('M136 78 C158 69 167 95 157 121 Q151 135 141 130 Q130 124 130 105 Z','url(#coat)');
    details = e(96,121,24,15,'url(#fur)') + face +
      p('M92 116 Q96 113 101 116 Q101 122 96 123 Q91 122 92 116 Z',ink,ink,1);
  } else if (name === 'bunny') {
    back = e(174,150,15,15,'url(#fur)');
    head = p('M69 81 C55 58 49 18 60 12 Q73 8 82 44 L91 71 Z') +
      p('M105 73 C107 41 120 9 131 13 Q144 18 133 48 L121 82 Z') +
      p('M68 64 Q58 29 63 21 Q70 23 77 51 L82 69 Z','url(#ear)',shade,1.3) +
      p('M114 65 Q123 27 131 22 Q136 27 127 49 L120 70 Z','url(#ear)',shade,1.3) +
      p('M51 100 Q53 73 84 68 Q111 62 133 80 Q151 97 143 120 Q135 145 100 148 Q61 148 50 126 Q43 114 51 100 Z');
    details = face + e(96,119,3,2,pink);
  } else if (name === 'fox') {
    back = p('M151 151 C185 169 213 152 218 117 Q210 123 206 116 Q188 112 177 133 Q166 141 151 139 Z','url(#coat)') +
      p('M205 117 Q211 123 218 117 Q214 137 203 145 Q207 130 197 123 Z','url(#fur)',shade,1.2);
    head = p('M51 90 L49 38 Q51 33 59 40 L82 64 Q99 59 115 64 L140 38 Q146 34 146 43 L143 91 Q153 104 150 116 L158 125 L142 126 Q127 146 98 148 Q69 147 53 128 L40 125 L48 115 Q43 102 51 90 Z','url(#coat)') +
      p('M56 48 L60 78 L75 67 Z','url(#ear)',shade,1.4) +
      p('M139 48 L121 67 L138 79 Z','url(#ear)',shade,1.4) +
      p('M50 108 Q65 113 79 118 Q96 125 115 117 Q131 111 146 108 Q144 137 103 145 Q66 146 50 126 Z');
    details = face;
  } else if (name === 'owl') {
    back = p('M149 143 Q175 132 181 148 Q182 162 162 169 Z');
    head = p('M48 86 L53 49 Q64 52 77 67 Q100 58 121 68 L142 49 L145 91 Q153 109 144 127 Q132 146 99 149 Q63 147 51 128 Q42 111 48 86 Z','url(#coat)') +
      p('M52 92 Q61 72 80 76 Q93 78 98 96 Q105 76 120 76 Q140 76 145 96 Q149 123 121 137 Q104 139 98 125 Q89 139 73 136 Q48 124 52 92 Z');
    details = group('eyes', eye(78,105,1.3) + eye(119,105,1.3)) + p('M91 119 L99 130 L106 119 Q98 114 91 119 Z',iris,ink,1.5);
  } else {
    back = p('M158 146 Q181 165 202 143 Q211 134 213 123 Q219 144 205 158 Q186 178 161 162 Z','url(#coat)') +
      p('M147 134 Q151 92 185 83 Q177 100 184 113 Q174 109 168 123 Q160 120 154 140 Z','url(#ear)',ink,1.8);
    head = p('M56 83 Q51 70 58 49 L69 65 Q87 56 110 64 L122 45 Q129 55 129 69 Q149 82 149 105 Q152 130 131 140 Q106 153 75 142 Q48 135 47 112 Q44 96 56 83 Z') +
      p('M59 62 Q64 68 69 73 M118 69 Q123 61 123 54','none',shade,2);
    details = face + p('M84 70 Q97 75 105 69','none',light,2);
  }
  const body = p('M99 131 Q126 116 151 127 Q171 136 177 153 Q182 170 163 178 Q143 186 115 177 Q95 169 99 131 Z','url(#coat)') +
    p('M108 136 Q132 124 145 134 Q154 148 144 165 Q127 174 108 166 Z','url(#fur)','none',0) +
    p('M120 170 Q151 181 174 161 Q170 177 151 180 Q130 181 116 175 Z','url(#underside)','none',0) +
    p('M145 131 Q164 132 173 152 Q166 145 156 144 Z','url(#gloss)','none',0) +
    p('M155 136 Q170 143 171 153','none',light,2.2);
  const faceLight = p('M52 111 Q58 134 88 140 Q120 148 140 125 Q132 142 104 145 Q68 145 55 129 Z','url(#underside)','none',0) +
    p('M56 93 Q63 78 82 75 Q99 71 111 78 Q76 76 61 103 Z','url(#gloss)','none',0);
  const defs = '<defs>' +
    '<radialGradient id="fur" cx=".32" cy=".23" r=".88"><stop stop-color="' + light + '"/><stop offset=".43" stop-color="' + light + '"/><stop offset=".77" stop-color="' + mid + '"/><stop offset="1" stop-color="' + shade + '"/></radialGradient>' +
    '<linearGradient id="underside" x2="0" y2="1"><stop stop-color="' + shade + '" stop-opacity="0"/><stop offset="1" stop-color="' + ink + '" stop-opacity=".42"/></linearGradient>' +
    '<radialGradient id="gloss" cx=".28" cy=".18" r=".85"><stop stop-color="' + light + '" stop-opacity=".8"/><stop offset="1" stop-color="' + light + '" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="coat" x1=".15" y1="0" x2=".85" y2="1"><stop stop-color="' + light + '"/><stop offset=".48" stop-color="' + mid + '"/><stop offset="1" stop-color="' + shade + '"/></linearGradient>' +
    '<linearGradient id="ear" x1="0" y1="0" x2="1" y2="1"><stop stop-color="' + light + '"/><stop offset=".45" stop-color="' + pink + '"/><stop offset="1" stop-color="' + shade + '"/></linearGradient>' +
    '<linearGradient id="iris" x1="0" y1="0" x2="0" y2="1"><stop stop-color="' + shade + '"/><stop offset="1" stop-color="' + iris + '"/></linearGradient>' +
    '<radialGradient id="blush"><stop stop-color="' + pink + '" stop-opacity=".9"/><stop offset="1" stop-color="' + pink + '" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="shadow"><stop stop-color="#372951" stop-opacity=".28"/><stop offset="1" stop-color="#372951" stop-opacity="0"/></radialGradient></defs>';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="205" height="188" viewBox="22 7 205 188" role="img" aria-label="' + name + '">' +
    defs + group('ground-shadow', e(126,184,85,12,'url(#shadow)')) +
    group('tail', back) + group('body', body) + group('paws', paws) +
    group('head', head + faceLight + details) + '</svg>';
}
for (const [name, palette] of Object.entries(palettes)) writeFileSync(path.join(dir, name + '.svg'), svg(name, palette));
console.log('已生成 ' + Object.keys(palettes).length + ' 幅原创矢量宠物插画。');
