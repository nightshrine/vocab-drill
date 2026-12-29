// ====================================================================================================
// Sync between devices through secret GitHub Gists. Optional: nothing is sent unless a token is saved.
// One token for everything. Each record has its own Gist: English, Chinese, and Listening (both languages).
// The token stays in this browser (…:sync), never in a record, a backup file or a Gist.
// A three-way merge: "base" is the record both sides had at the last sync on this device.
// ====================================================================================================
const stable = x => JSON.stringify(x, (k, v) => (v && typeof v === "object" && !Array.isArray(v)
  ? Object.keys(v).sort().reduce((o, i) => { o[i] = v[i]; return o; }, {}) : v));
const same = (a, b) => stable(a) === stable(b);
function mergeRecords(base, mine, theirs) {
  const one = (b, m, r) => (!base ? (r === undefined ? m : r) : same(m, b) ? r : m);
  const each = (name, fn) => {
    const b = (base && base[name]) || {}, m = mine[name] || {}, r = theirs[name] || {}, o = {};
    for (const k of new Set([...Object.keys(b), ...Object.keys(m), ...Object.keys(r)])) {
      const v = fn(b[k], m[k], r[k], k);
      if (v !== undefined) o[k] = v;
    }
    return o;
  };
  const newer = (a, b) => cmp(a[1] > a[3] ? a[1] : a[3], b[1] > b[3] ? b[1] : b[3]) || a[2] - b[2] || a[0] - b[0];
  // a field that the base does not have yet came with a newer page: it counts as unchanged while it holds the first value, so that it does not win over a goal set on another device
  const first = blank(), field = (b, m, r, d) => (r === undefined ? m : one(b === undefined && m !== undefined ? d : b, m, r));
  const out = {};
  for (const k of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
    const v = field(base && base[k], mine[k], theirs[k], first[k]);
    if (v !== undefined) out[k] = v;
  }
  const later = (b, m, r) => {
    if (base && same(m, b)) return r;
    if (base && same(r, b)) return m;
    if (!m || !r) return m || r;
    return newer(m, r) >= 0 ? m : r;                        // both changed: the one studied later
  };
  out.w = each("w", (b, m, r, k) => (BY[k] ? later(b, m, r) : r));   // a word this copy of the page does not have yet: theirs
  if (SPLIT) out.gw = each("gw", later);
  for (const name of ["days", "gdays"])
    out[name] = each(name, (b, m, r) => (base ? Math.max(0, (m || 0) + (r || 0) - (b || 0)) : Math.max(m || 0, r || 0)) || undefined);
  for (const name of ["log", "glog"]) {
    const map = s => Object.fromEntries((s && s[name]) || []), bl = map(base), ml = map(mine), rl = map(theirs);
    out[name] = [...new Set([...Object.keys(ml), ...Object.keys(rl), ...Object.keys(bl)])].sort()
      .map(d => [d, name === "glog" && ml[d] >= 0 && rl[d] >= 0 ? Math.max(ml[d], rl[d]) : one(bl[d], ml[d], rl[d])]).filter(x => x[1] !== undefined);
  }
  out.got = each("got", (b, m, r) => Math.max(m || 0, r || 0));
  out.set = each("set", (b, m, r, k) => field(b, m, r, first.set[k]));
  if (!base) { out.cur = mine.cur || theirs.cur || null; out.gcur = mine.gcur || theirs.gcur || null; }
  return out;
}
function makeSync(env, box) {   // env: fetch, store (like localStorage), alone(name, fn), get(), put(record), note(state, text)
  const SYNC_KEY = box.key + ":sync", BASE_KEY = box.key + ":sync-base", TRY_KEY = box.key + ":sync-try", GIST_FILE = box.file, GIST_DESC = box.desc;
  const read = k => { try { return JSON.parse(env.store.getItem(k)); } catch (e) { return null; } };
  let running = null, again = false;
  async function api(cfg, path, method, body) {
    const res = await env.fetch("https://api.github.com" + path, {method: method || "GET", cache: "no-store",
      headers: {Accept: "application/vnd.github+json", Authorization: "Bearer " + cfg.token},
      body: body && JSON.stringify(body)});
    if (!res.ok) {
      let why = "";
      try { why = String((await res.json()).message || ""); } catch (x) {}
      const e = new Error(res.status === 401 ? "The token is wrong or has expired."
        : /rate limit/i.test(why) ? "GitHub's hourly limit is reached. It will sync later."
        : "GitHub refused (" + res.status + "): " + (why.slice(0, 120) || "no reason given"));
      e.status = res.status;
      throw e;
    }
    return res.json();
  }
  async function findGist(cfg) {
    let found = null;
    for (let page = 1; page <= 10; page++) {
      const list = await api(cfg, "/gists?per_page=100&page=" + page);
      for (const g of list) if (g.description === GIST_DESC && g.files[GIST_FILE]
        && (!found || g.created_at < found.created_at)) found = g;
      if (list.length < 100) break;
    }
    return found && found.id;
  }
  async function pullPush() {
    const cfg = read(SYNC_KEY);
    if (!cfg) return;
    env.note("busy");
    let gist = null;
    if (cfg.gist) {
      try { gist = await api(cfg, "/gists/" + cfg.gist); }
      catch (e) { if (e.status !== 404) throw e; cfg.gist = ""; env.store.removeItem(BASE_KEY); env.store.removeItem(TRY_KEY); }
    }
    if (!cfg.gist) {
      cfg.gist = await findGist(cfg);
      if (cfg.gist) gist = await api(cfg, "/gists/" + cfg.gist);
    }
    let theirs = null;
    const f = gist && gist.files[GIST_FILE];
    if (f) {
      const text = f.truncated ? await (await env.fetch(f.raw_url, {cache: "no-store"})).text() : f.content;
      theirs = JSON.parse(text);
      if (!box.ok(theirs)) throw new Error("The Gist does not hold a record of this app.");
    }
    const now = read(SYNC_KEY);
    if (!now || now.token !== cfg.token) return;            // disconnected while waiting
    const mine = JSON.parse(JSON.stringify(env.get()));
    // got = {device: how many times it has sent}. When no answer came back to the last sending, this tells whether it arrived
    const me = cfg.me = cfg.me || Math.random().toString(36).slice(2, 10), sent = read(TRY_KEY), times = x => (x && x.got && x.got[me]) || 0;
    const base = sent && times(theirs) === times(sent) ? sent : read(BASE_KEY);
    const merged = theirs ? box.merge(base, mine, theirs) : mine;
    if (theirs) {
      if (!same(merged, mine)) env.put(JSON.parse(JSON.stringify(merged)));
      env.store.setItem(BASE_KEY, JSON.stringify(theirs));  // from here on this device holds all of theirs, even if sending fails
    }
    if (!theirs || !same(merged, theirs)) {
      merged.got = Object.assign({}, merged.got, {[me]: Math.max(times(theirs), times(sent), times(merged)) + 1});
      env.got(merged.got);
      env.store.setItem(SYNC_KEY, JSON.stringify(cfg));
      env.store.setItem(TRY_KEY, JSON.stringify(merged));
      const files = {[GIST_FILE]: {content: JSON.stringify(merged)}};
      if (cfg.gist) await api(cfg, "/gists/" + cfg.gist, "PATCH", {files});
      else cfg.gist = (await api(cfg, "/gists", "POST", {description: GIST_DESC, public: false, files})).id;
    }
    const still = read(SYNC_KEY);
    if (!still || still.token !== cfg.token) return;        // disconnected while sending
    env.store.setItem(BASE_KEY, JSON.stringify(merged));
    env.store.removeItem(TRY_KEY);
    cfg.at = Date.now();
    env.store.setItem(SYNC_KEY, JSON.stringify(cfg));
    env.note("ok");
  }
  function run() {
    if (running) { again = true; return running; }
    running = env.alone("sync " + box.key, pullPush).catch(e => env.note("error", e instanceof TypeError || e.name === "TimeoutError" ? "Offline. It will sync later." : e.message))
      .then(() => { running = null; if (again) { again = false; return run(); } });
    return running;
  }
  return {
    run,
    config: () => read(SYNC_KEY),
    connect(token) { env.store.setItem(SYNC_KEY, JSON.stringify({token, gist: ""})); env.store.removeItem(BASE_KEY); env.store.removeItem(TRY_KEY); return run(); },
    disconnect() { env.store.removeItem(SYNC_KEY); env.store.removeItem(BASE_KEY); env.store.removeItem(TRY_KEY); }
  };
}

