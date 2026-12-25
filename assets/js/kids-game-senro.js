// こども大洲のゲーム「汽車の線路をつなごう」(kids/game/senro.html)。
// 線路の札(まっすぐ・まがる)をおして回し、上の駅から下の駅まで1本につなぐ。3ステージ。
// 札の形は毎回つくる: まず上の駅から下の駅までの道を1本えらび、その道に合う札を置き、ほかの所にも札を置いてから、ぜんぶ回してばらす。
// 字はすべて HTML の中(.ksr-s と template)。JS は絵(SVG)を描き、数字を入れかえ、札を出し入れするだけ。
// 記録は、いちばん速い記録(秒と回した回数)だけを、この端末の中(localStorage)に残す。どこへも送らない。
(function () {
  var root = document.querySelector(".kg-senro");
  if (!root) return;
  var KEY = "kd-game-senro";
  // 音(曲と こうか音)。音の部品(kids-game-oto.js)が無いときは、何もしない
  function oto(n, a) { if (window.kdOto) window.kdOto.se(n, a); }
  function kyoku(n) { if (window.kdOto) { if (n) window.kdOto.bgm(n); else window.kdOto.stop(); } }
  var boardEl = root.querySelector("[data-ksr-board]");
  var grid = root.querySelector("[data-ksr-grid]");
  var fromEl = root.querySelector("[data-ksr-from]");
  var toEl = root.querySelector("[data-ksr-to]");
  var trainEl = root.querySelector("[data-ksr-train]");
  var over = root.querySelector("[data-ksr-over]");
  var stages = Array.prototype.slice.call(root.querySelectorAll(".ksr-s"));
  var stEl = root.querySelector("[data-kg-st]");
  var tapEl = root.querySelector("[data-kg-tap]");
  var secEl = root.querySelector("[data-kg-sec]");
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hintBtn = root.querySelector("[data-ksr-hint]");
  var path = [], need = {}, hintT = null;

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} }
  var rec = load();

  var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // 向き: 0=上 1=右 2=下 3=左
  var BASE = { I: [0, 2], L: [0, 1] }; // まっすぐは上と下、まがるは上と右(回すと1つずつずれる)
  var si = 0, W = 4, H = 4, cs = 0, cg = 0, cells = [], taps = 0, used = 0, t0 = 0, timer = null, playing = false;

  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function conn(c) { return BASE[c.type].map(function (d) { return (d + c.rot) % 4; }); }
  function goalK() { return cg + (H - 1) * W; }
  function secNow() { return Math.floor((used + (t0 ? Date.now() - t0 : 0)) / 1000); }
  function hud() { stEl.textContent = si + 1; tapEl.textContent = taps; secEl.textContent = secNow(); }

  // 上の駅(cs 列のいちばん上)から、下の駅(cg 列のいちばん下)までの道を1本えらぶ。長さは minLen 以上
  function makePath(minLen) {
    for (var tries = 0; tries < 300; tries++) {
      cs = rnd(W); cg = rnd(W);
      var seen = {}, path = [], steps = 0, goal = goalK();
      var dfs = function (x, y) {
        if (++steps > 5000) return false;
        var k = x + y * W;
        seen[k] = true; path.push(k);
        if (k === goal) {
          if (path.length >= minLen) return true;
        } else {
          var ds = shuffle([0, 1, 2, 3]);
          for (var i = 0; i < 4; i++) {
            var nx = x + DX[ds[i]], ny = y + DY[ds[i]];
            if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen[nx + ny * W]) continue;
            if (dfs(nx, ny)) return true;
          }
        }
        seen[k] = false; path.pop();
        return false;
      };
      if (dfs(cs, 0)) return path;
    }
    return null;
  }
  function dirTo(a, b) {
    var ax = a % W, ay = Math.floor(a / W), bx = b % W, by = Math.floor(b / W);
    for (var d = 0; d < 4; d++) if (ax + DX[d] === bx && ay + DY[d] === by) return d;
    return -1;
  }

  // 上の駅から、つながっている所までたどる。ok は下の駅まで1本につながったか
  function trace() {
    var chain = [], k = cs, din = 0, guard = 0;
    while (guard++ <= W * H) {
      var s = conn(cells[k]);
      if (s.indexOf(din) < 0) return { chain: chain, ok: false };
      var dout = s[0] === din ? s[1] : s[0];
      chain.push({ k: k, din: din, dout: dout });
      var x = k % W + DX[dout], y = Math.floor(k / W) + DY[dout];
      if (x < 0 || y < 0 || x >= W || y >= H) return { chain: chain, ok: k === goalK() && dout === 2 };
      k = x + y * W;
      din = (dout + 2) % 4;
      for (var i = 0; i < chain.length; i++) if (chain[i].k === k) return { chain: chain, ok: false };
    }
    return { chain: chain, ok: false };
  }

  // 札の絵。まっすぐ(I)は上と下を、まがる(L)は上と右をつなぐ形で描き、回して使う
  function pieceSvg(type) {
    var s = '<svg viewBox="0 0 100 100" aria-hidden="true">'; // 地の色は札(button)のほうにつける。回すとき、かどが見えないように
    if (type === "I") {
      for (var y = 5; y < 100; y += 18) s += '<rect class="ksr-tie" x="24" y="' + y + '" width="52" height="8" rx="2"/>';
      s += '<path class="ksr-rail" d="M38 0V100M62 0V100"/>';
    } else {
      for (var a = 9; a < 90; a += 18) {
        var r = Math.PI * a / 180, c = Math.cos(r), n = Math.sin(r);
        s += '<path class="ksr-tie2" d="M' + (100 - 24 * c).toFixed(1) + " " + (24 * n).toFixed(1) + "L" + (100 - 76 * c).toFixed(1) + " " + (76 * n).toFixed(1) + '"/>';
      }
      s += '<path class="ksr-rail" d="M62 0A38 38 0 0 0 100 38M38 0A62 62 0 0 0 100 62"/>';
    }
    return s + "</svg>";
  }
  var TRAIN = {
    steam: '<svg viewBox="0 0 40 56" aria-hidden="true"><rect x="9" y="14" width="22" height="36" rx="4" fill="#2b2f36"/><rect x="11" y="38" width="18" height="12" rx="2" fill="#4a3b30"/><rect x="15" y="40" width="10" height="7" fill="#ffd56b"/><rect x="16" y="6" width="8" height="10" rx="2" fill="#2b2f36"/><circle cx="20" cy="22" r="4" fill="#c9302a"/><rect x="6" y="20" width="4" height="8" rx="1" fill="#c9302a"/><rect x="30" y="20" width="4" height="8" rx="1" fill="#c9302a"/><rect x="6" y="36" width="4" height="8" rx="1" fill="#c9302a"/><rect x="30" y="36" width="4" height="8" rx="1" fill="#c9302a"/></svg>' +
      '<i class="ksr-smoke"></i><i class="ksr-smoke ksr-smoke--2"></i>',
    diesel: '<svg viewBox="0 0 40 56" aria-hidden="true"><rect x="8" y="4" width="24" height="48" rx="7" fill="#f4f6f8" stroke="#7c8792" stroke-width="2"/><rect x="11" y="8" width="18" height="8" rx="3" fill="#3a5f8a"/><rect x="8" y="24" width="24" height="5" fill="#2f7fc0"/><rect x="12" y="33" width="16" height="4" rx="1" fill="#9aa6b2"/><rect x="12" y="41" width="16" height="4" rx="1" fill="#9aa6b2"/></svg>'
  };

  // おに: 大きい盤が3つ。つながっている札の色も、ヒントも出さない。時間ぎれで おしまい。
  // かならず解ける(道を1本えらんでから札を置く)のは、ふつうの段と同じ
  var ONI = window.kdOni, oni = false;
  var ONI_ST = [{ w: 6, h: 6, min: 18, sec: 60 }, { w: 6, h: 7, min: 24, sec: 75 }, { w: 6, h: 8, min: 30, sec: 90 }];
  function startOni() {
    oni = true;
    ONI.begin({ life: 0, all: ONI_ST.length });
    si = 0; taps = 0; used = 0;
    oto("start");
    play();
  }
  function oniEnd(win) {
    playing = false;
    clearInterval(timer);
    boardEl.hidden = true;
    over.hidden = false;
    over.classList.remove("ksr-over--start");
    over.classList.add("ksr-over--end");
    si = 0;
    ONI.show(over, win, startOni, showStart);
    var r = root.getBoundingClientRect();
    if (r.top < topLine()) root.scrollIntoView({ block: "start", behavior: "auto" });
  }

  function build(stage, real) {
    var s = stages[stage], o = oni ? ONI_ST[stage] : null;
    W = o ? o.w : Number(s.getAttribute("data-w"));
    H = o ? o.h : Number(s.getAttribute("data-h"));
    path = makePath(o ? o.min : Number(s.getAttribute("data-min")));
    for (var less = 2; o && !path; less += 2) path = makePath(o.min - less);   // 長い道が見つからないときは、少し短くして さがす
    var sol = {};
    need = {};
    path.forEach(function (k, i) {
      var a = i === 0 ? 0 : dirTo(k, path[i - 1]);
      var b = i === path.length - 1 ? 2 : dirTo(k, path[i + 1]);
      need[k] = [a, b];
      if ((a + 2) % 4 === b) { sol[k] = { type: "I", rot: a % 2 }; return; }
      for (var r = 0; r < 4; r++) {
        if ((r === a && (r + 1) % 4 === b) || (r === b && (r + 1) % 4 === a)) sol[k] = { type: "L", rot: r };
      }
    });
    cells = [];
    for (var k = 0; k < W * H; k++) {
      var type = sol[k] ? sol[k].type : (Math.random() < 0.4 ? "I" : "L");
      var rot = rnd(4);
      cells.push({ type: type, rot: rot, ang: rot * 90, el: null });
    }
    // はじめから つながっていないように、道の札を1つずつ回す
    var guard = 0;
    while (trace().ok && guard++ < 20) { var c = cells[path[rnd(path.length)]]; c.rot = (c.rot + 1) % 4; c.ang += 90; }
    grid.innerHTML = "";
    grid.style.setProperty("--w", W);
    cells.forEach(function (c, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ksr-t";
      b.setAttribute("aria-label", "せんろのふだ");
      b.innerHTML = pieceSvg(c.type);
      b.querySelector("svg").style.transform = "rotate(" + c.ang + "deg)";
      b.disabled = !real;
      // 盤は Tab で1回だけ止まる(中は矢印で動く)。つぎの Tab でヒントのボタンへ行ける
      b.tabIndex = i === cs ? 0 : -1;
      b.addEventListener("focus", function () { cells.forEach(function (x) { x.el.tabIndex = x.el === b ? 0 : -1; }); });
      b.addEventListener("click", function () { turn(i); });
      c.el = b;
      grid.appendChild(b);
    });
    // 駅の札。上は cs 列、下は cg 列の、外がわに置く
    [[fromEl, cs, ".ksr-from"], [toEl, cg, ".ksr-to"]].forEach(function (x) {
      x[0].style.setProperty("--w", W);
      x[0].innerHTML = '<span class="ksr-sign" style="grid-column:' + (x[1] + 1) + '"><b>' + s.querySelector(x[2]).innerHTML + "</b></span>";
    });
    boardEl.className = "ksr-board ksr-board--" + s.getAttribute("data-train");
    trainEl.innerHTML = TRAIN[s.getAttribute("data-train")];
    trainEl.hidden = true;
    boardEl.hidden = false;
    paint();
  }

  // つながっている札に色をつける
  function paint() {
    var t = trace();
    var on = {};
    if (!oni || t.ok) t.chain.forEach(function (x) { on[x.k] = true; });   // おにでは、ぜんぶ つながるまで色を付けない
    cells.forEach(function (c, i) {
      c.el.classList.toggle("on", !!on[i]);
      c.el.setAttribute("aria-label", on[i] ? "せんろのふだ つながっている" : "せんろのふだ");
    });
    fromEl.classList.toggle("on", !oni && t.chain.length > 0 || t.ok);
    toEl.classList.toggle("on", t.ok);
    return t;
  }

  function turn(i) {
    if (!playing) return;
    var c = cells[i];
    c.rot = (c.rot + 1) % 4;
    c.ang += 90;
    c.el.querySelector("svg").style.transform = "rotate(" + c.ang + "deg)";
    taps++;
    oto("turn");
    // ヒントで光った札が、正しい向きになったら、光を消す
    if (c.el.classList.contains("ksr-hint-on") && need[i] && conn(c).sort().join() === need[i].slice().sort().join()) stopHint();
    var t = paint();
    hud();
    if (t.ok) clear(t);
  }

  function showOver(name) {
    var t = root.querySelector('template[data-kg-t="' + name + '"]');
    over.innerHTML = "";
    over.appendChild(t.content.cloneNode(true));
    over.hidden = false;
    over.classList.remove("ksr-over--end");
    over.classList.toggle("ksr-over--start", name === "start"); // はじめの札は上に寄せる(スマホで「はじめる」が画面の下に出ないように)
    trainEl.hidden = true;
    var go = over.querySelector("[data-kg-go], [data-ksr-next]"); // ksr-next に data-kg-go を付けない(ランキングの欄が「もういちど」とまちがえて閉じる)
    if (go) setTimeout(function () { go.focus({ preventScroll: true }); }, 30);
    return over;
  }
  function showStart() {
    oni = false; ONI.off(); si = 0; taps = 0; used = 0;
    build(0, false);
    var o = showOver("start");
    o.querySelector("[data-kg-go]").addEventListener("click", start);
    ONI.wire(o, startOni, showStart);
    if (rec.best) {
      var p = o.querySelector("[data-ksr-best]");
      p.hidden = false;
      p.querySelector("[data-ksr-best-s]").textContent = rec.best.s;
      p.querySelector("[data-ksr-best-t]").textContent = rec.best.t;
    }
  }

  // 上に貼りつく頭の帯の下の線(ここより上は見えない)
  function topLine() {
    var h = document.querySelector(".site-header");
    return h ? Math.max(0, h.getBoundingClientRect().bottom) : 0;
  }
  function start() {
    oni = false; ONI.off();
    si = 0; taps = 0; used = 0;
    oto("start");
    play();
  }
  function play() {
    build(si, true);
    over.hidden = true;
    stopHint();
    kyoku("kisha");
    hintBtn.disabled = oni;
    over.classList.remove("ksr-over--end");
    // ステージが進むと盤が大きくなる(4×4 → 5×6)。盤とヒントのボタンが画面からはみ出していたら、遊ぶ場所の上まで動かす
    var r = root.getBoundingClientRect();
    // 動かすのは一度で(なめらかに動かすと、動いているあいだに札をおして、止まった所がずれる。ゲームのページの html は「なめらか」を外してある)
    if (r.top < topLine() || r.bottom > window.innerHeight - 4) root.scrollIntoView({ block: "start", behavior: "auto" });
    playing = true;
    if (oni) ONI.clock(ONI_ST[si].sec, function () { oniEnd(false); });
    t0 = Date.now();
    clearInterval(timer);
    timer = setInterval(hud, 250);
    hud();
    setTimeout(function () { cells[cs].el.focus({ preventScroll: true }); }, 30);
  }

  // ヒント: 上の駅から下の駅への道のうち、向きがちがう札をはじめから順にさがし、1まいだけ光らせる
  function stopHint() {
    clearTimeout(hintT);
    cells.forEach(function (c) { if (c.el) c.el.classList.remove("ksr-hint-on"); });
  }
  hintBtn.addEventListener("click", function () {
    if (!playing) return;
    stopHint();
    for (var i = 0; i < path.length; i++) {
      var k = path[i];
      if (conn(cells[k]).sort().join() !== need[k].slice().sort().join()) {
        var el = cells[k].el;
        el.classList.add("ksr-hint-on");
        el.focus({ preventScroll: true });
        used += 5000;
        oto("hint");
        hud();
        hintT = setTimeout(stopHint, 6000);
        return;
      }
    }
  });

  function clear(t) {
    playing = false;
    ONI.stop();
    stopHint();
    hintBtn.disabled = true;
    used += Date.now() - t0;
    t0 = 0;
    clearInterval(timer);
    hud();
    cells.forEach(function (c) { c.el.disabled = true; });
    if (!calm) oto("train");   // つながった: 汽笛と、走りだす音
    run(t.chain, function () {
      if (oni) {
        si++;
        ONI.n(si);
        if (si >= ONI_ST.length) oniEnd(true); else play();
        return;
      }
      var s = stages[si];
      oto("clear");
      var o = showOver("clear");
      o.querySelector("[data-ksr-clear-n]").innerHTML = s.querySelector(".ksr-n").innerHTML;
      var f = o.querySelector("[data-ksr-fact]");
      s.querySelectorAll("p").forEach(function (p) { f.appendChild(p.cloneNode(true)); });
      var nx = o.querySelector("[data-ksr-next]");
      if (si >= stages.length - 1) { nx.innerHTML = ""; nx.appendChild(root.querySelector('template[data-kg-t="lastbtn"]').content.cloneNode(true)); }
      nx.addEventListener("click", function () {
        si++;
        if (si >= stages.length) end(); else play();
      });
    });
  }

  // 汽車を、上の駅から下の駅まで、つないだ線路にそって走らせる
  function run(chain, done) {
    if (calm) { setTimeout(done, 300); return; }
    var br = boardEl.getBoundingClientRect();
    var k = br.width / (boardEl.offsetWidth || br.width) || 1;   // PC で遊ぶ場所を大きくしているとき(scale)の分を、もとの大きさにもどす
    var pts = [];
    chain.forEach(function (x, i) {
      var r = cells[x.k].el.getBoundingClientRect();
      var cx = (r.left - br.left + r.width / 2) / k, cy = (r.top - br.top + r.height / 2) / k, h = r.width / 2 / k;
      if (i === 0) pts.push([cx, cy - h * 1.6, 2]);
      pts.push([cx + DX[x.din] * h, cy + DY[x.din] * h, (x.din + 2) % 4]);
      pts.push([cx, cy, x.dout]);
      pts.push([cx + DX[x.dout] * h, cy + DY[x.dout] * h, x.dout]);
      if (i === chain.length - 1) pts.push([cx, cy + h * 1.6, 2]);
    });
    trainEl.hidden = false;
    trainEl.style.transition = "none";
    var j = 0, ang = 180;
    var put = function () {
      var p = pts[j];
      var diff = ((p[2] * 90 - ang) % 360 + 540) % 360 - 180; // 近いほうへ回す(270→0 を、ぐるっと逆に回さない)
      ang += diff;
      trainEl.style.transform = "translate(" + p[0].toFixed(1) + "px," + p[1].toFixed(1) + "px) rotate(" + ang + "deg)";
    };
    put();
    void trainEl.offsetWidth;
    var step = function () {
      j++;
      if (j >= pts.length) { setTimeout(done, 250); return; }
      trainEl.style.transition = "transform .11s linear";
      put();
      setTimeout(step, 110);
    };
    setTimeout(step, 150);
  }

  function end() {
    var s = Math.floor(used / 1000);
    var isNew = !rec.best || s < rec.best.s || (s === rec.best.s && taps < rec.best.t);
    if (isNew) { rec.best = { s: s, t: taps }; save(); }
    kyoku();
    oto(isNew ? "best" : "end");
    si = stages.length - 1;
    hud();
    var o = showOver("end");
    // 終わりの札は、ランキングの欄が入ると盤より高くなる。盤を下げて、札をふつうに並べる
    boardEl.hidden = true;
    o.classList.add("ksr-over--end");
    o.querySelector("[data-ksr-s]").textContent = s;
    o.querySelector("[data-ksr-t]").textContent = taps;
    o.querySelector("[data-kg-new]").hidden = !isNew;
    o.querySelector("[data-kg-go]").addEventListener("click", start);
    // 盤を下げると高さが変わる。終わりの札の上が頭の帯の下に隠れていたら、遊ぶ場所の上まで戻す
    var r = root.getBoundingClientRect();
    if (r.top < topLine()) root.scrollIntoView({ block: "start", behavior: "auto" });
    ONI.wire(o, startOni, showStart);
    // ランキングの欄(kids-game-rank.js)に知らせる。送るかは、遊んだ人が決める
    document.dispatchEvent(new CustomEvent("kd-game-end", { detail: { board: "senro", score: s, sub: taps, card: o.querySelector(".kg-card") || o } }));
  }

  // ← → ↑ ↓ で、札のあいだを動く
  grid.addEventListener("keydown", function (e) {
    var d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -W, ArrowDown: W }[e.key];
    if (!d) return;
    var j = cells.map(function (c) { return c.el; }).indexOf(document.activeElement);
    if (j < 0) return;
    e.preventDefault();
    // 押せない札(線路の無いマス)は、とびこえて、その先の札へ(止まると、その先へ矢印で行けなかった)
    var k = j;
    do {
      if ((e.key === "ArrowLeft" && k % W === 0) || (e.key === "ArrowRight" && k % W === W - 1)) return;
      k += d;
    } while (k >= 0 && k < cells.length && cells[k].el.disabled);
    if (k >= 0 && k < cells.length) cells[k].el.focus();
  });

  hud();
  secEl.textContent = 0;
  showStart();
})();
