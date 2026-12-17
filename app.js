{
const S = window.S2S;
const TIERS = ["beginner", "intermediate", "advanced"];
const KEY = "s2s_v3", UIKEY = "s2s_ui";
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const root = document.documentElement;

/* ---------- UI text ---------- */
const UI = {
  en: {
    topics: "Topics", tagline: "career courses", save: "Save", home: "All courses",
    bkTitle: "Save & restore progress",
    bkText: "Progress lives only in this browser. Copy this text (or download it) and keep it somewhere safe; paste it back here on any device to restore.",
    copy: "Copy", copied: "Copied", download: "Download file", restoreText: "Restore from text", restoreFile: "Restore from file",
    erase: "Erase all progress", eraseYes: "Yes, erase it", close: "Close",
    copiedMsg: "Copied. Paste it into a note or email to yourself.", selectMsg: "Text selected: press Ctrl+C (or Cmd+C) to copy.",
    restored: "Progress restored.", badBackup: "That text is not a valid backup. Paste the whole thing, including the first { and last }.",
    eraseWarn: "This erases every tick, solved exercise and level choice in this browser.", erased: "All progress erased.",
    heroSub: "From bioinformatics to pipelines, data and AI agents",
    heroLead: "{n} independent courses with three levels each. Every level has a written lesson, many exercises with hints and solutions, a portfolio project, hand-picked videos, books and blogs, and a checklist. Pick a goal and start where your knowledge ends. Progress is saved automatically in this browser.",
    startTerminal: "Start with the terminal", seeCourses: "See all courses",
    cont: "Continue where you left off", contBtn: "Continue",
    coursesEy: "Courses", coursesH: "What do you want to become?",
    coursesIntro: "Courses are independent and nothing is locked. Pick a goal to see a suggested order, or open any course directly. Each course has Beginner, Intermediate and Advanced levels, so skip what you already know.",
    allPaths: "All courses",
    howEy: "How it works", howH: "One course, one level, one step at a time",
    rules: [
      ["Pick your level.", "Each course has three levels. Not sure? Open “Not sure which level?” and tick what you already can do."],
      ["Use the terminal for everything.", "Type every command yourself, even when a copy button is there. Fluency comes from repetition, not reading."],
      ["Exercises before hints.", "Try for 15 minutes, then open the hint, then the solution. Mark the exercise solved when you can redo it alone."],
      ["Build the project and push it.", "Every project goes into a public GitHub repository that you create and push yourself. That is your portfolio."],
      ["Tick the checklist honestly.", "Only tick what you can do without help. Your ticks are saved here; use Save to move them to another device."],
      ["Learn without AI first.", "Read the error to the end, then the docs (--help, man, official sites). If you ask an assistant, ask it to explain, then write the code yourself."]
    ],
    level: { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" },
    lvShort: { beginner: "Beg", intermediate: "Int", advanced: "Adv" },
    notSure: "Not sure which level? Tick what you can already do",
    begCovers: "Beginner covers:", intCovers: "Intermediate covers:",
    sugStart: "Start with Beginner.", suggested: "Suggested level:", switchTo: "Switch to", youAreOn: "(you are on it)",
    byEnd: "By the end you can", time: "Time", checklistItems: "checklist items", exercisesSolved: "exercises solved",
    exercises: "Exercises", exSub: "Try each one in your own terminal before opening the hint.",
    exercise: "Exercise", hint: "Hint", solution: "Solution", markSolved: "Mark solved", solved: "Solved",
    project: "Project", resources: "Go deeper", resSub: "Videos, books, blogs and docs chosen for this level.",
    checklist: "Checklist", chkSub: "Tick an item only when you can do it without looking anything up.",
    prev: "Previous", next: "Next", nextPath: "Next on your path",
    goalPath: "Goal", find: "Find a course", findPh: "e.g. docker, joins", none: "No course matches.",
    untr: "This course is not translated yet; showing English.",
    rtype: { video: "Videos", course: "Courses", book: "Books", blog: "Blogs & articles", docs: "Documentation", practice: "Practice", tool: "Tools", paper: "Papers", other: "More" },
    done: "done", steps: "courses", track: "Track"
  },
  tr: {
    topics: "Kurslar", tagline: "kariyer kursları", save: "Kaydet", home: "Tüm kurslar",
    bkTitle: "İlerlemeyi kaydet ve geri yükle",
    bkText: "İlerlemen yalnızca bu tarayıcıda tutulur. Bu metni kopyala (veya dosya olarak indir) ve güvenli bir yerde sakla; başka bir cihazda buraya yapıştırarak geri yükleyebilirsin.",
    copy: "Kopyala", copied: "Kopyalandı", download: "Dosya indir", restoreText: "Metinden geri yükle", restoreFile: "Dosyadan geri yükle",
    erase: "Tüm ilerlemeyi sil", eraseYes: "Evet, sil", close: "Kapat",
    copiedMsg: "Kopyalandı. Bir nota ya da kendine e-postaya yapıştır.", selectMsg: "Metin seçildi: kopyalamak için Ctrl+C (veya Cmd+C) bas.",
    restored: "İlerleme geri yüklendi.", badBackup: "Bu metin geçerli bir yedek değil. İlk { ve son } dahil tamamını yapıştır.",
    eraseWarn: "Bu, bu tarayıcıdaki tüm işaretleri, çözülen alıştırmaları ve seviye seçimlerini siler.", erased: "Tüm ilerleme silindi.",
    heroSub: "Biyoinformatikten pipeline'lara, veriye ve AI ajanlarına",
    heroLead: "Her biri üç seviyeli {n} bağımsız kurs. Her seviyede yazılı bir ders, ipucu ve çözümlü çok sayıda alıştırma, portfolyo projesi, seçilmiş videolar, kitaplar ve bloglar ile bir kontrol listesi var. Bir hedef seç ve bilginin bittiği yerden başla. İlerlemen bu tarayıcıda otomatik kaydedilir.",
    startTerminal: "Terminalle başla", seeCourses: "Kursları gör",
    cont: "Kaldığın yerden devam et", contBtn: "Devam et",
    coursesEy: "Kurslar", coursesH: "Ne olmak istiyorsun?",
    coursesIntro: "Kurslar birbirinden bağımsız; sıra ya da kilit yok. Önerilen sırayı görmek için bir hedef seç ya da istediğin kursu doğrudan aç. Her kursta Başlangıç, Orta ve İleri seviye var; bildiğin kısmı atla.",
    allPaths: "Tüm kurslar",
    howEy: "Nasıl çalışır", howH: "Tek kurs, tek seviye, adım adım",
    rules: [
      ["Seviyeni seç.", "Her kursun üç seviyesi var. Emin değil misin? “Hangi seviye?” kısmını aç ve zaten yapabildiklerini işaretle."],
      ["Her şeyi terminalde yap.", "Kopyala düğmesi olsa bile her komutu kendin yaz. Akıcılık okumaktan değil tekrardan gelir."],
      ["Önce alıştırma, sonra ipucu.", "15 dakika dene, sonra ipucunu, en son çözümü aç. Tek başına tekrar yapabildiğinde alıştırmayı çözüldü olarak işaretle."],
      ["Projeyi yap ve pushla.", "Her proje, kendin oluşturup pushladığın herkese açık bir GitHub reposuna gider. Portfolyon budur."],
      ["Kontrol listesini dürüstçe işaretle.", "Sadece yardımsız yapabildiğini işaretle. İşaretlerin burada saklanır; başka cihaza taşımak için Kaydet'i kullan."],
      ["Önce AI'sız öğren.", "Hata mesajını sonuna kadar oku, sonra dokümana bak (--help, man, resmi siteler). Bir asistana sorarsan açıklamasını iste, kodu kendin yaz."]
    ],
    level: { beginner: "Başlangıç", intermediate: "Orta", advanced: "İleri" },
    lvShort: { beginner: "Baş", intermediate: "Orta", advanced: "İleri" },
    notSure: "Hangi seviye? Zaten yapabildiklerini işaretle",
    begCovers: "Başlangıç seviyesi şunları kapsar:", intCovers: "Orta seviye şunları kapsar:",
    sugStart: "Başlangıç seviyesinden başla.", suggested: "Önerilen seviye:", switchTo: "Geç:", youAreOn: "(zaten buradasın)",
    byEnd: "Bu seviyenin sonunda", time: "Süre", checklistItems: "kontrol maddesi", exercisesSolved: "alıştırma çözüldü",
    exercises: "Alıştırmalar", exSub: "İpucunu açmadan önce her birini kendi terminalinde dene.",
    exercise: "Alıştırma", hint: "İpucu", solution: "Çözüm", markSolved: "Çözdüm", solved: "Çözüldü",
    project: "Proje", resources: "Daha derine", resSub: "Bu seviye için seçilmiş videolar, kitaplar, bloglar ve dokümanlar.",
    checklist: "Kontrol listesi", chkSub: "Bir maddeyi yalnızca hiçbir yere bakmadan yapabildiğinde işaretle.",
    prev: "Önceki", next: "Sonraki", nextPath: "Yolundaki sonraki",
    goalPath: "Hedef", find: "Kurs ara", findPh: "ör. docker, join", none: "Eşleşen kurs yok.",
    untr: "Bu kurs henüz Türkçeye çevrilmedi; İngilizcesi gösteriliyor.",
    rtype: { video: "Videolar", course: "Kurslar", book: "Kitaplar", blog: "Bloglar ve yazılar", docs: "Dokümantasyon", practice: "Pratik", tool: "Araçlar", paper: "Makaleler", other: "Diğer" },
    done: "tamam", steps: "kurs", track: "Alan"
  }
};
const RORDER = ["video", "course", "book", "blog", "docs", "practice", "tool", "paper", "other"];
const RALIAS = { article: "blog", post: "blog", tutorial: "course", reference: "docs", doc: "docs", cheatsheet: "docs", interactive: "practice", exercise: "practice", lecture: "video", podcast: "video", community: "other", guide: "docs", website: "other" };

let ui = {};
try { ui = JSON.parse(localStorage.getItem(UIKEY)) || {}; } catch (e) {}
const lang = () => root.getAttribute("data-lang") === "tr" ? "tr" : "en";
const T = () => UI[lang()];
const L = o => (o && typeof o === "object") ? (o[lang()] || o.en) : o;
function saveUI() { try { localStorage.setItem(UIKEY, JSON.stringify(ui)); } catch (e) {} }

/* ---------- progress ---------- */
function blank() { return { topics: {}, last: "", path: "all" }; }
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.topics) return s; } catch (e) {}
  const s = blank();
  try {
    const old = JSON.parse(localStorage.getItem("s2s_progress_v2")) || {};
    Object.keys(old).forEach(id => { const a = old[id] && old[id].active; if (TIERS.includes(a)) s.topics[id] = { tier: a, checks: {} }; });
  } catch (e) {}
  return s;
}
let st = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
function ts(id) { const t = st.topics[id] || (st.topics[id] = { tier: "beginner", checks: {} }); t.checks = t.checks || {}; t.ex = t.ex || {}; return t; }
function tierOf(id) { const t = st.topics[id]; return t && TIERS.includes(t.tier) ? t.tier : "beginner"; }
function list(id, kind, tier) { const t = ts(id); return t[kind][tier] || (t[kind][tier] = []); }
function prog(id, tier) {
  tier = tier || tierOf(id);
  const d = parsed(id, tier);
  if (!d || !d.checks.length) return { done: 0, total: 0 };
  const c = (st.topics[id] && st.topics[id].checks && st.topics[id].checks[tier]) || [];
  return { done: c.filter(i => i < d.checks.length).length, total: d.checks.length };
}
const pct = p => p.total ? Math.round(100 * p.done / p.total) : 0;

