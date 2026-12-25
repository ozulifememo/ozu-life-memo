// こども大洲のゲーム「大洲ことばカルタ」(kids/game/karuta.html)。
// 読み札(ことばじてんの説明。答えのことばは ◯◯ にしてある)を区切りごとに出し、6まいの取り札から、そのことばをえらぶ。10まいで1回。
// 字はすべて HTML の中(.kr-w)。JS は数字を入れかえ、札を出し入れするだけ。
// 記録は、いちばんの記録(取れたまい数・びょう)と、1回目で取れたことばの名前(id)だけを、この端末の中(localStorage)に残す。どこへも送らない。
(function () {
  var root = document.querySelector(".kg-karuta");
  if (!root) return;
  var box = root.querySelector("[data-kr-box]");
  // 音(曲と こうか音)。音の部品(kids-game-oto.js)が無いときは、何もしない
  function oto(n, a) { if (window.kdOto) window.kdOto.se(n, a); }
  function kyoku(n) { if (window.kdOto) { if (n) window.kdOto.bgm(n); else window.kdOto.stop(); } }
  var words = Array.prototype.slice.call(root.querySelectorAll(".kr-w"));
  var KEY = "kd-game-karuta";
  var Q = 10;
  var STEP = 900;
  var qEl = root.querySelector("[data-kg-q]");
  var nEl = root.querySelector("[data-kg-n]");
  var secEl = root.querySelector("[data-kg-sec]");
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var how = calm ? "auto" : "smooth";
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

  var order = [], qi = 0, got = 0, miss = false, t0 = 0, sec = 0, timer = null, reveal = null, cards = [], done = false;

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function id(w) { return w.getAttribute("data-id"); }
  function grp(w) { return w.getAttribute("data-g"); }
  function hud() {
    qEl.textContent = Math.min(qi + 1, Q);
    nEl.textContent = got;
    secEl.textContent = sec;
  }
  function tpl(name, into) {
    var t = root.querySelector('template[data-kg-t="' + name + '"]');
    var frag = t.content.cloneNode(true);
    if (into) { into.appendChild(frag); return into; }
    box.innerHTML = "";
    box.appendChild(frag);
    var go = box.querySelector("[data-kg-go]");
    if (go) {
      go.addEventListener("click", start);
      setTimeout(function () { go.focus({ preventScroll: true }); }, 30);
    }
    return box;
  }
  function zukanN(el) {
    var n = el.querySelector("[data-kr-zukan-n]");
    if (n) n.textContent = rec.zukan.length;
  }
  // おに: 取り札12まい・1まい5びょう・20まい。まちがいか時間ぎれが3回で おしまい。当たったら、すぐ つぎへ
  var ONI = window.kdOni, oni = false, ONI_SEC = 5, ONI_Q = 20, ONI_STEP = 400;
  function startOni() {
    oni = true;
    ONI.begin({ life: 3, all: ONI_Q });
    order = shuffle(words.slice()).slice(0, ONI_Q);
    qi = 0; got = 0; done = false;
    kyoku("oshiro");
    oto("start");
    clearInterval(timer);
    ask();
  }
  function oniEnd(win) { clearInterval(reveal); cards = []; ONI.show(box, win, startOni, showStart); }
  function oniTake(w, b, ans) {   // w が null は、時間ぎれ
    var ok = w === ans;
    done = true;
    ONI.stop();
    clearInterval(reveal);
    cards.forEach(function (c) { c.disabled = true; });
    if (b) b.classList.add(ok ? "ok" : "ng");
    oto(ok ? "ok" : "ng");
    if (ok) {
      ONI.n(++got);
      setTimeout(function () { if (oni) { qi++; oniNext(); } }, 450);
      return;
    }
    var dead = ONI.miss();
    box.querySelectorAll(".kr-hide").forEach(function (s) { s.classList.remove("kr-hide"); });
    cards.forEach(function (c) { if (c.kdW === ans) c.classList.add("ok"); });
    // 答えを読む時間をとる(おぼえると、つぎは取れる)。つぎの札は、ボタンをおしてから
    var after = box.querySelector("[data-kr-after]"), nx = after.querySelector("[data-kr-next]"), full = document.createElement("span");
    full.className = "kr-full-t";
    full.innerHTML = "<b>" + ans.querySelector("b").innerHTML + "</b> " + ans.querySelector(".kr-full").innerHTML;
    box.querySelector("[data-kr-res]").appendChild(full);
    after.hidden = false;
    nx.kdDead = dead;
    setTimeout(function () { nx.focus({ preventScroll: true }); }, 30);
  }
  function oniNext() { if (qi >= ONI_Q) oniEnd(true); else ask(); }
  function showStart() {
    oni = false; ONI.off();
    var el = tpl("start");
    ONI.wire(el, startOni, showStart);
    if (rec.best) {
      var b = el.querySelector("[data-kr-best]");
      b.hidden = false;
      b.querySelector("[data-kr-best-n]").textContent = rec.best.n;
      b.querySelector("[data-kr-best-s]").textContent = rec.best.s;
    }
    zukanN(el);
  }

  // まだ取れていないことばを先に出す
  function pick() {
    var fresh = shuffle(words.filter(function (w) { return rec.zukan.indexOf(id(w)) < 0; }));
    var old = shuffle(words.filter(function (w) { return rec.zukan.indexOf(id(w)) >= 0; }));
    return fresh.concat(old).slice(0, Q);
  }
  // 取り札6まい: 答え + 同じ組から2まい + ほかの組から3まい(足りなければ、どこからでも)
  function choices(ans) {
    var M = oni ? 12 : 6;   // 取り札の数
    var same = shuffle(words.filter(function (w) { return w !== ans && grp(w) === grp(ans); })).slice(0, oni ? 6 : 2);
    var rest = shuffle(words.filter(function (w) { return w !== ans && same.indexOf(w) < 0; }));
    var other = rest.filter(function (w) { return grp(w) !== grp(ans); }).slice(0, M - 1 - same.length);
    var list = [ans].concat(same, other);
    for (var i = 0; list.length < M && i < rest.length; i++) if (list.indexOf(rest[i]) < 0) list.push(rest[i]);
    return shuffle(list);
  }

  function start() {
    oni = false; ONI.off();
    order = pick();
    qi = 0; got = 0; sec = 0; done = false;
    kyoku("oshiro");
    oto("start");
    t0 = Date.now();
    clearInterval(timer);
    timer = setInterval(function () { sec = Math.floor((Date.now() - t0) / 1000); hud(); }, 250);
    ask();
  }

  function ask() {
    if (!oni && qi >= Q) { end(); return; }
    miss = false; done = false;
    hud();
    var el = tpl("play");
    var ans = order[qi];
    var yomi = el.querySelector("[data-kr-yomi]");
    yomi.innerHTML = ans.querySelector(".kr-yomi-src").innerHTML;
    var parts = Array.prototype.slice.call(yomi.children);
    parts.forEach(function (s) { s.classList.add("kr-hide"); });
    var k = 0;
    clearInterval(reveal);
    function one() {
      if (k < parts.length) parts[k++].classList.remove("kr-hide");
      if (k >= parts.length) clearInterval(reveal);
    }
    one();
    reveal = setInterval(one, oni ? ONI_STEP : STEP);
    var fuda = el.querySelector("[data-kr-fuda]");
    cards = choices(ans).map(function (w, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "kr-c";
      b.innerHTML = w.querySelector("b").innerHTML;
      b.kdW = w;
      b.addEventListener("click", function () { take(w, b, ans); });
      fuda.appendChild(b);
      return b;
    });
    el.querySelector("[data-kr-next]").addEventListener("click", function (e) {
      if (oni && e.currentTarget.kdDead) { oniEnd(false); return; }
      qi++; oto("flip");
      if (oni) oniNext(); else ask();
    });
    if (oni) ONI.clock(ONI_SEC, function () { oniTake(null, null, ans); });
    setTimeout(function () { if (cards.indexOf(document.activeElement) < 0) cards[0].focus({ preventScroll: true }); }, 30);   // もう札が選ばれていたら(矢印キーで先に動かしたとき)、1まい目へ戻さない
    // 読み札と6まいの取り札が、いっしょに見えるように(スマホで、取り札を選ぶとき読み札が画面の上に出ていた)
    // 戻すのは一度で(なめらかに動かすと、動いているあいだに札をおして、止まった所がずれる)。答えのあとの下への動きが続いていたら、先に止める
    jump(function () {
      window.scrollTo(0, window.scrollY);
      var rr = root.getBoundingClientRect();
      if (rr.top < topLine() || fuda.getBoundingClientRect().bottom > window.innerHeight) root.scrollIntoView({ block: "start" });
    });
  }

  function take(w, b, ans) {
    if (done || b.disabled) return;
    if (oni) { oniTake(w, b, ans); return; }
    var after = box.querySelector("[data-kr-after]");
    var res = box.querySelector("[data-kr-res]");
    if (w !== ans) {
      miss = true;
      oto("ng");
      b.classList.add("ng");
      b.disabled = true;
      res.innerHTML = "";
      tpl("ng", res);
      after.hidden = false;
      after.querySelector("[data-kr-next]").hidden = true;
      return;
    }
    done = true;
    oto("ok");
    clearInterval(reveal);
    box.querySelectorAll(".kr-hide").forEach(function (s) { s.classList.remove("kr-hide"); });
    b.classList.add("ok");
    cards.forEach(function (c) { c.disabled = true; });
    if (!miss) {
      got++;
      if (rec.zukan.indexOf(id(ans)) < 0) { rec.zukan.push(id(ans)); save(); }
    }
    hud();
    res.innerHTML = "";
    tpl(miss ? "ok2" : "ok", res);
    var full = document.createElement("span");
    full.className = "kr-full-t";
    full.innerHTML = "<b>" + ans.querySelector("b").innerHTML + "</b> " + ans.querySelector(".kr-full").innerHTML + " ";
    res.appendChild(full);
    res.appendChild(ans.querySelector("a").cloneNode(true));
    after.hidden = false;
    var nx = after.querySelector("[data-kr-next]");
    nx.hidden = false;
    setTimeout(function () { nx.focus({ preventScroll: true }); }, 30);
    // 「つぎの読み札」が画面の下に出たら、見えるところまで動かす
    requestAnimationFrame(function () {
      var down = nx.getBoundingClientRect().bottom + 12 - window.innerHeight;
      if (down > 0) window.scrollBy({ top: down, behavior: how });
    });
  }

  function end() {
    clearInterval(timer);
    clearInterval(reveal);
    sec = Math.floor((Date.now() - t0) / 1000);
    qi = Q - 1;
    hud();
    var isNew = !rec.best || got > rec.best.n || (got === rec.best.n && sec < rec.best.s);
    if (isNew) { rec.best = { n: got, s: sec }; save(); }
    kyoku();
    oto(isNew ? "best" : "end");
    var el = tpl("end");
    el.querySelector("[data-kr-n]").textContent = got;
    el.querySelector("[data-kr-s]").textContent = sec;
    el.querySelector("[data-kg-new]").hidden = !isNew;
    zukanN(el);
    ONI.wire(el, startOni, showStart);
    // ランキングの欄(kids-game-rank.js)に知らせる。送るかは、遊んだ人が決める
    document.dispatchEvent(new CustomEvent("kd-game-end", { detail: { board: "karuta", score: got, sub: sec, card: el.querySelector(".kg-card") || el } }));
  }

  // ← → ↑ ↓ で、取り札のあいだを動く(3まいずつ2だん)
  box.addEventListener("keydown", function (e) {
    var keys = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 };
    if (!(e.key in keys) || !cards.length) return;
    var j = cards.indexOf(document.activeElement);
    if (j < 0) return;
    e.preventDefault();
    var k = j + keys[e.key];
    if (k >= 0 && k < cards.length) cards[k].focus();
  });

  hud();
  showStart();
})();
