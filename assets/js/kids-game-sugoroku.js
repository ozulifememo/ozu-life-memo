// こども大洲のゲーム「大洲めぐり すごろく」(kids/game/sugoroku.html)。
// 1〜4人で、さいころをふってすすむ。止まったマスで、大洲の話が1つ出る(マスの話は HTML の .ksg-sq)。
// 「すすむ」「もどる」はマスの data-go、「1回休み」は data-rest。動いた先のマスの話も出すが、そのマスの「すすむ」などはしない(くり返さないように)。
// 字はすべて HTML の中(template と .ksg-sq)。JS が作る字は数字だけ。
// 記録は、1人で遊んだときのいちばん少ない回数と、止まったマスだけを、端末の中(localStorage)に残す。どこへも送らない。
(function () {
  var root = document.querySelector(".kg-sugoroku");
  if (!root) return;
  var KEY = "kd-game-sugoroku";
  // 音(曲と こうか音)。音の部品(kids-game-oto.js)が無いときは、何もしない
  function oto(n, a) { if (window.kdOto) window.kdOto.se(n, a); }
  function kyoku(n) { if (window.kdOto) { if (n) window.kdOto.bgm(n); else window.kdOto.stop(); } }
  var board = root.querySelector("[data-ksg-board]");
  var panel = root.querySelector("[data-ksg-panel]");
  var dice = root.querySelector("[data-ksg-dice]");
  var say = root.querySelector("[data-ksg-say]");
  var rolledEl = root.querySelector("[data-ksg-rolled]");
  var go = root.querySelector("[data-ksg-go]");
  var over = root.querySelector("[data-ksg-over]");
  var whoEl = root.querySelector("[data-ksg-who]");
  var rollEl = root.querySelector("[data-ksg-roll]");
  var sqs = Array.prototype.slice.call(root.querySelectorAll(".ksg-sq"));
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var COLS = 4, GOAL = sqs.length + 1; // 0 がスタート、1〜22 がマス、23 がゴール
  var COLORS = ["#e05a47", "#2f7fc0", "#2e9e5b", "#d99a00"];
  var STEP = calm ? 60 : 230;

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} }
  var rec = load();
  if (!Array.isArray(rec.seen)) rec.seen = [];
  var ids = sqs.map(function (s) { return s.getAttribute("data-id"); });
  function seenCount() { return rec.seen.filter(function (x) { return ids.indexOf(x) >= 0; }).length; }

  function tpl(name) { return root.querySelector('template[data-kg-t="' + name + '"]').content.cloneNode(true); }
  function fillKoma(frag, p) {
    var c = frag.querySelector("[data-c]");
    if (c) { c.style.background = COLORS[p]; c.textContent = p + 1; }
    var n = frag.querySelector("[data-n]");
    if (n) n.textContent = p + 1;
    return frag;
  }

  // ばん(へびのように折り返す 4列×6行)
  var cells = [];
  for (var i = 0; i <= GOAL; i++) {
    var c = document.createElement("div");
    c.className = "ksg-c";
    var row = Math.floor(i / COLS), col = i % COLS;
    if (row % 2 === 1) col = COLS - 1 - col;
    c.style.gridRow = row + 1;
    c.style.gridColumn = col + 1;
    var name = document.createElement("span");
    name.className = "ksg-name";
    if (i === 0) { name.appendChild(tpl("startsq")); c.classList.add("ksg-c--start"); }
    else if (i === GOAL) { name.appendChild(tpl("goalsq")); c.classList.add("ksg-c--goal"); }
    else {
      var s = sqs[i - 1];
      name.innerHTML = s.querySelector("b").innerHTML;
      var g = Number(s.getAttribute("data-go") || 0);
      if (g || s.hasAttribute("data-rest")) {
        var bd = document.createElement("i");
        bd.className = "ksg-badge " + (g > 0 ? "ksg-badge--go" : "ksg-badge--back");
        if (g) bd.textContent = (g > 0 ? "+" : "-") + Math.abs(g); else bd.appendChild(tpl("restbadge"));
        c.appendChild(bd);
      }
      var num = document.createElement("small");
      num.className = "ksg-num";
      num.textContent = i;
      c.appendChild(num);
    }
    c.insertBefore(name, c.firstChild);
    var k = document.createElement("span");
    k.className = "ksg-komas";
    c.appendChild(k);
    board.appendChild(c);
    cells.push(c);
  }

  var n = 1, pos = [], rest = [], rolls = [], turn = 0, busy = false, komas = [];

  function hud() {
    whoEl.innerHTML = "";
    whoEl.appendChild(fillKoma(tpl("who"), turn));
    rollEl.textContent = rolls[turn] || 0;
  }
  function place(p) { cells[pos[p]].querySelector(".ksg-komas").appendChild(komas[p]); }
  function face(v) {
    var P = { 1: [[50, 50]], 2: [[30, 30], [70, 70]], 3: [[28, 28], [50, 50], [72, 72]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[30, 26], [70, 26], [30, 50], [70, 50], [30, 74], [70, 74]] };
    dice.innerHTML = '<svg viewBox="0 0 100 100"><rect x="5" y="5" width="90" height="90" rx="18" fill="#fff" stroke="#3a3f4a" stroke-width="5"/>' +
      P[v].map(function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="9" fill="' + (v === 1 ? "#d9302a" : "#2b2f36") + '"/>'; }).join("") + "</svg>";
  }

  function walk(p, steps, done) {
    var dir = steps > 0 ? 1 : -1, left = Math.abs(steps);
    var one = function () {
      if (left <= 0 || (dir > 0 && pos[p] >= GOAL) || (dir < 0 && pos[p] <= 0)) { done(); return; }
      pos[p] += dir; left--;
      oto("step", pos[p]);
      place(p);
      komas[p].classList.remove("ksg-hop"); void komas[p].offsetWidth; komas[p].classList.add("ksg-hop");
      setTimeout(one, STEP);
    };
    setTimeout(one, STEP);
  }

  function showSq(p, first) {
    var s = sqs[pos[p] - 1];
    var id = s.getAttribute("data-id");
    if (rec.seen.indexOf(id) < 0) { rec.seen.push(id); save(); }
    cells.forEach(function (c) { c.classList.remove("ksg-c--now"); });
    cells[pos[p]].classList.add("ksg-c--now");
    var box = document.createElement("div");
    box.className = "ksg-fact";
    var h = document.createElement("p");
    h.className = "ksg-fact-t";
    h.innerHTML = s.querySelector("b").innerHTML;
    box.appendChild(h);
    box.appendChild(s.querySelector("p").cloneNode(true));
    var act = s.querySelector("span");
    if (first && act) { var a = act.cloneNode(true); a.className = "ksg-act"; box.appendChild(a); }
    say.appendChild(box);
  }

  function land(p) {
    if (pos[p] >= GOAL) { end(p); return; }
    if (pos[p] === 0) { after(); return; }
    showSq(p, true);
    var s = sqs[pos[p] - 1];
    var g = Number(s.getAttribute("data-go") || 0);
    if (s.hasAttribute("data-rest")) { rest[p] = true; oto("rest"); }
    if (g) {
      oto(g > 0 ? "go" : "back");
      setTimeout(function () {
        walk(p, g, function () {
          if (pos[p] >= GOAL) { end(p); return; }
          if (pos[p] > 0) showSq(p, false);
          after();
        });
      }, calm ? 300 : 1100);
      return;
    }
    after();
  }

  function after() {
    // つぎの人へ。1回休みの人は、とばす(とばした回も、ふった回数に入れる)
    var guard = 0;
    do {
      turn = (turn + 1) % n;
      if (rest[turn]) {
        rest[turn] = false;
        rolls[turn] = (rolls[turn] || 0) + 1;
        var m = document.createElement("p");
        m.className = "ksg-rest";
        m.appendChild(fillKoma(tpl(n === 1 ? "restnow1" : "restnow"), turn)); // 1人のときは「1ばんの人は」と言わない
        say.appendChild(m);
        continue;
      }
      break;
    } while (guard++ < 8);
    hud();
    busy = false;
    go.disabled = false;
    go.innerHTML = "";
    go.appendChild(n > 1 ? fillKoma(tpl("rollp"), turn) : tpl("roll")); // 2人より多いときは、ふる人のこまをボタンにも
  }

  go.addEventListener("click", function () {
    if (busy) return;
    busy = true;
    go.disabled = true;
    say.innerHTML = "";
    rolledEl.innerHTML = "";
    var p = turn;
    rolls[p] = (rolls[p] || 0) + 1;
    hud();
    oto("dice");
    var v = 1 + Math.floor(Math.random() * 6), k = 0;
    var spin = function () {
      if (k++ < (calm ? 0 : 7)) { face(1 + Math.floor(Math.random() * 6)); dice.classList.toggle("ksg-roll"); setTimeout(spin, 70); return; }
      face(v);
      rolledEl.appendChild(fillKoma(tpl("rolled"), p));
      rolledEl.querySelector("[data-n]").textContent = v;
      walk(p, v, function () { land(p); });
    };
    spin();
  });

  // ── おに ──
  // さいころのかわりに、数のカード。どの順に使うかを考えて、ぜんぶ使ってゴールに ぴったり止まる(運では決まらない)。
  // カードの組は、正しい順が かならずあり、しかも少ない物だけを出す(ならべ方の ONI_RATE の割合まで)。5もん・しっぱい3回で おしまい
  var ONI = window.kdOni, oni = false, ONI_LEN = [4, 5, 5, 6, 6], ONI_RATE = [0.17, 0.09, 0.07, 0.05, 0.035];
  var handEl = root.querySelector("[data-ksg-hand]"), osay = root.querySelector("[data-ksg-osay]"), hand = [], used = 0, qn = 0;
  function sqAt(i) { return sqs[i - 1]; }
  // 1まい使ったあとの場所。だめな止まり方のときは -1
  function hop1(at, v) {
    var to = at + v;
    if (to > GOAL) return -1;
    if (to === GOAL) return to;
    if (sqAt(to).hasAttribute("data-rest")) return -1;
    return Math.max(0, Math.min(GOAL, to + Number(sqAt(to).getAttribute("data-go") || 0)));
  }
  // のこりのカードの ならべ方の数と、そのうち正しい順の数(同じ数のカードは区別しない)
  function countWays(at, cnt, left) {
    var r = { all: 0, ok: 0 };
    if (!left) return { all: 1, ok: at === GOAL ? 1 : 0 };
    for (var v = 1; v <= 6; v++) {
      if (!cnt[v]) continue;
      cnt[v]--;
      var to = at < 0 || at === GOAL ? -1 : hop1(at, v), s = countWays(to, cnt, left - 1);
      r.all += s.all; r.ok += s.ok;
      cnt[v]++;
    }
    return r;
  }
  function deal(len, rate) {
    var bestH = null, bestR = 2;
    for (var t = 0; t < 4000; t++) {
      var h = [], cnt = [0, 0, 0, 0, 0, 0, 0];
      for (var i = 0; i < len; i++) { var v = 1 + Math.floor(Math.random() * 6); h.push(v); cnt[v]++; }
      var w = countWays(0, cnt, len), r = w.ok / w.all;
      if (!w.ok) continue;
      if (r <= rate) return h.sort();
      if (r < bestR) { bestR = r; bestH = h; }
    }
    return bestH.sort();
  }
  function osays(name) { osay.innerHTML = ""; osay.appendChild(tpl(name)); }
  function oniHand() {   // カードを くばる(しっぱいのあとは、同じカードを もういちど)
    pos[0] = 0; used = 0; busy = false;
    place(0);
    cells.forEach(function (c) { c.classList.remove("ksg-c--now"); });
    handEl.innerHTML = "";
    hand.forEach(function (v) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = v;
      b.addEventListener("click", function () { if (!busy) useCard(b, v); });
      handEl.appendChild(b);
    });
    setTimeout(function () { if (handEl.firstChild) handEl.firstChild.focus({ preventScroll: true }); }, 30);
  }
  function lockHand(on) { Array.prototype.forEach.call(handEl.children, function (b) { b.disabled = on || b.classList.contains("used"); }); }
  function oniFail(why) {
    oto("ng");
    osays(why);
    var dead = ONI.miss();
    setTimeout(function () { if (!oni) return; if (dead) oniEnd(false); else oniHand(); }, 1500);
  }
  function oniJudge() {
    if (pos[0] === GOAL && used === hand.length) {
      oto("ok");
      qn++;
      ONI.n(qn);
      osays("o-ok");
      setTimeout(function () { if (!oni) return; if (qn >= ONI_LEN.length) oniEnd(true); else oniNew(); }, 1200);
      return;
    }
    if (pos[0] === GOAL) { oniFail("o-few"); return; }
    if (used === hand.length) { oniFail("o-short"); return; }
    busy = false;
    lockHand(false);
    var nx = handEl.querySelector("button:not(.used)");
    if (nx) nx.focus({ preventScroll: true });
  }
  function useCard(b, v) {
    var over1 = pos[0] + v > GOAL;
    busy = true;
    used++;
    b.classList.add("used");
    lockHand(true);
    walk(0, v, function () {
      if (!oni) return;
      cells.forEach(function (c) { c.classList.remove("ksg-c--now"); });
      cells[pos[0]].classList.add("ksg-c--now");
      if (over1) { oniFail("o-over"); return; }
      if (pos[0] === GOAL) { oniJudge(); return; }
      var s = sqAt(pos[0]), g = Number(s.getAttribute("data-go") || 0);
      if (s.hasAttribute("data-rest")) { oniFail("o-rest"); return; }
      if (!g) { oniJudge(); return; }
      oto(g > 0 ? "go" : "back");
      setTimeout(function () { if (oni) walk(0, g, function () { if (oni) oniJudge(); }); }, calm ? 200 : 450);
    });
  }
  function oniNew() { hand = deal(ONI_LEN[qn], ONI_RATE[qn]); osays("o-rule"); oniHand(); }
  function startOni() {
    start(1);
    oni = true; qn = 0;
    ONI.begin({ life: 3, all: ONI_LEN.length });
    handEl.hidden = false; osay.hidden = false;
    oniNew();
  }
  function oniEnd(win) {
    busy = true;
    panel.hidden = true;
    over.hidden = false;
    ONI.show(over, win, startOni, showStart);
  }
  function oniOff() { oni = false; handEl.hidden = true; osay.hidden = true; ONI.off(); }

  function showOver(name) {
    over.innerHTML = "";
    over.appendChild(tpl(name));
    over.hidden = false;
    var b = over.querySelector("[data-kg-go], [data-ksg-n]");
    if (b) setTimeout(function () { b.focus({ preventScroll: true }); }, 30);
    return over;
  }
  function showStart() {
    oniOff();
    var o = showOver("start");
    ONI.wire(o, startOni, showStart);
    o.querySelectorAll("[data-ksg-n]").forEach(function (b) {
      b.addEventListener("click", function () { start(Number(b.getAttribute("data-ksg-n"))); });
    });
    if (rec.best) {
      var p = o.querySelector("[data-ksg-best]");
      p.hidden = false;
      p.querySelector("[data-ksg-best-n]").textContent = rec.best;
    }
    if (seenCount()) {
      var q = o.querySelector("[data-ksg-seen-p]");
      q.hidden = false;
      q.querySelector("[data-ksg-seen]").textContent = seenCount();
    }
  }
  function start(num) {
    oniOff();
    n = num; pos = []; rest = []; rolls = []; turn = 0; busy = false;
    kyoku("tekuteku");
    oto("start");
    komas.forEach(function (k) { k.remove(); });
    komas = [];
    for (var p = 0; p < n; p++) {
      pos.push(0); rest.push(false); rolls.push(0);
      var k = document.createElement("span");
      k.className = "ksg-koma ksg-koma--b";
      k.style.background = COLORS[p];
      k.textContent = p + 1;
      komas.push(k);
      place(p);
    }
    cells.forEach(function (c) { c.classList.remove("ksg-c--now"); });
    say.innerHTML = "";
    rolledEl.innerHTML = "";
    face(1);
    over.hidden = true;
    panel.hidden = false;
    go.disabled = false;
    go.innerHTML = "";
    go.appendChild(n > 1 ? fillKoma(tpl("rollp"), turn) : tpl("roll")); // 2人より多いときは、ふる人のこまをボタンにも
    hud();
    var r = root.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight - 4) root.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    setTimeout(function () { if (!oni) go.focus({ preventScroll: true }); }, 30);
  }
  function end(p) {
    busy = true;
    go.disabled = true;
    var isNew = n === 1 && (!rec.best || rolls[p] < rec.best);
    if (isNew) { rec.best = rolls[p]; save(); }
    kyoku();
    oto(isNew ? "best" : "end");
    setTimeout(function () {
      panel.hidden = true;
      var o = showOver("end");
      fillKoma(o, p);
      o.querySelector("[data-ksg-win]").textContent = p + 1;
      o.querySelector("[data-ksg-tn]").hidden = n === 1; // 1人のときは「ゴール!」だけ
      o.querySelector("[data-ksg-t1]").hidden = n !== 1;
      o.querySelector("[data-ksg-n-roll]").textContent = rolls[p];
      o.querySelector("[data-ksg-seen]").textContent = seenCount();
      o.querySelector("[data-kg-new]").hidden = !isNew;
      o.querySelector("[data-kg-go]").addEventListener("click", showStart);
      ONI.wire(o, startOni, showStart);
      var r = root.getBoundingClientRect();
      if (r.top < 0 || r.top > window.innerHeight / 2) root.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    }, calm ? 200 : 700);
  }

  hud();
  face(1);
  showStart();
})();