/* ---------- content ---------- */
function src(id) { return lang() === "tr" && S.trs[id] ? S.trs[id] : S.topics[id]; }
function inline(s) {
  return s.split("§").map((part, i) => {
    if (i % 2) return "<code>" + esc(part) + "</code>";
    let h = esc(part);
    h = h.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    h = h.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    return h;
  }).join("");
}
function hlCode(code, lang) {
  const cm = /^(sql)$/i.test(lang) ? "--" : /^(groovy|nextflow|nf|js|javascript|ts|java|c|cpp|rust|go)$/i.test(lang) ? "//" : "#";
  return code.split("\n").map(line => {
    const e = esc(line);
    const t = line.trimStart();
    if (t.startsWith(cm) && !(cm === "#" && /^#(!|SBATCH|PBS|\$)/.test(t))) return '<span class="c">' + e + "</span>";
    const k = line.indexOf("  " + cm + " ");
    if (k > 0) return esc(line.slice(0, k)) + '<span class="c">' + esc(line.slice(k)) + "</span>";
    return e;
  }).join("\n");
}
function blocks(lines) {
  let out = "", i = 0;
  const special = l => /^(~~~|#{2,3} |- |\d+\. |> |!> )/.test(l) || l.trim().startsWith("¦");
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith("~~~")) {
      const lg = l.slice(3).trim(); const code = []; i++;
      while (i < lines.length && !lines[i].startsWith("~~~")) code.push(lines[i++]);
      i++;
      out += '<div class="code">' + (lg ? '<span class="lang">' + esc(lg) + "</span>" : "") +
        '<button class="copy" type="button">' + T().copy + "</button><pre><code>" + hlCode(code.join("\n"), lg) + "</code></pre></div>";
    } else if (/^#{2,3} /.test(l)) {
      const n = l.startsWith("### ") ? 3 : 2;
      out += "<h" + n + ">" + inline(l.slice(n + 1)) + "</h" + n + ">"; i++;
    } else if (l.startsWith("- ") || /^\d+\. /.test(l)) {
      const ord = !l.startsWith("- "), re = ord ? /^\d+\. / : /^- /;
      let h = ord ? "<ol>" : "<ul>";
      while (i < lines.length && re.test(lines[i])) {
        let item = lines[i++].replace(re, "");
        while (i < lines.length && lines[i].startsWith("  ") && lines[i].trim()) item += " " + lines[i++].trim();
        h += "<li>" + inline(item) + "</li>";
      }
      out += h + (ord ? "</ol>" : "</ul>");
    } else if (l.trim().startsWith("¦")) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("¦")) rows.push(lines[i++].trim().replace(/^¦|¦$/g, "").split("¦").map(c => c.trim()));
      out += '<div class="tbl"><table><thead><tr>' + rows[0].map(c => "<th>" + inline(c) + "</th>").join("") +
        "</tr></thead><tbody>" + rows.slice(1).map(r => "<tr>" + r.map(c => "<td>" + inline(c) + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>";
    } else if (l.startsWith("> ") || l.startsWith("!> ")) {
      const w = l.startsWith("!"), pre = w ? "!> " : "> ", t = [];
      while (i < lines.length && lines[i].startsWith(pre)) t.push(lines[i++].slice(pre.length));
      out += '<div class="note' + (w ? " warn" : "") + '">' + inline(t.join(" ")) + "</div>";
    } else {
      const t = [];
      while (i < lines.length && lines[i].trim() && !special(lines[i])) t.push(lines[i++].trim());
      out += "<p>" + inline(t.join(" ")) + "</p>";
    }
  }
  return out;
}
const cache = {};
function parsed(id, tier) {
  const s = src(id);
  if (!s || !s.tiers || !s.tiers[tier]) return null;
  const k = (s === S.topics[id] ? "en" : "tr") + "/" + id + "/" + tier;
  if (cache[k]) return cache[k];
  const raw = s.tiers[tier].replace(/\$\\\{/g, "${").replace(/\r/g, "");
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
    const k2 = m[1], v = m[2];
    if (k2 === "time") d.time = v;
    else if (k2 === "goal") d.goals.push(v);
    else if (k2 === "check") d.checks.push(v);
    else if (k2 === "res") { const p = v.split("|").map(x => x.trim()); d.res.push({ type: (p[0] || "other").toLowerCase(), name: p[1], url: p[2], note: p.slice(3).join(" | ") }); }
    else if (k2 === "ex") { cur = { q: [], hint: [], sol: [] }; d.ex.push(cur); mode = "q"; if (v) cur.q.push(v); }
    else if (k2 === "hint" || k2 === "sol") { mode = k2; if (v && cur) cur[k2].push(v); }
    else if (k2 === "project") { mode = "project"; cur = null; if (v) d.project.push(v); }
    else if (k2 === "lesson") { mode = "lesson"; cur = null; }
  });
  return (cache[k] = d);
}

