// こども大洲のゲーム「大洲の星空 星つなぎ」(kids/game/hoshi.html)。
// 見本と同じ形になるように、星座の星を線でつなぐ。4ステージ(北斗七星・カシオペヤ座・オリオン座・夏の大三角)。
// 星座の星は、本当の位置(赤経・赤緯、HTML の data-st)を、空の一点を中心に平面へうつして描く(東が左・北が上。夜空を見上げた向き)。
// ほかの小さな星は、ゲームのために毎回ちらす。ステージが進むと空が暗くなり、小さな星がふえる。
// 字はすべて HTML の中。JS が作る字は、ひらがなと数字だけ。記録は、いちばんの記録だけを端末の中(localStorage)に残す。
(function () {
  var root = document.querySelector(".kg-hoshi");
  if (!root) return;
  var KEY = "kd-game-hoshi";
  // 音(曲と こうか音)。音の部品(kids-game-oto.js)が無いときは、何もしない
  function oto(n, a) { if (window.kdOto) window.kdOto.se(n, a); }
  function kyoku(n) { if (window.kdOto) { if (n) window.kdOto.bgm(n); else window.kdOto.stop(); } }
  var W = 320, H = 400, M = 44; // 空の大きさ(viewBox)と、まわりのあき
  var sky = root.querySelector("[data-khs-field]");
  var over = root.querySelector("[data-khs-over]");
  var top = root.querySelector("[data-khs-top]");
  var mihon = root.querySelector("[data-khs-mihon]");
  var nameEl = root.querySelector("[data-khs-name]");
  var skyEl = root.querySelector("[data-khs-sky]");
  var hintBtn = root.querySelector("[data-khs-hint]");
  var stEl = root.querySelector("[data-khs-st]");
  var missEl = root.querySelector("[data-khs-miss]");
  var secEl = root.querySelector("[data-khs-sec]");
  var stages = Array.prototype.slice.call(root.querySelectorAll(".khs-s"));
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NS = "http://www.w3.org/2000/svg";

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} }
  var rec = load();

  var miniLines = {};
  var si = 0, stars = [], edges = [], done = {}, sel = -1, miss = 0, used = 0, t0 = 0, timer = null, playing = false, svg = null, lineG = null;

  function secNow() { return Math.floor((used + (t0 ? Date.now() - t0 : 0)) / 1000); }
  function hud() { stEl.textContent = si + 1; missEl.textContent = miss; secEl.textContent = secNow(); }
  function rad(d) { return d * Math.PI / 180; }
  function el(name, at) { var e = document.createElementNS(NS, name); for (var k in at) e.setAttribute(k, at[k]); return e; }
  function r(mag) { return Math.max(0.55, Math.min(3.8, 3.6 - 0.62 * mag)); } // 明るい(等級が小さい)ほど大きく

  // 赤経(時)・赤緯(度)を、中心からの心射図法で平面へ。東を左にする
  function project(list) {
    var ra0 = 0, de0 = 0, sx = 0, sy = 0;
    list.forEach(function (s) { sx += Math.cos(rad(s.ra * 15)); sy += Math.sin(rad(s.ra * 15)); de0 += s.de; });
    ra0 = Math.atan2(sy, sx); de0 = rad(de0 / list.length);
    var pts = list.map(function (s) {
      var a = rad(s.ra * 15) - ra0, d = rad(s.de);
      var c = Math.sin(de0) * Math.sin(d) + Math.cos(de0) * Math.cos(d) * Math.cos(a);
      return { x: -Math.cos(d) * Math.sin(a) / c, y: -(Math.cos(de0) * Math.sin(d) - Math.sin(de0) * Math.cos(d) * Math.cos(a)) / c };
    });
    var x0 = Math.min.apply(null, pts.map(function (p) { return p.x; })), x1 = Math.max.apply(null, pts.map(function (p) { return p.x; }));
    var y0 = Math.min.apply(null, pts.map(function (p) { return p.y; })), y1 = Math.max.apply(null, pts.map(function (p) { return p.y; }));
    return { pts: pts, x0: x0, x1: x1, y0: y0, y1: y1 };
  }
  function fit(pr, w, h, m) {
    var k = Math.min((w - 2 * m) / Math.max(pr.x1 - pr.x0, 1e-6), (h - 2 * m) / Math.max(pr.y1 - pr.y0, 1e-6));
    var ox = (w - k * (pr.x1 - pr.x0)) / 2, oy = (h - k * (pr.y1 - pr.y0)) / 2;
    return pr.pts.map(function (p) { return { x: ox + k * (p.x - pr.x0), y: oy + k * (p.y - pr.y0) }; });
  }

  // おに: 空の星座が、見本とちがう向きにまわる(夜空の星座も、時間がたつと向きがかわる)。同じくらい明るい、星座ではない星(にせもの)がまざる。
  // 1つ60びょう・まちがい5回で おしまい・ヒントなし。にせものは、どの星とも 28 はなして置く(おし まちがえないように)
  var ONI = window.kdOni, oni = false, real = 0, ONI_SEC = 60, ONI_NISE = [26, 30, 28, 24], ONI_MAG = [[1.6, 3.3], [2, 3.4], [0.2, 2.3], [0, 1.4]];
  function startOni() {
    oni = true;
    ONI.begin({ life: 5, all: stages.length });
    si = 0; miss = 0; used = 0;
    oto("start");
    play();
  }
  function oniEnd(win) {
    playing = false;
    clearInterval(timer);
    sky.hidden = true; top.hidden = true;
    over.hidden = false;
    over.classList.add("khs-over--end");
    si = 0;
    ONI.show(over, win, startOni, showStart);
  }
  function turned(pr, deg) {
    var c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
    var p = pr.pts.map(function (q) { return { x: q.x * c - q.y * s, y: q.x * s + q.y * c }; });
    function lim(f, k) { return f.apply(null, p.map(function (q) { return q[k]; })); }
    return { pts: p, x0: lim(Math.min, "x"), x1: lim(Math.max, "x"), y0: lim(Math.min, "y"), y1: lim(Math.max, "y") };
  }
  function addNise(i) {
    var n0 = stars.length, m = ONI_MAG[i];
    function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
    function sides(a, b, c) { return [dist(a, b), dist(b, c), dist(c, a)].sort(function (x, y) { return x - y; }); }
    var ans = n0 === 3 ? sides(stars[0], stars[1], stars[2]) : null;
    for (var t = 0; stars.length < n0 + ONI_NISE[i] && t < 4000; t++) {
      var p = { x: 16 + Math.random() * (W - 32), y: 16 + Math.random() * (H - 32), mag: m[0] + Math.random() * (m[1] - m[0]), btn: null, dot: null };
      if (stars.some(function (q) { return dist(p, q) < 28; })) continue;
      // 三角のときは、見本とほとんど同じ形の三角が ほかに できないようにする(見分けられないと、運になるため)
      if (ans && stars.some(function (a, j) { return stars.some(function (b, k) { return k > j && sides(p, a, b).every(function (v, x) { return Math.abs(v - ans[x]) < 14; }); }); })) continue;
      stars.push(p);
    }
  }

  function build(i, live) {
    var s = stages[i];
    var dark = Number(s.getAttribute("data-dark"));
    var raw = Array.prototype.map.call(s.querySelectorAll("i[data-st]"), function (x) {
      var v = x.getAttribute("data-st").split(",").map(Number);
      return { ra: v[0], de: v[1], mag: v[2] };
    });
    var pr = project(raw);
    var pos = fit(oni ? turned(pr, 50 + Math.random() * 260) : pr, W, H, M);
    stars = raw.map(function (st, j) { return { x: pos[j].x, y: pos[j].y, mag: st.mag, btn: null, dot: null }; });
    real = stars.length;
    edges = s.querySelector("u[data-e]").getAttribute("data-e").split(" ").map(function (e) { return e.split("-").map(Number); });
    done = {}; sel = -1;

    sky.innerHTML = "";
    sky.className = "khs-sky khs-sky--" + dark;
    svg = el("svg", { viewBox: "0 0 " + W + " " + H, "aria-hidden": "true" });
    if (oni) addNise(i);
    if (dark === 3 && !oni) {   // おにでは、天の川が星の場所の答えになるので、出さない
      // 天の川(デネブのあたりから、ベガとアルタイルのあいだの、アルタイルに近い所へ)
      var a = stars[1], b = { x: stars[2].x + (stars[0].x - stars[2].x) * 0.28, y: stars[2].y + (stars[0].y - stars[2].y) * 0.28 };
      var dx = b.x - a.x, dy = b.y - a.y, L = Math.sqrt(dx * dx + dy * dy);
      var ux = dx / L, uy = dy / L;
      var p1 = { x: a.x - ux * 400, y: a.y - uy * 400 }, p2 = { x: b.x + ux * 400, y: b.y + uy * 400 };
      // ぼかした帯を3本かさね、帯の中に小さな星を多めにちらす
      var defs = el("defs", {}), f = el("filter", { id: "khs-blur", x: "-50%", y: "-50%", width: "200%", height: "200%" });
      f.appendChild(el("feGaussianBlur", { stdDeviation: "9" }));
      defs.appendChild(f);
      svg.appendChild(defs);
      var g = el("g", { filter: "url(#khs-blur)" });
      [[70, ".10", 0], [40, ".14", 6], [18, ".16", -5]].forEach(function (w) {
        var nx = -uy * w[2], ny = ux * w[2];
        g.appendChild(el("line", { x1: p1.x + nx, y1: p1.y + ny, x2: p2.x + nx, y2: p2.y + ny, stroke: "#dfe6ff", "stroke-width": w[0], opacity: w[1] }));
      });
      svg.appendChild(g);
      for (var q = 0; q < 140; q++) {
        var u = Math.random() * 900 - 450, v = (Math.random() + Math.random() + Math.random() - 1.5) * 26;
        var mx = a.x + ux * u - uy * v, my = a.y + uy * u + ux * v;
        if (mx < 2 || my < 2 || mx > W - 2 || my > H - 2) continue;
        svg.appendChild(el("circle", { cx: mx.toFixed(1), cy: my.toFixed(1), r: (0.4 + Math.random() * 0.5).toFixed(2), class: "khs-bg khs-mw" }));
      }
    }
    // ゲームのために置く小さな星。星座の星のそばと、まわりのふちは、さける
    var n = Number(s.getAttribute("data-bg"));
    var lo = [3.0, 2.4, 2.0, 1.9][dark];
    for (var t = 0, put = 0; put < n && t < n * 30; t++) {
      var x = 6 + Math.random() * (W - 12), y = 6 + Math.random() * (H - 12);
      if (oni && put >= 30) break;
      if (stars.some(function (p) { return (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) < 18 * 18; })) continue;
      var mag = oni ? 4.6 + Math.random() * 0.6 : lo + Math.pow(Math.random(), 0.6) * (5.2 - lo);
      svg.appendChild(el("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: r(mag).toFixed(2), class: "khs-bg" }));
      put++;
    }
    lineG = el("g", { class: "khs-lines" });
    svg.appendChild(lineG);
    stars.forEach(function (p) {
      p.dot = el("circle", { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: (r(p.mag) + 0.6).toFixed(2), class: "khs-star" });
      svg.appendChild(p.dot);
    });
    sky.appendChild(svg);
    // キーボードと読み上げのためのボタン(指でおすときは、空ぜんたいで、いちばん近い星をえらぶ)
    // おにでは、ならびと番号で答えが分からないように、上から順にならべる
    var line = stars.map(function (p, j) { return j; });
    if (oni) line.sort(function (a, b) { return stars[a].y - stars[b].y; });
    line.forEach(function (j, no) {
      var p = stars[j], b = document.createElement("button");
      b.type = "button";
      b.className = "khs-b";
      b.style.left = (p.x / W * 100) + "%";
      b.style.top = (p.y / H * 100) + "%";
      b.setAttribute("aria-label", "ほし" + (no + 1));
      b.disabled = !live;
      b.addEventListener("click", function (e) { if (e.detail === 0) tap(j); });
      p.btn = b;
      sky.appendChild(b);
    });

    // 見本(線と星だけ)
    var mp = fit(pr, 96, 96, 10);
    var ms = el("svg", { viewBox: "0 0 96 96" });
    // 見本の線は、つないだら黄色になる(key で引けるように残す)
    miniLines = {};
    edges.forEach(function (e) { var ml = el("line", { x1: mp[e[0]].x, y1: mp[e[0]].y, x2: mp[e[1]].x, y2: mp[e[1]].y, class: "khs-ml" }); miniLines[key(e[0], e[1])] = ml; ms.appendChild(ml); });
    mp.forEach(function (p, j) { ms.appendChild(el("circle", { cx: p.x, cy: p.y, r: (r(stars[j].mag) * 0.7 + 1.2).toFixed(2), class: "khs-ms" })); });
    mihon.innerHTML = "";
    mihon.appendChild(ms);
    nameEl.innerHTML = s.querySelector(".khs-name").innerHTML;
    skyEl.innerHTML = s.querySelector(".khs-sky-t").innerHTML;
    top.hidden = false;
    hintBtn.disabled = !live || oni;
  }

  // 空のどこをおしても、いちばん近い星座の星をえらぶ(遠すぎるときは何もしない)
  sky.addEventListener("pointerdown", function (e) {
    if (!playing) return;
    var b = sky.getBoundingClientRect();
    var x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H;
    var best = -1, bd = 34 * 34;
    stars.forEach(function (p, j) { var d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (d < bd) { bd = d; best = j; } });
    if (best >= 0) { e.preventDefault(); tap(best); }
  });
  // マウスでは、いまおすと えらばれる星を、うすい水色のわくで見せる(どこをおせばよいかが分かるように)
  var hov = -1;
  function hover(j) { if (hov === j) return; if (hov >= 0 && stars[hov]) stars[hov].btn.classList.remove("hov"); hov = j; if (j >= 0) stars[j].btn.classList.add("hov"); }
  sky.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || !playing) { hover(-1); return; }
    var b = sky.getBoundingClientRect();
    var x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H;
    var best = -1, bd = 34 * 34;
    stars.forEach(function (p, j) { var d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (d < bd) { bd = d; best = j; } });
    hover(best);
  });
  sky.addEventListener("pointerleave", function () { hover(-1); });

  // おには星が多いので、矢印キーで、その向きの いちばん近い星へ動けるようにする
  sky.addEventListener("keydown", function (e) {
    var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!oni || !playing || !d) return;
    var now = stars.filter(function (p) { return p.btn === document.activeElement; })[0];
    if (!now) return;
    e.preventDefault();
    var best = null, bs = 1e9;
    stars.forEach(function (p) {
      var dx = p.x - now.x, dy = p.y - now.y, f = dx * d[0] + dy * d[1], s = Math.abs(dx * d[1]) + Math.abs(dy * d[0]);
      if (f < 4 || s > f * 1.6) return;
      if (f + s * 1.5 < bs) { bs = f + s * 1.5; best = p; }
    });
    if (best) best.btn.focus();
  });

  function key(a, b) { return a < b ? a + "-" + b : b + "-" + a; }
  function isEdge(a, b) { return edges.some(function (e) { return (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a); }); }
  function select(j) {
    if (sel >= 0) { stars[sel].dot.classList.remove("sel"); stars[sel].btn.classList.remove("sel"); }
    sel = j;
    if (j >= 0) { stars[j].dot.classList.add("sel"); stars[j].btn.classList.add("sel"); }
  }
  function wrong(j) {
    miss++;
    oto("ng");
    hud();
    if (oni && ONI.miss()) { oniEnd(false); return; }
    var d = stars[j].dot;
    d.classList.remove("ng"); void d.getBoundingClientRect(); d.classList.add("ng");
    sky.classList.remove("khs-ng"); void sky.offsetWidth; sky.classList.add("khs-ng");
    select(-1);
  }
  function tap(j) {
    if (!playing) return;
    if (sel < 0) { select(j); oto("star"); return; }
    if (sel === j) { select(-1); return; }
    if (!isEdge(sel, j)) { wrong(j); return; }
    var k = key(sel, j);
    if (!done[k]) {
      done[k] = true;
      var a = stars[sel], b = stars[j];
      var ln = el("line", { x1: a.x.toFixed(1), y1: a.y.toFixed(1), x2: b.x.toFixed(1), y2: b.y.toFixed(1), class: "khs-line" });
      var L = Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));
      ln.style.strokeDasharray = L.toFixed(1);
      ln.style.strokeDashoffset = calm ? 0 : L.toFixed(1);
      lineG.appendChild(ln);
      if (!calm) { void ln.getBoundingClientRect(); ln.style.strokeDashoffset = 0; }
      a.dot.classList.add("on"); b.dot.classList.add("on");
      if (miniLines[k]) miniLines[k].classList.add("on");
      oto("twinkle", Object.keys(done).length - 1);   // 線が1本つながるたびに、音が1つ上がる
    } else oto("star");
    select(j);
    if (Object.keys(done).length === edges.length) clear();
  }

  hintBtn.addEventListener("click", function () {
    if (!playing) return;
    var e = edges.filter(function (x) { return !done[key(x[0], x[1])]; })[0];
    if (!e) return;
    miss++;
    oto("hint");
    hud();
    select(-1);
    e.forEach(function (j) { var d = stars[j].dot; d.classList.remove("hint"); void d.getBoundingClientRect(); d.classList.add("hint"); });
  });

  function showOver(name) {
    var t = root.querySelector('template[data-kg-t="' + name + '"]');
    over.innerHTML = "";
    over.appendChild(t.content.cloneNode(true));
    over.hidden = false;
    over.classList.remove("khs-over--end");
    sky.hidden = false;
    var go = over.querySelector("[data-kg-go], [data-khs-next]"); // 次へのボタンに data-kg-go を付けない(ランキングの欄が「もういちど」とまちがえて閉じる)
    if (go) setTimeout(function () { go.focus({ preventScroll: true }); }, 30);
    return over;
  }
  function showStart() {
    oni = false; ONI.off(); si = 0; miss = 0; used = 0;
    build(0, false);
    var o = showOver("start");
    o.querySelector("[data-kg-go]").addEventListener("click", start);
    ONI.wire(o, startOni, showStart);
    if (rec.best) {
      var p = o.querySelector("[data-khs-best]");
      p.hidden = false;
      p.querySelector("[data-khs-best-m]").textContent = rec.best.m;
      p.querySelector("[data-khs-best-s]").textContent = rec.best.s;
    }
  }
  function start() {
    oni = false; ONI.off();
    si = 0; miss = 0; used = 0;
    oto("start");
    play();
  }
  function play() {
    build(si, true);
    over.hidden = true;
    over.classList.remove("khs-over--end");
    sky.hidden = false; // 終わりの札で下げた空を、もどす
    // ステージごとに、盤の全体が画面に入っているかを見る(札を下げて空を出したあとの形で測る)。
    // はじめに1回だけ動かしていたときは、PC で盤の下の星が画面の外のまま遊ぶことがあった
    var b = root.getBoundingClientRect();
    if (b.top < 0 || b.bottom > window.innerHeight - 4) root.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    playing = true;
    if (oni) ONI.clock(ONI_SEC, function () { oniEnd(false); });
    kyoku("yozora");
    t0 = Date.now();
    clearInterval(timer);
    timer = setInterval(hud, 250);
    hud();
    setTimeout(function () { (oni ? sky.querySelector(".khs-b") : stars[0].btn).focus({ preventScroll: true }); }, 30);
  }
  function clear() {
    playing = false;
    ONI.stop();
    used += Date.now() - t0;
    t0 = 0;
    clearInterval(timer);
    hud();
    select(-1);
    oto("clear");
    hintBtn.disabled = true;
    stars.forEach(function (p) { p.btn.disabled = true; });
    stars.slice(0, real).forEach(function (p) { p.dot.classList.add("done"); });
    sky.classList.add("khs-done");
    setTimeout(function () {
      sky.classList.remove("khs-done");
      if (oni) {
        si++;
        ONI.n(si);
        if (si >= stages.length) oniEnd(true); else play();
        return;
      }
      var s = stages[si];
      var o = showOver("clear");
      o.querySelector("[data-khs-clear-n]").innerHTML = s.querySelector(".khs-n").innerHTML;
      var f = o.querySelector("[data-khs-fact]");
      s.querySelectorAll("p").forEach(function (p) { f.appendChild(p.cloneNode(true)); });
      var nx = o.querySelector("[data-khs-next]");
      if (si >= stages.length - 1) { nx.innerHTML = ""; nx.appendChild(root.querySelector('template[data-kg-t="lastbtn"]').content.cloneNode(true)); }
      nx.addEventListener("click", function () { si++; if (si >= stages.length) end(); else play(); });
    }, calm ? 300 : 1100);
  }
  function end() {
    var s = Math.floor(used / 1000);
    var isNew = !rec.best || miss < rec.best.m || (miss === rec.best.m && s < rec.best.s);
    if (isNew) { rec.best = { m: miss, s: s }; save(); }
    kyoku();
    oto(isNew ? "best" : "end");
    si = stages.length - 1;
    hud();
    var o = showOver("end");
    // 終わりの札は、ランキングの欄が入ると空より高くなる。空を下げて、札をふつうに並べる
    sky.hidden = true;
    top.hidden = true;
    o.classList.add("khs-over--end");
    o.querySelector("[data-khs-m]").textContent = miss;
    o.querySelector("[data-khs-s]").textContent = s;
    o.querySelector("[data-kg-new]").hidden = !isNew;
    o.querySelector("[data-kg-go]").addEventListener("click", start);
    ONI.wire(o, startOni, showStart);
    // ランキングの欄(kids-game-rank.js)に知らせる。送るかは、遊んだ人が決める
    document.dispatchEvent(new CustomEvent("kd-game-end", { detail: { board: "hoshi", score: miss, sub: s, card: o.querySelector(".kg-card") || o } }));
  }

  hud();
  showStart();
})();
