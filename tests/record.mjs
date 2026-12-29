// 記録を壊そうとする試験: node tests/record.mjs <en|zh> [試す数]
// 1. 壊れた記録を読ませる  2. 何年も使い続ける（日付が飛んだり、時計が戻ったりもする）
import { app, rng, whole, study } from './app.mjs';
const lang = process.argv[2] || 'en', N = +(process.argv[3] || 40), A = app(lang), W = A.WORDS[3].k;
let bad = 0;
const fail = (what, e) => { if (bad++ < 8) console.log('×', lang, what, String(e && e.stack).slice(0, 600)); };
const junk = r => { const j = [null, undefined, 0, -1, 1e308, -5, .5, NaN, Infinity, '', 'x', '2026-13-45', '2026-02-30', '9999-12-31', '0000-00-00', '<img src=x onerror=alert(1)>', [], {}, [[]], true, false, [W], {k: W}, {items: [], marks: []}, {items: [{k: W}], marks: [9], i: -4}, {items: [null, {k: 'g:x'}], marks: null, i: 99}, W, 'constructor', '__proto__']; return j[Math.floor(r() * j.length)]; };
for (let seed = 1; seed <= N; seed++) {
  const r = rng(seed); A.setS(A.adopt({}));
  try {
    study(A, r, '2026-03-0' + (1 + seed % 9), 6);
    const s = JSON.parse(JSON.stringify(A.S())), spots = [];
    (function walk(o, d) { for (const k in o) { spots.push([o, k]); if (o[k] && typeof o[k] === 'object' && d < 5) walk(o[k], d + 1); } })(s, 0);
    const top = Object.keys(s);
    for (let i = 0; i < 1 + r() * 25; i++) {
      const [o, k] = i % 2 ? [s, top[Math.floor(r() * top.length)]] : spots[Math.floor(r() * spots.length)];
      if (r() < .1) o[['__proto__', 'constructor', 'toString', 'no such word', '2026-02-31'][Math.floor(r() * 5)]] = junk(r); else o[k] = junk(r);
    }
    A.store.setItem(A.KEY, JSON.stringify(s) ?? 'undefined');
    A.setS(A.load()); whole(A);
    const once = A.stable(A.S()); A.setS(A.adopt(JSON.parse(JSON.stringify(A.S())))); if (A.stable(A.S()) !== once) throw new Error('2 回読むと変わる');
    study(A, r, '2026-03-20', 8);
  } catch (e) { fail('壊れた記録 種' + seed, e); }
}
for (const t of ['', 'null', '[]', '1', '"x"', '{', '{"w":[]}', `{"w":{"${W}":null}}`, `{"w":{"${W}":[9,"x",-1,3,4]}}`]) { A.store.setItem(A.KEY, t); try { A.setS(A.load()); whole(A); study(A, rng(3), '2026-04-01', 5); } catch (e) { fail('記録 ' + t, e); } }
for (let seed = 1; seed <= Math.ceil(N / 40); seed++) {
  const r = rng(seed * 991); A.setS(A.adopt({})); let T = '2026-01-01';
  try { for (let d = 0; d < 300; d++) { study(A, r, T, 2); T = A.addDays(T, r() < .02 ? -3 : r() < .1 ? 40 : 1); } } catch (e) { fail('長く使う 種' + seed + ' ' + T, e); }
}
console.log(bad ? `壊れた: ${lang} の記録 ${bad} 件` : `壊れない: ${lang} の記録 ${N} 通り、300 日使って語彙数 ${A.computeV()}`);
process.exit(bad ? 1 : 0);
