// こども大洲のやさしい版の読み上げ。「きく」を押したときだけ、このサイトの中の音(MP3)を取りに行く。
// 読んでいる文に印(kd-now)を付け、画面の外に出たら、そっと動かす。文をたたくと、そこから読む(一度「きく」を押したあと)。
// 外へは何も送らない。好み(ゆっくり)だけを、この端末の中(localStorage)に残す。
// 音と文の時刻は private-notes/kids/koe_yomiage.py が作り、build.py がページに入れる(data-kd-t は文ごとの始まりの秒)。
(function () {
  var box = document.querySelector("[data-kd-koe]");
  if (!box) return;
  var probe = document.createElement("audio");
  if (!probe.canPlayType || !probe.canPlayType("audio/mpeg")) { box.hidden = true; return; }   // 鳴らせない端末では、ボタンを出さない

  var src = box.getAttribute("data-kd-koe");
  var times = (box.getAttribute("data-kd-t") || "").split(",").map(Number);
  var play = box.querySelector("[data-kd-koe-play]");
  var label = box.querySelector(".kd-koe-l");
  var slow = box.querySelector("[data-kd-koe-slow]");
  var parts = {};
  document.querySelectorAll(".kd-k").forEach(function (el) {
    var k = +el.getAttribute("data-k");
    (parts[k] = parts[k] || []).push(el);
  });
  var audio = null, cur = -1, userAt = 0, selfUntil = 0;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function rate() { return get("kd-koe-slow") === "on" ? 0.85 : 1; }

  function state(s) {
    // s: idle / play / pause / end
    var words = { idle: "きく", play: "とめる", pause: "つづきから", end: "もういちど" };
    label.textContent = words[s];
    play.setAttribute("aria-pressed", s === "play" ? "true" : "false");
    box.classList.toggle("kd-koe--play", s === "play");
    document.documentElement.classList.toggle("kd-koe-on", s === "play" || s === "pause");
  }

  function mark(i) {
    if (i === cur) return;
    if (parts[cur]) parts[cur].forEach(function (el) { el.classList.remove("kd-now"); });
    cur = i;
    if (!parts[cur]) return;
    parts[cur].forEach(function (el) { el.classList.add("kd-now"); });
    var el = parts[cur][0];
    var r = el.getBoundingClientRect();
    var h = window.innerHeight || document.documentElement.clientHeight;
    // 子どもが自分で画面を動かしたあとの4秒は、こちらからは動かさない
    if ((r.top < 70 || r.bottom > h - 70) && Date.now() - userAt > 4000) {
      selfUntil = Date.now() + 1200;
      el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    }
  }

  function where(t) {
    var lo = 0, hi = times.length - 1, ans = 0;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (times[mid] <= t + 0.08) { ans = mid; lo = mid + 1; } else { hi = mid - 1; }
    }
    return ans;
  }

  function make() {
    audio = new Audio();
    audio.preload = "auto";
    audio.src = src;
    audio.defaultPlaybackRate = audio.playbackRate = rate();
    audio.addEventListener("timeupdate", function () { mark(where(audio.currentTime)); });
    audio.addEventListener("seeked", function () { mark(where(audio.currentTime)); });
    audio.addEventListener("play", function () { state("play"); });
    audio.addEventListener("pause", function () { if (!audio.ended) state("pause"); });
    audio.addEventListener("ended", function () { mark(-1); state("end"); });
    audio.addEventListener("error", function () {
      mark(-1);
      state("idle");
      label.textContent = "きけませんでした";
    });
  }

  function go(t) {
    if (!audio) make();
    if (typeof t === "number") {
      try { audio.currentTime = t; } catch (e) {}
      mark(where(t));
    }
    audio.playbackRate = rate();
    var p = audio.play();
    if (p && p.catch) p.catch(function () { state("pause"); });
  }

  play.addEventListener("click", function () {
    if (audio && !audio.paused) { audio.pause(); return; }
    go(audio && audio.ended ? 0 : undefined);
  });

  function slowShow() { slow.setAttribute("aria-pressed", rate() < 1 ? "true" : "false"); }
  slow.addEventListener("click", function () {
    set("kd-koe-slow", rate() < 1 ? "off" : "on");
    if (audio) { audio.defaultPlaybackRate = audio.playbackRate = rate(); }
    slowShow();
  });
  slowShow();

  // 文をたたくと、そこから読む(「きく」を一度押したあとだけ。リンクやボタンは、ふだんどおり)
  document.addEventListener("click", function (ev) {
    if (!audio) return;
    if (!ev.target.closest || ev.target.closest("a, button, summary, .kd-koe")) return;
    var el = ev.target.closest(".kd-k");
    if (!el) {                      // 文と文のすきま・行の頭をたたいたときは、その段落(行)の最初の文から
      var b = ev.target.closest("p, li, h1, h2, h3");
      el = b ? b.querySelector(".kd-k") : null;
    }
    if (!el) return;
    var k = +el.getAttribute("data-k");
    if (times[k] >= 0) go(Math.max(0, times[k] - 0.05));
  });
  // 人が画面を動かしたか(指・ホイール・キー・スクロールバー)。こちらが動かしている間の scroll は数えない
  ["wheel", "touchmove", "keydown"].forEach(function (n) {
    window.addEventListener(n, function () { userAt = Date.now(); }, { passive: true });
  });
  window.addEventListener("scroll", function () {
    var now = Date.now();
    if (now < selfUntil) selfUntil = now + 250;   // なめらかに動いている間は、のばす
    else userAt = now;
  }, { passive: true });

  state("idle");
  box.removeAttribute("data-kd-wait");      // 場所はページを開いたときからとってある。見えるようにするだけ(下はずれない)
})();
