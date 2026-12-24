/* こども大洲のゲーム: スマホとPCで、それぞれ遊びやすくする(どのゲームのページでも同じ)。
   1. PC の広い画面では、遊ぶ場所(.kg)を画面の高さに合わせて大きくする(遊ぶ場所で一度押してから)。指でさわる画面と、幅のせまい画面では何もしない
      ・大きさは transform: scale で変える。CSS の zoom は、古い Safari で getBoundingClientRect が大きくする前の値を返し、
        星つなぎ・まちがいさがし・川のぼりの「おした所」がずれる。scale なら、どのブラウザでも見たままの位置が返る
      ・ゲームごとの「遊んでいるときの .kg の高さ」(大きくする前・ふつうの字の大きさ)は、CSS の --kg-ph に書く(px の数だけ)
        遊んでいるときに、頭の帯の下から画面の下までに入りきる大きさにする。はじめの札や終わりの札は、はみ出してもよい
      ・scale は下の場所をあけないので、ふえた高さの分だけ下の余白(margin-bottom)を足す
   2. キーボードで遊ぶとき、押したボタンが消えたり押せなくなったりして、フォーカスの行き先がなくなったら、
      つぎに押すボタン(札の「つぎへ」など → 矢印で動く組のいまの1つ → 遊ぶ場所の最初のボタン)へ移す。
      Tab を何十回も押して、遊ぶ場所までもどらなくてよいように。ほかの所をクリックして外へ出たときは、何もしない */
