// 日本語 → 英語・中国語のカードで、開く前の面に答えが出ていないか、全部の語を見る: node tests/front.mjs
import { app } from './app.mjs';
let bad = 0;
const fail = (e, q) => { if (bad++ < 20) console.log('× 開く前に答えが見える:', e.w, '|', q); };
const words = s => s.toLowerCase().match(/[a-z]+/g) || [];
const want = (got, right) => { if (got !== right) { bad++; console.log('× 伏せ方が違う:', got, '≠', right); } };

const en = app('en'), covered = {en: 0, zh: 0};
for (const e of en.WORDS) {
  const q = en.ask(e), hide = s => s.replace(/[A-Za-z]_+/g, ' ');   // 伏せた所を除いて、残った英語を見る
  if (q !== e.m) covered.en++;
  const own = words(e.w).join(' '), seen = s => ` ${words(s).join(' ')} `.includes(` ${own} `);
  if (own.length > 1 && (seen(hide(q)) || (e.b && seen(hide(e.b))))) fail(e, `${q} / ${e.b}`);
  if (e.b && !e.b.includes('_') && e.w.length > 1) fail(e, e.b);   // どこも伏せていない例文
}
const E = k => en.ask(en.BY[k]);
want(E('soaking'), 'びしょぬれの（s______ wet）');
want(E('criteria'), '基準（c________ の複数形）');
want(E('perhaps'), en.BY.perhaps.m);   // 答えではない英語（maybe）は残す

const zh = app('zh');
for (const e of zh.WORDS) {
  const q = zh.ask(e);
  if (q !== e.m) covered.zh++;
  if ((q.match(/[（「][^（）「」]*[〜…][^（）「」]*[）」]/g) || []).some(b => b.includes(e.w))) fail(e, q);
  let ex = e.e;
  for (const i of [...e.at].reverse()) ex = ex.slice(0, i) + ex.slice(i + e.w.length);
  if (e.at.length < 1 || (e.w.length > 1 && ex.includes(e.w))) fail(e, ex);
}
want(zh.ask(zh.BY['越']), '（＿〜＿…で）〜すればするほど…');
want(zh.ask(zh.BY['数学']), '数学');
if (!covered.en || !covered.zh) { bad++; console.log('× 伏せたカードが 1 枚も無い'); }
console.log(bad ? `答えが見えるカード: ${bad} 件` : `開く前に答えは見えない: ${en.WORDS.length + zh.WORDS.length} 枚（意味の中を伏せたのは英語 ${covered.en}・中国語 ${covered.zh}）`);
process.exit(bad ? 1 : 0);
