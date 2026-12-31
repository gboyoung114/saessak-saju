// credits.html 을 읽어 src/photo-credits.js 를 만든다. 사진을 추가하면 다시 실행한다: node tools/photo-credits.mjs
import fs from 'node:fs';
import { IDOLS } from '../src/idols.js';
import { portraits } from '../src/portraits.js';

const root = new URL('..', import.meta.url);
const html = fs.readFileSync(new URL('credits.html', root), 'utf8');
const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim();
const byLabel = new Map();
for (const m of html.matchAll(/<li><strong>(.+?)<\/strong>:.*?<\/a> — (.*?) · <a href="[^"]+">([^<]+)<\/a><\/li>/g)) {
  const author = strip(m[2]).replace(/ \(YouTube\)$/, '').replace(/^https?:\/\/(www\.)?/, '');
  byLabel.set(m[1], `${author} · ${m[3]}`);
}
// index.html 하단에만 출처가 적힌 사진
const EXTRA = {
  '세븐틴/원우': 'Han Cinema · CC BY-SA 3.0',
  '마마무/화사': 'open!sesame · CC BY 4.0',
  '오마이걸/효정': '티비텐 · CC BY 3.0',
  '엔믹스/규진': 'Marie Claire Korea · CC BY 3.0',
  '투어스/영재': 'tenasia · CC BY 3.0',
  ...Object.fromEntries(['시온', '리쿠', '유우시', '재희', '료', '사쿠야'].map((n) => [`NCT WISH/${n}`, 'numbuzin · CC BY 4.0'])),
};
const out = {};
const missing = [];
for (const i of IDOLS) {
  const key = `${i.group}/${i.name}`;
  if (!portraits[key]) continue;
  const c = byLabel.get(`${i.group} ${i.name}`) || EXTRA[key];
  if (c) out[key] = c; else missing.push(key);
}
fs.writeFileSync(new URL('src/photo-credits.js', root),
  `// tools/photo-credits.mjs 가 credits.html 에서 만든 파일. 직접 고치지 말 것.\n// 결과 카드에 사진을 넣을 때 저작자와 라이선스를 함께 적는 데 쓴다.\nexport const photoCredits = ${JSON.stringify(out, null, 1)};\n`);
console.log(`${Object.keys(out).length}명 기록`, missing.length ? `/ credits.html 에 없는 사진: ${missing.join(', ')}` : '');
