// 「議会のことばグラフ」(dogubako/kotoba.html)。数は tools/make_kotoba.py が作る。
// 先に小さい方(kotoba-gikai.json)で絵を出し、全部の言葉(kotoba-gikai-zen.txt)はそのあとで読む。
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg", MAX = 4;
  var $ = function (i) { return document.getElementById("kg-" + i); };
  var D, words = new Map(), sums = null, zen = null, series = [], mode = "raw", hoverI = -1, G = null;
  var norm = function (w) { return (w || "").trim().normalize("NFKC"); };
  var sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
  function el(n, a, t) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; }
  function h(n, c, t) { var e = document.createElement(n); if (c) e.className = c; if (t != null) e.textContent = t; return e; }
  function btn(t, f) { var b = h("button", "", t); b.type = "button"; b.onclick = f; return b; }
  function color(s) { return "var(--s" + s.slot + ")"; }
  function dot(s) { var d = h("span", "kg-dot"); d.style.background = color(s); return d; }
  function val(w, i) { var v = words.get(w)[i]; return mode === "raw" ? v : v / D.toks[i] * 10000; }
  function fmt(v) { return mode === "raw" ? v.toLocaleString("ja-JP") + "回" : v.toFixed(v >= 10 ? 0 : 1); }

  function yomu(txt) {
    txt.split("\n").forEach(function (r) {
      var a = r.split(",");
      if (a.length > 1) words.set(a[0], a.slice(1).map(Number));
    });
  }
  // 全部の言葉。1回だけ読む。読めなかったら、次に使うときにもう一度
  function yomuZen() {
    if (!zen) zen = fetch("../assets/data/kotoba-gikai-zen.txt").then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (t) {
      yomu(t); sums = [];
      words.forEach(function (a, w) { sums.push([w, sum(a)]); });
      sums.sort(function (p, q) { return q[1] - p[1]; });
    }).catch(function (e) { zen = null; throw e; });
    return zen;
  }
  function chikai(w) {
    var u = w.toUpperCase();
    return sums.filter(function (p) { return p[0] !== w && p[0].toUpperCase().indexOf(u) >= 0; }).slice(0, 6).map(function (p) { return p[0]; });
  }
  function say(t, near) {
    var m = $("msg"); m.textContent = t || "";
    (near || []).forEach(function (k) { m.appendChild(btn(k, function () { add(k); })); });
  }
  function add(w) {
    w = norm(w);
    if (!w) return;
    if (series.some(function (s) { return s.w === w; })) return say("「" + w + "」は、もう出ている。");
    if (!words.has(w)) {
      if (!sums) {
        say("言葉を読みこんでいる…");
        return yomuZen().then(function () { add(w); }, function () { say("読みこめなかった。電波のよい所で、もう一度「足す」を押すと出る。"); });
      }
      if (words.has(w.toUpperCase())) return add(w.toUpperCase());
      var near = chikai(w);
      return say("「" + w + "」は出てこない（22年で" + D.min + "回より少ないか、言葉の切れ目がちがう）。" + (near.length ? "近い言葉:" : /^[ぁ-んー]+$/.test(w) ? "漢字やカタカナで入れると、出ることがある。" : ""), near);
    }
    if (series.length >= MAX) return say("一度に出せるのは" + MAX + "つまで。下の言葉を押して外すと、足せる。");
    var slot = 1;
    while (series.some(function (s) { return s.slot === slot; })) slot++;
    series.push({ w: w, slot: slot });
    say(""); render();
  }
  function render() {
    var now = $("now"); now.textContent = "";
    series.forEach(function (s) {
      var b = btn("", function () { series = series.filter(function (q) { return q !== s; }); say(""); render(); });
      b.setAttribute("aria-label", s.w + " を外す");
      b.append(dot(s), h("span", "", s.w), h("span", "kg-x", "×"));
      now.appendChild(b);
    });
    draw(); table();
    var k = $("kiji"); k.textContent = series.length ? "この言葉の記事をさがす: " : "";
    series.forEach(function (s, i) {
      if (i) k.append("・");
      var a = h("a", "", s.w); a.href = "../search/?q=" + encodeURIComponent(s.w); k.appendChild(a);
    });
    var q = new URLSearchParams();
    if (series.map(function (s) { return s.w; }).join() !== D.start.join()) q.set("w", series.map(function (s) { return s.w; }).join(","));
    if (mode === "rate") q.set("wari", "1");
    try { history.replaceState(null, "", location.pathname + (String(q) ? "?" + q : "") + location.hash); } catch (e) {}
  }
  function kiri(m) { if (m <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(m))), f = m / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
  function draw() {
    var svg = $("svg"), W = Math.max(280, $("plot").clientWidth - 12), H = Math.round(Math.min(420, Math.max(260, W * 0.46)));
    var narrow = W < 560, mL = 46, mR = narrow ? 16 : 140, mT = 14, mB = 30, n = D.years.length;
    var x = function (i) { return mL + (W - mL - mR) * i / (n - 1); }, mx = 0;
    series.forEach(function (s) { D.years.forEach(function (_, i) { mx = Math.max(mx, val(s.w, i)); }); });
    var step = kiri(mx / 4); if (mode === "raw") step = Math.max(1, step);
    var top = Math.max(step, Math.ceil(mx / step - 1e-9) * step), y = function (v) { return H - mB - (H - mT - mB) * v / top; };
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.textContent = "";
    for (var k = 0; k * step <= top + 1e-9; k++) {
      var v = k * step;
      svg.appendChild(el("line", { x1: mL, x2: W - mR, y1: y(v), y2: y(v), stroke: k ? "#e4e2dc" : "#a9a69c" }));
      svg.appendChild(el("text", { x: mL - 7, y: y(v) + 4, "text-anchor": "end" }, mode === "raw" ? v.toLocaleString("ja-JP") : v.toFixed(step < 1 ? 1 : 0)));
    }
    D.years.forEach(function (yr, i) { if (yr % 5 === 0) svg.appendChild(el("text", { x: x(i), y: H - 8, "text-anchor": "middle" }, yr)); });
    var ends = series.map(function (s) {
      svg.appendChild(el("path", { d: D.years.map(function (_, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(val(s.w, i)).toFixed(1); }).join(""), fill: "none", style: "stroke:" + color(s), "stroke-width": 2.2, "stroke-linejoin": "round" }));
      var ey = y(val(s.w, n - 1));
      svg.appendChild(el("circle", { cx: x(n - 1), cy: ey, r: 4, style: "fill:" + color(s) }));
      return { s: s, y0: ey, y: ey };
    });
    if (!narrow) {     // 線のはしに名前。重なるときは上下にずらして、細い線でつなぐ
      ends.sort(function (a, b) { return a.y - b.y; });
      for (var j = 1; j < ends.length; j++) ends[j].y = Math.max(ends[j].y, ends[j - 1].y + 19);
      var over = ends.length ? Math.max(0, ends[ends.length - 1].y - (H - mB)) : 0;
      ends.forEach(function (e) {
        e.y -= over;
        if (Math.abs(e.y - e.y0) > 2) svg.appendChild(el("line", { x1: x(n - 1) + 5, y1: e.y0, x2: x(n - 1) + 11, y2: e.y, stroke: "#a9a69c" }));
        svg.appendChild(el("text", { x: x(n - 1) + 13, y: e.y + 4, "class": "end" }, e.s.w.length > 9 ? e.s.w.slice(0, 8) + "…" : e.s.w));
      });
    }
    var cross = el("line", { y1: mT, y2: H - mB, stroke: "#5b6673", visibility: "hidden" }); svg.appendChild(cross);
    var dots = series.map(function (s) { var c = el("circle", { r: 4.5, style: "fill:" + color(s), stroke: "#fff", "stroke-width": 2, visibility: "hidden" }); svg.appendChild(c); return c; });
    G = { W: W, x: x, y: y, n: n, cross: cross, dots: dots, mL: mL, mR: mR };
    show(hoverI);
  }
  function show(i) {
    if (!G) return;
    hoverI = i;
    var tip = $("tip"), on = i >= 0 && series.length > 0;
    [G.cross].concat(G.dots).forEach(function (e) { e.setAttribute("visibility", on ? "visible" : "hidden"); });
    tip.style.display = on ? "block" : "none";
    if (!on) return;
    var px = G.x(i); G.cross.setAttribute("x1", px); G.cross.setAttribute("x2", px);
    tip.textContent = ""; tip.appendChild(h("b", "", D.years[i] + "年（" + D.days[i] + "日ぶん）"));
    series.forEach(function (s, k) {
      G.dots[k].setAttribute("cx", px); G.dots[k].setAttribute("cy", G.y(val(s.w, i)));
      var r = h("div"); r.append(dot(s), h("span", "", s.w), h("span", "v", fmt(val(s.w, i)))); tip.appendChild(r);
    });
    var w = $("plot").clientWidth, p = 6 + px * (w - 12) / G.W, tw = tip.offsetWidth;
    tip.style.left = Math.max(0, p + 12 + tw > w ? p - 12 - tw : p + 12) + "px"; tip.style.top = "10px";
  }
  function table() {
    var box = $("tbl"); box.textContent = "";
    if (!series.length) return;
    var t = h("table"), hr = t.insertRow(); hr.appendChild(h("th", "", "年"));
    series.forEach(function (s) { hr.appendChild(h("th", "", s.w)); });
    D.years.forEach(function (yr, i) { var r = t.insertRow(); r.insertCell().textContent = yr; series.forEach(function (s) { r.insertCell().textContent = fmt(val(s.w, i)); }); });
    box.appendChild(t);
  }
  function hot() {
    var i = +$("year").value, box = $("hot"); box.textContent = "";
    D.hot[i].forEach(function (w) {
      box.appendChild(btn(w + " " + words.get(w)[i] + "回", function () { add(w); $("form").scrollIntoView({ block: "center" }); }));
    });
  }
  fetch("../assets/data/kotoba-gikai.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    D = d; yomu(D.words);
    var n = D.years.length, P = new URLSearchParams(location.search);
    $("han").textContent = "本会議" + sum(D.days) + "日ぶん、約" + Math.round(D.chars / 10000).toLocaleString("ja-JP") + "万字";
    $("owari").textContent = D.years[n - 1] + "年は、" + D.days[n - 1] + "日ぶんまで。";
    D.years.forEach(function (y, i) { var o = h("option", "", y + "年"); o.value = i; $("year").appendChild(o); });
    $("year").value = D.years.indexOf(2020); $("year").onchange = hot; hot();
    if (P.get("wari") === "1") mode = "rate";
    var setMode = function (m) { mode = m; $("raw").setAttribute("aria-pressed", String(m === "raw")); $("rate").setAttribute("aria-pressed", String(m === "rate")); render(); };
    $("raw").onclick = function () { setMode("raw"); }; $("rate").onclick = function () { setMode("rate"); };
    var want = P.has("w") ? P.get("w").split(",").slice(0, MAX) : D.start;
    setMode(mode);
    (want.every(function (w) { return words.has(norm(w)); }) ? Promise.resolve() : yomuZen()).then(function () { want.forEach(add); }, function () { D.start.forEach(add); });
    $("form").onsubmit = function (e) { e.preventDefault(); add($("q").value); $("q").value = ""; };
    $("q").addEventListener("focus", function () { yomuZen().catch(function () {}); });
    $("q").addEventListener("input", function () {
      var w = norm($("q").value);
      if (sums) say("", w ? (words.has(w) ? [w] : []).concat(chikai(w)).slice(0, 6) : []);
    });
    var svg = $("svg"), at = function (e) { var r = svg.getBoundingClientRect(); return Math.max(0, Math.min(G.n - 1, Math.round(((e.clientX - r.left) / r.width * G.W - G.mL) / (G.W - G.mL - G.mR) * (G.n - 1)))); };
    ["pointermove", "pointerdown"].forEach(function (t) { svg.addEventListener(t, function (e) { show(at(e)); }); });
    svg.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") show(-1); });
    svg.addEventListener("blur", function () { show(-1); });
    svg.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault(); show(Math.max(0, Math.min(G.n - 1, (hoverI < 0 ? G.n - 1 : hoverI) + (e.key === "ArrowRight" ? 1 : -1))));
    });
    var lw = $("plot").clientWidth;
    window.addEventListener("resize", function () { if ($("plot").clientWidth !== lw) { lw = $("plot").clientWidth; draw(); } });
  }).catch(function () { say("グラフの数を読みこめなかった。ページを開き直すと出る。"); });
})();
