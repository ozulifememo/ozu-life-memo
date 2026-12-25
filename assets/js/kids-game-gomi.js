// こども大洲のゲーム「大洲ごみわけ」(kids/game/gomi.html)。
// 出てくるごみ(10もん)を、大洲市の7つのなかま+「市は集めない」の8つのどれかに分ける。
// 分け方は、大洲市の「令和8年度 家庭ごみ7種分別表」のとおり(ごみの札 .kgm-g の data-bin)。
// 字はすべて HTML の中(.kgm-g と template)。JS は札を出し入れし、数字を入れかえるだけ。
// 記録は、いちばん多いせいかいと、正しく分けられたごみ(ずかん)だけを、この端末の中(localStorage)に残す。どこへも送らない。
(function () {
  var root = document.querySelector(".kg-gomi");
  if (!root) return;
  var KEY = "kd-game-gomi", N = 10, PER_BIN = 3;
  // 音(曲と こうか音)。音の部品(kids-game-oto.js)が無いときは、何もしない
  function oto(n, a) { if (window.kdOto) window.kdOto.se(n, a); }
  function kyoku(n) { if (window.kdOto) { if (n) window.kdOto.bgm(n); else window.kdOto.stop(); } }
  var box = root.querySelector("[data-kgm-box]");
  var binWrap = root.querySelector("[data-kgm-bins]");
  var bins = Array.prototype.slice.call(root.querySelectorAll(".kgm-bin"));
  var items = Array.prototype.slice.call(root.querySelectorAll(".kgm-g"));
  var qEl = root.querySelector("[data-kg-q]");
  var okEl = root.querySelector("[data-kg-ok]");
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} }
  var rec = load();
  if (!Array.isArray(rec.zukan)) rec.zukan = [];
  // いまの札に無い名前(前の版の記録)は、数に入れない
  var ids = items.map(function (it) { return it.getAttribute("data-id"); });
  rec.zukan = rec.zukan.filter(function (z) { return ids.indexOf(z) >= 0; });

  var list = [], qi = 0, ok = 0, wrong = [], answered = true, think = 0, tAsk = 0;

  function tpl(name) {
    return root.querySelector('template[data-kg-t="' + name + '"]').content.cloneNode(true);
  }
  function binOf(n) { return bins.filter(function (b) { return b.getAttribute("data-bin") === n; })[0]; }
  function binLabel(n) {
    var b = binOf(n), s = document.createElement("span");
    s.className = "kgm-bl";
    s.style.setProperty("--b", b.style.getPropertyValue("--b"));
    s.innerHTML = "<i>" + b.querySelector("i").innerHTML + "</i>" + b.querySelector("span").innerHTML;
    return s;
  }
  function hud() {
    qEl.textContent = Math.min(qi + 1, N);
    okEl.textContent = ok;
  }
  function setBins(on) {
    bins.forEach(function (b) { b.disabled = !on; b.classList.remove("ok", "ng"); });
    binWrap.classList.toggle("kgm-wait", !on);
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // 10もんをえらぶ。まだずかんに無いごみを先に。1つのなかまからは3つまで
  function pick() {
    var all = shuffle(items.map(function (it, i) { return i; }));
    var fresh = all.filter(function (i) { return rec.zukan.indexOf(ids[i]) < 0; });
    var old = all.filter(function (i) { return rec.zukan.indexOf(ids[i]) >= 0; });
    var out = [], cnt = {};
    fresh.concat(old).forEach(function (i) {
      if (out.length >= N) return;
      var b = items[i].getAttribute("data-bin");
      if ((cnt[b] || 0) >= PER_BIN) return;
      cnt[b] = (cnt[b] || 0) + 1;
      out.push(i);
    });
    return shuffle(out);
  }

  function showCard(name) {
    box.innerHTML = "";
    box.appendChild(tpl(name));
    var z = box.querySelectorAll("[data-kgm-zukan-n]");
    for (var i = 0; i < z.length; i++) z[i].textContent = rec.zukan.length;
    var go = box.querySelector("[data-kg-go]");
    go.addEventListener("click", start);
    setTimeout(function () { go.focus({ preventScroll: true }); }, 30);
    return box;
  }
  // おに: 34こ ぜんぶ・1こ4びょう・まちがいか時間ぎれが3回で おしまい。当たったら、すぐ つぎへ(まちがえたときだけ、出し方を読める)
  var ONI = window.kdOni, oni = false, dead = false, ONI_SEC = 4;
  function startOni() {
    oni = true; dead = false;
    ONI.begin({ life: 3, all: items.length });
    list = shuffle(items.map(function (it, i) { return i; }));
    qi = 0; ok = 0; wrong = []; think = 0;
    kyoku("kangae");
    oto("start");
    var r = root.getBoundingClientRect(), h = document.querySelector(".site-header"), top = h ? Math.max(0, h.getBoundingClientRect().bottom) : 0;
    if (r.top < top || r.bottom > window.innerHeight - 4) root.scrollIntoView({ block: "start", behavior: "auto" });
    ask();
  }
  function oniEnd(win) { setBins(false); ONI.show(box, win, startOni, showStart); }
  function oniNext() { qi++; if (dead) oniEnd(false); else if (qi >= list.length) oniEnd(true); else ask(); }
  function showStart() {
    oni = false; ONI.off();
    setBins(false);
    var b = showCard("start");
    ONI.wire(b, startOni, showStart);
    if (rec.best !== undefined) {
      var p = b.querySelector("[data-kgm-best]");
      p.hidden = false;
      p.querySelector("[data-kgm-best-n]").textContent = rec.best;
    }
  }

  function start() {
    oni = false; ONI.off();
    list = pick();
    qi = 0; ok = 0; wrong = []; think = 0;
    kyoku("kangae");
    oto("start");
    var r = root.getBoundingClientRect();
    // 動かすのは一度で(なめらかに動かすと、動いているあいだにボタンをおして、止まった所がずれる)。上が頭の帯の下に隠れているときも動かす
    var h = document.querySelector(".site-header"), top = h ? Math.max(0, h.getBoundingClientRect().bottom) : 0;
    if (r.top < top || r.bottom > window.innerHeight - 4) root.scrollIntoView({ block: "start", behavior: "auto" });
    ask();
  }

  function ask() {
    answered = false;
    var it = items[list[qi]];
    box.innerHTML = "";
    box.appendChild(tpl("q"));
    box.querySelector("[data-kgm-item]").appendChild(it.querySelector("svg").cloneNode(true));
    box.querySelector("[data-kgm-name]").innerHTML = it.querySelector("b").innerHTML;
    setBins(true);
    hud();
    tAsk = Date.now();
    if (oni) ONI.clock(ONI_SEC, function () { answer(null); });
    setTimeout(function () { bins[0].focus({ preventScroll: true }); }, 30);
  }

  function answer(b) {
    if (answered || (b && b.disabled)) return;   // b が null は、おにの時間ぎれ
    answered = true;
    ONI.stop();
    think += Date.now() - tAsk; // 考えた時間は、ごみが出てから、ボタンをおすまで(出し方を読む時間は入れない)
    var it = items[list[qi]];
    var right = it.getAttribute("data-bin");
    var hit = !!b && b.getAttribute("data-bin") === right;
    bins.forEach(function (x) { x.disabled = true; });
    var rb = binOf(right);
    rb.classList.add("ok");
    if (hit) {
      ok++;
      oto("ok");
      if (rec.zukan.indexOf(ids[list[qi]]) < 0) { rec.zukan.push(ids[list[qi]]); save(); }
    } else {
      if (b) b.classList.add("ng");
      if (oni) dead = ONI.miss();
      oto("ng");
      wrong.push(list[qi]);
    }
    hud();
    if (oni && hit) { ONI.n(ok); setTimeout(function () { if (oni) oniNext(); }, 260); return; }
    var img = box.querySelector("[data-kgm-item]");
    if (img && hit && !calm) img.classList.add("kgm-in");
    setTimeout(function () { after(it, hit, right); }, hit && !calm ? 480 : 260);
  }

  function after(it, hit, right) {
    box.innerHTML = "";
    var mark = tpl(hit ? "ok" : "ng");
    mark.querySelector("[data-kgm-bin]").appendChild(binLabel(right));
    var a = tpl("after");
    var res = a.querySelector("[data-kgm-res]");
    res.appendChild(mark);
    var f = document.createElement("div");
    f.className = "kgm-fact";
    f.style.setProperty("--b", binOf(right).style.getPropertyValue("--b"));
    f.appendChild(it.querySelector("svg").cloneNode(true));
    var t = document.createElement("div");
    t.innerHTML = '<p class="ke-fact-t">' + it.querySelector("b").innerHTML + "</p><p>" + it.querySelector("p").innerHTML + "</p>";
    if (it.getAttribute("data-hard")) t.insertBefore(tpl("hard"), t.firstChild);
    f.appendChild(t);
    res.appendChild(f);
    var nx = a.querySelector("[data-kgm-next]");
    if (oni ? dead || qi >= list.length - 1 : qi >= N - 1) { nx.innerHTML = ""; nx.appendChild(tpl("last")); }
    nx.addEventListener("click", function () {
      if (oni) { oniNext(); return; }
      qi++;
      if (qi >= N) end(); else { oto("tap"); ask(); }
    });
    box.appendChild(a);
    setTimeout(function () { nx.focus({ preventScroll: true }); }, 30);
  }

  function end() {
    qi = N - 1;
    var isNew = rec.best === undefined || ok > rec.best;
    if (isNew) { rec.best = ok; save(); }
    kyoku();
    oto(isNew ? "best" : "end");
    var b = showCard("end");
    ONI.wire(b, startOni, showStart);
    setBins(false);
    var ts = Math.max(1, Math.round(think / 1000));
    b.querySelector("[data-kgm-n]").textContent = ok;
    b.querySelector("[data-kgm-think]").textContent = ts;
    b.querySelector("[data-kg-new]").hidden = !isNew;
    if (wrong.length) {
      var rv = b.querySelector("[data-kgm-review]");
      var ul = rv.querySelector("[data-kgm-review-list]");
      wrong.forEach(function (i) {
        var li = document.createElement("li");
        li.innerHTML = "<b>" + items[i].querySelector("b").innerHTML + "</b> ";
        li.appendChild(binLabel(items[i].getAttribute("data-bin")));
        ul.appendChild(li);
      });
      rv.hidden = false;
    }
    hud();
    // ランキングの欄(kids-game-rank.js)に知らせる。送るかは、遊んだ人が決める
    document.dispatchEvent(new CustomEvent("kd-game-end", { detail: { board: "gomi", score: ok, sub: ts, card: b.querySelector(".kg-card") || b } }));
  }

  bins.forEach(function (b) { b.addEventListener("click", function () { answer(b); }); });
  // ← → ↑ ↓ で、ボタンのあいだを動く(2列のならび)
  binWrap.addEventListener("keydown", function (e) {
    var d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 }[e.key];
    if (!d) return;
    var j = bins.indexOf(document.activeElement);
    if (j < 0) return;
    e.preventDefault();
    var k = j + d;
    if (k >= 0 && k < bins.length && !bins[k].disabled) bins[k].focus();
  });

  hud();
  qEl.textContent = 0;
  showStart();
})();
