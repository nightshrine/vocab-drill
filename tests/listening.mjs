// Listening の数え方の試験: node tests/listening.mjs [試す数] [始める番号]
// 決まり（README の「Listening の数え方」）どおりに別の書き方で数え直して、アプリの数と比べる
import assert from 'assert';
import { app, rng, json } from './app.mjs';
const N = +(process.argv[2] || 60), FROM = +(process.argv[3] || 0), sheets = json('sheets/index.json').sheets, raw = json('sheets/words.json'), T = {en: app('en'), zh: app('zh')};
const plain = x => JSON.parse(JSON.stringify(x)), L = T.en, W = L.sheetWords(raw);
for (const s of sheets) if (s.l === 'en') assert.equal(raw.s[s.s].length, s.n, s.s); else assert(!raw.s[s.s]);
assert.equal(raw.w.split(' ').length, raw.l.length);
for (let i = 0; i < 1500; i++) { const d = new Date(Date.UTC(2024, 0, 1 + i)), k = L.dayNo(d.toISOString().slice(0, 10)), m = L.monday(k); assert.equal(L.dayIso(k), d.toISOString().slice(0, 10)); assert.equal(new Date(m * 864e5).getUTCDay(), 1); assert(k - m >= 0 && k - m < 7); assert.equal(L.monthOf(k), d.getUTCFullYear() * 12 + d.getUTCMonth()); }
function count(log, today, lang) {
  const read = {}, rw = {}, wk = today - ((new Date(today * 864e5).getUTCDay() + 6) % 7), weeks = Array(8).fill(0);
  for (const [s, i, d] of log) {
    const sh = sheets.find(x => x.s === s);
    if ((sh ? sh.l : 'en') !== lang) continue;
    for (let k = 0; k < 8; k++) if (d >= wk - 7 * k && d < wk - 7 * k + 7) weeks[7 - k]++;
    if (sh && +i <= sh.n) (read[s] ??= new Set()).add(+i);
  }
  if (lang === 'en') for (const s in read) for (const i of read[s]) for (const w of raw.s[s][i - 1]) rw[w] = (rw[w] || 0) + 1;
  const c = up => Object.entries(rw).filter(([k, v]) => v >= 2 && (!up || +raw.l[k] >= 3)).length, by = Object.fromEntries(Object.entries(read).map(([s, x]) => [s, x.size]));
  return {by, read: Object.values(by).reduce((a, b) => a + b, 0), weeks, words: [c(), c(1)]};
}
for (let seed = FROM + 1; seed <= FROM + N; seed++) {
  const r = rng(seed * 31), I = n => Math.floor(r() * n), zh = sheets.find(s => s.l === 'zh'), pool = [zh, ...Array(1 + I(5))].map(x => x || sheets[I(sheets.length)]), truth = new Map();
  let rec = L.cleanRec(null), day = 20000 + I(3000);
  for (let d = 0; d < 10 + I(60); d++) {
    day += [0, 1, 1, 1, 2, 8][I(6)];
    for (let k = 0; k < I(12); k++) {   // 続きの何文かを読む。前の版の答え（1〜3）が残っている文もある。同じ日に読み直しても、その日の記録は変わらない
      const s = r() < .02 ? {s: 'gone', n: 50} : pool[I(pool.length)], i = 1 + I(Math.min(s.n + (r() < .05 ? 5 : 0), r() < .5 ? 12 : 999)), nums = [...Array(1 + I(5))].map((_, k) => i + k), key = n => `${s.s}|${n}|${day}`;
      if (r() < .3 && !truth.has(key(i))) { const x = 1 + I(3); ((rec[s.s] ??= {})[i] ??= []).push(day * 10 + x); truth.set(key(i), x); }
      rec = L.markRead(rec, s.s, nums, day); for (const n of nums) if (!truth.has(key(n))) truth.set(key(n), 2);
    }
    if (r() < .2) rec = L.cleanRec(plain(rec));
  }
  const today = day + I(12), log = [...truth].map(([k]) => { const [s, i, d] = k.split('|'); return [s, i, +d]; });
  let n = 0; for (const s in rec) for (const i in rec[s]) for (const e of rec[s][i]) { assert.equal(truth.get(`${s}|${i}|${Math.floor(e / 10)}`), e % 10); n++; } assert.equal(n, truth.size);
  for (const lang of ['en', 'zh']) {
    const a = T[lang].lTally(rec, sheets, lang === 'en' ? W : null, today), b = count(log, today, lang);
    assert.deepEqual([a.read, a.total, a.week.reduce((x, y) => x + y), plain(a.weeks)], [b.read, b.weeks[7], b.weeks[7], b.weeks]);
    assert.deepEqual(plain(Object.fromEntries([...a.by].filter(x => x[1]))), b.by);
    if (lang === 'en') { assert.deepEqual([a.words.read, a.words.readUp], b.words); for (const x of a.words.lv) assert(x.read <= x.all); }
  }
}
// 壊れた記録
const r = rng(FROM + 5), I = n => Math.floor(r() * n), junk = () => [null, undefined, 0, -1, 1.5, NaN, 'x', '', [], {}, [[]], true, 206213, 206210, 206214, 9e15, '206213', {a: 1}, [206213, 'x', null, 206213], 1e308][I(20)];
const thing = (names, make) => { const o = {}; for (let k = 0; k < I(6); k++) Object.defineProperty(o, names[I(names.length)], {value: make(), enumerable: true, configurable: true, writable: true}); return o; };
for (let t = 0; t < N * 20; t++) {
  const v = r() < .1 ? junk() : thing([sheets[I(25)].s, '__proto__', 'constructor', 'toString', '', 'a/b'], () => (r() < .3 ? junk() : thing(['1', '2', '0', '-1', '1.5', '007', '99999', 'constructor', '__proto__'], () => (r() < .4 ? junk() : [...Array(I(5))].map(junk)))));
  const c = L.cleanRec(v); assert.equal(JSON.stringify(c), JSON.stringify(L.cleanRec(plain(c))));
  assert(Number.isFinite(L.lTally(c, sheets, W, 20620 + I(20)).read)); L.markRead(c, sheets[0].s, [1, 2], 20630); assert.equal(JSON.stringify(c), JSON.stringify(L.cleanRec(plain(c))));
  const box = {rec: v, pos: r() < .3 ? junk() : thing(['a/b.md', '__proto__', 'x'], () => (r() < .4 ? junk() : thing(['i', 'num', 'm', 'n', 't'], junk))), goal: r() < .3 ? junk() : thing(['w', 'zh', 'x'], junk), layout: r() < .3 ? junk() : thing(['order', 'alias', 'assign', 'closed'], junk)};
  const at = k => { const x = box[k]; if (x === undefined) L.store.removeItem(L.LKEY[k]); else L.store.setItem(L.LKEY[k], JSON.stringify(x)); };
  Object.keys(box).forEach(at);
  const one = L.sheetRecord(), same = o => L.stable(Object.assign({}, o, {got: 0})); L.loadGoal(); T.zh.loadGoal();
  const two = L.mergeSheets(null, one, Object.assign({app: 'lsheets'}, plain(box) || {}, {rec: L.cleanRec(v)})); assert(L.saveSheetRecord(two)); const three = L.sheetRecord();
  assert.equal(same(L.mergeSheets(three, three, three)), same(three)); assert.equal(({}).a, undefined);
}
// 読んだかの決まり。画面に 6 文出るシートを、いろいろな速さで動かす。ページと同じく、0.25 秒ごとに見て、まん中より上へ来た文を数える
const near = (a, b, d, what) => assert(Math.abs(a - b) <= d, `${what}: ${a}（${b} のはず）`);
assert.equal(L.readTime(''), 600); assert.equal(L.readTime("I don't know, it's a well-known one."), 7 * 120); assert.equal(L.readTime('我们今天去图书馆，好吗？'), 10 * 90); assert.equal(L.readTime('用 AI 学中文'), Math.max(600, 120 + 4 * 90));
function scroll(n, need, at) {   // at(ミリ秒) = 画面の一番上に来ている文の番号（小数も）。シートの頭には題名があるので、最初の文にも読む間がある。返すのは数えた文
  const x = [...Array(n)].map((_, i) => ({i, need: need(i), got: 0, done: false}));
  for (let t = 0, p; (p = at(t)) !== null; t += 250) {
    L.spendTime(x.filter(s => !s.done && s.i >= p && s.i < p + 6), 250);
    for (const s of x) if (!s.done && s.got >= s.need && (s.i + .5 <= p + 3.3 || n <= p + 6)) s.done = true;
  }
  return x.filter(s => s.done).map(s => s.i);
}
const end = (v, n, stay = 0) => t => { const p = Math.max(0, t / 1000 * v - 1); return p > n + stay * v ? null : Math.min(n, p); }   // stay = 最後の画面にいる秒数
const all = n => [...Array(n).keys()];
for (const [need, slow, fast] of [[1800, .45, 1.2], [700, 1.2, 3], [4000, .2, .5]]) {
  assert.deepEqual(scroll(60, () => need, end(slow, 54, need * 6 / 1000)), all(60));   // 読む速さで、なめらかに動かす → 全部
  for (const v of [fast, fast * 6, 60]) assert.deepEqual(scroll(60, () => need, end(v, 54)), []);   // 読めない速さで動かす → 入らない
  const page = need * 6 / 1000 * 1.3, flip = s => t => { const k = Math.floor(t / 1000 / s); return k > 9 ? null : k * 6; };
  assert.deepEqual(scroll(60, () => need, flip(page)), all(60));                  // 1 画面読んでは、1 画面ぶん送る → 全部
  near(scroll(60, () => need, flip(.5)).length, 0, need < 1000 ? 6 : 3, 'すぐ送る');
  const stay = scroll(60, () => need, t => (t > 6e5 ? null : 10)); assert.deepEqual(stay, [10, 11, 12]);   // 開いたまま離れる → まん中より上の文だけ
}
{ const s = [{need: 1000, got: 0}, {need: 1000, got: 0}, {need: 500, got: 0}]; L.spendTime(s, 1700); assert.deepEqual(s.map(x => x.got), [1000, 700, 0]); L.spendTime(s, 1e6); assert.deepEqual(s.map(x => x.got), [1000, 1000, 500]); L.spendTime([], 5); L.spendTime(s, 0); }
const m = L.markRead(L.cleanRec({a: {1: [206303], 2: [206221]}}), 'a', [1, 2, 3], 20630); assert.equal(JSON.stringify(m), '{"a":{"1":[206303],"2":[206221,206302],"3":[206302]}}');
console.log(`壊れない: Listening の数え方 ${N} 通り、壊れた記録 ${N * 20} 通り、スクロールの速さ 15 通り`);
