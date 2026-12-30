
"use strict";
var D = window.DODO;
var app = document.getElementById("app");
var searchQuery = "";
var quizAnswers = {};
var quizChecked = false;
var checkTicks = {};
var faqOpen = 0;

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function bn(n) { return Number(n).toLocaleString("bn-BD"); }

function loadProgress() {
  try { return JSON.parse(localStorage.getItem("dodo-progress-v1") || "{}"); }
  catch (e) { return {}; }
}
function saveProgress(p) {
  try { localStorage.setItem("dodo-progress-v1", JSON.stringify(p)); } catch (e) {}
}
function lessonState(id) {
  var p = loadProgress();
  return p[id] || { done: false, best: null };
}
function setLessonState(id, patch) {
  var p = loadProgress();
  var cur = p[id] || { done: false, best: null };
  if (patch.done !== undefined) cur.done = patch.done;
  if (patch.best !== undefined) {
    cur.best = cur.best === null ? patch.best : Math.max(cur.best, patch.best);
  }
  p[id] = cur;
  saveProgress(p);
}
function doneCount() {
  return D.lessons.filter(function (l) { return lessonState(l.id).done; }).length;
}
function lessonById(id) {
  for (var i = 0; i < D.lessons.length; i++) {
    if (D.lessons[i].id === id) return D.lessons[i];
  }
  return D.lessons[0];
}
function watchUrl(v) {
  var u = "https://www.youtube.com/watch?v=" + v.youtubeId;
  if (v.startSeconds) u += "&t=" + v.startSeconds + "s";
  return u;
}

function videoHtml(v, thumb, heading) {
  var h = "";
  h += "<h2 class=\"sec\" style=\"margin-top:34px\">▶ " + esc(heading || "ভিডিওতে দেখো") + "</h2>";
  h += "<p class=\"dim\">ছবিতে চাপ দিলে ভিডিওটি নতুন ট্যাবে YouTube-এ খুলবে — সেখানেই চলবে। ভিডিও দেখতে ইন্টারনেট লাগবে।</p>";
  h += "<div class=\"video-box\">";
  h += "<a class=\"video-thumb\" href=\"" + watchUrl(v) + "\" target=\"_blank\" rel=\"noreferrer\" aria-label=\"YouTube-এ ভিডিও চালাও\">";
  h += "<img src=\"" + thumb + "\" alt=\"\" onerror=\"this.style.display='none'\" />";
  h += "<span class=\"play-badge\">▶</span>";
  h += "<span class=\"lang-badge\">" + (v.lang === "bn" ? "বাংলা ভিডিও" : "ইংরেজি ভিডিও") + "</span>";
  h += "<span class=\"dur-badge\">" + esc(v.duration) + "</span></a>";
  h += "<div class=\"video-meta\"><p class=\"vt\">" + esc(v.title) + "</p>";
  h += "<p class=\"dim\" style=\"margin:2px 0\">চ্যানেল: " + esc(v.channel) + " · YouTube</p>";
  h += "<p><strong>কী দেখবে:</strong> " + esc(v.watchFor) + "</p>";
  h += "<a class=\"btn\" href=\"" + watchUrl(v) + "\" target=\"_blank\" rel=\"noreferrer\">▶ YouTube-এ ভিডিও চালাও</a>";
  h += "</div></div>";
  return h;
}

function headerHtml(active) {
  var items = [
    ["home", "#/", "হোম"],
    ["career", "#/career", "ক্যারিয়ার ও প্রয়োজনীয়তা"],
    ["safety", "#/safety", "নিরাপত্তা ও আইন"],
    ["buying", "#/buying", "কেনার গাইড"],
    ["faq", "#/faq", "FAQ ও যোগাযোগ"],
    ["checklist", "#/checklist", "Checklist"]
  ];
  var nav = items.map(function (it) {
    return "<a href=\"" + it[1] + "\"" + (active === it[0] ? " class=\"active\"" : "") + ">" + it[2] + "</a>";
  }).join("");
  var theme = document.documentElement.getAttribute("data-theme");
  var h = "<header class=\"site\"><div class=\"wrap\">";
  h += "<div class=\"bar\"><a class=\"logo\" href=\"#/\"><span class=\"mark\">◎</span>";
  h += "<span><span class=\"name\">ডোডো ড্রোন স্কুল</span><small>বাংলায় ড্রোন ওড়া শেখো</small></span></a>";
  h += "<div class=\"search\"><input id=\"search\" type=\"search\" placeholder=\"পাঠ বা শব্দ খুঁজো…\" aria-label=\"পাঠ বা শব্দ খুঁজো\" value=\"" + esc(searchQuery) + "\" /></div>";
  h += "<button class=\"icon-btn\" data-action=\"theme\" aria-label=\"থিম বদলাও\">" + (theme === "dark" ? "☀" : "☾") + "</button>";
  h += "</div><nav class=\"main\">" + nav + "</nav></div>";
  h += "<div id=\"search-results\"></div></header>";
  return h;
}

