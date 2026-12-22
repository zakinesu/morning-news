// 解説つきの news.json から、公開用の news.json を作る。
// 外すのは、記事ごとの x.j（仕事への関わり）と x.a（次の一手）。x.i（影響）は残す。
// 使い方: node scripts/make-public.mjs <もとの news.json> [書き出し先。省略すると ./news.json]
import fs from 'node:fs';

const [src, out = 'news.json'] = process.argv.slice(2);
if (!src) { console.error('使い方: node scripts/make-public.mjs <もとの news.json> [書き出し先]'); process.exit(1); }

const rows = JSON.parse(fs.readFileSync(src, 'utf8'));
if (!Array.isArray(rows)) { console.error(`${src}: いちばん外側が配列ではありません`); process.exit(1); }

let removed = 0;
const pub = rows.map((a) => {
  if (!a || a.meta || !a.x || typeof a.x !== 'object') return a;
  const { j, a: act, ...x } = a.x;
  if (j != null || act != null) removed++;
  const { x: _, ...rest } = a;
  return Object.keys(x).length ? { ...rest, x } : rest;
});

fs.writeFileSync(out, '[\n' + pub.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(`${out} に書き出しました。${pub.filter((a) => a && !a.meta).length}本のうち${removed}本から解説を外しました`);
