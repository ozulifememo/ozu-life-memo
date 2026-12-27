// こども大洲の「ゲームのへや」(kids/game/index.html)。それぞれのゲームが、この端末の中(localStorage)に残した記録を読んで、数字を入れるだけ。
// 字はすべて HTML の中。どこへも送らない。書きかえもしない。
(function () {
  var root = document.querySelector(".kh");
  if (!root) return;
  function load(key) { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { return null; } }
  function len(a) { return Array.isArray(a) ? a.length : 0; }
  var sum = 0;
  var KEY = { nobori: "kd-game-nobori2", rhythm: "kd-game-rhythm2" };   // 「kd-game-名前」でない名前で覚えているゲーム
  var R = {
    // 川のぼりは、記録の数え方を変えた(ぶつかっても終わらない。記録は源流までの時間)ので、新しい名前で覚えている。スタンプは、前の名前の物も数える
    nobori: function (d) {
      var st = d && Array.isArray(d.st) ? d.st : (load("kd-game-nobori") || {}).st;
      if (!(len(st) || (d && d.sec))) return null;
      sum += len(st);
      return { st: len(st), sec: d && d.sec };
    },
    kurabe: function (d) {
      if (!d || !(len(d.seen) || d.best)) return null;
      sum += len(d.seen);
      return { best: d.best || 0, seen: len(d.seen) };
    },
    eawase: function (d) {
      if (!d || !(len(d.zukan) || d.best)) return null;
      sum += len(d.zukan);
      var b = d.best || {};
      return { zukan: len(d.zukan), b6: b["6"] || "-", b8: b["8"] || "-" };
    },
    karuta: function (d) {
      if (!d || !(len(d.zukan) || d.best)) return null;
      sum += len(d.zukan);
      var b = d.best || {};
      return { zukan: len(d.zukan), n: b.n || 0, s: b.s || 0 };
    },
    shiro: function (d) {
      if (!d || !d.best) return null;
      return { m: d.best.m, s: d.best.s };
    },
    gomi: function (d) {
      if (!d || !(len(d.zukan) || d.best !== undefined)) return null;
      sum += len(d.zukan);
      return { zukan: len(d.zukan), best: d.best || 0 };
    },
    senro: function (d) {
      if (!d || !d.best) return null;
      return { s: d.best.s, t: d.best.t };
    },
    // リズムも、記録の数え方を変えた(ミスをしても終わらない。記録は、むずかしさごとの てん)ので、新しい名前で覚えている。みつけたことばは、前の名前の物も数える
    rhythm: function (d) {
      var found = d && Array.isArray(d.found) ? d.found : (load("kd-game-rhythm") || {}).found;
      var hi = (d && d.hi) || {}, best = Math.max(hi.e || 0, hi.n || 0, hi.h || 0);
      if (!(best || len(found))) return null;
      sum += len(found);
      return { best: best, found: len(found) };
    },
    kuri: function (d) {
      if (!d || !d.best) return null;
      return { best: d.best };
    },
    hoshi: function (d) {
      if (!d || !d.best) return null;
      return { m: d.best.m, s: d.best.s };
    },
    sugoroku: function (d) {
      if (!d || !(len(d.seen) || d.best)) return null;
      sum += len(d.seen);
      return { seen: len(d.seen), best: d.best, sec: d.best };
    },
    akabashi: function (d) {
      if (!d || !d.best) return null;
      return { best: d.best };
    },
    machigai: function (d) {
      if (!d || !d.best) return null;
      return { m: d.best.m, s: d.best.s };
    },
    // typing の記録は、むずかしさごとの 字の数
    typing: function (d) {
      var hi = (d && d.hi) || {};
      if (!(hi.e || hi.n || hi.h)) return null;
      return { e: hi.e || "-", n: hi.n || "-", h: hi.h || "-" };
    },
    // mukashi の記録は、むずかしさごとの せいかいの数
    mukashi: function (d) {
      var b = (d && d.best) || {};
      if (b.e === undefined && b.n === undefined) return null;
      return { e: b.e === undefined ? "-" : b.e, n: b.n === undefined ? "-" : b.n };
    }
  };
  Object.keys(R).forEach(function (k) {
    var box = root.querySelector('[data-kh="' + k + '"]');
    if (!box) return;
    var v = R[k](load(KEY[k] || "kd-game-" + k));
    if (!v) return;
    box.querySelector("[data-kh-none]").hidden = true;
    box.querySelector("[data-kh-has]").hidden = false;
    var sec = box.querySelector("[data-kh-sec]");
    if (sec && v.sec) sec.hidden = false;
    box.querySelectorAll("[data-v]").forEach(function (b) {
      var x = v[b.getAttribute("data-v")];
      if (x !== undefined && x !== null) b.textContent = x;
    });
  });
  root.querySelector("[data-kh-sum]").textContent = sum;
  // おにに かったゲームの数(kids-game-oni.js が残した記録)
  var oni = load("kd-game-oni") || {}, oe = root.querySelector("[data-kh-oni]");
  if (oe) oe.textContent = Object.keys(oni).filter(function (k) { return oni[k] && oni[k].w > 0; }).length;
})();
