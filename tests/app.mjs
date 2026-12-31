// 試験の道具: 公開するページ（site/index.html・site/zh/index.html）から、画面を除いた部分だけを動かす
import fs from 'fs';
import vm from 'vm';
const at = p => fs.readFileSync(new URL('../site/' + p, import.meta.url), 'utf8');
const NAMES = `load adopt startDrill startGrammar pickGrammar practise commit commitGrammar stats backlog computeV addDays mergeRecords stable KEY SPLIT WORDS GRAM PATS BY
  ask makeSync WORD_BOX SHEET_BOX shareToken forgetToken sheetRecord saveSheetRecord mergeSheets cleanRec markRead readTime spendTime lTally sheetWords loadRec loadGoal cleanLayout cleanPos lread lwrite dayNo dayIso monday monthOf LKEY`.split(/\s+/).filter(Boolean);
const page = {}, data = {};
for (const [l, dir] of [['en', ''], ['zh', 'zh/']]) {
  page[l] = new vm.Script(at(dir + 'index.html').match(/<script>\n("use strict"[\s\S]*?)\nif \(HAS_DOM\) \(function/)[1]
    + `\nglobalThis.api = {S: () => S, setS: x => { S = x; }, day: d => { FAKE_TODAY = d; }, ${NAMES.join(', ')}};`);
  data[l] = new vm.Script(at(dir + 'words.js'));
}
export const json = p => JSON.parse(at(p));
export const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function storage() {
  const m = new Map();
  return {map: m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }};
}
export function app(lang, store = storage()) {   // 1 つのタブ。同じ端末の英語と中国語のタブは、同じ store を使う
  const ctx = vm.createContext({localStorage: store, console, setTimeout, clearTimeout, TypeError});
  ctx.window = ctx; data[lang].runInContext(ctx); page[lang].runInContext(ctx);
  const a = ctx.api;
  a.lang = lang; a.store = store; a.count = {};
  a.setS(a.load());
  return a;
}
const numbers = (x, path = '') => { if (typeof x === 'number' && !Number.isFinite(x)) throw new Error('数でない: ' + path); if (x && typeof x === 'object') for (const k in x) numbers(x[k], path + '.' + k); };
export function whole(a) {   // 記録としておかしくないか
  const s = a.S();
  numbers(s);
  const row = (k, r) => { if (r.length !== 5 || !Number.isInteger(r[0]) || r[0] < 0 || r[0] > 5 || r[2] < 0 || (r[0] && !/^\d{4}-\d\d-\d\d$/.test(r[1]))) throw new Error('記録 ' + k + JSON.stringify(r)); };
  for (const k in s.w) { if (!a.BY[k] || (a.SPLIT && a.BY[k].g)) throw new Error('知らない語 ' + k); row(k, s.w[k]); }
  if (a.SPLIT) for (const k in s.gw) { if (!/^g:/.test(k)) throw new Error('知らない文 ' + k); row(k, s.gw[k]); }
  for (const c of [s.cur, s.gcur]) if (c && (c.items.length !== c.marks.length || !c.items.length || c.i < 0 || c.i > c.items.length)) throw new Error('ドリル');
  if (s.cur && s.cur.items.some(i => a.BY[i.k].g)) throw new Error('単語のドリルに文');
  if (s.gcur && s.gcur.items.some(i => !a.BY[i.k].g)) throw new Error('文のドリルに単語');
}
export function study(a, r, T, steps) {
  a.day(T);
  for (let i = 0; i < steps; i++) {
    const p = r(), s = a.S();
    if (p < .3) { if (a.startDrill([1, 7, 10, 30, 180, 500][Math.floor(r() * 6)])) a.count[T] = (a.count[T] || 0) + a.S().cur.items.length; }
    else if (p < .45) a.startGrammar(a.pickGrammar([1, 5, 10, 30, 500][Math.floor(r() * 5)]));
    else if (p < .5) a.startGrammar(a.practise(a.PATS[Math.floor(r() * a.PATS.length)]));
    else if (p < .55) s.set.mode = s.set.mode === 'list' ? 'card' : 'list';
    else { const c = r() < .6 ? s.cur : s.gcur; if (c) { c.marks = c.marks.map(() => [0, 1, 1, 1, 2, null][Math.floor(r() * 6)]); c.i = Math.floor(r() * (c.items.length + 1)); if (c === s.cur) a.commit(); else a.commitGrammar(); } }
    whole(a);
    for (const c of [a.S().cur, a.S().gcur]) if (c && new Set(c.items.map(x => x.k)).size !== c.items.length) throw new Error('1 回のドリルに同じカードが 2 枚');
    const st = a.stats(); numbers(st); numbers(a.backlog(T)); const v = a.computeV();
    if (v < 0 || v > a.WORDS.length) throw new Error('語彙数 ' + v);
    if (st.learning + st.mastered > a.WORDS.length) throw new Error('集計');
  }
}
