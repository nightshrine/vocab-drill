const HAS_DOM = typeof document !== "undefined";
const DATA = globalThis.VOCAB_DATA;               // words.js
if (!DATA) {
  document.getElementById("view").innerHTML = '<h1>The word list did not load.</h1><p><button class="pri" onclick="location.reload()">Try again</button></p>';
  throw new Error("words.js did not load");
}
const SEED = (typeof window !== "undefined" && window.VOCAB_SEED) || null;

// ====================================================================================================
// Rules. English: the same as vd.py (the author's vocab drill in the terminal), change both together. Chinese: the same rules without the parts on
// phrases and the A1–B1 check
// ====================================================================================================
/*@en*/
const LANG = "en", TONGUE = "English", CODE = "EN", TL = "";    // TL = the lang attribute of the text you are learning
const APP = "vocab-app";
const CATS = ["daily", "business", "listening"];
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
/*@zh*/
const LANG = "zh", TONGUE = "Chinese", CODE = "ZH", TL = 'lang="zh-CN"';
const APP = "vocab-zh";                          // written in every Chinese record, so that it is never mixed up with the English one
const CATS = ["noun", "verb", "other"];
const LEVELS = ["1", "2", "3", "4", "5", "6", "7–9"];   // HSK 3.0 (the syllabus of November 2025); 7–9 is one level
/*@end*/
const IV = {1: 3, 2: 7, 3: 14, 4: 30};          // days until the next review, by stage
const CHECK_IV = [90, 180];                      // days until the 1st and the 2nd check of a mastered word
const DROP = 2;                                  // a forgotten word goes down this many stages (never below 1)
const DUE_MAX = 0.8;                             // share of a drill for the words whose review day has come
const REVIEW_SHARE = 0.35;                       // with fewer due words, words seen before fill reviews up to this share
const WT = {1: 0.4, 2: 0.6, 3: 0.8, 4: 0.9};    // how much a learning word counts in the vocabulary size
/*@en*/
const LADDER = ["A1", "A2", "B1"];               // new words come in this order until all are learned
/*@zh*/
const LADDER = ["1", "2", "3"];                  // new words come in this order until all are learned
/*@end*/
const RECALL_STAGE = 3;                          // from this stage the card is Japanese → the word
const LADDER_UP = 0.2;                           // share of new words taken from one level above
/*@en*/
// one tier for each level by vocabulary size: [upper limit, name, CEFR mix of new words once the ladder is empty]
const TIERS = [[3000, "A1–A2", {A2: 0.2, B1: 0.5, B2: 0.3}], [5000, "B1", {B1: 0.2, B2: 0.6, C1: 0.2}], [6000, "B2", {B2: 0.5, C1: 0.4, C2: 0.1}],
  [7000, "B2+", {B2: 0.3, C1: 0.6, C2: 0.1}], [8500, "C1", {B2: 0.1, C1: 0.6, C2: 0.3}], [10000, "C1+", {C1: 0.5, C2: 0.5}], [null, "C2", {C1: 0.4, C2: 0.6}]]
  .map(([hi, name, mix], i, all) => ({name, lo: i ? all[i - 1][0] : 0, hi, mix}));
const LOW_MIX = TIERS[0].mix;
/*@zh*/
// one tier for each level: the number of words the syllabus asks for, counted from HSK 1. mix = new words once the ladder is empty
const TIERS = [[300], [500], [1000], [2000, {"4": 0.8, "5": 0.2}], [3600, {"4": 0.2, "5": 0.6, "6": 0.2}], [5400, {"5": 0.2, "6": 0.6, "7–9": 0.2}],
  [11000, {"6": 0.2, "7–9": 0.8}]].map(([hi, mix], i, all) => ({name: "HSK " + LEVELS[i], lo: i ? all[i - 1][0] : 0, hi, mix: mix || all[3][1]}));
const LOW_MIX = null;
/*@end*/

