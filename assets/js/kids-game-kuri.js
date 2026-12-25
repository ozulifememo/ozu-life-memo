// こども大洲のゲーム「大洲の栗ひろい」(kids/game/kuri.html)。
// 9つの落ち葉のあいだから、栗とイガが少しのあいだ顔を出す。栗をおすと1こふえ、イガをおすと1こへる。
// 1回は20びょうで2回。1回目(9月の終わり)は栗が少なく、2回目(10月のなかごろ)はたくさん出る。
// 字はすべて HTML の中(template)。JS は数字を入れかえ、絵を出し入れするだけ。
// 記録は、いちばん多い数だけを、この端末の中(localStorage)に残す。どこへも送らない。
(function () {
  var root = document.querySelector(".kg-kuri");
  if (!root) return;
  var KEY = "kd-game-kuri";
  var field = root.querySelector("[data-kkr-field]");
  var over = root.querySelector("[data-kkr-over]");
  var whenEl = root.querySelector("[data-kkr-when]");
  var nEl = root.querySelector("[data-kkr-n]");
  var tEl = root.querySelector("[data-kkr-t]");
  var whenHtml = whenEl.innerHTML; // ふりがな(ruby)ごと写す。textContent だと「9月がつの終おわり」になっていた
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TEST = /[?&#]tameshi\b/.test(location.search + location.hash); // 確かめ用: 1回を4びょうにする
  // 音(曲と こうか音)。音の部品(kids-game-oto.js)が無いときは、何もしない
  function oto(n, a) { if (window.kdOto) window.kdOto.se(n, a); }
  function kyoku(n) { if (window.kdOto) { if (n) window.kdOto.bgm(n); else window.kdOto.stop(); } }
  var ren = 0, sec = 0;   // つづけて ひろった数(音が少しずつ上がる)・のこりの秒(さいごの3秒に「こつ」)

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} }
  var rec = load();

  // 1回目は少なく、2回目はたくさん。every は次に出るまでの間(ミリ秒)、max は同時に出る数、life は出ている長さ
  var ROUNDS = [
    { sec: 20, every: [850, 1250], max: 1, iga: 0.22, life: [1150, 1450] },
    { sec: 20, every: [300, 520], max: 3, iga: 0.3, life: [950, 1250] }
  ];
  // おに: 60びょう通し。20びょうごとに速くなる。栗を取りのがすか、イガをおすと、ハートが1つへる(ハート5つ)。
  // 出ている長さは、いちばん短い所でも 0.68びょう(見てから おすまでの時間は、大人で 0.3〜0.5びょう)
  var ONI = window.kdOni, oni = false, ONI_SEC = 60;
  var ONI_R = [
    { every: [520, 640], max: 3, iga: 0.35, life: [1000, 1150] },
    { every: [400, 500], max: 4, iga: 0.38, life: [800, 930] },
    { every: [320, 400], max: 5, iga: 0.4, life: [680, 800] }
  ];
  function RR() { return oni ? ONI_R[Math.max(0, Math.min(2, Math.floor((ONI_SEC - left / 1000) / 20)))] : ROUNDS[ri]; }
  var KEYS = ["7", "8", "9", "4", "5", "6", "1", "2", "3"]; // 数字キーの並び(テンキーと同じ形)
  var spots = [], ri = 0, got = [0, 0], left = 0, next = 0, last = 0, raf = 0, playing = false;

  function rnd(a) { return a[0] + Math.random() * (a[1] - a[0]); }
  function tpl(name) { return root.querySelector('template[data-kg-t="' + name + '"]').content.cloneNode(true); }

  // 落ち葉を9つ置く
  for (var i = 0; i < 9; i++) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "kkr-spot";
    b.setAttribute("data-k", KEYS[i]);
    b.innerHTML = '<span class="kkr-leaf"></span><span class="kkr-item"></span><span class="kkr-key" aria-hidden="true">' + KEYS[i] + "</span>";
    b.disabled = true;
    (function (j) { b.addEventListener("pointerdown", function (e) { e.preventDefault(); hit(j); }); b.addEventListener("click", function (e) { if (e.detail === 0) hit(j); }); })(i);
    field.appendChild(b);
    spots.push({ el: b, item: b.querySelector(".kkr-item"), what: null, until: 0 });
  }

  function hud() {
    nEl.textContent = got[0] + got[1];
    tEl.textContent = Math.max(0, Math.ceil(left / 1000));
  }

  function show(s, what, now) {
    s.what = what;
    s.until = now + rnd(RR().life);
    s.item.innerHTML = "";
    s.item.appendChild(tpl(what));
    s.el.classList.remove("kkr-got", "kkr-ouch", "kkr-gone");
    s.el.classList.add("kkr-up", "kkr-" + what);
  }
  function hide(s, cls) {
    s.what = null;
    s.el.classList.remove("kkr-up", "kkr-kuri", "kkr-iga");
    if (cls) s.el.classList.add(cls);
    setTimeout(function () { if (!s.what) { s.item.innerHTML = ""; s.el.classList.remove("kkr-got", "kkr-ouch", "kkr-gone"); } }, 320);
  }

  // おした落ち葉の上に「+1」「-1」を少しだけ出す(数字と記号だけ)
  function pop(s, text, ng) {
    var p = document.createElement("span");
    p.className = "kkr-pop" + (ng ? " kkr-pop--ng" : "");
    p.setAttribute("aria-hidden", "true");
    p.textContent = text;
    s.el.appendChild(p);
    setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 650);
  }

  function hit(j) {
    if (!playing) return;
    var s = spots[j];
    if (!s.what) return;
    if (oni) {
      if (s.what === "kuri") { hide(s, "kkr-got"); pop(s, "+1", false); oto("get", Math.min(ren++, 7)); }
      else { hide(s, "kkr-ouch"); oniMiss(); }
      return;
    }
    if (s.what === "kuri") { got[ri]++; hide(s, "kkr-got"); pop(s, "+1", false); oto("get", Math.min(ren++, 7)); }
    else { if (got[ri] > 0) { got[ri]--; pop(s, "-1", true); } hide(s, "kkr-ouch"); ren = 0; oto("ouch"); }
    hud();
  }

  function oniMiss() { ren = 0; oto("ouch"); if (ONI.miss()) oniEnd(false); }
  function oniEnd(win) {
    playing = false;
    cancelAnimationFrame(raf);
    spots.forEach(function (s) { if (s.what) hide(s, "kkr-gone"); s.el.disabled = true; });
    field.hidden = true;
    over.hidden = false;
    over.classList.add("kkr-over--end");
    whenEl.innerHTML = whenHtml;
    ONI.show(over, win, startOni, showStart, TEST);
  }
  function startOni() { oni = true; got = [0, 0]; ri = 0; ONI.begin({ life: 5, all: ONI_SEC }); play(); }

  function tick(now) {
    if (!playing) return;
    var dt = Math.min(100, now - last); // 画面が見えないあいだは止まる(rAF が来ない)。もどっても時間がとばないように
    last = now;
    left -= dt;
    var R = RR();
    spots.forEach(function (s) {
      if (!playing || !s.what || now < s.until) return;
      var lost = oni && s.what === "kuri";
      hide(s, "kkr-gone");
      if (lost) oniMiss();   // おに: 栗を取りのがした
    });
    if (!playing) return;
    next -= dt;
    if (next <= 0 && left > 400) {
      var up = spots.filter(function (s) { return s.what; }).length;
      var free = spots.filter(function (s) { return !s.what && !s.el.classList.contains("kkr-got") && !s.el.classList.contains("kkr-ouch"); });
      if (up < R.max && free.length) show(free[Math.floor(Math.random() * free.length)], Math.random() < R.iga ? "iga" : "kuri", now);
      next = rnd(R.every);
    }
    hud();
    var sc = Math.ceil(left / 1000);
    if (sc !== sec) { sec = sc; if (sc >= 1 && sc <= 3) oto("tick"); }
    if (oni) { ONI.n(Math.min(ONI_SEC, Math.floor(ONI_SEC - left / 1000))); ONI.bar(left / 1000 / ONI_SEC); }
    if (left <= 0) { if (oni) oniEnd(true); else roundEnd(); return; }
    raf = requestAnimationFrame(tick);
  }

  // 札は、盤をかくして、ふつうに並べる(盤の上にかさねると、スマホで「つぎへ」が札の下にかくれていた)
  function showOver(name) {
    over.innerHTML = "";
    over.appendChild(tpl(name));
    over.hidden = false;
    over.classList.add("kkr-over--end");
    field.hidden = true;
    Array.prototype.forEach.call(over.querySelectorAll("[data-kkr-pic]"), function (x) { x.appendChild(tpl(x.getAttribute("data-kkr-pic"))); });
    var go = over.querySelector("[data-kg-go], [data-kkr-next]"); // 次へのボタンに data-kg-go を付けない(ランキングの欄が「もういちど」とまちがえて閉じる)
    if (go) setTimeout(function () { go.focus({ preventScroll: true }); }, 30);
    return over;
  }
  function setWhen(i) {
    var card = root.querySelector('template[data-kg-t="r' + (i + 1) + '"]').content.querySelector(".kg-card-km");
    whenEl.innerHTML = card.innerHTML;
  }

  function showStart() {
    oni = false; ONI.off();
    var o = showOver("start");
    o.querySelector("[data-kg-go]").addEventListener("click", start);
    ONI.wire(o, startOni, showStart);
    if (rec.best) {
      var p = o.querySelector("[data-kkr-best]");
      p.hidden = false;
      p.querySelector("[data-kkr-best-n]").textContent = rec.best;
    }
  }
  function start() {
    oni = false; ONI.off();
    got = [0, 0];
    ri = 0;
    play();
  }
  function play() {
    setWhen(ri);
    left = (oni ? ONI_SEC : TEST ? 4 : ROUNDS[ri].sec) * 1000;
    next = 500;
    spots.forEach(function (s) { s.what = null; s.item.innerHTML = ""; s.el.className = "kkr-spot"; s.el.disabled = false; });
    over.hidden = true;
    over.classList.remove("kkr-over--end");
    field.hidden = false; // 札で下げた盤を、もどす
    hud();
    // 盤がぜんぶ画面に入るように動かす(PC で下の段が画面の外になっていた)
    var r = root.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight - 4) root.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    playing = true;
    ren = 0;
    kyoku("wakuwaku");
    oto("start");
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function roundEnd() {
    playing = false;
    cancelAnimationFrame(raf);
    oto("time");
    spots.forEach(function (s) { if (s.what) hide(s, "kkr-gone"); s.el.disabled = true; });
    left = 0;
    hud();
    var o = showOver("r" + (ri + 1));
    o.querySelector("[data-kkr-got]").textContent = got[ri];
    o.querySelector("[data-kkr-next]").addEventListener("click", function () {
      ri++;
      if (ri < ROUNDS.length) play(); else end();
    });
  }
  function end() {
    var sum = got[0] + got[1];
    var isNew = !TEST && sum > (rec.best || 0);
    if (isNew) { rec.best = sum; save(); }
    kyoku();
    oto(isNew ? "best" : "end");
    var o = showOver("end");
    o.querySelector("[data-kkr-sum]").textContent = sum;
    o.querySelector("[data-kkr-a]").textContent = got[0];
    o.querySelector("[data-kkr-b]").textContent = got[1];
    o.querySelector("[data-kg-new]").hidden = !isNew;
    // 記録に届かなかったら、あと何こかを出す(もう1回やりたくなるように)
    if (!isNew && rec.best && !TEST) { o.querySelector("[data-kkr-ato]").hidden = false; o.querySelector("[data-kkr-ato-n]").textContent = rec.best - sum + 1; }
    o.querySelector("[data-kg-go]").addEventListener("click", start);
    whenEl.innerHTML = whenHtml;
    ONI.wire(o, startOni, showStart);
    // ランキングの欄(kids-game-rank.js)に知らせる。送るかは、遊んだ人が決める。確かめ用(#tameshi)では知らせない
    if (!TEST) document.dispatchEvent(new CustomEvent("kd-game-end", { detail: { board: "kuri", score: sum, card: o.querySelector(".kg-card") || o } }));
  }

  // 数字キー(1〜9)で、その落ち葉をおす
  document.addEventListener("keydown", function (e) {
    if (!playing || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    var t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
    var k = e.key.replace("Numpad", "");
    var j = KEYS.indexOf(k);
    if (j < 0) return;
    e.preventDefault();
    hit(j);
  });

  showStart();
})();