function footerHtml() {
  return "<footer class=\"site\"><div class=\"wrap\"><p class=\"t\">ডোডো ড্রোন স্কুল</p>"
    + "<p>আমি ডোডো, তোমার ড্রোন ট্রেইনার। চারটি Level, মোট ২৭টি পাঠ — প্রতিটিতে টিউটোরিয়াল ভিডিও, অনুশীলন আর Quiz। এটি লোকাল সংস্করণ: তোমার অগ্রগতি এই ব্রাউজারেই জমা থাকে।</p>"
    + "<p>মনে রাখো: ভালো পাইলট মানে শুধু ভালো ওড়ানো নয় — নিরাপদে ওড়ানো।</p></div></footer>";
}

function lessonListHtml(level) {
  var pool = D.lessons.filter(function (l) { return l.level === level; });
  var done = pool.filter(function (l) { return lessonState(l.id).done; }).length;
  var titles = {
    1: ["Level ১ · Beginner — ৮টি পাঠ", "ক্রম অনুযায়ী পড়ো। শেষ করা পাঠে টিক চিহ্ন থাকবে।"],
    2: ["Level ২ · Intermediate — ৭টি পাঠ", "Orientation থেকে বাতাস ও আবহাওয়া পর্যন্ত।"],
    3: ["Level ৩ · Advanced — ৬টি পাঠ", "Manual/FPV, Aerial ছবি ও ভিডিও, Cinematic Moves, Mission Planning আর জরুরি পরিস্থিতি।"],
    4: ["Level ৪ · Professional — ৬টি পাঠ", "ক্যারিয়ার, Client-এর কাজ, Pricing, Portfolio, Maintenance আর Flight Log।"]
  };
  var h = "<section class=\"block\"><div class=\"progress-line\"><span></span></div>";
  h += "<h2 class=\"sec\">" + titles[level][0] + "</h2><p class=\"dim\">" + titles[level][1] + "</p>";
  h += "<div class=\"progress-line\"><span>Level " + bn(level) + " অগ্রগতি</span><span>" + bn(done) + "/" + bn(pool.length) + "</span></div>";
  h += "<div class=\"bar-track\"><div class=\"bar-fill\" style=\"width:" + (pool.length ? (done / pool.length) * 100 : 0) + "%\"></div></div>";
  h += "<ol class=\"lesson-list\">";
  pool.forEach(function (l, i) {
    var st = lessonState(l.id);
    h += "<li><a href=\"#/lesson/" + l.id + "\">";
    h += "<span class=\"num" + (st.done ? " done" : "") + "\">" + (st.done ? "✓" : bn(i + 1)) + "</span>";
    h += "<span><span class=\"t\">" + esc(l.title) + "</span><br />";
    h += "<span class=\"m\">" + esc(l.english) + " · প্রায় " + bn(l.minutes) + " মিনিট · <span class=\"vid-tag\">▶ ভিডিও " + esc(l.video.duration) + (l.video.lang === "bn" ? " (বাংলা)" : "") + "</span>";
    if (st.best !== null && st.best !== undefined) {
      h += " · <span class=\"vid-tag\">Quiz সেরা স্কোর " + bn(st.best) + "/" + bn(5) + "</span>";
    }
    h += "</span><br /><span class=\"g\">" + esc(l.goal) + "</span></span></a></li>";
  });
  h += "</ol></section>";
  return h;
}

