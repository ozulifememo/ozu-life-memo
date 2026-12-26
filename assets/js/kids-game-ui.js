/* こども大洲のゲーム: スマホとPCで、それぞれ遊びやすくする(どのゲームのページでも同じ)。
   1. PC の広い画面では、遊ぶ場所(.kg)を画面の高さに合わせて大きくする(遊ぶ場所で一度押してから)。指でさわる画面と、幅のせまい画面では何もしない
      ・大きさは transform: scale で変える。CSS の zoom は、古い Safari で getBoundingClientRect が大きくする前の値を返し、
        星つなぎ・まちがいさがし・川のぼりの「おした所」がずれる。scale なら、どのブラウザでも見たままの位置が返る
      ・ゲームごとの「遊んでいるときの .kg の高さ」(大きくする前・ふつうの字の大きさ)は、CSS の --kg-ph に書く(px の数だけ)
        遊んでいるときに、頭の帯の下から画面の下までに入りきる大きさにする。はじめの札や終わりの札は、はみ出してもよい
      ・scale は下の場所をあけないので、ふえた高さの分だけ下の余白(margin-bottom)を足す
   2. キーボードで遊ぶとき、押したボタンが消えたり押せなくなったりして、フォーカスの行き先がなくなったら、
      つぎに押すボタン(札の「つぎへ」など → 矢印で動く組のいまの1つ → 遊ぶ場所の最初のボタン)へ移す。
      Tab を何十回も押して、遊ぶ場所までもどらなくてよいように。ほかの所をクリックして外へ出たときは、何もしない
   3. 指でさわる画面では、遊ぶ場所の下を画面の下へそろえる(下の 3. の節)
   4. 全画面(ぜんがめん)のボタン。点数の帯の右上に、この台本が1つ作る(ページの HTML には書かない)。
      おすと、頭の帯・題・説明・下の字をかくして、遊ぶ場所だけを画面いっぱいにする(下の 4. の節) */