/*@en*/
const WORD_BOX = {key: "vocab-app", file: "vocab-progress.json", desc: "vocab-app progress (synced by Vocab Drill)",
/*@zh*/
const WORD_BOX = {key: "vocab-zh", file: "vocab-zh-progress.json", desc: "vocab-zh progress (synced by Vocab Drill, Chinese)",
/*@end*/
  ok: x => isObj(x) && isObj(x.w) && (x.app || "vocab-app") === APP, merge: mergeRecords};

// ---------- one token for the three records ----------
const SYNC_PARTS = ["vocab-app", "vocab-zh", "lsheets"];
function shareToken(store) {   // the token that worked last goes to every part. A part that had none starts without a base, like a new device
  const read = k => { try { const c = JSON.parse(store.getItem(k + ":sync")); return c && c.token ? c : null; } catch (e) { return null; } };
  const best = SYNC_PARTS.map(read).filter(Boolean).sort((a, b) => (b.at || 0) - (a.at || 0))[0];
  if (!best) return false;
  for (const k of SYNC_PARTS) {
    const c = read(k);
    if (!c || c.token !== best.token) store.setItem(k + ":sync", JSON.stringify(c ? Object.assign(c, {token: best.token}) : {token: best.token, gist: ""}));
    if (!c) for (const x of [":sync-base", ":sync-try"]) store.removeItem(k + x);
  }
  return true;
}
function forgetToken(store) { for (const k of SYNC_PARTS) for (const x of [":sync", ":sync-base", ":sync-try"]) store.removeItem(k + x); }