function homeHtml() {
  var done = doneCount();
  var total = D.lessons.length;
  var next = D.lessons.filter(function (l) { return !lessonState(l.id).done; })[0] || D.lessons[0];
  var h = "<section class=\"hero\"><div class=\"wrap grid\"><div>";
  h += "<span class=\"pill\">Level ১–৪ — সব খোলা · ২৭টি পাঠ</span>";
  h += "<h1>শূন্য থেকে ড্রোন ওড়া শেখো, <span class=\"sky\">সহজ বাংলায়</span></h1>";
  h += "<p class=\"lead\">আগে কখনো ড্রোন ধরোনি? কোনো সমস্যা নেই। আমি ডোডো — ধাপে ধাপে, ছোট ছোট পাঠে তোমাকে প্রথম Hover থেকে Cinematic শট আর পেশাদার কাজ পর্যন্ত নিয়ে যাব। প্রতিটি পাঠে সেই ধাপের টিউটোরিয়াল ভিডিও, অনুশীলন আর ৫টি প্রশ্নের Quiz।</p>";
  h += "<p><a class=\"btn\" href=\"#/lesson/" + next.id + "\">▶ " + (done === 0 ? "শুরু করুন" : done >= total ? "আবার অনুশীলন করো" : "যেখানে থেমেছিলে, সেখান থেকে শুরু") + "</a></p>";
  h += "<div class=\"progress-line\" style=\"color:#fff\"><span>সব Level-এর অগ্রগতি</span><span>" + bn(done) + " / " + bn(total) + " পাঠ শেষ (" + bn(Math.round((done / total) * 100)) + "%)</span></div>";
  h += "<div class=\"bar-track\"><div class=\"bar-fill\" style=\"width:" + ((done / total) * 100) + "%\"></div></div>";
  h += "</div><div><img src=\"images/drone-hero.jpg\" alt=\"নীল আকাশে ভেসে থাকা সাদা Quadcopter ড্রোন\" onerror=\"this.style.display='none'\" />";
  h += "<p style=\"color:#7dd3fc;font-size:14px\">একটি Quadcopter — চারটি Level শেষে তুমি এটাই পেশাদার আত্মবিশ্বাসে ওড়াতে পারবে।</p></div>";
  h += "</div></section><main class=\"wrap\">";

  h += "<section class=\"block\"><h2 class=\"sec\">শেখার রোডম্যাপ — ৪টি Level</h2>";
  h += "<div class=\"cards c4\">";
  D.roadmap.forEach(function (r) {
    h += "<article class=\"card\"><span class=\"num\">" + bn(r.level) + "</span>";
    h += "<h3 style=\"margin-top:10px\">Level " + bn(r.level) + " · " + esc(r.name) + "</h3>";
    h += "<p><strong>" + esc(r.bangla) + "</strong></p><p>" + esc(r.topics) + "</p></article>";
  });
  h += "</div></section>";

  [1, 2, 3, 4].forEach(function (lv) { h += lessonListHtml(lv); });

  h += "<div class=\"banner\"><span class=\"pill\" style=\"background:#f97316;color:#fff\">নতুন</span>";
  h += "<h2 class=\"sec\" style=\"margin-top:10px\">ড্রোনের ক্যারিয়ার ও প্রয়োজনীয়তা</h2>";
  h += "<p>ড্রোন কেন দরকার, কোথায় কোথায় কাজে লাগে, আর কোন পেশায় কী কাজ করতে হয় — অনুষ্ঠান, কৃষি, Mapping, Inspection, ফিল্ম। সঙ্গে বাংলাদেশে নতুনদের ধাপে ধাপে এগোনোর পথ।</p>";
  h += "<a class=\"btn\" href=\"#/career\">ক্যারিয়ার পেজ খোলো →</a></div>";

  h += "<section class=\"block\"><div class=\"cards c2\">";
  h += "<article class=\"card\"><h3>☑ Pre-flight Checklist</h3><p>ওড়ার আগে প্রতিবার মিলিয়ে দেখার তালিকা — টিক দিয়ে ব্যবহার করা যায়, ছাপিয়েও রাখা যায়।</p><p style=\"margin-top:12px\"><a class=\"btn small\" href=\"#/checklist\">Checklist খোলো</a></p></article>";
  h += "<article class=\"card\"><h3>🛡 নিরাপত্তা ও বাংলাদেশের নিয়ম</h3><p>CAAB-এর অফিসিয়াল Circular CAC-5 (২০১৯)। নিয়ম বদলাতে পারে, তাই ওড়ার আগে CAAB-এর সর্বশেষ notice দেখে নাও।</p><p style=\"margin-top:12px\"><a class=\"btn small blue\" href=\"#/safety\">নিরাপত্তা ও আইন পেজ</a> <a href=\"" + D.caabUrl + "\" target=\"_blank\" rel=\"noreferrer\">CAAB-এর CAC-5 নথি (PDF) ↗</a></p></article>";
  h += "<article class=\"card\"><h3>📷 কেনার গাইড</h3><p>বাজেট ও দক্ষতা অনুযায়ী কোন ড্রোন — কোনো বানানো দাম নয়।</p><p style=\"margin-top:12px\"><a class=\"btn small\" href=\"#/buying\">গাইড খোলো</a></p></article>";
  h += "<article class=\"card\"><h3>💡 FAQ ও যোগাযোগ</h3><p>নতুনদের সাধারণ প্রশ্নের উত্তর।</p><p style=\"margin-top:12px\"><a class=\"btn small\" href=\"#/faq\">প্রশ্নগুলো দেখো</a></p></article>";
  h += "</div></section>";

  h += "<section class=\"block\"><h2 class=\"sec\">শব্দের মানে — Glossary</h2>";
  h += "<p class=\"dim\">সব Level ও ক্যারিয়ারে ব্যবহৃত ইংরেজি শব্দগুলোর সহজ বাংলা মানে। উপরের Search দিয়েও খুঁজতে পারো।</p>";
  h += "<dl class=\"gloss\">";
  D.glossary.forEach(function (g) {
    h += "<div><dt>" + esc(g.term) + "</dt><dd>" + esc(g.meaning) + "</dd></div>";
  });
  h += "</dl></section></main>";
  return h;
}