/* ---------- helpers ---------- */
const allIds = () => S.tracks.flatMap(t => t.topics).filter(id => S.topics[id]);
const pathObj = () => S.paths.find(p => p.id === st.path) || null;
const order = () => { const p = pathObj(); return p ? p.topics.filter(id => S.topics[id]) : allIds(); };
const trackOf = id => S.tracks.find(t => t.topics.includes(id));
const title = id => src(id).title;
function applyStatic() {
  document.querySelectorAll("[data-t]").forEach(el => { const v = T()[el.dataset.t]; if (typeof v === "string") el.textContent = v; });
  $("#langTxt").textContent = lang() === "tr" ? "EN" : "TR";
  $("#searchBox") && ($("#searchBox").placeholder = T().findPh);
}
function ring() {
  let d = 0, t = 0;
  order().forEach(id => { const p = prog(id); d += p.done; t += p.total; });
  const v = t ? d / t : 0;
  $("#ringBar").style.strokeDashoffset = String(94.25 * (1 - v));
  $("#ringTxt").textContent = Math.round(v * 100) + "%";
  $("#ring").title = Math.round(v * 100) + "% " + T().done;
}

/* ---------- sidebar ---------- */
let q = "";
function sideItem(id, cur, n) {
  const p = prog(id), full = p.total && p.done === p.total;
  return '<a class="lv' + (id === cur ? " on" : "") + (full ? " done" : "") + '" href="#' + id + '"' + (id === cur ? ' aria-current="page"' : "") +
    '><span class="n">' + (full ? "✓" : n) + "</span><span>" + esc(title(id)) + '</span><span class="pct">' + T().lvShort[tierOf(id)] + " · " + pct(p) + "%</span></a>";
}
function side(cur) {
  const t = T(), p = pathObj();
  let h = '<a class="back" href="#home">← ' + t.home + "</a>" +
    "<label>" + t.goalPath + '<select id="pathSel"><option value="all">' + t.allPaths + "</option>" +
    S.paths.map(x => '<option value="' + x.id + '"' + (x.id === st.path ? " selected" : "") + ">" + esc(L(x.title)) + "</option>").join("") + "</select></label>" +
    "<label>" + t.find + '<input id="searchBox" type="search" placeholder="' + esc(t.findPh) + '" value="' + esc(q) + '"></label>';
  const match = id => { if (!q) return true; const s = src(id), e = S.topics[id]; return (s.title + " " + s.blurb + " " + e.title + " " + id).toLowerCase().includes(q.toLowerCase()); };
  if (p && !q) {
    h += '<div class="grp">' + esc(L(p.title)) + "</div>" + p.topics.filter(id => S.topics[id]).map((id, i) => sideItem(id, cur, i + 1)).join("");
    const rest = allIds().filter(id => !p.topics.includes(id));
    if (rest.length) h += '<div class="grp">+</div>' + rest.map((id, i) => sideItem(id, cur, "·")).join("");
  } else {
    let any = false;
    S.tracks.forEach(tr => {
      const ids = tr.topics.filter(id => S.topics[id] && match(id));
      if (ids.length) { any = true; h += '<div class="grp">' + esc(L(tr.title)) + "</div>" + ids.map((id, i) => sideItem(id, cur, i + 1)).join(""); }
    });
    if (!any) h += '<p class="grp">' + t.none + "</p>";
  }
  const el = $("#side"), y = el.scrollTop, focus = document.activeElement && document.activeElement.id === "searchBox";
  el.innerHTML = h; el.scrollTop = y;
  if (focus) { const i = $("#searchBox"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
}

/* ---------- home ---------- */
function home() {
  const t = T(), p = pathObj();
  const last = st.last && S.topics[st.last] ? st.last : "";
  let h = '<section class="hero"><h1>Sequence<br>to System</h1><p class="sub">' + t.heroSub + '</p><p class="lead">' + t.heroLead.replace("{n}", allIds().length) +
    '</p><div class="actions"><a class="btn" href="#terminal">' + t.startTerminal + '</a><a class="btn ghost" href="#courses">' + t.seeCourses + "</a></div>";
  if (last) {
    const pr = prog(last);
    h += '<div class="cont" style="margin-top:28px"><div><small>' + t.cont + "</small><b>" + esc(title(last)) + "</b> · " + t.level[tierOf(last)] + " · " + pct(pr) + "%</div><a class=\"btn small\" href=\"#" + last + '">' + t.contBtn + "</a></div>";
  }
  h += '</section><section class="sec" id="courses"><div class="eyebrow">' + t.coursesEy + '</div><h2 class="h2">' + t.coursesH + '</h2><p class="intro">' + t.coursesIntro + "</p>";
  h += '<div class="paths" role="group"><button type="button" data-path="all" class="' + (!p ? "on" : "") + '">' + t.allPaths + "</button>" +
    S.paths.map(x => '<button type="button" data-path="' + x.id + '" class="' + (p && p.id === x.id ? "on" : "") + '">' + esc(L(x.title)) + "</button>").join("") + "</div>";
  h += '<p class="pnote">' + (p ? esc(L(p.text)) + " · " + p.topics.length + " " + t.steps : "") + "</p>";
  const step = id => p ? p.topics.indexOf(id) : -1;
  S.tracks.forEach(tr => {
    const ids = tr.topics.filter(id => S.topics[id]);
    h += '<div class="cat">' + esc(L(tr.title)) + '</div><div class="cards' + (p ? " filtered" : "") + '">';
    ids.forEach(id => {
      const pr = prog(id), k = step(id), full = pr.total && pr.done === pr.total;
      h += '<a class="lcard' + (k >= 0 ? " inpath" : "") + (full ? " done" : "") + '" href="#' + id + '">' + (k >= 0 ? '<span class="step">' + (k + 1) + "</span>" : "") +
        "<h3>" + esc(title(id)) + "</h3><p>" + esc(src(id).blurb) + '</p><div class="meta"><span class="tag">' + t.level[tierOf(id)] + "</span><span>" + pct(pr) + "%</span></div>" +
        '<div class="pbar"><i style="width:' + pct(pr) + '%"></i></div></a>';
    });
    h += "</div>";
  });
  h += '</section><section class="sec"><div class="eyebrow">' + t.howEy + '</div><h2 class="h2">' + t.howH + '</h2><ol class="rules">' +
    t.rules.map(r => "<li><b>" + r[0] + "</b> " + esc(r[1]) + "</li>").join("") + "</ol></section>";
  return h;
}

/* ---------- topic ---------- */
function topicView(id) {
  const t = T(), s = src(id), tier = tierOf(id), d = parsed(id, tier), tr = trackOf(id);
  const doneC = list(id, "checks", tier), doneE = list(id, "ex", tier);
  const p = prog(id);
  let h = '<header class="thead"><div class="eyebrow">' + esc(L(tr.title)) + "</div><h1>" + esc(s.title) + '</h1><p class="goal">' + esc(s.blurb) + "</p>";
  h += '<div class="tiers" role="group" aria-label="Level">' + TIERS.map(k => {
    const pp = prog(id, k), dd = parsed(id, k);
    return '<button type="button" data-tier="' + k + '" aria-pressed="' + (k === tier) + '"><b>' + t.level[k] + "</b><small>" +
      (pp.total && pp.done === pp.total ? "✓ " + t.done : pp.done ? pp.done + "/" + pp.total : esc(dd ? dd.time : "")) + "</small></button>";
  }).join("") + "</div>";
  h += '<div class="facts"><span class="tag">' + t.time + ": " + esc(d.time) + '</span><span class="tag">' + doneE.filter(i => i < d.ex.length).length + "/" + d.ex.length + " " + t.exercisesSolved +
    '</span><span class="tag">' + p.done + "/" + p.total + " " + t.checklistItems + '</span></div><div class="pbar"><i style="width:' + pct(p) + '%"></i></div>';
  if (lang() === "tr" && !S.trs[id]) h += '<div class="untr">' + t.untr + "</div>";
  const b = parsed(id, "beginner"), m = parsed(id, "intermediate");
  h += '<details class="place"><summary>' + t.notSure + "</summary><p>" + t.begCovers + "</p>" +
    b.goals.map((g, i) => '<label><input type="checkbox" data-pl="b' + i + '"><span>' + inline(g) + "</span></label>").join("") +
    "<p>" + t.intCovers + "</p>" + m.goals.map((g, i) => '<label><input type="checkbox" data-pl="m' + i + '"><span>' + inline(g) + "</span></label>").join("") +
    '<p id="plOut" aria-live="polite">' + t.sugStart + "</p></details>";
  h += '<div class="outcomes"><b>' + t.byEnd + "</b><ul>" + d.goals.map(g => "<li>" + inline(g) + "</li>").join("") + "</ul></div></header>";
  h += '<article class="lesson">' + blocks(d.lesson);
  if (d.ex.length) {
    h += '<h2 class="blk-title" id="exercises">' + t.exercises + '</h2><p class="blk-sub">' + t.exSub + "</p>";
    d.ex.forEach((e, i) => {
      const ok = doneE.includes(i);
      h += '<div class="ex' + (ok ? " solved" : "") + '"><div class="bhead"><span class="badge">' + t.exercise + " " + (i + 1) + "</span></div>" +
        '<div class="q">' + blocks(e.q) + '</div><div class="ex-tools">' +
        (e.hint.length ? '<button class="linkbtn" type="button" data-show="h' + i + '" aria-expanded="false">' + t.hint + "</button>" : "") +
        (e.sol.length ? '<button class="linkbtn" type="button" data-show="s' + i + '" aria-expanded="false">' + t.solution + "</button>" : "") +
        '<button class="linkbtn mark' + (ok ? " on" : "") + '" type="button" data-solve="' + i + '" aria-pressed="' + ok + '">' + (ok ? "✓ " + t.solved : t.markSolved) + "</button></div>" +
        (e.hint.length ? '<div class="hidebox" id="h' + i + '" hidden><div class="lbl">' + t.hint + '</div><div class="hint">' + blocks(e.hint) + "</div></div>" : "") +
        (e.sol.length ? '<div class="hidebox" id="s' + i + '" hidden><div class="lbl">' + t.solution + "</div>" + blocks(e.sol) + "</div>" : "") + "</div>";
    });
  }
  if (d.project.length) h += '<h2 class="blk-title" id="project">' + t.project + '</h2><div class="proj">' + blocks(d.project) + "</div>";
  h += "</article>";
  if (d.res.length) {
    h += '<h2 class="blk-title" id="resources">' + t.resources + '</h2><p class="blk-sub">' + t.resSub + "</p>";
    const groups = {};
    d.res.forEach(r => { let k = RALIAS[r.type] || r.type; if (!RORDER.includes(k)) k = "other"; (groups[k] = groups[k] || []).push(r); });
    RORDER.filter(k => groups[k]).forEach(k => {
      h += '<div class="res-grp"><h3>' + t.rtype[k] + '</h3><ul class="res">' + groups[k].map(r => {
        let host = ""; try { host = new URL(r.url).hostname.replace(/^www\./, ""); } catch (e) {}
        return '<li><a href="' + esc(r.url) + '" target="_blank" rel="noopener"><b>' + esc(r.name) + "</b>" + (r.note ? "<span>" + inline(r.note) + "</span>" : "") + "<small>" + esc(host) + "</small></a></li>";
      }).join("") + "</ul></div>";
    });
  }
  if (d.checks.length) h += '<h2 class="blk-title" id="checklist">' + t.checklist + '</h2><p class="blk-sub">' + t.chkSub + '</p><ul class="chk">' + d.checks.map((c, i) =>
    '<li><label><input type="checkbox" data-chk="' + i + '"' + (doneC.includes(i) ? " checked" : "") + "><span>" + inline(c) + "</span></label></li>").join("") + "</ul>";
  const o = order(), k = o.indexOf(id), pv = k > 0 ? o[k - 1] : "", nx = k >= 0 && k < o.length - 1 ? o[k + 1] : "";
  h += '<nav class="pn">' + (pv ? '<a href="#' + pv + '"><small>← ' + t.prev + "</small>" + esc(title(pv)) + "</a>" : "") +
    (nx ? '<a class="nx" href="#' + nx + '"><small>' + (pathObj() ? t.nextPath : t.next) + " →</small>" + esc(title(nx)) + "</a>" : "") + "</nav>";
  return h;
}

/* ---------- router ---------- */
const cur = () => { const h = location.hash.slice(1); return S.topics[h] ? h : ""; };
function render(scroll) {
  const id = cur();
  if (id) { st.last = id; save(); }
  $("#layout").classList.toggle("home", !id);
  side(id);
  $("#main").innerHTML = id ? topicView(id) : home();
  document.title = (id ? title(id) + " · " : "") + "Sequence to System";
  applyStatic(); ring();
  if (scroll) {
    const h = location.hash.slice(1);
    if (!id && h && h !== "home" && document.getElementById(h)) document.getElementById(h).scrollIntoView();
    else window.scrollTo(0, 0);
  }
}
function refresh() { const y = window.scrollY; render(false); window.scrollTo(0, y); }
window.addEventListener("hashchange", () => { closeSide(); render(true); });

/* ---------- events ---------- */
function copy(text) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(() => true, () => false);
  return Promise.resolve(false);
}
document.addEventListener("click", e => {
  const b = e.target.closest("button,a");
  if (!b) return;
  const id = cur();
  if (b.matches(".copy")) {
    copy(b.parentNode.querySelector("code").textContent).then(ok => { b.textContent = ok ? T().copied : "Ctrl+C"; setTimeout(() => (b.textContent = T().copy), 1500); });
  } else if (b.dataset.tier) { ts(id).tier = b.dataset.tier; save(); refresh(); }
  else if (b.dataset.path) { st.path = b.dataset.path; save(); const y = window.scrollY; render(false); window.scrollTo(0, y); }
  else if (b.dataset.go) { ts(id).tier = b.dataset.go; save(); render(true); }
  else if (b.dataset.show) {
    const box = document.getElementById(b.dataset.show), open = box.hidden;
    box.hidden = !open; b.setAttribute("aria-expanded", String(open));
  } else if (b.dataset.solve !== undefined) {
    const arr = list(id, "ex", tierOf(id)), i = +b.dataset.solve, k = arr.indexOf(i);
    if (k < 0) arr.push(i); else arr.splice(k, 1);
    save();
    const on = k < 0, card = b.closest(".ex");
    card.classList.toggle("solved", on); b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
    b.textContent = on ? "✓ " + T().solved : T().markSolved;
    const d = parsed(id, tierOf(id)), tag = $(".facts .tag:nth-child(2)");
    if (tag) tag.textContent = arr.filter(x => x < d.ex.length).length + "/" + d.ex.length + " " + T().exercisesSolved;
  }
});
document.addEventListener("change", e => {
  const el = e.target, id = cur();
  if (el.id === "pathSel") { st.path = el.value; save(); refresh(); }
  else if (el.dataset.chk !== undefined) {
    const arr = list(id, "checks", tierOf(id)), i = +el.dataset.chk, k = arr.indexOf(i);
    if (el.checked && k < 0) arr.push(i); if (!el.checked && k >= 0) arr.splice(k, 1);
    save(); refresh();
  } else if (el.dataset.pl !== undefined) {
    const box = el.closest(".place"), all = p => [...box.querySelectorAll('[data-pl^="' + p + '"]')];
    const bOk = all("b").every(x => x.checked), mOk = all("m").every(x => x.checked);
    const sug = bOk && mOk ? "advanced" : bOk ? "intermediate" : "beginner", lab = T().level[sug];
    $("#plOut").innerHTML = T().suggested + " <b>" + lab + "</b> " +
      (sug !== tierOf(id) ? '<button class="linkbtn" type="button" data-go="' + sug + '">' + T().switchTo + " " + lab + "</button>" : T().youAreOn);
  }
});
document.addEventListener("input", e => { if (e.target.id === "searchBox") { q = e.target.value; side(cur()); } });

$("#themeBtn").addEventListener("click", () => {
  const th = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", th); ui.theme = th; saveUI();
});
$("#langBtn").addEventListener("click", () => {
  const lg = lang() === "tr" ? "en" : "tr";
  root.setAttribute("data-lang", lg); root.lang = lg; ui.lang = lg; saveUI(); refresh();
});

/* mobile drawer */
const sideEl = $("#side"), menu = $("#menuBtn");
function closeSide() { sideEl.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); }
menu.addEventListener("click", () => { const o = sideEl.classList.toggle("open"); menu.setAttribute("aria-expanded", String(o)); });
document.addEventListener("keydown", e => { if (e.key === "Escape") { closeSide(); closeBk(); } });

