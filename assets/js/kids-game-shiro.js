// こども大洲のゲーム「大洲城をくみたてよう」(kids/game/shiro.html)。
// 天守を下から順に組み立てる: くい → 石垣 → 4つの階(上ほど小さい)。ぶひんの順は毎回まぜる。
// 字はすべて HTML の中(.ks-step)。JS は絵(SVG)を描き、数字を入れかえ、札を出し入れするだけ。
// 記録は、いちばんの記録(まちがいの数・びょう)だけを、この端末の中(localStorage)に残す。どこへも送らない。
(function () {
  var root = document.querySelector(".kg-shiro");
  if (!root) return;
  var NS = "http://www.w3.org/2000/svg";
  // 音(曲と こうか音)。音の部品(kids-game-oto.js)が無いときは、何もしない
  function oto(n, a) { if (window.kdOto) window.kdOto.se(n, a); }
  function kyoku(n) { if (window.kdOto) { if (n) window.kdOto.bgm(n); else window.kdOto.stop(); } }
  var KEY = "kd-game-shiro";
  var svg = root.querySelector("[data-ks-svg]");
  var build = root.querySelector("[data-ks-build]");
  var ghost = root.querySelector("[data-ks-ghost]");
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // 上に貼りつく頭の帯の下の線(ここより上は見えない)
  function topLine() {
    var h = document.querySelector(".site-header");
    return h ? Math.max(0, h.getBoundingClientRect().bottom) : 0;
  }
  var box = root.querySelector("[data-ks-box]");
  var parts = root.querySelector("[data-ks-parts]");
  var fact = root.querySelector("[data-ks-fact]");
  var steps = Array.prototype.slice.call(root.querySelectorAll(".ks-step"));
  var nEl = root.querySelector("[data-kg-n]");
  var mEl = root.querySelector("[data-kg-miss]");
  var sEl = root.querySelector("[data-kg-sec]");

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} }
  var rec = load();

  var placed = 0, miss = 0, sec = 0, t0 = 0, timer = null, playing = false, last = "";

  // 絵の形。cx はまん中、床の高さ(石垣の上)は y=180。階は はば W・かべの高さ 26
  var CX = 150, FLOORS = [130, 106, 84, 62];

  function el(name, at) {
    var e = document.createElementNS(NS, name);
    for (var k in at) e.setAttribute(k, at[k]);
    return e;
  }
  function floorY(i) { return 180 - i * 32; }
  // ぶひん i の絵を g に描く。dy は上下にずらす量(ぶひんの札の中では 0 に寄せる)
  function draw(i, g, dy) {
    dy = dy || 0;
    if (i === 0) {
      for (var k = 0; k < 6; k++) g.appendChild(el("rect", { x: 96 + k * 20, y: 232 + dy, width: 9, height: 86, rx: 2, fill: "#8c96a0" }));
    } else if (i === 1) {
      g.appendChild(el("path", { d: "M58 " + (232 + dy) + "h184l-16-52H74z", fill: "#a59a88" }));
      var lines = "";
      for (var r = 0; r < 4; r++) lines += "M" + (62 + r * 4) + " " + (219 - r * 13 + dy) + "h" + (176 - r * 8);
      for (var c = 0; c < 8; c++) lines += "M" + (78 + c * 20) + " " + (232 + dy) + "v-52";
      g.appendChild(el("path", { d: lines, stroke: "#857a68", "stroke-width": 2, fill: "none" }));
    } else {
      var f = i - 2, W = FLOORS[f], yb = floorY(f) + dy, top = yb - 26, x0 = CX - W / 2, x1 = CX + W / 2;
      g.appendChild(el("rect", { x: x0, y: top, width: W, height: 26, fill: "#fbfaf6", stroke: "#cfc8b8", "stroke-width": 1.5 }));
      for (var w = 0; w < Math.floor(W / 22); w++) {
        g.appendChild(el("rect", { x: x0 + 9 + w * 22, y: top + 9, width: 9, height: 10, fill: "#5b4b3a" }));
      }
      var rt = f === 3 ? 18 : 10;
      g.appendChild(el("path", { d: "M" + (x0 - 12) + " " + (top + 6) + "H" + (x1 + 12) + "L" + (x1 - 6) + " " + (top - rt) + "H" + (x0 + 6) + "z", fill: "#44505c" }));
      if (f === 3) g.appendChild(el("path", { d: "M" + (CX - 12) + " " + (top - rt) + "L" + CX + " " + (top - rt - 12) + "L" + (CX + 12) + " " + (top - rt) + "z", fill: "#44505c" }));
    }
  }
  // ぶひんの札の絵。どの札も同じ大きさの枠に、同じ縮尺で描く(階の大きさをくらべられるように)
  function partSvg(i) {
    var s = el("svg", { viewBox: "42 4 216 90", "aria-hidden": "true" });
    var g = el("g", {});
    var dy = i === 0 ? -228 : i === 1 ? -168 : 74 - floorY(i - 2);
    draw(i, g, dy);
    s.appendChild(g);
    return s;
  }

  function hud() { nEl.textContent = placed; mEl.textContent = miss; sEl.textContent = sec; }
  function tpl(name, into) {
    var t = root.querySelector('template[data-kg-t="' + name + '"]');
    into.innerHTML = "";
    into.appendChild(t.content.cloneNode(true));
    return into;
  }
  function showBox(name) {
    box.hidden = false;
    parts.hidden = true;
    // はじめの札は、うすい天守の絵(できあがりの形)の上に重ねる。終わりの札は、できた天守の下に置く(天守を隠さない)
    box.classList.toggle("ks-box--over", name === "start");
    if (ghost) ghost.style.display = name === "start" ? "" : "none";
    tpl(name, box);
    var go = box.querySelector("[data-kg-go]");
    go.addEventListener("click", start);
    setTimeout(function () { go.focus({ preventScroll: true }); }, 30);
    return box;
  }
  function showStart() {
    oniStop();
    var b = showBox("start");
    ONI.wire(b, startOni, showStart);
    if (rec.best) {
      var p = b.querySelector("[data-ks-best]");
      p.hidden = false;
      p.querySelector("[data-ks-best-m]").textContent = rec.best.m;
      p.querySelector("[data-ks-best-s]").textContent = rec.best.s;
    }
  }

  // おに: ぶひんが左右にゆれる。まん中に来たときに「のせる」でのせる。はずせるのは2回まで(3回目で おしまい)。
  // まん中から ±7(絵の 300 のうち)の中なら のる。まん中を通るときに ±7 の中にいる時間の半分が WIN(びょう)。
  // 動きは いつも同じ速さの行き来なので、見てから おすのではなく、来るのに合わせて おす(タイミング)
  var ONI = window.kdOni, oni = false, ONI_TOL = 7;
  var ONI_WIN = [0.056, 0.047, 0.04, 0.034, 0.029, 0.026], ONI_AMP = [70, 52, 80, 90, 95, 100];
  var oniB = root.querySelector("[data-ks-oni]"), swing = null, swT0 = 0, swRaf = 0;
  function swX(t) { return ONI_AMP[placed] * Math.sin((t - swT0) / 1000 * ONI_TOL / (ONI_AMP[placed] * ONI_WIN[placed])); }
  function swDraw(t) {
    if (!swing) return;
    swing.setAttribute("transform", "translate(" + swX(t).toFixed(2) + " -14)");
    swRaf = requestAnimationFrame(swDraw);
  }
  function swNext() {
    swing = el("g", {});
    draw(placed, swing, 0);
    build.appendChild(swing);
    // はしから始める(出てきたとたんに まん中を通らないように)
    swT0 = performance.now() - Math.PI / 2 * ONI_AMP[placed] * ONI_WIN[placed] / ONI_TOL * 1000 * (Math.random() < 0.5 ? 1 : 3);
    cancelAnimationFrame(swRaf);
    swRaf = requestAnimationFrame(swDraw);
  }
  function drop(e) {
    if (!oni || !playing || !swing) return;
    var now = performance.now(), t = e && e.timeStamp > 0 && Math.abs(e.timeStamp - now) < 300 ? e.timeStamp : now;
    var x = swX(t), g = swing;
    swing = null;
    cancelAnimationFrame(swRaf);
    if (Math.abs(x) <= ONI_TOL) {
      g.setAttribute("transform", "translate(0 0)");
      oto("drop", placed);
      placed++;
      ONI.n(placed);
      if (placed >= steps.length) { playing = false; setTimeout(function () { oniEnd(true); }, 700); return; }
      setTimeout(function () { if (oni && playing) swNext(); }, 350);
      return;
    }
    oto("ng");
    var dead = ONI.miss();
    if (dead) playing = false;
    g.setAttribute("class", "ks-oni-miss");
    g.setAttribute("transform", "translate(" + x.toFixed(2) + " -14)");
    void g.getBoundingClientRect();
    g.style.transform = "translate(" + (x * 1.6).toFixed(1) + "px, 90px) rotate(" + (x > 0 ? 14 : -14) + "deg)";
    g.style.opacity = 0;
    setTimeout(function () {
      if (g.parentNode) g.parentNode.removeChild(g);
      if (!oni) return;
      if (dead) oniEnd(false); else if (playing) swNext();
    }, 650);
  }
  function oniStop() { oni = false; swing = null; cancelAnimationFrame(swRaf); oniB.hidden = true; ONI.off(); }
  function oniEnd(win) {
    oniB.hidden = true;
    box.hidden = false;
    box.classList.remove("ks-box--over");
    ONI.show(box, win, startOni, function () { build.innerHTML = ""; showStart(); });
  }
  function startOni() {
    clearInterval(timer);
    cancelAnimationFrame(swRaf);
    oni = true; playing = true; placed = 0; t0 = 0;
    ONI.begin({ life: 3, all: steps.length });
    build.innerHTML = ""; build.classList.remove("ks-yureru"); fact.innerHTML = "";
    box.hidden = true; parts.hidden = true;
    if (ghost) ghost.style.display = "none";
    oniB.hidden = false;
    kyoku("oshiro");
    oto("start");
    var r = root.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) root.scrollIntoView({ block: "start", behavior: "auto" });
    setTimeout(function () { oniB.focus({ preventScroll: true }); }, 30);
    swNext();
  }
  oniB.addEventListener("pointerdown", function (e) { if (e.button > 0) return; e.preventDefault(); drop(e); });
  svg.addEventListener("pointerdown", function (e) { if (oni && !(e.button > 0)) drop(e); });
  document.addEventListener("keydown", function (e) {
    if (!oni || !playing || (e.key !== " " && e.key !== "Enter")) return;
    if (e.target && e.target.closest && e.target.closest("input, a, .kg-oto")) return;
    e.preventDefault();
    if (!e.repeat) drop(e);
  });

  function start() {
    oniStop();
    placed = 0; miss = 0; sec = 0; t0 = 0; playing = true;
    kyoku("oshiro");
    oto("start");
    clearInterval(timer);
    build.innerHTML = "";
    build.classList.remove("ks-yureru");
    fact.innerHTML = "";
    last = "";
    box.hidden = true;
    if (ghost) ghost.style.display = "none"; // 遊ぶあいだは、うすい絵を消す(階の大きさの答えになるため)
    parts.hidden = false;
    parts.innerHTML = "";
    var order = [0, 1, 2, 3, 4, 5];
    for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = order[i]; order[i] = order[j]; order[j] = t; }
    order.forEach(function (k) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ks-p";
      b.setAttribute("data-k", k);
      b.appendChild(partSvg(k));
      var l = document.createElement("span");
      l.className = "ks-p-l";
      l.innerHTML = steps[k].querySelector(".ks-l").innerHTML;
      b.appendChild(l);
      b.addEventListener("click", function () { take(k, b); });
      parts.appendChild(b);
    });
    hud();
    var r = root.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) root.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    setTimeout(function () { var f = parts.querySelector(".ks-p"); if (f && !parts.contains(document.activeElement)) f.focus({ preventScroll: true }); }, 30);   // もう部品が選ばれていたら(矢印キーで先に動かしたとき)、はじめの部品へ戻さない
  }

  function take(k, b) {
    if (!playing || b.disabled) return;
    if (!t0) {
      t0 = Date.now();
      timer = setInterval(function () { sec = Math.floor((Date.now() - t0) / 1000); hud(); }, 250);
    }
    if (k !== placed) {
      miss++;
      oto("ng");
      hud();
      b.classList.remove("ks-ng");
      void b.offsetWidth;
      b.classList.add("ks-ng");
      // 赤いふちは、ゆれ終わったら消す(のせたあとまで残ると「まちがい」に見えた)
      clearTimeout(b.ngT);
      b.ngT = setTimeout(function () { b.classList.remove("ks-ng"); }, 900);
      tpl("ng", fact);
      fact.insertAdjacentHTML("beforeend", last);
      return;
    }
    parts.querySelectorAll(".ks-ng").forEach(function (x) { x.classList.remove("ks-ng"); });
    var g = el("g", { "class": "ks-drop" });
    draw(k, g, 0);
    build.appendChild(g);
    b.disabled = true;
    b.classList.add("ks-done");
    oto("drop", placed);   // 上の階ほど、少し高い「とん」
    placed++;
    hud();
    var s = steps[k];
    last = '<div class="ks-fact-in"><p class="ke-fact-t">' + s.querySelector("b").innerHTML + "</p><p>" + s.querySelector("p").innerHTML + "</p></div>";
    fact.innerHTML = last;
    var rest = parts.querySelector(".ks-p:not(:disabled)");
    if (rest) rest.focus({ preventScroll: true });
    if (placed >= steps.length) setTimeout(end, 500);
  }

  function end() {
    playing = false;
    clearInterval(timer);
    sec = Math.floor((Date.now() - t0) / 1000);
    hud();
    var isNew = !rec.best || miss < rec.best.m || (miss === rec.best.m && sec < rec.best.s);
    if (isNew) { rec.best = { m: miss, s: sec }; save(); }
    kyoku();
    oto(isNew ? "best" : "end");
    var b = showBox("end");
    // さいごのひみつ(4つ目の階・日本一の高さ)は、終わりの札の中に。下の欄のままだと、ランキングの欄より下になって見えなかった
    var lastFact = document.createElement("div");
    lastFact.className = "ks-fact-end";
    lastFact.innerHTML = last;
    var rec1 = b.querySelector("[data-kg-new]");
    rec1.parentNode.insertBefore(lastFact, rec1.nextSibling);
    fact.innerHTML = "";
    b.querySelector("[data-ks-m]").textContent = miss;
    b.querySelector("[data-ks-s]").textContent = sec;
    b.querySelector("[data-kg-new]").hidden = !isNew;
    var yb = b.querySelector("[data-ks-yure]");
    yb.addEventListener("click", function () {
      oto("yure");
      // できた天守が画面の上に隠れていたら、先に天守まで動かしてからゆらす(ゆれる所が見えなかった)
      var sr = svg.getBoundingClientRect(), wait = 0;
      if (sr.top < topLine() || sr.bottom > window.innerHeight) {
        svg.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
        wait = calm ? 0 : 450;
      }
      setTimeout(function () {
        build.classList.remove("ks-yureru");
        void build.getBoundingClientRect();
        build.classList.add("ks-yureru");
      }, wait);
      // わけの文は、ボタンのすぐ下に(下の欄に出すと、ランキングの欄より下になって見えなかった)
      if (!b.querySelector(".ks-yure-t")) {
        var t = root.querySelector('template[data-kg-t="yure"]').content.cloneNode(true);
        yb.parentNode.insertBefore(t, yb.nextSibling);
      }
    });
    ONI.wire(b, startOni, function () { build.innerHTML = ""; showStart(); });
    // ランキングの欄(kids-game-rank.js)に知らせる。送るかは、遊んだ人が決める
    document.dispatchEvent(new CustomEvent("kd-game-end", { detail: { board: "shiro", score: miss, sub: sec, card: b.querySelector(".kg-card") || b } }));
  }

  // ← → で、ぶひんのあいだを動く
  parts.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    var list = Array.prototype.slice.call(parts.querySelectorAll(".ks-p:not(:disabled)"));
    var j = list.indexOf(document.activeElement);
    if (j < 0) return;
    e.preventDefault();
    var k = j + (e.key === "ArrowRight" ? 1 : -1);
    if (k >= 0 && k < list.length) list[k].focus();
  });

  // できあがりの形(うすく)。はじめの画面で「これを組み立てる」と分かるように
  if (ghost) for (var gi = 0; gi < steps.length; gi++) draw(gi, ghost, 0);

  hud();
  showStart();
})();