// ---------- words ----------
/*@en*/
// flags: 1 phrasal verb · 2 phrase · 4 not counted · 8 hidden (never shown) · 16 the example exists only in this copy (no recording)
// a[11] (optional): id of a card for a second meaning of the same word (decline#2); it becomes the key
// a[12], a[13] (optional): similar and opposite words, "blast=爆風;burst=破裂"
/*@zh*/
// k is the key of the record. It is the word itself, or word#… when the same characters are two words (长#zhang3): never change a key.
// at = where the word stands in the example · ini = the first letters of its syllables · sy, an = [word, pinyin, meaning, key if this book has it]
/*@end*/
const WORDS = DATA.words.map((a, i) => ({
/*@en*/
  i, w: a[0], k: (a[11] || a[0]).trim().toLowerCase(), c: CATS[a[1]], lv: a[2] >= 0 ? LEVELS[a[2]] : "", m: a[3], p: a[4], e: a[5],
  b: a[6], src: a[7], ad: a[8], fl: a[9], ej: a[10] || "", sy: a[12] || "", an: a[13] || "",
/*@zh*/
  i, k: a[0], w: a[1], p: a[2], c: CATS[a[3]], lv: LEVELS[a[4]], m: a[5], e: a[6], ep: a[7], ej: a[8], at: a[9], ini: a[10], pos: a[11], note: a[12], sy: a[13], an: a[14],
  ad: 0, fl: 0,
/*@end*/
}));
const BY = Object.create(null);
// the sentences of the Grammar page: g = the pattern a sentence belongs to. Key: g:pattern/number. They are not counted as words
/*@en*/
// w = the sentence to say · u = what you may say now, or a mistake (fix) · cue = the words to use
const patOf = (p, c) => ({id: p.id, ch: c, en: p.en, note: p.note, s: []});
const sentOf = x => ({u: x[0], w: x[1], m: x[2], note: x[3], cue: x[4], fix: !x[4]});
/*@zh*/
// w = the Chinese sentence · en = the English one on the front
const patOf = (p, c) => ({id: p.id, ch: c, en: p.en, zh: p.zh, py: p.py, note: p.note, s: []});
const sentOf = x => ({en: x[0], w: x[1], p: x[2], m: x[3]});
/*@end*/
const PATS = [], GRAM = [];
(DATA.grammar || []).forEach((ch, c) => ch.pats.forEach(p => {
  const pat = patOf(p, c);
  p.s.forEach((x, i) => { const e = Object.assign({k: `g:${p.id}/${i}`, g: pat}, sentOf(x)); pat.s.push(e); GRAM.push(e); });
  PATS.push(pat);
}));
WORDS.concat(GRAM).forEach(e => { BY[e.k] = e; });
const isPhrase = w => w.trim().includes(" ");
const lvIdx = e => (e.lv ? LEVELS.indexOf(e.lv) : LEVELS.length);
const HAVE = LEVELS.filter(l => WORDS.some(e => e.lv === l));   // the levels this book has words for
const lvName = l => (LANG === "zh" ? "HSK " + l : l);
// ask(e) = the meaning as the question of a card from Japanese. The meaning often names a set phrase with the word in it; there the word must stay covered until the card is open
/*@en*/
// "びしょぬれの（soaking wet）" → "びしょぬれの（s______ wet）", also for another form of the word (criteria: criterion). The same rule as ask() in vd.py
const LITTLE = new Set("a an and are as at be but by can do for from had has her his in is it no not of off on one or out she so that the this to up was with you your".split(" "));
const hint = s => s.replace(/[A-Za-z]+/g, m => m[0] + "_".repeat(m.length - 1));
function ask(e) {
  const ws = e.w.toLowerCase().match(/[a-z]+/g) || [];
  const tells = t => ws.some(w => {
    if (LITTLE.has(w) || LITTLE.has(t)) return w === t && ws.length === 1;
    const n = Math.min(w.length, t.length);
    let p = 0;
    while (p < n && w[p] === t[p]) p++;
    return w === t || (p === n && n >= 3) || p >= Math.max(4, n - 2);
  });
  return e.m.replace(/[A-Za-z]+/g, t => (tells(t.toLowerCase()) ? hint(t) : t));
}
/*@zh*/
// "（越〜越…で）〜すればするほど…" → "（＿〜＿…で）…": only in brackets with a pattern; elsewhere the same characters are plain Japanese (数学 = 数学)
const ask = e => e.m.replace(/[（「][^（）「」]*[〜…][^（）「」]*[）」]/g, b => b.split(e.w).join("＿".repeat(e.w.length)));
/*@end*/