/* backup */
const bk = $("#backup"), msg = $("#bkMsg");
function openBk() {
  $("#bkText").value = JSON.stringify({ app: "sequence-to-system", version: 3, saved: new Date().toISOString(), data: st }, null, 1);
  msg.textContent = ""; $("#bkReset2").hidden = true;
  $("#bkDl").hidden = !/github\.io$|^localhost$|^127\.|^$/.test(location.hostname);
  bk.hidden = false; $("#bkCopy").focus();
}
function closeBk() { bk.hidden = true; }
function restore(text) {
  try {
    const o = JSON.parse(text), d = o.data || o;
    if (!d || typeof d.topics !== "object") throw 0;
    st = Object.assign(blank(), d); save(); render(false); msg.textContent = T().restored;
  } catch (e) { msg.textContent = T().badBackup; }
}
$("#bkBtn").addEventListener("click", openBk);
$("#bkClose").addEventListener("click", closeBk);
bk.addEventListener("click", e => { if (e.target === bk) closeBk(); });
$("#bkCopy").addEventListener("click", () => {
  const ta = $("#bkText");
  copy(ta.value).then(ok => { if (!ok) { ta.focus(); ta.select(); } msg.textContent = ok ? T().copiedMsg : T().selectMsg; });
});
$("#bkDl").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([$("#bkText").value], { type: "application/json" }));
  a.download = "sequence-to-system-progress.json"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$("#bkLoad").addEventListener("click", () => restore($("#bkText").value));
$("#bkFile").addEventListener("change", e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { $("#bkText").value = t; restore(t); }); e.target.value = ""; });
$("#bkReset").addEventListener("click", () => { $("#bkReset2").hidden = false; msg.textContent = T().eraseWarn; });
$("#bkReset2").addEventListener("click", () => { st = blank(); save(); render(false); $("#bkReset2").hidden = true; msg.textContent = T().erased; });

render(true);
}
