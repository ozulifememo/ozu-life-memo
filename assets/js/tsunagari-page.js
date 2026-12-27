// 「記事のつながり地図」(tsunagari/index.html)。点の置き場所と線は tools/make_tsunagari.py が作る(ここでは計算しない)。
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById("tg-" + i); };
  var cv = $("map"), cx = cv.getContext("2d"), box = $("box");
  var IRO = { mikan: "#9a6238", moss: "#566b45", gold: "#846f42", slate: "#556678", indigo: "#3d5473", teal: "#3a6a64", kakishibu: "#8a5541", rose: "#7b5060" };
  var TAG = { "観光": "mikan", "まちづくり": "moss", "産業・農業": "gold", "財政・税金": "slate", "議会・行政": "indigo", "交通・インフラ": "teal", "人口減少": "slate", "防災": "kakishibu", "子育て・教育": "rose", "合併・地域": "gold", "空き家・住宅": "moss", "医療・福祉": "rose" };
  var SHURUI = ["記事", "自由研究", "読書の記録"];
  var D, N, nb, W = 0, H = 0, S = 1, X = 0, Y = 0, fitS = 1, sel = -1, hov = -1, tag = -1, req = 0, ugoku = false, B, FONT = getComputedStyle(document.body).fontFamily;

  function h(n, c, t) { var e = document.createElement(n); if (c) e.className = c; if (t != null) e.textContent = t; return e; }
  function url(i) { return "../" + D.dirs[N[i].k] + "/" + N[i].slug + ".html"; }
  function sx(x) { return x * S + X; }
  function sy(y) { return y * S + Y; }
  function redraw() { if (!req) req = requestAnimationFrame(draw); }
  function size() {
    var r = Math.min(window.devicePixelRatio || 1, 2), cW = W ? (W / 2 - X) / S : 0, cH = H ? (H / 2 - Y) / S : 0, was = W > 0 && S !== fitS;
    W = box.clientWidth; H = box.clientHeight; cv.width = W * r; cv.height = H * r; cx.setTransform(r, 0, 0, r, 0, 0);
    fitS = Math.min(W / (B[2] - B[0]), H / (B[3] - B[1]));
    if (was) { X = W / 2 - cW * S; Y = H / 2 - cH * S; } else zentai();
    redraw();
  }
  function zentai() { S = fitS; X = W / 2 - (B[0] + B[2]) / 2 * S; Y = H / 2 - (B[1] + B[3]) / 2 * S; }
  function tome() {      // 地図が画面の外へ行ってしまわないように
    X = Math.min(W / 2 - B[0] * S, Math.max(W / 2 - B[2] * S, X)); Y = Math.min(H / 2 - B[1] * S, Math.max(H / 2 - B[3] * S, Y));
  }
  function zoom(k, px, py) {
    var s = Math.max(fitS, Math.min(3, S * k)); k = s / S;
    X = px - (px - X) * k; Y = py - (py - Y) * k; S = s;
    if (S === fitS) zentai();
    tome(); redraw();
  }
  function yoru(x, y, s) { S = Math.max(fitS, s); X = W / 2 - x * S; Y = H / 2 - y * S; tome(); redraw(); }

  function ten(n, r) {
    var x = sx(n.x), y = sy(n.y);
    cx.beginPath();
    if (n.k === 1) cx.rect(x - r * .9, y - r * .9, r * 1.8, r * 1.8); else cx.arc(x, y, r, 0, 7);
    if (n.k === 2) { cx.fillStyle = "#fff"; cx.fill(); cx.lineWidth = Math.max(1.2, r * .4); cx.strokeStyle = n.c; cx.stroke(); } else { cx.fillStyle = n.c; cx.fill(); }
  }
  function ji(t, x, y, px, bold, col) {
    cx.font = (bold ? "700 " : "") + px + "px " + FONT; cx.lineWidth = 4; cx.lineJoin = "round"; cx.strokeStyle = "rgba(255,255,255,.92)";
    cx.strokeText(t, x, y); cx.fillStyle = col || "#16232f"; cx.fillText(t, x, y);
  }
  function draw() {
    req = 0;
    var f = hov >= 0 ? hov : sel, near = f >= 0 ? nb[f] : null, i, n;
    cx.clearRect(0, 0, W, H);
    cx.fillStyle = "#eef2f4";
    D.labels.forEach(function (l) { cx.beginPath(); cx.arc(sx(l[1]), sy(l[2]), l[3] * S, 0, 7); cx.fill(); });
    // 線。島の中はふつうの濃さ、島をまたぐ線はうすく
    [0, 1].forEach(function (naka) {
      if (!naka && ugoku) return;      // 動かしているあいだは、島の中の線だけ
      cx.beginPath(); cx.lineWidth = 1; cx.strokeStyle = naka ? (f >= 0 ? "#d5dade" : "#b4bec7") : "rgba(120,135,150,.13)";
      D.edges.forEach(function (e) { var a = N[e[0]], b = N[e[1]]; if ((a.s === b.s) === !!naka) { cx.moveTo(sx(a.x), sy(a.y)); cx.lineTo(sx(b.x), sy(b.y)); } });
      cx.stroke();
    });
    if (near) {
      cx.beginPath(); cx.lineWidth = 2; cx.strokeStyle = "#2e7f78";
      near.forEach(function (e) { cx.moveTo(sx(N[f].x), sy(N[f].y)); cx.lineTo(sx(N[e[0]].x), sy(N[e[0]].y)); });
      cx.stroke();
    }
    var r = Math.max(2.2, Math.min(11, 11 * S)), on = {};
    if (near) { on[f] = 1; near.forEach(function (e) { on[e[0]] = 1; }); }
    for (i = 0; i < N.length; i++) {
      n = N[i];
      if (sx(n.x) < -15 || sx(n.x) > W + 15 || sy(n.y) < -15 || sy(n.y) > H + 15) continue;
      cx.globalAlpha = (tag >= 0 && n.t.indexOf(tag) < 0 && !on[i]) ? .13 : (f >= 0 && !on[i] ? .45 : 1);
      ten(n, on[i] ? r + 1.5 : r);
    }
    cx.globalAlpha = 1;
    if (f >= 0) { cx.beginPath(); cx.arc(sx(N[f].x), sy(N[f].y), r + 6, 0, 7); cx.lineWidth = 2.5; cx.strokeStyle = "#2e7f78"; cx.stroke(); }
    // 字。指で動かしているあいだは、記事の題を出さない(古いスマホでも、指についてくるように)。先に置いた字と重なる字は出さない
    var oki = [], put = function (t, x, y, px, bold, col, must) {
      cx.font = (bold ? "700 " : "") + px + "px " + FONT;
      var w = cx.measureText(t).width, q = [x, y - px, x + w, y + 4];
      if (q[2] < 0 || q[0] > W || q[3] < 0 || q[1] > H) return;
      if (!must && !bold && N.some(function (m) { var a = sx(m.x), b = sy(m.y); return a > q[0] - 3 && a < q[2] + 3 && b > q[1] - 5 && b < q[3] + 5; })) return;
      if (!must && oki.some(function (o) { return q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1]; })) return;
      oki.push(q); ji(t, x, y, px, bold, col);
    };
    var small = S < .75;
    if (small) {
      cx.textAlign = "center";
      D.labels.forEach(function (l) {
        var px = W < 560 && S < .4 ? 12 : 14, p = l[3] * S < 60 ? l[0].replace("と", "と\n").split("\n") : [l[0]];
        p.forEach(function (t, k) { ji(t, sx(l[1]), sy(l[2]) + px * .35 + (k - (p.length - 1) / 2) * px * 1.15, px, true, f >= 0 || tag >= 0 ? "#5b6673" : "#16232f"); });
      });
      cx.textAlign = "left";
    } else D.labels.forEach(function (l) { cx.font = "700 15px " + FONT; put(l[0], sx(l[1]) - cx.measureText(l[0]).width / 2, sy(l[2] - l[3]) + 18, 15, true, "#1e435f", true); });
    var dai = function (i, must) { var t = N[i].title; t = t.length > 17 ? t.slice(0, 16) + "…" : t;
      var x = sx(N[i].x) + r + 5; if (must) { cx.font = "13px " + FONT; x = Math.max(4, Math.min(x, W - cx.measureText(t).width - 60)); }
      put(t, x, sy(N[i].y) + 4, 13, false, null, must); };
    if (f >= 0) dai(f, true);
    if (f >= 0 && !small) near.forEach(function (e) { dai(e[0]); });
    if (S >= 1.1 && !ugoku) for (i = 0; i < N.length; i++) if (!on[i] && (tag < 0 || N[i].t.indexOf(tag) >= 0)) dai(i);
  }

  function ataru(px, py, r) {
    var best = -1, bd = r * r;
    N.forEach(function (n, i) { var a = sx(n.x) - px, b = sy(n.y) - py, d = a * a + b * b; if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function erabu(i, move) {
    sel = i; hov = -1;
    var c = $("card"), o = $("out-list"); c.textContent = ""; o.textContent = ""; c.hidden = i < 0;
    if (i >= 0) {
      var n = N[i], a = h("a", "", n.title); a.href = url(i);
      c.append(h("span", "", SHURUI[n.k] + "・" + D.labels[n.s][0] + "の島"), a);
      o.appendChild(h("h2", "", "この記事とつながる記事"));
      var ul = h("ul", "tg-tsu");
      nb[i].forEach(function (e) {
        var li = h("li"), l = h("a", "", N[e[0]].title); l.href = url(e[0]);
        li.append(l, h("span", "", (e[1] ? "つながる言葉: " + e[1] + "　" : "") + SHURUI[N[e[0]].k])); ul.appendChild(li);
      });
      o.appendChild(ul);
      if (move) yoru(n.x, n.y, Math.max(S, 1.15));
    }
    redraw();
  }
  function osu(px, py, mouse) {
    var i = ataru(px, py, mouse ? 12 : 22);
    if (S < .55 && !(mouse && i >= 0)) {      // 遠くから見ているあいだは、点が小さくて押し分けられない。先に島へ近づく
      var x = (px - X) / S, y = (py - Y) / S, l = D.labels.filter(function (l) { return Math.hypot(l[1] - x, l[2] - y) < l[3]; })[0];
      if (l) { erabu(-1); return yoru(l[1], l[2], Math.max(.8, Math.min(1.6, Math.min(W, H) * .96 / (l[3] * 2)))); }
    }
    if (i >= 0 && i === sel) { location.href = url(i); return; }
    erabu(i);
  }

  function ugoki() {
    var P = new Map(), moved = 0, last = null;
    var pos = function (e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    var naka = function () { var a = Array.from(P.values()); return a.length > 1 ? [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2, Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1])] : [a[0][0], a[0][1], 0]; };
    cv.addEventListener("pointerdown", function (e) { if (e.button) return; if (!P.size) moved = 0; else moved = 99; P.set(e.pointerId, pos(e)); try { cv.setPointerCapture(e.pointerId); } catch (x) {} last = naka(); });
    cv.addEventListener("pointermove", function (e) {
      var p = pos(e);
      if (!P.has(e.pointerId)) { if (e.pointerType === "mouse") { var i = ataru(p[0], p[1], 12); cv.style.cursor = i >= 0 ? "pointer" : "grab"; if (i !== hov) { hov = i; cv.title = i >= 0 ? N[i].title : ""; redraw(); } } return; }
      P.set(e.pointerId, p); var c = naka();
      moved += Math.abs(c[0] - last[0]) + Math.abs(c[1] - last[1]);
      if (moved > 7) { ugoku = true; X += c[0] - last[0]; Y += c[1] - last[1]; if (c[2] && last[2]) zoom(c[2] / last[2], c[0], c[1]); tome(); redraw(); }
      last = c;
    });
    var up = function (e) { if (!P.delete(e.pointerId)) return; if (P.size) { last = naka(); return; } if (ugoku) { ugoku = false; redraw(); } if (e.type === "pointerup" && moved <= 7) { var p = pos(e); osu(p[0], p[1], e.pointerType === "mouse"); } };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    cv.addEventListener("pointerleave", function () { if (hov >= 0) { hov = -1; redraw(); } });
    cv.addEventListener("wheel", function (e) { e.preventDefault(); var p = pos(e); zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .005), p[0], p[1]); }, { passive: false });
    cv.addEventListener("keydown", function (e) {
      var m = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
      if (m) { X += m[0]; Y += m[1]; tome(); redraw(); } else if (e.key === "+" || e.key === ";") zoom(1.4, W / 2, H / 2); else if (e.key === "-") zoom(1 / 1.4, W / 2, H / 2); else if (e.key === "Escape") erabu(-1); else return;
      e.preventDefault();
    });
    $("in").onclick = function () { zoom(1.6, W / 2, H / 2); }; $("out").onclick = function () { zoom(1 / 1.6, W / 2, H / 2); };
    $("all").onclick = function () { erabu(-1); zentai(); redraw(); };
  }

  fetch("../assets/data/tsunagari.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    D = d;
    N = D.nodes.map(function (a) { return { k: a[0], slug: a[1], x: a[2], y: a[3], s: a[4], t: a[5], title: a[6], c: a[0] === 0 ? IRO[TAG[D.tags[a[5][0]]]] || "#5b6673" : "#1e435f" }; });
    nb = N.map(function () { return []; });
    D.edges.forEach(function (e) { nb[e[0]].push([e[1], e[2]]); nb[e[1]].push([e[0], e[2]]); });
    B = [1e9, 1e9, -1e9, -1e9];
    D.labels.forEach(function (l) { B = [Math.min(B[0], l[1] - l[3]), Math.min(B[1], l[2] - l[3]), Math.max(B[2], l[1] + l[3]), Math.max(B[3], l[2] + l[3])]; });
    B = [B[0] - 12, B[1] - 12, B[2] + 12, B[3] + 12];
    D.tags.forEach(function (t, i) { var o = h("option", "", t + "（" + N.filter(function (n) { return n.t.indexOf(i) >= 0; }).length + "）"); o.value = i; $("tag").appendChild(o); });
    $("tag").onchange = function () { tag = $("tag").value === "" ? -1 : +$("tag").value; redraw(); };
    $("kazu").textContent = "いま、点は" + N.length + "、線は" + D.edges.length.toLocaleString("ja-JP") + "本、島は" + D.labels.length + "。";
    $("q").oninput = function () {
      var q = $("q").value.trim().normalize("NFKC").toLowerCase(), ul = $("hits"); ul.textContent = "";
      if (!q) return;
      var a = []; N.forEach(function (n, i) { if (n.title.normalize("NFKC").toLowerCase().indexOf(q) >= 0) a.push(i); });
      a.slice(0, 6).forEach(function (i) { var li = h("li"), b = h("button", "", N[i].title); b.type = "button"; b.onclick = function () { ul.textContent = ""; $("q").value = ""; erabu(i, true); box.scrollIntoView({ block: "nearest" }); }; li.appendChild(b); ul.appendChild(li); });
      if (a.length !== 0 && a.length <= 6) return;
      ul.appendChild(h("li", "tg-leg", a.length ? "ほかに" + (a.length - 6) + "本。言葉を足すと、しぼれる。" : "その言葉が題に入った記事は無い。"));
    };
    size(); ugoki();
    new ResizeObserver(function () { if (box.clientWidth !== W || box.clientHeight !== H) size(); }).observe(box);
    window.TG = { state: function () { return { S: S, fitS: fitS, X: X, Y: Y, sel: sel }; } };
  }).catch(function () { box.textContent = ""; box.appendChild(h("p", "tg-leg", "地図を読みこめなかった。ページを開き直すと出る。")); });
})();
