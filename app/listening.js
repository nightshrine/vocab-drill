// ====================================================================================================
// Listening — the sheets of videos: every sentence with its Japanese and notes. The counts are made in sheets.js
// A sheet is a Markdown file, site/sheets/<channel>/<name>.md. tools/sheets.py makes the list of them (index.json) and the words in them (words.json)
// ====================================================================================================
const LS = (() => {
const PAGE = /^https?:$/.test(location.protocol) ? (LANG === "zh" ? "../" : "") : "https://nightshrine.github.io/vocab-drill/";
const UNSORTED = "未分類", ZOOM = [0.88, 1, 1.12, 1.26, 1.4], DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const ANSWER = ["", "didn't get it", "could read it", "heard it"], BUTTON = ["", "Didn't get it", "Could read it", "Heard it"];
const SHOWN = LANG === "zh" ? "中文" : "English";
const LV5 = ["A1", "A2", "B1", "B2", "C1–C2"];
let all = null, mine = [], words = null, wordsErr = false, loadErr = "", loading = null;
let path = "", editing = false, query = "", listTop = 0, back = false, io = null, posT = 0, armed = false, resetAt = 0;
let layout = cleanLayout(lread("layout"));
const prefs = Object.assign({en: true, tr: true, notes: true, z: 1, more: false}, isObj(lread("prefs")) ? lread("prefs") : {});
const cache = new Map();
const day = () => dayNo(today()), box = () => $("#view"), each = (s, f) => box().querySelectorAll(s).forEach(f);
const plural = (n, w) => `${num(n)} ${w}${n !== 1 ? "s" : ""}`;
const counts = (w = null) => lTally(loadRec(), all || [], w, day());
const link = p => "#listening/" + encodeURIComponent(p);
function get(p) {
  return fetch(PAGE + "sheets/" + p, {cache: "no-cache"}).then(r => { if (!r.ok) throw new Error("error " + r.status); return r; });
}
function loadList() {
  return loading = loading || get("index.json").then(r => r.json()).then(j => {
    all = (Array.isArray(j.sheets) ? j.sheets : []); mine = all.filter(s => s.l === LANG); loadErr = "";
  }).catch(e => { loadErr = e.message; loading = null; });
}
async function loadWords() {
  if (LANG !== "en" || words) return;
  try { words = sheetWords(await (await get("words.json")).json()); wordsErr = false; } catch (e) { wordsErr = true; }
}

// ---------- folders: one for each channel at first. Their names, their order and what is in them can be changed. Both languages share the order ----------
const byPath = p => (all || []).find(s => s.p === p);
const firstFolder = s => layout.alias[s.c] || s.c;
const folderOf = s => layout.assign[s.p] || firstFolder(s);
const newest = (a, b) => cmp(b.d || "", a.d || "") || a.t.localeCompare(b.t, "en", {sensitivity: "base"});
function folderNames() {   // of both languages, and the empty ones
  const used = new Set(all.map(folderOf));
  return layout.order.concat([...used].filter(n => !layout.order.includes(n))
    .sort((a, b) => (a === UNSORTED) - (b === UNSORTED) || a.localeCompare(b, "ja", {sensitivity: "base"})));
}
function folders() {   // the ones to show: with sheets of this language. While editing, the empty ones too
  const used = new Set(all.map(folderOf));
  return folderNames().map(name => ({name, sheets: mine.filter(s => folderOf(s) === name).sort(newest)})).filter(f => f.sheets.length || (editing && !used.has(f.name)));
}
function keepLayout() {
  for (const c in layout.alias) if (layout.alias[c] === c) delete layout.alias[c];
  for (const p in layout.assign) { const s = byPath(p); if (s && layout.assign[p] === firstFolder(s)) delete layout.assign[p]; }
  layout.order = [...new Set(layout.order)];
  store("layout", layout);
}
function renameFolder(old, name) {
  name = name.trim();
  if (!name || name === old) return false;
  const order = folderNames().map(n => (n === old ? name : n));
  for (const s of all) if (firstFolder(s) === old) layout.alias[s.c] = name;
  for (const p in layout.assign) if (layout.assign[p] === old) layout.assign[p] = name;
  if (layout.closed[old]) { layout.closed[name] = true; delete layout.closed[old]; }
  layout.order = order;
  keepLayout();
  return true;
}
function moveSheet(p, name) {
  const s = byPath(p);
  name = name.trim();
  if (!s || !name) return;
  layout.order = folderNames().concat(name);
  if (name === firstFolder(s)) delete layout.assign[p]; else layout.assign[p] = name;
  keepLayout();
}
function shiftFolder(name, by) {   // over the next one on the screen
  const seen = folders().map(f => f.name), to = seen[seen.indexOf(name) + by];
  if (to === undefined) return;
  const o = folderNames().filter(n => n !== name);
  o.splice(o.indexOf(to) + (by > 0 ? 1 : 0), 0, name);
  layout.order = o;
  keepLayout();
}
function addFolder(name) {
  name = name.trim();
  if (!name || folderNames().includes(name)) return false;
  layout.order = folderNames().concat(name);
  keepLayout();
  return true;
}
function dropFolder(name) {
  if (all.some(s => folderOf(s) === name)) return;
  layout.order = folderNames().filter(n => n !== name);
  delete layout.closed[name];
  keepLayout();
}

// ---------- saving ----------
function store(k, v) {
  if (!lwrite(k, v)) { toast("Could not save (browser storage is full or blocked)."); return false; }
  if (k !== "prefs") sheetsChanged(k === "pos");
  return true;
}
function answer(slug, i, r) {   // the record is read again first, so that an answer given in another tab is not lost
  const goal = loadGoal(), before = counts().total;
  if (!store("rec", putAnswer(loadRec(), slug, i, r, day()))) return;
  if (before < goal && counts().total >= goal) toast(`This week's goal is reached: ${plural(goal, "sentence")}.`);
}
const positions = () => cleanPos(lread("pos"));

// ---------- the list ----------
const seg = (heard, read, of) => `<div class="l-seg"><i class="k-m" style="width:${heard / of * 100}%"></i><i class="k-l" style="width:${read / of * 100}%"></i></div>`;
function bars(vals, labels, now, line) {
  const max = Math.max(1, line || 0, ...vals);
  return `<div class="l-bars">${vals.map((v, i) => `<div${i === now ? ' class="now"' : ""}><b>${v || ""}</b><span><i style="height:${v ? Math.max(4, v / max * 100) : 0}%"></i></span>${labels[i]}</div>`).join("")}
    ${line ? `<u style="bottom:calc(1.5em + 80px * ${line / max})"></u>` : ""}</div>`;
}
function weekText(o, goal) {
  const left = goal - o.total, days = 7 - (day() - monday(day()));
  if (left <= 0) return `<b>Goal reached</b>${left < 0 ? `, ${num(-left)} more than the goal` : ""}.`;
  return `<b>${num(left)}</b> to go. ${days > 1 ? `About <b>${num(Math.ceil(left / days))}</b> a day until Sunday.` : "Today is the last day of the week."}`;
}
function numbersHtml(o) {
  const goal = loadGoal(), w = o.words, big = (f, up) => (w ? `${num(w[f])} <small>${num(w[up])} from B1 up</small>` : `– <small>${wordsErr ? "the word list did not load" : "loading"}</small>`);
  const due = mine.filter(s => o.by.has(s.s) && o.by.get(s.s).due.length).sort((a, b) => o.by.get(b.s).due.length - o.by.get(a.s).due.length);
  const wk = monday(day()), months = [...o.months].sort((a, b) => b[0] - a[0]).slice(0, 6), thisYear = Math.floor(monthOf(day()) / 12);
  return `<div class="lead glead">
    <section><div class="phead"><div class="count">${num(o.total)}</div><div><p class="size">of ${plural(goal, "sentence")} this week</p><p class="sub nums">${weekText(o, goal)}</p></div></div>
      <div class="meter"><i style="width:${Math.min(100, o.total / goal * 100)}%"></i></div>
      <details class="l-goal"><summary>Change goal</summary><div class="gset"><label><span>Weekly goal<small>sentences you listen to and mark</small></span>
        <input type="text" id="l-goal" inputmode="numeric" autocomplete="off" maxlength="6" value="${goal}"></label></div></details></section>
    <section>${bars(o.week, DOW, day() - wk)}</section></div>
  <section class="block figs nums l-figs">
    <div><div class="lab">Sentences you can read</div><div class="val">${num(o.read)}</div></div>
    <div><div class="lab">Sentences you can hear</div><div class="val">${num(o.heard)}</div></div>
    ${LANG === "en" ? `<div><div class="lab">Words you can read</div><div class="val">${big("read", "readUp")}</div></div>
    <div><div class="lab">Words you can hear</div><div class="val">${big("heard", "heardUp")}</div></div>` : ""}</section>
  ${o.any ? "" : `<p class="sub">Open a sheet and press <b>${BUTTON[3]}</b>, <b>${BUTTON[2]}</b> or <b>${BUTTON[1]}</b> under each sentence. The numbers appear here.</p>`}
  ${due.length ? `<section class="block"><h2>${plural(due.reduce((a, s) => a + o.by.get(s.s).due.length, 0), "sentence")} to listen to again</h2>
    <div class="l-due">${due.slice(0, 4).map(s => `<a href="${link(s.p)}"><span>${esc(s.t)}</span><small>${o.by.get(s.s).due.length}</small></a>`).join("")}</div>${due.length > 4 ? `<p class="sub">and in ${plural(due.length - 4, "more sheet")}</p>` : ""}</section>` : ""}
  <details class="l-more" id="l-more"${prefs.more ? " open" : ""}><summary>More numbers</summary><div class="cols">
    <section><h3>Sentences a week</h3>${bars(o.weeks, o.weeks.map((_, i) => fmtDay(dayIso(wk - (7 - i) * 7))), 7, goal)}<p class="sub">The line is your goal now. A date is the Monday of the week.</p></section>
    <section><h3>Heard the first time</h3>${months.length ? months.map(([m, x]) => `<div class="l-row"><span>${MONTHS[m % 12]}${Math.floor(m / 12) === thisYear ? "" : " " + Math.floor(m / 12)}</span>${seg(x[0], 0, x[1])}<span><b>${Math.round(x[0] / x[1] * 100)}%</b> of ${num(x[1])}</span></div>`).join("") : '<p class="sub">Nothing yet.</p>'}
      <p class="sub">Only the first answer to each sentence. It also changes with how hard the videos are.</p></section></div>
    ${w ? `<h3>Words by level</h3><div class="legend"><span><i class="k-m"></i>can hear</span><span><i class="k-l"></i>can read</span><span><i class="k-n"></i>not yet</span></div>
      ${w.lv.map((x, i) => `<div class="l-row"><span>${LV5[i]}</span>${seg(x.heard, x.read - x.heard, x.all || 1)}<span><b>${num(x.heard)}</b>, ${num(x.read)} of ${num(x.all)}</span></div>`).join("")}
      <p class="sub">Heard, read, and all the words that stand in two or more sentences of the sheets. A word counts when it is in two or more sentences you can hear or read. Names and other words without a level are not counted.</p>` : ""}</details>`;
}
function sheetRow(s, f, o, pos, names) {
  const b = o.by.get(s.s), at = pos[s.p], done = at && at.m + 1 >= s.n;
  const info = `<span>${plural(s.n, "sentence")}</span>${f.name !== s.c ? `<span>${esc(s.c)}</span>` : ""}${at ? `<span class="at">${done ? "read to the end" : "at #" + esc(at.num || at.i + 1)}</span>` : ""}${b ? `<span>can hear ${b.heard}, can read ${b.heard + b.read}</span>` : ""}`;
  const text = `<div><div class="t">${esc(s.t)}</div><div class="m nums">${info}</div>`, find = esc(`${s.t} ${s.c} ${f.name} ${s.s}`.toLowerCase());
  if (!editing) return `<a class="l-sheet" href="${link(s.p)}" data-find="${find}">${text}${b || at ? (b ? seg(b.heard, b.read, s.n) : `<div class="l-seg"><i class="k-s" style="width:${Math.min(100, (at.m + 1) / s.n * 100)}%"></i></div>`) : ""}</div></a>`;
  return `<div class="l-sheet" data-p="${esc(s.p)}" data-find="${find}">${text}<div class="l-new" hidden><input type="text" placeholder="Name of the new folder" aria-label="Name of the new folder"><button data-l="movenew">Move</button></div></div>
    <select data-l="move" aria-label="Folder">${names.map(n => `<option value="${esc(n)}"${n === f.name ? " selected" : ""}>${esc(n)}</option>`).join("")}<option value="">New folder…</option></select></div>`;
}
function renderList() {
  const o = counts(words), pos = positions(), fs = folders(), names = editing ? folderNames() : [];
  const last = mine.filter(s => pos[s.p]).sort((a, b) => pos[b.p].t - pos[a.p].t)[0];
  box().innerHTML = `${editing ? "" : numbersHtml(o)}
  <section class="block"><div class="l-head"><h2>${plural(mine.length, "sheet")}, ${plural(mine.reduce((a, s) => a + s.n, 0), "sentence")}</h2>
      ${editing || !last ? "" : `<a class="l-last" href="${link(last.p)}"><b>Continue</b> <span>${esc(last.t)}</span> #${esc(pos[last.p].num || pos[last.p].i + 1)}</a>`}</div>
    <div class="wtools"><input type="search" id="l-find" placeholder="Search titles and channels" aria-label="Search titles and channels" value="${esc(query)}" autocomplete="off">
      <button data-l="edit" aria-pressed="${editing}">${editing ? "Done" : "Edit folders"}</button></div>
    ${editing ? `<div class="l-edit"><p class="sub">Change a folder's name, move it with ↑ ↓, or choose a folder for each sheet.</p>
      <div class="acts"><input type="text" id="l-newfolder" placeholder="Name of the new folder" aria-label="Name of the new folder"><button data-l="add">Add folder</button><button class="danger" data-l="reset">Back to one folder a channel</button></div></div>` : ""}
    ${fs.map((f, i) => `<section class="l-folder${!editing && layout.closed[f.name] ? " shut" : ""}" data-f="${esc(f.name)}">
      ${editing ? `<div class="l-fhead"><input type="text" data-l="name" value="${esc(f.name)}" aria-label="Folder name"><small>${f.sheets.length}</small>
        <button data-l="up" aria-label="Move up"${i ? "" : " disabled"}>↑</button><button data-l="down" aria-label="Move down"${i < fs.length - 1 ? "" : " disabled"}>↓</button>${f.sheets.length ? "" : '<button data-l="drop" aria-label="Remove the folder">×</button>'}</div>`
      : `<button class="l-fhead" data-l="fold" aria-expanded="${!layout.closed[f.name]}"><b>${esc(f.name)}</b><small>${f.sheets.length}</small></button>`}
      <div class="l-list">${f.sheets.map(s => sheetRow(s, f, o, pos, names)).join("") || '<p class="sub">Empty. Choose this folder at a sheet to put it here.</p>'}</div></section>`).join("")}
    <p class="empty" id="l-none" hidden>Nothing found.</p>
    <p class="sub l-foot">Each video belongs to its maker. The sheets are study notes for personal use: the words of a video, with a Japanese translation and notes.${LANG === "en" ? ` Word levels: CEFR-J 1.5 and the Octanove Vocabulary Profile (see <a href="#settings">Settings</a>).` : ""}</p></section>`;
  filterList();
}
function filterList() {
  const x = query.trim().toLowerCase();
  let any = false;
  each(".l-folder", f => {
    let n = 0;
    f.querySelectorAll(".l-sheet").forEach(s => { s.hidden = !!x && !s.dataset.find.includes(x); if (!s.hidden) n++; });
    f.hidden = !!x && !n;
    f.classList.toggle("shut", !x && !editing && !!layout.closed[f.dataset.f]);
    if (!f.hidden) any = true;
  });
  const none = $("#l-none");
  if (none) none.hidden = any;
}
const again = () => { const y = scrollY; renderList(); window.scrollTo(0, y); };

// ---------- reading a sheet (Markdown) ----------
function inline(s) {
  return s.split(/(`[^`]+`)/).map((x, i) => (i % 2 ? `<code>${esc(x.slice(1, -1))}</code>`
    : esc(x).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*\w])\*(?!\s)([^*]+?)\*(?!\*)/g, "$1<em>$2</em>"))).join("");
}
const lines2 = s => inline(s).replace(/\n/g, "<br>");
function blocks(lines) {   // paragraphs and lists
  const out = [];
  let para = null, list = null;
  const endPara = () => { if (para) { out.push({k: "p", t: para.join("\n")}); para = null; } };
  const endList = () => { if (list) { out.push({k: "ul", items: list}); list = null; } };
  for (const raw of lines) {
    if (!raw.trim()) { endPara(); endList(); continue; }
    const m = raw.match(/^(\s*)[-*+]\s+(.*)$/);
    if (m) { endPara(); (list = list || []).push({d: Math.min(2, Math.floor(m[1].replace(/\t/g, "    ").length / 2)), t: m[2]}); continue; }
    if (list && /^\s+\S/.test(raw)) { list[list.length - 1].t += " " + raw.trim(); continue; }
    endList();
    (para = para || []).push(raw.trim());
  }
  endPara(); endList();
  return out;
}
function parseSheet(md) {   // the first line = title · "動画: <URL>" before the sentences = the video · "### 12. sentence" · any other heading = a chapter
  const L = md.replace(/\r\n?/g, "\n").split("\n"), parts = [];
  let i = 0, video = "", cur = {k: "text", lines: []};
  while (i < L.length && !L[i].trim()) i++;
  const title = (L[i++] || "").replace(/^#+\s*/, "").trim();
  const push = () => { if (cur.k === "sent" || cur.lines.some(l => l.trim())) parts.push(cur); };
  for (; i < L.length; i++) {
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(L[i])) continue;
    let m = L[i].match(/^###\s+(\d+)\.\s*(.*)$/);
    if (m) { push(); cur = {k: "sent", num: m[1], en: m[2], lines: []}; continue; }
    m = L[i].match(/^#{1,4}\s+(.*)$/);
    if (m) { push(); parts.push({k: "chap", t: m[1]}); cur = {k: "text", lines: []}; continue; }
    m = !video && cur.k === "text" && L[i].match(/^\s*(?:動画|video|url)\s*[:：]\s*(https?:\/\/\S+)\s*$/i);
    if (m) { video = m[1]; continue; }
    cur.lines.push(L[i]);
  }
  push();
  return {title, video, parts};
}
const TAGS = [[/^(grammar|文法)$/i, "g"], [/^(word|words|単語|語彙|phrase|表現)$/i, "w"], [/^構造/, "s"]];
function noteHtml(it) {   // "grammar：", "構造（如何 以下）：" at the head of a note becomes a label
  const m = it.t.match(/^([A-Za-z]+|[぀-ヿ一-鿿][^：:`]{0,15})\s*[：:]\s*([\s\S]*)$/), hit = m && TAGS.find(([re]) => re.test(m[1]));
  return `<li class="d${it.d}">${m ? `<small class="${hit ? hit[1] : ""}">${esc(m[1])}</small>` : ""}<span>${inline(m ? m[2] : it.t)}</span></li>`;
}
function textHtml(lines) {
  return blocks(lines).map(b => (b.k === "p" ? `<p>${lines2(b.t)}</p>` : `<ul>${b.items.map(it => `<li>${inline(it.t)}</li>`).join("")}</ul>`)).join("");
}
function sentHtml(part, i) {
  let py = "", next = false;
  const tr = [], other = [], notes = [];
  for (const b of blocks(part.lines)) {
    if (b.k === "ul") { notes.push(...b.items); continue; }
    const t = b.t.trim(), bold = t.match(/^\*\*([\s\S]+)\*\*$/);
    if (/^\*\*\s*(日本語訳|訳|translation)\s*\*\*$/i.test(t)) { next = true; continue; }
    if (!py && !tr.length && !bold && /^\*[^*\s][\s\S]*\*$/.test(t)) { py = t.slice(1, -1); continue; }
    if (bold && !notes.length && !other.length) { tr.push(bold[1]); continue; }
    if ((next || !tr.length) && !notes.length) { tr.push(t); next = false; continue; }
    other.push(t);
  }
  return `<article class="l-s" id="s${i}" data-i="${i}" data-num="${esc(part.num)}"><div class="n">${esc(part.num)}</div><div>
    <p class="en" ${TL}><span>${inline(part.en)}</span></p>${py ? `<p class="py"><span>${inline(py)}</span></p>` : ""}
    ${tr.length ? `<div class="tr" lang="ja">${tr.map(t => `<p><span>${lines2(t)}</span></p>`).join("")}</div>` : ""}
    <div class="l-rec"><button class="peek" data-l="peek">Show the answer</button><div class="l-ans" role="group" aria-label="Sentence ${esc(part.num)}">${[3, 2, 1].map(r =>
      `<button data-l="ans" data-r="${r}" aria-pressed="false">${BUTTON[r]}</button>`).join("")}</div><span class="st nums"></span></div>
    ${other.map(t => `<p class="other" lang="ja"><span>${lines2(t)}</span></p>`).join("")}
    ${notes.length ? `<button class="nb" data-l="note">Notes ${notes.length}</button><ul class="notes" lang="ja">${notes.map(noteHtml).join("")}</ul>` : ""}</div></article>`;
}

// ---------- the page of a sheet ----------
function paintSentence(el, ev) {
  const T = day(), st = hearState(ev, T), now = st && st.d === T ? st.r : 0, was = st && !now ? `${fmtDay(dayIso(st.d))}: ${ANSWER[st.r]}` : "";
  el.querySelectorAll('[data-l="ans"]').forEach(b => b.setAttribute("aria-pressed", +b.dataset.r === now));
  el.querySelector(".st").innerHTML = !st ? "" : st.heard ? `<b>You can hear this.</b> ${was}`
    : st.due && !now ? `<b class="due">Listen again.</b> ${was}` : `${was ? was + ". " : ""}Listen again from ${fmtDay(dayIso(Math.max(st.from, T + 1)))}`;
}
function paintSheet(s) {
  const el = $("#l-sum");
  if (!el) return;
  const o = counts(), b = o.by.get(s.s) || {heard: 0, read: 0, due: []}, name = i => { const x = $("#s" + (i - 1)); return x ? x.dataset.num : i; };
  el.innerHTML = `${seg(b.heard, b.read, s.n)}<p class="sub nums">You can hear <b>${b.heard}</b> and read <b>${b.heard + b.read}</b> of ${plural(s.n, "sentence")}. This week: <b>${o.total}</b> of ${loadGoal()}.</p>
    ${b.due.length ? `<p class="l-jump nums">Listen again: ${b.due.slice(0, 30).map(i => `<a href="#" data-l="jump" data-i="${i - 1}">${esc(name(i))}</a>`).join("")}${b.due.length > 30 ? "…" : ""}</p>` : ""}`;
  $("#l-week").textContent = `${o.total} of ${loadGoal()} this week`;
}
function paintAnswers(s) {
  const rec = loadRec()[s.s] || {};
  each(".l-s", el => paintSentence(el, rec[+el.dataset.i + 1]));
  paintSheet(s);
}
function applyPrefs() {
  const v = $("#l-page");
  if (!v) return;
  for (const [k, c] of [["en", "no-en"], ["tr", "no-tr"], ["notes", "no-notes"]]) {
    v.classList.toggle(c, !prefs[k]);
    v.querySelector(`[data-l="${k}"]`).setAttribute("aria-pressed", !!prefs[k]);
  }
  v.style.setProperty("--z", ZOOM[prefs.z] || 1);
}
async function openSheet() {
  const p = path, s = byPath(p), msg = t => { box().innerHTML = `<div class="empty">${t}</div><p><a href="#listening">All sheets</a></p>`; };
  if (!s) return msg("This sheet was not found.");
  if (s.l !== LANG) return location.replace(otherPage(link(p)));
  if (!cache.has(p)) {
    box().innerHTML = '<div class="empty">Loading…</div>';
    try { cache.set(p, await (await get(p.split("/").map(encodeURIComponent).join("/"))).text()); }
    catch (e) { if (route === "listening" && path === p) msg(`The sheet did not load (${esc(e.message)}).`); return; }
    if (route !== "listening" || path !== p) return;   // gone to another page while waiting
  }
  const doc = parseSheet(cache.get(p)), title = doc.title || s.t, folder = folderOf(s), at = positions()[p];
  const find = "https://www.youtube.com/results?search_query=" + encodeURIComponent((s.c === UNSORTED ? "" : s.c + " ") + title);
  let i = 0;
  document.title = title;
  box().innerHTML = `<div id="l-page"><div class="l-bar"><a href="#listening">← <span>All sheets</span></a><span id="l-week" class="sub nums"></span>
      <button data-l="en" title="Show or hide the sentences">${SHOWN}</button><button data-l="tr" title="Show or hide the Japanese">日本語</button><button data-l="notes" title="Show or hide the notes">Notes</button>
      <button data-l="small" aria-label="Smaller text">A−</button><button data-l="large" aria-label="Larger text">A+</button></div>
    <header class="l-title"><h1 ${TL}>${inline(title)}</h1><p class="sub">${esc(folder)}${s.c !== folder ? `, ${esc(s.c)}` : ""} · <a href="${esc(doc.video || find)}" target="_blank" rel="noopener">${doc.video ? "Watch the video ↗" : "Find the video on YouTube ↗"}</a></p><div id="l-sum"></div></header>
    ${at && at.i > 0 ? `<div class="l-resume"><span>You read up to <b>#${esc(at.num || at.i + 1)}</b>.</span><button data-l="resume">Go there</button></div>` : ""}
    <p class="sub l-help">Press <b>${SHOWN}</b> above to hide the sentences. Listen to the video, press <b>Show the answer</b>, and mark what happened. Press the same button again to take it back. A sentence you missed counts as heard when you hear it ${LGAP} days later or more.</p>
    ${doc.parts.map(x => (x.k === "text" ? `<div class="l-text">${textHtml(x.lines)}</div>` : x.k === "chap" ? `<h2 class="l-chap">${inline(x.t)}</h2>` : sentHtml(x, i++))).join("")}
    <p class="l-end"><a href="#listening">All sheets</a></p></div>`;
  paintAnswers(s);
  applyPrefs();
  window.scrollTo(0, 0);
  track(p, i);
}
function track(p, n) {   // keeps the place you are reading: the sentence near the top. Opening a sheet does not change it, moving does
  armed = false;
  const seen = new Set();
  io = new IntersectionObserver(es => {
    for (const e of es) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); }
    if (!armed || !seen.size) return;
    const top = [...seen].reduce((a, b) => (a.offsetTop <= b.offsetTop ? a : b)), i = +top.dataset.i;
    clearTimeout(posT);
    posT = setTimeout(() => { const all = positions(), was = all[p]; all[p] = {i, num: top.dataset.num, m: Math.max(was ? was.m : 0, i), n, t: Date.now()}; store("pos", all); }, 300);
  }, {rootMargin: "-18% 0px -67% 0px"});
  each(".l-s", el => io.observe(el));
}
for (const e of ["wheel", "touchmove", "keydown", "pointerdown"]) addEventListener(e, () => { armed = true; }, {passive: true});
const toSentence = i => { const el = $("#s" + i); armed = true; if (el) el.scrollIntoView({behavior: CALM.matches ? "auto" : "smooth", block: "start"}); };
function reveal(el) { el.classList.add("open"); el.querySelector('[data-l="ans"]').focus({preventScroll: true}); }

// ---------- what the rest of the page uses ----------
function render(p) {   // p = "" the list, or the path of a sheet
  if (io) { io.disconnect(); io = null; }
  back = !p && !!path; path = p;
  layout = cleanLayout(lread("layout"));
  if (!all) {
    box().innerHTML = '<div class="empty">Loading…</div>';
    loadList().then(() => {
      if (route !== "listening") return;
      if (all) return render(path);
      box().innerHTML = `<div class="empty">The list of sheets did not load (${esc(loadErr)}).</div><p><button data-l="retry">Try again</button></p>`;
    });
    return;
  }
  if (p) return openSheet();
  document.title = TITLE;
  renderList();
  if (!words) loadWords().then(() => { if (route === "listening" && !path && !busy()) again(); });
}
const busy = () => editing || !!(document.activeElement && document.activeElement.closest("#view input, #view select"));
function repaint() {   // a new day, another tab, or another device
  layout = cleanLayout(lread("layout"));
  if (!all || route !== "listening") return;
  if (path) { const s = byPath(path); if (s) paintAnswers(s); } else if (!busy()) again();
}
function click(ev) {
  const t = ev.target, b = t.closest("[data-l]"), a = b && b.dataset.l;
  if (!b || a === "move" || a === "name") {
    const el = t.closest(".l-s");
    if (el && t.closest(".en, .py, .tr, .other") && !String(getSelection())) {
      if (!prefs.en && !el.classList.contains("open")) reveal(el);
      else if (!prefs.tr && t.closest(".tr")) el.classList.toggle("open-tr");
    }
    return;
  }
  const el = b.closest(".l-s"), s = byPath(path), fold = b.closest(".l-folder"), f = fold && fold.dataset.f;
  if (a === "ans") { answer(s.s, +el.dataset.i + 1, +b.dataset.r); paintSentence(el, (loadRec()[s.s] || {})[+el.dataset.i + 1]); return paintSheet(s); }
  if (a === "peek") return reveal(el);
  if (a === "note") return el.classList.toggle("open-notes");
  if (a === "jump") { ev.preventDefault(); return toSentence(b.dataset.i); }
  if (a === "resume") { const at = positions()[path]; if (at) toSentence(at.i); return b.parentNode.remove(); }
  if (a === "retry") return render(path);
  if (["en", "tr", "notes", "small", "large"].includes(a)) {
    if (a === "small" || a === "large") prefs.z = Math.max(0, Math.min(ZOOM.length - 1, (prefs.z | 0) + (a === "large" ? 1 : -1)));
    else { prefs[a] = !prefs[a]; each(".l-s", x => x.classList.remove(...(a === "en" ? ["open", "open-tr"] : a === "tr" ? ["open-tr"] : ["open-notes"]))); }
    store("prefs", prefs);
    return applyPrefs();
  }
  if (a === "fold") {
    if (layout.closed[f]) delete layout.closed[f]; else layout.closed[f] = true;
    store("layout", layout);
    b.setAttribute("aria-expanded", !layout.closed[f]);
    return fold.classList.toggle("shut", !!layout.closed[f]);
  }
  if (a === "edit") editing = !editing;
  else if (a === "up" || a === "down") shiftFolder(f, a === "up" ? -1 : 1);
  else if (a === "drop") dropFolder(f);
  else if (a === "add") { const i = $("#l-newfolder"); if (!addFolder(i.value)) { i.focus(); return i.select(); } }
  else if (a === "movenew") { const row = b.closest(".l-sheet"), v = row.querySelector(".l-new input").value; if (!v.trim()) return; moveSheet(row.dataset.p, v); }
  else if (a === "reset") {
    if (Date.now() - resetAt > 4000) { resetAt = Date.now(); b.textContent = "Press again to confirm"; return; }
    resetAt = 0; layout = cleanLayout(null); store("layout", layout);
  }
  again();
}
function change(ev) {
  const t = ev.target, a = t.dataset.l;
  if (t.id === "l-goal") {
    const x = t.value.normalize("NFKC").trim(), v = /^\d+$/.test(x) ? +x : 0, g = lread("goal");
    if (!goodGoal(v)) { t.value = loadGoal(); return toast(`The goal is a whole number from 1 to ${num(LGOAL_MAX)}.`); }
    if (store("goal", Object.assign({}, isObj(g) ? g : {}, {[LGOAL_KEY]: v}))) toast("Saved.");
    return route === "listening" ? again() : undefined;
  }
  if (a === "name") { if (renameFolder(t.closest(".l-folder").dataset.f, t.value)) again(); else t.value = t.closest(".l-folder").dataset.f; }
  if (a === "move") {
    const row = t.closest(".l-sheet");
    if (t.value) { moveSheet(row.dataset.p, t.value); return again(); }
    row.querySelector(".l-new").hidden = false; row.querySelector(".l-new input").focus();
  }
}
box().addEventListener("toggle", ev => { if (ev.target.id === "l-more" && ev.target.open !== !!prefs.more) { prefs.more = ev.target.open; store("prefs", prefs); } }, true);
box().addEventListener("input", ev => { if (ev.target.id === "l-find") { query = ev.target.value; filterList(); } });
box().addEventListener("keydown", ev => {
  const t = ev.target;
  if (ev.key !== "Enter" || ev.isComposing || t.tagName !== "INPUT") return;
  if (t.id === "l-newfolder") $('[data-l="add"]').click();
  else if (t.closest(".l-new")) t.closest(".l-new").querySelector("button").click();
  else if (t.dataset.l === "name" || t.id === "l-goal") t.blur();
});
return {render, repaint, click, change, load: loadList, week: () => (all ? counts().total : null), leave() { if (!path) listTop = scrollY; }, away() { path = ""; if (io) { io.disconnect(); io = null; } }, top: () => { const y = back ? listTop : 0; back = false; return y; }};
})();
const renderListening = () => LS.render(sheetPath);
