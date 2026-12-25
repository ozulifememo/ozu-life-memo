// こども大洲のゲーム「大洲えあわせ」(kids/game/eawase.html)。神経衰弱の形。
// 10この絵(HTML の .ke-item。絵は SVG、名前とひみつの文にはふりがな)から6組か8組をえらんで、カードを並べる。
// 記録は、むずかしさごとの、いちばん少ないめくった回数と、そろえた絵(ずかん)の名前だけを、この端末の中(localStorage)に残す。どこへも送らない。
(function () {
  var root = document.querySelector(".kg-eawase");
  if (!root) return;
  var box = root.querySelector("[data-ke-box]");
  // 音(曲と こうか音)。音の部品(kids-game-oto.js)が無いときは、何もしない
  function oto(n, a) { if (window.kdOto) window.kdOto.se(n, a); }
  function kyoku(n) { if (window.kdOto) { if (n) window.kdOto.bgm(n); else window.kdOto.stop(); } }
  var fact = root.querySelector("[data-ke-fact]");
  var items = Array.prototype.slice.call(root.querySelectorAll(".ke-item"));
  var KEY = "kd-game-eawase";
  var movesEl = root.querySelector("[data-kg-moves]");
  var pairsEl = root.querySelector("[data-kg-pairs]");
  var allEl = root.querySelector("[data-kg-all]");
  var secEl = root.querySelector("[data-kg-sec]");
  // 上に貼りつく頭の帯の下の線(ここより上は見えない)
  function topLine() {
    var h = document.querySelector(".site-header");
    return h ? Math.max(0, h.getBoundingClientRect().bottom) : 0;
  }
  // 一度で動かす(サイトの CSS が html を「なめらか」にしているので、その間だけ外す)
  function jump(fn) {
    var h = document.documentElement, old = h.style.scrollBehavior;
    h.style.scrollBehavior = "auto";
    fn();
    h.style.scrollBehavior = old;
  }

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} }
  var rec = load();
  rec.zukan = rec.zukan || [];
  rec.best = rec.best || {};

  var N = 6, cards = [], open = [], moves = 0, pairs = 0, lock = false, t0 = 0, timer = null, sec = 0;

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function hud() {
    movesEl.textContent = moves;
    pairsEl.textContent = pairs;
    allEl.textContent = N;
    secEl.textContent = sec;
  }
  function tpl(name) {
    var t = root.querySelector('template[data-kg-t="' + name + '"]');
    box.innerHTML = "";
    box.appendChild(t.content.cloneNode(true));
    var go = box.querySelector("[data-kg-go]");
    if (go) setTimeout(function () { go.focus({ preventScroll: true }); }, 30);
    return box;
  }
  function zukan(el) {
    el.querySelector("[data-ke-zukan-n]").textContent = rec.zukan.length;
    el.querySelector("[data-ke-zukan]").innerHTML = items.map(function (it) {
      var on = rec.zukan.indexOf(it.getAttribute("data-id")) >= 0;
      return '<li class="' + (on ? "on" : "") + '">' + it.querySelector("b").innerHTML + "</li>";
    }).join("");
  }
  function levelButtons(el) {
    el.querySelectorAll("[data-ke-n]").forEach(function (b) {
      b.addEventListener("click", function () { start(parseInt(b.getAttribute("data-ke-n"), 10)); });
    });
  }
  // ひみつの欄に、はじめは「ここに出るよ」を置く(広い画面では札の右に並ぶ。スマホでは出さない)
  function hint() {
    fact.innerHTML = "";
    fact.appendChild(root.querySelector('template[data-kg-t="hint"]').content.cloneNode(true));
  }
  // おに: 10組20まい。はじめの10びょうだけ ぜんぶ見せて、おぼえてもらう。まちがい3回で おしまい(見てから遊ぶので、運では決まらない)
  var ONI = window.kdOni, oni = false, ONI_SEC = 10, peekT = 0;
  function startOni() {
    ONI.begin({ life: 3, all: 10 });
    start(10, true);
    lock = true;
    cards.forEach(function (c) { c.el.classList.add("ke-open"); });
    ONI.clock(ONI_SEC, function () {
      ONI.bar(null);
      cards.forEach(function (c) { c.el.classList.remove("ke-open"); });
      oto("flip");
      peekT = setTimeout(function () { lock = false; }, 350);
    });
  }
  function oniEnd(win) { clearInterval(timer); lock = true; ONI.show(box, win, startOni, showStart); }
  function showStart() {
    oni = false; ONI.off(); clearTimeout(peekT);
    hint();
    var el = tpl("start");
    ONI.wire(el, startOni, showStart);
    var b = el.querySelector("[data-ke-best]");
    if (rec.best["6"] || rec.best["8"]) {
      b.hidden = false;
      b.querySelector("[data-ke-b6]").textContent = rec.best["6"] || "-";
      b.querySelector("[data-ke-b8]").textContent = rec.best["8"] || "-";
    }
    zukan(el);
    levelButtons(el);
  }

  function start(n, o) {
    oni = !!o;
    clearTimeout(peekT);
    if (!oni) ONI.off();
    N = n;
    moves = 0; pairs = 0; open = []; lock = false; sec = 0;
    kyoku("nonbiri");
    oto("start");
    hint();
    var pick = shuffle(items.slice()).slice(0, N);
    var deck = shuffle(pick.concat(pick));
    box.innerHTML = '<div class="ke-grid ke-grid--' + N + '" role="group" aria-label="カード"></div>';
    var grid = box.querySelector(".ke-grid");
    cards = deck.map(function (it, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ke-card";
      b.setAttribute("aria-label", (i + 1) + "ばんめのカード");
      b.innerHTML = '<span class="ke-in"><span class="ke-back" aria-hidden="true"></span>' +
        '<span class="ke-front">' + it.querySelector("svg").outerHTML + '<span class="ke-name">' + it.querySelector("b").innerHTML + "</span></span></span>";
      b.addEventListener("click", function () { flip(i); });
      grid.appendChild(b);
      return { el: b, it: it, id: it.getAttribute("data-id"), done: false };
    });
    hud();
    clearInterval(timer);
    t0 = 0;
    // スマホでは、札の下に出るひみつの欄(約200px)まで画面に入るように、遊ぶ場所を上へ動かす
    var r = root.getBoundingClientRect();
    var below = window.innerWidth < 760 ? 200 : 0;
    // 動かすのは一度で(なめらかに動かすと、動いているあいだに札をおして、止まった所がずれる)
    if (r.top < topLine() || r.bottom + below > window.innerHeight) jump(function () { root.scrollIntoView({ block: "start" }); });
    setTimeout(function () { cards[0].el.focus({ preventScroll: true }); }, 30);
  }

  function flip(i) {
    var c = cards[i];
    if (lock || c.done || open.indexOf(i) >= 0) return;
    if (!t0) {
      t0 = Date.now();
      timer = setInterval(function () { sec = Math.floor((Date.now() - t0) / 1000); hud(); }, 250);
    }
    c.el.classList.add("ke-open");
    oto("flip");
    c.el.setAttribute("aria-label", c.it.querySelector("b").textContent.replace(/\s+/g, ""));
    open.push(i);
    if (open.length < 2) return;
    moves++;
    var a = cards[open[0]], b = cards[open[1]];
    if (a.id === b.id) {
      a.done = b.done = true;
      a.el.classList.add("ke-done"); b.el.classList.add("ke-done");
      a.el.disabled = b.el.disabled = true;
      pairs++;
      oto("ok");
      open = [];
      if (rec.zukan.indexOf(a.id) < 0) { rec.zukan.push(a.id); save(); }
      showFact(a.it);
      hud();
      if (oni) ONI.n(pairs);
      if (pairs >= N) setTimeout(function () { if (oni) oniEnd(true); else end(); }, 700);
    } else {
      lock = true;
      hud();
      var dead = oni && ONI.miss();
      setTimeout(function () {
        if (dead) { oniEnd(false); return; }
        [a, b].forEach(function (x) { x.el.classList.remove("ke-open"); x.el.setAttribute("aria-label", "カード"); });
        oto("flip");   // そろわなかった札が もどる音(まちがいの音は鳴らさない。めくって おぼえる遊びなので)
        open = [];
        lock = false;
      }, 950);
    }
  }
  function showFact(it) {
    fact.innerHTML = '<div class="ke-fact-in">' + it.querySelector("svg").outerHTML +
      '<div><p class="ke-fact-t">' + it.querySelector("b").innerHTML + "</p><p>" + it.querySelector("p").innerHTML + "</p>" +
      it.querySelector("a").outerHTML + "</div></div>";
  }
  function end() {
    clearInterval(timer);
    sec = Math.floor((Date.now() - t0) / 1000);
    hud();
    var k = String(N);
    var isNew = !rec.best[k] || moves < rec.best[k];
    if (isNew) { rec.best[k] = moves; save(); }
    kyoku();
    oto(isNew ? "best" : "end");
    var el = tpl("end");
    el.querySelector("[data-ke-moves]").textContent = moves;
    el.querySelector("[data-ke-sec]").textContent = sec;
    el.querySelector("[data-kg-new]").hidden = !isNew;
    // スマホでは、さいごにそろった絵のひみつを、終わりの札の中へ移す(札の下のままだと、終わりの札に押されて画面の外になった)
    if (window.innerWidth < 760 && fact.firstChild) {
      var last = fact.firstChild;
      last.classList.add("ke-fact-end");
      var rec1 = el.querySelector("[data-kg-new]");
      rec1.parentNode.insertBefore(last, rec1.nextSibling);
      fact.innerHTML = "";
    }
    zukan(el);
    levelButtons(el);
    ONI.wire(el, startOni, showStart);
    // ランキングの欄(kids-game-rank.js)に知らせる。送るかは、遊んだ人が決める
    document.dispatchEvent(new CustomEvent("kd-game-end", { detail: { board: "eawase" + N, score: moves, sub: sec, card: el.querySelector(".kg-card") || el } }));
  }

  // ← → ↑ ↓ で、カードのあいだを動く
  box.addEventListener("keydown", function (e) {
    var keys = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: "u", ArrowDown: "d" };
    if (!(e.key in keys) || !cards.length) return;
    var j = cards.map(function (c) { return c.el; }).indexOf(document.activeElement);
    if (j < 0) return;
    e.preventDefault();
    var cols = oni ? 5 : 4;
    var d = keys[e.key];
    var k = d === "u" ? j - cols : d === "d" ? j + cols : j + d;
    if (k >= 0 && k < cards.length) cards[k].el.focus();
  });

  hud();
  showStart();
})();
