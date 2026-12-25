// こども大洲のゲームの「おに」(むずかしいの、もう1つ上の段)。どのゲームも同じ部品を使う。
// おには、とちゅうで おしまいになる(ハートが なくなる・時間ぎれ)。ふつうの段の遊び方と記録は、何も変えない。
// おにの記録(かった回数・いちばん すすんだ所)は、この端末の中(localStorage の kd-game-oni)だけに残す。
// ランキングには のせない(ふつうの段の点と まざると、子どもの記録が 上に行けなくなるため)。だから kd-game-end は出さない。
// 字はすべて HTML の中。JS が作る字は、数字と ♥♡ だけ。
(function () {
  "use strict";
  var root = document.querySelector(".kg");
  var hudEl = root && root.querySelector("[data-oni-hud]");
  if (!hudEl) return;
  var KEY = "kd-game-oni", NAME = hudEl.getAttribute("data-oni-hud");
  var nEl = hudEl.querySelector("[data-oni-n]"), allEl = hudEl.querySelector("[data-oni-all]");
  var lifeEl = hudEl.querySelector("[data-oni-life]"), barEl = hudEl.querySelector("[data-oni-bar]");
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function mine() { var r = load()[NAME]; return r && typeof r === "object" ? r : { w: 0, b: 0 }; }
  var O = { on: false }, life = 0, max = 0, all = 0, n = 0, clk = null, raf = 0;

  function hearts() {
    lifeEl.hidden = !max;
    lifeEl.textContent = max ? new Array(life + 1).join("♥") + new Array(max - life + 1).join("♡") : "";
    lifeEl.setAttribute("aria-label", "ハート " + life);
  }
  function resized() { window.dispatchEvent(new Event("resize")); }   // 遊ぶ場所の高さが変わるので、PC の大きさを合わせなおす

  // おにを始める。o.life=ハートの数(0 なら ハートなし)・o.all=ゴールの数
  O.begin = function (o) {
    O.stop();
    O.on = true; max = life = o.life || 0; all = o.all; n = 0;
    root.classList.add("kg-oni-on");
    hudEl.hidden = false;
    allEl.textContent = all; nEl.textContent = 0;
    hearts(); O.bar(null); resized();
  };
  // ふつうの遊びに もどる(おにの表示を消す)
  O.off = function () {
    O.stop();
    if (!O.on) return;
    O.on = false; root.classList.remove("kg-oni-on"); hudEl.hidden = true; resized();
  };
  O.n = function (v) { n = v; nEl.textContent = v; };
  O.life = function () { return life; };
  // ハートを1つへらす。なくなったら true
  O.miss = function () {
    if (life > 0) life--;
    hearts();
    lifeEl.classList.remove("ng"); void lifeEl.offsetWidth; lifeEl.classList.add("ng");
    return life <= 0;
  };
  // のこり時間の線(0〜1。null で消す)
  O.bar = function (f) {
    barEl.parentNode.hidden = f === null;
    if (f !== null) { barEl.style.transform = "scaleX(" + Math.max(0, Math.min(1, f)).toFixed(4) + ")"; barEl.classList.toggle("low", f < 0.3); }
  };
  // 時計。sec びょうで fn をよぶ。画面が見えないあいだは止まる(もどっても、時間がとばない)
  O.clock = function (sec, fn) {
    O.stop();
    var c = clk = { left: sec, sec: sec, last: performance.now() };
    O.bar(1);
    (function tick() {
      if (clk !== c) return;
      var t = performance.now();
      c.left -= Math.min(0.25, (t - c.last) / 1000); c.last = t;
      O.bar(c.left / c.sec);
      if (c.left <= 0) { clk = null; fn(); return; }
      raf = requestAnimationFrame(tick);
    })();
  };
  O.stop = function () { clk = null; cancelAnimationFrame(raf); };
  O.left = function () { return clk ? clk.left : 0; };

  // おわりの札(win=かったか)。記録もここで残す。test のときは残さない
  O.card = function (win, test) {
    O.stop(); O.bar(null);
    var d = load(), r = mine(), was = r.b || 0;
    if (win) { r.w = (r.w || 0) + 1; n = all; O.n(all); }
    if (n > was) r.b = n;
    if (!test) { d[NAME] = r; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
    var w = document.createElement("div");
    w.appendChild(root.querySelector('template[data-oni-t="' + (win ? "ok" : "ng") + '"]').content.cloneNode(true));
    var c = w.querySelector(".kg-card");
    function put(s, v) { var e = c.querySelector(s); if (e) e.textContent = v; }
    put("[data-oni-cn]", n); put("[data-oni-ca]", all); put("[data-oni-cw]", r.w || 0); put("[data-oni-cb]", r.b || 0);
    if (window.kdOto) { window.kdOto.stop(); window.kdOto.se(win ? "best" : "end"); }
    return c;
  };
  // 札の中の「おに」と「ふつうに あそぶ」のボタンを つなぐ。いままでの おにの記録も入れる
  O.wire = function (el, go, back) {
    var r = mine();
    Array.prototype.forEach.call(el.querySelectorAll("[data-kg-oni]"), function (b) { b.addEventListener("click", go); });
    Array.prototype.forEach.call(el.querySelectorAll("[data-oni-back]"), function (b) { b.addEventListener("click", back); });
    Array.prototype.forEach.call(el.querySelectorAll("[data-oni-rec]"), function (p) {
      p.hidden = !(r.w || r.b);
      p.querySelector("[data-oni-w]").textContent = r.w || 0;
      p.querySelector("[data-oni-b]").textContent = r.b || 0;
    });
  };
  // 札を箱に入れて、つなぐ
  O.show = function (box, win, go, back, test) {
    box.innerHTML = "";
    var c = O.card(win, test);
    box.appendChild(c);
    O.wire(c, go, back);
    var b = c.querySelector("[data-kg-oni]");
    setTimeout(function () { b.focus({ preventScroll: true }); }, 30);
    return c;
  };
  window.kdOni = O;
})();