// ---------- dates ----------
const pad = n => String(n).padStart(2, "0");
const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
let FAKE_TODAY = null;
function today() { return FAKE_TODAY || iso(new Date()); }
function addDays(s, n) { const [y, m, d] = s.split("-").map(Number); return iso(new Date(y, m - 1, d + n)); }
function dayDiff(a, b) {
  const p = s => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((p(b) - p(a)) / 864e5);
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtDay = s => { const [, m, d] = s.split("-").map(Number); return MONTHS[m - 1] + " " + d; };
const fmtDate = s => fmtDay(s) + ", " + s.slice(0, 4);
const num = n => Math.round(n).toLocaleString("en-US");
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const halfUp = x => Math.floor(x + 0.5);
function pyRound(x) {  // Python's round(): halves go to the even number
  const f = Math.floor(x);
  return Math.abs(x - f - 0.5) < 1e-9 ? (f % 2 === 0 ? f : f + 1) : Math.round(x);
}

// ====================================================================================================
// State (kept in localStorage). One record per word: [stage, date learned, times shown, last shown, mark]
//   stage 0 = not learned · 1–4 = learning · 5 = mastered
//   mark  "ok" / "cm" = recalled in the A1–B1 check · "skip" = already known · "miss" = missed in the check
//         "f" = forgotten at the last review (the date is that day) · "c1" / "c2" = mastered, and passed 1 / 2 checks
// ====================================================================================================
/*@en*/
const KEY = "vocab-app:v1", OTHER_KEY = "vocab-zh:v1";
const SPLIT = true;                               // the sentences have their own part of the record, gw
/*@zh*/
const KEY = "vocab-zh:v1", OTHER_KEY = "vocab-app:v1";
const SPLIT = false;                              // the sentences are kept in w, next to the words
/*@end*/
const ZERO = Object.freeze([0, "", 0, "", ""]);
let S = null;
function blank() {
/*@en*/
  const own = {recent: [], seenExtra: 0, vExtra: 0, gw: {}};
/*@zh*/
  const own = {app: APP};
/*@end*/
  // g… = the Grammar page: gw = the sentences, as w for the words · gdays = sentences answered a day · glog = sentences learned so far
  return Object.assign(own, {ver: 1, w: {}, days: {}, log: [], cur: null, last: null, celebrated: "", gcur: null, glast: null, gdays: {}, glog: [], gcele: "",
    set: {n: 30, goal: 180, target: 0, targetDate: "", mode: "card", hide: false, gn: 10, gkind: "all", ggoal: 10, gtarget: 0, gdate: ""}});
}
// Whatever comes from the browser storage, a backup file or a Gist is checked here: a broken part is dropped, the rest is kept
const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);
const isDay = s => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s) && addDays(s, 0) === s;
const isCount = x => Number.isFinite(x) && x >= 0;
const whole = (x, lo, hi, no) => (Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : no);
const MARKS = ["ok", "cm", "miss", "skip", "f", "c1", "c2"];
function goodRecord(r) {
  if (!Array.isArray(r) || !Number.isInteger(r[0]) || r[0] < 0 || r[0] > 5) return null;
  const shown = isDay(r[3]) ? r[3] : "";
  return [r[0], r[0] ? (isDay(r[1]) ? r[1] : shown || today()) : "", isCount(r[2]) ? Math.floor(r[2]) : 0, shown, MARKS.includes(r[4]) ? r[4] : ""];
}
function goodDrill(cur, grammar) {
  if (!isObj(cur) || !Array.isArray(cur.items) || !Array.isArray(cur.marks)) return null;
  const keep = cur.items.map((it, i) => (isObj(it) && BY[it.k] && !BY[it.k].g === !grammar ? i : -1)).filter(i => i >= 0);
  if (!keep.length) return null;
  const at = Number.isInteger(cur.i) ? cur.i : 0;
  // null = no answer yet. English drills started before 2026-12-24 kept 0 for that too: there, 0 from the current card on is no answer
  const none = i => LANG === "en" && !grammar && !cur.nulls && i >= at && cur.marks[i] === 0;
  return Object.assign({date: isDay(cur.date) ? cur.date : today(), items: keep.map(i => cur.items[i]), marks: keep.map(i => ([0, 1, 2].includes(cur.marks[i]) && !none(i) ? cur.marks[i] : null)),
    i: Math.max(0, Math.min(keep.length, keep.filter(i => i < at).length))}, grammar ? {} : {nulls: 1});
}
const goodRows = (L, grammar) => (isObj(L) && isDay(L.date) && Array.isArray(L.rows)
  ? Object.assign({}, L, {rows: L.rows.filter(r => Array.isArray(r) && BY[r[0]] && !BY[r[0]].g === !grammar && [0, 1, 2].includes(r[1]))}) : null);
