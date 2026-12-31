/* 画像を押すと、画面いっぱいに浮き出る(2026-12-28)。全ページ共通で、main.js が読みこむ。
 *
 * 押せる物: 記事の写真・挿し絵・図(絵の形の物)・出典の画面。
 * 押せない物: ほかのページへのリンクになっている絵、顔の小さい絵、ゲームや3Dの中の絵。
 * 出典の画面(.qs-img)は、押すと大きくなり、その中の「出典を開く」で資料へ行ける。
 *   Ctrl・Shift・真ん中のボタンで押したときは、今までどおり、じかに資料が開く。
 * 閉じ方: ×・「閉じる」・絵の外・Esc・戻るボタン。
 * もう1回押すと、もっと大きくなる(指やマウスで動かして見る)。
 *
 * 見た目もこのファイルに入れてある(ほかの画面へ持っていっても、これ1つで動くように)。
 * 中身を後から入れかえた画面では OzuGazou.mark(入れ物) を呼ぶ。 */
(function () {
  "use strict";
  if (window.OzuGazou || typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) return;

  var DAME = "button, [role=button]:not(.gd-ok), header, footer, dialog, .memou-intro, .memou-aside, .memou-end, " +
    ".sidebar-widget, .kd-say, .kd-top, .kd-hero, .kd-yonda-box, .kv-stage, .o3, .geo-card, .geo-photo-wrap, .hero-photo, [data-no-dai]";
  var ZU = ".jk-diagram svg, .article-diagram svg, .fig-wrap svg, .fig-pair svg, svg.zu-compass-svg";
  var KO = /\/kids\//.test(location.pathname);    // こどものページは、ひらがなで出す
  var MOJI = KO ? ["もっと おおきく", "ぜんたいを みる", "とじる"] : ["もっと大きく", "全体を見る", "閉じる"];
  var CSS =
    ".gd-ok,.kb-ph img{cursor:zoom-in}" +
    ".gd-ok:focus-visible{outline:3px solid #0f7f74;outline-offset:3px}" +
    "html.gd-aki{overflow:hidden}" +
    "dialog.gd{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;" +
    "background:rgba(13,22,30,.95);color:#fff;overflow:hidden;font-family:inherit}" +
    "dialog.gd[open]{display:grid;grid-template-rows:minmax(0,1fr) auto}" +
    "dialog.gd:not([open]){display:none!important}" +   // 置いた先の画面に同じ名前の見た目が在っても、閉じたら必ず消える
    "dialog.gd::backdrop{background:rgba(13,22,30,.6)}" +
    ".gd-mado{overflow:auto;display:flex;padding:12px;box-sizing:border-box;overscroll-behavior:contain;cursor:zoom-out;-webkit-overflow-scrolling:touch}" +
    ".gd-e{margin:auto;flex:none;display:block;max-width:none;max-height:none;object-fit:contain;background:#fff;border-radius:4px;cursor:zoom-in}" +
    "svg.gd-e{background:#fbfaf7;color:#1b2a35;padding:10px;box-sizing:border-box}" +
    ".gd-mado.oki .gd-e{cursor:grab}" +
    ".gd-mado.oki.hiku .gd-e{cursor:grabbing}" +
    ".gd-shita{display:flex;gap:10px 14px;align-items:center;justify-content:space-between;flex-wrap:wrap;" +
    "padding:10px 14px calc(10px + env(safe-area-inset-bottom));background:rgba(0,0,0,.35);font-size:13px;line-height:1.6}" +
    ".gd-ji{flex:1 1 260px;margin:0;max-height:4.8em;overflow:auto;color:#e4ebf0}" +
    ".gd-ji:empty{display:none}" +
    ".gd-bt{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-left:auto}" +
    ".gd-bt a,.gd-bt button{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:22px;" +
    "border:1px solid rgba(255,255,255,.55);background:transparent;color:#fff;font:inherit;font-size:14px;text-decoration:none;cursor:pointer}" +
    ".gd-bt .gd-tojiru{background:#fff;color:#16242f;border-color:#fff;font-weight:700}" +
    ".gd-batsu{position:absolute;top:10px;right:10px;width:46px;height:46px;border:0;border-radius:50%;" +
    "background:rgba(0,0,0,.55);color:#fff;font-size:26px;line-height:1;cursor:pointer}" +
    ".gd :focus-visible{outline:3px solid #ffd23e;outline-offset:2px}" +
    "@media (prefers-reduced-motion:no-preference){dialog.gd[open]{animation:gd-de .16s ease-out}" +
    "@keyframes gd-de{from{opacity:0}to{opacity:1}}}" +
    "@media print{dialog.gd{display:none!important}}";

  var st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);

  // この絵は押せるか。押せるなら、大きくする絵(img か svg)を返す
  function erabu(t) {
    if (!t || !t.closest) return null;
    var e = t.closest("img") || t.closest(ZU);
    if (!e) return null;
    var a = e.closest("a");
    if (a && !a.classList.contains("qs-img")) return null;
    if (e.closest(DAME)) return null;
    if (e.tagName.toLowerCase() === "img") {
      if (+e.getAttribute("width") && +e.getAttribute("width") < 100) return null;
      if (e.closest(".kd") && !e.closest(".kb-ph")) return null;   // こどものページは、答えの写真だけ
    }
    return e;
  }

  // 押せる絵に印を付ける(指の形・キーボードで選べるように)
  function mark(root) {
    (root || document).querySelectorAll("img, " + ZU).forEach(function (e) {
      if (e.classList.contains("gd-ok") || erabu(e) !== e) return;
      e.classList.add("gd-ok");
      if (e.closest("a")) return;                 // 出典の画面は、リンクがそのままキーボードで選べる
      e.setAttribute("tabindex", "0");
      e.setAttribute("role", "button");
      var n = e.getAttribute("alt") || e.getAttribute("aria-label") || "";
      e.setAttribute("aria-label", (n ? n + "。" : "") + "押すと大きく見られます");
    });
  }

  var D, mado, ji, bt, e0, moto, hi = 1.5, saidai = Infinity, rireki = false, modoru = false;

  function tsukuru() {
    D = document.createElement("dialog");
    D.className = "gd";
    D.setAttribute("aria-label", "画像を大きく見る");
    D.innerHTML = '<div class="gd-mado"></div><div class="gd-shita"><p class="gd-ji"></p><div class="gd-bt"></div></div>' +
      '<button type="button" class="gd-batsu" aria-label="閉じる">×</button>';
    document.body.appendChild(D);
    mado = D.querySelector(".gd-mado"); ji = D.querySelector(".gd-ji"); bt = D.querySelector(".gd-bt");
    D.querySelector(".gd-batsu").addEventListener("click", tojiru);
    D.addEventListener("cancel", function (ev) { ev.preventDefault(); tojiru(); });
    // うしろの画面(ページ送りのキーや、横にはらう動き)に伝えない
    ["keydown", "keyup", "touchstart", "touchmove", "touchend", "pointerdown", "pointerup"].forEach(function (k) {
      D.addEventListener(k, function (ev) { ev.stopPropagation(); }, { passive: true });
    });
    hiku();
    mado.addEventListener("click", function (ev) {
      if (hippatta) { hippatta = false; return; }
      if (ev.target === mado) { tojiru(); return; }
      kiriKaeru(ev);
    });
  }

  // 縦横の比を守って、画面いっぱいに収める(小さい絵は saidai まで)
  function awaseru() {
    var w = Math.min(mado.clientWidth - 24, (mado.clientHeight - 24) * hi, saidai);
    mado.classList.remove("oki");
    e0.style.width = w + "px"; e0.style.height = w / hi + "px";
    mojiBt();
  }
  // もっと大きく / 全体に戻す。押した所が真ん中に来るようにする
  function kiriKaeru(ev) {
    if (mado.classList.contains("oki")) { awaseru(); return; }
    var b = e0.getBoundingClientRect();
    var fx = ev && ev.clientX ? (ev.clientX - b.left) / b.width : .5, fy = ev && ev.clientY ? (ev.clientY - b.top) / b.height : .5;
    var w = Math.max(b.width * 2.2, Math.min(e0.naturalWidth || 0, b.width * 4));
    mado.classList.add("oki");
    e0.style.width = w + "px"; e0.style.height = w / hi + "px";
    mado.scrollLeft = w * fx - mado.clientWidth / 2;
    mado.scrollTop = w / hi * fy - mado.clientHeight / 2;
    mojiBt();
  }
  function mojiBt() {
    var b = bt.querySelector(".gd-ooki");
    if (b) b.textContent = MOJI[mado.classList.contains("oki") ? 1 : 0];
  }

  // 大きくしたとき、マウスで引っぱって動かす(指のときは、ふつうに動く)
  var hippatta = false;
  function hiku() {
    var x, y, l, t, on = false;
    mado.addEventListener("pointerdown", function (ev) {
      hippatta = false;
      if (ev.pointerType !== "mouse" || ev.button || !mado.classList.contains("oki")) return;
      on = true; x = ev.clientX; y = ev.clientY; l = mado.scrollLeft; t = mado.scrollTop; ev.preventDefault();
    });
    window.addEventListener("pointermove", function (ev) {
      if (!on) return;
      if (Math.abs(ev.clientX - x) + Math.abs(ev.clientY - y) > 5) { hippatta = true; mado.classList.add("hiku"); }
      mado.scrollLeft = l - (ev.clientX - x); mado.scrollTop = t - (ev.clientY - y);
    });
    window.addEventListener("pointerup", function () { on = false; mado.classList.remove("hiku"); }, true);
  }

  // 絵の下に出す字。図の説明(figcaption)か、引用のもと(cite)
  function setsumei(e, a) {
    if (a) {
      var q = e.closest("blockquote"), c = q && q.querySelector("cite");
      return c ? c.textContent.replace(/出典のこの場所を開く|↗/g, "").trim() : "";
    }
    var f = e.closest("figure"), k = f && f.querySelector("figcaption");
    return k ? k.textContent.replace(/\s+/g, " ").trim() : "";
  }

  function hiraku(e) {
    if (!D) tsukuru();
    var a = e.closest("a.qs-img");
    moto = a || e;
    mado.textContent = ""; mado.classList.remove("oki"); bt.textContent = ""; hippatta = false;
    if (e.tagName.toLowerCase() === "img") {
      e0 = new Image();
      e0.alt = e.alt || "";
      e0.src = e.currentSrc || e.src;
      // 小さい版が出ているときは、もとの大きい版を読んでから入れかえる
      if (e.src && e.src !== e0.src) {
        var g = new Image(), ima = e0;
        g.onload = function () { if (ima === e0) ima.src = g.src; };
        g.src = e.src;
      }
      // width・height の字は、実物の比とちがうことがある(頭の写真)。読めていれば実物の比を使う
      var nw = e.naturalWidth || +e.getAttribute("width"), nh = e.naturalHeight || +e.getAttribute("height");
      hi = nw && nh ? nw / nh : 1.5; saidai = (nw || 800) * 2.5;
    } else {
      e0 = e.cloneNode(true);
      ["tabindex", "role", "style", "width", "height"].forEach(function (k) { e0.removeAttribute(k); });
      e0.classList.remove("gd-ok");
      var v = e.viewBox && e.viewBox.baseVal, b0 = e.getBoundingClientRect();
      hi = v && v.width ? v.width / v.height : b0.width / b0.height || 1.5; saidai = Infinity;
    }
    e0.classList.add("gd-e");
    mado.appendChild(e0);
    ji.textContent = setsumei(e, a);
    if (a) {
      var l = document.createElement("a");
      l.href = a.href; l.target = "_blank"; l.rel = "noopener"; l.textContent = "出典を開く";
      bt.appendChild(l);
    }
    [["gd-ooki", MOJI[0], function () { kiriKaeru(); }], ["gd-tojiru", MOJI[2], tojiru]].forEach(function (x) {
      var b = document.createElement("button");
      b.type = "button"; b.className = x[0]; b.textContent = x[1]; b.addEventListener("click", x[2]); bt.appendChild(b);
    });
    document.documentElement.classList.add("gd-aki");
    D.showModal();
    awaseru();
    bt.querySelector(".gd-tojiru").focus({ preventScroll: true });
    // 戻るボタンで、ページを出ずに絵だけ閉じる
    try { history.pushState({ gd: 1 }, ""); rireki = true; } catch (x) { rireki = false; }
  }

  function shimau() {
    if (!D || !D.open) return;
    D.close(); mado.textContent = "";
    document.documentElement.classList.remove("gd-aki");
    if (moto && moto.focus) moto.focus({ preventScroll: true });
  }
  function tojiru() {
    shimau();
    if (rireki) { rireki = false; modoru = true; history.back(); }
  }
  window.addEventListener("popstate", function () {
    if (modoru) { modoru = false; return; }
    if (D && D.open) { rireki = false; shimau(); }
  });
  window.addEventListener("resize", function () {
    if (D && D.open) awaseru();
  });

  document.addEventListener("click", function (ev) {
    if (ev.defaultPrevented || ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
    var a = ev.target.closest && ev.target.closest("a.qs-img");
    var e = a ? a.querySelector("img") : erabu(ev.target);
    if (!e || (D && D.contains(e))) return;
    ev.preventDefault();
    hiraku(e);
  });
  document.addEventListener("keydown", function (ev) {
    if ((ev.key === "Enter" || ev.key === " ") && ev.target.classList && ev.target.classList.contains("gd-ok")) {
      ev.preventDefault(); hiraku(ev.target);
    }
  });

  window.OzuGazou = { mark: mark, open: hiraku };
  mark(document);
})();
