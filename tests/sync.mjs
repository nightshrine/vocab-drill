// 同期の試験: node tests/sync.mjs [試す数] [始める番号]
// 3 台の端末で英語と中国語のタブを開き、GitHub の代わりの置き場で同期させる。通信が切れる・返事だけ届かない・途中で勉強を続ける、もある
import { app, rng, whole, study, storage, json } from './app.mjs';
const N = +(process.argv[2] || 12), FROM = +(process.argv[3] || 0), sheets = json('sheets/index.json').sheets;
let bad = 0;
export function hub() {
  const gists = []; let down = 0;
  const make = r => async (url, o = {}) => {
    await null; const lost = down > 0 && r() < down, late = r() < .5; if (lost && !late) throw new TypeError('Failed to fetch');
    const u = new URL(url), ok = (b, status = 200) => ({ok: status < 400, status, json: async () => JSON.parse(JSON.stringify(b)), text: async () => b});
    const end = x => { if (lost) throw new TypeError('Failed to fetch'); return x; };            // 届いたのに返事が来ない
    if (u.pathname.startsWith('/raw/')) return ok(gists.find(g => g.id === u.pathname.slice(5)).body);
    const view = (g, full) => ({id: g.id, description: g.d, created_at: g.at, files: {[g.f]: full ? (g.body.length > 9e5 ? {truncated: true, content: g.body.slice(0, 9e5), raw_url: 'https://x/raw/' + g.id} : {content: g.body}) : {}}});
    if (u.pathname === '/gists' && o.method === 'POST') { const b = JSON.parse(o.body), f = Object.keys(b.files)[0], g = {id: 'g' + gists.length, d: b.description, at: String(1e6 + gists.length), f, body: b.files[f].content, n: 1}; gists.push(g); return end(ok(view(g))); }
    if (u.pathname === '/gists') return ok(gists.map(g => view(g)));
    const g = gists.find(x => x.id === u.pathname.slice(7)); if (!g) return ok({message: 'Not Found'}, 404);
    if (o.method === 'PATCH') { const b = JSON.parse(o.body); g.body = b.files[g.f].content; g.n++; }
    return end(ok(view(g, true)));
  };
  return {gists, make, down: x => { down = x; }};
}
export function device(h, r) {   // 1 台: 英語と中国語のタブ。Listening の記録は両方のタブが読み書きする
  const store = storage(), line = {}, d = {store, notes: [], en: app('en', store), zh: app('zh', store)};
  const alone = (name, fn) => (line[name] = (line[name] || Promise.resolve()).catch(() => {}).then(fn));   // Web Locks の代わり
  for (const a of [d.en, d.zh]) {
    let got = {};
    const env = {fetch: h.make(r), store, alone, note: (s, t) => { if (s === 'error') d.notes.push(t); }};
    a.words = a.makeSync(Object.assign({get: () => a.S(), got: x => { a.S().got = x; }, put: x => { a.setS(a.adopt(x)); store.setItem(a.KEY, JSON.stringify(a.S())); }}, env), a.WORD_BOX);
    a.sheets = a.makeSync(Object.assign({get: () => Object.assign(a.sheetRecord(), {got}), got: x => { got = x; }, put: x => { got = x.got || {}; if (!a.saveSheetRecord(x)) throw new Error('保存できない'); }}, env), a.SHEET_BOX);
    a.run = () => Promise.all([a.words.run(), a.sheets.run()]);
  }
  return d;
}
const must = (x, y, what) => { if (x !== y) throw new Error(`${what}\n    ${String(x).slice(0, 300)}\n    ${String(y).slice(0, 300)}`); };
for (let seed = FROM + 1; seed <= FROM + N; seed++) {
  const r = rng(seed * 77), h = hub(), ds = [device(h, r), device(h, r), device(h, r)], st = ds[0].en.stable, truth = {}; let T = '2026-05-01', goal = null, early = r() < .5;
  h.gists.push({id: 'x', d: 'something else', at: '1', f: 'notes.txt', body: 'mine', n: 1});
  const press = (rec, s, q, x, day) => {   // 前の版（2026-12-29 まで）のボタン。開いたままの古いページは、まだこの形で書く
    const ev = ((rec[s] || {})[q] || []).filter(e => Math.floor(e / 10) !== day), was = ((rec[s] || {})[q] || []).length !== ev.length && rec[s][q].find(e => Math.floor(e / 10) === day) % 10;
    if (was !== x) ev.push(day * 10 + x);
    if (ev.length) (rec[s] = rec[s] || {})[q] = ev.sort((m, n) => m - n); else if (rec[s]) { delete rec[s][q]; if (!Object.keys(rec[s]).length) delete rec[s]; }
    return rec;
  };
  const listen = (i, a) => {   // 端末ごとに別の文を読む。古い版では、同じ日に同じ答えをもう一度押すと取り消し
    for (let k = 0; k < 6; k++) {
      const s = sheets[Math.floor(r() * 4)], q = 1 + i + 3 * Math.floor(r() * 5), x = 1 + Math.floor(r() * 3), old = r() < .5, key = [s.s, q, a.dayNo(T)].join('|');
      a.lwrite('rec', old ? press(a.loadRec(), s.s, q, x, a.dayNo(T)) : a.markRead(a.loadRec(), s.s, [q], a.dayNo(T)));
      if (!old) truth[key] ??= 2; else if (truth[key] === x) delete truth[key]; else truth[key] = x;
      const pos = a.cleanPos(a.lread('pos')); pos[s.p] = {i: q, num: String(q), m: q, n: s.n, t: 1e12 + seed * 1000 + k}; a.lwrite('pos', pos);
    }
    if (goal === null && r() < .1 && !early) { goal = 50 + seed; a.lwrite('goal', {w: goal}); a.lwrite('layout', {order: ['Z'], alias: {}, assign: {}, closed: {}}); }
  };
  const work = i => { const a = r() < .5 ? ds[i].en : ds[i].zh; study(a, r, T, 2); a.store.setItem(a.KEY, JSON.stringify(a.S())); listen(i, a); return a; };
  try {
    if (early) for (const i of [0, 1, 2]) { work(i); work(i); }
    for (const d of ds) {   // 片方のページにトークンを 1 回だけ貼る
      d.forget = d.en.forgetToken; const a = r() < .5 ? d.en : d.zh; await a.words.connect('t'); must(a.shareToken(d.store), true, '分ける'); await d.en.run(); await d.zh.run();
    }
    for (let k = 0; k < 14; k++) {
      h.down(r() < .25 ? .5 : 0);
      const i = Math.floor(r() * 3), a = work(i), p = a.run(), q = r() < .4 ? (a === ds[i].en ? ds[i].zh : ds[i].en).run() : null; if (r() < .3) work(i);
      await p; await q; if (r() < .4) T = ds[0].en.addDays(T, 1 + Math.floor(r() * 5));
    }
    h.down(0);
    for (let k = 0; k < 2; k++) for (const d of ds) for (const a of [d.en, d.zh]) { a.day(T); await a.run(); }
    for (const l of ['en', 'zh']) {
      const w = ds.map(d => { const s = d[l].S(); return st([s.w, s.gw, s.days, s.gdays, s.log, s.glog, s.set]); }); must(w[0], w[1], l + ' がそろわない'); must(w[1], w[2], l + ' がそろわない'); ds.forEach(d => whole(d[l]));
      if (!early) { const real = {}; for (const d of ds) for (const t in d[l].count) real[t] = (real[t] || 0) + d[l].count[t]; must(st(real), st(ds[0][l].S().days), l + ' の 1 日の語数がずれる'); }
    }
    const recs = ds.map(d => { const o = d.en.sheetRecord(); return st(o); }); must(recs[0], recs[1], 'Listening がそろわない'); must(recs[1], recs[2], 'Listening がそろわない');
    const flat = {}, rec = ds[0].en.loadRec(); for (const s in rec) for (const i in rec[s]) for (const e of rec[s][i]) flat[[s, i, Math.floor(e / 10)].join('|')] = e % 10;
    must(st(flat), st(truth), 'Listening の答えが違う');
    if (goal) { must(ds[1].en.loadGoal(), goal, '目標'); must(ds[2].zh.cleanLayout(ds[2].zh.lread('layout')).order[0], 'Z', 'フォルダ'); }
    must(h.gists.map(g => g.f).sort().join(), 'listening-progress.json,notes.txt,vocab-progress.json,vocab-zh-progress.json', 'Gist の数'); must(h.gists[0].body, 'mine', 'ほかの Gist');
    const n = h.gists.map(g => g.n).join(); for (const d of ds) { await d.en.run(); await d.zh.run(); } must(h.gists.map(g => g.n).join(), n, '変わっていないのに送った');
    for (const d of ds) if ([...d.store.map.values()].some(v => /"token"/.test(v)) !== true) throw new Error('トークンが無い');
    if (h.gists.some(g => /token/.test(g.body))) throw new Error('Gist にトークンが入った');
    ds[0].forget(ds[0].store); if ([...ds[0].store.map.keys()].some(k => /:sync/.test(k))) throw new Error('止めたのに残る');
    const errs = ds.flatMap(d => d.notes).filter(t => !/^Offline/.test(t)); if (errs.length) throw new Error(errs[0]);
  } catch (e) { if (bad++ < 5) console.log('× 同期 種' + seed, String(e.stack).slice(0, 900)); }
}
console.log(bad ? `壊れた: 同期 ${N} 通りのうち ${bad} 件` : `壊れない: 同期 ${N} 通り`);
process.exit(bad ? 1 : 0);