const goodDays = o => { const out = {}; if (isObj(o)) for (const d in o) if (isDay(d) && isCount(o[d])) out[d] = o[d]; return out; };
const goodLog = a => (Array.isArray(a) ? a.filter(x => Array.isArray(x) && isDay(x[0]) && isCount(x[1])).map(x => [x[0], x[1]]).sort((a, b) => cmp(a[0], b[0])) : []);
function adopt(obj) {
  const o = isObj(obj) ? obj : {}, s = Object.assign({}, o, blank()), set = isObj(o.set) ? o.set : {};   // keys of a newer version stay
  for (const k in set) if (!(k in s.set) || typeof set[k] === typeof s.set[k]) s.set[k] = set[k];
  s.set.n = whole(s.set.n, 1, 500, 30) || 30; s.set.goal = whole(s.set.goal, 10, 2000, 180); s.set.target = whole(s.set.target, 0, 1e5, 0);
  s.set.gn = whole(s.set.gn, 1, 500, 10); s.set.ggoal = whole(s.set.ggoal, 1, 500, 10); s.set.gtarget = whole(s.set.gtarget, 0, 1e5, 0);
  for (const k of ["targetDate", "gdate"]) if (!isDay(s.set[k])) s.set[k] = "";
  if (!["all", "ways", "fix"].includes(s.set.gkind)) s.set.gkind = "all";
  s.w = Object.create(null);
  if (isObj(o.w)) for (const k in o.w) { const r = BY[k] && !(SPLIT && BY[k].g) && goodRecord(o.w[k]); if (r) s.w[k] = r; }
  if (SPLIT) {
    // kept apart from w: a tab still open with an older page drops every key of w it does not know, and its next sync would drop it everywhere.
    // For the same reason a sentence this page does not know (added later) is kept
    s.gw = {};
    if (isObj(o.gw)) for (const k in o.gw) { const r = /^g:[a-z0-9]+\/\d+$/.test(k) && goodRecord(o.gw[k]); if (r) s.gw[k] = r; }
    if (Array.isArray(o.recent)) s.recent = o.recent.filter(Array.isArray).slice(-3);
    for (const k of ["seenExtra", "vExtra"]) if (isCount(o[k])) s[k] = o[k];
  }
  s.days = goodDays(o.days); s.log = goodLog(o.log);
  s.gdays = goodDays(o.gdays); s.glog = goodLog(o.glog);
  s.got = {};
  if (isObj(o.got)) for (const d in o.got) if (/^\w{1,12}$/.test(d) && isCount(o.got[d])) s.got[d] = o.got[d];
  s.cur = goodDrill(o.cur, false);
  s.gcur = goodDrill(o.gcur, true);
  s.last = goodRows(o.last, false);
  s.glast = goodRows(o.glast, true);
  for (const k of ["celebrated", "gcele"]) if (isDay(o[k])) s[k] = o[k];
  return s;
}
const LOOK = ["theme", "sheetMs", "turnMs", "show"];   // the settings that both languages share
function copyLook(from, to) { if (isObj(from) && isObj(to)) for (const k of LOOK) { if (k in from) to[k] = from[k]; else delete to[k]; } }
function fromSeed() { const s = adopt(JSON.parse(JSON.stringify(SEED))); s.seed = SEED.asOf || "seed"; return s; }
function load() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (raw && raw.w) return adopt(raw);
  if (SEED) return fromSeed();
  const s = adopt(raw);
  try { const o = JSON.parse(localStorage.getItem(OTHER_KEY)); if (o) copyLook(o.set, s.set); } catch (e) {}   // a new record looks like the other language's
  return s;
}
let saveTimer = null, onSave = null;
function writeNow() {
  clearTimeout(saveTimer); saveTimer = null;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { if (HAS_DOM) toast("Could not save your progress (browser storage is full or blocked)."); }
}
function save(now) {
  if (onSave) onSave();
  if (!HAS_DOM || now) return writeNow();
  if (!saveTimer) saveTimer = setTimeout(writeNow, 150);
}
const recs = k => (SPLIT && k.startsWith("g:") ? S.gw : S.w);
const R = k => recs(k)[k] || ZERO;
const M = k => recs(k)[k] || (recs(k)[k] = [0, "", 0, "", ""]);
const isLearning = e => { const s = R(e.k)[0]; return s >= 1 && s <= 4; };
const isKnown = r => r[0] === 5 && (r[4] === "ok" || r[4] === "skip");
function dueDay(r) {  // the day of the next review, or of the next check of a mastered word. "" = none
  if (!r[1] || !r[0]) return "";
  if (r[0] < 5) return addDays(r[1], IV[r[0]]);
  return ["ok", "cm", "skip", "c2"].includes(r[4]) ? "" : addDays(r[1], CHECK_IV[r[4] === "c1" ? 1 : 0]);
}
const isDue = (r, T) => { const d = dueDay(r); return !!d && d <= T; };

