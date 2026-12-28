// こども大洲のゲーム「大洲くらべっこ どっちが多い?」(kids/game/kurabe.html)。
// 2まいのカードから、多いほう(長いほう・古いほうなど)をえらぶ。8もんで1回。
// 問いと数字は HTML の .kb-q に書いてある(ふりがなを付けるため)。ここでは並べて、えらんだあとにグラフを出すだけ。
// 記録は、いちばん多いせいかいの数と、これまでに見た組の番号だけを、この端末の中(localStorage)に残す。どこへも送らない。
(function () {
  var root = document.querySelector(".kg-kurabe");
  if (!root) return;
  var box = root.querySelector("[data-kb-box]");
  // 音(曲と こうか音)。音の部品(kids-game-oto.js)が無いときは、何もしない
  function oto(n, a) { if (window.kdOto) window.kdOto.se(n, a); }
  function kyoku(n) { if (window.kdOto) { if (n) window.kdOto.bgm(n); else window.kdOto.stop(); } }
  var img = root.getAttribute("data-img") || "";
  var all = Array.prototype.slice.call(root.querySelectorAll(".kb-q"));
  var N = Math.min(8, all.length);
  var KEY = "kd-game-kurabe";
  var noEl = root.querySelector("[data-kg-no]");
  var okEl = root.querySelector("[data-kg-ok]");
  var renEl = root.querySelector("[data-kg-ren]");
  root.querySelector("[data-kg-all]").textContent = N;
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var how = calm ? "auto" : "smooth";
  // 上に貼りつく頭の帯の下の線(ここより上は見えない)
  function topLine() {
    var h = document.querySelector(".site-header");
    return h ? Math.max(0, h.getBoundingClientRect().bottom) : 0;
  }
  // 一度で動かす(サイトの CSS が html を「なめらか」にしているので、その間だけ外す)
  function jump(fn) {
    var h = document.documentElement, old = h.style.scrollBehavior;
    h.style.scrollBehavior = "auto";
    fn();
    h.style.scrollBehavior = old;
  }

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} }
  var rec = load();
  rec.seen = rec.seen || [];

  var order = [], idx = 0, score = 0, ren = 0, renMax = 0;

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function pics(names) { return names.map(function (n) { return '<img src="' + img + n + '.svg" alt="">'; }).join(""); }

  function tpl(name) {
    var t = root.querySelector('template[data-kg-t="' + name + '"]');
    box.innerHTML = "";
    box.appendChild(t.content.cloneNode(true));
    var go = box.querySelector("[data-kg-go]");
    if (go) setTimeout(function () { go.focus({ preventScroll: true }); }, 30);
    return box;
  }
  function seenLine(el) {
    var n = el.querySelector("[data-kb-seen-n]");
    if (n) n.textContent = rec.seen.length;
  }
  function hud() {
    noEl.textContent = Math.min(idx + 1, N);
    okEl.textContent = score;
    renEl.textContent = ren;
  }

  // おに: 24組ぜんぶ・1もん5びょう・まちがいか時間ぎれが2回で おしまい。当たったら、すぐ つぎへ(まちがえたときだけ、答えを読める)
  var ONI = window.kdOni, oni = false, ONI_SEC = 5;
  function startOni() {
    oni = true;
    ONI.begin({ life: 2, all: all.length });
    order = shuffle(all.map(function (q, i) { return i; }));
    idx = 0; score = 0; ren = 0; renMax = 0;
    kyoku("kangae");
    oto("start");
    show();
  }
  function oniEnd(win) { ONI.show(box, win, startOni, showStart); }
  function showStart() {
    oni = false; ONI.off();
    var el = tpl("start");
    ONI.wire(el, startOni, showStart);
    if (rec.best != null) {
      var b = el.querySelector("[data-kg-best]");
      b.hidden = false;
      b.querySelector("[data-kg-best-n]").textContent = rec.best;
    }
    seenLine(el);
    el.querySelector("[data-kg-go]").addEventListener("click", start);
  }
  function start() {
    oni = false; ONI.off();
    // まだ見ていない組を先に出す
    var fresh = [], old = [];
    all.forEach(function (q, i) { (rec.seen.indexOf(i) < 0 ? fresh : old).push(i); });
    order = shuffle(fresh).concat(shuffle(old)).slice(0, N);
    shuffle(order);
    idx = 0; score = 0; ren = 0; renMax = 0;
    kyoku("kangae");
    oto("start");
    hud();
    show();
  }

  function show() {
    hud();
    var qi = order[idx];
    var q = all[qi];
    mae(idx);
    var kind = q.getAttribute("data-kind");
    var cs = shuffle(Array.prototype.slice.call(q.querySelectorAll(".c")));
    box.innerHTML =
      '<p class="kb-q-t" id="kb-q">' + q.querySelector(".q").innerHTML + "</p>" +
      '<div class="kb-cards" role="group" aria-labelledby="kb-q"></div>' +
      '<div class="kb-after" aria-live="polite"></div>';
    var wrap = box.querySelector(".kb-cards");
    var nums = cs.map(function (c) { return parseFloat(c.getAttribute("data-n")); });
    var best = kind === "old" ? Math.min.apply(null, nums) : Math.max.apply(null, nums);
    var buttons = cs.map(function (c, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "kb-c kb-c--" + i;
      b.innerHTML = '<span class="kb-name">' + c.querySelector("b").innerHTML + '</span><span class="kb-n">?</span>';
      b.addEventListener("click", function () { choose(i); });
      wrap.appendChild(b);
      return b;
    });
    setTimeout(function () { buttons[0].focus({ preventScroll: true }); }, 30);
    // 問いと2まいの札が見えるように。前の問いで下へ動いたままなら、遊ぶ場所の上まで戻す(スマホでは、答えのあとに下へ動くため)
    // 戻すのは一度で(なめらかに動かすと、動いているあいだに札をおして、止まった所がずれる)。答えのあとの下への動きが続いていたら、先に止める
    jump(function () {
      window.scrollTo(0, window.scrollY);
      var rr = root.getBoundingClientRect();
      if (rr.top < topLine() || wrap.getBoundingClientRect().bottom > window.innerHeight) root.scrollIntoView({ block: "start" });
    });

    if (oni) ONI.clock(ONI_SEC, function () { choose(-1); });
    function choose(i) {   // i が -1 は、おにの時間ぎれ
      ONI.stop();
      var dead = false;
      var ok = nums[i] === best;
      if (ok) { score++; ren++; renMax = Math.max(renMax, ren); } else { ren = 0; }
      oto(ok ? "ok" : "ng");
      if (rec.seen.indexOf(qi) < 0) { rec.seen.push(qi); save(); }
      hud();
      buttons.forEach(function (b, j) {
        b.disabled = true;
        b.querySelector(".kb-n").innerHTML = cs[j].querySelector("span").innerHTML;
        b.classList.add("kb-open");
        if (nums[j] === best) b.classList.add("ok");
        else if (j === i) b.classList.add("ng");
      });
      if (i >= 0) buttons[i].classList.add("kb-picked");
      if (oni) {
        if (ok) {
          ONI.n(score);
          setTimeout(function () { if (!oni) return; idx++; if (idx < order.length) show(); else oniEnd(true); }, 550);
          return;
        }
        dead = ONI.miss();
      }
      var after = box.querySelector(".kb-after");
      var react = ok ? pick([["memou-banzai", "ayu-haneru"], ["memou-warau", "ayu-yorokobu"], ["memou-kirakira", "ayu-love"]])
                     : pick([["memou-gakkuri", "ayu-shonbori"], ["memou-kashige", "ayu-kangaeru"]]);
      var more = q.querySelector(".m");
      var ph = photo(q.querySelector(".ph"));
      after.className = "kb-after" + (ph ? " kb-after--ph" : "");
      after.innerHTML =
        graph(kind, nums, cs) + ph +
        '<div class="kq-react ' + (ok ? "ok" : "ng") + '" aria-hidden="true">' + pics(react) + "</div>" +
        '<div class="kq-res ' + (ok ? "ok" : "ng") + '"><b>' + (ok ? (ren >= 3 ? ren + "れんぞく せいかい！" : "せいかい！") : "ざんねん！") + "</b>" +
        q.querySelector(".e").innerHTML + (more ? " " + more.outerHTML : "") + "</div>" +
        '<button type="button" class="kq-next">' + (!oni && idx + 1 < N || oni && !dead && idx + 1 < order.length ? "つぎのもんだい" : "けっかをみる") + "</button>";
      requestAnimationFrame(function () {
        after.querySelectorAll("[data-w]").forEach(function (bar) { bar.style.width = bar.getAttribute("data-w"); });
        after.querySelectorAll("[data-left]").forEach(function (dot) { dot.style.left = dot.getAttribute("data-left"); });
      });
      var nx = after.querySelector(".kq-next");
      nx.addEventListener("click", function () { if (dead) { oniEnd(false); return; } idx++; if (oni && idx >= order.length) { oniEnd(true); return; } if (oni || idx < N) { oto("tap"); show(); } else end(); });
      setTimeout(function () { nx.focus({ preventScroll: true }); }, 30);
      // 答えと「つぎのもんだい」が画面の下に出たら、見えるところまで動かす(スマホで、ボタンが画面の外になっていた)
      requestAnimationFrame(function () {
        var down = nx.getBoundingClientRect().bottom + 12 - window.innerHeight;
        if (down > 0) window.scrollBy({ top: down, behavior: how });
      });
    }

    // ← → で、カードをえらびなおす
    wrap.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      var j = buttons.indexOf(document.activeElement);
      if (j < 0) return;
      e.preventDefault();
      buttons[(j + (e.key === "ArrowRight" ? 1 : buttons.length - 1)) % buttons.length].focus();
    });
  }

  // 答えの写真(在る組だけ)。大きさを先に書いて、読みこむあいだも下のボタンが動かないようにする
  function photo(p) {
    if (!p) return "";
    return '<figure class="kb-ph"><img src="' + img + "kurabe/" + p.getAttribute("data-f") + '.webp" width="960" height="540" alt="' + p.getAttribute("data-alt") + '">' +
      "<figcaption>" + p.innerHTML + "</figcaption></figure>";
  }
  // つぎの問題の写真を、先に読んでおく
  function mae(i) {
    var p = i < order.length && all[order[i]].querySelector(".ph");
    if (p) new Image().src = img + "kurabe/" + p.getAttribute("data-f") + ".webp";
  }

  // くらべるグラフ。年(古いのは、どっち?)は、左が古い年の線の上に、点を2つ置く
  function graph(kind, nums, cs) {
    var names = cs.map(function (c) { return c.querySelector("b").innerHTML; });
    var vals = cs.map(function (c) { return c.querySelector("span").innerHTML; });
    if (kind === "old") {
      var lo = Math.min.apply(null, nums), hi = Math.max.apply(null, nums);
      var pad = Math.max(10, (hi - lo) * 0.15);
      var a = lo - pad, z = hi + pad;
      return '<div class="kb-line" aria-hidden="true"><span class="kb-line-l">←むかし</span><span class="kb-line-r">いま→</span>' +
        nums.map(function (n, i) {
          return '<span class="kb-dot kb-dot--' + i + '" style="left:50%" data-left="' + ((n - a) / (z - a) * 100).toFixed(1) + '%"><i></i><em>' + vals[i] + "</em></span>";
        }).join("") + "</div>";
    }
    var mx = Math.max.apply(null, nums);
    return '<div class="kb-bars" aria-hidden="true">' + nums.map(function (n, i) {
      var w = Math.max(2, n / mx * 100).toFixed(1) + "%";
      return '<div class="kb-bar kb-bar--' + i + '"><span class="kb-bar-n">' + names[i] + '</span><span class="kb-bar-t"><span class="kb-bar-f" style="width:0" data-w="' + w + '"></span></span><span class="kb-bar-v">' + vals[i] + "</span></div>";
    }).join("") + "</div>";
  }

  function end() {
    var isNew = rec.best == null || score > rec.best;
    if (isNew) { rec.best = score; save(); }
    kyoku();
    oto(isNew ? "best" : "end");
    var el = tpl("end");
    el.querySelector("[data-kg-res]").textContent = score;
    el.querySelector("[data-kg-ren-max]").textContent = renMax;
    el.querySelector("[data-kg-new]").hidden = !isNew;
    var two = score === N ? ["memou-kirakira", "ayu-love"] : score >= N * 0.6 ? ["memou-ouen", "ayu-yorokobu"] : ["memou-ouen", "ayu-kirakira"];
    el.querySelector("[data-kb-end-img]").innerHTML = pics(two);
    seenLine(el);
    el.querySelector("[data-kg-go]").addEventListener("click", start);
    ONI.wire(el, startOni, showStart);
    // ランキングの欄(kids-game-rank.js)に知らせる。送るかは、遊んだ人が決める
    document.dispatchEvent(new CustomEvent("kd-game-end", { detail: { board: "kurabe", score: score, card: el.querySelector(".kg-card") || el } }));
  }

  hud();
  showStart();
})();
