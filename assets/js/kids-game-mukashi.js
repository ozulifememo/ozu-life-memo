// こども大洲のゲーム「むかしの大洲さがし」(kids/game/mukashi.html)。
// 同じ場所を空からとった2まいの写真(1996年と2019年度)を見くらべて、1996年になかった物の番号をえらぶ。
// 場所と印は HTML の .mk-q(data-k: n=1996年になかった・o=1996年にもあった。data-x,y は 320×220 の中の座標)。字も HTML の中で、JS が作る字は番号と数字だけ。
// 記録(せいかいの数のいちばん)は、この端末の中(localStorage)にだけ残す。どこへも送らない。
(function () {
  var root = document.querySelector(".kg-mukashi");
  if (!root) return;
  function oto(n, a) { if (window.kdOto) window.kdOto.se(n, a); }
  function kyoku(n) { if (window.kdOto) { if (n) window.kdOto.bgm(n); else window.kdOto.stop(); } }
  var KEY = "kd-game-mukashi", NS = "http://www.w3.org/2000/svg", DIR = root.getAttribute("data-img");
  function $(s) { return root.querySelector(s); }
  var play = $("[data-mk-play]"), over = $("[data-mk-over]"), say = $("[data-mk-say]"), btns = $("[data-mk-btns]");
  var YS = ["1996", "2019"];
  var places = Array.prototype.map.call(root.querySelectorAll(".mk-q"), function (q) {
    return { id: q.getAttribute("data-id"), name: q.querySelector("b").innerHTML, ms: Array.prototype.map.call(q.querySelectorAll("p"), function (p) {
      return { k: p.getAttribute("data-k"), x: Number(p.getAttribute("data-x")), y: Number(p.getAttribute("data-y")), t: p.innerHTML };
    }) };
  });
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} }
  var rec = load();
  rec.best = rec.best || {};
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function of(p, k) { return p.ms.filter(function (m) { return m.k === k; }); }
  function tpl(n) { return $('template[data-mk-t="' + n + '"]').content.cloneNode(true); }

  var ONI = window.kdOni, oni = false, ONI_SEC = 12;
  var level = "e", list = [], no = 0, ok = 0, cur = null, open = false;

  // 1もん。k は、答えの種類(n か o)。num は番号の数
  function make(p, k, num) {
    var ans = shuffle(of(p, k))[0], ms = shuffle(of(p, k === "n" ? "o" : "n")).slice(0, num - 1);
    return { p: p, k: k, ans: ans, ms: shuffle(ms.concat([ans])) };
  }
  function begin(lv) {
    oni = false; ONI.off();
    level = lv;
    list = shuffle(places.slice()).map(function (p) { return make(p, "n", lv === "e" ? 3 : 4); });
    first();
  }
  // おに: 8つの場所のぜんぶと、「1996年にも あったのは どれ?」の問い(1996年になかった印が3つ以上ある場所)。1もん12びょう・ハート3つ
  function startOni() {
    oni = true; level = "o";
    var a = places.map(function (p) { return make(p, "n", 4); });
    var b = places.filter(function (p) { return of(p, "n").length >= 3; }).map(function (p) { return make(p, "o", 4); });
    list = shuffle(a).concat(shuffle(b));
    ONI.begin({ life: 3, all: list.length });
    first();
  }
  function first() {
    no = 0; ok = 0;
    oto("start"); kyoku("kangae");
    over.hidden = true; over.innerHTML = "";
    play.hidden = false;
    show();
    var r = root.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) root.scrollIntoView({ block: "start" });
  }
  function hud() {
    $("[data-mk-no]").textContent = Math.min(no + 1, list.length);
    $("[data-mk-all]").textContent = list.length || places.length;
    $("[data-mk-ok]").textContent = ok;
  }
  function ready(p, fn) {   // 2まいの写真が出てから、時計を動かす
    var n = 0, done = false;
    function one() { if (++n >= 2 && !done) { done = true; fn(); } }
    YS.forEach(function (y) {
      var im = $('[data-mk-img="' + y + '"]'), src = DIR + p.id + "-" + y + ".webp";
      if (im.getAttribute("src") === src && im.complete) { one(); return; }
      im.onload = im.onerror = one;
      im.src = src;
    });
  }
  function el(tag, at, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in at) e.setAttribute(k, at[k]);
    parent.appendChild(e);
    return e;
  }
  function marks(y, on) {
    var svg = $('[data-mk-svg="' + y + '"]');
    svg.innerHTML = "";
    if (!on) return;
    cur.ms.forEach(function (m, i) {
      var g = el("g", { "class": "mk-m", "data-i": i }, svg);
      el("circle", { "class": "a", cx: m.x, cy: m.y, r: 17 }, g);
      el("circle", { "class": "b", cx: m.x, cy: m.y, r: 17 }, g);
      // 番号は丸の左上。はしに近いときは、写真の中へ寄せる
      var nx = m.x > 36 ? m.x - 19 : m.x + 19, ny = m.y > 32 ? m.y - 17 : m.y + 17;
      el("circle", { "class": "c", cx: nx, cy: ny, r: 10 }, g);
      el("text", { x: nx, y: ny + 5.4 }, g).textContent = i + 1;
      g.addEventListener("click", function () { answer(i); });
    });
  }
  function put(name, more) {
    say.innerHTML = "";
    var p = document.createElement("p");
    if (more === undefined) {   // 問い。場所の名前を上に
      var s = document.createElement("span");
      s.innerHTML = cur.p.name;
      p.appendChild(s);
      p.appendChild(document.createElement("br"));
    }
    p.appendChild(tpl(name));
    var a = p.querySelector("[data-mk-ans]");
    if (a) a.textContent = cur.ms.indexOf(cur.ans) + 1;
    if (more) { var t = document.createElement("span"); t.innerHTML = more; p.appendChild(t); }
    say.appendChild(p);
  }
  function show() {
    cur = list[no];
    hud();
    put(cur.k === "n" ? "q-n" : "q-o");
    marks("2019", true);
    marks("1996", level === "e");
    btns.innerHTML = "";
    cur.ms.forEach(function (m, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "mk-b"; b.textContent = i + 1;
      b.addEventListener("click", function () { answer(i); });
      btns.appendChild(b);
    });
    open = true;
    var me = cur;
    ready(cur.p, function () {
      if (oni && open && cur === me) ONI.clock(ONI_SEC, function () { answer(-1); });
      if (list[no + 1]) YS.forEach(function (y) { new Image().src = DIR + list[no + 1].p.id + "-" + y + ".webp"; });   // つぎの写真を先に読む
    });
  }
  function answer(i) {
    if (!open) return;
    open = false;
    ONI.stop();
    var a = cur.ms.indexOf(cur.ans), good = i === a, dead = false;
    if (good) ok++; else if (oni) dead = ONI.miss();
    if (oni) ONI.n(ok);
    oto(good ? "ok" : "ng");
    marks("1996", true);   // 答えのあとは、両方の写真に丸を出す
    Array.prototype.forEach.call(root.querySelectorAll(".mk-m"), function (g) { g.classList.add(Number(g.getAttribute("data-i")) === a ? "ans" : "off"); });
    $("[data-mk-ok]").textContent = ok;
    put(good ? "ok" : i < 0 ? "late" : "ng", cur.ans.t);
    btns.innerHTML = "";
    btns.appendChild(tpl("next"));
    var b = btns.querySelector("[data-mk-next]");
    b.addEventListener("click", function () {
      if (dead) { finish(); ONI.show(over, false, startOni, showStart); return; }
      no++;
      if (no < list.length) { show(); return; }
      finish();
      if (oni) ONI.show(over, true, startOni, showStart); else end();
    });
    setTimeout(function () { b.focus({ preventScroll: true }); }, 30);
  }
  function finish() { cur = null; play.hidden = true; over.hidden = false; }
  function card(name) {
    over.innerHTML = "";
    over.appendChild($('template[data-kg-t="' + name + '"]').content.cloneNode(true));
    Array.prototype.forEach.call(over.querySelectorAll("[data-mk-go]"), function (b) {
      b.addEventListener("click", function () { begin(b.getAttribute("data-mk-go")); });
    });
    ONI.wire(over, startOni, showStart);
  }
  function end() {
    var isNew = !(rec.best[level] >= ok);
    if (isNew) { rec.best[level] = ok; save(); }
    kyoku();
    oto(isNew ? "best" : "end");
    card("end");
    over.querySelector("[data-mk-res]").textContent = ok;
    over.querySelector("[data-kg-new]").hidden = !isNew;
    setTimeout(function () { var b = over.querySelector("[data-mk-go]"); if (b) b.focus({ preventScroll: true }); }, 30);
  }
  function showStart() {
    oni = false; ONI.off();
    list = []; no = 0; ok = 0;
    hud();
    play.hidden = true; over.hidden = false;
    card("start");
    var b = over.querySelector("[data-mk-best]"), r = rec.best;
    if (r.e !== undefined || r.n !== undefined) {
      b.hidden = false;
      b.querySelector("[data-mk-be]").textContent = r.e === undefined ? "-" : r.e;
      b.querySelector("[data-mk-bn]").textContent = r.n === undefined ? "-" : r.n;
    }
  }
  document.addEventListener("keydown", function (e) {
    if (!open || e.ctrlKey || e.metaKey || e.altKey) return;
    var i = "1234".indexOf(e.key);
    if (e.key.length === 1 && i >= 0 && cur && i < cur.ms.length) { e.preventDefault(); answer(i); }
  });
  showStart();
})();