// ---------- reviews that are waiting, and the day they are done ----------
// A forecast, not a rule: it plays the coming days with the rules above, the reader's own pace and these rough shares of right answers
const RECALL_P = {1: .85, 2: .82, 3: .8, 4: .6, 5: .85}, NEW_P = .2;   // by stage · a word not learned yet (one reader's answers, Dec 2026)
function cardsPerDay(T) {   // cards a day over the last 14 days before today, days without a drill included
  const first = Object.keys(S.days).filter(d => S.days[d]).sort()[0];
  if (!first) return 0;
  const n = Math.min(14, dayDiff(first, T));
  if (n < 1) return S.days[T] || 0;
  let sum = 0;
  for (let i = 1; i <= n; i++) sum += S.days[addDays(T, -i)] || 0;
  return sum / n;
}
function backlog(T, tryPace) {   // {due: words waiting now, pace: cards a day, days: until none is left (null = they do not run out)}
  const H = 120, soon = {};   // soon[day] = {"phrase? stage": words}
  let q = [], due = 0;
  const put = (at, ph, s, n) => { if (at <= H) { const o = soon[at] = soon[at] || {}, k = +ph + "" + s; o[k] = (o[k] || 0) + n; } };
  for (const e of WORDS) {
    const r = R(e.k), d = (e.fl & 8) ? "" : dueDay(r);
    if (!d) continue;
    const at = dayDiff(T, d);
    if (at <= 0) due++;
    put(at, isPhrase(e.w), r[0], 1);
  }
  const pace = tryPace || cardsPerDay(T), out = {due, pace, days: null};
  if (!due || !pace) return out;
  const open = o => Object.entries(o || {}).map(([k, n]) => ({ph: k[0] === "1", s: +k[1], n}));
  Object.keys(soon).map(Number).filter(at => at <= 0).sort((a, b) => a - b).forEach(at => { q.push(...open(soon[at])); });
  for (let day = 0; day <= H; day++) {
    if (day) q.push(...open(soon[day]));
    const cards = day ? pace : Math.max(0, pace - (S.days[T] || 0));
    let room = cards * DUE_MAX, phr = room * 0.3, done = 0;
    for (const x of q) {   // the most overdue first, up to 30% phrases, as in pick()
      const n = Math.min(x.n, room, x.ph ? phr : room);
      if (n <= 0) continue;
      x.n -= n; room -= n; done += n;
      if (x.ph) phr -= n;
      const p = RECALL_P[x.s], up = x.s + 1, down = Math.max(1, x.s - DROP);
      if (up < 5) put(day + IV[up], x.ph, up, n * p);
      put(day + IV[down], x.ph, down, n * (1 - p));
    }
    put(day + IV[1], false, 1, (cards - done) * NEW_P);
    q = q.filter(x => x.n > 1e-6);
    if (q.reduce((a, x) => a + x.n, 0) < 1) { out.days = day; return out; }
  }
  return out;
}
function backlogHtml(T) {
  const b = backlog(T), n = `<b>${num(b.due)}</b> review${b.due !== 1 ? "s" : ""} waiting`;
  if (!b.due) return "No reviews are waiting.";
  if (!b.pace) return n + ".";
  const at = `At your pace, ${num(Math.round(b.pace))} card${Math.round(b.pace) !== 1 ? "s" : ""} a day,`;
  if (b.days === 0) return `${n}. You can finish them today.`;
  if (b.days !== null) return `${n}. ${at} you catch up in about <b>${b.days} day${b.days !== 1 ? "s" : ""}</b> (${fmtDay(addDays(T, b.days))}).`;
  let need = Math.ceil(b.pace / 10) * 10;
  for (let i = 0; i < 100; i++) { need += 10; const d = backlog(T, need).days; if (d !== null && d <= 30) break; }
  return `${n}. ${at} they do not run out. About <b>${num(need)}</b> a day would clear them in a month.`;
}

// ---------- vocabulary size and level ----------
function computeV() {
  // mastered words (and words already known) count 1; learning words count by stage. Phrases are not counted.
  let known = 0, v = 0;
  for (const k in S.w) {
    const r = S.w[k], e = BY[k], s = r[0];
    if (!s || !e || e.g || (e.fl & 7)) continue;
    if (s === 5) { if (r[4] !== "skip" || !isPhrase(e.w)) known++; }
    else v += WT[s] || 0.9;
  }
  return pyRound(known + v + (S.vExtra || 0));
}
function levelInfo(v) {   // the tier v is in: the first one with more words than you know
  let i = TIERS.findIndex(t => t.hi === null || v < t.hi);
  if (i < 0) i = TIERS.length - 1;
  return Object.assign({i, next: TIERS[i + 1] ? TIERS[i + 1].name : null}, TIERS[i]);
}
function pace(v, T, log = S.log) {  // growth of V per day over the last 7 days
  const days = {};
  log.forEach(([d, x]) => { days[d] = x; });
  days[T] = v;
  const all = Object.keys(days).sort();
  const old = all.filter(d => dayDiff(d, T) >= 7);
  const d0 = old.length ? old[old.length - 1] : all[0];
  const span = dayDiff(d0, T);
  return span ? (v - days[d0]) / span : 0;
}
function eta(v, hi, T, log) {
  const p = pace(v, T, log);
  return p > 0 ? {p, when: addDays(T, Math.ceil((hi - v) / p))} : null;
}
function logV() {
  const T = today(), v = computeV(), n = S.log.length;
  if (n && S.log[n - 1][0] === T) S.log[n - 1][1] = v; else S.log.push([T, v]);
  return v;
}

