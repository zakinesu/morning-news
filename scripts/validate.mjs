// news.json と thumbs.json が、サイトで表示できる形になっているかを確かめる。
// 使い方: node scripts/validate.mjs [フォルダ]   （省略するとリポジトリの直下）
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2] || '.';
const errors = [];
const fail = (m) => errors.push(m);
const load = (name) => {
  try { return JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')); }
  catch (e) { fail(`${name}: JSONとして読めません（${e.message}）`); return null; }
};
const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const isUrl = (v) => isStr(v) && /^https?:\/\/[^\s"'<>]+$/.test(v);
const REGIONS = ['jp', 'vn', 'sea', 'world'];

const news = load('news.json');
let edition = '';
let count = 0;
if (news) {
  if (!Array.isArray(news)) fail('news.json: いちばん外側が配列ではありません');
  else {
    const meta = news.find((x) => x && x.meta);
    if (!meta) fail('news.json: メタ行（"meta":1）がありません');
    else {
      if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(meta.updated || '')) fail(`news.json: メタ行の updated が "YYYY-MM-DD HH:MM" ではありません（${meta.updated}）`);
      edition = String(meta.updated || '').slice(0, 10);
      if (!Array.isArray(meta.picks) || !meta.picks.every(isUrl)) fail('news.json: メタ行の picks がURLの配列ではありません');
    }
    const urls = new Set();
    news.forEach((a, i) => {
      if (!a || a.meta) return;
      const at = `news.json ${i + 1}件目`;
      if (!REGIONS.includes(a.r)) fail(`${at}: r が ${REGIONS.join('/')} のどれでもありません（${a.r}）`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a.d || '')) fail(`${at}: d が日付ではありません（${a.d}）`);
      if (![1, 2, 3].includes(a.lv)) fail(`${at}: lv が 1〜3 ではありません（${a.lv}）`);
      for (const k of ['t', 's', 'src']) if (!isStr(a[k])) fail(`${at}: ${k} が空です`);
      if (!isUrl(a.url)) fail(`${at}: url がURLではありません（${a.url}）`);
      if (a.x != null && (typeof a.x !== 'object' || ['i', 'j', 'a'].some((k) => a.x[k] != null && typeof a.x[k] !== 'string'))) fail(`${at}: x の形が違います`);
      if (a.x && (a.x.j != null || a.x.a != null)) fail(`${at}: 公開しない解説（x.j / x.a）が入っています。scripts/make-public.mjs を通してください`);
      if (a.g != null && (typeof a.g !== 'object' || !isStr(a.g.w) || !isStr(a.g.d))) fail(`${at}: g の形が違います`);
      if (a.d === edition) { count++; if (urls.has(a.url)) fail(`${at}: 同じ url が2回あります（${a.url}）`); urls.add(a.url); }
    });
    if (meta && !count) fail(`news.json: ${edition} の記事が1本もありません`);
    if (meta && Array.isArray(meta.picks)) for (const u of meta.picks) if (!urls.has(u)) fail(`news.json: picks のURLが今日の記事にありません（${u}）`);
  }
}

const thumbs = load('thumbs.json');
let thumbCount = 0;
if (thumbs) {
  if (!Array.isArray(thumbs)) fail('thumbs.json: いちばん外側が配列ではありません');
  else thumbs.forEach((t, i) => {
    if (!t || t.meta) return;
    const at = `thumbs.json ${i + 1}件目`;
    if (!isUrl(t.u)) fail(`${at}: u がURLではありません`);
    const s = t.svg;
    if (!isStr(s) || !/^<svg[\s>]/.test(s) || !/<\/svg>\s*$/.test(s)) { fail(`${at}: svg が <svg>…</svg> ではありません`); return; }
    if (Buffer.byteLength(s) > 6000) fail(`${at}: svg が大きすぎます（${Buffer.byteLength(s)}バイト）`);
    if (/<\s*(script|foreignObject|image|iframe|use)\b/i.test(s)) fail(`${at}: svg に使えない要素があります`);
    if (/\son[a-z]+\s*=/i.test(s)) fail(`${at}: svg にイベント属性があります`);
    if (/(href|src)\s*=|url\(\s*['"]?\s*(https?:|\/\/|data:)|javascript:/i.test(s)) fail(`${at}: svg に外部参照があります`);
    thumbCount++;
  });
}

for (const f of ['news.json', 'thumbs.json']) {
  try { const kb = fs.statSync(path.join(dir, f)).size / 1024; if (kb > 500) fail(`${f}: ${kb.toFixed(0)}KBあります。500KB未満にしてください`); } catch {}
}

if (errors.length) {
  console.error(`公開できません。${errors.length}件の問題があります。`);
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log(`OK: ${edition} の版、記事${count}本、サムネイル${thumbCount}枚`);