function lessonHtml(l) {
  var idx = D.lessons.indexOf(l);
  var pool = D.lessons.filter(function (x) { return x.level === l.level; });
  var posInLevel = pool.indexOf(l);
  var prev = idx > 0 ? D.lessons[idx - 1] : null;
  var next = idx < D.lessons.length - 1 ? D.lessons[idx + 1] : null;
  var st = lessonState(l.id);
  var h = "<main class=\"narrow\"><a class=\"back\" href=\"#/\">← সব পাঠ</a>";
  h += "<p class=\"kicker\">Level " + bn(l.level) + " · পাঠ " + bn(posInLevel + 1) + " / " + bn(pool.length) + "</p>";
  h += "<h1 class=\"page\">" + esc(l.title) + "</h1>";
  h += "<p class=\"dim\">" + esc(l.english) + " · প্রায় " + bn(l.minutes) + " মিনিট</p>";
  h += "<div class=\"goal\"><strong>🎯 এই পাঠের লক্ষ্য:</strong> " + esc(l.goal) + "</div>";

  l.steps.forEach(function (s, i) {
    h += "<div class=\"step\"><h3>" + bn(i + 1) + ". " + esc(s.h) + "</h3><p>" + esc(s.b) + "</p></div>";
  });

  h += videoHtml(l.video, "images/thumbs/" + l.id + ".jpg");

  h += "<div class=\"diagram-note\"><h3 style=\"margin:0 0 6px\">🖼 Diagram-এর ব্যাখ্যা</h3><p style=\"margin:0\">" + esc(l.diagramCaption) + "</p>";
  h += "<p class=\"dim\" style=\"margin:8px 0 0\">Interactive Diagram অনলাইন সংস্করণে আছে; এখানে ব্যাখ্যাটা লেখা আকারে দেওয়া হলো।</p></div>";

  h += "<h2 class=\"sec\" style=\"margin-top:34px\">✋ নিজে অনুশীলন করো</h2><p>" + esc(l.practice) + "</p>";
  h += "<h2 class=\"sec\" style=\"margin-top:30px\">⚠ সাধারণ ভুল</h2><ul class=\"tight\">";
  l.mistakes.forEach(function (m) { h += "<li>" + esc(m) + "</li>"; });
  h += "</ul>";
  h += "<div class=\"callout orange\"><strong>🛡 Safety Tip:</strong> " + esc(l.safety) + "</div>";

  h += "<h2 class=\"sec\" style=\"margin-top:36px\">📝 Quiz — ৫টি প্রশ্ন</h2>";
  if (st.best !== null && st.best !== undefined) {
    h += "<p class=\"dim\">তোমার সেরা স্কোর: " + bn(st.best) + "/" + bn(5) + "</p>";
  }
  l.quiz.forEach(function (q, qi) {
    h += "<div class=\"quiz-q\"><p class=\"q\">" + bn(qi + 1) + ". " + esc(q.q) + "</p>";
    q.options.forEach(function (opt, oi) {
      var cls = "opt";
      if (quizChecked && oi === q.answer) cls += " right";
      else if (quizChecked && quizAnswers[qi] === oi) cls += " wrong";
      else if (quizAnswers[qi] === oi) cls += " sel";
      h += "<button type=\"button\" class=\"" + cls + "\" data-action=\"quiz-opt\" data-q=\"" + qi + "\" data-o=\"" + oi + "\">" + esc(opt) + "</button>";
    });
    if (quizChecked) {
      h += "<p class=\"explain\">" + (quizAnswers[qi] === q.answer ? "✓ ঠিক! " : "✗ ভুল। ") + esc(q.explain) + "</p>";
    }
    h += "</div>";
  });
  var answered = Object.keys(quizAnswers).length;
  if (!quizChecked) {
    h += "<p style=\"margin-top:18px\"><button type=\"button\" class=\"btn\" data-action=\"quiz-check\" data-lesson=\"" + l.id + "\"" + (answered < l.quiz.length ? " disabled style=\"opacity:.5\"" : "") + ">উত্তর মেলাও (" + bn(answered) + "/" + bn(l.quiz.length) + ")</button></p>";
  } else {
    var score = l.quiz.filter(function (q, qi) { return quizAnswers[qi] === q.answer; }).length;
    h += "<div class=\"callout sky\"><strong>তোমার স্কোর: " + bn(score) + "/" + bn(l.quiz.length) + "</strong> — "
      + (score === 5 ? "অসাধারণ! সব ঠিক।" : score >= 3 ? "ভালো! ভুলগুলোর ব্যাখ্যা পড়ে নাও।" : "আরেকবার পাঠটা পড়ে আবার চেষ্টা করো।")
      + "</div>";
    h += "<p style=\"margin-top:16px\"><button type=\"button\" class=\"btn ghost\" data-action=\"quiz-retry\">আবার Quiz দাও</button></p>";
  }

  h += "<p style=\"margin-top:26px\"><button type=\"button\" class=\"btn " + (st.done ? "ghost" : "") + "\" data-action=\"toggle-done\" data-lesson=\"" + l.id + "\">"
    + (st.done ? "✓ পাঠ শেষ হয়েছে (আবার খুলতে চাপ দাও)" : "পাঠ শেষ হয়েছে বলে চিহ্ন দাও") + "</button></p>";

  h += "<div class=\"pager\">";
  if (prev) h += "<a href=\"#/lesson/" + prev.id + "\"><span class=\"dir\">← আগের পাঠ</span><br /><strong>" + esc(prev.title) + "</strong></a>";
  if (next) h += "<a href=\"#/lesson/" + next.id + "\"><span class=\"dir\">পরের পাঠ →</span><br /><strong>" + esc(next.title) + "</strong></a>";
  h += "</div></main>";
  return h;
}

