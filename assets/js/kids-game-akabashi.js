// こども大洲のゲーム「長浜の赤橋 はしあけ」(kids/game/akabashi.html)。
// 長浜大橋のまん中(開く部分)を上げ下げして、船と車を通す。1回35びょう×3回。車1台=1てん、船1そう=5てん。
// ぶつかる場面は起きない: 橋は、しゃだんきが下りて、橋の上の車がいなくなってから上がる。船が橋の下にいるあいだは下りない。
// 長く待たせた船や車は「帰ってしまう」(てんにならない)。
// 字はすべて HTML の中(template)。JS が作る字は数字だけ。絵は SVG の形だけ。
// 記録は、3回の合計のいちばん高いてんだけを、端末の中(localStorage)に残す。ランキングにのせるかは、終わりの札で本人がえらぶ。
(function () {
  var root = document.querySelector(".kg-akabashi");
  if (!root) return;
  var KEY = "kd-game-akabashi";
  var TEST = /[?&]tameshi\b/.test(location.search);
  var NS = "http://www.w3.org/2000/svg";
  var scene = root.querySelector("[data-kab-scene]");
  var over = root.querySelector("[data-kab-over]");
  var btn = root.querySelector("[data-kab-btn]");
  var msg = root.querySelector("[data-kab-msg]");
  var L = {
    back: scene.querySelector("[data-kab-back]"), far: scene.querySelector("[data-kab-far]"),
    near: scene.querySelector("[data-kab-near]"), front: scene.querySelector("[data-kab-front]")
  };
  var leaf = scene.querySelector("[data-kab-leaf]");
  var weight = scene.querySelector("[data-kab-weight]");
  var armL = scene.querySelector("[data-kab-gate-l] [data-kab-arm]");
  var armR = scene.querySelector("[data-kab-gate-r] [data-kab-arm]");
  var lamps = scene.querySelectorAll("[data-kab-lamp]");
  var boatLamp = scene.querySelector("[data-kab-boatlamp]");
  var hudWhen = root.querySelector("[data-kab-when]");
  var hudT = root.querySelector("[data-kab-t]");
  var hudCar = root.querySelector("[data-kab-car]");
  var hudBoat = root.querySelector("[data-kab-boat]");
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var ROUNDS = [
    { t: 35, car: [2.2, 3.4], boat: [9, 13], first: 4, ki: 0 },
    { t: 35, car: [2.0, 3.0], boat: [6, 9], first: 3, ki: 0.7 },
    { t: 35, car: [1.1, 1.8], boat: [7, 10], first: 4, ki: 0.3 }
  ];
  if (TEST) ROUNDS.forEach(function (r) { r.t = 9; r.first = 1.5; });
  // 音(曲と こうか音)。音の部品(kids-game-oto.js)が無いときは、何もしない
  function oto(n, a) { if (window.kdOto) window.kdOto.se(n, a); }
  function kyoku(n) { if (window.kdOto) { if (n) window.kdOto.bgm(n); else window.kdOto.stop(); } }
  var otoSec = 0;   // のこりの秒(さいごの3秒に「こつ」)
  var CAR_V = 80, GAP = 6, BOAT_PT = 5, LEAF_V = 60;
  var BOAT_V = 40, STOP_Y = 214, UNDER_Y = 213, BACK_Y = 177, GONE_Y = 166, SPAWN_Y = 314, BOAT_GAP = 36;
  // おに: 75びょう通し。車も船も多く、早く待ちくたびれる(ふだんは 12びょう)。3つ帰ったら おしまい
  var ONI = window.kdOni, oni = false;
  var ONI_R = { t: 75, car: [1.2, 1.9], boat: [4.8, 6.8], first: 3, ki: 0.3, carPat: 6.8, boatPat: 5.4 };
  function carPat() { return oni ? ONI_R.carPat : 12; }    // 車が帰ってしまうまでの びょう
  function boatPat() { return oni ? ONI_R.boatPat : 12; }  // 船が帰ってしまうまでの びょう
  var LANE = {
    r: { dir: 1, len: 24, stop: 94, spawn: -2, y: 150, s: 1, layer: "near" },
    l: { dir: -1, len: 21, stop: 284, spawn: 362, y: 147, s: 0.86, layer: "far" }
  };
  var LEAF_A = 146, LEAF_B = 244, OPEN_A = 86;
  var COLORS = ["#2f7fc0", "#f2b233", "#4caf6a", "#ffffff", "#8e5bb5", "#e86a3a", "#5c6773"];

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} }
  var rec = load();

  function tpl(name) { return root.querySelector('template[data-kg-t="' + name + '"]').content.cloneNode(true); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function el(tag, at, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in at) e.setAttribute(k, at[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // ── 待ちくたびれた合図(「!」のふきだし。字ではなく形で描く) ──
  // 待った長さが、帰ってしまうまでの 45% をこえたら黄色、75% をこえたら赤。色と「!」の両方で分かる
  function hurryMark(g, x, y, k) {
    var h = el("g", { transform: "translate(" + x + " " + y + ") scale(" + k + ")", visibility: "hidden", class: "kab-hurry" }, g);
    el("circle", { r: 8, fill: "#ffd54a", stroke: "#7a4a00", "stroke-width": 1.4 }, h);
    el("path", { d: "M-1.6 -5H1.6L1 1.6H-1Z", fill: "#3a2600" }, h);
    el("circle", { cy: 4.2, r: 1.6, fill: "#3a2600" }, h);
    g._h = h; g._hv = 0;
  }
  function hurry(g, w) {
    var v = w > 0.75 ? 2 : w > 0.45 ? 1 : 0;
    if (!g._h || g._hv === v) return;
    g._hv = v;
    g._h.setAttribute("visibility", v ? "visible" : "hidden");
    g._h.firstChild.setAttribute("fill", v === 2 ? "#ff6b55" : "#ffd54a");
  }

  // ── 車と船の絵(形だけ) ──
  function carShape() {
    var g = el("g", {});
    var c = COLORS[Math.floor(Math.random() * COLORS.length)];
    el("path", { d: "M-19 -9L-16 -14H-8L-4 -9Z", fill: c, stroke: "#333", "stroke-width": 0.8 }, g);
    el("rect", { x: -24, y: -10, width: 24, height: 7, rx: 2, fill: c, stroke: "#333", "stroke-width": 0.8 }, g);
    el("path", { d: "M-15.5 -13H-11V-9.6H-17.6ZM-10 -13H-8.4L-5.6 -9.6H-10Z", fill: "#cfe9f7" }, g);
    el("circle", { cx: -18.5, cy: -2.6, r: 2.7, fill: "#2b2b2b" }, g);
    el("circle", { cx: -5.5, cy: -2.6, r: 2.7, fill: "#2b2b2b" }, g);
    el("rect", { x: -1.8, y: -8.6, width: 1.8, height: 2, fill: "#ffe27a" }, g);
    hurryMark(g, -12, -24, 1);
    return g;
  }
  function boatShape(ki) {
    var g = el("g", {});
    el("path", { d: "M0 -10V-80", stroke: "#6b4a2b", "stroke-width": 2.4 }, g);
    el("path", { d: "M1 -78L17 -73L1 -68Z", fill: "#e0473a" }, g);
    el("path", { d: "M-1 -64C-14 -52 -16 -30 -1 -16Z", fill: "#fffaf0", stroke: "#c9c2b4", "stroke-width": 1 }, g);
    if (ki) {
      ["-18", "-9", "0", "9"].forEach(function (x, i) {
        el("rect", { x: Number(x) - 1, y: i % 2 ? -16 : -19, width: 18, height: 5, rx: 2.5, fill: "#b07a45", stroke: "#7a4f26", "stroke-width": 0.8 }, g);
      });
    } else {
      el("rect", { x: 4, y: -21, width: 14, height: 11, rx: 1.5, fill: "#fff", stroke: "#555", "stroke-width": 0.8 }, g);
      el("rect", { x: 7, y: -18.5, width: 3.5, height: 3.5, fill: "#9fd0ec" }, g);
      el("rect", { x: 12, y: -18.5, width: 3.5, height: 3.5, fill: "#9fd0ec" }, g);
    }
    el("path", { d: "M-28 -11H28L21 0H-21Z", fill: ki ? "#8a5a32" : "#2f6fa0", stroke: "#233", "stroke-width": 1 }, g);
    el("path", { d: "M-25 -7H25", stroke: "#fff", "stroke-width": 1.2, opacity: 0.7 }, g);
    el("path", { d: "M-30 2C-20 5 -10 -1 0 2C10 5 20 -1 30 2", stroke: "#dff2fb", "stroke-width": 1.6, fill: "none", opacity: 0.8 }, g);
    hurryMark(g, 22, -62, 1.6);
    return g;
  }

  // ── ようす ──
  var R, ri = 0, left = 0, running = false, last = 0, raf = 0;
  var cars = [], boats = [], next = {}, a = 0, up = false, gate = 0, blink = 0, openSaid = false, msgUntil = 0, msgKey = "";
  var got = { c: 0, b: 0, gone: 0 }, tot = { c: 0, b: 0, pt: 0 };

  function say(key, hold) {
    if (msgKey === key && !hold) return;
    msgKey = key;
    msg.innerHTML = "";
    if (key) msg.appendChild(tpl(key));
    msgUntil = hold ? performance.now() + hold : 0;
  }
  function label() {
    btn.innerHTML = "";
    btn.appendChild(tpl(up ? "down" : "up"));
    btn.setAttribute("aria-pressed", up ? "true" : "false");
  }
  function leafClear() {
    return !cars.some(function (c) {
      var A = c.lane.dir > 0 ? c.x - c.lane.len : c.x, B = c.lane.dir > 0 ? c.x : c.x + c.lane.len;
      return B > LEAF_A && A < LEAF_B;
    });
  }
  function boatUnder() { return boats.some(function (b) { return !b.gone && b.y < UNDER_Y; }); }

  function spawnCar(k) {
    var lane = LANE[k];
    var same = cars.filter(function (c) { return c.lane === lane; });
    var tail = same[same.length - 1];
    if (tail) {
      var room = lane.dir > 0 ? tail.x - tail.lane.len - GAP - lane.spawn : lane.spawn - (tail.x + tail.lane.len + GAP);
      if (room < 0) return false;
    }
    var g = carShape();
    L[lane.layer].appendChild(g);
    var c = { lane: lane, x: lane.spawn, wait: 0, g: g, gone: false };
    cars.push(c);
    return true;
  }
  function spawnBoat() {
    var tail = boats.filter(function (b) { return !b.gone; }).pop();
    if (tail && tail.y > SPAWN_Y - BOAT_GAP) return false;
    var ki = Math.random() < R.ki;
    var g = boatShape(ki);
    L.front.appendChild(g);
    boats.push({ y: SPAWN_Y, wait: 0, g: g, back: false, gone: false });
    return true;
  }
  function leave(o, list) {
    o.gone = true;
    got.gone++;
    oto("gone");
    say("m-back", 2200);
    o.g.style.transition = "opacity .5s";
    o.g.style.opacity = "0";
    setTimeout(function () { if (o.g.parentNode) o.g.parentNode.removeChild(o.g); }, 520);
    list.splice(list.indexOf(o), 1);
    if (oni && running && ONI.miss()) oniEnd(false);
  }

  function step(dt, now) {
    // 橋としゃだんき
    var closed = up || a > 0;
    gate += ((closed ? 1 : 0) - gate) * Math.min(1, dt * 6);
    if (closed && gate > 0.97) gate = 1;
    if (!closed && gate < 0.03) gate = 0;
    var under = boatUnder();
    if (up) {
      if (gate === 1 && leafClear()) a = Math.min(90, a + LEAF_V * dt);
    } else if (!under) {
      a = Math.max(0, a - LEAF_V * dt);
    }

    // 車
    ["r", "l"].forEach(function (k) {
      next[k] -= dt;
      if (next[k] <= 0) next[k] = spawnCar(k) ? rnd(R.car[0], R.car[1]) : 0.4;
    });
    var lead = { r: null, l: null };
    cars.slice().sort(function (p, q) { return q.lane.dir * q.x - p.lane.dir * p.x; }).forEach(function (c) {
      var lane = c.lane, k = lane.dir > 0 ? "r" : "l";
      var nx = c.x + lane.dir * CAR_V * dt;
      var limit = null;
      var before = lane.dir > 0 ? c.x <= lane.stop + 0.5 : c.x >= lane.stop - 0.5;
      if (closed && before) limit = lane.stop;
      var ahead = lead[k];
      if (ahead) {
        var lim2 = lane.dir > 0 ? ahead.x - ahead.lane.len - GAP : ahead.x + ahead.lane.len + GAP;
        if (limit === null || (lane.dir > 0 ? lim2 < limit : lim2 > limit)) limit = lim2;
      }
      if (limit !== null && (lane.dir > 0 ? nx > limit : nx < limit)) nx = lane.dir > 0 ? Math.max(c.x, limit) : Math.min(c.x, limit);
      if (Math.abs(nx - c.x) < 0.01) c.wait += dt; else c.wait = Math.max(0, c.wait - dt * 2);
      c.x = nx;
      lead[k] = c;
    });
    cars.slice().forEach(function (c) {
      if (c.x > 386 || c.x < -26) {
        c.g.parentNode.removeChild(c.g);
        cars.splice(cars.indexOf(c), 1);
        got.c++;
        oto("coin");
      } else if (c.wait > carPat()) leave(c, cars);
    });

    // 船
    next.b -= dt;
    if (next.b <= 0) next.b = spawnBoat() ? rnd(R.boat[0], R.boat[1]) : 0.6;
    var open = a >= OPEN_A;
    var prevY = -1e9;
    boats.slice().forEach(function (b) {
      var ny = b.y - BOAT_V * dt;
      var limit = null;
      if (!open && b.y >= STOP_Y - 0.5) limit = STOP_Y;
      if (prevY > -1e9) { var l2 = prevY + BOAT_GAP; if (limit === null || l2 > limit) limit = l2; }
      if (limit !== null && ny < limit) ny = Math.min(b.y, limit);
      if (Math.abs(ny - b.y) < 0.01) b.wait += dt; else b.wait = Math.max(0, b.wait - dt * 2);
      b.y = ny;
      prevY = b.y;
      if (!b.back && b.y < BACK_Y) { b.back = true; L.back.appendChild(b.g); }
    });
    boats.slice().forEach(function (b) {
      if (b.y < GONE_Y) {
        b.g.parentNode.removeChild(b.g);
        boats.splice(boats.indexOf(b), 1);
        got.b++;
        oto("horn");
      } else if (b.wait > boatPat() && b.y >= STOP_Y - 0.5) leave(b, boats);
    });

    // ことば
    if (!msgUntil || now > msgUntil) {
      msgUntil = 0;
      if (up && a < OPEN_A && !leafClear()) say("m-clear");
      else if (!up && a > 0 && under) say("m-boat");
      else if (up && a >= 90 && !openSaid) { openSaid = true; say("m-open", 1800); oto("bridge", 1); }
      else if (!(up && a >= 90)) say("");
    }
    if (!up) openSaid = false;
    blink += dt;
  }

  function draw() {
    leaf.setAttribute("transform", "rotate(" + (-a).toFixed(2) + " 150 155)");
    weight.setAttribute("transform", "translate(0 " + (a / 90 * 28).toFixed(2) + ")");
    armL.setAttribute("transform", "rotate(" + (-80 * (1 - gate)).toFixed(1) + " 99 136.5)");
    armR.setAttribute("transform", "rotate(" + (80 * (1 - gate)).toFixed(1) + " 277 136.5)");
    var on = gate > 0.5 && Math.floor(blink * 2.4) % 2 === 0;
    for (var i = 0; i < lamps.length; i++) lamps[i].setAttribute("fill", on ? "#ff3b2f" : "#7a7a7a");
    boatLamp.setAttribute("fill", a >= OPEN_A ? "#35c25a" : "#d9302a");
    cars.forEach(function (c) {
      var s = c.lane.s, t = "translate(" + c.x.toFixed(1) + " " + c.lane.y + ")";
      c.g.setAttribute("transform", c.lane.dir > 0 ? t : t + " scale(" + (-s) + " " + s + ")");
      c.g.setAttribute("opacity", c.wait > carPat() * 0.6 ? 0.85 : 1);
      hurry(c.g, c.wait / carPat());
    });
    boats.forEach(function (b) {
      var s = 0.45 + (b.y - GONE_Y) / (300 - GONE_Y) * 0.65;
      b.g.setAttribute("transform", "translate(195 " + b.y.toFixed(1) + ") scale(" + s.toFixed(3) + ")");
      b.g.setAttribute("opacity", b.wait > boatPat() * 0.6 ? 0.85 : 1);
      hurry(b.g, b.wait / boatPat());
    });
    hudT.textContent = Math.max(0, Math.ceil(left));
    hudCar.textContent = got.c;
    hudBoat.textContent = got.b;
    root.setAttribute("data-bw", boats.filter(function (b) { return b.y < 280 && b.y >= UNDER_Y; }).length);
    root.setAttribute("data-bu", boatUnder() ? 1 : 0);
    root.setAttribute("data-up", up ? 1 : 0);
    root.setAttribute("data-a", Math.round(a));
  }

  function loop(now) {
    if (!running) return;
    var dt = Math.min(100, now - last) / 1000;
    last = now;
    left -= dt;
    step(dt, now);
    draw();
    var sc = Math.ceil(left);
    if (sc !== otoSec) { otoSec = sc; if (sc >= 1 && sc <= 3) oto("tick"); }
    if (!running) return;
    if (oni) { ONI.n(Math.min(ONI_R.t, Math.floor(ONI_R.t - left))); ONI.bar(left / ONI_R.t); }
    if (left <= 0) { if (oni) oniEnd(true); else endRound(); return; }
    raf = requestAnimationFrame(loop);
  }

  function clearScene() {
    cars.concat(boats).forEach(function (o) { if (o.g.parentNode) o.g.parentNode.removeChild(o.g); });
    cars = []; boats = [];
    a = 0; up = false; gate = 0; blink = 0; openSaid = false;
    say("");
    label();
  }
  function showOver(name, still) {
    over.innerHTML = "";
    over.appendChild(tpl(name));
    over.hidden = false;
    scene.setAttribute("hidden", "");
    over.classList.add("kab-over--card");
    btn.disabled = true;
    var b = over.querySelector("[data-kg-go], [data-kab-next]");
    if (b) setTimeout(function () { b.focus({ preventScroll: true }); }, 30);
    var r = root.getBoundingClientRect();
    // はじめの札では動かさない(ページを開いたとたん、題とせつめいをとばしてゲームの所へ動いていた)
    if (!still && (r.top < 0 || r.top > window.innerHeight / 2)) root.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    return over;
  }
  function startRound(i) {
    ri = i;
    R = oni ? ONI_R : ROUNDS[i];
    clearScene();
    got = { c: 0, b: 0, gone: 0 };
    left = R.t;
    next = { r: rnd(0.2, 1), l: rnd(0.8, 1.8), b: R.first };
    hudWhen.innerHTML = "";
    hudWhen.appendChild(tpl("h" + (i + 1)));
    if (!oni) say("w" + (i + 1), 2600);
    over.hidden = true;
    over.classList.remove("kab-over--card");
    scene.removeAttribute("hidden");
    btn.disabled = false;
    draw();
    var r = root.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight - 4) root.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    setTimeout(function () { btn.focus({ preventScroll: true }); }, 30);
    running = true;
    kyoku("wakuwaku");
    oto("start");
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  function fill(o, g) {
    var pt = g.c + g.b * BOAT_PT;
    var q = function (s) { return o.querySelector(s); };
    if (q("[data-kab-pt]")) q("[data-kab-pt]").textContent = pt;
    q("[data-kab-c]").textContent = g.c;
    q("[data-kab-b]").textContent = g.b;
    if (q("[data-kab-gone]")) { q("[data-kab-gone]").textContent = g.gone; q("[data-kab-gone-p]").hidden = !g.gone; }
    return pt;
  }
  function endRound() {
    running = false;
    cancelAnimationFrame(raf);
    btn.disabled = true;
    oto("time");
    tot.c += got.c; tot.b += got.b; tot.pt += got.c + got.b * BOAT_PT;
    var o = showOver("r" + (ri + 1));
    fill(o, got);
    o.querySelector("[data-kab-next]").addEventListener("click", function () {
      if (ri < ROUNDS.length - 1) startRound(ri + 1); else end();
    });
  }
  function end() {
    clearScene();
    var isNew = !TEST && (!rec.best || tot.pt > rec.best);
    if (isNew) { rec.best = tot.pt; save(); }
    kyoku();
    oto(isNew ? "best" : "end");
    var o = showOver("end");
    fill(o, tot);
    o.querySelector("[data-kab-sum]").textContent = tot.pt;
    o.querySelector("[data-kg-new]").hidden = !isNew;
    o.querySelector("[data-kg-go]").addEventListener("click", play);
    ONI.wire(o, startOni, showStart);
    var card = o.querySelector(".kg-card");
    if (!TEST) document.dispatchEvent(new CustomEvent("kd-game-end", { detail: { board: "akabashi", score: tot.pt, card: card } }));
  }
  function oniEnd(win) {
    running = false;
    cancelAnimationFrame(raf);
    btn.disabled = true;
    scene.setAttribute("hidden", "");
    say("");
    over.hidden = false;
    over.classList.add("kab-over--card");
    ONI.show(over, win, startOni, showStart, TEST);
  }
  function startOni() { oni = true; ONI.begin({ life: 3, all: ONI_R.t }); startRound(0); }
  function play() {
    oni = false; ONI.off();
    tot = { c: 0, b: 0, pt: 0 };
    startRound(0);
  }
  function showStart() {
    oni = false; ONI.off();
    var o = showOver("start", true);
    ONI.wire(o, startOni, showStart);
    o.querySelector("[data-kg-go]").addEventListener("click", play);
    if (rec.best) {
      var p = o.querySelector("[data-kab-best]");
      p.hidden = false;
      p.querySelector("[data-kab-best-n]").textContent = rec.best;
    }
  }

  btn.addEventListener("click", function () {
    if (!running) return;
    up = !up;
    oto(up ? "gate" : "bridge", 0);   // 上げる: しゃだんきの合図 / 下ろす: 下がる音
    label();
  });

  left = ROUNDS[0].t; // はじめの札のあいだも「のこり 35 びょう」(0 になっていた)
  label();
  draw();
  showStart();
})();
