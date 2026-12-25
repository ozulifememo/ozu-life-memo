// こども大洲のゲーム「大洲の けしき まちがいさがし」(kids/game/machigai.html)。
// 2まいの絵(上と下、広い画面では左と右)の、ちがう所を5つずつ見つける。3まい(春・夏・冬の朝)。
// 絵は HTML の template[data-kms-s] の中の SVG。data-alt="add" は下の絵だけ、"del" は上の絵だけ、"fill:色" は下の絵で色をかえる。
// 当たりの場所は、ちがいの候補の data-hit(x,y。320×220 の中の座標)。おした所から 24 の中にあれば当たり。
// 字はすべて HTML の中(template)。JS が作る字は数字だけ。
// 記録は、まちがいの少なさ(同じなら時間)のいちばんだけを、端末の中(localStorage)に残す。ランキングにのせるかは、終わりの札で本人がえらぶ。
(function () {
  var root = document.querySelector(".kg-machigai");
  if (!root) return;
  // 音(曲と こうか音)。音の部品(kids-game-oto.js)が無いときは、何もしない
  function oto(n, a) { if (window.kdOto) window.kdOto.se(n, a); }
  function kyoku(n) { if (window.kdOto) { if (n) window.kdOto.bgm(n); else window.kdOto.stop(); } }
  var KEY = "kd-game-machigai";
  var NS = "http://www.w3.org/2000/svg";
  var R_HIT = 24;
  var pics = root.querySelector("[data-kms-pics]");
  var picA = root.querySelector('[data-kms-pic="a"]');
  var picB = root.querySelector('[data-kms-pic="b"]');
  var over = root.querySelector("[data-kms-over]");
  var tools = root.querySelector("[data-kms-tools]");
  var hintBtn = root.querySelector("[data-kms-hint]");
  var hudWhen = root.querySelector("[data-kms-when]");
  var hudN = root.querySelector("[data-kms-n]");
  var hudM = root.querySelector("[data-kms-m]");
  var hudT = root.querySelector("[data-kms-t]");
  var stages = root.querySelectorAll("template[data-kms-s]");
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} }
  var rec = load();
  function tpl(name) { return root.querySelector('template[data-kg-t="' + name + '"]').content.cloneNode(true); }
  function el(tag, at, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in at) e.setAttribute(k, at[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  var si = 0, hits = [], found = [], miss = 0, sec = 0, t0 = 0, timer = 0, playing = false;
  var cur = { x: 160, y: 110 }, curEl = null, marks = {};

  // 1まいの絵に、ちがいの候補が8つ(data-alt と data-hit)。遊ぶたびに5つをえらぶ(data-keep は かならず入れる)。
  // えらばなかった候補は、2まいとも同じにする(add は両方に出さない・del と fill は両方そのまま)。
  // えらんだ5つの場所は、template の data-hits にも書きもどす(確かめの道具 game_tameshi.py が読む)
  var PICK = 5;
  // おに: ちがいは8つ ぜんぶ。2まいめの絵は、かがみのように左右ぎゃく。1まい60びょう・ちがわない所を3回おすと おしまい・ヒントなし
  var ONI = window.kdOni, oni = false, before = 0, ONI_SEC = 60;
  function startOni() {
    oni = true; before = 0; miss = 0; sec = 0;
    ONI.begin({ life: 3, all: Array.prototype.reduce.call(stages, function (n, t) { return n + t.content.querySelectorAll("[data-alt]").length; }, 0) });
    oto("start");
    startStage(0);
  }
  function oniEnd(win) {
    playing = false;
    clearInterval(timer);
    pics.hidden = true;
    over.hidden = false;
    over.classList.add("kms-over--card");
    ONI.show(over, win, startOni, showStart);
  }
  function choose(t) {
    var all = Array.prototype.slice.call(t.content.querySelectorAll("[data-alt]"));
    if (oni) return all.map(function () { return true; });
    var keep = all.filter(function (e) { return e.hasAttribute("data-keep"); });
    var rest = all.filter(function (e) { return !e.hasAttribute("data-keep"); });
    for (var k = rest.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var x = rest[k]; rest[k] = rest[j]; rest[j] = x; }
    var on = keep.concat(rest.slice(0, PICK - keep.length));
    return all.map(function (e) { return on.indexOf(e) >= 0; });
  }
  function build(i) {
    var t = stages[i];
    var pick = choose(t);
    hits = [];
    Array.prototype.forEach.call(t.content.querySelectorAll("[data-alt]"), function (e, k) {
      if (!pick[k]) return;
      var p = e.getAttribute("data-hit").split(",");
      hits.push({ x: Number(p[0]), y: Number(p[1]) });
    });
    t.setAttribute("data-hits", hits.map(function (h) { return h.x + "," + h.y; }).join(";"));
    found = hits.map(function () { return false; });
    picB.style.transform = oni ? "scaleX(-1)" : "";
    [picA, picB].forEach(function (svg) {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var src = t.content.querySelector("svg").cloneNode(true);
      while (src.firstChild) svg.appendChild(src.firstChild);
      var b = svg === picB;
      svg.querySelectorAll("[data-alt]").forEach(function (e, k) {
        var alt = e.getAttribute("data-alt");
        if (!pick[k]) { if (alt === "add") e.parentNode.removeChild(e); return; } // えらばなかった候補は、2まいとも同じ
        if ((alt === "add" && !b) || (alt === "del" && b)) e.parentNode.removeChild(e);
        else if (b && alt.indexOf("fill:") === 0) e.setAttribute("fill", alt.slice(5));
      });
      // 2まいの絵で、defs の id がぶつからないように
      if (b) svg.querySelectorAll("[id]").forEach(function (e) {
        var id = e.id, nid = id + "-b";
        e.id = nid;
        svg.querySelectorAll("[fill='url(#" + id + ")']").forEach(function (f) { f.setAttribute("fill", "url(#" + nid + ")"); });
      });
      marks[b ? "b" : "a"] = el("g", { "class": "kms-marks" }, svg);
    });
    curEl = el("g", { "class": "kms-cur" }, picB);
    el("circle", { r: 13, fill: "none", stroke: "#1b5fa0", "stroke-width": 2.5 }, curEl);
    el("path", { d: "M-19 0H-8M8 0H19M0 -19V-8M0 8V19", stroke: "#1b5fa0", "stroke-width": 2.5 }, curEl);
    curEl.style.display = "none";
    moveCur(160, 110);
  }
  function moveCur(x, y) {
    cur.x = Math.max(6, Math.min(314, x));
    cur.y = Math.max(6, Math.min(214, y));
    if (curEl) curEl.setAttribute("transform", "translate(" + cur.x + " " + cur.y + ")");
  }
  function hud() {
    hudN.textContent = found.filter(Boolean).length;
    hudM.textContent = miss;
    hudT.textContent = Math.floor(sec + (playing ? (performance.now() - t0) / 1000 : 0));
  }

  function mark(i) {
    ["a", "b"].forEach(function (k) {
      var c = el("circle", { cx: hits[i].x, cy: hits[i].y, r: 19, "class": "kms-ok" }, marks[k]);
      if (!calm) { c.classList.add("kms-pop"); }
    });
  }
  function tap(x, y, svg) {
    if (!playing) return;
    var best = -1, bd = 1e9;
    hits.forEach(function (h, i) {
      if (found[i]) return;
      var d = Math.hypot(h.x - x, h.y - y);
      if (d < bd) { bd = d; best = i; }
    });
    // もう見つけた所をおしたときは、なにもしない
    var again = hits.some(function (h, i) { return found[i] && Math.hypot(h.x - x, h.y - y) < R_HIT; });
    if (best >= 0 && bd <= R_HIT) {
      found[best] = true;
      oto("get", found.filter(Boolean).length - 1);   // 見つけるたびに、音が1つ上がる
      mark(best);
      hud();
      if (oni) ONI.n(before + found.filter(Boolean).length);
      if (found.every(Boolean)) clearStage();
      return;
    }
    if (again) return;
    miss++;
    oto("ng");
    hud();
    if (oni && ONI.miss()) { oniEnd(false); return; }
    var g = el("g", { "class": "kms-x", transform: "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ")" }, marks[svg === picB ? "b" : "a"]);
    el("path", { d: "M-7 -7L7 7M7 -7L-7 7" }, g);
    setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 700);
  }
  function point(svg, e) {
    var r = svg.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width * 320;
    return { x: oni && svg === picB ? 320 - x : x, y: (e.clientY - r.top) / r.height * 220 };
  }
  [picA, picB].forEach(function (svg) {
    svg.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button > 0) return;
      if (curEl) curEl.style.display = "none";
      var p = point(svg, e);
      tap(p.x, p.y, svg);
    });
  });
  picB.addEventListener("keydown", function (e) {
    if (!playing) return;
    var k = e.key, step = e.shiftKey ? 4 : 12;
    var mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[k];
    if (mv && oni) mv[0] = -mv[0];   // 左右ぎゃくの絵では、見た目の向きに動かす
    if (mv) { e.preventDefault(); curEl.style.display = ""; moveCur(cur.x + mv[0], cur.y + mv[1]); return; }
    if (k === "Enter" || k === " ") { e.preventDefault(); curEl.style.display = ""; tap(cur.x, cur.y, picB); }
  });
  picB.addEventListener("focus", function () { if (playing && curEl) curEl.style.display = ""; });
  picB.addEventListener("blur", function () { if (curEl) curEl.style.display = "none"; });

  hintBtn.addEventListener("click", function () {
    if (!playing) return;
    var i = found.indexOf(false);
    if (i < 0) return;
    miss++;
    oto("hint");
    hud();
    ["a", "b"].forEach(function (k) {
      var c = el("circle", { cx: hits[i].x, cy: hits[i].y, r: 30, "class": "kms-hintc" }, marks[k]);
      setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 1800);
    });
  });

  function showOver(name, still) {
    over.innerHTML = "";
    over.appendChild(tpl(name));
    over.hidden = false;
    over.classList.add("kms-over--card");
    pics.hidden = true;
    tools.hidden = true;
    var b = over.querySelector("[data-kg-go], [data-kms-next]");
    if (b) setTimeout(function () { b.focus({ preventScroll: true }); }, 30);
    var r = root.getBoundingClientRect();
    // はじめの札では動かさない(ページを開いたとたん、題とせつめいをとばしてゲームの所へ動いていた)
    if (!still && (r.top < 0 || r.top > window.innerHeight / 2)) root.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    return over;
  }
  function startStage(i) {
    si = i;
    build(i);
    hudWhen.innerHTML = "";
    hudWhen.appendChild(tpl("w" + (i + 1)));
    over.hidden = true;
    over.classList.remove("kms-over--card");
    pics.hidden = false;
    tools.hidden = oni;
    playing = true;
    if (oni) ONI.clock(ONI_SEC, function () { oniEnd(false); });
    kyoku("nonbiri");
    t0 = performance.now();
    clearInterval(timer);
    timer = setInterval(hud, 250);
    hud();
    var r = root.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight / 2) root.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  }
  function clearStage() {
    playing = false;
    ONI.stop();
    oto("clear");
    sec += (performance.now() - t0) / 1000;
    clearInterval(timer);
    hud();
    setTimeout(function () {
      if (oni) {
        before += hits.length;
        if (si < stages.length - 1) startStage(si + 1); else oniEnd(true);
        return;
      }
      var o = showOver("c" + (si + 1));
      o.querySelector("[data-kms-next]").addEventListener("click", function () {
        if (si < stages.length - 1) startStage(si + 1); else end();
      });
    }, calm ? 300 : 900);
  }
  function end() {
    var s = Math.max(1, Math.round(sec));
    var b = rec.best;
    var isNew = !b || miss < b.m || (miss === b.m && s < b.s);
    if (isNew) { rec.best = { m: miss, s: s }; save(); }
    kyoku();
    oto(isNew ? "best" : "end");
    var o = showOver("end");
    o.querySelector("[data-kms-sm]").textContent = miss;
    o.querySelector("[data-kms-ss]").textContent = s;
    o.querySelector("[data-kg-new]").hidden = !isNew;
    o.querySelector("[data-kg-go]").addEventListener("click", play);
    ONI.wire(o, startOni, showStart);
    document.dispatchEvent(new CustomEvent("kd-game-end", { detail: { board: "machigai", score: miss, sub: s, card: o.querySelector(".kg-card") } }));
  }
  function play() {
    oni = false; ONI.off();
    miss = 0; sec = 0;
    oto("start");
    startStage(0);
  }
  function showStart() {
    oni = false; ONI.off();
    var o = showOver("start", true);
    ONI.wire(o, startOni, showStart);
    o.querySelector("[data-kg-go]").addEventListener("click", play);
    if (rec.best) {
      var p = o.querySelector("[data-kms-best]");
      p.hidden = false;
      p.querySelector("[data-kms-best-m]").textContent = rec.best.m;
      p.querySelector("[data-kms-best-s]").textContent = rec.best.s;
    }
  }
  showStart();
})();