function careerHtml() {
  var c = D.career;
  var h = "<main class=\"narrow\"><a class=\"back\" href=\"#/\">← হোমে ফিরো</a>";
  h += "<p class=\"kicker\">ক্যারিয়ার</p><h1 class=\"page\">ড্রোনের ক্যারিয়ার ও প্রয়োজনীয়তা</h1>";
  h += "<p>" + esc(c.intro) + "</p><h2 class=\"sec\" style=\"margin-top:30px\">ড্রোন কেন প্রয়োজন?</h2>";
  h += "<div class=\"cards c2\">";
  c.needs.forEach(function (n) {
    h += "<article class=\"card\"><h3>" + esc(n.t) + "</h3><p>" + esc(n.b) + "</p></article>";
  });
  h += "</div>";
  h += videoHtml(D.videos.career, "images/thumbs/career-page.jpg", "ভিডিওতে ক্যারিয়ারগুলো দেখো");
  h += "<h2 class=\"sec\" style=\"margin-top:34px\">পেশাগুলো — প্রতিদিনের কাজ ও দক্ষতা</h2>";
  c.careers.forEach(function (x) {
    h += "<article class=\"card\" style=\"margin-top:14px\"><h3>" + esc(x.t) + "</h3>";
    h += "<p><strong>প্রতিদিনের কাজ:</strong> " + esc(x.day) + "</p>";
    h += "<p><strong>দরকারি দক্ষতা:</strong> " + esc(x.skill) + "</p></article>";
  });
  h += "<h2 class=\"sec\" style=\"margin-top:34px\">বাংলাদেশে নতুনদের ধাপে ধাপে পথ</h2><ol class=\"steps-num\">";
  c.steps.forEach(function (s, i) {
    h += "<li><span class=\"n\">" + bn(i + 1) + "</span><span>" + esc(s) + "</span></li>";
  });
  h += "</ol><div class=\"callout orange\"><strong>⚠ সৎ সতর্কতা</strong><ul class=\"tight\">";
  c.cautions.forEach(function (s) { h += "<li>" + esc(s) + "</li>"; });
  h += "</ul></div>";
  h += "<p style=\"margin-top:26px\"><a class=\"btn\" href=\"#/lesson/careers-overview\">Level ৪ শুরু করো →</a></p></main>";
  return h;
}