(function () {
  "use strict";
  var g = document.querySelector(".kg");
  if (!g) return;

  // ── 1. PC の広い画面で大きくする ──
  // 大きくするのは、遊ぶ場所で一度おしてから(「はじめる」など)。読みこんだときに大きくすると、題と説明の下で
  // はじめの札が画面の下に押し出され、「はじめる」を押す前に画面を動かさないといけなかった
  var s = 1, on = false;
  var zen = false, zb = null, zH = -1;   // 4. 全画面のあいだは zen。zb は、そのボタン(下の 4. の節で作る)。zH は、さいごに合わせたときの遊ぶ場所の高さ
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
    if (zen) return zenWant();   // 全画面のあいだの大きさは、4. の節が決める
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
    var z = want(), was = s;
    if (z !== s) {
      s = z;
      if (s === 1) { g.style.transform = ""; g.style.transformOrigin = ""; g.classList.remove("kg-fit"); }
      else { g.style.transformOrigin = "50% 0"; g.style.transform = "scale(" + s + ")"; g.classList.add("kg-fit"); }
    }
    room();
    if (zen) { zenPlace(); if (s !== was) zenTop(); zH = g.offsetHeight; }   // 大きさが変わったら、いちばん上(点数の帯とボタンが見える所)から
  }
  // 全画面のあいだ: 遊ぶ場所の中身が変わって高さが変わったら、つぎの描き直しを待たずに、すぐ合わせる(下の 2. の見張りから呼ぶ)。
  // ゲームは、答えや「つぎへ」を出したすぐあと(つぎの描き直しの前)に、ボタンが見える所まで画面を動かす。
  // そのときに、まだ「まるごと入っている形(画面を動かせない)」のままだと、動かせずに、ボタンが画面の下に残ってしまう
  function zenSoon() { if (zen && g.offsetHeight !== zH) fit(); }
  fit();
  window.addEventListener("load", fit);   // 頭の帯ができて、字が読みこまれたあとに、もう一度
  // はじめて押したら大きくして、遊ぶ場所がまるごと画面に入るように一度で動かす(上は頭の帯の下まで)
  g.addEventListener("click", function (e) {
    if (on || (oto && oto.contains(e.target))) return;   // 音のボタンだけを押したときは、まだ大きくしない
    on = true;
    fit();
    if (s === 1 || zen) return;   // 全画面のあいだは、いつも画面に入っている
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
  window.addEventListener("resize", function () {
    if (zen) fit();   // 全画面に入った・出た・向きを変えたときは、待たずに合わせる
    clearTimeout(t);
    t = setTimeout(function () { fit(); if (!zen && Date.now() < zAgain) zenBack(); }, 120);
  });
  if (mq && mq.addEventListener) mq.addEventListener("change", fit);
  if (window.ResizeObserver) new ResizeObserver(function () { if (zen) fit(); else room(); }).observe(g);
  new MutationObserver(fit).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  // ── 3. 指でさわる画面では、遊ぶ場所を画面の下へそろえる(親指が届くように) ──
  // どのゲームも、はじめるときや、つぎの問いのときに root.scrollIntoView({ block: "start" }) で遊ぶ場所へ動かす。
  // 指の画面では、その動かし方の前に、遊ぶ場所の下が画面の下(すこし上)にくるよう scroll-margin-top を決めなおす。
  // 遊ぶ場所が画面より高いときは、これまでどおり上をそろえる(4px)。「のびたら見える所まで動かす」は、PC でも同じ
  var touch = window.matchMedia ? window.matchMedia("(pointer: coarse)") : null;
  function margin() {
    // 全画面のあいだ(4. の節)は、音と全画面のボタンが画面の上へ消えない所まで(画面を動かせるのは、札が高くて入りきらないときだけ)
    if (zen) { g.style.scrollMarginTop = Math.round(ear() * s + ZT) + "px"; return; }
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
  function play1(e) { if (!(oto && oto.contains(e.target)) && !(zb && zb.contains(e.target))) played = true; }
  ["pointerdown", "keydown", "click"].forEach(function (n) { g.addEventListener(n, play1, true); });
  var oldH = g.offsetHeight, later = 0;
  function follow(was) {
    if (zen) return;   // 全画面のあいだの場所は、4. の節が決める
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
    var skip = ".kg-pad, .kg-rank, .kd-tools, .kg-pool, .kg-oto, .kg-zen-b";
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
  new MutationObserver(function () { zenSoon(); setTimeout(check, 0); }).observe(g, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "disabled", "class", "style", "tabindex"] });

  // ── 4. 全画面(ぜんがめん) ──
  // 点数の帯の右上(音のボタンの右)に、ボタンを1つ作る。おすと、頭の帯・題・説明・下の字をかくして、遊ぶ場所だけを画面いっぱいにする。
  // もう一度おす・Esc・端末の「もどる」で、もとにもどる。見た目は kids-game.css の終わりの節(html.kg-zen)
  // ・ブラウザの全画面(Fullscreen API)が使えるときは、ページ全体(html)を全画面にする。遊ぶ場所だけを全画面にすると、
  //   ブラウザが幅と高さを画面いっぱいに引きのばし、transform も消すので、ゲームの形がくずれる
  // ・使えないとき(iPhone の Safari)は、同じ形(頭の帯などをかくして、見えている所いっぱい)だけにする。
  //   端末の「もどる」でゲームのページから出てしまわないように、履歴を1つ足しておく(もどると、全画面だけが終わる)
  // ・大きさ: 遊ぶ場所がまるごと画面に入る倍率(ZMIN〜ZCAP)。遊んでいるあいだに大きさが変わらないように、
  //   札(.kg-card)が出ていないときの いちばん高い高さ(PC のならびでは --kg-ph も)に合わせる。
  //   札が出ていて、それより高いあいだだけ、札がまるごと入る大きさまで小さくする(札が消えたら、もどす)。
  //   ただし ZCARD より小さくは しない(字とボタンが小さくなりすぎる)。そこまで小さくしないと入らない札
  //   (終わりの札に、ランキングの欄が付いたときなど)は、もとの大きさ(1倍)で出して、画面を動かして読む
  //   スマホを たてに持っているときは、遊んでいるあいだも、ZTHUMB より小さくは しない。そこまで小さくしないと入らない
  //   遊ぶ場所(話がいくつも並ぶ すごろく など)は、ふつうの画面と同じ大きさで出す(はみ出した所は、画面を動かして見る)。
  //   ZCARD より下にしてあるのは、川のぼりのように、動かしながら遊べないゲームを、小さい画面でも まるごと入れるため
  // ・場所: スマホ(指でさわる・幅 600px より せまい)は、遊ぶ場所の下を画面の下へそろえる(3. と同じ。親指が届く)。ほかは、まん中
  var hud = g.querySelector(".kg-hud"), main = g.parentNode, root = document.documentElement;
  var ZCAP = 2.4, ZMIN = 0.5, ZCARD = 0.8, ZTHUMB = 0.7, ZT = 8, ZB = 12;   // 倍率の上と下・札で小さくする下の限り・スマホ(たて)で小さくする下の限り・画面の上と下にあける px
  var zNative = false, zHist = false, zSkip = 0, zMax = 0, zW = 0, zAgain = 0, zKbH = 0, zKbW = 0, zSmall = false, zLong = false;
  function zenThumb() { return !!(touch && touch.matches) && window.innerWidth < 600; }   // スマホを たてに持っている
  // 札は、遊ぶ場所の高さが変わったあとで、おくれて消えることがある(消えるまでの数十ミリ秒は、まだ出ている)。
  // 高さの見張り(1. の ResizeObserver)だけでは、消えたことに気づけないので、札そのものの大きさも見張る
  var zRO = window.ResizeObserver ? new ResizeObserver(function () { if (zen) fit(); }) : null;
  function cardOn() {
    var c = g.querySelectorAll(".kg-card"), any = false;
    for (var i = 0; i < c.length; i++) {
      if (zRO && !c[i].kgZen) { c[i].kgZen = 1; zRO.observe(c[i]); }
      if (c[i].getClientRects().length) any = true;
    }
    return any;
  }
  // 文字を打つ欄(ランキングのニックネーム)にいるあいだは、欄に入ったときの画面の高さで考える。
  // 画面のキーボードが出ると、画面の高さを低く返す端末がある。それに合わせると、打っている欄ごと小さくなってしまう
  function zenText(el) { return !!el && g.contains(el) && (el.tagName === "INPUT" || el.tagName === "TEXTAREA"); }
  function zenVh() {
    var vh = window.innerHeight;
    if (zKbH && window.innerWidth === zKbW && zenText(document.activeElement)) return Math.max(zKbH, vh);
    zKbH = 0;
    return vh;
  }
  function zenWant() {
    var w = g.offsetWidth, h = g.offsetHeight, e = ear();
    var card = cardOn();
    if (w !== zW) { zW = w; zMax = 0; }   // 幅が変わった(向きを変えた・全画面に入った)ら、高さをおぼえ直す
    if (!card) zMax = Math.max(zMax, h);
    var ph = 0;
    if (mq && mq.matches) {   // PC のならびのときだけ、測ってある高さ(--kg-ph)が合う
      ph = parseFloat(getComputedStyle(g).getPropertyValue("--kg-ph")) || 0;
      if (root.classList.contains("kd-big")) ph *= 1.12;
    }
    var cs = getComputedStyle(main);
    var bw = main.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    var bh = zenVh() - ZT - ZB;
    var hp = Math.max(zMax, ph);   // 遊んでいるときの高さ(まだ分からないあいだは 0)
    var z = Math.min(ZCAP, bw / Math.max(1, w));
    if (hp) z = Math.min(z, bh / (hp + e));
    z = Math.max(ZMIN, z);
    // スマホを たてに持っているとき: ZTHUMB より小さくしないと入らないなら、小さくしない。
    // 画面の高さが少し変わるたびに行ったり来たりしないように、もどすのは 1割 ゆとりが出来てから
    var tall = !!hp && zenThumb() && z < (zLong ? ZTHUMB * 1.1 : ZTHUMB);
    if (tall) z = 1;
    zLong = tall;
    var small = false;
    if (card && h > hp) {   // 札が、遊んでいるときより高い
      var zc = bh / (h + e);   // 札がまるごと入る倍率
      // 入らない札は、もとの大きさで(読む所なので、遊ぶ場所が小さい画面でも小さくしない)。
      // 札に合わせて小さくしているあいだは、札が少し伸びても(知らせが1〜2行出たとき)、そのまま合わせる
      if (zc < z) { small = zc >= (zSmall ? ZCARD * 0.9 : ZCARD); z = small ? zc : 1; }
    }
    zSmall = small;
    z = Math.floor(z * 100) / 100;
    if (z > s && z < s * 1.03) return s;   // 少しだけ大きくできるときは、そのまま(こまかく伸びちぢみさせない)
    return z;
  }
  function zenPlace() {
    var e = ear(), vis = (g.offsetHeight + e) * s, vh = zenVh();
    var low = vh - ZB - vis;   // 下をそろえたときの、上のあき
    var top = Math.max(ZT, Math.round(zenThumb() ? low : Math.min(low, (vh - vis) / 2)));
    var pt = Math.round(top + e * s) + "px";
    if (main.style.paddingTop !== pt) main.style.paddingTop = pt;
    var ok = top + vis + ZB <= vh + 1;   // まるごと入っている(画面を動かさなくてよい)
    // 入っているあいだは、main をちょうど画面の高さにして、はみ出しを切る(下の余白の分だけ、数 px 動かせてしまうのを止める)
    var mh = ok ? vh + "px" : "";
    if (main.style.height !== mh) main.style.height = mh;
    if (root.classList.contains("kg-zen-fit") !== ok) root.classList.toggle("kg-zen-fit", ok);
    // スマホを横に持っていて、遊ぶ場所が小さくなったときは、左のあきに「たてに持つと大きくなる」と出す
    var side = (window.innerWidth - g.offsetWidth * s) / 2;
    var tate = !!(touch && touch.matches) && window.innerWidth > vh && s < 0.75 && side >= 150;
    if (root.classList.contains("kg-zen-tate") !== tate) root.classList.toggle("kg-zen-tate", tate);
  }
  function fsNow() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function fsOut() {
    var out = document.exitFullscreen || document.webkitExitFullscreen;
    try { var p = out && out.call(document); if (p && p.then) p.then(null, function () {}); } catch (err) {}
  }
  function zenBack() { g.scrollIntoView({ block: "start" }); }   // もとの画面で、遊ぶ場所が見える所へ
  function zenTop() {   // いちばん上へ、一度で動かす
    if (!window.scrollY) return;
    var sb = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    root.style.scrollBehavior = sb;
  }
  function zenStay() {   // ブラウザの全画面が使えなかった: 「もどる」でもどれるように、履歴を1つ足す
    if (!zen || zNative || zHist) return;
    try { history.pushState({ kgZen: 1 }, ""); zHist = true; } catch (err) {}
  }
  // 全画面に入った・出たことを、ゲームの台本へ知らせる(大洲ことばタイピングは、Esc で出たときに ひとやすみにする)
  function zenTell(on, how) {
    try { document.dispatchEvent(new CustomEvent("kd-game-zen", { detail: { on: on, how: how || "" } })); } catch (err) {}
  }
  function zenOn() {
    if (zen) return;
    zen = true; zNative = false; zHist = false; zMax = 0; zW = 0; zSmall = false; zLong = false; zKbH = 0;
    root.classList.add("kg-zen");
    fit();
    zenTop();
    var req = root.requestFullscreen || root.webkitRequestFullscreen;
    if (req && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
      try { var p = req.call(root, { navigationUI: "hide" }); if (p && p.then) p.then(null, zenStay); } catch (err) { zenStay(); }
    } else zenStay();
    zenTell(true);
  }
  function zenOff(how) {   // how: "fs" = ブラウザが全画面を終えた(Esc など) / "esc" = Esc(ブラウザの全画面でないとき) / "pop" = 端末の「もどる」 / なし = ボタン
    if (!zen) return;
    zen = false;
    root.classList.remove("kg-zen");
    root.classList.remove("kg-zen-fit");
    root.classList.remove("kg-zen-tate");
    main.style.paddingTop = "";
    main.style.height = "";
    if (how !== "fs" && fsNow()) fsOut();
    zNative = false;
    if (zHist) { zHist = false; if (how !== "pop") { zSkip++; try { history.back(); } catch (err) { zSkip--; } } }
    on = true;   // もどったあとの PC は、押したあとと同じ大きさで
    fit();
    zenBack();
    // ブラウザが全画面を終えるときに、画面の大きさと、動かした場所を自分でもどすことがある(Safari は、入る前の場所へもどす)。
    // 終わったあと(resize・fullscreenchange・少し待ったあと)に、もう一度そろえる
    zAgain = Date.now() + 800;
    setTimeout(zenAgain, 300);
    zenTell(false, how);
  }
  function zenAgain() { if (!zen && Date.now() < zAgain + 100) zenBack(); }
  function fsChange() {
    if (fsNow()) { if (zen) zNative = true; else if (fsNow() === root) fsOut(); }   // もどしたあとに全画面が始まったら、終える
    else if (zen && zNative) zenOff("fs");
    else zenAgain();
    if (zen) fit();
  }
  // 見た目のファイル(kids-game.css)が古いまま端末に残っているあいだは、付けない(--kg-zen は、新しい見た目のファイルに書いてある印)
  if (hud && main && parseFloat(getComputedStyle(g).getPropertyValue("--kg-zen"))) {
    zb = document.createElement("button");
    zb.type = "button";
    zb.className = "kg-zen-b";
    zb.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
      '<path class="kg-zen-on" d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><path class="kg-zen-off" d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>' +
      '<span class="kg-zen-on">ぜんがめん</span><span class="kg-zen-off">もどす</span>';
    // 大洲ことばタイピングの「スマホの打ち方」(遊ぶ場所に ty-fl が付いているあいだ)は、ボタンを出さない。
    // 画面のキーボードが出ているあいだ、遊ぶ場所を「見えている所」の上へ動かして置く作りで、全画面の置き方(画面の高さに合わせて止める)とぶつかる。
    // 打ち方を切りかえたら、その場で出し入れする。全画面のあいだに「スマホの打ち方」へ変えたら、全画面を終える
    var zenShow = function () {
      var can = !g.classList.contains("ty-fl");
      if (can === (zb.parentNode === hud)) return;
      if (can) hud.appendChild(zb); else { if (zen) zenOff(); hud.removeChild(zb); }
      hud.classList.toggle("kg-hud--zen", can);
    };
    zenShow();
    new MutationObserver(zenShow).observe(g, { attributes: true, attributeFilter: ["class"] });
    var zh = document.createElement("p");   // 横に持ったときの案内(全画面のあいだだけ。出すかは zenPlace が決める)
    zh.className = "kg-zen-hint";
    zh.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="8" y="3" width="8" height="14" rx="1.6"/><path d="M4 15a8 8 0 0 0 7 6M11 21l-2.4-.2M11 21l-.9-2.3"/></svg>' +
      '<span>たてに もつと、</span><span>おおきく なるよ</span>';
    main.appendChild(zh);
    zb.addEventListener("click", function (e) {
      e.stopPropagation();
      // マウスや指でおしたあとは、ボタンにフォーカスを残さない(残すと、遊ぶときのスペースや Enter が、全画面の切りかえになってしまう)。
      // キーボードでおしたとき(detail が 0)は、そのまま
      if (e.detail) zb.blur();
      if (zen) zenOff(); else zenOn();
    });
    // ゲームのキー(スペースや Enter で落とす・たたく)に取られないように、このボタンの上のキーは外へ流さない
    zb.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") e.stopPropagation(); });
    document.addEventListener("fullscreenchange", fsChange);
    document.addEventListener("webkitfullscreenchange", fsChange);
    window.addEventListener("popstate", function () {
      if (zSkip) { zSkip--; return; }   // 自分でもどした分
      if (zen && zHist) { zHist = false; zenOff("pop"); }
    });
    document.addEventListener("keydown", function (e) { if (zen && !zNative && e.key === "Escape") zenOff("esc"); });
    g.addEventListener("focusin", function (e) { if (zen && zenText(e.target)) { zKbH = window.innerHeight; zKbW = window.innerWidth; } });
    g.addEventListener("focusout", function (e) { if (zen && zenText(e.target)) setTimeout(function () { if (zen) fit(); }, 300); });
  }
})();
