{
const S = window.S2S;
const TIERS = [
  { key: "beginner", label: "Beginner" },
  { key: "intermediate", label: "Intermediate" },
  { key: "advanced", label: "Advanced" }
];
const KEY = "s2s_v3";
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* ---------- state ---------- */
function blank() { return { topics: {}, last: "", path: "all" }; }
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.topics) return s;
  } catch (e) {}
  const s = blank();
  try { // carry over level choices from the previous version of the site
    const old = JSON.parse(localStorage.getItem("s2s_progress_v2")) || {};
    Object.keys(old).forEach(id => {
      const a = old[id] && old[id].active;
      if (TIERS.some(t => t.key === a)) s.topics[id] = { tier: a, checks: {} };
    });
  } catch (e) {}
  return s;
}
let st = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
function ts(id) { return st.topics[id] || (st.topics[id] = { tier: "beginner", checks: {} }); }
function tierOf(id) { const t = st.topics[id]; return t && t.tier ? t.tier : "beginner"; }
function checks(id, tier) { const t = ts(id); return t.checks[tier] || (t.checks[tier] = []); }
function tierData(id, tier) { const T = S.topics[id]; return T && T.tiers[tier] ? parsed(id, tier) : null; }
function prog(id, tier) {
  const d = tierData(id, tier || tierOf(id));
  if (!d || !d.checks.length) return { done: 0, total: 0 };
  const c = (st.topics[id] && st.topics[id].checks[tier || tierOf(id)]) || [];
  return { done: c.filter(i => i < d.checks.length).length, total: d.checks.length };
}