function safetyHtml() {
  var s = D.safety;
  var h = "<main class=\"narrow\"><a class=\"back\" href=\"#/\">← হোমে ফিরো</a>";
  h += "<p class=\"kicker\">নিরাপত্তা</p><h1 class=\"page\">নিরাপত্তা ও আইন</h1><p>" + esc(s.intro) + "</p>";
  h += "<h2 class=\"sec\" style=\"margin-top:30px\">নিরাপত্তার মূল নিয়ম</h2><ul class=\"tight\">";
  s.rules.forEach(function (r) { h += "<li>🛡 " + esc(r) + "</li>"; });
  h += "</ul><p style=\"margin-top:18px\"><a class=\"btn\" href=\"#/checklist\">☑ Pre-flight Checklist খোলো</a></p>";
  h += "<h2 class=\"sec\" style=\"margin-top:32px\">সতর্ক এলাকা — যেখানে বাড়তি সাবধানতা</h2><p>" + esc(s.cautionArea) + "</p>";
  h += "<h2 class=\"sec\" style=\"margin-top:32px\">বাংলাদেশের নিয়ম — অফিসিয়াল উৎস</h2>";
  h += "<div class=\"callout sky\"><p style=\"margin:0\">" + esc(s.official) + "</p>";
  h += "<p style=\"margin:16px 0 0\"><a class=\"btn blue\" href=\"" + D.caabUrl + "\" target=\"_blank\" rel=\"noreferrer\">CAAB-এর অফিসিয়াল CAC-5 নথি (PDF) ↗</a></p></div>";
  h += videoHtml(D.videos.safety, "images/thumbs/safety-policy.jpg", "বাংলা ব্যাখ্যার ভিডিও (বেসরকারি)");
  h += "<div class=\"callout orange\">উপরের ভিডিওটি একটি বেসরকারি চ্যানেলের ব্যাখ্যা, অফিসিয়াল নিয়ম নয়। সিদ্ধান্ত নেওয়ার আগে সবসময় CAAB-এর অফিসিয়াল নথি ও সর্বশেষ notice যাচাই করো।</div></main>";
  return h;
}

function buyingHtml() {
  var b = D.buying;
  var h = "<main class=\"narrow\"><a class=\"back\" href=\"#/\">← হোমে ফিরো</a>";
  h += "<p class=\"kicker\">কেনার গাইড</p><h1 class=\"page\">ড্রোন কেনার গাইড</h1><p>" + esc(b.intro) + "</p>";
  h += "<h2 class=\"sec\" style=\"margin-top:30px\">বাজেট ও লক্ষ্য অনুযায়ী</h2>";
  b.bands.forEach(function (x) {
    h += "<article class=\"card\" style=\"margin-top:14px\"><h3>" + esc(x.t) + "</h3><p>" + esc(x.b) + "</p></article>";
  });
  h += "<h2 class=\"sec\" style=\"margin-top:32px\">কেনার আগে যা যাচাই করবে</h2><ul class=\"tight\">";
  b.checks.forEach(function (c) { h += "<li>✓ " + esc(c) + "</li>"; });
  h += "</ul>";
  h += videoHtml(D.videos.buying, "images/thumbs/buying-used.jpg", "Second-hand ড্রোন কেনার আগে");
  h += "<p style=\"margin-top:26px\"><a class=\"btn\" href=\"#/lesson/drone-types\">Level ১-এর “ড্রোনের প্রকার” পাঠ →</a></p></main>";
  return h;
}

