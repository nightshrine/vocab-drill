// ====================================================================================================
// Listening: the sentences you have read, and the counts made from them. Both languages share one record
//   rec[slug][n] = [day × 10 + 2, …]   n = which sentence of the sheet (from 1) · once a day, in the order of the days
//     day = days since 1970-01-01 · the last digit was an answer (1 didn't get it, 2 could read it, 3 heard it) until 2026-12-29. Any of them is "read"
//   The number is the key: adding or removing a sentence in the middle of a published sheet moves the record.
//   A word you have read: it stands in two or more sentences you have read (English only, words.json)
// ====================================================================================================
const LKEY = {rec: "lsheets.rec.v1", pos: "lsheets.pos.v1", goal: "lsheets.goal.v1", layout: "lsheets.layout.v1", prefs: "lsheets.prefs.v1"};
const LGOAL = {en: 140, zh: 35}, LGOAL_MAX = 5000, LGOAL_KEY = LANG === "zh" ? "zh" : "w";   // goal = {w: English, zh: Chinese} sentences a week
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
function markRead(rec, slug, nums, day) {   // these sentences were read that day. What the day already has stays
  const s = rec[slug] = rec[slug] || {};
  for (const n of nums) {
    const ev = s[n] = s[n] || [];
    if (!ev.some(e => Math.floor(e / 10) === day)) { ev.push(day * 10 + 2); ev.sort((a, b) => a - b); }
  }
  return rec;
}
function lTally(rec, sheets, words, day, lang = LANG) {   // sheets = all of them; the ones of the other language are not counted
  const wk = monday(day), info = new Map(sheets.map(s => [s.s, s]));
  const o = {week: Array(7).fill(0), weeks: Array(8).fill(0), total: 0, read: 0, by: new Map(), words: null};   // by = {sheet: how many of its sentences are read}
  const rw = words && new Uint16Array(words.l.length);
  for (const slug of Object.keys(rec)) {
    const s = info.get(slug);
    if ((s ? s.l : "en") !== lang) continue;             // a sheet that is gone still counts for the week, as English
    let n = 0;
    for (const i of Object.keys(rec[slug])) {
      for (const e of rec[slug][i]) {
        const d = Math.floor(e / 10), w = 7 + (monday(d) - wk) / 7;
        if (w >= 0 && w <= 7) o.weeks[w]++;
        if (w === 7) o.week[d - wk]++;
      }
      if (!s || +i > s.n) continue;
      n++;
      for (const k of (words && words.s[slug] && words.s[slug][i - 1]) || []) rw[k]++;
    }
    if (s) { o.by.set(slug, n); o.read += n; }
  }
  o.total = o.weeks[7];
  if (words) {   // by level. all = the words that stand in two or more sentences of the sheets
    const lv = [1, 2, 3, 4, 5].map(() => ({all: 0, read: 0}));
    for (let k = 0; k < words.l.length; k++) { const x = lv[Math.min(4, words.l[k] - 1)]; x.all += words.all[k] >= 2; x.read += rw[k] >= 2; }
    const sum = from => lv.slice(from).reduce((a, x) => a + x.read, 0);
    o.words = {lv, read: sum(0), readUp: sum(2)};
  }
  return o;
}

// ---------- read or not, from the scrolling ----------
// A sentence is read when it has been on the screen long enough to read, and it has come up to the middle of the screen.
// The time goes to the sentences on the screen from the top: the first one that has not had enough gets it, then the next.
// So a screen full of sentences needs the time of all of them, and the ones you fly past get nothing
const readTime = t => Math.max(600, 120 * (t.match(/(?!\p{Script=Han})[\p{L}\p{N}](?:(?!\p{Script=Han})[\p{L}\p{N}'’-])*/gu) || []).length + 90 * (t.match(/\p{Script=Han}/gu) || []).length);   // ms: 500 words or 670 characters a minute. Faster than you can read, so that what you read is not missed
function spendTime(on, ms) {   // on = the sentences on the screen, from the top: {need, got}
  for (const x of on) {
    if (ms <= 0) return;
    const t = Math.min(ms, x.need - x.got);
    if (t > 0) { x.got += t; ms -= t; }
  }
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