(function () {
  "use strict";
  var g = document.querySelector(".kg");
  if (!g) return;

  // ── 1. PC の広い画面で大きくする ──
  // 大きくするのは、遊ぶ場所で一度おしてから(「はじめる」など)。読みこんだときに大きくすると、題と説明の下で
  // はじめの札が画面の下に押し出され、「はじめる」を押す前に画面を動かさないといけなかった
  var s = 1, on = false;
  window.kdGameScale = function () { return s; };
  // 音のボタン(.kg-oto)は、点数の帯の上に出ている。出ている高さ(大きくする前の px)と、そのぶん上にあける量
  var oto = g.querySelector(".kg-oto");
  function ear() {
    if (!oto || !oto.getClientRects().length) return 0;
    return Math.max(0, (g.getBoundingClientRect().top - oto.getBoundingClientRect().top) / s);
  }
  function lift() { return Math.max(0, ear() * s - 14); }
  var mq = window.matchMedia ? window.matchMedia("(min-width: 1000px) and (min-height: 560px) and (hover: hover) and (pointer: fine)") : null;
  function want() {
    if (!on || !mq || !mq.matches) return 1;
    var ph = parseFloat(getComputedStyle(g).getPropertyValue("--kg-ph")) || 0;
    if (!ph) return 1;
    if (document.documentElement.classList.contains("kd-big")) ph *= 1.12;   // 「字を大きく」のとき
    var e = ear();                                                           // 音のボタンも画面に入るように(出ている分を足す)
    // 頭の帯(site-chrome.js があとで作る)の高さ。まだ無いときは、CSS の --header-h(帯の高さ)を使う
    var h = document.querySelector(".site-header");
    var top = h ? h.offsetHeight : parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 76;
    // 音のボタンがあるときは、ボタンの上を頭の帯のすぐ下(6px)まで寄せるので、あけておく量は 10px(下 4px + 上 6px)
    var byH = (window.innerHeight - top - (e ? 10 : 24)) / (ph + e);
    // 横は、遊ぶ場所のまん中から、画面の左右の端(24px あける)までに入る大きさ。本文の列より広くなってもよい
    var r = g.getBoundingClientRect(), cx = r.left + r.width / 2;
    var half = Math.min(cx, window.innerWidth - cx) - 24;
    var byW = 2 * half / Math.max(1, g.offsetWidth);
    var z = Math.min(1.8, byH, byW);
    if (z >= 1.04) return Math.floor(z * 20) / 20;   // 0.05 きざみ
    if (z >= 1) return 1;                             // ほとんど変わらないときは、そのまま
    return Math.max(0.85, Math.floor(z * 100) / 100); // 画面が低くて入りきらないときだけ、少し小さく(0.85 まで)
  }
  function room() {   // ふえた高さの分だけ、下をあける
    g.style.marginBottom = "";
    if (s === 1) return;
    var mb = parseFloat(getComputedStyle(g).marginBottom) || 0;
    g.style.marginBottom = Math.round(g.offsetHeight * (s - 1) + mb) + "px";
  }
  function fit() {
    var z = want();
    if (z !== s) {
      s = z;
      if (s === 1) { g.style.transform = ""; g.style.transformOrigin = ""; g.classList.remove("kg-fit"); }
      else { g.style.transformOrigin = "50% 0"; g.style.transform = "scale(" + s + ")"; g.classList.add("kg-fit"); }
    }
    room();
  }
  fit();
  window.addEventListener("load", fit);   // 頭の帯ができて、字が読みこまれたあとに、もう一度
  // はじめて押したら大きくして、遊ぶ場所がまるごと画面に入るように一度で動かす(上は頭の帯の下まで)
  g.addEventListener("click", function (e) {
    if (on || (oto && oto.contains(e.target))) return;   // 音のボタンだけを押したときは、まだ大きくしない
    on = true;
    fit();
    if (s === 1) return;
    requestAnimationFrame(function () {
      var spt = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      var r = g.getBoundingClientRect(), up = lift(), dy = r.bottom - (window.innerHeight - 10);
      dy = dy > 0 ? Math.min(dy, r.top - spt - 4 - up) : Math.min(0, r.top - spt - 4 - up);
      if (Math.abs(dy) < 2) return;
      var de = document.documentElement, sb = de.style.scrollBehavior;
      de.style.scrollBehavior = "auto";
      window.scrollTo(0, window.scrollY + dy);
      de.style.scrollBehavior = sb;
    });
  });
  var t = 0;
  window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(fit, 120); });
  if (mq && mq.addEventListener) mq.addEventListener("change", fit);
  if (window.ResizeObserver) new ResizeObserver(room).observe(g);
  new MutationObserver(fit).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  // ── 3. 指でさわる画面では、遊ぶ場所を画面の下へそろえる(親指が届くように) ──
  // どのゲームも、はじめるときや、つぎの問いのときに root.scrollIntoView({ block: "start" }) で遊ぶ場所へ動かす。
  // 指の画面では、その動かし方の前に、遊ぶ場所の下が画面の下(すこし上)にくるよう scroll-margin-top を決めなおす。
  // 遊ぶ場所が画面より高いときは、これまでどおり上をそろえる(4px)。「のびたら見える所まで動かす」は、PC でも同じ
  var touch = window.matchMedia ? window.matchMedia("(pointer: coarse)") : null;
  function margin() {
    if (!touch || !touch.matches || s !== 1) {
      // PC: 遊ぶ場所の上をそろえるとき、音のボタンが頭の帯の下に隠れないだけ、下げる
      var up = oto ? lift() : 0;
      g.style.scrollMarginTop = up ? Math.round(up + 4) + "px" : "";
      return;
    }
    var spt = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    var m = window.innerHeight - 10 - g.offsetHeight - spt;
    g.style.scrollMarginTop = Math.max(4, Math.round(m)) + "px";
  }
  var own = g.scrollIntoView;
  var called = 0, other = 0;
  g.scrollIntoView = function (o) { called = Date.now(); margin(); return own.call(this, o); };
  // ゲームが自分で画面を動かしたとき(「つぎへ」を見せる scrollBy など)も、しるしをつける。
  // そのときは、下の「のびたら動かす」をしない(打ち消したり、あとから少しだけ動かして、押す所がずれたりしないように)
  var by = window.scrollBy, eiv = Element.prototype.scrollIntoView;
  window.scrollBy = function () { other = Date.now(); return by.apply(window, arguments); };
  Element.prototype.scrollIntoView = function () { if (this !== g && g.contains(this)) other = Date.now(); return eiv.apply(this, arguments); };
  // 遊ぶあいだに、知らせや札が出て遊ぶ場所が伸びたら、のびた所が画面に入るように上へ動かす(押すボタンや知らせが画面の下へ消えないように)。
  // ちぢんだら、下が画面の下にそろっていたときだけ、そろえなおす。上は頭の帯の下より上へは出さない。
  // 上が帯に隠れているとき(子どもが自分で下の字やランキングを見に行ったとき)は、動かさない
  // 遊ぶ場所を一度も おしていない(キーも使っていない)あいだは、動かさない。ページを読みこむ途中にも、字や絵があとから入って高さが変わる。
  // そこで動かすと、開いたとたんに、題と説明をとばして遊ぶ場所まで動いてしまう(Safari で、読みこむたびに起きていた)
  var played = false;
  function play1(e) { if (!(oto && oto.contains(e.target))) played = true; }
  ["pointerdown", "keydown", "click"].forEach(function (n) { g.addEventListener(n, play1, true); });
  var oldH = g.offsetHeight, later = 0;
  function follow(was) {
    var h = g.offsetHeight, thumb = touch && touch.matches && s === 1;   // PC でも、のびたときは見える所まで動かす(大きくしたので、下が画面にかかりやすい)
    var spt = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    var r = g.getBoundingClientRect(), line = window.innerHeight - 10;
    if (r.top < spt - 4) return;
    var dy = r.bottom - line;                                 // + なら下がはみ出している
    if (dy > 0) dy = Math.min(dy, Math.max(0, r.top - spt - 4 - (thumb ? 0 : lift())));   // 上が帯の下に隠れるほどは動かさない
    else if (!thumb || !(was > h && Math.abs(r.top + was - line) <= 40)) return;   // 指の画面で、ちぢんで、前は下がそろっていたときだけ上へもどす
    if (Math.abs(dy) < 2) return;
    // 一度で動かす(なめらかに動かすと、動いているあいだにおした所がずれる。えあわせで分かったこと)
    var de = document.documentElement, sb = de.style.scrollBehavior;
    de.style.scrollBehavior = "auto";
    by.call(window, 0, dy);
    de.style.scrollBehavior = sb;
  }
  if (window.ResizeObserver) new ResizeObserver(function () {
    var h = g.offsetHeight, was = oldH;
    oldH = h;
    if (h === was || !played) return;
    var now = Date.now();
    clearTimeout(later);
    if (now - other < 700) return;                            // ゲームが自分で見せる所まで動かした
    var w = called + 700 - now;                               // 遊ぶ場所へ動かしたすぐあとは、動き終わってから見る
    if (w > 0) later = setTimeout(function () { if (other <= now) follow(0); }, w);
    else follow(was);
  }).observe(g);

  // ── 2. フォーカスの行き先がなくなったら、つぎに押すボタンへ ──
  var last = null, wait = false;
  function usable(el) {
    if (!el || !el.isConnected || el.disabled || !g.contains(el)) return false;
    if (!el.getClientRects().length || el.closest("[hidden], [inert], [aria-hidden='true']")) return false;
    return getComputedStyle(el).visibility !== "hidden";
  }
  function pick() {
    var skip = ".kg-pad, .kg-rank, .kd-tools, .kg-pool, .kg-oto";
    var a = g.querySelectorAll(".kq-next, [data-kg-go], [data-kg-focus]");
    for (var i = 0; i < a.length; i++) if (usable(a[i]) && !a[i].closest(skip)) return a[i];
    a = g.querySelectorAll("[tabindex='0']");
    for (i = 0; i < a.length; i++) if (usable(a[i]) && !a[i].closest(skip)) return a[i];
    a = g.querySelectorAll("button");
    for (i = 0; i < a.length; i++) if (usable(a[i]) && !a[i].closest(skip)) return a[i];
    return null;
  }
  function check() {
    if (!wait && !last) return;
    var ae = document.activeElement;
    if (ae && ae !== document.body && ae !== document.documentElement) { if (g.contains(ae) && usable(ae)) wait = false; return; }
    if (!wait) { if (usable(last)) { last = null; return; } wait = true; }   // まだ押せる物から外へ出た = 自分で外へ出た
    var p = pick();
    if (p) { wait = false; p.focus({ preventScroll: true }); }
  }
  document.addEventListener("focusin", function (e) { last = g.contains(e.target) ? e.target : null; if (!last) wait = false; });
  document.addEventListener("pointerdown", function (e) { if (!g.contains(e.target)) { last = null; wait = false; } }, true);
  new MutationObserver(function () { setTimeout(check, 0); }).observe(g, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "disabled", "class", "style", "tabindex"] });
})();
