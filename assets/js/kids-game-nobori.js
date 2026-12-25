// こども大洲のゲーム「であゆの川のぼり」(kids/game/nobori.html)。
// であゆを左右に動かして、岩と枝をよけ、石のコケを食べながら、肱川の河口から源流までのぼる。
// 岩や枝にぶつかっても、おしまいにはならない(少しのあいだ おそくなるだけ)。コケを食べると、少しのあいだ速くなる。だれでも源流に着く。
// 場所のカードの字は HTML の .kg-place に書いてある(ふりがなを付けるため)。ここでは絵をかき、札を出し入れするだけ。
// 記録は、源流までのいちばん速い時間・もらったスタンプだけを、この端末の中(localStorage)に残す。どこへも送らない。
(function () {
  var root = document.querySelector(".kg-nobori");
  if (!root) return;
  var canvas = root.querySelector("canvas");
  var ctx = canvas.getContext("2d");
  var over = root.querySelector("[data-kg-over]");
  var stage = root.querySelector(".kg-stage");
  var secEl = root.querySelector("[data-kg-time]");
  var kmEl = root.querySelector("[data-kg-km]");
  var kokeEl = root.querySelector("[data-kg-koke]");
  var imgBase = root.getAttribute("data-img") || "";
  var W = 360, H = 480, GOAL = 103, PX_PER_KM = 190, AYU_Y = 360;
  var TEST = location.hash === "#tameshi"; // 確かめ用(速い・記録を残さない)
  // 記録の数え方を変えた(前: どこまで行けたか → 今: 源流までの時間)ので、前の記録とは別の名前で覚える。スタンプだけ引きつぐ
  var KEY = "kd-game-nobori2", OLD_KEY = "kd-game-nobori";
  function oto(n, a) { if (window.kdOto) window.kdOto.se(n, a); }
  function kyoku(n) { if (window.kdOto) { if (n) window.kdOto.bgm(n); else window.kdOto.stop(); } }

  var places = Array.prototype.map.call(root.querySelectorAll(".kg-place"), function (el) {
    return { km: parseFloat(el.getAttribute("data-km")), el: el };
  });

  function load(k) {
    try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (e) { return {}; }
  }
  function save(d) { if (TEST) return; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  var rec = load(KEY);
  if (!Array.isArray(rec.st)) { var old = load(OLD_KEY).st; rec.st = Array.isArray(old) ? old.slice() : []; }

  // ── 絵 ─────────────────────────────────
  var ayuImg = new Image();
  ayuImg.src = imgBase + "ayu-swim.svg";

  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // ── ようす ───────────────────────────────
  var S; // 1回の遊びのようす
  var state = "start"; // start / play / card / over / clear
  var hold = 0, keyL = false, keyR = false, pointerX = null;

  // おに: 流れが ふだんの 1.5〜1.7倍・ハート5つ・場所の札は出さない。岩と枝は、いつも通れる道(lane)を あけて置く(運では負けない)
  var ONI = window.kdOni, oni = false, ONI_SP = 330, ONI_V = [1.2, 0.5], ONI_G = [125, 30], ONI_E = [650, 150], ONI_LIFE = 5;   // ONI_V=速さ(はじめ・ふえる分)・ONI_G・ONI_E=岩と岩・枝と枝のあいだ(px。はじめ・へる分)
  function reset() {
    S = {
      lane: 0, laneTo: 0, laneT: 0, hist: [],
      km: 0, scroll: 0, x: W / 2, kokeAll: 0, bump: 0, inv: 0, slow: 0, boost: 0, chain: 0, t: 0,
      objs: [], fx: [], bub: [], spawnRock: 0.8, spawnBranch: 4, spawnKoke: 1.2, next: 0, trees: []
    };
    for (var i = 0; i < 14; i++) S.trees.push({ y: Math.random() * H, side: i % 2, d: Math.random() });
  }
  reset();

  // ふだんを1とした、いまの速さ。ぶつかったあとは おそく(0.3まで)、コケを食べたあとは速い(1.12まで)。
  // ずっと速いままでも 101びょうより速くはならない(ランキングが受ける時間は 100びょうから)
  function pace() {
    var m = 1;
    if (S.boost > 0) m += 0.12 * Math.min(1, S.boost / 0.4);
    if (S.slow > 0) m *= 1 - 0.7 * Math.min(1, S.slow / 0.7);
    return m;
  }
  function rate() { // 1びょうに何kmのぼるか
    var r = (oni ? ONI_V[0] + ONI_V[1] * (S.km / GOAL) : 0.72 + 0.4 * (S.km / GOAL)) * pace();
    return TEST ? r * 6 : r;
  }
  function riverAt(y) { // 画面の高さ y での、川のまん中と、はばの半分
    var w = S.scroll + (H - y);
    var c = W / 2 + 30 * Math.sin(w * 0.0055) + 14 * Math.sin(w * 0.017 + 1.3);
    // 上流ほど川はせまくなる。せまくしすぎると、野村ダム(62km)から源流(103km)までの41kmで、だれも源流に着けなかった(子どもくらいの反応の遊び手で8回中0回)
    var hw = W * (0.41 - 0.12 * Math.min(S.km, GOAL) / GOAL);
    return { c: c, hw: hw };
  }
  function scene() { // 場所によって、岸の色をかえる
    var k = S.km;
    if (k < 12) return { bank: "#e9d9a6", bank2: "#9fcf6a", water: "#3b8fc2" };   // 海に近い長浜
    if (k < 30) return { bank: "#8cc65a", bank2: "#6aa843", water: "#3f93c4" };   // 大洲の町と盆地
    if (k < 60) return { bank: "#5f9f45", bank2: "#4b8838", water: "#3a8bbd" };   // 山の中
    return { bank: "#4d8c3d", bank2: "#3c7431", water: "#3586b8" };               // 上流
  }

  // ── 出てくる物 ───────────────────────────
  function spawn(kind) {
    var r = riverAt(-40);
    var o = { kind: kind, y: -40 };
    if (kind === "rock") {
      o.r = 13 + Math.random() * 11;
      o.x = r.c + (Math.random() * 2 - 1) * (r.hw - o.r - 6);
      o.v = 1;
      for (var i = 0; i < S.objs.length; i++) { // 近すぎる岩は出さない(通り道を残す)
        var p = S.objs[i];
        if (p.y < 60 && Math.abs(p.x - o.x) < 70) return;
      }
    } else if (kind === "branch") {
      o.len = 46 + Math.random() * 22;
      o.a = (Math.random() * 2 - 1) * 0.9;
      o.x = r.c + (Math.random() * 2 - 1) * (r.hw - 30);
      o.v = 1.55;
      o.ph = Math.random() * 6;
    } else {
      o.r = 9;
      o.x = r.c + (Math.random() * 2 - 1) * (r.hw - 18);
      o.v = 1;
    }
    S.objs.push(o);
  }
  // おにの通れる道: 画面の上のふち(y=-40)での、川のまん中からのずれ。横へ動く速さは、であゆの半分より おそい
  function laneStep(dt, v) {
    var hw = riverAt(-40).hw - 24;
    S.laneT -= dt;
    if (S.laneT <= 0) { S.laneTo = (Math.random() * 2 - 1) * hw; S.laneT = 0.45 + Math.random() * 0.5; }
    var d = Math.max(-hw, Math.min(hw, S.laneTo)) - S.lane, m = 150 * dt * Math.min(1, v / 256);
    S.lane += Math.max(-m, Math.min(m, d));
    S.hist.push({ w: S.scroll, u: S.lane });
    if (S.hist.length > 400) S.hist.shift();
  }
  function laneAgo(px) {   // px だけ前に進んだときの道
    for (var i = S.hist.length - 1; i >= 0; i--) if (S.scroll - S.hist[i].w >= px) return S.hist[i].u;
    return S.lane;
  }
  function spawnOni(kind) {
    var r = riverAt(-40), rock = kind === "rock";
    var o = rock ? { kind: kind, y: -40, r: 13 + Math.random() * 11, v: 1 }
                 : { kind: kind, y: -40, len: 46 + Math.random() * 22, a: (Math.random() * 2 - 1) * 0.9, v: 1.55, ph: Math.random() * 6 };
    // 枝は岩より速く下りてくる。であゆの所に着くときの道は、142px 前に決めた道
    var lane = r.c + (rock ? S.lane : laneAgo(142)), need = rock ? o.r + 11 + 9 : o.len / 2 + 15 + 14;
    for (var k = 0; k < 10; k++) {
      var x = r.c + (Math.random() * 2 - 1) * (r.hw - (rock ? o.r + 4 : 24));
      if (Math.abs(x - lane) < need) continue;
      if (S.objs.some(function (p) { return p.y < 0 && Math.abs(p.x - x) < 44; })) continue;
      o.x = x; S.objs.push(o); return;
    }
  }
  function hitCircle(o) {
    var dx = o.x - S.x, dy = o.y - (AYU_Y - 12);
    var rr = (o.r || 0) + 11;
    return dx * dx + dy * dy < rr * rr;
  }
  function hitBranch(o) {
    var ca = Math.cos(o.a), sa = Math.sin(o.a);
    for (var t = -0.5; t <= 0.5; t += 0.25) {
      var px = o.x + ca * o.len * t, py = o.y + sa * o.len * t;
      var dx = px - S.x, dy = py - (AYU_Y - 12);
      if (dx * dx + dy * dy < 15 * 15) return true;
    }
    return false;
  }

  // ── 1こま進める ──────────────────────────
  function step(dt) {
    var m = pace();   // 岩・枝・コケは、進んだきょりに合わせて出す(おそいあいだに、たまらないように)
    var kr = rate();
    var v = kr * PX_PER_KM;
    S.t += dt;
    S.km = Math.min(GOAL, S.km + kr * dt);
    S.scroll += v * dt;
    if (S.inv > 0) S.inv -= dt;
    if (S.slow > 0) S.slow -= dt;
    if (S.boost > 0) S.boost -= dt;

    // 動かす
    var dir = (keyR ? 1 : 0) - (keyL ? 1 : 0) + hold;
    var sp = oni ? ONI_SP : 250;
    if (pointerX !== null) {
      var d = pointerX - S.x;
      S.x += Math.max(-sp * dt, Math.min(sp * dt, d));
    } else if (dir) {
      S.x += Math.max(-1, Math.min(1, dir)) * sp * dt;
    }
    var ra = riverAt(AYU_Y);
    S.x = Math.max(ra.c - ra.hw + 16, Math.min(ra.c + ra.hw - 16, S.x));

    // 出す
    var f = S.km / GOAL;
    if (oni) {
      laneStep(dt, v);
      if (S.km < GOAL - 1.5) {
        S.spawnRock -= v * dt;                       // きょり(px)で数える
        if (S.spawnRock <= 0) { spawnOni("rock"); S.spawnRock = (ONI_G[0] - ONI_G[1] * f) * (0.75 + Math.random() * 0.5); }
        S.spawnBranch -= v * dt;
        if (S.spawnBranch <= 0) { spawnOni("branch"); S.spawnBranch = (ONI_E[0] - ONI_E[1] * f) * (0.7 + Math.random() * 0.6); }
      }
    } else if (S.km < GOAL - 1.5) {
      S.spawnRock -= dt * m;
      if (S.spawnRock <= 0) { spawn("rock"); S.spawnRock = (1.05 - 0.38 * f) * (0.75 + Math.random() * 0.5) / (TEST ? 3 : 1); }
      if (S.km > 4) {
        S.spawnBranch -= dt * m;
        if (S.spawnBranch <= 0) { spawn("branch"); S.spawnBranch = (3.6 - 1.6 * f) * (0.7 + Math.random() * 0.6) / (TEST ? 3 : 1); }
      }
      S.spawnKoke -= dt * m;
      if (S.spawnKoke <= 0) { spawn("koke"); S.spawnKoke = (1.3 + Math.random()) / (TEST ? 3 : 1); }
    }

    // 動かして、当たりを見る
    for (var i = S.objs.length - 1; i >= 0; i--) {
      var o = S.objs[i];
      o.y += v * o.v * dt;
      if (o.kind === "branch") { o.ph += dt * 2; o.x += Math.sin(o.ph) * 18 * dt; o.a += dt * 0.4 * Math.sin(o.ph * 0.7); }
      if (o.y > H + 60) { S.objs.splice(i, 1); continue; }
      if (o.kind === "koke") {
        if (hitCircle(o)) {
          // コケを食べると、少しのあいだ速くなる。速いあいだに次を食べると、音が1つずつ高くなる
          S.objs.splice(i, 1);
          S.kokeAll++;
          S.chain = S.boost > 0 ? S.chain + 1 : 0;
          S.boost = 1.5;
          S.fx.push({ x: o.x, y: o.y, t: 0, s: "+1" });
          oto("get", Math.min(S.chain, 7));
        }
        continue;
      }
      if (S.inv <= 0 && (o.kind === "rock" ? hitCircle(o) : hitBranch(o))) {
        // ぶつかっても、おしまいにはしない。1.4びょう おそくなる(そのあいだは、もう1回ぶつかっても数えない)
        S.bump++;
        S.inv = 1.4; S.slow = 1.4; S.boost = 0; S.chain = 0;
        stage.classList.remove("kg-hit"); void stage.offsetWidth; stage.classList.add("kg-hit");
        oto("ouch");
        if (oni && ONI.miss()) { hud(); oniEnd(false); return; }
      }
    }
    S.trees.forEach(function (t) { t.y += v * dt; if (t.y > H + 30) { t.y = -30; t.d = Math.random(); } });
    S.fx.forEach(function (f) { f.t += dt; f.y -= 40 * dt; });
    S.fx = S.fx.filter(function (f) { return f.t < 0.8; });
    if (Math.random() < dt * 9) S.bub.push({ x: S.x + (Math.random() * 10 - 5), y: AYU_Y + 30, r: 2 + Math.random() * 3, t: 0 });
    S.bub.forEach(function (b) { b.t += dt; b.y += v * 0.6 * dt; });
    S.bub = S.bub.filter(function (b) { return b.t < 0.9; });

    // 場所に着いた
    if (oni) { ONI.n(Math.floor(S.km)); if (S.km >= GOAL) oniEnd(true); hud(); return; }
    var p = places[S.next];
    if (p && S.km >= p.km) {
      S.next++;
      if (rec.st.indexOf(p.km) < 0) { rec.st.push(p.km); save(rec); }
      if (p.km >= GOAL) { finish(); return; }
      showPlace(p);
    }
    hud();
  }

  // ── かく ─────────────────────────────────
  function draw() {
    var sc = scene();
    ctx.fillStyle = sc.bank;
    ctx.fillRect(0, 0, W, H);
    // 岸の草のもよう
    ctx.fillStyle = sc.bank2;
    for (var g = 0; g < 9; g++) {
      var gy = ((S.scroll * 1 + g * 61) % (H + 40)) - 20;
      ctx.beginPath(); ctx.ellipse(18 + (g % 3) * 9, gy, 14, 7, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(W - 20 - (g % 3) * 9, (gy + 30) % (H + 40) - 20, 14, 7, 0, 0, 7); ctx.fill();
    }
    // 川
    ctx.fillStyle = sc.water;
    ctx.beginPath();
    var y, r;
    for (y = -10; y <= H + 10; y += 10) { r = riverAt(y); ctx.lineTo(r.c - r.hw, y); }
    for (y = H + 10; y >= -10; y -= 10) { r = riverAt(y); ctx.lineTo(r.c + r.hw, y); }
    ctx.closePath(); ctx.fill();
    // 岸の白いふち
    ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 3;
    [-1, 1].forEach(function (s) {
      ctx.beginPath();
      for (var yy = -10; yy <= H + 10; yy += 10) { var rr = riverAt(yy); ctx.lineTo(rr.c + s * rr.hw, yy); }
      ctx.stroke();
    });
    // 流れのすじ(下へ流れる)
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2;
    for (var k = 0; k < 16; k++) {
      var fy = ((S.scroll * 1.25 + k * 53) % (H + 60)) - 30;
      var fr = riverAt(fy);
      var fx = fr.c + ((k * 37) % 100 / 100 * 2 - 1) * (fr.hw - 20);
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy + 16); ctx.stroke();
    }
    // 岸の木
    S.trees.forEach(function (t) {
      var tr = riverAt(t.y);
      var tx = t.side ? Math.min(W - 12, tr.c + tr.hw + 22 + t.d * 20) : Math.max(12, tr.c - tr.hw - 22 - t.d * 20);
      ctx.fillStyle = "#2f6e2c";
      ctx.beginPath(); ctx.arc(tx, t.y, 11 + t.d * 5, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.18)";
      ctx.beginPath(); ctx.arc(tx - 3, t.y - 4, 4, 0, 7); ctx.fill();
    });
    landmarks();
    // 物
    S.objs.forEach(function (o) {
      if (o.kind === "rock") {
        ctx.fillStyle = "#8b8f96";
        ctx.beginPath(); ctx.ellipse(o.x, o.y, o.r, o.r * 0.82, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#a9adb3";
        ctx.beginPath(); ctx.ellipse(o.x - o.r * 0.25, o.y - o.r * 0.25, o.r * 0.45, o.r * 0.3, -0.4, 0, 7); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(o.x, o.y + o.r * 0.9, o.r * 0.8, 3.6, 5.8); ctx.stroke();
      } else if (o.kind === "branch") {
        ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.a);
        ctx.strokeStyle = "#7a4e2a"; ctx.lineWidth = 7; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-o.len / 2, 0); ctx.lineTo(o.len / 2, 0); ctx.stroke();
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(o.len * 0.1, 0); ctx.lineTo(o.len * 0.28, -12); ctx.stroke();
        ctx.fillStyle = "#5fa83f";
        ctx.beginPath(); ctx.ellipse(o.len * 0.3, -14, 6, 4, -0.6, 0, 7); ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = "#9a9a8c";
        ctx.beginPath(); ctx.ellipse(o.x, o.y, 11, 9, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#59b83a";
        ctx.beginPath(); ctx.ellipse(o.x, o.y - 2, 8, 5, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#b7f08a";
        ctx.beginPath(); ctx.arc(o.x - 3, o.y - 3, 2, 0, 7); ctx.fill();
      }
    });
    // であゆのうしろの、あわ
    S.bub.forEach(function (b) {
      ctx.strokeStyle = "rgba(255,255,255," + (0.7 - b.t * 0.7) + ")"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.stroke();
    });
    // コケを食べて速いあいだは、うしろに白いすじ
    if (S.boost > 0) {
      ctx.strokeStyle = "rgba(255,255,255," + (0.8 * Math.min(1, S.boost / 0.4)) + ")"; ctx.lineWidth = 3; ctx.lineCap = "round";
      [-13, 0, 13].forEach(function (dx, i) {
        var y0 = AYU_Y + 30 + ((S.t * 240 + i * 7) % 16);
        ctx.beginPath(); ctx.moveTo(S.x + dx, y0); ctx.lineTo(S.x + dx, y0 + (i === 1 ? 22 : 14)); ctx.stroke();
      });
      ctx.lineCap = "butt";
    }
    // であゆ(上を向く)。ぶつかったあとは、点めつする
    if (!(S.inv > 0 && Math.floor(S.inv * 10) % 2)) {
      var wob = Math.sin(S.t * 9) * 0.08;
      ctx.save(); ctx.translate(S.x, AYU_Y); ctx.rotate(-Math.PI / 2 + wob);
      if (ayuImg.complete && ayuImg.naturalWidth) ctx.drawImage(ayuImg, -36, -19, 70, 38);
      else { ctx.fillStyle = "#2e7d74"; ctx.beginPath(); ctx.ellipse(0, 0, 32, 14, 0, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    // コケを食べたときの「+1」
    S.fx.forEach(function (f) {
      ctx.globalAlpha = 1 - f.t / 0.8;
      ctx.font = "bold 20px sans-serif"; ctx.textAlign = "center";
      ctx.lineWidth = 4; ctx.strokeStyle = "#fff"; ctx.strokeText(f.s, f.x, f.y);
      ctx.fillStyle = f.c || "#2f8a1f"; ctx.fillText(f.s, f.x, f.y);
      ctx.globalAlpha = 1;
    });
  }
  function lmY(km) { return AYU_Y - (km - S.km) * PX_PER_KM; }
  function landmarks() {
    // 長浜大橋(赤橋): 河口のすぐ上
    var y = lmY(0.25);
    if (y > -40 && y < H + 40) {
      var r = riverAt(y);
      ctx.fillStyle = "#d8432f"; ctx.fillRect(r.c - r.hw - 20, y - 9, r.hw * 2 + 40, 18);
      ctx.fillStyle = "#b5321f"; ctx.fillRect(r.c - r.hw - 20, y + 5, r.hw * 2 + 40, 4);
      ctx.strokeStyle = "#ffe9e2"; ctx.lineWidth = 2;
      for (var i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(r.c + i * r.hw / 3.5, y - 9); ctx.lineTo(r.c + i * r.hw / 3.5, y + 5); ctx.stroke(); }
    }
    // 合流する川(左か右から)
    [[15, -1], [36, 1], [42, -1]].forEach(function (m) {
      var yy = lmY(m[0]);
      if (yy < -80 || yy > H + 80) return;
      var rr = riverAt(yy);
      var sx = m[1] < 0 ? -20 : W + 20;
      ctx.fillStyle = scene().water;
      ctx.beginPath();
      ctx.moveTo(sx, yy - 70); ctx.lineTo(sx, yy - 30);
      ctx.lineTo(rr.c + m[1] * (rr.hw - 4), yy + 22); ctx.lineTo(rr.c + m[1] * (rr.hw - 4), yy - 22);
      ctx.closePath(); ctx.fill();
    });
    // 大洲城(左の岸)
    var cy = lmY(19);
    if (cy > -90 && cy < H + 60) {
      var cr = riverAt(cy);
      var cx = Math.max(40, cr.c - cr.hw - 44);
      ctx.fillStyle = "#9a8f80"; ctx.fillRect(cx - 30, cy - 4, 60, 22);          // 石垣
      ctx.fillStyle = "#ffffff"; ctx.fillRect(cx - 20, cy - 26, 40, 22);        // 白いかべ
      ctx.fillStyle = "#4a5560";
      ctx.beginPath(); ctx.moveTo(cx - 28, cy - 24); ctx.lineTo(cx + 28, cy - 24); ctx.lineTo(cx + 16, cy - 36); ctx.lineTo(cx - 16, cy - 36); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.fillRect(cx - 12, cy - 50, 24, 14);
      ctx.fillStyle = "#4a5560";
      ctx.beginPath(); ctx.moveTo(cx - 20, cy - 48); ctx.lineTo(cx + 20, cy - 48); ctx.lineTo(cx, cy - 62); ctx.closePath(); ctx.fill();
    }
    // ダム(両岸のコンクリート)
    [44, 62].forEach(function (km) {
      var dy = lmY(km);
      if (dy < -40 || dy > H + 40) return;
      var dr = riverAt(dy);
      ctx.fillStyle = "#c9cdd2";
      ctx.fillRect(0, dy - 14, dr.c - dr.hw + 6, 28);
      ctx.fillRect(dr.c + dr.hw - 6, dy - 14, W, 28);
      ctx.fillStyle = "#aeb3b9";
      ctx.fillRect(0, dy + 8, dr.c - dr.hw + 6, 6);
      ctx.fillRect(dr.c + dr.hw - 6, dy + 8, W, 6);
    });
    // 源流の峠
    var gy = lmY(GOAL);
    if (gy > -100 && gy < H + 20) {
      ctx.fillStyle = "#3d6b35";
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W * 0.3, gy - 70); ctx.lineTo(W * 0.5, gy - 30); ctx.lineTo(W * 0.72, gy - 80); ctx.lineTo(W, gy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#f7d64a";
      ctx.beginPath(); ctx.arc(W * 0.5, gy - 8, 10, 0, 7); ctx.fill();
    }
  }

  function hud() {
    kmEl.textContent = (Math.floor(S.km * 10) / 10).toFixed(1);
    kokeEl.textContent = S.kokeAll;
    secEl.textContent = Math.floor(S.t);
  }

  // ── 札(カード) ─────────────────────────────
  function tpl(name) {
    var t = root.querySelector('template[data-kg-t="' + name + '"]');
    over.innerHTML = "";
    over.appendChild(t.content.cloneNode(true));
    over.hidden = false;
    var go = over.querySelector("[data-kg-go]");
    if (go) setTimeout(function () { go.focus({ preventScroll: true }); }, 30);
    return over;
  }
  function stamps(el) {
    var ul = el.querySelector("[data-kg-stamps]");
    if (!ul) return;
    ul.innerHTML = places.map(function (p) {
      var on = rec.st.indexOf(p.km) >= 0;
      return '<li class="' + (on ? "on" : "") + '">' + p.el.querySelector(".kg-place-s").innerHTML + "</li>";
    }).join("");
  }
  function oniEnd(win) {
    state = "clear";
    keyL = keyR = false; hold = 0; pointerX = null;
    over.hidden = false;
    ONI.show(over, win, startOni, showStart, TEST);
  }
  function startOni() { ONI.begin({ life: ONI_LIFE, all: GOAL }); start(true); }
  function showStart() {
    oni = false; ONI.off();
    state = "start";
    var el = tpl("start");
    ONI.wire(el, startOni, showStart);
    if (rec.sec) {
      var b = el.querySelector("[data-kg-best]");
      b.hidden = false;
      b.querySelector("[data-kg-best-n]").textContent = rec.sec;
    }
    stamps(el);
    el.querySelector("[data-kg-go]").addEventListener("click", start);
  }
  function showPlace(p) {
    state = "card";
    var el = tpl("place");
    oto("heal");
    el.querySelector("[data-kg-place-km]").innerHTML = p.el.querySelector(".kg-place-km").innerHTML;
    el.querySelector("[data-kg-place-t]").innerHTML = p.el.querySelector("b").innerHTML;
    var box = el.querySelector("[data-kg-place-p]");
    p.el.querySelectorAll("p").forEach(function (q) { box.appendChild(q.cloneNode(true)); });
    el.querySelector("[data-kg-go]").addEventListener("click", resume);
  }
  function finish() {   // 源流に着いた。記録は、かかった時間(びょう。みじかいほどよい)
    state = "clear";
    keyL = keyR = false; hold = 0; pointerX = null;
    var sec = Math.max(1, Math.round(S.t));
    var isNew = !rec.sec || sec < rec.sec;
    if (isNew) rec.sec = sec;
    save(rec);
    var el = tpl("clear");
    el.querySelector("[data-kg-sec]").textContent = sec;
    el.querySelector("[data-kg-koke-n]").textContent = S.kokeAll;
    el.querySelector("[data-kg-bump]").textContent = S.bump;
    el.querySelector("[data-kg-zero]").hidden = S.bump > 0;
    el.querySelector("[data-kg-new]").hidden = !isNew;
    stamps(el);
    ONI.wire(el, startOni, showStart);
    el.querySelector("[data-kg-go]").addEventListener("click", start);
    kyoku();
    oto(isNew ? "best" : "end");
    // ランキングの欄(kids-game-rank.js)に知らせる。送るかは、遊んだ人が決める。確かめ用(#tameshi)では知らせない。
    // ボードは前と同じ(1つめの数は「のぼりきった」の 1030、2つめが びょう。びょうの少ない順に並ぶ)
    if (!TEST) {
      document.dispatchEvent(new CustomEvent("kd-game-end", { detail: { board: "nobori", score: GOAL * 10, sub: sec, card: el.querySelector("[data-kg-rank]") || el } }));
    }
  }
  function start(o) {   // o が true のときだけ、おに(ボタンから呼ばれたときは、おした事が入ってくる)
    oni = o === true;
    if (!oni) ONI.off();
    reset();
    hud();
    over.hidden = true;
    state = "play";
    last = 0;
    kyoku("kawa");
    oto("start");
    // 遊ぶ場所が画面からはみ出していたら、一度で動かす(なめらかに動かすと、動いているあいだに指でさわって、であゆが思わぬ方へ行く)
    var r = stage.getBoundingClientRect();
    var h = document.querySelector(".site-header"), top = h ? Math.max(0, h.getBoundingClientRect().bottom) : 0;
    if (r.top < top || r.bottom > window.innerHeight) stage.scrollIntoView({ block: "center", behavior: "auto" });
  }
  function resume() {
    over.hidden = true;
    state = "play";
    last = 0;
    oto("tap");
    // カードを閉じた直後は、目の前に岩があっても よけられない。1.5びょうは ぶつかっても数えない(であゆが点めつする)
    S.inv = Math.max(S.inv, 1.5);
  }

  // ── 時計 ─────────────────────────────────
  var last = 0;
  function frame(ts) {
    if (state === "play") {
      var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
      last = ts;
      step(dt);
    }
    draw();
    requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", function () { last = 0; });

  // ── 動かし方: キー・ボタン・指 ─────────────────
  document.addEventListener("keydown", function (e) {
    if (state === "play") {
      if (e.key === "ArrowLeft" || e.key === "a") { keyL = true; e.preventDefault(); }
      if (e.key === "ArrowRight" || e.key === "d") { keyR = true; e.preventDefault(); }
    }
  });
  document.addEventListener("keyup", function (e) {
    if (e.key === "ArrowLeft" || e.key === "a") keyL = false;
    if (e.key === "ArrowRight" || e.key === "d") keyR = false;
  });
  root.querySelectorAll("[data-kg-dir]").forEach(function (b) {
    var d = parseInt(b.getAttribute("data-kg-dir"), 10);
    function on(e) { e.preventDefault(); hold = d; b.classList.add("on"); }
    function off() { if (hold === d) hold = 0; b.classList.remove("on"); }
    b.addEventListener("pointerdown", on);
    b.addEventListener("pointerup", off);
    b.addEventListener("pointerleave", off);
    b.addEventListener("pointercancel", off);
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  });
  function px(e) {
    var r = canvas.getBoundingClientRect();
    return (e.clientX - r.left) / r.width * W;
  }
  canvas.addEventListener("pointerdown", function (e) {
    if (state !== "play") return;
    pointerX = px(e);
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });
  canvas.addEventListener("pointermove", function (e) { if (pointerX !== null) pointerX = px(e); });
  ["pointerup", "pointercancel"].forEach(function (n) { canvas.addEventListener(n, function () { pointerX = null; }); });

  hud();
  showStart();
  requestAnimationFrame(frame);
})();