function faqHtml() {
  var h = "<main class=\"narrow\"><a class=\"back\" href=\"#/\">← হোমে ফিরো</a>";
  h += "<p class=\"kicker\">FAQ</p><h1 class=\"page\">সাধারণ প্রশ্ন ও যোগাযোগ</h1>";
  D.faqs.forEach(function (f, i) {
    h += "<div class=\"faq-item\"><button type=\"button\" data-action=\"faq\" data-i=\"" + i + "\">"
      + esc(f.q) + (faqOpen === i ? " ▾" : " ▸") + "</button>";
    if (faqOpen === i) h += "<p class=\"a\">" + esc(f.a) + "</p>";
    h += "</div>";
  });
  h += "<h2 class=\"sec\" style=\"margin-top:34px\">যোগাযোগ</h2>";
  h += "<div class=\"card\"><p>আমি ডোডো, তোমার ড্রোন ট্রেইনার — এই ওয়েবসাইটের প্রতিটি পাঠেই আমি পাশে আছি। কোনো পাঠ বুঝতে অসুবিধা হলে সেই পাঠের ভিডিওটা আবার দেখো, Glossary-তে শব্দের মানে খুঁজো, আর উপরের Search দিয়ে বিষয়টা খুঁজে নাও।</p>";
  h += "<p>এখানে কোনো ইমেইল, ফোন নম্বর বা ঠিকানা দেওয়া হয়নি — বানানো যোগাযোগের তথ্য দেওয়া ঠিক নয়। নিয়ম সংক্রান্ত প্রশ্নের জন্য CAAB-এর অফিসিয়াল উৎস দেখো, আর কেনা বা সার্ভিসের জন্য বিশ্বস্ত বিক্রেতা ও সার্ভিস সেন্টারের সঙ্গে সরাসরি কথা বলো।</p>";
  h += "<p><a class=\"btn small\" href=\"#/career\">ক্যারিয়ার পেজ</a> <a class=\"btn small ghost\" href=\"#/safety\">নিরাপত্তা ও আইন</a></p></div></main>";
  return h;
}

function checklistHtml() {
  var total = 0, ticked = 0;
  D.checklist.forEach(function (g) {
    g.items.forEach(function (item) {
      total++;
      if (checkTicks[g.group + "::" + item]) ticked++;
    });
  });
  var h = "<main class=\"narrow\"><a class=\"back no-print\" href=\"#/\">← হোমে ফিরো</a>";
  h += "<p class=\"kicker\">Checklist</p><h1 class=\"page\">Pre-flight Checklist</h1>";
  h += "<p class=\"dim\">ওড়ার আগে প্রতিবার প্রতিটি ঘরে টিক দাও। সব টিক হলে তবেই Take-off।</p>";
  h += "<div class=\"progress-line\"><span>মিলিয়ে দেখা হয়েছে</span><span>" + bn(ticked) + "/" + bn(total) + "</span></div>";
  h += "<div class=\"bar-track\"><div class=\"bar-fill\" style=\"width:" + (total ? (ticked / total) * 100 : 0) + "%\"></div></div>";
  if (ticked === total && total > 0) {
    h += "<div class=\"callout sky\"><strong>✓ সব মিলিয়ে দেখা হয়েছে।</strong> নিরাপদে ওড়ো, ডোডো তোমার সঙ্গে আছে!</div>";
  }
  D.checklist.forEach(function (g) {
    h += "<div class=\"check-group\"><h3 style=\"margin:0\">" + esc(g.group) + "</h3>";
    g.items.forEach(function (item) {
      var key = g.group + "::" + item;
      var on = !!checkTicks[key];
      h += "<label class=\"check-item" + (on ? " done" : "") + "\">";
      h += "<input type=\"checkbox\" data-check=\"" + esc(key) + "\"" + (on ? " checked" : "") + " />";
      h += "<span>" + esc(item) + "</span></label>";
    });
    h += "</div>";
  });
  h += "<p class=\"no-print\" style=\"margin-top:22px\"><button type=\"button\" class=\"btn\" data-action=\"print\">🖨 Checklist ছাপাও</button> ";
  h += "<button type=\"button\" class=\"btn ghost\" data-action=\"check-reset\">টিকগুলো মুছে দাও</button></p></main>";
  return h;
}

