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
  const by = {}, hw = {}, rw = {}, due = new Set(), mon = {}, wk = today - ((new Date(today * 864e5).getUTCDay() + 6) % 7);
  let heard = 0, read = 0, total = 0;
  for (const [s, i, d, r] of log) (by[s + '|' + i] ??= []).push([d, r]);
  for (const [k, ev] of Object.entries(by)) {
    ev.sort((a, b) => a[0] - b[0]);
    const [s, i] = k.split('|'), sh = sheets.find(x => x.s === s);
    if ((sh ? sh.l : 'en') !== lang) continue;
    for (const [d] of ev) if (d >= wk && d < wk + 7) total++;
    if (!sh || +i > sh.n) continue;
    const [ld, lr] = ev.at(-1), lm = Math.max(-1e9, ...ev.filter(e => e[1] !== 3).map(e => e[0])), h = lr === 3 && ld - lm >= 7;
    if (h) heard++; if (lr !== 1) read++; if (!h && today - lm >= 7) due.add(k);
    const x = new Date(ev[0][0] * 864e5), m = x.getUTCFullYear() * 12 + x.getUTCMonth(); (mon[m] ??= [0, 0])[1]++; if (ev[0][1] === 3) mon[m][0]++;
    if (lang === 'en') for (const w of raw.s[s][i - 1]) { if (h) hw[w] = (hw[w] || 0) + 1; if (lr !== 1) rw[w] = (rw[w] || 0) + 1; }
  }
  const c = (o, up) => Object.entries(o).filter(([k, v]) => v >= 2 && (!up || +raw.l[k] >= 3)).length;
  return {heard, read, total, due: [...due].sort(), mon, words: [c(hw), c(rw), c(hw, 1), c(rw, 1)]};
}
for (let seed = FROM + 1; seed <= FROM + N; seed++) {
  const r = rng(seed * 31), I = n => Math.floor(r() * n), zh = sheets.find(s => s.l === 'zh'), pool = [zh, ...Array(1 + I(5))].map(x => x || sheets[I(sheets.length)]), truth = new Map();
  let rec = L.cleanRec(null), day = 20000 + I(3000);
  for (let d = 0; d < 10 + I(60); d++) {
    day += [0, 1, 1, 1, 2, 8][I(6)];
    for (let k = 0; k < I(40); k++) {
      const s = r() < .02 ? {s: 'gone', n: 50} : pool[I(pool.length)], i = 1 + I(Math.min(s.n + (r() < .05 ? 5 : 0), r() < .5 ? 12 : 999)), x = 1 + I(3), key = `${s.s}|${i}|${day}`;
      rec = L.putAnswer(rec, s.s, i, x, day); if (truth.get(key) === x) truth.delete(key); else truth.set(key, x);
    }
    if (r() < .2) rec = L.cleanRec(plain(rec));
  }
  const today = day + I(12), log = [...truth].map(([k, x]) => { const [s, i, d] = k.split('|'); return [s, i, +d, x]; });
  for (const lang of ['en', 'zh']) {
    const a = T[lang].lTally(rec, sheets, lang === 'en' ? W : null, today), b = count(log, today, lang);
    assert.deepEqual([a.heard, a.read, a.total, a.week.reduce((x, y) => x + y)], [b.heard, b.read, b.total, b.total]);
    assert.deepEqual([...a.by].flatMap(([s, x]) => [...x.due].map(i => s + '|' + i)).sort(), b.due); assert.deepEqual(plain(Object.fromEntries(a.months)), plain(b.mon));
    if (lang === 'en') { assert.deepEqual([a.words.heard, a.words.read, a.words.heardUp, a.words.readUp], b.words); for (const x of a.words.lv) assert(x.heard <= x.read && x.read <= x.all); }
  }
}
// 壊れた記録
const r = rng(FROM + 5), I = n => Math.floor(r() * n), junk = () => [null, undefined, 0, -1, 1.5, NaN, 'x', '', [], {}, [[]], true, 206213, 206210, 206214, 9e15, '206213', {a: 1}, [206213, 'x', null, 206213], 1e308][I(20)];
const thing = (names, make) => { const o = {}; for (let k = 0; k < I(6); k++) Object.defineProperty(o, names[I(names.length)], {value: make(), enumerable: true, configurable: true, writable: true}); return o; };
for (let t = 0; t < N * 20; t++) {
  const v = r() < .1 ? junk() : thing([sheets[I(25)].s, '__proto__', 'constructor', 'toString', '', 'a/b'], () => (r() < .3 ? junk() : thing(['1', '2', '0', '-1', '1.5', '007', '99999', 'constructor', '__proto__'], () => (r() < .4 ? junk() : [...Array(I(5))].map(junk)))));
  const c = L.cleanRec(v); assert.equal(JSON.stringify(c), JSON.stringify(L.cleanRec(plain(c))));
  assert(Number.isFinite(L.lTally(c, sheets, W, 20620 + I(20)).heard)); L.putAnswer(c, sheets[0].s, 1, 1 + I(3), 20630);
  const box = {rec: v, pos: r() < .3 ? junk() : thing(['a/b.md', '__proto__', 'x'], () => (r() < .4 ? junk() : thing(['i', 'num', 'm', 'n', 't'], junk))), goal: r() < .3 ? junk() : thing(['w', 'zh', 'x'], junk), layout: r() < .3 ? junk() : thing(['order', 'alias', 'assign', 'closed'], junk)};
  const at = k => { const x = box[k]; if (x === undefined) L.store.removeItem(L.LKEY[k]); else L.store.setItem(L.LKEY[k], JSON.stringify(x)); };
  Object.keys(box).forEach(at);
  const one = L.sheetRecord(), same = o => L.stable(Object.assign({}, o, {got: 0})); L.loadGoal(); T.zh.loadGoal();
  const two = L.mergeSheets(null, one, Object.assign({app: 'lsheets'}, plain(box) || {}, {rec: L.cleanRec(v)})); assert(L.saveSheetRecord(two)); const three = L.sheetRecord();
  assert.equal(same(L.mergeSheets(three, three, three)), same(three)); assert.equal(({}).a, undefined);
}
// 決まりの例
const d0 = 20630, h = (ev, d) => L.hearState(ev, d), miss = [d0 * 10 + 2];
assert.equal(h([d0 * 10 + 3], d0).heard, true); assert.equal(h(miss, d0 + 6).due, false); assert.equal(h(miss, d0 + 7).due, true);
assert.equal(h([...miss, (d0 + 6) * 10 + 3], d0 + 6).heard, false); assert.equal(h([...miss, (d0 + 7) * 10 + 3], d0 + 7).heard, true); assert.equal(h([d0 * 10 + 3, (d0 + 9) * 10 + 1], d0 + 9).heard, false);
console.log(`壊れない: Listening の数え方 ${N} 通り、壊れた記録 ${N * 20} 通り`);
