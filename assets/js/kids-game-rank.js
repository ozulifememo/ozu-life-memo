// こども大洲のゲームの「ランキング」(みんなの記録)。ゲームのページの <section class="kg-rank" data-rank="ボード"> を動かす。
// 送るのは、遊んだ人が「ランキングにのせる」をおしたときだけ。送る物は、ボード・ニックネーム・記録の数だけ。
// 見せるのは「ランキングを見る」をおしたときと、のせたあとだけ(ページを開いただけでは、どこにもつながない)。
// 字はすべて HTML の中(template)。JS が作る字は、数字と、遊んだ人が入れたニックネームだけ(textContent で入れる)。
(function () {
  var API = window.KD_RANK_API || "https://ozu-kids-rank.ozu-kids-rank.workers.dev";
  var sec = document.querySelector(".kg-rank[data-rank]");
  if (!sec || !API) return;
  var boards = sec.getAttribute("data-rank").split(/\s+/);
  var board = boards[0];
  var send = sec.querySelector("[data-rank-send]");
  var mine = sec.querySelector("[data-rank-mine]");
  var input = sec.querySelector("[data-rank-name]");
  var go = sec.querySelector("[data-rank-go]");
  var msg = sec.querySelector("[data-rank-msg]");
  var view = sec.querySelector("[data-rank-view]");
  var list = sec.querySelector("[data-rank-list]");
  var none = sec.querySelector("[data-rank-none]");
  var open = sec.querySelector("[data-rank-open]");
  var tabs = Array.prototype.slice.call(sec.querySelectorAll("[data-rank-tab]"));
  var NAME_KEY = "kd-rank-name", TIME_KEY = "kd-rank-t", WAIT = 20000;
  var pending = null, busy = false;
  sec.hidden = false;

  function t(name) { return sec.querySelector('template[data-rank-m="' + name + '"]').content.cloneNode(true); }
  function say(name, pos) {
    msg.innerHTML = "";
    msg.appendChild(t(name));
    if (pos) { var p = t("pos"); p.querySelector("[data-rank-pos]").textContent = pos; msg.appendChild(p); }
    msg.className = "kg-rank-msg kg-rank-msg--" + name;
  }
  // 記録の数を、そのボードの書き方(template data-rank-fmt)で見せる
  function fmt(b, score, sub) {
    var f = sec.querySelector('template[data-rank-fmt="' + b + '"]').content.cloneNode(true);
    var s = f.querySelector("[data-s]");
    var div = Number(s.getAttribute("data-div") || 1);
    s.textContent = div > 1 ? (score / div).toFixed(1) : String(score);
    var part = f.querySelector("[data-sub-part]");
    if (sub === null || sub === undefined) { if (part) part.remove(); }
    else { var u = f.querySelector("[data-u]"); if (u) u.textContent = String(sub); }
    var w = document.createElement("span");
    w.appendChild(f);
    return w;
  }
  function cleanName(s) {
    var n = (s || "").normalize ? s.normalize("NFKC").trim() : String(s).trim();
    return /^[\u3041-\u3096\u30A1-\u30FA\u30FC0-9A-Za-z]{1,6}$/.test(n) ? n : null;
  }
  try { input.value = localStorage.getItem(NAME_KEY) || ""; } catch (e) {}

  // ゲームが終わったら、その記録をのせるかを、終わりの札の中で聞く
  document.addEventListener("kd-game-end", function (e) {
    var d = e.detail || {};
    if (boards.indexOf(d.board) < 0) return;
    pending = { b: d.board, score: d.score, sub: d.sub === undefined ? null : d.sub };
    mine.innerHTML = "";
    mine.appendChild(fmt(d.board, d.score, pending.sub));
    msg.innerHTML = "";
    go.disabled = false;
    send.hidden = false;
    (d.card || sec).appendChild(send);
  });
  // 次のゲームをはじめたら、聞くのをやめる
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("[data-kg-go], [data-ke-n]") && !send.contains(e.target)) { send.hidden = true; pending = null; }
  });

  function post() {
    if (!pending || busy) return;
    var name = cleanName(input.value);
    if (!name) { say("name"); input.focus(); return; }
    var last = 0;
    try { last = Number(localStorage.getItem(TIME_KEY) || 0); } catch (e) {}
    if (Date.now() - last < WAIT) { say("busy"); return; }
    busy = true;
    go.disabled = true;
    var body = { b: pending.b, name: name, score: pending.score };
    if (pending.sub !== null) body.sub = pending.sub;
    fetch(API + "/score", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        busy = false;
        if (j && j.ok) {
          try { localStorage.setItem(NAME_KEY, name); localStorage.setItem(TIME_KEY, String(Date.now())); } catch (e) {}
          var b = pending.b;
          pending = null;
          say("ok", j.pos && j.pos <= 100 ? j.pos : 0);
          show(b);
        } else {
          go.disabled = false;
          say(j && ["name", "word", "busy", "range"].indexOf(j.err) >= 0 ? j.err : "net");
        }
      })
      .catch(function () { busy = false; go.disabled = false; say("net"); });
  }
  go.addEventListener("click", post);
  input.addEventListener("keydown", function (e) { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); post(); } });
  input.addEventListener("keyup", function (e) { e.stopPropagation(); });

  // 上位10件を見せる
  function show(b) {
    board = b;
    tabs.forEach(function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-rank-tab") === b ? "true" : "false"); });
    view.hidden = false;
    view.setAttribute("aria-busy", "true");
    fetch(API + "/top?b=" + encodeURIComponent(b))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        view.removeAttribute("aria-busy");
        list.innerHTML = "";
        var rows = (j && j.rows) || [];
        none.hidden = rows.length > 0;
        rows.forEach(function (r, i) {
          var li = document.createElement("li");
          var n = document.createElement("span"); n.className = "kg-rank-n"; n.textContent = i + 1;
          var nm = document.createElement("span"); nm.className = "kg-rank-name"; nm.textContent = r.name;
          var rc = fmt(b, r.score, r.sub); rc.className = "kg-rank-rec";
          var dy = document.createElement("span"); dy.className = "kg-rank-day"; dy.textContent = String(r.day || "").replace(/-/g, "/");
          li.appendChild(n); li.appendChild(nm); li.appendChild(rc); li.appendChild(dy);
          list.appendChild(li);
        });
        open.hidden = true;
      })
      .catch(function () {
        view.removeAttribute("aria-busy");
        list.innerHTML = "";
        none.hidden = true;
        var p = document.createElement("li");
        p.className = "kg-rank-err";
        p.appendChild(t("net"));
        list.appendChild(p);
      });
  }
  open.addEventListener("click", function () { show(board); });
  tabs.forEach(function (x) { x.addEventListener("click", function () { show(x.getAttribute("data-rank-tab")); }); });
})();