function renderSearch() {
  var box = document.getElementById("search-results");
  if (!box) return;
  var q = searchQuery.trim().toLowerCase();
  if (q.length < 2) { box.innerHTML = ""; return; }
  var lessons = D.lessons.filter(function (l) {
    return (l.title + " " + l.english + " " + l.keywords + " " + l.goal + " " + l.video.title)
      .toLowerCase().indexOf(q) !== -1;
  });
  var terms = D.glossary.filter(function (g) {
    return (g.term + " " + g.meaning).toLowerCase().indexOf(q) !== -1;
  });
  var h = "<div class=\"search-results\"><div class=\"wrap\">";
  if (!lessons.length && !terms.length) {
    h += "<p>“" + esc(searchQuery) + "” দিয়ে কিছু পাওয়া যায়নি। অন্য শব্দ দিয়ে চেষ্টা করো — যেমন Throttle, Hover, Battery।</p>";
  }
  lessons.forEach(function (l) {
    h += "<a href=\"#/lesson/" + l.id + "\"><strong>" + esc(l.title) + "</strong><br /><span class=\"sub\">"
      + esc(l.english) + " · Level " + bn(l.level) + "</span></a>";
  });
  terms.forEach(function (g) {
    h += "<p style=\"padding:9px 0;border-bottom:1px solid #155e8a;margin:0\"><strong>" + esc(g.term)
      + "</strong><br /><span class=\"sub\">" + esc(g.meaning) + "</span></p>";
  });
  h += "</div></div>";
  box.innerHTML = h;
}

var lastRoute = "";
function render() {
  var hash = location.hash || "#/";
  var route = hash.replace(/^#\//, "");
  var active = "home";
  var body = "";
  if (route === "" ) { body = homeHtml(); }
  else if (route.indexOf("lesson/") === 0) {
    active = "home";
    body = lessonHtml(lessonById(route.slice(7)));
  }
  else if (route === "career") { active = "career"; body = careerHtml(); }
  else if (route === "safety") { active = "safety"; body = safetyHtml(); }
  else if (route === "buying") { active = "buying"; body = buyingHtml(); }
  else if (route === "faq") { active = "faq"; body = faqHtml(); }
  else if (route === "checklist") { active = "checklist"; body = checklistHtml(); }
  else { body = homeHtml(); }
  app.innerHTML = headerHtml(active) + body + footerHtml();
  renderSearch();
  if (route !== lastRoute) { window.scrollTo(0, 0); lastRoute = route; }
}

app.addEventListener("click", function (e) {
  var el = e.target.closest("[data-action]");
  if (!el) return;
  var action = el.getAttribute("data-action");
  if (action === "theme") {
    var cur = document.documentElement.getAttribute("data-theme");
    var next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("dodo-theme", next); } catch (err) {}
    render();
  } else if (action === "quiz-opt") {
    if (quizChecked) return;
    quizAnswers[el.getAttribute("data-q")] = Number(el.getAttribute("data-o"));
    render();
  } else if (action === "quiz-check") {
    var l = lessonById(el.getAttribute("data-lesson"));
    var score = l.quiz.filter(function (q, qi) { return quizAnswers[qi] === q.answer; }).length;
    setLessonState(l.id, { best: score });
    quizChecked = true;
    render();
  } else if (action === "quiz-retry") {
    quizAnswers = {}; quizChecked = false; render();
  } else if (action === "toggle-done") {
    var id = el.getAttribute("data-lesson");
    setLessonState(id, { done: !lessonState(id).done });
    render();
  } else if (action === "faq") {
    var i = Number(el.getAttribute("data-i"));
    faqOpen = faqOpen === i ? -1 : i;
    render();
  } else if (action === "print") {
    window.print();
  } else if (action === "check-reset") {
    checkTicks = {}; render();
  }
});
app.addEventListener("input", function (e) {
  if (e.target.id === "search") {
    searchQuery = e.target.value;
    renderSearch();
  }
});
app.addEventListener("change", function (e) {
  var key = e.target.getAttribute && e.target.getAttribute("data-check");
  if (key) {
    checkTicks[key] = e.target.checked;
    render();
  }
});
window.addEventListener("hashchange", function () {
  quizAnswers = {};
  quizChecked = false;
  searchQuery = "";
  render();
});

(function initTheme() {
  var saved = null;
  try { saved = localStorage.getItem("dodo-theme"); } catch (e) {}
  if (saved === "light" || saved === "dark") {
    document.documentElement.setAttribute("data-theme", saved);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    document.documentElement.setAttribute("data-theme", "dark");
  }
})();
render();
