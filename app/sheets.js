// ====================================================================================================
// Listening: your answers to the sentences of a sheet, and the counts made from them. Both languages share one record
//   rec[slug][n] = [day × 10 + answer, …]   n = which sentence of the sheet (from 1) · one answer a day, in the order of the days
//     day = days since 1970-01-01 · answer = 1 didn't get it, 2 could read it, 3 heard it
//   The number is the key: adding or removing a sentence in the middle of a published sheet moves the record.
//   A sentence you can hear: the last answer is "heard it", and LGAP days or more have passed since the last day you did not hear it
//   A sentence you can read: the last answer is "heard it" or "could read it"
//   A word you can hear / read: it stands in two or more sentences you can hear / read (English only, words.json)
// ====================================================================================================
const LKEY = {rec: "lsheets.rec.v1", pos: "lsheets.pos.v1", goal: "lsheets.goal.v1", layout: "lsheets.layout.v1", prefs: "lsheets.prefs.v1"};
const LGAP = 7, LGOAL = {en: 140, zh: 35}, LGOAL_MAX = 5000, LGOAL_KEY = LANG === "zh" ? "zh" : "w";   // goal = {w: English, zh: Chinese} sentences a week
const dayNo = s => dayDiff("1970-01-01", s), dayIso = n => addDays("1970-01-01", n);
const monday = d => d - (d + 3) % 7;
const monthOf = d => { const [y, m] = dayIso(d).split("-").map(Number); return y * 12 + m - 1; };

function cleanRec(v) {   // a broken part is dropped
  const out = Object.create(null);
  if (!isObj(v)) return out;
  for (const s of Object.keys(v)) {
    if (!isObj(v[s])) continue;
    for (const i of Object.keys(v[s])) {
      if (!/^[1-9]\d{0,4}$/.test(i) || !Array.isArray(v[s][i])) continue;
      const by = new Map();
      for (const e of v[s][i]) if (Number.isInteger(e) && e % 10 >= 1 && e % 10 <= 3 && e >= 1e5 && e < 1e6) by.set(Math.floor(e / 10), e);
      if (by.size) (out[s] = out[s] || {})[i] = [...by.values()].sort((a, b) => a - b);
    }
  }
  return out;
}
function putAnswer(rec, slug, i, r, day) {   // the answer of that day. The same answer again takes it back
  const ev = ((rec[slug] || {})[i] || []).slice(), at = ev.findIndex(e => Math.floor(e / 10) === day);
  if (at >= 0 && ev[at] % 10 === r) ev.splice(at, 1);
  else if (at >= 0) ev[at] = day * 10 + r;
  else { ev.push(day * 10 + r); ev.sort((a, b) => a - b); }
  if (ev.length) (rec[slug] = rec[slug] || {})[i] = ev;
  else if (rec[slug]) { delete rec[slug][i]; if (!Object.keys(rec[slug]).length) delete rec[slug]; }
  return rec;
}
function hearState(ev, day) {
  if (!ev || !ev.length) return null;
  let miss = null;
  for (const e of ev) if (e % 10 < 3) miss = Math.floor(e / 10);
  const last = ev[ev.length - 1], r = last % 10, d = Math.floor(last / 10);
  const heard = r === 3 && (miss === null || d - miss >= LGAP);
  return {r, d, heard, read: r >= 2, from: heard ? null : miss + LGAP, due: !heard && day >= miss + LGAP};
}
function lTally(rec, sheets, words, day, lang = LANG) {   // sheets = all of them; the ones of the other language are not counted
  const wk = monday(day), info = new Map(sheets.map(s => [s.s, s]));
  const o = {week: Array(7).fill(0), weeks: Array(8).fill(0), total: 0, heard: 0, read: 0, by: new Map(), months: new Map(), any: false, words: null};
  const hw = words && new Uint16Array(words.l.length), rw = words && new Uint16Array(words.l.length);
  for (const slug of Object.keys(rec)) {
    const s = info.get(slug), b = {heard: 0, read: 0, miss: 0, due: []};
    if ((s ? s.l : "en") !== lang) continue;             // a sheet that is gone still counts for the week, as English
    for (const i of Object.keys(rec[slug])) {
      const ev = rec[slug][i];
      for (const e of ev) {
        const d = Math.floor(e / 10), w = 7 + (monday(d) - wk) / 7;
        if (w >= 0 && w <= 7) o.weeks[w]++;
        if (w === 7) o.week[d - wk]++;
        o.any = true;
      }
      if (!s || +i > s.n) continue;
      const st = hearState(ev, day);
      if (st.heard) b.heard++; else if (st.read) b.read++; else b.miss++;
      if (st.due) b.due.push(+i);
      const m = monthOf(Math.floor(ev[0] / 10)), x = o.months.get(m) || [0, 0];
      x[0] += ev[0] % 10 === 3; x[1]++; o.months.set(m, x);
      const ids = words && words.s[slug] && words.s[slug][i - 1];
      if (ids && st.read) for (const k of ids) { rw[k]++; if (st.heard) hw[k]++; }
    }
    if (!s) continue;
    b.due.sort((x, y) => x - y);
    o.by.set(slug, b); o.heard += b.heard; o.read += b.heard + b.read;
  }
  o.total = o.weeks[7];
  if (words) {   // by level. all = the words that stand in two or more sentences of the sheets
    const lv = [1, 2, 3, 4, 5].map(() => ({all: 0, read: 0, heard: 0}));
    for (let k = 0; k < words.l.length; k++) {
      const x = lv[Math.min(4, words.l[k] - 1)];
      x.all += words.all[k] >= 2; x.read += rw[k] >= 2; x.heard += hw[k] >= 2;
    }
    const sum = (f, from) => lv.slice(from).reduce((a, x) => a + x[f], 0);
    o.words = {lv, read: sum("read", 0), heard: sum("heard", 0), readUp: sum("read", 2), heardUp: sum("heard", 2)};
  }
  return o;
}
function sheetWords(j) {   // words.json: l = the level of each word (1–6) · s = the words of each sentence
  const w = {l: j.l, s: j.s, all: new Uint16Array(j.l.length)};
  for (const s of Object.values(j.s)) for (const ids of s) for (const k of ids) w.all[k]++;
  return w;
}