/* ---------- content parser ---------- */
function inline(s) {
  return s.split("§").map((part, i) => {
    if (i % 2) return "<code>" + esc(part) + "</code>";
    let h = esc(part);
    h = h.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    h = h.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    return h;
  }).join("");
}
function blocks(lines) {
  let out = "", i = 0;
  const isSpecial = l => /^(~~~|#{2,3} |- |\d+\. |> |!> )/.test(l) || l.includes("¦");
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith("~~~")) {
      const lang = l.slice(3).trim(); const code = []; i++;
      while (i < lines.length && !lines[i].startsWith("~~~")) code.push(lines[i++]);
      i++;
      out += '<div class="code">' + (lang ? '<span class="lang">' + esc(lang) + "</span>" : "") +
        '<button class="copy" type="button">Copy</button><pre><code>' + esc(code.join("\n")) + "</code></pre></div>";
    } else if (/^#{2,3} /.test(l)) {
      const n = l.startsWith("### ") ? 3 : 2;
      out += "<h" + n + ">" + inline(l.slice(n + 1)) + "</h" + n + ">"; i++;
    } else if (l.startsWith("- ")) {
      let h = "<ul>";
      while (i < lines.length && lines[i].startsWith("- ")) {
        let item = lines[i++].slice(2);
        while (i < lines.length && lines[i].startsWith("  ") && lines[i].trim()) item += " " + lines[i++].trim();
        h += "<li>" + inline(item) + "</li>";
      }
      out += h + "</ul>";
    } else if (/^\d+\. /.test(l)) {
      let h = "<ol>";
      while (i < lines.length && /^\d+\. /.test(lines[i])) {
        let item = lines[i++].replace(/^\d+\. /, "");
        while (i < lines.length && lines[i].startsWith("  ") && lines[i].trim()) item += " " + lines[i++].trim();
        h += "<li>" + inline(item) + "</li>";
      }
      out += h + "</ol>";
    } else if (l.includes("¦")) {
      const rows = [];
      while (i < lines.length && lines[i].includes("¦")) rows.push(lines[i++].trim().replace(/^¦|¦$/g, "").split("¦").map(c => c.trim()));
      out += '<div class="scroll"><table><thead><tr>' + rows[0].map(c => "<th>" + inline(c) + "</th>").join("") +
        "</tr></thead><tbody>" + rows.slice(1).map(r => "<tr>" + r.map(c => "<td>" + inline(c) + "</td>").join("") + "</tr>").join("") +
        "</tbody></table></div>";
    } else if (l.startsWith("> ") || l.startsWith("!> ")) {
      const w = l.startsWith("!"); const pre = w ? "!> " : "> "; const t = [];
      while (i < lines.length && lines[i].startsWith(pre)) t.push(lines[i++].slice(pre.length));
      out += '<p class="' + (w ? "warn" : "note") + '">' + inline(t.join(" ")) + "</p>";
    } else {
      const t = [];
      while (i < lines.length && lines[i].trim() && !isSpecial(lines[i])) t.push(lines[i++].trim());
      out += "<p>" + inline(t.join(" ")) + "</p>";
    }
  }
  return out;
}
const cache = {};
function parsed(id, tier) {
  const k = id + "/" + tier;
  if (cache[k]) return cache[k];
  const raw = S.topics[id].tiers[tier].replace(/\$\\\{/g, "${").replace(/\r/g, "");
  const d = { time: "", goals: [], lesson: [], ex: [], project: [], res: [], checks: [] };
  let mode = "lesson", cur = null, fence = false;
  raw.split("\n").forEach(line => {
    if (line.startsWith("~~~")) fence = !fence;
    const m = !fence && line.match(/^@(time|goal|check|res|ex|hint|sol|project|lesson)\b\s?(.*)$/);
    if (!m) {
      if (mode === "lesson") d.lesson.push(line);
      else if (mode === "project") d.project.push(line);
      else if (cur) cur[mode].push(line);
      return;
    }
    const [, k2, v] = m;
    if (k2 === "time") d.time = v;
    else if (k2 === "goal") d.goals.push(v);
    else if (k2 === "check") d.checks.push(v);
    else if (k2 === "res") {
      const p = v.split("|").map(x => x.trim());
      d.res.push({ type: p[0], name: p[1], url: p[2], note: p[3] || "" });
    } else if (k2 === "ex") { cur = { q: [], hint: [], sol: [] }; d.ex.push(cur); mode = "q"; if (v) cur.q.push(v); }
    else if (k2 === "hint" || k2 === "sol") { mode = k2; if (v && cur) cur[k2].push(v); }
    else if (k2 === "project") { mode = "project"; cur = null; if (v) d.project.push(v); }
    else if (k2 === "lesson") { mode = "lesson"; cur = null; }
  });
  return (cache[k] = d);
}

/* ---------- helpers ---------- */
function allIds() { return S.tracks.flatMap(t => t.topics).filter(id => S.topics[id]); }
function pathObj() { return S.paths.find(p => p.id === st.path) || null; }
function order() { const p = pathObj(); return p ? p.topics.filter(id => S.topics[id]) : allIds(); }
function trackOf(id) { return S.tracks.find(t => t.topics.includes(id)); }
function pct(p) { return p.total ? Math.round(100 * p.done / p.total) : 0; }

function meter() {
  let d = 0, t = 0;
  order().forEach(id => { const p = prog(id); d += p.done; t += p.total; });
  const v = t ? Math.round(100 * d / t) : 0;
  $("#meter-t").textContent = v + "% done" + (pathObj() ? " on this path" : "");
  $("#meter-b").style.width = v + "%";
}

/* ---------- sidebar ---------- */
let q = "";
function topicLink(id, cur, num) {
  const T = S.topics[id], p = prog(id);
  const full = p.total && p.done === p.total;
  const lab = TIERS.find(t => t.key === tierOf(id)).label.slice(0, 3);
  return '<li><a href="#' + id + '"' + (id === cur ? ' class="on" aria-current="page"' : "") + ">" +
    (num ? '<span class="n' + (full ? " ok" : "") + '">' + num + "</span>" : "") +
    '<span class="nm">' + esc(T.title) + '</span><span class="st">' + lab + " · " + pct(p) + "%</span></a></li>";
}
function side(cur) {
  const p = pathObj();
  let h = '<a class="side-home' + (!cur ? " on" : "") + '" href="#home">Home</a>' +
    '<label class="field">Goal path<select id="path"><option value="all">All topics</option>' +
    S.paths.map(x => '<option value="' + x.id + '"' + (x.id === st.path ? " selected" : "") + ">" + esc(x.title) + "</option>").join("") +
    '</select></label><label class="field">Find a topic<input id="q" type="search" placeholder="e.g. docker, joins" value="' + esc(q) + '"></label>';
  const match = id => { if (!q) return true; const T = S.topics[id]; return (T.title + " " + T.blurb + " " + id).toLowerCase().includes(q.toLowerCase()); };
  if (p && !q) {
    h += '<div class="grp"><b>' + esc(p.title) + ' path</b><ul class="tl">' + p.topics.filter(id => S.topics[id]).map((id, i) => topicLink(id, cur, i + 1)).join("") + "</ul></div>";
    const rest = allIds().filter(id => !p.topics.includes(id));
    h += '<details class="more grp"' + (rest.includes(cur) ? " open" : "") + "><summary>Other topics (" + rest.length + ')</summary><ul class="tl">' + rest.map(id => topicLink(id, cur)).join("") + "</ul></details>";
  } else {
    S.tracks.forEach(t => {
      const ids = t.topics.filter(id => S.topics[id] && match(id));
      if (ids.length) h += '<div class="grp"><b>' + esc(t.title) + '</b><ul class="tl">' + ids.map(id => topicLink(id, cur)).join("") + "</ul></div>";
    });
    if (q && !allIds().some(match)) h += '<p class="field">No topic matches.</p>';
  }
  const el = $("#side"), y = el.scrollTop, hadFocus = document.activeElement && document.activeElement.id === "q";
  el.innerHTML = h; el.scrollTop = y;
  if (hadFocus) { const i = $("#q"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
}

/* ---------- home ---------- */
function home() {
  const last = st.last && S.topics[st.last] ? st.last : "";
  let h = '<section class="band"><h1>Sequence to System</h1><p>Short lessons, exercises with hints and solutions, and checklists for growing from bioinformatics into pipeline engineering, data work and AI agents. Pick a goal path, choose your level in each topic, and work on one topic at a time.</p></section>';
  if (last) {
    const p = prog(last);
    h += '<div class="cont"><div><small>Continue where you left off</small><b>' + esc(S.topics[last].title) + "</b> · " +
      TIERS.find(t => t.key === tierOf(last)).label + " · " + pct(p) + '% done</div><a class="btn main" href="#' + last + '">Continue</a></div>';
  }
  h += '<h2>Choose a goal path</h2><p>Paths only set an order. You can open any topic at any time, and every topic has three levels, so you never have to sit through basics you already know.</p><div class="paths">';
  S.paths.forEach(p => {
    const ids = p.topics.filter(id => S.topics[id]);
    let d = 0, t = 0; ids.forEach(id => { const x = prog(id); d += x.done; t += x.total; });
    h += '<div class="pcard' + (p.id === st.path ? " on" : "") + '"><h3>' + esc(p.title) + "</h3><p>" + esc(p.text) + '</p><ol class="steps">' +
      ids.map(id => "<li>" + esc(S.topics[id].title) + "</li>").join("") + '</ol><div class="bar"><i style="width:' + (t ? Math.round(100 * d / t) : 0) + '%"></i></div>' +
      '<button class="btn' + (p.id === st.path ? " main" : "") + '" type="button" data-path="' + p.id + '">' + (p.id === st.path ? "Following this path" : "Follow this path") + "</button></div>";
  });
  h += "</div>";
  h += '<h2>How each topic works</h2><ol class="rules">' +
    "<li><b>Pick your level.</b> Each topic has Beginner, Intermediate and Advanced. Not sure? Open “Not sure which level?” and tick what you can already do.</li>" +
    "<li><b>Read the lesson, then type every example yourself.</b> Copy buttons are there for long commands; short ones are worth typing.</li>" +
    "<li><b>Do the exercises before opening hints.</b> Try for 15 minutes, then open the hint, then the solution.</li>" +
    "<li><b>Build the project.</b> Put it in a public GitHub repository; this becomes your portfolio.</li>" +
    "<li><b>Tick the checklist only when you can do it without help.</b> Your ticks are saved in this browser. Use “Save &amp; restore” to move them to another device.</li></ol>";
  h += '<h2>Working without AI</h2><ol class="rules">' +
    "<li>Read the error message to the end before searching. Most say exactly what is wrong.</li>" +
    "<li>Search the official documentation first (§--help§, §man§, §help()§, docs sites).</li>" +
    "<li>If you use an assistant, ask it to explain, not to write. Then close it and write the code yourself.</li>" +
    "<li>Keep a personal notes file of commands and fixes. Writing it down is what makes it stick.</li></ol>";
  return h.replace(/§(.+?)§/g, "<code>$1</code>");
}

/* ---------- topic ---------- */
function topicView(id) {
  const T = S.topics[id], tier = tierOf(id), d = parsed(id, tier), tr = trackOf(id);
  const done = checks(id, tier);
  let h = '<div class="crumb">' + esc(tr ? tr.title : "") + "</div><h1>" + esc(T.title) + '</h1><p class="lede">' + esc(T.blurb) + "</p>";
  h += '<div class="seg" role="group" aria-label="Level">' + TIERS.map(t => {
    const p = prog(id, t.key);
    return '<button type="button" data-tier="' + t.key + '" aria-pressed="' + (t.key === tier) + '"><b>' + t.label + "</b><small>" +
      (p.total && p.done === p.total ? '<span class="ok">Complete</span>' : p.done ? p.done + " of " + p.total + " done" : esc(parsed(id, t.key).time)) + "</small></button>";
  }).join("") + "</div>";
  const b = parsed(id, "beginner").goals, m = parsed(id, "intermediate").goals;
  h += '<details class="place"><summary>Not sure which level? Tick what you can already do</summary><p>Beginner level covers:</p>' +
    b.map((g, i) => '<label><input type="checkbox" data-pl="b' + i + '"><span>' + inline(g) + "</span></label>").join("") +
    "<p>Intermediate level covers:</p>" +
    m.map((g, i) => '<label><input type="checkbox" data-pl="m' + i + '"><span>' + inline(g) + "</span></label>").join("") +
    '<p id="pl-out" aria-live="polite">Start with Beginner.</p></details>';
  const p = prog(id);
  h += '<div class="meta"><span>Time: ' + esc(d.time) + "</span><span>" + p.done + " of " + p.total + ' checklist items</span><div class="bar"><i style="width:' + pct(p) + '%"></i></div></div>';
  h += '<div class="goal"><b>By the end you can</b><ul>' + d.goals.map(g => "<li>" + inline(g) + "</li>").join("") + "</ul></div>";
  h += '<article class="lesson">' + blocks(d.lesson);
  if (d.ex.length) {
    h += '<h2 id="exercises">Exercises</h2><ol class="ex">' + d.ex.map(e =>
      '<li><div class="q">' + blocks(e.q) + "</div>" +
      (e.hint.length ? "<details><summary>Hint</summary><div>" + blocks(e.hint) + "</div></details>" : "") +
      (e.sol.length ? "<details><summary>Solution</summary><div>" + blocks(e.sol) + "</div></details>" : "") + "</li>").join("") + "</ol>";
  }
  if (d.project.length) h += '<h2 id="project">Project</h2><div class="proj">' + blocks(d.project) + "</div>";
  h += "</article>";
  if (d.res.length) h += '<h2 id="resources">Go deeper</h2><ul class="res">' + d.res.map(r =>
    '<li><span class="k">' + esc(r.type) + '</span><a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.name) + "</a>" + (r.note ? "<span>" + inline(r.note) + "</span>" : "") + "</li>").join("") + "</ul>";
  if (d.checks.length) h += '<h2 id="checklist">Checklist</h2><p>Tick an item only when you can do it without looking anything up.</p><ul class="chk">' + d.checks.map((c, i) =>
    '<li><label><input type="checkbox" data-chk="' + i + '"' + (done.includes(i) ? " checked" : "") + "><span>" + inline(c) + "</span></label></li>").join("") + "</ul>";
  const o = order(), k = o.indexOf(id);
  const pv = k > 0 ? o[k - 1] : "", nx = k >= 0 && k < o.length - 1 ? o[k + 1] : "";
  h += '<nav class="pn" aria-label="Next and previous">' +
    (pv ? '<a href="#' + pv + '"><small>Previous</small>' + esc(S.topics[pv].title) + "</a>" : "") +
    (nx ? '<a class="nx" href="#' + nx + '"><small>Next' + (pathObj() ? " on your path" : "") + "</small>" + esc(S.topics[nx].title) + "</a>" : "") + "</nav>";
  return h;
}

/* ---------- router ---------- */
function cur() { const h = location.hash.slice(1); return S.topics[h] ? h : ""; }
function render(scroll) {
  const id = cur();
  if (id) { st.last = id; save(); }
  side(id);
  $("#main").innerHTML = '<div class="wrap">' + (id ? topicView(id) : home()) + "</div>";
  document.title = (id ? S.topics[id].title + " · " : "") + "Sequence to System";
  meter();
  if (scroll) window.scrollTo(0, 0);
}
function refresh() { const y = window.scrollY; render(false); window.scrollTo(0, y); }
window.addEventListener("hashchange", () => { closeSide(); render(true); });

/* ---------- events ---------- */
document.addEventListener("click", e => {
  const t = e.target.closest("button,a");
  if (!t) return;
  if (t.matches(".copy")) {
    const code = t.parentNode.querySelector("code").textContent;
    copy(code).then(ok => { t.textContent = ok ? "Copied" : "Select & copy"; setTimeout(() => (t.textContent = "Copy"), 1500); });
  } else if (t.dataset.tier) {
    ts(cur()).tier = t.dataset.tier; save(); refresh();
  } else if (t.dataset.path) {
    st.path = st.path === t.dataset.path ? "all" : t.dataset.path; save(); refresh();
  } else if (t.dataset.go) {
    ts(cur()).tier = t.dataset.go; save(); render(true);
  }
});
document.addEventListener("change", e => {
  const t = e.target;
  if (t.id === "path") { st.path = t.value; save(); refresh(); }
  else if (t.dataset.chk !== undefined) {
    const id = cur(), arr = checks(id, tierOf(id)), i = +t.dataset.chk;
    const k = arr.indexOf(i);
    if (t.checked && k < 0) arr.push(i); if (!t.checked && k >= 0) arr.splice(k, 1);
    save(); refresh();
  } else if (t.dataset.pl !== undefined) {
    const box = t.closest(".place");
    const all = p => [...box.querySelectorAll('[data-pl^="' + p + '"]')];
    const bOk = all("b").every(x => x.checked), mOk = all("m").every(x => x.checked);
    const sug = bOk && mOk ? "advanced" : bOk ? "intermediate" : "beginner";
    const lab = TIERS.find(x => x.key === sug).label;
    $("#pl-out").innerHTML = "Suggested level: <b>" + lab + "</b>" +
      (sug !== tierOf(cur()) ? ' <button class="btn small" type="button" data-go="' + sug + '">Switch to ' + lab + "</button>" : " (you are on it)");
  }
});
document.addEventListener("input", e => { if (e.target.id === "q") { q = e.target.value; side(cur()); } });

/* mobile drawer */
const sideEl = $("#side"), menu = $("#menu");
function closeSide() { sideEl.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); }
menu.addEventListener("click", () => { const o = sideEl.classList.toggle("open"); menu.setAttribute("aria-expanded", String(o)); });
document.addEventListener("keydown", e => { if (e.key === "Escape") { closeSide(); closeBk(); } });

/* ---------- backup dialog ---------- */
const bk = $("#backup"), msg = $("#bk-msg");
function copy(text) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(() => true, () => false);
  return Promise.resolve(false);
}
function openBk() {
  $("#bk-text").value = JSON.stringify({ app: "sequence-to-system", version: 3, saved: new Date().toISOString(), data: st }, null, 1);
  msg.textContent = ""; $("#bk-reset2").hidden = true;
  $("#bk-dl").hidden = !/github\.io$|^localhost$|^127\.|^$/.test(location.hostname);
  bk.hidden = false; $("#bk-copy").focus();
}
function closeBk() { bk.hidden = true; }
function restore(text) {
  try {
    const o = JSON.parse(text), d = o.data || o;
    if (!d || typeof d.topics !== "object") throw 0;
    st = Object.assign(blank(), d); save(); render(false);
    msg.textContent = "Progress restored.";
  } catch (e) { msg.textContent = "That text is not a valid backup. Paste the whole thing, including the first { and last }."; }
}
$("#open-backup").addEventListener("click", openBk);
$("#bk-close").addEventListener("click", closeBk);
bk.addEventListener("click", e => { if (e.target === bk) closeBk(); });
$("#bk-copy").addEventListener("click", () => {
  const ta = $("#bk-text");
  copy(ta.value).then(ok => {
    if (!ok) { ta.focus(); ta.select(); }
    msg.textContent = ok ? "Copied. Paste it into a note or email to yourself." : "Text selected: press Ctrl+C (or Cmd+C) to copy.";
  });
});
$("#bk-dl").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([$("#bk-text").value], { type: "application/json" }));
  a.download = "sequence-to-system-progress.json"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$("#bk-load").addEventListener("click", () => restore($("#bk-text").value));
$("#bk-file").addEventListener("change", e => {
  const f = e.target.files[0]; if (!f) return;
  f.text().then(t => { $("#bk-text").value = t; restore(t); });
  e.target.value = "";
});
$("#bk-reset").addEventListener("click", () => { $("#bk-reset2").hidden = false; msg.textContent = "This erases every tick and level choice in this browser."; });
$("#bk-reset2").addEventListener("click", () => { st = blank(); save(); render(false); $("#bk-reset2").hidden = true; msg.textContent = "All progress erased."; });

render(true);
}