// ====================================================================================================
// Picking the words of a drill (vd.py pick)
// ====================================================================================================
function quotas(n, mix) {
  const raw = {}, q = {};
  let sum = 0;
  for (const l in mix) { raw[l] = n * mix[l]; q[l] = Math.floor(raw[l]); sum += q[l]; }
  Object.keys(raw).sort((a, b) => (raw[b] - q[b]) - (raw[a] - q[a])).slice(0, n - sum).forEach(l => { q[l]++; });
  return q;
}
function levelDist(e, mix) {
  if (!e.lv) return 1;
  return Math.min(...Object.keys(mix).map(l => Math.abs(LEVELS.indexOf(e.lv) - LEVELS.indexOf(l))));
}
function pick(n) {
  const T = today();
  const usable = e => !(e.fl & 8) && R(e.k)[0] !== 5 && R(e.k)[3] !== T;   // not hidden, not mastered, not shown today
  const seen = e => R(e.k)[2] > 0;
  const last = e => R(e.k)[3] || "";
  const last3 = new Set([].concat(...(S.recent || [])));
  const mix = levelInfo(computeV()).mix;

  // 1. words whose review day has come, of all categories together (most overdue first, up to 30% phrases)
  const nDue = halfUp(n * DUE_MAX);
  let duePhr = Math.floor(nDue * 0.3);
  const due = WORDS.filter(e => !(e.fl & 8) && R(e.k)[3] !== T && isDue(R(e.k), T))
    .sort((a, b) => cmp(dueDay(R(a.k)), dueDay(R(b.k)))).filter(e => !isPhrase(e.w) || duePhr-- > 0).slice(0, nDue);
  const left = n - due.length, againShare = left ? Math.max(0, n * REVIEW_SHARE - due.length) / left : 0;

  // the rest of the drill, by category
  const nL = halfUp(left / 4), rest = left - nL;
  const plan = {[CATS[0]]: rest - Math.floor(rest / 2), [CATS[1]]: Math.floor(rest / 2), [CATS[2]]: nL};

  // the ladder (A1 → A2 → B1, or HSK 1 → 2 → 3): words not learned yet. Never shown first, then the ones shown longest ago, then in the order of the book
  const ladder = WORDS.filter(e => LADDER.includes(e.lv) && !isLearning(e) && usable(e))
    .sort((a, b) => LADDER.indexOf(a.lv) - LADDER.indexOf(b.lv) || cmp(last(a), last(b)) || a.ad - b.ad);

  const batch = due.map(e => ({c: e.c, e, why: "due"})), short = {};
  for (const c of CATS) {
    const size = plan[c], chosen = [], taken = new Set();
    const nRev = halfUp(size * againShare);
    const phrRevCap = size <= 15 ? 1 : 2, phrCap = Math.floor(size * 0.3);
    let phr = 0, phrRev = 0;
    const take = (e, review, why) => {
      if (taken.has(e.k)) return false;
      const ph = isPhrase(e.w);
      if (ph) {
        if (phr >= phrCap) return false;
        if (review && (phrRev >= phrRevCap || last3.has(e.k))) return false;
      }
      chosen.push({c, e, why});
      taken.add(e.k);
      if (ph) { phr++; if (review) phrRev++; }
      return true;
    };
    // 2. words shown before but not learned (shown most often first, then longest ago)
    let again = WORDS.filter(e => seen(e) && !isLearning(e) && e.c === c && usable(e))
      .sort((a, b) => R(b.k)[2] - R(a.k)[2] || cmp(last(a), last(b)));
    const miss = WORDS.filter(e => R(e.k)[4] === "miss" && !isLearning(e) && e.c === c && usable(e));
    if (miss.length) { const ms = new Set(miss); again = miss.concat(again.filter(e => !ms.has(e))); }
    for (const e of again) { if (chosen.length >= nRev) break; take(e, true, "again"); }
    if (ladder.length) { batch.push(...chosen); continue; }   // new words come from the ladder below

    // 3. new words by the mix for the current vocabulary size (English: newest entries first. Chinese: the most frequent first, the order of the book)
    let fresh = WORDS.filter(e => !seen(e) && !isLearning(e) && e.c === c && usable(e)).sort((a, b) => b.ad - a.ad);
    if (LOW_MIX && c !== "daily" && mix === LOW_MIX) {
      const used = new Set(batch.map(x => x.e.k));
      fresh = fresh.concat(WORDS.filter(e => !seen(e) && !isLearning(e) && !used.has(e.k) && e.c === "daily" && usable(e)
        && (e.lv === "A2" || e.lv === "B1")).sort((a, b) => b.ad - a.ad));
    }
    const q = quotas(Math.max(0, size - chosen.length), mix);
    for (const lv in q) {
      let got = 0;
      for (const e of fresh) { if (got >= q[lv]) break; if (e.lv === lv && take(e, false, "new")) got++; }
    }
    fresh.sort((a, b) => levelDist(a, mix) - levelDist(b, mix));
    for (const e of fresh) { if (chosen.length >= size) break; take(e, false, "new"); }
    // 4. not enough new words: fill with reviews
    if (chosen.length < size) {
      short[c] = size - chosen.length;
      for (const e of again) { if (chosen.length >= size) break; take(e, true, "again"); }
    }
    batch.push(...chosen);
  }

  if (ladder.length) {
    const used = new Set(batch.map(x => x.e.k));
    let need = n - batch.length;
    const phr = {cap: Math.floor(need * 0.3), n: 0};
    const addFrom = (pool, want) => {
      let got = 0;
      for (const e of pool) {
        if (got >= want) break;
        if (used.has(e.k)) continue;
        if (isPhrase(e.w)) { if (phr.n >= phr.cap) continue; phr.n++; }
        batch.push({c: e.c, e, why: seen(e) ? "again" : "new"});
        used.add(e.k);
        got++;
      }
      return got;
    };
    // 20% from one level above the lowest level left (English: at least B1), never shown before
    const up = LEVELS[Math.max(lvIdx(ladder[0]) + 1, LEVELS.indexOf("B1"))];
    const upper = WORDS.filter(e => e.lv === up && !seen(e) && !isLearning(e) && usable(e)).sort((a, b) => b.ad - a.ad);
    need -= addFrom(upper, halfUp(need * LADDER_UP));
    need -= addFrom(ladder, need);
    if (need > 0) {
      const more = WORDS.filter(e => !isLearning(e) && !used.has(e.k) && usable(e))
        .sort((a, b) => (seen(a) - seen(b)) || (lvIdx(a) - lvIdx(b)) || cmp(last(a), last(b)));
      more.slice(0, need).forEach(e => batch.push({c: e.c, e, why: seen(e) ? "again" : "new"}));
      if (need > more.length) short.ladder = need - more.length;
    }
  }

  // order: never three of the same category in a row (if impossible, allow it on the last try)
  let seq = [];
  for (let attempt = 0; attempt <= 2000; attempt++) {
    const pools = {};
    CATS.forEach(c => { pools[c] = shuffle(batch.filter(x => x.c === c)); });
    seq = [];
    let ok = true;
    while (CATS.some(c => pools[c].length)) {
      const rem = CATS.filter(c => pools[c].length);
      let ks = rem.filter(k => !(seq.length >= 2 && seq[seq.length - 1].c === k && seq[seq.length - 2].c === k));
      if (!ks.length && attempt === 2000) ks = rem;
      if (!ks.length) { ok = false; break; }
      let x = Math.random() * ks.reduce((a, k) => a + pools[k].length, 0), k = ks[ks.length - 1];
      for (const kk of ks) { x -= pools[kk].length; if (x < 0) { k = kk; break; } }
      seq.push(pools[k].shift());
    }
    if (ok) break;
  }
  seq.forEach(x => { x.r = R(x.e.k)[0] >= RECALL_STAGE; });   // Japanese → the word (also the checks of mastered words)
  return {seq, short};
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function startDrill(n) {
  const T = today(), {seq} = pick(n);
  if (!seq.length) return false;
  seq.forEach(x => { const r = M(x.e.k); r[2]++; r[3] = T; });   // shown today (as vd.py writes history.md when it picks)
  S.days[T] = (S.days[T] || 0) + seq.length;
  if (S.recent) S.recent = S.recent.concat([seq.map(x => x.e.k)]).slice(-3);
  S.cur = {date: T, items: seq.map(x => ({k: x.e.k, c: x.c, r: x.r ? 1 : 0, y: x.why})), marks: seq.map(() => null), nulls: 1, i: 0};
  S.set.n = n;
  save(true);
  return true;
}

// ---------- the Grammar page: Japanese → an English sentence. The same days between the reviews as the words ----------
const ofKind = (e, kind) => kind === "all" || (kind === "fix") === e.fix;
const learnedG = () => GRAM.filter(e => R(e.k)[0]).length;
// new sentences come in the order of the page, so that a pattern stays together. Both kinds run side by side: neither waits for the end of the other
const ORDER = (() => {
  const n = {}, all = {};
  GRAM.forEach(e => { all[e.fix] = (all[e.fix] || 0) + 1; });
  return new Map(GRAM.map(e => [e.k, (n[e.fix] = (n[e.fix] || 0) + 1) / all[e.fix]]));
})();
function pickGrammar(n, kind = S.set.gkind) {
  const T = today(), free = GRAM.filter(e => ofKind(e, kind) && R(e.k)[3] !== T), seen = e => R(e.k)[2] > 0;
  const due = free.filter(e => isDue(R(e.k), T)).sort((a, b) => cmp(dueDay(R(a.k)), dueDay(R(b.k))));
  const again = free.filter(e => !R(e.k)[0] && seen(e)).sort((a, b) => cmp(R(a.k)[3], R(b.k)[3]));
  const fresh = free.filter(e => !R(e.k)[0] && !seen(e)).sort((a, b) => ORDER.get(a.k) - ORDER.get(b.k));
  const d = due.slice(0, halfUp(n * DUE_MAX)), a = again.slice(0, Math.max(0, halfUp(n * REVIEW_SHARE) - d.length));
  const f = fresh.slice(0, n - d.length - a.length);
  const more = due.slice(d.length).concat(again.slice(a.length)).slice(0, n - d.length - a.length - f.length);   // no new ones left: reviews
  return shuffle(d.concat(a, more)).map(e => ({e, why: R(e.k)[0] ? "due" : "again"})).concat(f.map(e => ({e, why: "new"})));
}
function startGrammar(seq) {
  if (!seq.length) return false;
  const T = today();
  seq.forEach(x => { const r = M(x.e.k); r[2]++; r[3] = T; });
  S.gcur = {date: T, items: seq.map(x => ({k: x.e.k, r: 1, y: x.why})), marks: seq.map(() => null), i: 0};
  save(true);
  return true;
}
const practise = pat => pat.s.map(e => ({e, why: R(e.k)[0] ? (isDue(R(e.k), today()) ? "due" : "practice") : R(e.k)[2] ? "again" : "new"}));
// ====================================================================================================
// Recording the result (vd.py learn). marks: null no answer · 0 don't know · 1 know · 2 master
// ====================================================================================================
function stats() {
  const T = today();
  const st = {T, stage: [0, 0, 0, 0, 0], learning: 0, mastered: 0, known: 0, seen: S.seenExtra || 0, due: 0, todayNew: 0, todayRev: 0,
    todayMast: 0, active: 0, phrasal: 0, phrase: 0, weekSeen: 0, weekLearned: 0, lv: {}, ladder: {}, total: 0};
  LEVELS.forEach(l => { st.lv[l] = {m: 0, l: 0, s: 0, n: 0, t: 0}; });
  LADDER.forEach(l => { st.ladder[l] = 0; });
  const week = new Set(Array.from({length: 7}, (_, i) => addDays(T, -i)));
  const mw = e => { if (e.fl & 1) st.phrasal++; else if (e.fl & 2) st.phrase++; };
  for (const e of WORDS) {
    const r = R(e.k), s = r[0], hidden = e.fl & 8;
    if (r[2] > 0) st.seen++;
    if (!hidden || s) {
      st.total++;
      const L = st.lv[e.lv];
      if (L) { L.t++; if (s === 5) L.m++; else if (s) L.l++; else if (r[2] > 0) L.s++; else L.n++; }
    }
    if (!hidden && !s && st.ladder[e.lv] !== undefined) st.ladder[e.lv]++;
    if (s >= 1 && s <= 4) {
      st.learning++; st.stage[s]++;
      if (!hidden && isDue(r, T)) st.due++;
      if (r[4] !== "f") {   // the date of a forgotten word is not a day it was learned
        if (r[1] === T) { if (s === 1) st.todayNew++; else st.todayRev++; }
        if (week.has(r[1])) st.weekLearned++;
      }
      if (s > RECALL_STAGE) st.active++;
      mw(e);
    } else if (s === 5) {
      if (isKnown(r)) { st.known++; if (r[4] === "ok") st.active++; }
      else {
        st.mastered++; st.active++;
        if (!hidden && isDue(r, T)) st.due++;
        if (r[1] === T) { st.todayMast++; }
        if (week.has(r[1])) st.weekLearned++;
        if (r[4] !== "cm") mw(e);
      }
    }
  }
  st.seenToday = S.days[T] || 0;
  week.forEach(d => { st.weekSeen += S.days[d] || 0; });
  let d = st.seenToday ? T : addDays(T, -1);
  st.streak = 0;
  while (S.days[d]) { st.streak++; d = addDays(d, -1); }
  st.v = computeV();
  return st;
}
function record(cur, T, rows) {   // rows: [key, mark, stage before, stage after], for the report
  cur.items.forEach((it, i) => {
    // in the list, a word without a tick is a word you don't know. A card without an answer changes nothing: it stays due
    const mk = cur.marks[i] === null && cur === S.cur && S.set.mode === "list" ? 0 : cur.marks[i];
    if (mk === null) return;
    const r = M(it.k), was = r[0];
    if (mk === 0) {
      if (was) { r[0] = Math.max(1, was - DROP); r[1] = T; r[4] = "f"; }   // forgotten: down, and the days are counted again from today
    } else if (was === 5) {                                                // a check of a mastered word
      if (isDue(r, T)) { r[4] = r[4] === "c1" ? "c2" : "c1"; r[1] = T; }
    } else if (mk === 2 || !was || isDue(r, T) || (LANG === "en" && cur === S.cur)) {   // practised before its day: the stage and the day stay
      if (r[4] === "f") r[4] = "";
      if (mk === 2) { r[0] = 5; if (r[4] !== "miss") r[4] = ""; } else r[0]++;          // stage +1; after stage 4 the word is mastered
      r[1] = T;
    }
    rows.push([it.k, mk, was, r[0]]);
  });
  return rows;
}
function commit() {
  const T = today(), rows = record(S.cur, T, []), n = S.log.length, last = n ? S.log[n - 1][1] : LANG === "zh" ? 0 : null;
  const v = logV(), goal = S.set.goal, seen = S.days[T] || 0;
  const celebrate = seen >= goal && S.celebrated !== T;
  if (celebrate) S.celebrated = T;
  S.last = {date: T, celebrate, seen, goal, rows, v0: last, v};
  S.cur = null;
  save(true);
  return S.last;
}
function commitGrammar() {
  const T = today(), rows = record(S.gcur, T, []), before = S.gdays[T] || 0, n = S.glog.length;
  if (rows.length) S.gdays[T] = before + rows.length;
  const can = learnedG(), celebrate = before + rows.length >= S.set.ggoal && S.gcele !== T;
  if (n && S.glog[n - 1][0] === T) S.glog[n - 1][1] = can; else S.glog.push([T, can]);
  if (celebrate) S.gcele = T;
  S.glast = {date: T, rows, celebrate};
  S.gcur = null;
  save(true);
  return S.glast;
}
