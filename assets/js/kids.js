// こども大洲(kids/)の動き。ふりがな・字の大きさの切りかえと、クイズ。
// 名前や答えを外へ送ることはしない。切りかえの好みだけを、この端末の中(localStorage)に残す。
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

  // ── クイズ ─────────────────────────────
  // 問いは HTML の .kq-pool の中に書いてある(ふりがなを付けるため)。ここから10問をえらんで1問ずつ出す。
  var pool = document.querySelector(".kq-pool");
  var box = document.querySelector(".kq-box");
  if (!pool || !box) return;
  var all = Array.prototype.slice.call(pool.querySelectorAll(".kq-item"));
  var N = Math.min(10, all.length);
  var order = [], idx = 0, score = 0;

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
        after.innerHTML =
          '<div class="kq-res ' + (ok ? "ok" : "ng") + '"><b>' + (ok ? "せいかい！" : "ざんねん！") + "</b>" + ex +
          (more ? " " + more.outerHTML : "") + "</div>" +
          '<button type="button" class="kq-next">' + (idx + 1 < N ? "つぎのもんだい" : "けっかをみる") + "</button>";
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
    box.innerHTML =
      '<p class="kq-score">' + N + "もんのうち" + score + "もんせいかい！</p>" +
      '<p>' + (score === N ? "ぜんもんせいかい。すごい！" : score >= N * 0.7 ? "よくしっているね。" : "もういちどやってみよう。もんだいは、まいかいかわります。") + "</p>" +
      '<button type="button" class="kq-next">もういちどあそぶ</button>';
    box.querySelector(".kq-next").addEventListener("click", start);
  }
  start();
})();
