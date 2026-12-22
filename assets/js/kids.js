// こども大洲(kids/)の動き。ふりがな・字の大きさの切りかえ、シートの印刷、よんだ印、クイズ。
// 名前や答えを外へ送ることはしない。切りかえの好みと、読んだやさしい版の名前だけを、この端末の中(localStorage)に残す。
(function () {
  var root = document.documentElement;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function apply() {
    root.classList.toggle("kd-noruby", get("kd-ruby") === "off");
    root.classList.toggle("kd-big", get("kd-size") === "big");
    document.querySelectorAll("[data-kd-toggle]").forEach(function (b) {
      var t = b.getAttribute("data-kd-toggle");
      var on = t === "ruby" ? get("kd-ruby") !== "off" : get("kd-size") === "big";
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  document.querySelectorAll("[data-kd-toggle]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = b.getAttribute("data-kd-toggle");
      if (t === "ruby") set("kd-ruby", get("kd-ruby") === "off" ? "on" : "off");
      else set("kd-size", get("kd-size") === "big" ? "normal" : "big");
      apply();
    });
  });
  apply();

  // ── 印刷(しらべ学習シート) ───────────────
  // data-kd-print="all" は全部、"sheet1" などは、そのシートだけを印刷する
  document.querySelectorAll("[data-kd-print]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = b.getAttribute("data-kd-print");
      var one = t !== "all" ? document.getElementById(t) : null;
      if (one) { root.classList.add("kd-print-one"); one.classList.add("kd-print-this"); }
      window.print();
      setTimeout(function () {
        root.classList.remove("kd-print-one");
        if (one) one.classList.remove("kd-print-this");
      }, 500);
    });
  });

  // ── よんだ印 ────────────────────────────
  // やさしい版(kids/yomu/)を開いたら、この端末の中(localStorage)に名前だけを残す。どこへも送らない。
  // トップや「つぎに読む」のカードで、読んだ記事に「よんだ!」の印を付け、何本読んだかを出す
  var yonda = [];
  try { yonda = JSON.parse(get("kd-yonda") || "[]") || []; } catch (e) { yonda = []; }
  var me = (location.pathname.match(/\/kids\/yomu\/([a-z0-9-]+)\.html$/) || [])[1];
  if (me && yonda.indexOf(me) < 0) { yonda.push(me); set("kd-yonda", JSON.stringify(yonda)); }
  function yomuName(a) {
    // トップの棚は "yomu/kuri.html"、やさしい版の下の「つぎに読む」は "kuri.html"
    var h = a.getAttribute("href") || "";
    var m = h.match(/^yomu\/([a-z0-9-]+)\.html$/) || (me && h.match(/^([a-z0-9-]+)\.html$/));
    return m ? m[1] : null;
  }
  document.querySelectorAll(".kd-cards a").forEach(function (a) {
    var k = yomuName(a);
    if (k && yonda.indexOf(k) >= 0) a.classList.add("kd-yonda");
  });
  var cnt = document.querySelector("[data-kd-yonda]");
  if (cnt) {
    var names = [];
    document.querySelectorAll(".kd-shelf .kd-cards a").forEach(function (a) {
      var k = yomuName(a);
      if (k && names.indexOf(k) < 0) names.push(k);
    });
    var total = names.length;
    var n = names.filter(function (k) { return yonda.indexOf(k) >= 0; }).length;
    if (total) {
      cnt.hidden = false;
      cnt.querySelector("[data-kd-yonda-n]").textContent = n;
      cnt.querySelector("[data-kd-yonda-all]").textContent = total;
      cnt.classList.toggle("kd-yonda-done", n >= total);
    }
  }

  // ── クイズ ─────────────────────────────
  // 問いは HTML の .kq-pool の中に書いてある(ふりがなを付けるため)。ここから10問をえらんで1問ずつ出す。
  var pool = document.querySelector(".kq-pool");
  var box = document.querySelector(".kq-box");
  if (!pool || !box) return;
  var all = Array.prototype.slice.call(pool.querySelectorAll(".kq-item"));
  var N = Math.min(10, all.length);
  var order = [], idx = 0, score = 0;
  // メモうと であゆ の絵(2026-12-22 夜)。置き場は .kq-box の data-img(ページの深さに合わせて build.py が書く)
  var img = box.getAttribute("data-img") || "";
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function react(ok) {
    var two = ok ? pick([["memou-banzai", "ayu-haneru"], ["memou-warau", "ayu-yorokobu"], ["memou-kirakira", "ayu-love"]])
                 : pick([["memou-gakkuri", "ayu-shonbori"], ["memou-kashige", "ayu-kangaeru"]]);
    return '<div class="kq-react ' + (ok ? "ok" : "ng") + '" aria-hidden="true">' +
      two.map(function (n) { return '<img src="' + img + n + '.svg" alt="">'; }).join("") + "</div>";
  }
  function stars(el) {
    for (var i = 0; i < 6; i++) {
      var st = document.createElement("span");
      st.className = "kq-star";
      st.setAttribute("aria-hidden", "true");
      st.textContent = "★";
      st.style.left = (8 + Math.random() * 84) + "%";
      st.style.top = (Math.random() * 60) + "%";
      st.style.animationDelay = (i * 0.07) + "s";
      el.appendChild(st);
    }
  }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function start() {
    order = shuffle(all.slice()).slice(0, N);
    idx = 0; score = 0;
    show();
  }
  function show() {
    var it = order[idx];
    var q = it.querySelector(".q").innerHTML;
    var cs = Array.prototype.slice.call(it.querySelectorAll(".c"));
    var ans = cs.filter(function (c) { return c.hasAttribute("data-ok"); })[0];
    var ex = it.querySelector(".e").innerHTML;
    var more = it.querySelector(".m");
    box.innerHTML =
      '<p class="kq-count">' + (idx + 1) + " / " + N + "</p>" +
      '<p class="kq-q" id="kq-q">' + q + "</p>" +
      '<div class="kq-choices" role="group" aria-labelledby="kq-q"></div>' +
      '<div class="kq-after" aria-live="polite"></div>';
    var wrap = box.querySelector(".kq-choices");
    shuffle(cs.slice()).forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.innerHTML = c.innerHTML;
      b.addEventListener("click", function () {
        var ok = c === ans;
        if (ok) score++;
        wrap.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
        b.classList.add(ok ? "ok" : "ng");
        if (!ok) {
          wrap.querySelectorAll("button").forEach(function (x) {
            if (x.innerHTML === ans.innerHTML) x.classList.add("ok");
          });
        }
        var after = box.querySelector(".kq-after");
        after.innerHTML = react(ok) +
          '<div class="kq-res ' + (ok ? "ok" : "ng") + '"><b>' + (ok ? "せいかい！" : "ざんねん！") + "</b>" + ex +
          (more ? " " + more.outerHTML : "") + "</div>" +
          '<button type="button" class="kq-next">' + (idx + 1 < N ? "つぎのもんだい" : "けっかをみる") + "</button>";
        if (ok) stars(after.querySelector(".kq-res"));
        var nx = after.querySelector(".kq-next");
        nx.addEventListener("click", function () {
          idx++;
          if (idx < N) show(); else end();
        });
        nx.focus();
      });
      wrap.appendChild(b);
    });
  }
  function end() {
    var two = score === N ? ["memou-kirakira", "ayu-love"] : score >= N * 0.7 ? ["memou-ouen", "ayu-yorokobu"] : ["memou-ouen", "ayu-kirakira"];
    box.innerHTML =
      '<div class="kq-react ok" aria-hidden="true">' +
      two.map(function (n) { return '<img src="' + img + n + '.svg" alt="">'; }).join("") + "</div>" +
      '<p class="kq-score">' + N + "もんのうち" + score + "もんせいかい！</p>" +
      '<p>' + (score === N ? "ぜんもんせいかい。すごい！" : score >= N * 0.7 ? "よくしっているね。" : "もういちどやってみよう。もんだいは、まいかいかわります。") + "</p>" +
      '<button type="button" class="kq-next">もういちどあそぶ</button>';
    box.querySelector(".kq-next").addEventListener("click", start);
  }
  start();
})();