// ---------- reading and writing it ----------
const lread = k => { try { return JSON.parse(localStorage.getItem(LKEY[k])); } catch (e) { return null; } };
const lwrite = (k, v) => { try { localStorage.setItem(LKEY[k], JSON.stringify(v)); return true; } catch (e) { return false; } };
const loadRec = () => cleanRec(lread("rec"));
const goodGoal = w => Number.isInteger(w) && w >= 1 && w <= LGOAL_MAX;
const loadGoal = () => { const w = (lread("goal") || {})[LGOAL_KEY]; return goodGoal(w) ? w : LGOAL[LANG]; };
function cleanPos(v) {   // where you read to: {path: {i, num, m: the furthest, n, t: when}}
  const out = {};
  if (isObj(v)) for (const p in v) if (isObj(v[p]) && isCount(v[p].i)) out[p] = {i: v[p].i, num: String(v[p].num || ""), m: isCount(v[p].m) ? v[p].m : v[p].i, n: isCount(v[p].n) ? v[p].n : 0, t: isCount(v[p].t) ? v[p].t : 0};
  return out;
}
function cleanLayout(v) {
  const o = isObj(v) ? v : {}, strings = x => { const out = {}; if (isObj(x)) for (const k in x) if (typeof x[k] === "string") out[k] = x[k]; return out; }, closed = {};
  if (isObj(o.closed)) for (const k in o.closed) if (o.closed[k]) closed[k] = true;
  return {order: Array.isArray(o.order) ? [...new Set(o.order.filter(x => typeof x === "string"))] : [], alias: strings(o.alias), assign: strings(o.assign), closed};
}
function sheetRecord() {   // everything the other devices need, as it is in this browser now
  const g = lread("goal"), goal = {};
  for (const k of ["w", "zh"]) if (isObj(g) && goodGoal(g[k])) goal[k] = g[k];
  return {app: "lsheets", ver: 1, rec: loadRec(), pos: cleanPos(lread("pos")), goal, layout: cleanLayout(lread("layout"))};
}
function saveSheetRecord(o) {
  return lwrite("rec", cleanRec(o.rec)) && lwrite("pos", cleanPos(o.pos)) && lwrite("goal", isObj(o.goal) ? o.goal : {}) && lwrite("layout", cleanLayout(o.layout));
}
function mergeSheets(base, mine, theirs) {
  const one = (b, m, r) => (!base ? (r === undefined ? m : r) : same(m, b) ? r : m);
  const keys = (...a) => new Set([].concat(...a.map(x => Object.keys(x || {}))));
  const out = Object.assign({}, theirs, {app: "lsheets", ver: 1, rec: {}, pos: {}, goal: {}, got: {}});   // parts of a newer version stay
  const B = (base && base.rec) || {}, A = mine.rec || {}, C = theirs.rec || {}, days = ev => new Map((Array.isArray(ev) ? ev : []).map(e => [Math.floor(e / 10), e]));
  for (const s of keys(A, B, C)) for (const i of keys(A[s], B[s], C[s])) {   // every answer by itself: a sentence can be answered on two devices
    const b = days((B[s] || {})[i]), m = days((A[s] || {})[i]), r = days((C[s] || {})[i]), ev = [];
    for (const d of new Set([...b.keys(), ...m.keys(), ...r.keys()])) { const x = one(b.get(d), m.get(d), r.get(d)); if (x !== undefined) ev.push(x); }
    if (ev.length) (out.rec[s] = out.rec[s] || {})[i] = ev.sort((x, y) => x - y);
  }
  for (const p of keys(mine.pos, theirs.pos)) {
    const m = (mine.pos || {})[p], r = (theirs.pos || {})[p];
    out.pos[p] = !m || !r ? m || r : Object.assign({}, r.t >= m.t ? r : m, {m: Math.max(m.m, r.m)});
  }
  for (const k of keys(mine.goal, theirs.goal)) { const v = one(base && (base.goal || {})[k], (mine.goal || {})[k], (theirs.goal || {})[k]); if (v !== undefined) out.goal[k] = v; }
  const plain = cleanLayout(null), l = x => cleanLayout(x && x.layout);
  out.layout = !base && same(l(theirs), plain) ? l(mine) : one(base && l(base), l(mine), l(theirs));
  for (const k of keys(mine.got, theirs.got)) out.got[k] = Math.max((mine.got || {})[k] || 0, (theirs.got || {})[k] || 0);
  return out;
}
const SHEET_BOX = {key: "lsheets", file: "listening-progress.json", desc: "listening progress (synced by Vocab Drill)", ok: x => isObj(x) && x.app === "lsheets" && isObj(x.rec), merge: mergeSheets};
