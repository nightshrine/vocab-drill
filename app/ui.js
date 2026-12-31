function init() { S = load(); return S; }

// ====================================================================================================
// UI
// ====================================================================================================
if (HAS_DOM) (function () {
const $ = s => document.querySelector(s);
const SPK = '<svg class="spk" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.5v5h3.6L12 19V5L6.6 9.5H3z"/><path class="wv" d="M15.5 8.8a4.6 4.6 0 0 1 0 6.4M18 6a8.4 8.4 0 0 1 0 12"/></svg>';
const RING = '<svg class="ring" viewBox="0 0 54 66" aria-hidden="true"><path class="r1" d="M50 34C50 15 38 5 24 5S4 16 4 33c0 14 6 24 15 27"/><circle cx="50" cy="34" r="2.700"/><path class="r2" d="M49 31C48 15 37 4.500 24 4.500S3.500 17 3.500 33c0 12 5 21 14 25"/></svg>';
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const q = new URLSearchParams(location.search);
const CALM = matchMedia("(prefers-reduced-motion: reduce)");
if (/^\d{4}-\d\d-\d\d$/.test(q.get("today") || "")) FAKE_TODAY = q.get("today");
init();
if (S.seed && !localStorage.getItem(KEY)) { save(true); setTimeout(() => toast("Your study record was loaded (as of " + fmtDate(S.seed) + ")."), 300); }

// ---------- paper or night (Settings → Appearance; "auto" follows the system) ----------
function applyTheme() {
  const t = S.set.theme === "light" || S.set.theme === "dark" ? S.set.theme : "";
  if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
  try { if (t) localStorage.setItem("vocab-app:theme", t); else for (const k of ["vocab-app:theme", "vocab-zh:theme"]) localStorage.removeItem(k); } catch (e) {}
  document.querySelector("meta[name=theme-color]").content = ink("--bg");
}
// ---------- how fast things move (Settings → Motion) ----------
const SPEED = {sheetMs: 300, turnMs: 340}, SHOW = [["", "Normal"], ["fast", "Fast"], ["slow", "Slow"], ["off", "Off"]];
const speed = k => { const x = S.set[k]; return typeof x === "number" && x >= 0 && x <= 1500 ? x : SPEED[k]; };
const showPlays = () => !CALM.matches && S.set.show !== "off";
function applyMotion() {
  document.documentElement.style.setProperty("--sheet-t", speed("sheetMs") + "ms");
  document.documentElement.style.setProperty("--turn-t", speed("turnMs") + "ms");
}
function applyLook() { applyTheme(); applyMotion(); }
function shareLook() {   // the other language looks the same
  try {
    const o = JSON.parse(localStorage.getItem(OTHER_KEY));
    if (!o || !isObj(o.set)) return;
    copyLook(S.set, o.set);
    localStorage.setItem(OTHER_KEY, JSON.stringify(o));
  } catch (e) {}
}
function ink(name) {   // the colour a variable has now, for the canvas
  const t = $("#tip"), old = t.style.color;
  t.style.color = `var(${name})`;
  const c = getComputedStyle(t).color;
  t.style.color = old;
  return c;
}

let toastTimer = null;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
}
window.toast = toast;
function tip(html, x, y) {
  const t = $("#tip");
  t.innerHTML = html; t.hidden = false;
  const w = t.offsetWidth, h = t.offsetHeight;
  t.style.left = Math.max(6, Math.min(innerWidth - w - 6, x + 14)) + "px";
  t.style.top = (y - h - 12 < 6 ? y + 18 : y - h - 12) + "px";
}
const untip = () => { $("#tip").hidden = true; };

// ---------- voice ----------
/*@en*/
// Every word and sentence was recorded beforehand with Kokoro's "Heart" voice (voice/ in the study folder makes the files).
/*@zh*/
// Every word and sentence was recorded beforehand with a Kokoro voice, from the pinyin on the card (tools/zh/record.py makes the files),
// so a character with two readings is read as it is written there.
/*@end*/
// The file name comes from the text itself, so the page needs no list of files: names.py must use the same rule.
// Without a recording (offline, or a sentence that exists only in the copy on this computer) the device's own voice reads it.
const AUDIO = HAS_DOM && /^https?:$/.test(location.protocol) ? "audio/" : `https://nightshrine.github.io/vocab-drill/${LANG === "zh" ? "zh/" : ""}audio/`;
function audioName(s) {   // cyrb53
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909);
  b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
  const x = (4294967296 * (2097151 & b) + (a >>> 0)).toString(16).padStart(14, "0");
  return x.slice(-2) + "/" + x.slice(0, -2) + ".mp3";
}
/*@en*/
const wordClip = e => [e.w, (e.fl & 8) ? "" : audioName(e.g ? "e|" + e.w : `w|${e.k}|${e.p}`)];   // the reading is part of the name: lead (metal) is not lead (guide)
const exClip = e => e.g ? wordClip(e) : [e.e, (e.fl & 24) ? "" : audioName("e|" + e.e)];           // 16 = this copy's own sentence: never recorded
function relClip(w) {
  const hit = BY[w.trim().toLowerCase()];
  return hit && !(hit.fl & 8) ? wordClip(hit) : [w, audioName("r|" + w)];
}
/*@zh*/
const wordClip = e => [e.w, audioName(e.g ? "e|" + e.w : `w|${e.k}|${e.p}`)];   // the reading is part of the name: 长 (cháng) is not 长 (zhǎng)
const exClip = e => (e.g ? wordClip(e) : [e.e, audioName("e|" + e.e)]);
const relClip = d => (BY[d.k] ? wordClip(BY[d.k]) : [d.w, audioName(`r|${d.w}|${d.p}`)]);
/*@end*/
const clips = new Map(), CLIPS = 24;   // recordings fetched ahead of time, so that the next card speaks at once
function warm([, f]) {
  if (!f || clips.has(f)) return;
  clips.set(f, "");
  fetch(AUDIO + f).then(r => (r.ok ? r.blob() : Promise.reject(r.status))).then(b => { if (clips.has(f)) clips.set(f, URL.createObjectURL(b)); }).catch(() => clips.delete(f));
  for (const [k, u] of clips) { if (clips.size <= CLIPS) break; clips.delete(k); if (u && player.src !== u) URL.revokeObjectURL(u); }
}
/*@en*/
const PREFER = [/^Ava \(Premium\)/, /^Ava \(Enhanced\)/, /^Ava\b/, /\(Premium\)/, /\(Enhanced\)/, /^Samantha/];
const VOICE = {lang: "en-US", best: /^en[-_]US/i, any: /^en[-_]/i};
/*@zh*/
const PREFER = [/\(Premium\)/, /\(Enhanced\)/, /^Tingting|^婷婷/, /^Google/];
const VOICE = {lang: "zh-CN", best: /^(zh|cmn)[-_](Hans[-_])?CN/i, any: /^(zh|cmn)[-_](Hans[-_])?CN/i};   // not Cantonese, not Taiwan
/*@end*/
function sayDevice(text) {
  if (!window.speechSynthesis) return;
  const all = speechSynthesis.getVoices(), any = all.filter(v => VOICE.any.test(v.lang)), best = any.filter(v => VOICE.best.test(v.lang));
  if (all.length && !any.length) return toast(`The recording did not load, and this device has no ${LANG === "zh" ? "Mandarin" : "English"} voice.`);
  let voice = null;
  for (const re of PREFER) { voice = best.find(v => re.test(v.name)); if (voice) break; }
  voice = voice || best.find(v => v.localService) || best[0] || any[0];
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.lang = voice ? voice.lang : VOICE.lang;
  speechSynthesis.speak(u);
}
const player = HAS_DOM ? new Audio() : null;   // one player for everything: a new clip stops the one before it
let sayNo = 0;
function say([text, f]) {
  const no = ++sayNo;
  if (window.speechSynthesis) { speechSynthesis.getVoices(); speechSynthesis.cancel(); }
  player.pause();
  if (!f) return sayDevice(text);
  let done = false;
  const other = () => { if (done || no !== sayNo) return; done = true; player.pause(); sayDevice(text); };
  player.src = clips.get(f) || AUDIO + f;
  player.onerror = other;
  player.onplaying = () => { done = true; };
  player.play().catch(e => { if (e.name !== "AbortError" && e.name !== "NotAllowedError") other(); });
  setTimeout(() => { if (!player.readyState) other(); }, 4000);   // a very slow line
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
  const ta = document.createElement("textarea");
  ta.value = text; document.body.appendChild(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (e) {}
  ta.remove();
  return ok;
}
/*@en*/
const gaps = s => esc(s).replace(/[A-Za-z]_+(?:['-][A-Za-z_]*_[A-Za-z_]*)*/g, m => `<span class="gap">${m}</span>`);
function exHtml(e) {   // the example, with the headword in bold
  const w = e.w.trim(), rx = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = isPhrase(w) ? new RegExp("(" + rx(w) + ")", "i")
    : new RegExp("\\b(" + rx(w) + "[a-z]{0,3}" + (w.length > 3 ? "|" + rx(w.slice(0, -1)) + "[a-z]{0,4}" : "") + ")\\b", "i");
  return e.e.split(re).map((p, i) => (i === 1 ? `<b>${esc(p)}</b>` : esc(p))).join("");
/*@zh*/
function exHtml(e, cover) {   // the example, with the headword in bold — or covered, on the cards from Japanese
  let h = "", p = 0;
  for (const i of e.at) { h += esc(e.e.slice(p, i)) + (cover ? `<span class="gap">${"＿".repeat(e.w.length)}</span>` : `<b>${esc(e.w)}</b>`); p = i + e.w.length; }
  return h + esc(e.e.slice(p));
/*@end*/
}
const askHtml = e => {   // the covered words come back when the card is open
  const q = ask(e);
/*@en*/
  return q === e.m ? esc(q) : `<span class="ask">${gaps(q)}</span><span class="told">${esc(e.m)}</span>`;
/*@zh*/
  return q === e.m ? esc(q) : `<span class="ask">${esc(q).replace(/＿+/g, m => `<span class="gap">${m}</span>`)}</span><span class="told">${esc(e.m)}</span>`;
/*@end*/
};
/*@en*/

function exSpk(e) {   // the example and its speaker icon; the icon never stands alone on a new line
  const h = exHtml(e), i = h.lastIndexOf(" "), end = h.slice(i + 1);
  return i < 0 || (end.includes("</b>") && !end.includes("<b>")) ? h + "\u00a0" + SPK : `${h.slice(0, i + 1)}<span class="nw">${end}\u00a0${SPK}</span>`;
}
/*@zh*/
const spkEnd = h => `${h.slice(0, -1)}<span class="nw">${h.slice(-1)}\u00a0${SPK}</span>`;   // the speaker icon never stands alone on a new line
const covered = e => `<div class="cex" ${TL}>${exHtml(e, true)}</div><div class="ini">${e.ini.split(" ").map(x => esc(x) + "…").join(" ")}</div>`;
const pyHtml = e => `<div class="cpy">${esc(e.ep)}</div>`;
const noteHtml = e => (e.note ? `<div class="cnote" lang="ja">${esc(e.note)}</div>` : "");
/*@end*/

// ---------- the status of a word, and the words around it ----------
function status(e) {
  const r = R(e.k);
  if (r[0] === 5) return isKnown(r) ? "known" : "mastered";
  if (r[0]) return "learning";
  return r[2] > 0 ? "seen" : "new";
}
const INK = {known: "k-m", mastered: "k-m", learning: "k-l", seen: "k-s", "new": "k-n"};
function statusText(e) {
  const r = R(e.k);
  return {"new": "Not yet", seen: "Seen, not learned", learning: `Learning, stage ${r[0]} of 4`, mastered: "Mastered", known: "Already known"}[status(e)];
}
/*@en*/
function relItems(s) {   // "blast=爆風;burst=破裂" — the dot shows how well you know the word, if this book has it
  return s.split(";").map(x => {
    const [w, m] = x.split("="), hit = BY[w.trim().toLowerCase()], ok = hit && !(hit.fl & 8);
    return `<li><button class="rel" data-rel="${esc(w)}"${ok ? ` title="${statusText(hit)}"` : ""}>${ok ? `<i class="st ${INK[status(hit)]}"></i>` : ""}<b>${esc(w)}</b>${esc(m || "")}</button></li>`;
/*@zh*/
function relItems(list) {   // the dot shows how well you know the word, if this book has it
  return list.map(([w, p, m, k]) => {
    const hit = BY[k];
    return `<li><button class="rel" data-rel data-k="${esc(k || "")}" data-w="${esc(w)}" data-p="${esc(p)}"${hit ? ` title="${statusText(hit)}"` : ""}>${hit ? `<i class="st ${INK[status(hit)]}"></i>` : ""}<b ${TL}>${esc(w)}</b><i>${esc(p)}</i>${esc(m)}</button></li>`;
/*@end*/
  }).join("");
}
function relHtml(e) {
  if (!e.sy.length && !e.an.length) return "";
  return `<div class="rels">${e.sy.length ? `<div><h4>Similar</h4><ul>${relItems(e.sy)}</ul></div>` : ""}${e.an.length ? `<div><h4>Opposite</h4><ul>${relItems(e.an)}</ul></div>` : ""}</div>`;
}
/*@en*/
const wsize = w => (w.length > 22 ? " l3" : w.length > 13 ? " l2" : "");
/*@zh*/
const wsize = w => (w.length > 9 ? " l3" : w.length > 5 ? " l2" : "");
/*@end*/

// ---------- routing ----------
const TITLE = document.title;
const otherPage = hash => $("#other").getAttribute("href").split("#")[0] + hash;   // the same place in the other language
let route = "home", sheetPath = "";   // sheetPath: the sheet of #listening/<path>. "" = the list
let box = "cur";   // the drill on the screen: "cur" = words, "gcur" = the Grammar page. Both can be open at the same time
const drilling = () => route === "drill" || route === "gdrill";
const listMode = () => box === "cur" && S.set.mode === "list";
function go(r) { if (location.hash === "#" + r) render(); else location.hash = r; }
const headText = (v, name) => { $("#hv").innerHTML = `${num(v)}<span> words</span> · ${name}`; };
function headline() { const v = computeV(); headText(v, levelInfo(v).name); }
function render() {
  if (route === "listening") LS.leave();
  const at = (location.hash || "#home").slice(1) || "home", cut = at.indexOf("/");
  route = cut < 0 ? at : at.slice(0, cut); sheetPath = "";
  if (cut > 0) try { sheetPath = decodeURIComponent(at.slice(cut + 1)); } catch (e) {}
  if (route !== "listening") LS.away();
  if (route === "drill" && !S.cur) route = "home";
  if (route === "report" && !S.last) route = "home";
  if (route === "gdrill" && !S.gcur) route = "grammar";
  const b = route === "gdrill" || route === "grammar" ? "gcur" : "cur";
  if (b !== box) { box = b; opened = false; armed = 0; }
  untip();
  if ($("#dlg").open) $("#dlg").close();
  document.querySelectorAll("nav a").forEach(a => a.classList.toggle("on", a.dataset.tab === (route === "gdrill" ? "grammar" : route)));
  $("#other").href = otherPage(["words", "grammar", "listening", "settings"].includes(route) ? "#" + route : "#home");
  document.title = TITLE;
  $("#foot").hidden = !drilling();
  document.body.classList.toggle("drilling", drilling());
  headline();
  ({home: renderHome, drill: renderDrill, gdrill: renderDrill, grammar: renderGrammar, listening: renderListening, report: renderReport, words: renderWords, settings: renderSettings}[route] || renderHome)();
  window.scrollTo(0, route === "listening" ? LS.top() : 0);
}
window.addEventListener("hashchange", render);
function repaint() { if (route === "home") { drawGrowth(); drawMap(); } if (route === "report") { drawGrowth(); drawMap(); } if (route === "words") paintWords(); }
let rsz = null;
window.addEventListener("resize", () => { clearTimeout(rsz); rsz = setTimeout(repaint, 120); });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { applyTheme(); repaint(); });

// ====================================================================================================
// Home
// ====================================================================================================
const SIZES = [10, 20, 30, 45, 60, 90, 180];
const RANGES = [["goal", "To goal"], ["14", "2 weeks"], ["30", "1 month"], ["90", "3 months"], ["all", "All"]];
// a goal: how many, by when. The words have one, and the sentences of the Grammar page have another
const WORD_GOAL = () => ({n: S.set.target, date: S.set.targetDate, log: S.log, unit: "words"});
const GRAM_GOAL = () => ({n: Math.min(S.set.gtarget, GRAM.length), date: S.set.gdate, log: S.glog, unit: "sentences"});
const hasGoal = (g = WORD_GOAL()) => g.n > 0 && !!g.date && dayDiff(today(), g.date) > 0;
let lookBack = "all";   // the period on the report, which looks back; the one on the home page is saved
const range = () => { const r = route === "report" ? lookBack : String(S.set.range || "goal"); return r === "goal" && !hasGoal() ? "all" : r; };
// the edges of a stack of n cards out of N (a stack of 180 is thicker than a stack of 10)
const stack = n => { const k = n <= 0 ? 0 : Math.min(9, 1 + Math.floor(n / 20)); return Array.from({length: k * 2}, (_, i) => `${i + 1}px ${i + 1}px 0 ${i % 2 ? "var(--line)" : "var(--page)"}`).join(", ") || "0 0 0 transparent"; };

// ---------- behind or on track: the first thing to see about the goal ----------
function goalStatus(v, T, goal = WORD_GOAL()) {
  if (!hasGoal(goal) || v >= goal.n) return null;
  const left = dayDiff(T, goal.date), need = (goal.n - v) / left, p = Math.max(0, pace(v, T, goal.log)), e = eta(v, goal.n, T, goal.log);
  return {ok: p >= need, need, p, left, when: e ? e.when : null, late: e ? dayDiff(goal.date, e.when) : null, by: v + p * left};
}
function spell(d) {   // a number of days, in the unit that is easiest to feel
  const [n, w] = d < 14 ? [d, "day"] : d < 60 ? [Math.round(d / 7), "week"] : d < 730 ? [Math.round(d / 30.4), "month"] : [Math.round(d / 365), "year"];
  return `${n} ${w}${n !== 1 ? "s" : ""}`;
}
const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.500"/><path d="M12 6.500V12l3.800 2.600"/></svg>', CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.500"/><path d="M7.500 12.400l3.100 3.100 6-6.600"/></svg>';
function paceHtml(g, back, aim = WORD_GOAL()) {
  const goal = `${num(aim.n)} ${aim.unit}`, by = fmtDate(aim.date), top = Math.max(g.need, g.p), pc = x => (x / top * 100).toFixed(1) + "%";
  const rate = (x, up) => (aim.unit === "words" ? (up ? Math.ceil(x) : Math.floor(x)) : x.toFixed(1));   // sentences are few: whole numbers would hide the difference
  const how = g.ok ? (g.late < 0 ? `${spell(-g.late)} early` : "right on time") : g.when ? `${spell(g.late)} late` : "no gain in 7 days";
  const line = g.when ? `At this pace: ${goal} on ${fmtDate(g.when)}` : `Your goal: ${goal} by ${by}`;
  return `<div class="pace ${g.ok ? "good" : "late"} nums"><h2>${g.ok ? CHECK : CLOCK}${g.ok ? (back ? "Back on track" : "On track") : "Behind"}</h2>
    <div class="how"><b>${how}</b><span>${line}</span></div>
    <div class="gauge"><i style="width:${pc(g.p)}"></i><u style="left:${pc(g.need)}"></u></div>
    <div class="ends">${g.ok ? `<span>Needed <b>+${rate(g.need, 0)}</b> a day</span><span>Your pace <b>+${rate(g.p, 1)}</b> a day</span>`
      : `<span>Your pace <b>+${rate(g.p, 0)}</b> a day</span><span>Needed <b>+${rate(g.need, 1)}</b> a day</span>`}</div></div>`;
}
function growthText(v, T, p) {   // what the chart says, in words
  if (!(S.set.target > 0) || !S.set.targetDate) return ["Vocabulary over time", p > 0 ? `+${p.toFixed(0)} words a day over the last 7 days` : ""];
  const left = dayDiff(T, S.set.targetDate), by = fmtDate(S.set.targetDate);
  if (v >= S.set.target) return [`Goal reached: ${num(S.set.target)} words`, `You planned it for ${by}.`];
  if (left <= 0) return [`The goal date has passed, with ${num(S.set.target - v)} words to go`, `The goal was ${num(S.set.target)} by ${by}. You can set a new date in Settings.`];
  return ["", ""];   // the band above the chart says it
}
// ---------- the pyramid: one tier for each level by vocabulary size (Chinese: the words the HSK syllabus asks for) ----------
// Finished tiers are solid, the tier you are in fills up from the left, and today's words are the red slice at its edge.
function pyramidHtml(v, gain) { return `<div class="pyr" id="pyr" role="group" aria-label="Level, by vocabulary size">${tiersHtml(v, gain)}</div>`; }
const tierPart = (t, x) => (t.hi === null ? (x >= t.lo ? 1 : 0) : Math.max(0, Math.min(1, (x - t.lo) / (t.hi - t.lo))));
function tiersHtml(v, gain) {
  const at = levelInfo(v).i, TALL = 1.4, GAP = .08, TOP = 40, goal = S.set.target > 0 ? S.set.target : -1;
  const all = TIERS.length - 1 + TALL + GAP * (TIERS.length - 1), wide = y => 100 - (100 - TOP) * y / all;   // width in % at a height, so all sides make one slope
  let y = 0;
  return TIERS.map((t, i) => {
    const tall = i === at ? TALL : 1, w0 = wide(y), w1 = wide(y + tall), d = (w0 - w1) / 2 / w0 * 100;
    y += tall + GAP;
    const f = tierPart(t, v), f0 = tierPart(t, v - gain), edge = x => [(d + x * (100 - 2 * d)).toFixed(2) + "%", (x * 100).toFixed(2) + "%"];
/*@en*/
    const text = `<b>${t.name}</b><span>${i === at && t.hi !== null ? `${num(v)} of ${num(t.hi)}` : t.hi === null ? num(t.lo) + "+" : `${num(t.lo)}–${num(t.hi - 1)}`}</span>${
      i === at ? "<em>you</em>" : goal > v && goal >= t.lo && (t.hi === null || goal < t.hi) ? `<em class="aim">goal</em>` : ""}`;
/*@zh*/
    const text = `<b>${t.name}</b><span>${i === at ? `${num(v)} of ${num(t.hi)}` : `${num(t.hi)}${i ? "" : " words"}`}</span>${
      i === at ? "<em>you</em>" : goal > v && goal > t.lo && goal <= t.hi ? `<em class="aim">goal</em>` : ""}`;
/*@end*/
    const ink = (c, p, q) => { const [a, b] = edge(p), [e, g] = edge(q); return q > p ? `<div class="ink ${c}" aria-hidden="true" style="--a:${a};--b:${b};clip-path:polygon(${a} 0,${e} 0,${g} 100%,${b} 100%)">${text}</div>` : ""; };
    return `<div class="tier${i === at ? LANG === "zh" && i > 3 ? " now two" : " now" : ""}" data-tier="${i}" style="--t:${tall};--i:${i};--d:${d.toFixed(2)}%;width:${w0.toFixed(2)}%">${text}${ink(i < at ? "k-m" : "k-l", 0, f0)}${ink("k-h", f0, f)}</div>`;
  }).reverse().join("");
}
function tierTip(i, v, T) {
  const t = TIERS[i], li = levelInfo(v), e = i > li.i ? eta(v, t.lo, T) : null;
  const passed = i < li.i && S.log.length && S.log[0][1] < t.hi ? S.log.find(x => x[1] >= t.hi) : null;
/*@en*/
  return `<b>${t.name}: ${t.hi === null ? num(t.lo) + " words or more" : `${num(t.lo)}–${num(t.hi - 1)} words`}</b><br>${
    i < li.i ? (passed ? `passed on ${fmtDate(passed[0])}` : "passed")
    : i === li.i ? `you are here, with ${num(v)}${t.hi === null ? "" : `<br>${num(t.hi - v)} more to ${li.next}`}`
    : `${num(t.lo - v)} more words${e ? `<br>about ${fmtDate(e.when)} at this pace` : ""}`}`;
/*@zh*/
  return `<b>${t.name}: ${num(t.hi)} words in all</b><br>${
    i < li.i ? (passed ? `reached on ${fmtDate(passed[0])}` : "reached")
    : i === li.i ? `you are here, with ${num(v)}${v < t.hi ? `<br>${num(t.hi - v)} more to finish it` : ""}`
    : `begins after ${num(t.lo - v)} more words${e ? `<br>about ${fmtDate(e.when)} at this pace` : ""}`}`;
/*@end*/
}
function startPyramid(v, T) {
  const el = $("#pyr"), show = ev => { const x = ev.target.closest(".tier"); if (x) tip(tierTip(+x.dataset.tier, v, T), ev.clientX, ev.clientY); else untip(); };
  el.addEventListener("pointermove", show);
  el.addEventListener("pointerdown", show);
  el.addEventListener("pointerleave", untip);
}

function renderHome() {
  const T = today(), st = stats(), v = st.v, li = levelInfo(v), goal = S.set.goal || 180;
  const before = S.log.filter(x => x[0] < T);
  const dToday = before.length ? v - before[before.length - 1][1] : (S.log.length ? v : 0);
  const p = pace(v, T), e = li.hi === null || v >= li.hi ? null : eta(v, li.hi, T);
  const begun = WORDS.some(e => S.w[e.k]), fresh = !begun && !S.cur;
  const [gTitle, gSub] = growthText(v, T, p), gs = goalStatus(v, T);
  const gain = before.length ? Math.max(0, dToday) : 0;

  $("#view").innerHTML = `
  ${fresh ? `<section class="welcome">
/*@en*/
    <h1>${num(st.total)} words and phrases, from A1 to C2</h1>
/*@zh*/
    <h1>${num(st.total)} Chinese words, HSK ${HAVE[0]} to ${HAVE[HAVE.length - 1].replace("7–", "")}</h1>
/*@end*/
    <ol>
/*@en*/
      <li>Choose how many words to study and press <b>Start</b>. New words begin at A1 and go up.</li>
/*@zh*/
      <li>Choose how many words to study and press <b>Start</b>. New words begin at HSK 1 and go up, the most frequent first.</li>
/*@end*/
      <li>On each card press <kbd>K</kbd> if you know it, <kbd>L</kbd> if you know it perfectly (master), <kbd>J</kbd> if you don't.</li>
      <li>Words you know come back after 3, 7, 14 and 30 days. From the third review you must recall the ${TONGUE} word from Japanese. After the last review the word is mastered, and it is checked again 90 days later and 180 days after that.</li>
      <li>If you forget a word, it goes down two stages and comes back sooner. Due reviews come first and fill up to 80% of a drill.</li>
    </ol>
    <div class="sub">Not a beginner? Mark the easy levels as already known (you can still change single words in <a href="#words">Words</a>):</div>
    <div class="sizes">${HAVE.slice(0, Math.min(3, HAVE.length - 1)).map((l, i) => `
      <button class="chip" data-act="place" data-n="${i + 1}">I know ${lvName((i ? HAVE[0] + "–" : "") + l)}</button>`).join("")}
    </div>
  </section>` : ""}
  <section class="now3" id="now3" aria-label="Today"></section>
  <div class="lead">
    <section class="peak">
      <div class="phead"><div class="count">${num(v)}</div>
/*@en*/
        <div><p class="size">words you know, level <b>${li.name}</b></p>
        <p class="sub nums">${dToday ? `${gain ? '<i class="st k-h"></i>' : ""}${dToday > 0 ? "+" : "−"}${num(Math.abs(dToday))} today. ` : ""}${li.hi === null ? "" : `<b>${num(li.hi - v)}</b> more to ${li.next}${e ? `, about ${fmtDay(e.when)} at this pace` : ""}.`}</p></div></div>
/*@zh*/
        <div><p class="size">words you know, working on <b>${li.name}</b></p>
        <p class="sub nums">${dToday ? `${gain ? '<i class="st k-h"></i>' : ""}${dToday > 0 ? "+" : "−"}${num(Math.abs(dToday))} today. ` : ""}${v < li.hi ? `<b>${num(li.hi - v)}</b> more to finish it${e ? `, about ${fmtDay(e.when)} at this pace` : ""}.` : ""}</p></div></div>
/*@end*/
      ${pyramidHtml(v, gain)}
    </section>
    <section class="grow">
      ${gs ? paceHtml(gs) : ""}
      <div class="chead"><div>${gs ? `<p class="sub nums">Goal: <b>${num(S.set.target)}</b> by ${fmtDate(S.set.targetDate)}.<br>${gs.ok ? `At this pace: <b>${num(gs.by)}</b>.` : `At this pace: only <b>${num(gs.by)}</b>.`}</p>` : `<h2>${gTitle}</h2>${gSub ? `<p class="sub nums">${gSub}</p>` : ""}`}</div>
        <div class="switch" id="ranges" role="group" aria-label="Period">${rangeButtons()}</div></div>
      <div class="chart" id="growth"></div>
    </section>
    <div class="ringcard strip">${RING}<div class="wcard" id="startcard"></div></div>
  </div>
  <section class="block figs nums">
    <div><div class="lab">Seen today</div><div class="val">${num(st.seenToday)} <small>of ${goal}</small></div>
      <div class="meter"><i style="width:${Math.min(100, st.seenToday / goal * 100)}%"></i></div></div>
    <div><div class="lab">Learned today</div><div class="val">${num(st.todayNew + st.todayRev + st.todayMast)}</div>
      <div class="sub">${st.todayNew} new, ${st.todayRev + st.todayMast} reviewed</div></div>
    <div><div class="lab">Due for review</div><div class="val">${num(st.due)}</div><div class="sub">words whose review day has come</div></div>
    <div><div class="lab">Streak</div><div class="val">${st.streak} <small>day${st.streak !== 1 ? "s" : ""}</small></div>
      <div class="sub">7 days: ${num(st.weekSeen)} seen, ${num(st.weekLearned)} learned</div></div>
  </section>
  <section class="block">
    <h2>All ${num(st.total)} words, one square each</h2>
    ${mapHtml(st, st.todayNew + st.todayRev + st.todayMast ? "Learned today" : "")}
    <details class="tbl"><summary>Table</summary><table><tr><th>Level</th><th>Mastered</th><th>Learning</th><th>Seen</th><th>Not yet</th><th>All</th></tr>
      ${HAVE.map(l => { const x = st.lv[l]; return `<tr><td>${lvName(l)}</td><td>${num(x.m)}</td><td>${num(x.l)}</td><td>${num(x.s)}</td><td>${num(x.n)}</td><td>${num(x.t)}</td></tr>`; }).join("")}
    </table></details>
  </section>
  <div class="block cols">
    <section><h3>Learning stages</h3>
      ${[1, 2, 3, 4].map(s => stRow(`Stage ${s}`, `next in ${IV[s]} days`, st.stage[s], st)).join("")}
      ${stRow("Mastered", "", st.mastered, st)}
      ${st.known ? `<div class="sub">and ${num(st.known)} words you already knew</div>` : ""}</section>
    <section><h3>More numbers</h3><div class="facts">
      <div title="Stage 4 and mastered words: you recalled the ${TONGUE} word from Japanese"><span>Can recall from Japanese</span><b>${num(st.active)}</b></div>
      <div><span>Seen so far</span><b>${num(st.seen)}</b></div>
      <div><span>Learned so far</span><b>${num(st.learning + st.mastered)}</b></div>
      <div><span>Mastered</span><b>${num(st.mastered)}</b></div>
/*@en*/
      <div><span>Phrases learned</span><b>${num(st.phrase)}</b></div>
      <div><span>Phrasal verbs learned</span><b>${num(st.phrasal)}</b></div>
/*@end*/
      <div><span>Grammar sentences learned</span><b>${num(learnedG())} of ${num(GRAM.length)}</b></div>
      ${LADDER.some(l => st.ladder[l]) ? `<div class="wide"><span>${LANG === "en" ? "Easy words" : "Words"} left (new words come in this order)</span><b>${LADDER.filter(l => HAVE.includes(l)).map(l => `${lvName(l)}: ${num(st.ladder[l])}`).join(" · ")}</b></div>` : ""}
    </div></section>
  </div>`;
  paintNow();
  LS.load().then(paintNow);
  renderStart();
  drawGrowth();
  startPyramid(v, T);
  const hot = new Set();
  WORDS.forEach(x => { const r = R(x.k); if (r[0] && r[1] === T && !isKnown(r) && r[4] !== "f") hot.add(x.k); });
  startMap(hot, false);
}
function paintNow() {   // the three goals in one line
  const el = $("#now3"), T = today();
  if (!el) return;
  const one = (href, name, when, n, of) => `<${href ? `a href="${href}"` : "section"}><div><span><b>${name}</b> <small>${when}</small></span><span>${n === null ? "–" : num(n)} of ${num(of)}</span></div><span class="meter"><i style="width:${Math.min(100, (n || 0) / of * 100)}%"></i></span></${href ? "a" : "section"}>`;
  el.innerHTML = one("", "Words", "today", S.days[T] || 0, S.set.goal) + one("#grammar", "Grammar", "today", S.gdays[T] || 0, S.set.ggoal) + one("#listening", "Listening", "this week", LS.week(), loadGoal());
}
function rangeButtons() {
  return RANGES.filter(r => r[0] !== "goal" || hasGoal()).map(([k, n]) => `<button class="${range() === k ? "on" : ""}" aria-pressed="${range() === k}" data-act="range" data-r="${k}">${n}</button>`).join("");
}
function stRow(name, note, n, st) {
  const max = Math.max(1, st.mastered, ...st.stage);
  return `<div class="strow"><span>${name}${note ? `<small>${note}</small>` : ""}</span>
    <span class="stbar">${n ? `<i${note ? "" : ' class="m"'} style="width:${n / max * 76}%"></i>` : ""}${num(n)}</span></div>`;
}
function renderStart() {
  const el = $("#startcard");
  if (!el) return;
  el.classList.toggle("going", !!S.cur);
  if (S.cur) {
    const N = S.cur.items.length, known = S.cur.marks.filter(Boolean).length;
    el.style.setProperty("--stack", stack(N - S.cur.i));
    el.innerHTML = `<h3>Drill in progress</h3><div class="bigt">Card ${Math.min(S.cur.i + 1, N)} of ${N}</div>
      <p class="sub">${known} marked so far${S.cur.date !== today() ? `, started ${fmtDay(S.cur.date)}` : ""}</p>
      <p class="sub nums backlog">${backlogHtml(today())}</p>
      <button class="primary big" data-act="continue">Continue <kbd>Enter</kbd></button>
      <button class="plain" data-act="finish-now">Finish &amp; save now</button>`;
    return;
  }
  const n = S.set.n || 30, pv = pick(n).seq;
  const cnt = w => pv.filter(x => x.y === w || x.why === w).length;
  const rev = cnt("due") + cnt("again"), rec = pv.filter(x => x.r).length;
  const lv = {};
  pv.filter(x => x.why === "new").forEach(x => { lv[x.e.lv] = (lv[x.e.lv] || 0) + 1; });
  const lvs = HAVE.filter(l => lv[l]).map(l => (LANG === "zh" ? `${lv[l]}\u00a0from\u00a0HSK\u00a0${l}` : `${l}\u00a0${lv[l]}`)).join(", ");
  el.style.setProperty("--stack", stack(pv.length));
  el.innerHTML = `<h3>How many words?</h3>
    <div class="sizes">${SIZES.map(x => `<button class="chip${x === n ? " on" : ""}" aria-pressed="${x === n}" data-act="size" data-n="${x}">${x}</button>`).join("")}
      <input type="number" id="nsize" min="1" max="500" placeholder="other" value="${SIZES.includes(n) ? "" : n}" aria-label="Number of words"></div>
    <p class="sub nums">${pv.length ? `<b>${rev}</b> review${rev !== 1 ? "s" : ""}${rec ? ` (${rec} from Japanese)` : ""} and <b>${pv.length - rev}</b> new${lvs ? ` (${lvs})` : ""}`
      : "No more words for today — every word left was already shown today. Come back tomorrow."}</p>
    ${WORDS.some(e => S.w[e.k]) ? `<p class="sub nums backlog">${backlogHtml(today())}</p>` : ""}
    <button class="primary big" data-act="start"${pv.length ? "" : " disabled"}>Start ${pv.length} words <kbd>Enter</kbd></button>`;
}

// ---------- growth: vocabulary size above, words seen a day below, on one time axis ----------
function ticks(lo, hi, n) {
  const raw = (hi - lo) / n || 1, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map(x => x * mag).find(s => s >= raw) || 10 * mag;
  const out = [];
  for (let x = Math.floor(lo / step) * step; x < hi + step - 1e-9; x += step) out.push(Math.round(x));
  return out;
}
function drawGrowth() {
  const el = $("#growth");
  if (!el) return;
  const T = today(), v = computeV(), p = pace(v, T), dgoal = S.set.goal || 180, rg = range(), target = S.set.target;
  const log = S.log.filter(x => x[0] < T);
  if (S.log.length) log.push([T, v]);
  const began = [log.length ? log[0][0] : "", Object.keys(S.days).sort()[0] || ""].filter(Boolean).sort()[0];
  if (!began) { el.innerHTML = `<p class="empty">Your vocabulary size and the words you see each day are plotted here after your first drill.</p>`; return; }
  const from = [rg === "goal" || rg === "all" ? began : [began, addDays(T, 1 - rg)].sort()[1], addDays(T, -6)].sort()[0];
  const to = rg === "goal" ? S.set.targetDate : T, span = dayDiff(from, to) + 1, left = dayDiff(T, to), fv = v + Math.max(0, p) * left;
  // the points in this period; the line enters from the left edge if the log is older
  let pts = log.filter(x => x[0] >= from);
  const prev = log.filter(x => x[0] < from).pop();
  if (prev && pts.length && pts[0][0] > from) pts = [[from, prev[1] + (pts[0][1] - prev[1]) * dayDiff(prev[0], from) / dayDiff(prev[0], pts[0][0])]].concat(pts);

  const W = Math.max(300, el.clientWidth), small = W < 520, m = {l: 48, r: LANG === "zh" ? 56 : 38, t: 26}, h1 = small ? 190 : innerHeight < 780 ? 112 : 196, y2 = m.t + h1 + 46, h2 = small ? 54 : 70, H = y2 + h2 + 26;
  const band = (W - m.l - m.r) / span, X = d => m.l + band * (dayDiff(from, d) + .5);
  const vals = pts.map(x => x[1]);
  if (rg === "goal") vals.push(target, Math.min(fv, target * 1.15));
  if (!vals.length) vals.push(v);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 10) hi = lo + 10;
  const tk = ticks(lo, hi, small ? 3 : 4);
  lo = tk[0]; hi = tk[tk.length - 1];
  const Y = y => m.t + h1 * (1 - (y - lo) / (hi - lo)), base = y2 + h2;
  const line = t => (LANG === "zh" ? t.hi : t.lo), lvls = TIERS.filter(t => line(t) > lo && line(t) <= hi);   // where a level begins (English), or is finished (HSK)
  // days: one bar each; when the bars get too thin, one bar a week with the average per day
  const every = band < 2.6 ? 7 : 1, bars = [];
  for (let d = from; d <= T; d = addDays(d, every)) {
    const ds = Array.from({length: every}, (_, i) => addDays(d, i)).filter(x => x <= T);
    bars.push({d, x: X(d) - band / 2, w: band * ds.length, n: ds.reduce((a, x) => a + (S.days[x] || 0), 0) / ds.length});
  }
  const top2 = Math.max(dgoal * 1.12, ...bars.map(b => b.n)), Y2 = n => base - h2 * n / top2;
  // dates under the chart: days, weeks or the first of each month
  const xt = [];
  if (span > 75) { for (let i = 0; i < span; i++) { const d = addDays(from, i); if (d.slice(8) === "01") xt.push(d); } }
  else { const step = Math.max(1, Math.ceil(span / (small ? 4 : 7))); for (let i = span - 1; i >= 0; i -= step) xt.push(addDays(from, i)); }
  const skip = Math.ceil(xt.length / (small ? 5 : 9));
  const mon = d => (span > 75 ? MONTHS[+d.slice(5, 7) - 1] : fmtDay(d));
  const path = pts.map((x, i) => (i ? "L" : "M") + X(x[0]).toFixed(1) + " " + Y(x[1]).toFixed(1)).join(" ");
  const xT = X(T), yT = Y(v), ahead = rg === "goal" && v < target;
  const run = d => 104 * d / Math.max(1, X(to) - xT);   // how much a line falls over the width of the label
  const over = Y(fv) - 14, clear = over - 14 > Y(target) + run(yT - Y(target)) + 4;
  const labelY = clear ? over : Math.min(Y(fv) + run(yT - Y(fv)) + 18, m.t + h1 - 6);
  const col = b => { const w = Math.max(1.5, Math.min(24, b.w - (b.w > 5 ? 2 : .8))), x = b.x + (b.w - w) / 2, y = Y2(b.n), r = Math.min(3, w / 2, base - y);
    return `<path class="col${b.n < dgoal ? " off" : ""}" d="M${x.toFixed(1)} ${base}V${(y + r).toFixed(1)}q0 ${-r} ${r} ${-r}h${(w - 2 * r).toFixed(1)}q${r} 0 ${r} ${r}V${base}Z"/>`; };
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Vocabulary size and words seen per day, ${fmtDate(from)} to ${fmtDate(to)}. Now ${num(v)} words.">
    ${tk.map(t => `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${m.l - 9}" y="${Y(t) + 5}" text-anchor="end">${num(t)}</text>`).join("")}
    ${lvls.map(t => `<line class="lvl" x1="${m.l}" x2="${W - m.r}" y1="${Y(line(t))}" y2="${Y(line(t))}"/><text x="${W - m.r + 8}" y="${Y(line(t)) + 5}">${t.name}</text>`).join("")}
    ${pts.length > 1 ? `<path class="area" d="${path} L${xT.toFixed(1)} ${m.t + h1} L${X(pts[0][0]).toFixed(1)} ${m.t + h1} Z"/>` : ""}
    ${ahead ? `<line class="need" x1="${xT}" y1="${yT}" x2="${X(to)}" y2="${Y(target)}"/>
      ${p > 0 ? `<line class="fore ${fv >= target ? "good" : "late"}" x1="${xT}" y1="${yT}" x2="${fv <= hi ? X(to) : xT + (X(to) - xT) * (hi - v) / (fv - v)}" y2="${Y(Math.min(fv, hi))}"/>` : ""}
      <circle class="aim" cx="${X(to)}" cy="${Y(target)}" r="5"/>
      <text class="strong" x="${X(to) - 12}" y="${Y(target) - 9}" text-anchor="end">goal ${num(target)}</text>
      ${p > 0 && fv < target ? `<text x="${X(to)}" y="${labelY}" text-anchor="end">${num(fv)} at this pace</text>` : ""}` : ""}
    ${pts.length > 1 ? `<path class="line" pathLength="1" d="${path}"/>` : ""}
    <circle class="dot" cx="${xT}" cy="${yT}" r="5.500"/>
    <text class="strong" x="${xT - (rg === "goal" ? 8 : 0)}" y="${yT - 13}" text-anchor="end">${num(v)}</text>
    <text x="${m.l}" y="${y2 - 12}">Words seen a day${every > 1 ? ", weekly average" : ""}</text>
    ${bars.filter(b => b.n).map(col).join("")}
    <line class="need" x1="${m.l}" x2="${W - m.r}" y1="${Y2(dgoal)}" y2="${Y2(dgoal)}"/><text x="${W - m.r + 8}" y="${Y2(dgoal) + 5}">${num(dgoal)}</text>
    <line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${base}" y2="${base}"/>
    ${xt.filter((_, i) => i % skip === 0).map(d => `<text x="${X(d)}" y="${H - 7}" text-anchor="middle">${mon(d)}</text>`).join("")}
    <line class="axis" id="gx" y1="${m.t}" y2="${base}" hidden/><circle class="dot" id="gd" r="5" hidden/>
    <rect x="${m.l}" y="0" width="${W - m.l - m.r}" height="${H}" fill="transparent" id="ghit"/></svg>
    <details class="tbl"><summary>Table</summary><div class="scroll"><table><tr><th>Day</th><th>Words you know</th><th>Seen that day</th></tr>
      ${Array.from({length: dayDiff(from, T) + 1}, (_, i) => addDays(T, -i)).map(d => { const x = log.find(y => y[0] === d); return x || S.days[d] ? `<tr><td>${fmtDate(d)}</td><td>${x ? num(x[1]) : "–"}</td><td>${num(S.days[d] || 0)}</td></tr>` : ""; }).join("")}</table></div></details>`;
  const svg = el.querySelector("svg"), gx = $("#gx"), gd = $("#gd");
  const off = () => { gx.setAttribute("hidden", ""); gd.setAttribute("hidden", ""); untip(); };
  $("#ghit").addEventListener("pointermove", ev => {
    const bx = svg.getBoundingClientRect(), i = Math.floor(((ev.clientX - bx.left) * W / bx.width - m.l) / band);
    const d = addDays(from, Math.max(0, Math.min(span - 1, i))), n = dayDiff(T, d);
    gx.removeAttribute("hidden"); gx.setAttribute("x1", X(d)); gx.setAttribute("x2", X(d));
    let at = null, html = "";
    if (n > 0) {
      at = v + (target - v) * n / left;
      html = `<b>${num(at)} words needed</b><br>${num(v + Math.max(0, p) * n)} at this pace<br>${fmtDate(d)}`;
    } else {
      const x = log.filter(y => y[0] <= d).pop(), s = S.days[d] || 0;
      if (x) at = x[1];
      html = `${x ? `<b>${num(x[1])} words</b><br>` : ""}${num(s)} seen${s >= dgoal ? ", goal reached" : ""}<br>${fmtDate(d)}`;
    }
    if (at !== null && at >= lo && at <= hi) { gd.removeAttribute("hidden"); gd.setAttribute("cx", X(d)); gd.setAttribute("cy", Y(at)); } else gd.setAttribute("hidden", "");
    tip(html, ev.clientX, ev.clientY);
  });
  $("#ghit").addEventListener("pointerleave", off);
}

// ---------- the map: every word is one square, and the ink spreads from the left ----------
let MAP = {hot: new Set(), order: [], shown: 0, cells: {}};
function mapHtml(st, hotName) {
  const sum = k => HAVE.reduce((a, l) => a + st.lv[l][k], 0);
  return `<div class="legend"><span><i class="k-m"></i>Mastered or known<b>${num(sum("m"))}</b></span><span><i class="k-l"></i>Learning<b>${num(sum("l"))}</b></span>
      <span><i class="k-s"></i>Seen, not learned<b>${num(sum("s"))}</b></span><span><i class="k-n"></i>Not yet<b>${num(sum("n"))}</b></span>${hotName ? `<span><i class="k-h"></i>${hotName}</span>` : ""}</div>
    <div id="map">${HAVE.map(l => { const x = st.lv[l]; return `<div class="mrow"><button class="mlv" data-act="level" data-lv="${l}" title="Show the HSK ${l} words"><b>${lvName(l)}</b><span>${num(x.m + x.l)} of ${num(x.t)}</span></button>
      <div class="mbox"><canvas data-lv="${l}" role="img" aria-label="${lvName(l)}: ${num(x.m)} mastered or known, ${num(x.l)} learning, ${num(x.s)} seen, ${num(x.n)} not yet"></canvas><i hidden></i></div></div>`; }).join("")}</div>`;
}
function startMap(hot, play) {
  const rank = e => { const r = R(e.k); return r[0] === 5 ? 0 : r[0] ? 5 - r[0] : r[2] > 0 ? 5 : 6; };
  MAP = {hot, order: [...hot], shown: hot.size, cells: {}};
  HAVE.forEach(l => { MAP.cells[l] = WORDS.filter(e => e.lv === l && (!(e.fl & 8) || R(e.k)[0])).map(e => [rank(e), e]).sort((a, b) => a[0] - b[0] || a[1].i - b[1].i).map(x => x[1]); });
  if (!play || CALM.matches || !hot.size) return drawMap();
  // the words of this drill light up one after another, once the map is on the screen
  const mine = MAP, dur = Math.min(1600, 400 + hot.size * 14);
  let t0 = 0;
  mine.shown = 0; drawMap();
  const step = t => {
    if (MAP !== mine || !$("#map")) return;
    t0 = t0 || t + 200;
    const n = Math.round(Math.max(0, Math.min(1, (t - t0) / dur)) * hot.size);
    if (n !== mine.shown) { mine.shown = n; drawMap(); }
    if (n < hot.size) requestAnimationFrame(step);
  };
  new IntersectionObserver((es, ob) => { if (es.some(x => x.isIntersecting)) { ob.disconnect(); requestAnimationFrame(step); } }, {rootMargin: "0px 0px -140px 0px"}).observe($("#map"));
}
function drawMap() {
  if (!$("#map")) return;
  const C = {known: ink("--mast"), mastered: ink("--mast"), learning: ink("--learn"), seen: ink("--seen"), "new": ink("--blank")}, hotC = ink("--hot");
  const lit = new Set(MAP.order.slice(0, MAP.shown)), dpr = Math.min(3, window.devicePixelRatio || 1);
  document.querySelectorAll("#map canvas").forEach(cv => {
    const W = cv.clientWidth, cells = MAP.cells[cv.dataset.lv], n = cells.length, size = W < 500 ? 6 : 8;
    const rows = Math.max(1, Math.ceil(n / Math.floor(W / size))), cols = Math.ceil(n / rows), pw = W / cols;
    cv.height = rows * size * dpr; cv.width = W * dpr; cv.style.height = rows * size + "px";
    cv._g = {rows, pw, size};
    const g = cv.getContext("2d");
    g.scale(dpr, dpr);
    cells.forEach((e, i) => {
      g.fillStyle = lit.has(e.k) ? hotC : C[status(e)];
      g.fillRect(Math.floor(i / rows) * pw, (i % rows) * size, pw - 1.5, size - 1.5);
    });
  });
}
function mapAt(ev) {
  const cv = ev.target.closest && ev.target.closest("#map canvas");
  if (!cv || !cv._g) return null;
  const b = cv.getBoundingClientRect(), {rows, pw, size} = cv._g;
  const c = Math.floor((ev.clientX - b.left) / pw), r = Math.floor((ev.clientY - b.top) / size), e = r >= 0 && r < rows ? MAP.cells[cv.dataset.lv][c * rows + r] : null;
  return e ? {e, c, r, cv} : null;
}
function mapOff() { document.querySelectorAll("#map .mbox i").forEach(i => { i.hidden = true; }); }
$("#view").addEventListener("pointermove", ev => {
  if (!ev.target.closest("#map")) return;
  const h = mapAt(ev);
  mapOff();
  if (!h) return untip();
  const i = h.cv.nextElementSibling, {pw, size} = h.cv._g;
  i.hidden = false;
  i.style.cssText = `left:${h.c * pw - 3}px;top:${h.r * size - 3}px;width:${pw + 4.5}px;height:${size + 4.5}px`;
  tip(`<span class="w" ${TL}>${esc(h.e.w)}</span> ${LANG === "zh" ? esc(h.e.p) + "<br>" : ""}${esc(h.e.m)}<br>${statusText(h.e)}`, ev.clientX, ev.clientY);
});
$("#view").addEventListener("pointerout", ev => { if (ev.target.matches("#map canvas")) { mapOff(); untip(); } });

function place(n) {  // mark the first n levels as already known
  const T = today();
  let c = 0;
  WORDS.forEach(e => { if (!(e.fl & 8) && e.lv && LEVELS.indexOf(e.lv) < n && R(e.k)[0] === 0) { const r = M(e.k); r[0] = 5; r[1] = T; r[4] = "skip"; c++; } });
  logV(); save(true);
  toast(`${num(c)} words marked as known.`);
  render();
}
function resume(r) { started = true; opened = false; speakFirst = true; go(r || "drill"); }
function begin() { if (startDrill(S.set.n || 30)) resume(); }

// ====================================================================================================
// Drill — one card at a time, or the list (the same keys as the vocab drill page). D() is the drill on the screen: words, or the Grammar page
// ====================================================================================================
const HELP = "Space show answer · Enter / R hear word · H hear example · N copy word · M copy example · J don't know · K know · L master · ← back · → next";
const GRAMMAR_HELP = "Space show answer · Enter / R hear sentence · N copy sentence · J don't know · K know · L master · ← back · → next";
const LIST_HELP = `Tick the words you know (left box). Tick "master" only for words you know perfectly. On JA → ${CODE} cards, tick only if you recalled the ${TONGUE} word. A word without a tick counts as one you don't know. Tap a card to hear the word, or the example to hear the sentence. Then press Finish.`;
let started = false, opened = false, shownAll = false, noteTimer = null, armed = 0, speakFirst = false;
const D = () => S[box];
const dItems = () => D().items.map((it, i) => Object.assign({n: i + 1, r: it.r, y: it.y}, BY[it.k], {idx: i}));
const nKnow = () => D().marks.filter(x => x === 1).length, nMast = () => D().marks.filter(x => x === 2).length, nNo = () => D().marks.filter(x => x === 0).length;
const tally = () => `<b>${nKnow() + nMast()}</b> known${nMast() ? `, <b>${nMast()}</b> of them mastered` : ""}`;
function renderDrill() {
  const items = dItems(), N = items.length, nRec = items.filter(x => x.r).length, mode = listMode() ? "list" : "card";
  $("#view").innerHTML = `<div class="dhead">
      <h1>${box === "gcur" ? `${N} sentence${N !== 1 ? "s" : ""}${LANG === "zh" ? ", English to Chinese" : ""}` : `${N} word${N !== 1 ? "s" : ""}${nRec ? `, ${nRec} from Japanese` : ""}`}</h1>
      <span class="tally" id="count"></span>
      ${box === "gcur" ? "" : `<button id="mode">${mode === "card" ? "List view" : "Card view"}</button>`}
      ${mode === "list" ? `<button id="toggle">${shownAll ? "Hide all answers" : "Show all answers"}</button>` : ""}
    </div>
    ${mode === "card" ? `<section id="card"><div id="ticks"></div><div class="cline"><span class="msg" aria-live="polite"></span><span class="pos"></span></div>
      <div class="stagebox"><div class="ringcard">${RING}<div id="slot"></div></div></div><div class="keys"></div></section>` : `<div id="list">${items.map(listItem).join("")}</div>`}`;
  $("#out").textContent = box === "gcur" ? GRAMMAR_HELP : mode === "card" ? HELP : LIST_HELP;
  $("#top").hidden = mode === "card";
  $("#finish").textContent = "Finish & save";
  armed = 0;
  if (mode === "card") renderCard(); else refreshList();
  const it = D().items[D().i];
  if (speakFirst && mode === "card" && started && it && !it.r) say(wordClip(BY[it.k]));
  if (mode === "card") warmCards();
  speakFirst = false;
}
function listItem(x) {
  const mk = S.cur.marks[x.idx];
  const checks = `<div class="checks"><input type="checkbox" ${mk ? "checked" : ""} aria-label="know ${x.n}"><input type="checkbox" class="mast" ${mk === 2 ? "checked" : ""} aria-label="mastered ${x.n}" title="Fully mastered"><span class="mlabel">master</span></div>`;
/*@en*/
  const src = x.src ? `<div class="src">(${esc(x.src)})</div>` : "", ej = x.ej ? `<div class="ej">${esc(x.ej)}</div>` : "";
/*@zh*/
  const word = `<span class="word" ${TL}>${esc(x.w)}</span><button class="say" title="Listen">${SPK}</button><span class="pron">${esc(x.p)}</span>`;
  const ex = `<div class="ex"><span ${TL}>${exHtml(x)}</span> <button class="say" title="Listen">${SPK}</button></div>${pyHtml(x)}<div class="ej" lang="ja">${esc(x.ej)}</div>`;
/*@end*/
  return x.r ? `
  <div class="item recall${shownAll ? " open" : ""}" data-i="${x.idx}">${checks}
    <div>
/*@en*/
      <div class="head"><span class="num">${x.n}</span><span class="jaen">JA → EN</span><span class="ja">${askHtml(x)}</span>
        <span class="mean${shownAll ? "" : " hidden"}"><span>${esc(x.w)}</span></span></div>
      <div class="q ex">${x.b ? gaps(x.b) : "Hint: " + gaps(hint(x.w))}</div>
      <div class="ans2">
        <div class="head"><span class="word">${esc(x.w)}</span><button class="say" title="Listen">${SPK}</button><span class="pron">${esc(x.p)}</span></div>
        <div class="ex">${exHtml(x)} <button class="say" title="Listen">${SPK}</button></div>${ej}
      </div>${relHtml(x)}${src}
/*@zh*/
      <div class="head"><span class="num">${x.n}</span><span class="jaen">JA → ZH</span><span class="ja" lang="ja">${askHtml(x)}</span>
        <span class="mean${shownAll ? "" : " hidden"}"><span ${TL}>${esc(x.w)}</span></span></div>
      <div class="q">${covered(x)}</div>
      <div class="ans2"><div class="head">${word}</div>${ex}</div>${noteHtml(x)}${relHtml(x)}
/*@end*/
    </div>
  </div>` : `
  <div class="item${shownAll ? " open" : ""}" data-i="${x.idx}">${checks}
    <div>
/*@en*/
      <div class="head"><span class="num">${x.n}</span><span class="word">${esc(x.w)}</span><button class="say" title="Listen">${SPK}</button><span class="pron">${esc(x.p)}</span>
        <span class="mean${shownAll ? "" : " hidden"}"><span>${esc(x.m)}</span></span></div>
      <div class="ex">${exHtml(x)} <button class="say" title="Listen">${SPK}</button></div>${ej}${relHtml(x)}${src}
/*@zh*/
      <div class="head"><span class="num">${x.n}</span>${word}
        <span class="mean${shownAll ? "" : " hidden"}"><span lang="ja">${esc(x.m)}</span></span></div>
      ${ex}${noteHtml(x)}${relHtml(x)}
/*@end*/
    </div>
  </div>`;
}
function refreshList() {
  document.querySelectorAll("#list .item").forEach(d => {
    const mk = S.cur.marks[+d.dataset.i];
    d.classList.toggle("on", mk > 0); d.classList.toggle("mon", mk === 2);
  });
  const c = $("#count");
  if (c) c.innerHTML = tally();
}
// a long drill is cut into sets, so there is always an end in sight
const setSize = N => (N >= 60 ? 20 : N >= 20 ? 10 : N);
function ticksHtml(marks, at) {
  const N = marks.length, z = setSize(N);
  let h = "";
  for (let s = 0; s < N; s += z) {
    const part = marks.slice(s, s + z);
    h += `<span style="flex-grow:${part.length}">${part.map((k, j) => `<i class="${s + j === at ? "at" : k !== null && (k || s + j < at) ? "m" + k : ""}"></i>`).join("")}</span>`;
  }
  return `<div class="ticks" aria-hidden="true">${h}</div>`;
}
const WHY = {due: "review", again: "seen before", "new": "new", practice: "practice"};
/*@en*/
const cueParts = cue => cue.split(/…|-ing/).map(x => x.replace(/^[ ,?]+|[ ,?]+$/g, "")).filter(Boolean);
function cueHtml(e) {   // the sentence, with the words to use in bold
  let h = "", p = 0;
  for (const x of cueParts(e.cue)) {
    const i = e.w.toLowerCase().indexOf(x.toLowerCase(), p);
    if (i >= 0) { h += `${esc(e.w.slice(p, i))}<b>${esc(e.w.slice(i, i + x.length))}</b>`; p = i + x.length; }
  }
  return h + esc(e.w.slice(p));
/*@zh*/
function cardHtml(x) {
  const st = R(x.k)[0], why = `<span>${WHY[x.y] || ""}${st >= 1 && st <= 4 ? `, stage ${st} of 4` : st === 5 ? ", mastered" : ""}</span>`;
  const word = `<div class="cword${wsize(x.w)}" data-act="word" ${TL}>${esc(x.w)}${SPK}</div><div class="cpron">${esc(x.p)}</div>`;
  if (x.g) return `<div class="cmeta">${why}<span class="jaen">EN → ZH</span></div><div class="cen">${esc(x.en)}</div>${st < 2 ? patHtml(x.g) : ""}
      <div class="ans"><div class="in">${word}<div class="cej" lang="ja">${esc(x.m)}</div>${st < 2 ? "" : patHtml(x.g)}<div class="cnote" lang="ja">${esc(x.g.note)}</div></div>
      <div class="sheet" data-act="show">Say it in Chinese, then look <kbd>Space</kbd></div></div>`;
  const meta = `<div class="cmeta"><span class="lv">${lvName(x.lv)}</span>${why}${x.r ? '<span class="jaen">JA → ZH</span>' : ""}</div>`;
  const ex = `<div class="cex" data-act="ex" ${TL}>${spkEnd(exHtml(x))}</div>`, tr = `${pyHtml(x)}<div class="cej" lang="ja">${esc(x.ej)}</div>`;
  return x.r ? `${meta}<div class="cja" lang="ja">${askHtml(x)}</div>${covered(x)}
      <div class="ans"><div class="in">${word}${ex}${tr}${noteHtml(x)}${relHtml(x)}</div><div class="sheet" data-act="show">Say the Chinese word, then look <kbd>Space</kbd></div></div>`
    : `${meta}${word}${ex}
      <div class="ans"><div class="in"><div class="cmean" lang="ja">${esc(x.m)}</div>${tr}${noteHtml(x)}${relHtml(x)}</div><div class="sheet" data-act="show">Show the meaning <kbd>Space</kbd></div></div>`;
/*@end*/
}
/*@en*/
function fixHtml(e) {   // [the mistake with the wrong words struck out, the right sentence with the new words in bold]
  const a = e.u.split(" "), b = e.w.split(" "), eq = (i, j) => a[i].toLowerCase() === b[j].toLowerCase();
  const L = Array.from({length: a.length + 1}, () => new Array(b.length + 1).fill(0));   // the longest run of words both have
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = eq(i, j) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const A = [], B = [];
  for (let i = 0, j = 0; i < a.length || j < b.length;) {
    if (i < a.length && j < b.length && eq(i, j)) { A.push([a[i++], 0]); B.push([b[j++], 0]); }
    else if (j >= b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) A.push([a[i++], 1]);
    else B.push([b[j++], 1]);
  }
  const html = (ws, t) => ws.map(([w, on], i) => (on && !(i && ws[i - 1][1]) ? `<${t}>` : "") + esc(w) + (on && !(ws[i + 1] && ws[i + 1][1]) ? `</${t}>` : "")).join(" ");
  return [html(A, "s"), html(B, "b")];
}
const spkEnd = h => { const i = h.lastIndexOf(" "), end = h.slice(i + 1); return i < 0 || end.split("<b>").length !== end.split("</b>").length ? h + "\u00a0" + SPK : `${h.slice(0, i + 1)}<span class="nw">${end}\u00a0${SPK}</span>`; };
const cueGaps = cue => cue.split(/(-ing)/).map(x => (x === "-ing" ? x : gaps(hint(x)))).join("");
function gcardHtml(x) {   // from stage 2 the help on the front goes away: only the first letters stay, and a mistake is not shown again before the answer
  const st = R(x.k)[0], easy = st < 2, row = (name, h, c) => `<div class="cpat${c ? " " + c : ""}"><small>${name}</small>${h}</div>`, fix = x.fix ? fixHtml(x) : null;
  const front = x.fix ? (easy ? row("Fix this", esc(x.u)) : "") : (easy ? row("Instead of", esc(x.u), "old") : "") + row("Use", easy ? esc(x.cue) : cueGaps(x.cue), "use");
  const back = x.fix ? row("Not", fix[0], "old") : easy ? "" : row("Instead of", esc(x.u), "old");
  const notes = (x.fix ? [x.g.note, x.note] : [x.note || x.g.note]).filter(Boolean);
  return `<div class="cmeta"><span>${WHY[x.y] || ""}${st >= 1 && st <= 4 ? `, stage ${st} of 4` : st === 5 ? ", mastered" : ""}</span><span class="jaen">${x.fix ? "Easy to get wrong" : "Another way to say it"}</span></div>
    <div class="cja" lang="ja">${esc(x.m)}</div>${front}
    <div class="ans"><div class="in"><div class="cword" data-act="word">${spkEnd(x.fix ? fix[1] : cueHtml(x))}</div>${back}${notes.map(n => `<div class="cnote" lang="ja">${esc(n)}</div>`).join("")}</div>
    <div class="sheet" data-act="show">${x.fix && easy ? "Say it correctly" : "Say it in English"}, then look <kbd>Space</kbd></div></div>`;
}
function cardHtml(x) {
  if (x.g) return gcardHtml(x);
  const st = R(x.k)[0], src = x.src ? `<div class="src">(${esc(x.src)})</div>` : "";
  const meta = `<div class="cmeta">${x.lv ? `<span class="lv">${x.lv}</span>` : ""}<span>${WHY[x.y] || ""}${st >= 1 && st <= 4 ? `, stage ${st} of 4` : st === 5 ? ", mastered" : ""}</span>${x.r ? '<span class="jaen">JA → EN</span>' : ""}</div>`;
  const word = `<div class="cword${wsize(x.w)}" data-act="word">${esc(x.w)}${SPK}</div><div class="cpron">${esc(x.p)}</div>`;
  const ex = `<div class="cex" data-act="ex">${exSpk(x)}</div>`, ej = x.ej ? `<div class="cej">${esc(x.ej)}</div>` : "";
  return x.r ? `${meta}<div class="cja">${askHtml(x)}</div><div class="cex">${x.b ? gaps(x.b) : "Hint: " + gaps(hint(x.w))}</div>
      <div class="ans"><div class="in">${word}${ex}${ej}${relHtml(x)}${src}</div><div class="sheet" data-act="show">Say the English word, then look <kbd>Space</kbd></div></div>`
    : `${meta}${word}${ex}${src}
      <div class="ans"><div class="in"><div class="cmean">${esc(x.m)}</div>${ej}${relHtml(x)}</div><div class="sheet" data-act="show">Show the meaning <kbd>Space</kbd></div></div>`;
}
/*@zh*/
const patHtml = g => `<div class="cpat"><small>Pattern</small><span ${TL}>${esc(g.zh)}</span><i>${esc(g.py)}</i></div>`;
/*@end*/
function turnOver(old, slot, turn) {   // the old card turns over on the ring
  if (CALM.matches || !speed("turnMs")) return;
  old.classList.remove("back");
  old.classList.add("ghost");
  if (turn !== "next") old.classList.add("g" + turn);
  old.querySelectorAll("[data-act]").forEach(b => b.removeAttribute("data-act"));
  old.addEventListener("animationend", ev => { if (ev.target === old) old.remove(); });
  slot.appendChild(old);
}
function renderCard(turn) {   // turn: 0 / 1 / 2 = the old card leaves with this mark · "next" · "back"
  const cur = D(), N = cur.items.length, slot = $("#slot"), gram = box === "gcur";
  if (!slot) return;
  const z = setSize(N), at = Math.min(cur.i, N), sets = Math.ceil(N / z);
  $("#count").innerHTML = tally();
  $("#ticks").innerHTML = ticksHtml(cur.marks, started ? at : -1);
  $("#card .pos").textContent = at >= N ? "All cards done" : sets > 1 ? `Card ${at + 1} of ${N}, set ${Math.floor(at / z) + 1} of ${sets}` : `Card ${at + 1} of ${N}`;
  const old = slot.querySelector(".wcard:not(.ghost)");
  let body, keys = "", mk = 0;
  if (!started) {
    const again = cur.i > 0 && cur.i < N;
    body = `<div class="say1"><div class="bigt">${again ? "Continue from card " + (cur.i + 1) : `${N} ${gram ? "sentence" : "word"}${N !== 1 ? "s" : ""}`}</div>
      <p>${gram ? `Say the sentence aloud in ${TONGUE}, then slide the red sheet away to hear it.` : "The word is read aloud on each card. Say the meaning to yourself, then slide the red sheet away."}</p></div>
      <div class="say1 legendk"><kbd>Space</kbd><span>show the answer</span><kbd>J</kbd><span>don't know</span><kbd>K</kbd><span>know</span><kbd>L</kbd><span>master</span><kbd>Enter</kbd><span>${gram ? "hear the sentence" : "hear the word, <kbd>H</kbd> the example"}</span></div>`;
    keys = `<button class="primary" data-act="go">Start <kbd>Space</kbd></button>`;
  } else if (at >= N) {
    const nSkip = N - nKnow() - nMast() - nNo();
    body =`<div class="say1"><div class="bigt">That was the last card</div>
      <dl><div><dt>Know</dt><dd>${nKnow()}</dd></div><div><dt>Master</dt><dd>${nMast()}</dd></div><div><dt>Don't know</dt><dd>${nNo()}</dd></div>${nSkip ? `<div><dt>No answer</dt><dd>${nSkip}</dd></div>` : ""}</dl></div>`;
    keys = `<button data-act="back" title="Back">◀ <kbd>←</kbd></button><button class="primary" data-act="save">Save results <kbd>Enter</kbd></button>`;
  } else {
    mk = cur.marks[cur.i];
    body = cardHtml(dItems()[cur.i]);
    keys = `<button data-act="back" title="Back">◀ <kbd>←</kbd></button>
      <button data-act="no">Don't know <kbd>J</kbd></button>
      <button class="k-know${mk === 1 ? " on" : ""}" data-act="know">Know <kbd>K</kbd></button>
      <button class="k-mast${mk === 2 ? " on" : ""}" data-act="master">Master <kbd>L</kbd></button>`;
  }
  slot.innerHTML = `<div class="wcard${gram ? " gcard" : ""}${opened ? " open" : ""}${turn === "back" ? " back" : ""}" style="--stack:${stack(N - at - 1)}">${body}</div>`;
  if (old && turn !== undefined && turn !== "back") turnOver(old, slot, turn);
  $("#card .keys").innerHTML = keys;
}
function note(msg, ms) {
  const n = $("#card .msg");
  if (!n) return;
  n.textContent = msg;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => { n.textContent = ""; }, ms || 1800);
}
function goCard(i, turn) {
  const cur = D(), N = cur.items.length;
  cur.i = Math.max(0, Math.min(N, i));
  opened = false;
  save();
  renderCard(turn);
  window.scrollTo({top: 0});
  if (cur.i < N && !cur.items[cur.i].r) say(wordClip(BY[cur.items[cur.i].k]));   // JA → EN cards stay silent until the answer is shown
  warmCards();
}
function warmCards() {   // this card and the next one
  for (const it of D().items.slice(D().i, D().i + 2)) { warm(wordClip(BY[it.k])); warm(exClip(BY[it.k])); }
}
function reveal() {
  const cur = D();
  if (opened || cur.i >= cur.items.length) return;
  opened = true;
  $("#slot .wcard:not(.ghost)").classList.add("open");
  if (cur.items[cur.i].r) say(wordClip(BY[cur.items[cur.i].k]));
}
function cardText(what, fn) {
  const cur = D();
  if (cur.i >= cur.items.length) return;
  const it = cur.items[cur.i], e = BY[it.k];
  if (it.r && !opened) return note("Show the answer first (Space)");
  fn((what === "ex" ? exClip : wordClip)(e));
}
function mark(kind) {
  const cur = D(), N = cur.items.length, z = setSize(N);
  cur.marks[cur.i] = kind;
  goCard(cur.i + 1, kind);
  if (cur.i % z === 0 && cur.i < N) {
    const got = cur.marks.slice(cur.i - z, cur.i).filter(Boolean).length;
    note(`Set ${cur.i / z} done. You knew ${got} of ${z}.`, 4000);
  }
}
function finishDrill() {
  if (!D()) return;   // already saved: the next page is not drawn yet
  started = false;
  if (box === "gcur") { commitGrammar(); showLast = true; go("grammar"); } else { commit(); fresh = true; go("report"); }
  if (syncOn()) syncSoon(0);
}
function act(a) {
  if (!D()) return;
  const cur = D(), N = cur.items.length;
  if (a === "go") { started = true; return goCard(cur.i); }
  if (a === "save") return finishDrill();
  if (a === "back") return goCard(cur.i - 1, cur.i > 0 ? "back" : undefined);
  if (a === "next") return goCard(cur.i + 1, "next");
  if (cur.i >= N) return;
  if (a === "show") return reveal();
  if (a === "no") return opened ? mark(0) : reveal();   // show the answer first, then move on
  if (a === "know") return mark(1);
  if (a === "master") return mark(2);
  if (a === "word" || a === "ex") return cardText(a, say);
  if (a === "cpword" || a === "cpex") return cardText(a === "cpex" ? "ex" : "word", async ([t]) => note((await copy(t)) ? "Copied: " + t : "Copy failed"));
}
$("#finish").addEventListener("click", ev => {
  ev.currentTarget.blur();
  if (!drilling() || !D()) return;
  const left = D().items.length - D().i;
  if (!listMode() && left > 0 && Date.now() - armed > 4000) {
    armed = Date.now();
    $("#finish").textContent = `${left} card${left !== 1 ? "s" : ""} left — press again to save`;
    setTimeout(() => { if (drilling()) $("#finish").textContent = "Finish & save"; }, 4000);
    return;
  }
  finishDrill();
});
$("#top").addEventListener("click", () => window.scrollTo({top: 0, behavior: "smooth"}));

// ====================================================================================================
// Report
// ====================================================================================================
let fresh = false;   // true right after a drill: the number counts up and the map lights up once
function renderReport() {
  const L = S.last, T = today(), st = stats(), goal = S.set.goal || 180, play = fresh && showPlays();
  // records saved before this version have only the words, not the marks
  const byWord = w => WORDS.find(e => e.w === w), old = (ws, m) => ws.map(byWord).filter(Boolean).map(e => [e.k, m, 0, 0]);
  const rows = (L.rows || old(L.words, 1).concat(old(L.mwords, 2), old(L.missed, 0))).filter(r => BY[r[0]]);
  const got = rows.filter(r => r[1] === 1), mas = rows.filter(r => r[1] === 2), not = rows.filter(r => !r[1]);
  const v1 = isCount(L.v) ? L.v : st.v, v0 = isCount(L.v0) ? L.v0 : v1, up = v1 - v0;
  const move = r => (!r[3] ? "" : r[2] === 5 ? (r[3] === 5 ? "still mastered" : `mastered → stage ${r[3]}`) : r[3] === 5 ? "mastered"
    : r[2] === r[3] ? `stage ${r[3]}` : r[2] >= 1 ? `stage ${r[2]} → ${r[3]}` : "new");
  const idx = rs => (rs.length ? `<div class="idx">${rs.map(r => `<button data-k="${esc(r[0])}"><b ${TL}>${esc(BY[r[0]].w)}</b>${LANG === "zh" ? `<em>${esc(BY[r[0]].p)}</em>` : ""}<span lang="ja">${esc(BY[r[0]].m)}</span><small>${move(r)}</small></button>`).join("")}</div>` : `<p class="sub">None this time.</p>`);
  // today so far, and what the goal asks of today
  const isToday = L.date === T, before = S.log.filter(x => x[0] < L.date).pop(), base = !isToday ? v0 : before ? before[1] : 0;
  const share = isToday && before && hasGoal() && base < S.set.target ? Math.max(1, Math.ceil((S.set.target - base) / (dayDiff(T, S.set.targetDate) + 1))) : 0;
  const g0 = v0 - base, g1 = v1 - base, rest = share - g1, sgn = x => (x < 0 ? "−" : "+") + num(Math.abs(x));
  const more = g1 > 0 && rest > 0 ? Math.max(5, Math.ceil(rest * st.seenToday / g1 / 5) * 5) : 0;
  const say = !share ? "" : rest > 0 ? `<b>${num(rest)} more</b> to reach today's share of your goal.${more && more <= 500 ? ` That is about ${more} more cards like these.` : ""}`
    : `Today's share of your goal is done${rest < 0 ? `, with <b>${num(-rest)} extra</b>` : ""}.`;
  const s0 = share ? goalStatus(v0, T) : null, s1 = share ? goalStatus(v1, T) : null, back = !!(s0 && s1 && !s0.ok && s1.ok);
  const sooner = s0 && s1 && s0.when && s1.when ? dayDiff(s1.when, s0.when) : 0;
  const reached = S.set.target > 0 && v0 < S.set.target && v1 >= S.set.target ? "Goal reached"
    : levelInfo(v1).i > levelInfo(v0).i ? `${LANG === "zh" ? TIERS[levelInfo(v1).i - 1].name : levelInfo(v1).name} reached` : "";
  const shareDone = share > 0 && g0 < share && g1 >= share;
  const top = Math.max(share, g1, 1) * (g1 > share ? 1.04 : 1), pc = x => Math.max(0, Math.min(100, x / top * 100)).toFixed(2) + "%";
  const first = S.log[0], [sinceT, sinceS] = first && first[0] < T ? [`${sgn(st.v - first[1])} words since ${fmtDate(first[0])}`, `You started at <b>${num(first[1])}</b> and you know <b>${num(st.v)}</b> now.`] : ["Vocabulary over time", ""];
  $("#view").innerHTML = `
    ${L.celebrate ? `<div class="cele">Daily goal reached: ${num(L.seen)} words seen today. Great work.</div>` : ""}
    <div class="lead rlead${play ? " wait" : ""}">
      <section class="peak">
        <div class="phead"><div class="count" id="cnt"></div>
          <div><p class="size">words you know, ${LANG === "zh" ? "working on" : "level"} <b id="lvn"></b></p>
          <p class="sub nums">${up > 0 ? `<i class="st k-h"></i><b>${sgn(up)}</b> in this drill. ` : ""}<span id="tonext"></span></p></div></div>
        <div class="pbox">${pyramidHtml(v0, 0)}${reached ? `<div class="seal later">${reached}</div>` : ""}</div>
      </section>
      <section class="today nums">
        <div class="tnum"><b id="tcnt"></b><span>words ${isToday ? "today" : `in the drill on ${fmtDay(L.date)}`}</span>${shareDone ? '<div class="seal small later">Done for today</div>' : ""}</div>
        ${share ? `<div class="share"><div class="bar"><i class="k-l" style="width:${pc(g0)}"></i><i class="k-h" id="sbar"></i></div>
          <div class="mark" style="left:${pc(share)}"><span>today's share: ${num(share)}</span></div></div>
          <p class="tsay later">${say}</p>${s1 ? `<div class="later">${paceHtml(s1, back)}${sooner > 0 ? `<p class="closer">This drill brought your goal <b>${spell(sooner)} closer</b>.</p>` : ""}</div>` : ""}` : ""}
        ${rows.length ? ticksHtml(rows.map(r => r[1]), Infinity) : ""}
        <div class="figs">
          <div><div class="val">${got.length}</div><div class="sub"><i class="st k-l"></i>know</div></div>
          <div><div class="val">${mas.length}</div><div class="sub"><i class="st k-m"></i>master</div></div>
          <div><div class="val">${not.length}</div><div class="sub"><i class="st k-s"></i>not yet</div></div>
        </div>
        <div class="sub seenline"><b>${num(st.seenToday)}</b> of ${goal} seen today</div>
        <div class="sub backlog">${backlogHtml(T)}</div>
        <div class="acts"><button class="primary big" data-act="start">Next drill, ${S.set.n} words</button><button class="big" data-act="home">Home</button>
          ${got.length + mas.length && showPlays() ? '<button class="plain" data-act="replay">Replay</button>' : ""}</div>
      </section>
    </div>
    <section class="block"><h2>Where these words sit among all ${num(st.total)}</h2>${mapHtml(st, "Learned in this drill")}</section>
    ${not.length ? `<section class="block"><h2>Not yet: ${not.length} word${not.length !== 1 ? "s" : ""} that will come back</h2>${idx(not)}</section>` : ""}
    ${mas.length ? `<section class="block"><h2>Mastered: ${mas.length}</h2>${idx(mas)}</section>` : ""}
    <section class="block"><h2>Learned: ${got.length}</h2>${idx(got)}</section>
    <section class="block"><div class="chead"><div><h2>${sinceT}</h2>${sinceS ? `<p class="sub nums">${sinceS}</p>` : ""}</div>
      <div class="switch" id="ranges" role="group" aria-label="Period">${rangeButtons()}</div></div>
      <div class="chart" id="growth"></div></section>`;
  const show = v => {   // everything that moves with the vocabulary size
    const li = levelInfo(v);
    $("#cnt").textContent = num(v); $("#lvn").textContent = li.name; $("#tcnt").textContent = sgn(v - base);
    headText(v, li.name);
    $("#tonext").innerHTML = li.hi === null || v >= li.hi ? "" : `<b>${num(li.hi - v)}</b> more to ${LANG === "zh" ? "finish it" : li.next}.`;
    if ($("#sbar")) { $("#sbar").style.left = pc(g0); $("#sbar").style.width = (parseFloat(pc(v - base)) - parseFloat(pc(g0))).toFixed(2) + "%"; }
    if (v !== v0) { const p = $("#pyr"); p.classList.add("still"); p.innerHTML = tiersHtml(v, Math.max(0, v - v0)); }
  };
  startPyramid(v1, T);
  drawGrowth();
  if (play) drawIn($("#growth"));
  startMap(new Set(got.concat(mas).map(r => r[0])), play);
  const lit = [...document.querySelectorAll(".rlead .ticks i")];
  const slips = play ? rows.map((r, i) => ({w: BY[r[0]].w, m: r[1], el: lit[i]})).filter(s => s.m) : [];
  if (!slips.length || up < 0) {
    fresh = false;
    $(".rlead").classList.remove("wait");
    return show(v1);
  }
  show(v0);
  pour(slips, v0, v1, show, (reached ? 2 : 0) + (shareDone ? 1 : 0) + (back ? 1 : 0) + (L.celebrate ? 1 : 0));
}

function drawIn(el) {   // the chart draws itself when it comes on the screen
  el.classList.add("hold");
  new IntersectionObserver((es, ob) => {
    if (!es.some(x => x.isIntersecting)) return;
    ob.disconnect(); el.classList.replace("hold", "draw");
    setTimeout(() => el.classList.remove("draw"), 1800);
  }, {rootMargin: "0px 0px -120px 0px"}).observe(el);
}

// ---------- the words of the drill fly into the pyramid one by one; each one lifts the ink a little ----------
function pour(slips, v0, v1, show, extra) {
  const cv = document.createElement("canvas"), g = cv.getContext("2d"), n = slips.length, dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.id = "fx"; cv.setAttribute("aria-hidden", "true"); $("#view").append(cv);
  const C = {}; ["--page", "--ink", "--line", "--mast", "--on-mast", "--hot", "--learn", "--seen"].forEach(k => { C[k] = ink(k); });
  const R1 = (a, b) => a + Math.random() * (b - a), PARTY = ["--hot", "--learn", "--mast", "--hot", "--seen"].map(k => C[k]);
  const slow = {fast: .5, slow: 1.7}[S.set.show] || 1, lead = 750 * Math.min(1, slow), spread = n === 1 ? 0 : Math.min(3200, 300 + n * 60) * slow;
  slips.forEach((s, i) => { s.t = lead + (n === 1 ? 0 : spread * i / (n - 1)); s.f = R1(850, 1100) * slow; s.r = R1(-.5, .5); s.jy = R1(-.34, .34); s.lift = R1(50, n > 60 ? 330 : 210); if (s.el) s.el.classList.add("dim"); });
  const bits = [];
  const bit = (x, y, vx, vy, size, life, c) => bits.push({x, y, vx, vy, size, life, age: 0, c, r: R1(0, 6), w: R1(-7, 7)});
  let W = 0, H = 0, t0 = 0, was = 0, down = 0, shown = 0, drawn = -1, level = levelInfo(v0).i, party = 0;
  const edge = v => {   // where the ink ends now, in the tier that is filling
    const tier = $("#pyr .now"), b = tier.getBoundingClientRect(), t = TIERS[levelInfo(v).i], d = parseFloat(tier.style.getPropertyValue("--d")) / 100;
    const f = tierPart(t, v);
    return {x: b.left + b.width * (d + f * (1 - 2 * d) + f) / 2, y: b.top + b.height / 2, h: b.height, slope: b.width * (d + f * (1 - 2 * d) - f) / b.height};
  };
  const burst = many => {
    const b = $("#pyr").getBoundingClientRect(), x = b.left + b.width / 2;
    for (let i = 0; i < many; i++) { const a = R1(-Math.PI * .92, -Math.PI * .08), s = R1(260, 860); bit(x + R1(-.18, .18) * b.width, b.top + 6, Math.cos(a) * s * .8, Math.sin(a) * s, R1(5, 11), R1(1.5, 2.7), PARTY[i % PARTY.length]); }
  };
  requestAnimationFrame(function step(now) {
    if (!cv.isConnected) return;
    t0 = t0 || now;
    const t = now - t0;
    if (t > 300) fresh = false;   // from here on the report counts as seen
    const dt = Math.min(.05, (now - (was || now)) / 1000);
    was = now;
    if (W !== innerWidth || H !== innerHeight) { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const v = v0 + (v1 - v0) * shown, e = edge(v);
    // word slips in the air
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 17px ${LANG === "zh" ? getComputedStyle(document.documentElement).getPropertyValue("--f-zh") : getComputedStyle($("#cnt")).fontFamily}`;
    for (const s of slips) {
      if (s.done || t < s.t) continue;
      if (!s.from) {
        const b = s.el && s.el.getBoundingClientRect(), p = $("#pyr").getBoundingClientRect();
        s.from = b && b.top > 0 && b.bottom < H ? {x: b.left + b.width / 2, y: b.top + b.height / 2} : {x: p.left + p.width * R1(.1, .9), y: -30};
        if (s.el) s.el.classList.remove("dim");
        s.tw = g.measureText(s.w).width + 20;
      }
      const p = Math.min(1, (t - s.t) / s.f), q = p * (.45 + .55 * p), ty = e.y + s.jy * e.h, tx = e.x - s.jy * e.h * e.slope;
      const cx = s.from.x + (tx - s.from.x) * .55, cy = Math.min(s.from.y, e.y) - (s.from.y < 0 ? -80 : s.lift);
      const x = (1 - q) * (1 - q) * s.from.x + 2 * q * (1 - q) * cx + q * q * tx, y = (1 - q) * (1 - q) * s.from.y + 2 * q * (1 - q) * cy + q * q * ty;
      if (p >= 1) {
        s.done = true; down++;
        for (let i = 0; i < (n > 60 ? 2 : 4); i++) bit(tx, ty, R1(-120, 120), R1(-300, -90), R1(3, 6), R1(.4, .75), C["--hot"]);
        continue;
      }
      const z = p < .16 ? .35 + p / .16 * .65 : p > .72 ? 1 - (p - .72) / .28 * .6 : 1;
      g.save(); g.translate(x, y); g.rotate(s.r * (1 - q)); g.scale(z, z);
      g.globalAlpha = .16; g.fillStyle = "#000"; g.fillRect(-s.tw / 2 + 2, -12, s.tw, 28);
      g.globalAlpha = 1; g.fillStyle = s.m === 2 ? C["--mast"] : C["--page"]; g.fillRect(-s.tw / 2, -14, s.tw, 28);
      g.strokeStyle = s.m === 2 ? C["--mast"] : C["--line"]; g.lineWidth = 1; g.strokeRect(-s.tw / 2 + .5, -13.5, s.tw - 1, 27);
      g.fillStyle = s.m === 2 ? C["--on-mast"] : C["--ink"]; g.fillText(s.w, 0, 1); g.restore();
    }
    // the ink follows the words that have landed
    shown = down === n && 1 - shown < .004 ? 1 : shown + (down / n - shown) * (1 - Math.exp(-dt / .11));
    if (Math.abs(shown - drawn) * Math.max(1, v1 - v0) > .04 || (shown === 1 && drawn !== 1)) { drawn = shown; show(v0 + (v1 - v0) * shown); }
    const lv = levelInfo(v0 + (v1 - v0) * shown).i;
    if (lv > level) { level = lv; burst(90); }
    if (shown === 1 && !party) { party = t; $(".rlead").classList.remove("wait"); burst(60 + extra * 60); }
    // squares: ink drops and confetti
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.age += dt; if (b.age > b.life) { bits.splice(i, 1); continue; }
      b.vy += 900 * dt; b.vx *= 1 - .9 * dt; if (b.vy > 330) b.vy = 330; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.w * dt;
      g.save(); g.globalAlpha = Math.min(1, (b.life - b.age) * 3); g.translate(b.x, b.y); g.rotate(b.r); g.scale(1, Math.abs(Math.cos(b.r * 1.7)) * .7 + .3); g.fillStyle = b.c; g.fillRect(-b.size / 2, -b.size / 2, b.size, b.size); g.restore();
    }
    if (party && !bits.length) return cv.remove();
    requestAnimationFrame(step);
  });
}

// ====================================================================================================
// Words — every word with its status
// ====================================================================================================
const WF = {q: "", st: "all", lv: "all", cat: "all", kind: "all", sort: "level"};
const ROW = () => (innerWidth <= 720 ? 60 : 52);
let rows = [];
const ST_NAMES = [["all", "All"], ["new", "Not yet"], ["seen", "Seen"], ["learning", "Learning"], ["due", "Due"], ["mastered", "Mastered"], ["known", "Known"]];
const opts = (list, cur) => list.map(o => `<option value="${o[0]}"${cur === o[0] ? " selected" : ""}>${o[1]}</option>`).join("");
function renderWords() {
  $("#view").innerHTML = `
/*@en*/
    <div class="wtools"><input type="search" id="wq" placeholder="Search English or Japanese" aria-label="Search English or Japanese" value="${esc(WF.q)}">
      <select id="wkind" aria-label="Kind">${opts([["all", "Words & phrases"], ["word", "Words"], ["phrasal", "Phrasal verbs"], ["phrase", "Phrases"]], WF.kind)}</select>
      <select id="wcat" aria-label="Topic">${opts([["all", "All topics"], ["daily", "Daily"], ["business", "Business"], ["listening", "Listening"]], WF.cat)}</select>
      <select id="wsort" aria-label="Sort">${opts([["level", "Sort: level"], ["az", "Sort: A–Z"], ["review", "Sort: next review"], ["last", "Sort: last seen"], ["seen", "Sort: most seen"]], WF.sort)}</select>
/*@zh*/
    <div class="wtools"><input type="search" id="wq" placeholder="Search 汉字, pinyin or 日本語" aria-label="Search Chinese characters, pinyin or Japanese" value="${esc(WF.q)}">
      <select id="wkind" aria-label="Kind">${opts([["all", "All words"], ["note", "Not as in Japanese"]], WF.kind)}</select>
      <select id="wcat" aria-label="Part of speech">${opts([["all", "All parts of speech"], ["noun", "Nouns"], ["verb", "Verbs"], ["other", "Others"]], WF.cat)}</select>
      <select id="wsort" aria-label="Sort">${opts([["level", "Sort: level"], ["az", "Sort: pinyin"], ["review", "Sort: next review"], ["last", "Sort: last seen"], ["seen", "Sort: most seen"]], WF.sort)}</select>
/*@end*/
      <button id="whide">${S.set.hide ? "Show meanings" : "Hide meanings"}</button></div>
    <div class="tabs" id="wst"></div>
    <div class="wpage"><div><div class="guide"><b id="g1" ${TL}></b><span id="wcount"></span><b id="g2" ${TL}></b></div><div id="wl"></div></div><div id="wlvl" role="group" aria-label="Level"></div></div>`;
  filterWords();
}
/*@en*/
const found = (e, q) => e.k.includes(q) || e.m.toLowerCase().includes(q);
const byName = (a, b) => cmp(a.k, b.k);
/*@zh*/
const flat = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s'’]/g, "").replace(/v/g, "u");   // pinyin without tones and spaces; ü = v = u
const toned = s => s.toLowerCase().normalize("NFC").replace(/[\s'’]/g, "");
WORDS.forEach(e => { e.fp = flat(e.p); e.tp = toned(e.p); });
function found(e, q) {
  const n = q.normalize("NFD"), latin = /^[a-z\s'’\u0300-\u036f]+$/.test(n);
  if (latin && /[\u0300\u0301\u0304\u030c]/.test(n)) return e.tp.includes(toned(q));   // written with tone marks: they must match
  return e.w.includes(q) || e.m.toLowerCase().includes(q) || (latin && e.fp.includes(flat(q)));
}
const byName = (a, b) => cmp(a.fp, b.fp) || cmp(a.tp, b.tp) || a.i - b.i;
/*@end*/
function filterWords() {
  const T = today(), qq = WF.q.trim().toLowerCase();
  const base = WORDS.filter(e => {
    if ((e.fl & 8) && !R(e.k)[0]) return false;
    if (WF.lv !== "all" && e.lv !== WF.lv) return false;
    if (WF.cat !== "all" && e.c !== WF.cat) return false;
/*@en*/
    if (WF.kind !== "all" && WF.kind !== ((e.fl & 1) ? "phrasal" : (e.fl & 2) ? "phrase" : "word")) return false;
/*@zh*/
    if (WF.kind === "note" && !e.note) return false;
/*@end*/
    if (qq && !found(e, qq)) return false;
    return true;
  });
  const wordDue = e => isDue(R(e.k), T) && !(e.fl & 8);
  const cnt = {all: base.length, due: 0};
  base.forEach(e => { const s = status(e); cnt[s] = (cnt[s] || 0) + 1; if (wordDue(e)) cnt.due++; });
  rows = WF.st === "all" ? base : base.filter(e => (WF.st === "due" ? wordDue(e) : status(e) === WF.st));
  const rev = e => dueDay(R(e.k)) || "9999";
  const sorts = {
    level: (a, b) => lvIdx(a) - lvIdx(b) || a.i - b.i,
    az: byName,
    review: (a, b) => cmp(rev(a), rev(b)) || byName(a, b),
    last: (a, b) => cmp(R(b.k)[3] || "", R(a.k)[3] || "") || byName(a, b),
    seen: (a, b) => R(b.k)[2] - R(a.k)[2] || byName(a, b),
  };
  rows.sort(sorts[WF.sort]);
/*@zh*/
  const exact = e => e.w === qq || e.fp === flat(qq);
  if (qq) rows.sort((a, b) => exact(b) - exact(a));                       // the word itself comes before words that only contain it
/*@end*/
  $("#wst").innerHTML = ST_NAMES.map(([k, n]) => `<button class="${WF.st === k ? "on" : ""}" aria-pressed="${WF.st === k}" data-st="${k}">${n}<small>${num(cnt[k] || 0)}</small></button>`).join("");
  $("#wlvl").innerHTML = [["all", "All"]].concat(HAVE.map(l => [l, l])).map(([k, n]) => `<button class="${WF.lv === k ? "on" : ""}" aria-pressed="${WF.lv === k}" data-lvl="${k}"${k === "all" ? "" : ` aria-label="HSK ${k}" title="HSK ${k}"`}>${n}</button>`).join("");
  $("#wcount").textContent = `${num(rows.length)} word${rows.length !== 1 ? "s" : ""}`;
  $("#wl").style.height = rows.length * ROW() + "px";
  paintWords();
}
function paintWords() {
  const el = $("#wl");
  if (!el) return;
  const H = ROW(), top = el.getBoundingClientRect().top, T = today(), head = $(".guide").getBoundingClientRect().bottom;
  const a = Math.max(0, Math.floor(-top / H) - 8), b = Math.min(rows.length, Math.ceil((innerHeight - top) / H) + 8);
  let html = "";
  for (let i = a; i < b; i++) {
    const e = rows[i], r = R(e.k), s = status(e);
    let stt = "—";
    if (s === "learning") {
      const dd = dueDay(r);
      stt =`<span class="dots">${"<i></i>".repeat(r[0])}${'<i class="o"></i>'.repeat(4 - r[0])}</span><small class="${dd && dd <= T ? "due" : ""}">${dd && dd <= T ? "due" : dd ? fmtDay(dd) : ""}</small>`;
    } else if (s === "mastered") stt = `<i class="st k-m"></i>Mastered${isDue(r, T) ? '<small class="due">due</small>' : ""}`;
    else if (s === "known") stt = `Known`;
    else if (s === "seen") stt = `Seen ${r[2]}×`;
    html += `<div class="wrow" style="top:${i * H}px" data-k="${esc(e.k)}"><span class="wlv">${e.lv || "–"}</span><span class="ww"><span ${TL}>${esc(e.w)}</span>${LANG === "zh" ? `<i>${esc(e.p)}</i>` : ""}</span>` +
      `<span class="wm${S.set.hide ? " hid" : ""}" lang="ja">${esc(e.m)}</span><span class="wst">${stt}</span></div>`;
  }
  el.innerHTML = html;
  // guide words: the first and the last word on this page, as at the top of a dictionary page
  const g = [Math.max(0, Math.floor((head - top + H / 2) / H)), Math.min(rows.length - 1, Math.floor((innerHeight - top - H / 2) / H))];
  $("#g1").textContent = rows.length ? rows[Math.min(g[0], rows.length - 1)].w : "";
  $("#g2").textContent = rows.length ? rows[Math.max(0, g[1])].w : "";
}
window.addEventListener("scroll", () => { if (route === "words") paintWords(); }, {passive: true});
/*@zh*/
const POS = [["数量", "quantity"], ["前缀", "prefix"], ["后缀", "suffix"], ["名", "noun"], ["动", "verb"], ["形", "adjective"], ["副", "adverb"], ["代", "pronoun"], ["量", "measure word"], ["数", "number"], ["助", "particle"], ["连", "conjunction"], ["介", "preposition"], ["叹", "interjection"]];
const posText = e => POS.reduce((s, [zh, en]) => s.replaceAll(zh, en), e.pos).replaceAll("、（", ", (").replaceAll("、", ", ").replaceAll("（", "(").replaceAll("）", ")") || "set phrase";
/*@end*/
function openWord(k) {
  const e = BY[k], r = R(k), s = status(e), T = today(), d = $("#dlg");
  const dd = dueDay(r);
/*@en*/
  const kind = (e.fl & 1) ? "phrasal verb" : (e.fl & 2) ? "phrase" : "word";
/*@end*/
  untip();
/*@en*/
  d.innerHTML = `<div class="cmeta">${e.lv ? `<span class="lv">${e.lv}</span>` : ""}<span>${kind}, ${e.c}</span></div>
    <div class="cword${wsize(e.w)}" data-say="word" data-k="${esc(k)}">${esc(e.w)}${SPK}</div><div class="cpron">${esc(e.p)}</div>
    <div class="cmean">${esc(e.m)}</div>
    <div class="cex" data-say="ex" data-k="${esc(k)}">${exSpk(e)}</div>${e.ej ? `<div class="cej">${esc(e.ej)}</div>` : ""}${relHtml(e)}${e.src ? `<div class="src">(${esc(e.src)})</div>` : ""}
/*@zh*/
  d.innerHTML = `<div class="cmeta"><span class="lv">${lvName(e.lv)}</span><span>${posText(e)}</span></div>
    <div class="cword${wsize(e.w)}" data-say="word" data-k="${esc(k)}" ${TL}>${esc(e.w)}${SPK}</div><div class="cpron">${esc(e.p)}</div>
    <div class="cmean" lang="ja">${esc(e.m)}</div>${noteHtml(e)}
    <div class="cex" data-say="ex" data-k="${esc(k)}" ${TL}>${spkEnd(exHtml(e))}</div>${pyHtml(e)}<div class="cej" lang="ja">${esc(e.ej)}</div>${relHtml(e)}
/*@end*/
    <div class="facts">
      <div><span>Status</span><b>${statusText(e)}</b></div>
      ${r[1] ? `<div><span>${r[4] === "f" ? "Forgotten" : s === "learning" ? "Last learned" : r[4] === "c1" || r[4] === "c2" ? "Last checked" : "Since"}</span><b>${fmtDate(r[1])}</b></div>` : ""}
      ${dd ? `<div><span>${r[0] === 5 ? "Next check" : "Next review"}</span><b>${dd <= T ? "due now" : fmtDate(dd)}${r[0] >= RECALL_STAGE ? ", from Japanese" : ""}</b></div>` : ""}
      <div><span>Shown</span><b>${r[2]} time${r[2] !== 1 ? "s" : ""}${r[3] ? ", last " + fmtDate(r[3]) : ""}</b></div>
    </div>
    <div class="acts">${r[0] === 5 ? "" : `<button data-set="5" data-k="${esc(k)}">Mark as mastered</button>`}
      ${r[0] ? `<button data-set="0" data-k="${esc(k)}">Back to not learned</button>` : ""}
      <button class="primary" data-set="close" autofocus style="margin-left:auto">Close</button></div>`;
  if (d.open) return;
  if (d.showModal) d.showModal(); else d.setAttribute("open", "");
}
$("#dlg").addEventListener("click", ev => {
  const d = $("#dlg"), t = ev.target;
  if (t === d) return d.close();
  const rel = t.closest("[data-rel]");
  if (rel) {   // a similar or opposite word: turn to its entry if this book has it, and read it aloud
/*@en*/
    const hit = BY[rel.dataset.rel.trim().toLowerCase()];
    if (hit && !(hit.fl & 8)) openWord(hit.k);
    return say(relClip(rel.dataset.rel));
/*@zh*/
    const x = Object.assign({}, rel.dataset);
    if (BY[x.k]) openWord(x.k);
    return say(relClip(x));
/*@end*/
  }
  const prac = t.closest("[data-prac]");
  if (prac) return practisePat(prac);
  const sy = t.closest("[data-say]");
  if (sy) return say((sy.dataset.say === "ex" ? exClip : wordClip)(BY[sy.dataset.k]));
  const b = t.closest("[data-set]");
  if (!b) return;
  if (b.dataset.set !== "close") {
    const r = M(b.dataset.k);
    if (b.dataset.set === "5") { r[0] = 5; r[1] = today(); if (isKnown(r) || r[4] === "f") r[4] = ""; }
    else { r[0] = 0; r[1] = ""; if (r[4] !== "miss") r[4] = ""; }
    logV(); save(true);
    toast(b.dataset.set === "5" ? "Marked as mastered." : "Back to not learned.");
    headline();
    if (route === "words") filterWords();
    if (route === "home") { const y = scrollY; renderHome(); window.scrollTo(0, y); }
    if (route === "report") drawMap();
  }
  d.close();
});

// ====================================================================================================
// Grammar — English: other ways to say what I often say, and the sentences that are easy to get wrong. Chinese: how to say my everyday English in Chinese
// ====================================================================================================
const GSIZES = [5, 10, 15, 20, 30], GKINDS = [["all", "Both"], ["ways", "Other ways"], ["fix", "Mistakes"]];
let showLast = false;   // true right after a grammar drill: its result stands at the top of the page
function gStreak(T) {
  let n = 0, d = S.gdays[T] ? T : addDays(T, -1);
  while (S.gdays[d]) { n++; d = addDays(d, -1); }
  return n;
}
function gGoalText(can, T) {   // the goal in words, when there is no pace to show yet
  const g = GRAM_GOAL(), rest = g.n - can;
  if (!g.n) return "No goal yet.";
  if (rest <= 0) return `Goal reached: <b>${num(g.n)}</b> sentences${g.n < GRAM.length ? `. There are ${num(GRAM.length - can)} more to learn` : ""}.`;
  if (!g.date) return `Goal: <b>${num(g.n)}</b> sentences, ${num(rest)} more to learn. Choose a date to see if you are on track.`;
  const left = dayDiff(T, g.date);
  if (left <= 0) return `The goal date, ${fmtDate(g.date)}, has passed with <b>${num(rest)}</b> sentences to go. Choose a new date.`;
  return `Goal: <b>${num(g.n)}</b> sentences by ${fmtDate(g.date)}. That is about <b>${num(Math.ceil(rest / left))}</b> new a day.`;
}
const gGoalInputs = () => `<label><span>Daily goal<small>sentences answered per day</small></span><input type="number" min="1" max="500" data-set="ggoal" value="${S.set.ggoal}"></label>
  <label><span>Sentences to learn<small>up to ${num(GRAM.length)} (0 = no goal)</small></span><input type="number" min="0" max="${GRAM.length}" step="10" data-set="gtarget" value="${Math.min(S.set.gtarget, GRAM.length)}"></label>
  <label><span>Goal date</span><input type="date" data-set="gdate" value="${esc(S.set.gdate)}"></label>`;
function renderGGoal() {
  const T = today(), can = learnedG(), done = S.gdays[T] || 0, goal = S.set.ggoal, run = gStreak(T), g = GRAM_GOAL();
  const gs = S.glog.some(x => x[0] < T) ? goalStatus(can, T, g) : null;   // on the first day there is no pace to judge
  $("#gday").innerHTML = `<span><b>${num(done)}</b> of ${num(goal)} sentences today</span>${run > 1 ? `<span class="sub">${run} days in a row</span>` : ""}
    <div class="meter"><i style="width:${Math.min(100, done / goal * 100)}%"></i></div>`;
  $("#ggoalnow").innerHTML = gs ? paceHtml(gs, false, g) : `<p class="nums">${gGoalText(can, T)}</p>`;
  $("#ggoal summary").textContent = g.n ? "Change goal" : "Set a goal";
}
function renderGrammar() {
  const T = today(), due = GRAM.filter(e => isDue(R(e.k), T)).length, mas = GRAM.filter(e => R(e.k)[0] === 5).length;
  const L = showLast ? S.glast : null, no = L ? L.rows.filter(r => !r[1]) : [], yes = L ? L.rows.filter(r => r[1]) : [];
  const idx = rs => `<div class="idx">${rs.map(r => `<button data-k="${esc(r[0])}"><b ${TL}>${esc(BY[r[0]].w)}</b><span>${esc(BY[r[0]].en || BY[r[0]].m)}</span></button>`).join("")}</div>`;
  const was = $("#ggoal details"), openGoal = !!was && was.open;
  $("#view").innerHTML = `
  ${L && L.celebrate ? `<div class="cele">Daily goal reached: ${num(S.gdays[L.date] || 0)} sentences today. Great work.</div>` : ""}
  <div class="lead glead">
    <section>
      <div class="phead"><div class="count">${num(learnedG())}</div>
        <div><p class="size">of ${num(GRAM.length)} sentences ${LANG === "zh" ? "you can say in Chinese" : "learned"}</p>
          <p class="sub nums"><b>${num(due)}</b> due for review, <b>${num(mas)}</b> mastered</p></div></div>
      <div class="gday nums" id="gday"></div>
      <div class="ggoal" id="ggoal"><div id="ggoalnow"></div>
        <details${openGoal ? " open" : ""}><summary></summary><div class="gset">${gGoalInputs()}</div></details></div>
    </section>
    <div class="ringcard">${RING}<div class="wcard" id="startcard"></div></div>
  </div>
  ${L && L.rows.length ? `<section class="block glast"><h2>This drill: ${yes.length} of ${L.rows.length} said right</h2>
    ${no.length ? `<p class="sub">Not yet. These come back in the next drills:</p>${idx(no)}` : ""}${yes.length ? `<p class="sub"${no.length ? ' style="margin-top:14px"' : ""}>Said right:</p>${idx(yes)}` : ""}</section>` : ""}
  <div id="glist"></div>`;
  renderGGoal();
  renderGStart();
  renderGList();
}
/*@en*/
const gline = p => (p.s[0].fix ? `<span class="no">${esc(p.s[0].u)}</span>` : `<span>${esc(p.s.map(e => e.cue.replace(/[ ,]*…\??$/, "")).join(" · "))}</span>`);
/*@zh*/
const gline = p => `<span ${TL}>${esc(p.zh)}</span>`;
/*@end*/
function renderGList() {
  const row = p => `
    <button class="gp" data-pat="${esc(p.id)}"><b>${esc(p.en)}</b>${gline(p)}
      <i class="gsq" aria-label="${p.s.filter(e => R(e.k)[0]).length} of ${p.s.length} learned">${p.s.map(e => `<i class="${INK[status(e)]}"></i>`).join("")}</i></button>`;
  $("#glist").innerHTML = (DATA.grammar || []).map((ch, c) => {
    const ps = PATS.filter(p => p.ch === c && p.s.some(e => ofKind(e, S.set.gkind)));
    return ps.length ? `<section class="gch"><h2>${esc(ch.name)}</h2>${ps.map(row).join("")}</section>` : "";
  }).join("");
}
function renderGStart() {
  const el = $("#startcard");
  el.classList.toggle("going", !!S.gcur);
  if (S.gcur) {
    const N = S.gcur.items.length;
    el.style.setProperty("--stack", stack(N - S.gcur.i));
    el.innerHTML = `<h3>Drill in progress</h3><div class="bigt">Card ${Math.min(S.gcur.i + 1, N)} of ${N}</div>
      <p class="sub">${S.gcur.marks.filter(Boolean).length} marked so far${S.gcur.date !== today() ? `, started ${fmtDay(S.gcur.date)}` : ""}</p>
      <button class="primary big" data-act="continue">Continue <kbd>Enter</kbd></button>
      <button class="plain" data-act="finish-now">Finish &amp; save now</button>`;
    return;
  }
  const n = S.set.gn, seq = pickGrammar(n), isNew = seq.filter(x => x.why === "new").length, rev = seq.length - isNew;
  el.style.setProperty("--stack", stack(seq.length));
  el.innerHTML = `${LANG === "en" ? `<h3>What to practise?</h3>
    <div class="switch gkind" role="group" aria-label="Kind of sentences">${GKINDS.map(([k, name]) => `<button class="${S.set.gkind === k ? "on" : ""}" aria-pressed="${S.set.gkind === k}" data-act="gkind" data-n="${k}">${name}</button>`).join("")}</div>` : ""}
    <h3>How many sentences?</h3>
    <div class="sizes">${GSIZES.map(x => `<button class="chip${x === n ? " on" : ""}" aria-pressed="${x === n}" data-act="gsize" data-n="${x}">${x}</button>`).join("")}</div>
    <p class="sub nums">${seq.length ? `<b>${rev}</b> review${rev !== 1 ? "s" : ""} and <b>${isNew}</b> new. You see the ${LANG === "zh" ? "English and say the Chinese" : "Japanese and say the English"}.` : "No more sentences for today. Come back tomorrow, or practise one line from the list."}</p>
    <button class="primary big" data-act="gstart"${seq.length ? "" : " disabled"}>Start ${seq.length} sentence${seq.length !== 1 ? "s" : ""} <kbd>Enter</kbd></button>`;
}
function beginGrammar() { if (startGrammar(pickGrammar(S.set.gn))) { showLast = false; resume("gdrill"); } }
function openPat(id) {
  const p = PATS.find(x => x.id === id), d = $("#dlg");
  untip();
  d.innerHTML = `<div class="cmeta"><span>${esc(DATA.grammar[p.ch].name)}</span></div>
/*@en*/
    <div class="gphead">${esc(p.en)}</div><div class="cnote" lang="ja">${esc(p.note)}</div>
    ${p.s.map(e => { const f = e.fix ? fixHtml(e) : [esc(e.u), cueHtml(e)]; return `<div class="gs" data-say="word" data-k="${esc(e.k)}"><p class="ja" lang="ja"><i class="st ${INK[status(e)]}" title="${statusText(e)}"></i>${esc(e.m)}</p>
      <p class="en">${spkEnd(f[1])}</p><p class="old"><small>${e.fix ? "Not" : "Instead of"}</small>${f[0]}</p>${e.note ? `<p class="why" lang="ja">${esc(e.note)}</p>` : ""}</div>`; }).join("")}
/*@zh*/
    <div class="cen" style="margin-top:4px">${esc(p.en)}</div>${patHtml(p)}<div class="cnote" lang="ja">${esc(p.note)}</div>
    ${p.s.map(e => `<div class="gs" data-say="word" data-k="${esc(e.k)}"><p class="en"><i class="st ${INK[status(e)]}" title="${statusText(e)}"></i>${esc(e.en)}</p>
      <p class="zh" ${TL}>${spkEnd(esc(e.w))}</p><p class="py">${esc(e.p)}</p><p class="ja" lang="ja">${esc(e.m)}</p></div>`).join("")}
/*@end*/
    ${S.gcur ? '<p class="sub">A drill is in progress. It will be saved first.</p>' : ""}
    <div class="acts"><button data-prac="${esc(id)}">Practise these ${p.s.length}</button><button class="primary" data-set="close" autofocus style="margin-left:auto">Close</button></div>`;
  if (d.open) { d.scrollTop = 0; return; }
  if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  d.scrollTop = 0;
}
function practisePat(btn) {   // all the sentences of one line, whatever their day is
  const start = () => { if (S.gcur) commitGrammar(); if (startGrammar(practise(PATS.find(x => x.id === btn.dataset.prac)))) { showLast = false; resume("gdrill"); } };
  if (S.gcur) twoStep(btn, "prac", start); else start();
}

// ====================================================================================================
// Settings
// ====================================================================================================
// ---------- sync between devices ----------
let syncTimer = 0, unsynced = false, syncWarned = false;
const net = (u, o) => fetch(u, Object.assign({}, o, AbortSignal.timeout ? {signal: AbortSignal.timeout(30000)} : {}));
const alone = (name, fn) => (navigator.locks ? navigator.locks.request(name, fn) : fn());   // not in two tabs at the same time
function syncPart(box, env) {
  const part = Object.assign(makeSync(Object.assign({fetch: net, store: localStorage, alone, note(state, text) {
    if (state === "busy") unsynced = false;
    if (state === "error") { unsynced = true; if (!syncWarned) toast("Sync failed: " + text); syncWarned = true; }   // say it once
    part.state = state; part.error = text || "";
    if (parts.every(p => p.state === "ok")) syncWarned = false;
    const el = $("#syncnote");
    if (el) el.textContent = syncText();
  }}, env), box), {state: "", error: ""});
  return part;
}
const wordSync = syncPart(WORD_BOX, {
  get: () => S, got: x => { S.got = x; },
  put(obj) {
    onScreen = drilling() && D() ? cardNow() : "";
    S = adopt(obj);
    localStorage.setItem(KEY, JSON.stringify(S));   // if this fails, the sync stops here and nothing is counted as received
    applyLook(); refresh();
  }
});
let sheetGot = {};
const sheetSync = syncPart(SHEET_BOX, {
  get: () => Object.assign(sheetRecord(), {got: sheetGot}), got: x => { sheetGot = x; },
  put(obj) {
    const was = stable(sheetRecord());
    sheetGot = obj.got || {};
    if (!saveSheetRecord(obj)) throw new Error("Browser storage is full or blocked.");
    if (stable(sheetRecord()) !== was) { LS.repaint(); paintNow(); }
  }
});
const parts = [wordSync, sheetSync];
const syncOn = () => !!wordSync.config();
const syncAll = () => Promise.all(parts.map(p => p.run()));
function syncText() {
  if (!syncOn()) return "";
  const bad = parts.find(p => p.state === "error"), at = Math.min(...parts.map(p => (p.config() || {}).at || 0));
  if (bad) return bad.error;
  if (parts.some(p => p.state === "busy")) return "Syncing…";
  return at ? "Synced " + new Date(at).toLocaleString("en-US", {month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"}) : "Not synced yet.";
}
// the record changed outside this tab. In a drill nothing moves unless the card on the screen changed; the answer of a new card stays covered
let onScreen = "";
const cardNow = () => stable([D(), listMode()]);
function refresh() {
  headline();
  if (route === "listening") return;
  if (drilling()) {
    if (cardNow() === onScreen) return;
    opened = false;
  }
  render();
}
function syncSoon(ms) {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => { syncTimer = 0; syncAll(); }, ms);
}
// GitHub allows few Gist writes an hour: nothing is sent while a drill is running
function changed(quiet) {   // quiet: it can wait until you leave the page
  unsynced = true;
  if (quiet) return;
  clearTimeout(syncTimer); syncTimer = 0;
  if (syncOn() && !S.cur && !S.gcur) syncSoon(60000);
}
onSave = () => changed(false);
function sheetsChanged(quiet) { changed(quiet); }
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") LS.repaint();   // it may be another day now
  if (!syncOn()) return;
  if (document.visibilityState === "visible") syncSoon(0);
  else if (unsynced) { save(true); clearTimeout(syncTimer); syncTimer = 0; syncAll(); }
});
window.addEventListener("online", () => { if (syncOn()) syncSoon(0); });
function readAgain() { onScreen = drilling() && D() ? cardNow() : ""; S = load(); applyLook(); refresh(); }
window.addEventListener("storage", ev => {   // another tab saved
  if (ev.key === null || Object.values(LKEY).includes(ev.key)) { LS.repaint(); paintNow(); }
  if (ev.key === null || ev.key === KEY) readAgain();
});
window.addEventListener("pagehide", () => { if (saveTimer) writeNow(); });
window.addEventListener("pageshow", ev => { if (ev.persisted) { LS.repaint(); readAgain(); } });   // back from the other language: this page was asleep
function syncSection() {
  return `<h2 style="margin-top:36px">Sync between devices</h2>` + (syncOn()
    ? `<div class="sub">This browser keeps the same record as your other devices, through secret Gists in your GitHub account: words and sentences in both languages, and Listening. It syncs when you open or leave the page and when you finish a drill. Erasing or loading a backup changes it on every device.</div>
      <div class="sub" style="margin-top:8px" id="syncnote" role="status">${esc(syncText())}</div>
      <div class="acts"><button data-act="syncnow">Sync now</button><button class="plain" data-act="syncoff">Stop syncing here</button></div>`
    : `<div class="sub">Keep the same record on your computer and phone: words and sentences in both languages, and Listening. <a href="https://github.com/settings/tokens/new?scopes=gist&description=vocab-app" target="_blank" rel="noopener">Create a GitHub token</a> with only the <b>gist</b> permission, then paste it here once on each device. The token is stored in this browser and can read and change all your Gists.</div>
      <label><span>GitHub token</span><input type="password" id="synctoken" autocomplete="off" spellcheck="false" placeholder="ghp_…"></label>
      <div class="acts"><button data-act="syncon">Start syncing</button></div>`);
}

function renderSettings() {
  const st = stats();
  $("#view").innerHTML = `<div class="set">
    <section><h2>Study</h2>
      <label><span>Words per drill</span><input type="number" min="1" max="500" data-set="n" value="${S.set.n}"></label>
      <label><span>Daily goal<small>words seen per day</small></span><input type="number" min="10" max="2000" step="10" data-set="goal" value="${S.set.goal}"></label>
/*@en*/
      <label><span>Vocabulary goal<small>words (0 = no goal)</small></span><input type="number" min="0" max="20000" step="500" data-set="target" value="${S.set.target || 0}"></label>
/*@zh*/
      <label><span>Vocabulary goal<small>words to know, up to an HSK level</small></span><select data-set="target" data-num>${goalOpts()}</select></label>
/*@end*/
      <label><span>Goal date</span><input type="date" data-set="targetDate" value="${esc(S.set.targetDate || "")}"></label>
      <label><span>Appearance</span><select data-set="theme">${opts([["", "Same as the system"], ["light", "Paper"], ["dark", "Night"]], S.set.theme || "")}</select></label>
      <h2 style="margin-top:36px">Grammar</h2>
      <label><span>Sentences per drill</span><input type="number" min="1" max="500" data-set="gn" value="${S.set.gn}"></label>
      ${gGoalInputs()}
      <h2 style="margin-top:36px">Listening</h2>
      <label><span>Weekly goal<small>sentences you read</small></span><input type="number" id="l-goal" min="1" max="${LGOAL_MAX}" value="${loadGoal()}"></label>
    </section>
    <section class="motion"><h2>Motion</h2>
      ${CALM.matches ? '<p class="sub">Your system asks for less motion, so cards and results change at once.</p>' : ""}
      ${slider("sheetMs", "Showing the answer", "the red sheet slides away")}
      ${slider("turnMs", "Turning the card", "after don't know, know or master")}
      <div class="try"><div class="ringcard">${RING}<div id="tryslot"></div></div>
        <div class="acts"><button data-act="try">Try both</button><button class="plain" data-act="speed0">Normal speed</button></div></div>
      <label><span>Results<small>words flying into the pyramid after a drill</small></span><select data-set="show">${opts(SHOW, S.set.show || "")}</select></label>
    </section>
    <section class="rec"><h2>Your record</h2>
      <div class="sub">Your progress is saved in this browser. Turn on sync below to share it between devices, or save a backup file.</div>
      <div class="acts"><button data-act="export">Save backup file</button><button data-act="import">Load backup file…</button>
        <input type="file" id="imp" accept="application/json,.json" hidden></div>
      ${SEED ? `<div class="acts"><button data-act="reseed">Reload the record in my-progress.js (as of ${fmtDay(SEED.asOf || today())})</button></div>` : ""}
      <div class="acts"><button class="danger" data-act="reset">Erase all ${TONGUE} words and sentences</button></div>
      ${syncSection()}
      <h2 style="margin-top:36px">About</h2>
/*@en*/
      <div class="sub">${num(st.total)} words and phrases, CEFR A1–C2, plus everyday and workplace expressions, and ${num(GRAM.length)} sentences on the Grammar page.</div>
      <div class="sub" style="margin-top:8px">Word levels: <a href="http://www.cefr-j.org/" target="_blank" rel="noopener">The CEFR-J Wordlist Version 1.5</a>, compiled by Yukio Tono, Tokyo University of Foreign Studies; and the Octanove Vocabulary Profile C1/C2 by <a href="http://www.octanove.com/" target="_blank" rel="noopener">Octanove Labs</a> (CC BY-SA 4.0), via <a href="https://github.com/openlanguageprofiles/olp-en-cefrj" target="_blank" rel="noopener">Open Language Profiles</a>. Meanings, pronunciations, example sentences, and similar and opposite words were written for this app.</div>
      <div class="sub" style="margin-top:8px">Voice: <a href="https://huggingface.co/hexgrad/Kokoro-82M" target="_blank" rel="noopener">Kokoro-82M</a> (Heart, Apache 2.0), a synthetic voice.</div>
/*@zh*/
      <div class="sub">${num(st.total)} words, HSK ${HAVE[0]} to ${HAVE[HAVE.length - 1].replace("7–", "")}, and ${num(GRAM.length)} sentences on the Grammar page.</div>
      <div class="sub" style="margin-top:8px">Words and levels: the HSK 3.0 syllabus of November 2025, from <a href="https://pypi.org/project/hsk30/" target="_blank" rel="noopener">hsk30</a> (MIT) and <a href="https://github.com/krmanik/HSK-3.0" target="_blank" rel="noopener">HSK-3.0</a> by krmanik (CC BY-SA 4.0). Order by frequency: <a href="https://github.com/drkameleon/complete-hsk-vocabulary" target="_blank" rel="noopener">complete-hsk-vocabulary</a> (MIT), filled in with word counts from <a href="https://github.com/fxsjy/jieba" target="_blank" rel="noopener">jieba</a> (MIT). Meanings, notes, example sentences, and similar and opposite words were written by AI for this app, and may contain mistakes.</div>
      <div class="sub" style="margin-top:8px">Voice: <a href="https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh" target="_blank" rel="noopener">Kokoro-82M-v1.1-zh</a> (Apache 2.0), a synthetic voice.</div>
/*@end*/
    </section></div>`;
  $("#tryslot").innerHTML = tryCard(tryAt, true);
}
/*@zh*/
// the goal is the word count of a level. A level whose words are not in the book yet cannot be chosen
const goalOpts = () => `<option value="0">No goal</option>` + TIERS.map((x, i) => `<option value="${x.hi}"${S.set.target === x.hi ? " selected" : ""}${HAVE.includes(LEVELS[i]) ? "" : " disabled"}>${x.name}: ${num(x.hi)} words${HAVE.includes(LEVELS[i]) ? "" : " (not in the book yet)"}</option>`).join("");
/*@end*/
const secs = ms => (ms ? (ms / 1000).toFixed(2) + " s" : "at once");
function slider(k, name, sub) {
  return `<label class="spd"><span>${name}<small>${sub}</small></span><span class="rng"><input type="range" min="0" max="1500" step="20" data-set="${k}" value="${speed(k)}" aria-valuetext="${secs(speed(k))}"><small><span>fast</span><output>${secs(speed(k))}</output><span>slow</span></small></span></label>`;
}
// the sample card: it moves with the speed you are choosing
/*@en*/
const TRY = [["peel", "はがす、むく"], ["turn over", "めくる、裏返す"]];
/*@zh*/
const TRY = [["打开", "開ける、つける"], ["再见", "さようなら"]];
/*@end*/
let tryAt = 0, tryT = 0;
const tryCard = (i, open) => `<div class="wcard${open ? " open" : ""}" style="--stack:${stack(12)}"><div class="cword" ${TL}>${TRY[i][0]}</div><div class="ans"><div class="in"><div class="cmean" lang="ja">${TRY[i][1]}</div></div><div class="sheet"></div></div></div>`;
function tryMotion(what) {   // "sheetMs" = the sheet · "turnMs" = the card · "both" = one after the other
  const slot = $("#tryslot"), live = f => () => { if (slot.isConnected) f(); };
  clearTimeout(tryT);
  const turn = () => {
    const old = slot.querySelector(".wcard:not(.ghost)");
    tryAt = 1 - tryAt;
    slot.innerHTML = tryCard(tryAt, what === "turnMs");
    turnOver(old, slot, 1);
  };
  if (what === "turnMs") { slot.innerHTML = tryCard(tryAt, true); return turn(); }
  slot.innerHTML = tryCard(tryAt, false);
  tryT = setTimeout(live(() => {
    slot.querySelector(".wcard").classList.add("open");
    if (what === "both") tryT = setTimeout(live(turn), speed("sheetMs") + 700);
  }), what === "both" ? 500 : 120);
}
let armAct = "", armT = 0;
function twoStep(btn, name, fn) {
  if (armAct === name && Date.now() - armT < 4000) { armAct = ""; return fn(); }
  armAct = name; armT = Date.now();
  const old = btn.textContent;
  btn.textContent = "Press again to confirm";
  setTimeout(() => { if (document.body.contains(btn)) btn.textContent = old; }, 4000);
}

/*@include listening.js*/

// ---------- events ----------
$("#view").addEventListener("click", ev => {
  const t = ev.target;
  if (drilling()) return drillClick(ev);
  if (route === "listening") return LS.click(ev);
  const st = t.closest("[data-st]");
  if (st) { WF.st = st.dataset.st; return filterWords(); }
  const lvl = t.closest("[data-lvl]");
  if (lvl) { WF.lv = lvl.dataset.lvl; return filterWords(); }
  const gp = t.closest("[data-pat]");
  if (gp) return openPat(gp.dataset.pat);
  const row = t.closest(".wrow, .idx button");
  if (row) return BY[row.dataset.k].g ? openPat(BY[row.dataset.k].g.id) : openWord(row.dataset.k);
  const sq = mapAt(ev);
  if (sq) return openWord(sq.e.k);
  if (t.id === "whide") { S.set.hide = !S.set.hide; save(); t.textContent = S.set.hide ? "Show meanings" : "Hide meanings"; return paintWords(); }
  const b = t.closest("[data-act]");
  if (!b) return;
  const a = b.dataset.act;
  if (a === "size") { S.set.n = +b.dataset.n; save(); return renderStart(); }
  if (a === "range") { if (route === "report") lookBack = b.dataset.r; else { S.set.range = b.dataset.r; save(); } untip(); $("#ranges").innerHTML = rangeButtons(); return drawGrowth(); }
  if (a === "level") { Object.assign(WF, {q: "", st: "all", lv: b.dataset.lv, cat: "all", kind: "all"}); return go("words"); }
  if (a === "start") return begin();
  if (a === "gsize") { S.set.gn = +b.dataset.n; save(); return renderGStart(); }
  if (a === "gkind") { S.set.gkind = b.dataset.n; save(); renderGStart(); return renderGList(); }
  if (a === "gstart") return beginGrammar();
  if (a === "continue") return resume(box === "gcur" ? "gdrill" : "drill");
  if (a === "finish-now") return twoStep(b, "fin", finishDrill);
  if (a === "place") return twoStep(b, "place" + b.dataset.n, () => place(+b.dataset.n));
  if (a === "home") return go("home");
  if (a === "try") return tryMotion("both");
  if (a === "speed0") { delete S.set.sheetMs; delete S.set.turnMs; save(); shareLook(); applyMotion(); document.querySelectorAll(".spd input").forEach(showSpeed); return tryMotion("both"); }
  if (a === "replay") { fresh = true; return render(); }
  if (a === "export") {
    save(true);
    const el = document.createElement("a");
    el.href = URL.createObjectURL(new Blob([JSON.stringify(Object.assign({}, S, {listening: sheetRecord()}))], {type: "application/json"}));
    el.download = `${LANG === "zh" ? "vocab-zh" : "vocab"}-progress-${today()}.json`;
    document.body.appendChild(el); el.click(); el.remove();
    return;
  }
  if (a === "import") return $("#imp").click();
  if (a === "syncon") {
    const token = $("#synctoken").value.trim();
    if (!token) return toast("Paste your GitHub token first.");
    parts.forEach(p => { p.state = ""; });
    forgetToken(localStorage);
    wordSync.connect(token);
    shareToken(localStorage);
    Promise.all([wordSync.run(), sheetSync.run()]).then(() => {
      if (wordSync.state === "ok") toast("Sync is on."); else forgetToken(localStorage);
      if (route === "settings") renderSettings();
    });
    return;
  }
  if (a === "syncnow") return syncAll();
  if (a === "syncoff") return twoStep(b, "syncoff", () => { forgetToken(localStorage); renderSettings(); });
  if (a === "reseed") return twoStep(b, "seed", () => {   // that file holds the words only: the Grammar page stays as it is
    const was = S;
    S = fromSeed();
    for (const k of ["gw", "gcur", "glast", "gdays", "glog", "gcele"]) S[k] = was[k];
    for (const k of ["gn", "gkind", "ggoal", "gtarget", "gdate"]) S.set[k] = was.set[k];
    save(true); applyLook(); toast("Record reloaded."); render(); });
  if (a === "reset") return twoStep(b, "reset", () => { S = adopt(null); save(true); applyLook(); toast("Erased."); go("home"); });
});
$("#view").addEventListener("change", ev => {
  const t = ev.target;
  if (drilling()) return drillChange(ev);
  if (route === "listening" || t.id === "l-goal") return LS.change(ev);
  if (t.id === "nsize") { const n = Math.max(1, Math.min(500, +t.value || 0)); if (n) { S.set.n = n; save(); renderStart(); } return; }
  if (t.id === "wcat") { WF.cat = t.value; return filterWords(); }
  if (t.id === "wkind") { WF.kind = t.value; return filterWords(); }
  if (t.id === "wsort") { WF.sort = t.value; return filterWords(); }
  if (t.id === "imp" && t.files[0]) {
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const obj = JSON.parse(fr.result);
        if (!isObj(obj) || !isObj(obj.w)) throw new Error("not a backup");
        if ((obj.app || "vocab-app") !== APP) return toast("This backup is from the other language. Nothing was changed.");
        // Listening is in the backups of both languages: what the file has is added, nothing is taken away
        if (SHEET_BOX.ok(obj.listening)) { saveSheetRecord(mergeSheets(null, obj.listening, sheetRecord())); sheetsChanged(); }
        delete obj.listening;
        S = adopt(obj); save(true); applyLook(); toast("Backup loaded."); go("home");
      } catch (e) { toast("This file is not a backup of this app. Nothing was changed."); }
    };
    fr.readAsText(t.files[0]);
    t.value = "";   // the same file can be chosen again
    return;
  }
  if (t.dataset.set) {
    const k = t.dataset.set;
    const n = Math.max(+t.min || 0, Math.min(+t.max || 1e9, +t.value || 0));
    S.set[k] = t.type === "range" ? n : t.type === "number" ? Math.round(n) : "num" in t.dataset ? +t.value : t.value;
    if (t.type === "number") t.value = S.set[k];
    save(); toast("Saved.");
    if (route === "grammar") renderGGoal();
    if (k === "theme") applyTheme();
    if (LOOK.includes(k)) shareLook();
    if (t.type === "range") { applyMotion(); tryMotion(k); }
  }
});
$("#view").addEventListener("input", ev => {
  if (ev.target.id === "wq") { WF.q = ev.target.value; filterWords(); }
  if (ev.target.type === "range") speedLabel(ev.target);
});
function speedLabel(t) { t.closest(".rng").querySelector("output").textContent = secs(+t.value); t.setAttribute("aria-valuetext", secs(+t.value)); }
function showSpeed(t) { t.value = speed(t.dataset.set); speedLabel(t); }
function drillClick(ev) {
  if (!D()) return;   // just saved: the next page is not drawn yet
  const t = ev.target;
  if (t.id === "mode") { S.set.mode = S.set.mode === "list" ? "card" : "list"; save(); return renderDrill(); }
  if (t.id === "toggle") { shownAll = !shownAll; return renderDrill(); }
  const rel = t.closest("[data-rel]");
/*@en*/
  if (rel) { rel.blur(); return say(relClip(rel.dataset.rel)); }
/*@zh*/
  if (rel) { rel.blur(); return say(relClip(rel.dataset)); }
/*@end*/
  if (!listMode()) {
    const b = t.closest("[data-act]");
    if (b && !String(getSelection())) act(b.dataset.act);
    return;
  }
  // list: the example reads the sentence, anywhere else on the card reads the word
  const d = t.closest(".item");
  if (!d || t.closest(".checks") || String(getSelection())) return;
  const m = t.closest(".mean");
  if (m) { d.classList.toggle("open", !m.classList.toggle("hidden")); return; }
  if (d.classList.contains("recall") && !d.classList.contains("open")) return;
  const e = BY[S.cur.items[+d.dataset.i].k];
  say((t.closest(".ex") ? exClip : wordClip)(e));
}
function drillChange(ev) {
  const d = ev.target.closest(".item");
  if (!d || !S.cur) return;
  const i = +d.dataset.i, know = d.querySelector("input:not(.mast)"), mast = d.querySelector("input.mast");
  if (ev.target === mast && mast.checked) know.checked = true;
  if (ev.target === know && !know.checked) mast.checked = false;
  S.cur.marks[i] = mast.checked ? 2 : know.checked ? 1 : 0;
  save();
  refreshList();
}
document.addEventListener("keydown", ev => {
  if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
  if (ev.target.closest && ev.target.closest("select, input, textarea, dialog")) return;
  if (route === "home" && ev.code === "Enter" && !ev.repeat && !$("#dlg").open) {
    if (ev.target.closest && ev.target.closest("#map, #ranges, summary")) return;
    ev.preventDefault();
    if (S.cur) resume(); else begin();
    return;
  }
  if (route === "grammar" && ev.code === "Enter" && !ev.repeat && !$("#dlg").open && !(ev.target.closest && ev.target.closest("button, a, summary"))) {
    ev.preventDefault();
    if (S.gcur) resume("gdrill"); else beginGrammar();
    return;
  }
  if (!drilling() || listMode() || !D()) return;
  const N = D().items.length;
  const keyAct = !started ? {Space: "go", Enter: "go"}
    : D().i >= N ? {ArrowLeft: "back", Enter: "save"}
    : {Space: "show", Enter: "word", KeyJ: "no", KeyK: "know", KeyL: "master", KeyR: "word", KeyH: "ex", KeyN: "cpword", KeyM: "cpex", ArrowLeft: "back", ArrowRight: "next"};
  const a = keyAct[ev.code];
  if (!a) return;
  ev.preventDefault();
  if (ev.repeat && a !== "word" && a !== "ex") return;   // holding a key does not skip cards
  act(a);
});

applyLook();
render();
try { if (shareToken(localStorage)) syncAll(); } catch (e) {}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (route === "home") drawGrowth(); });
})();
