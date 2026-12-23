// こども大洲のゲーム「お・お・ず! ことばリズム」(kids/game/rhythm.html)。
// 1語=1小節(4拍)。メモうが ことばの字を、さいごの1字の前まで言う(1・2拍目。4字・5字は半拍ずつ)。
// こどもは3拍目に、さいごの字をボタンからおす(曲のいちばん強い「タ」の所。おした音がその「タ」になる)。4拍目は休み。
// 目で合わせる流れる玉は使わない。メモうの声と曲のノリでおす。はじめと、新しい形が出る前に「おてほん」(であゆが自分で答える)。
// 択は 3つ→4つ→5つ。ことばは 3字→4字→5字。とちゅうから「ため」(1拍まってから おす)。5語ごとに速く、場所がかわる。
// ミス(ちがう字・はやい・おそい・おさない)で、おしまい。であゆが まちがいの字を言って、川に落ちる。
// 時計: 音ありは AudioContext の時刻。絵と判定は getOutputTimestamp で「いま聞こえている時刻」にそろえる(スピーカーの遅れの分)。
//       音なしは performance.now。おした時刻は pointerdown・keydown の event.timeStamp(処理が遅れても、おした時刻で測る)。
// 字はすべて HTML の中(ふりがなが付く)。JS が作る字は、ひらがな・数字・記号だけ。
// 音楽と こうか音は Web Audio で、ここで作る。声は1つの mp3(koe.mp3)を「はじめる」をおしてから取りに行く。
// 記録・みつけたことば・ずれの直しは、この端末の中(localStorage)だけ。どこへも送らない。
(function () {
  "use strict";
  var root = document.querySelector(".kg-rz");
  if (!root) return;
  var KEY = "kd-game-rhythm";
  var D = JSON.parse(root.querySelector("[data-rz-data]").textContent);
  var IMG = root.getAttribute("data-img") || "../../assets/img/kids/";
  var ROOT = IMG.replace(/assets\/img\/kids\/$/, "");
  function $(s, el) { return (el || root).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || root).querySelectorAll(s)); }
  var stage = $("[data-rz-stage]"), box = $("[data-rz-box]"), boardEl = $("[data-rz-board]"), cells = $$(".rz-cell", boardEl);
  var dots = $$("[data-rz-dots] i"), tagEl = $("[data-rz-tag]"), waterEl = $("[data-rz-water]"), fogEl = $("[data-rz-fog]");
  var memou = $("[data-rz-memou]"), ayu = $("[data-rz-ayu]"), judgeEl = $("[data-rz-judge]"), banner = $("[data-rz-banner]");
  var fx = $("[data-rz-fx]"), scname = $("[data-rz-scname]"), pad = $("[data-rz-pad]");
  var btns = $$("[data-rz-b]"), keyEls = btns.map(function (b) { return b.querySelector(".rz-k"); }), hintEls = btns.map(function (b) { return b.querySelector("small"); });
  var nEl = $("[data-rz-n]"), lvEl = $("[data-rz-lv]"), bestEl = $("[data-rz-best]"), sndBtn = $("[data-rz-snd]");
  var pool = $("[data-rz-pool]"), scenes = $$(".rz-sc");
  var zukan = document.querySelector("[data-rz-zukan]");
  var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (calm) root.classList.add("rz-calm");

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} }
  var rec = load();
  if (!Array.isArray(rec.found)) rec.found = [];
  if (!rec.cal || typeof rec.cal !== "object") rec.cal = { a: 0, v: 0 };
  if (rec.snd !== 0) rec.snd = 1;
  rec.best = rec.best || 0;
  var ALL = Object.keys(D.k).length;
  function poolHtml(sel) { var e = pool.querySelector(sel); return e ? e.innerHTML : ""; }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  // ───────── 面(5語ごと) ─────────
  // bpm=速さ・n=ボタンの数・lens=出ることばの字の数・tame=「ため」の出やすさ・sc=場面・key=調・sw=はねるリズム・intro=はじめに おてほん
  var PER = 5;
  var ST = [
    { bpm: 84, n: 3, lens: [3], tame: 0, sc: 0, key: 0, intro: "l3" },
    { bpm: 90, n: 3, lens: [3], tame: 0, sc: 1, key: 1 },
    { bpm: 94, n: 4, lens: [3, 4], tame: 0, sc: 2, key: 2, intro: "l4" },
    { bpm: 98, n: 4, lens: [3, 4], tame: 0.34, sc: 3, key: 3, intro: "tame" },
    { bpm: 102, n: 5, lens: [3, 4, 5], tame: 0.25, sc: 4, key: 4, intro: "l5" },
    { bpm: 106, n: 5, lens: [3, 4, 5], tame: 0.25, sc: 5, key: 5, sw: 1 }
  ];
  function stp(s) {
    if (s < ST.length) return ST[s];
    var e = s - ST.length + 1;
    return { bpm: Math.min(140, 106 + 6 * e), n: 5, lens: [3, 4, 5], tame: 0.3, sc: 3 + (e % 3), key: 3 + (e % 3), sw: e % 2 ? 0 : 1 };
  }
  // メモうが言う所(拍)。3字=1・2拍目、4字=1拍目と2拍目の表・裏、5字=半拍ずつ4つ。おすのは3拍目(ためのときは4拍目)
  var CALL = { 3: [0, 1], 4: [0, 1, 1.5], 5: [0, 0.5, 1, 1.5] };
  // ぴったり・いい・セーフ(秒)。速くなっても、1拍の3割より広くしない
  function wins(spb) { var safe = Math.min(0.2, 0.3 * spb), ii = Math.min(0.12, 0.6 * safe); return { safe: safe, ii: ii, pit: Math.min(0.06, 0.5 * ii) }; }
  var SW = 0.16;                                // はねるリズム: 裏の音を 1拍の0.66 の所へ
  function swp(bar, p) {
    if (!bar.sw) return p;
    var b = Math.floor(p + 1e-9), f = p - b, m = 0.5 + SW;
    if (f < 1e-6) return p;
    return b + (f <= 0.5 ? f / 0.5 * m : m + (f - 0.5) / 0.5 * (1 - m));
  }
  function barT(bar, p) { return bar.t0 + swp(bar, p) * bar.spb; }

  // ───────── 時計 ─────────
  var ctx = null, offs = [], off = 0, audio = false;
  function pnow() { return performance.now() / 1000; }
  function sample() {
    if (!audio || !ctx) return;
    var est = null;
    if (ctx.getOutputTimestamp) {
      try { var ts = ctx.getOutputTimestamp(); if (ts && ts.contextTime > 0 && ts.performanceTime > 0) est = ts.contextTime - ts.performanceTime / 1000; } catch (e) {}
    }
    if (est === null) est = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0) - pnow();
    offs.push(est);
    if (offs.length > 41) offs.shift();
    var s = offs.slice().sort(function (a, b) { return a - b; });
    off = s[s.length >> 1];
  }
  function now() { return pnow() + (audio ? off : 0); }
  function evT(e) {
    var p = pnow(), ts = e && e.timeStamp;
    var t = (ts > 0 && Math.abs(ts / 1000 - p) < 0.5) ? ts / 1000 : p;
    return t + (audio ? off : 0);
  }
  function calOf() { return ((audio ? rec.cal.a : rec.cal.v) || 0) / 1000; }
  function ahead() { return audio ? ctx.currentTime : pnow(); }

  // ───────── 音 ─────────
  var master = null, music = null, voiceBus = null, sfxBus = null, noiseBuf = null, live = [];
  var koeBuf = null, koeP = null, koeShift = 0;
  function ensureAudio() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC({ latencyHint: "interactive" }); } catch (e) { try { ctx = new AC(); } catch (e2) { return null; } }
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.15;
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(comp); comp.connect(ctx.destination);
    music = ctx.createGain(); music.connect(master);
    voiceBus = ctx.createGain(); voiceBus.gain.value = 1.15; voiceBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  function unlock() {                          // iPhone などで、おした時に1回 音を出しておく(無音)
    try { var s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0); } catch (e) {}
  }
  function track(n, t) { live.push({ n: n, t: t }); if (live.length > 600) live = live.filter(function (x) { return x.t > ctx.currentTime - 3; }); }
  function hush() {                            // 先に入れてあった音を止め、曲を小さくして消す(声と こうか音の鳴っている分は残す)
    if (!ctx) return;
    var t = ctx.currentTime;
    live.forEach(function (x) { if (x.t > t + 0.004) { try { x.n.stop(0); } catch (e) {} } });
    live = [];
    music.gain.cancelScheduledValues(t); music.gain.setValueAtTime(music.gain.value, t); music.gain.linearRampToValueAtTime(0, t + 0.14);
  }
  function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function osc(type, f, t, bus, peak, a, dec, f2, glide) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + (glide || (a + dec) * 0.8));
    env(g, t, a, peak, dec); o.connect(g); g.connect(bus); o.start(t); o.stop(t + a + dec + 0.05); track(o, t);
    return o;
  }
  function noise(t, bus, peak, ftype, ff, q, dec) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = ftype; f.frequency.value = ff; f.Q.value = q || 1;
    env(g, t, 0.002, peak, dec); s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dec + 0.05); track(s, t);
  }
  // たいこ・ハイハット・シェイカー・ぼうの音・タム・シンバル
  function kick(t, v) { osc("sine", 140, t, music, 0.95 * v, 0.002, 0.32, 46, 0.1); noise(t, music, 0.14 * v, "lowpass", 1800, 0.7, 0.012); }
  function hat(t, v) { noise(t, music, 0.1 * v, "highpass", 8200, 0.7, 0.028); }
  function shaker(t, v) { noise(t, music, 0.06 * v, "bandpass", 6200, 1.3, 0.045); }
  function stick(t, v) { noise(t, music, 0.5 * v, "bandpass", 3200, 4, 0.03); osc("square", 1800, t, music, 0.04 * v, 0.001, 0.02); }
  function tom(t, f, v) { osc("sine", f, t, music, 0.55 * v, 0.002, 0.2, f * 0.62, 0.14); noise(t, music, 0.08 * v, "lowpass", 900, 0.8, 0.03); }
  function taiko(t, v) { osc("sine", 120, t, music, 0.8 * v, 0.003, 0.42, 58, 0.14); noise(t, music, 0.22 * v, "lowpass", 500, 0.8, 0.06); }
  function crash(t, v) { noise(t, music, 0.13 * v, "highpass", 4800, 0.6, 1.1); }
  // 「タ」: 3拍目の強い音。本番は、こどもがおした音がこれになる
  function ta(t, v, bus) {
    bus = bus || sfxBus;
    noise(t, bus, 0.5 * v, "bandpass", 1900, 0.9, 0.11);
    osc("triangle", 230, t, bus, 0.26 * v, 0.001, 0.08, 150, 0.06);
    noise(t + 0.009, bus, 0.32 * v, "bandpass", 1250, 1.6, 0.02);
    noise(t + 0.02, bus, 0.28 * v, "bandpass", 1250, 1.6, 0.03);
  }
  function mok(t, f, v) { osc("sine", f, t, music, 0.12 * v, 0.004, 0.28); osc("sine", f * 4, t, music, 0.02 * v, 0.002, 0.06); }
  function bassN(t, f, v, len) { osc("triangle", f, t, music, 0.24 * v, 0.006, len || 0.26); osc("sine", f / 2, t, music, 0.16 * v, 0.006, len || 0.26); }
  function padC(t, fs, dur, v) { fs.forEach(function (f) { osc("triangle", f, t, music, 0.03 * v, 0.07, dur); }); }
  function pop(t) { osc("sine", 760, t, sfxBus, 0.18, 0.002, 0.1, 1150, 0.05); }
  function chime(t, f) { osc("sine", f, t, sfxBus, 0.12, 0.003, 0.3); osc("sine", f * 2, t, sfxBus, 0.04, 0.003, 0.15); }
  function sfxKira(t) { [1046, 1318, 1568, 2093].forEach(function (f, i) { osc("sine", f, t + i * 0.055, sfxBus, 0.13, 0.003, 0.35); }); }
  function sfxUp(t, sp) { [523, 659, 784, 1046].forEach(function (f, i) { osc("triangle", f, t + i * sp / 4, sfxBus, 0.11, 0.004, 0.12); }); }
  function whistle(t, len) {                    // ためのとき: ひゅ〜と上がる笛
    var o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(1500, t + len);
    l.frequency.value = 6; lg.gain.value = 14; l.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.11, t + 0.06); g.gain.setValueAtTime(0.11, t + len - 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.02);
    o.connect(g); g.connect(sfxBus); o.start(t); l.start(t); o.stop(t + len + 0.05); l.stop(t + len + 0.05); track(o, t); track(l, t);
  }
  function sfxDown(t) {                         // ミス: ぴゅ〜んと下がる音
    var o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = "sawtooth"; o.frequency.setValueAtTime(720, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.6);
    f.type = "lowpass"; f.frequency.value = 1400;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.7); track(o, t);
  }
  function sfxSplash(t) { noise(t, sfxBus, 0.55, "lowpass", 1300, 0.7, 0.38); osc("sine", 520, t, sfxBus, 0.26, 0.003, 0.12, 130, 0.1); noise(t + 0.12, sfxBus, 0.18, "bandpass", 2600, 2, 0.2); }
  function sfxPu(t) {                         // おなら(ぷっ)。低い音を、ゆらしながら下げる
    var o2 = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o2.type = "sawtooth"; o2.frequency.setValueAtTime(115, t); o2.frequency.exponentialRampToValueAtTime(70, t + 0.26);
    lfo.frequency.value = 23; lg.gain.value = 18; lfo.connect(lg); lg.connect(o2.frequency);
    f.type = "lowpass"; f.frequency.value = 520; f.Q.value = 4;
    env(g, t, 0.012, 0.5, 0.26); o2.connect(f); f.connect(g); g.connect(sfxBus);
    o2.start(t); lfo.start(t); o2.stop(t + 0.32); lfo.stop(t + 0.32); track(o2, t); track(lfo, t);
  }
  function sfxBoing(t) { osc("sine", 260, t, sfxBus, 0.3, 0.004, 0.26, 620, 0.09); osc("sine", 620, t + 0.1, sfxBus, 0.18, 0.004, 0.18, 300, 0.15); }
  function sfxGong(t) { taiko(t, 1.1); osc("sine", 98, t, sfxBus, 0.22, 0.01, 1.0); osc("sine", 147, t, sfxBus, 0.1, 0.01, 0.9); }

  // 調と和音。長調は I-V-vi-IV、短調は i-VI-III-VII を、1小節ずつ
  var KEYS = [{ f: 130.81, mi: 0 }, { f: 146.83, mi: 0 }, { f: 174.61, mi: 0 }, { f: 196.0, mi: 0 }, { f: 220.0, mi: 1 }, { f: 164.81, mi: 1 }];
  var PROG = [{ r: [0, 7, 9, 5], q: [0, 0, 1, 0] }, { r: [0, 8, 3, 10], q: [1, 0, 0, 0] }];
  function semi(f, n) { return f * Math.pow(2, n / 12); }
  function chord(bar, plus) {
    var K = KEYS[stp(bar.st).key % KEYS.length], P = PROG[K.mi], j = (bar.i + (plus || 0)) % 4;
    var r = P.r[j], third = P.q[j] ? 3 : 4;
    return { f: K.f, r: r, tones: [r, r + third, r + 7] };
  }

  function voice(id, t, g, cut) {
    if (!koeBuf || !D.koe) return 0;
    var c = D.koe.clips[id];
    if (!c) return 0;
    var s = ctx.createBufferSource(), gn = ctx.createGain();
    s.buffer = koeBuf; gn.gain.value = g || 1; s.connect(gn); gn.connect(voiceBus);
    var when = Math.max(ctx.currentTime + 0.002, t - c.pc), dur = c.d;
    if (cut && when + dur > cut) {               // つぎの声に重なる分は、小さくして切る
      dur = Math.max(0.06, cut - when);
      gn.gain.setValueAtTime(g || 1, when + Math.max(0, dur - 0.035)); gn.gain.linearRampToValueAtTime(0, when + dur);
    }
    s.start(when, Math.max(0, c.s + koeShift), dur);
    track(s, when);
    return when + dur;
  }
  function vdur(id) { var c = D.koe && D.koe.clips[id]; return c ? c.d : 0; }
  function measureShift(buf) {                  // mp3 の頭のずれ。1つめの声の出だし(いちばん大きい所の8%)を探し、mp3 にする前に同じ測り方で測った値(first_on)とくらべる
    var c = D.koe.clips[D.koe.first], sr = buf.sampleRate, d = buf.getChannelData(0);
    var a = Math.max(0, Math.floor((c.s - 0.1) * sr)), z = Math.min(d.length, Math.floor((c.s + 0.25) * sr));
    var hop = Math.max(1, Math.floor(sr * 0.005)), win = hop * 2, e = [], mx = 0, i, j;
    for (i = a; i + win < z; i += hop) { var s = 0; for (j = i; j < i + win; j++) s += d[j] * d[j]; s = Math.sqrt(s / win); e.push(s); if (s > mx) mx = s; }
    for (i = 0; i < e.length; i++) if (e[i] > mx * 0.08) return (a + i * hop) / sr - c.s - (D.koe.first_on || 0);
    return 0;
  }
  function loadKoe() {
    if (koeBuf || !D.koe) return Promise.resolve();
    if (koeP) return koeP;
    koeP = fetch(ROOT + D.koe.src.replace("@root/", "")).then(function (r) { if (!r.ok) throw new Error("koe"); return r.arrayBuffer(); }).then(function (ab) {
      return new Promise(function (res, rej) { var p = ctx.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); });
    }).then(function (buf) { koeBuf = buf; koeShift = measureShift(buf); }).catch(function () { koeBuf = null; koeP = null; });
    return koeP;
  }

  // ───────── ことば ─────────
  var Q = {}, BYLEN = { 3: [], 4: [], 5: [] };
  D.q.forEach(function (q) { Q[q.p] = q; BYLEN[q.p.length + 1].push(q.p); });
  var DEMO = { l3: "おお", l4: "おおお", l5: "とみすや", tame: "おし" };
  function makeWord(p, n, tame, demo) {
    var q = Q[p], ans = shuffle(q.a.slice()), L = p.length + 1;
    var unf = ans.filter(function (a) { return rec.found.indexOf(p + a) < 0; });
    var nA = demo ? 1 : (ans.length > 1 && Math.random() < 0.4 ? 2 : 1), show = [];
    if (p === "おお") show = ["ず"];
    unf.concat(ans).forEach(function (a) { if (show.length < nA && show.indexOf(a) < 0) show.push(a); });
    var x = shuffle(q.x.slice()).slice(0, n - show.length);
    return { p: p, L: L, all: q.a.slice(), show: show, btn: shuffle(show.concat(x)), tame: !!tame, demo: !!demo, calls: CALL[L], P: tame ? 3 : 2, res: null };
  }
  var G = null;                                 // 小節を作る係の いまの所
  function pickPrefix(st) {
    var S = stp(st), k = G.nw;
    if (k === 0) return "おお";                  // はじめの1語は、おてほんと同じ「おおず」
    if (k - G.lastOzu >= 5 + rnd(3)) return "おお";
    var L, newest = S.lens[S.lens.length - 1];
    if (G.fresh) L = newest;                     // 新しい形の おてほんの すぐあと
    else L = Math.random() < 0.5 ? newest : S.lens[rnd(S.lens.length)];
    var cand = BYLEN[L].filter(function (p) { return p !== "おお" && p !== G.lastP; });
    var unf = cand.filter(function (p) { return Q[p].a.some(function (a) { return rec.found.indexOf(p + a) < 0; }) && G.used.indexOf(p) < 0; });
    var fresh = cand.filter(function (p) { return G.used.indexOf(p) < 0; });
    var from = (unf.length && Math.random() < 0.75) ? unf : fresh.length ? fresh : cand;
    return from[rnd(from.length)];
  }

  // ───────── 小節 ─────────
  // bar = {i, kind, st, t0, spb, sw, w}。kind: count(いくよ)・demo(おてほん)・kimi(きみのばん)・word(本番)・react(見せ場)・fill(つぎの面へ)
  var bars = [];
  function newBar(kind, st, w) {
    var prev = bars[bars.length - 1], S = stp(st);
    var t0 = prev ? prev.t0 + 4 * prev.spb : G.t0;
    var b = { i: bars.length, kind: kind, st: st, t0: t0, spb: 60 / S.bpm, sw: S.sw ? 1 : 0, w: w || null, shown: false };
    bars.push(b);
    return b;
  }
  function introBars(st) {
    var S = stp(st), p = DEMO[S.intro];
    if (!p) return;
    G.queue.push({ kind: "demo", st: st, w: makeWord(p, S.n, S.intro === "tame", true) });
    G.queue.push({ kind: "kimi", st: st });
    G.fresh = S.intro;
  }
  function makeNext() {
    var prev = bars[bars.length - 1];
    if (!prev) { newBar("count", 0); introBars(0); return; }
    if (G.queue.length) { var q = G.queue.shift(); newBar(q.kind, q.st, q.w); return; }
    if (prev.kind === "word" && prev.w.res && prev.w.res.ok && D.sp[prev.w.res.word] && !prev.reacted) {
      prev.reacted = 1; newBar("react", prev.st, prev.w); return;
    }
    var st = Math.floor(G.nw / PER);
    if (st > G.st) {                             // 5語ごと: 速くなり、場所がかわる
      G.st = st; newBar("fill", st); introBars(st); return;
    }
    var S = stp(G.st), p = pickPrefix(G.st);
    var tame = S.tame > 0 && G.nw > 0 && p !== "おお" && (G.fresh === "tame" || (!G.lastTame && Math.random() < S.tame));
    var w = makeWord(p, S.n, tame, false);
    if (p === "おお") G.lastOzu = G.nw;
    G.lastP = p; G.lastTame = tame; G.used.push(p); if (G.used.length > 12) G.used.shift();
    G.fresh = null;
    w.k = G.nw; G.nw++;
    newBar("word", G.st, w);
  }
  function bar(i) { while (bars.length <= i) makeNext(); return bars[i]; }
  function willFill(br) {                       // つぎの小節が「つぎの面へ」になるか(まだ作っていなくても)
    var nb = bars[br.i + 1];
    if (nb) return nb.kind === "fill";
    if (G.queue.length) return false;
    if (br.kind === "word" && (!br.w.res || !br.w.res.ok)) return false;
    if (br.kind === "word" && D.sp[br.w.res.word] && !br.reacted) return false;
    return Math.floor(G.nw / PER) > G.st;
  }

  // ───────── 曲(16分の1つずつ入れる) ─────────
  function musicStep(br, s, t) {
    var S = stp(br.st), lay = Math.min(br.st, 5), w = br.w, kind = br.kind, sub = s & 3, ch = chord(br), K = ch.f;
    var P4 = w ? w.P * 4 : 8;
    if (kind === "count") {
      if (sub === 0) stick(t, s === 0 ? 1 : 0.75);
      if (s === 14) hat(t, 0.6);
      return;
    }
    // ハイハット(8分。裏を強く)・シェイカー(16分の裏)
    if (sub === 0) hat(t, 0.32); else if (sub === 2) hat(t, s === 14 ? 0.85 : 0.62);
    if (lay >= 2 && (sub === 1 || sub === 3)) shaker(t, 0.8);
    // たいこ: ことばの小節は、メモうの声の所に打つ(ズン・ズン・タ・休み)
    if ((kind === "word" || kind === "demo") && w) {
      w.calls.forEach(function (c) { if (Math.round(c * 4) === s) kick(t, c % 1 ? 0.62 : 1); });
    } else if (s === 0 || s === 4) kick(t, s === 0 ? 1 : 0.8);
    if (kind === "fill" && s >= 8) { tom(t, [0, 0, 0, 0, 0, 0, 0, 0, 240, 220, 200, 185, 170, 150, 135, 120][s], s % 2 ? 0.7 : 1); }
    if (lay >= 3 && (s === 14 || (s === 12 && kind !== "word"))) taiko(t, 0.55);
    // 「タ」: 本番の小節は鳴らさない(こどもがおした音がタになる)。ほかは、ここで鳴らす
    if (s === P4 && kind !== "word" && kind !== "fill") ta(t, kind === "demo" ? 1 : 0.8, music);
    if (kind === "fill" && s === 0) crash(t, 1);
    // ための笛(2拍目の裏から、4拍目まで)
    if (w && w.tame && s === 6) whistle(t, (barT(br, 3) - t) - 0.03);
    // ベース: 1拍目・1拍目の16分の裏(ズン の前のため)・2拍目の裏・4拍目の裏(つぎの小節へ)
    var nx = chord(br, 1);
    if (s === 0) bassN(t, semi(K / 2, ch.r), 1, 0.3);
    if (s === 3) bassN(t, semi(K / 2, ch.r), 0.55, 0.12);
    if (s === 6) bassN(t, semi(K / 2, ch.r + 7), 0.7, 0.2);
    if (s === 14) bassN(t, semi(K / 2, nx.r + (nx.r > ch.r ? -1 : 1)), 0.5, 0.14);
    if (s === 0) padC(t, ch.tones.map(function (n) { return semi(K * 2, n); }), br.spb * 3.6, lay >= 4 ? 1.3 : 1);
    // 木の音(マリンバ): 裏で 和音の音。面1から
    if (lay >= 1 && (s === 2 || s === 6 || s === 10)) mok(t, semi(K * 4, ch.tones[s === 2 ? 1 : s === 6 ? 2 : 0] + (s === 10 ? 12 : 0)), 0.8);
    // つぎの小節が「つぎの面へ」なら、4拍目に のぼる音
    if (s === 12 && !(w && w.tame) && willFill(br)) sfxUp(t, br.spb);
  }
  function voices(br, s, t) {
    var w = br.w;
    if (br.kind === "count") {
      if (s === 0) voice("m-ikuyo", t);
      if (s === 8) voice("m-se", t);
      if (s === 12) voice("m-no", t);
      return;
    }
    if (br.kind === "kimi" && s === 0) { voice("x-kimi", t); return; }
    if ((br.kind === "word" || br.kind === "demo") && w) {
      for (var j = 0; j < w.calls.length; j++) {
        if (Math.round(w.calls[j] * 4) !== s) continue;
        var cut = j + 1 < w.calls.length ? barT(br, w.calls[j + 1]) - 0.01 : barT(br, w.P) - 0.02;
        voice("m-" + w.p[j], t, 1, cut);
      }
      if (br.kind === "demo" && s === w.P * 4) { voice("d-" + w.show[0], t); }
      return;
    }
    if (br.kind === "react" && w && w.res) {
      var sp = D.sp[w.res.word];
      if (sp === "ozu") { if (s === 0) voice("m-お", t); if (s === 4) voice("m-お", t); if (s === 8) { voice("x-ozu", t, 1.1); crash(t, 1); } if (s === 12) sfxKira(t); }
      else if (sp === "onara") { if (s === 0) sfxPu(t); if (s === 4) voice("x-kusai", t); }
      else if (sp === "oshiri") { if (s === 0) sfxBoing(t); if (s === 4) voice("x-puri", t); }
      else if (sp === "memou") { if (s === 4) voice("x-yonda", t); }
      else if (sp === "ayu") { if (s === 4) voice("x-hai", t); if (s === 8) sfxKira(t); }
      else if (sp === "shiro") { if (s === 0) sfxGong(t); }
    }
  }
  var sch = { bi: 0, s: 0 }, LOOK = 0.28, lateN = 0, lastF = 0, jank = 0, frames = 0;
  function tick() {
    if (!audio || !(state === "play" || state === "cal")) return;
    sample();
    var lim = ctx.currentTime + LOOK;
    for (var guard = 0; guard < 64; guard++) {
      if (state === "cal") { if (sch.bi > calLast) break; var tc = calT0 + sch.bi * calSpb; if (tc > lim) break; kick(tc, sch.bi < 4 ? 1 : 0.8); hat(tc + calSpb / 2, 0.5); sch.bi++; continue; }
      var br = bar(sch.bi), t = barT(br, sch.s / 4);
      if (t > lim) break;
      if (t < ctx.currentTime + 0.002) lateN++;   // 入れるのが まにあわなかった音(ためしの道具が数える)
      musicStep(br, sch.s, t);
      voices(br, sch.s, t);
      sch.s++;
      if (sch.s === 16) { sch.s = 0; sch.bi++; }
    }
  }

  // ───────── 絵 ─────────
  var state = "idle", run = null, raf = 0, iv = 0, vb = 0, lastBeat = -1, visLog = [], poseT = 0, boardBar = -1, litN = 0;
  function setPose(el, name, ms) {
    var src = IMG + name + ".svg";
    if (el.getAttribute("src") !== src) el.setAttribute("src", src);
    if (el === memou) { clearTimeout(poseT); if (ms) poseT = setTimeout(function () { if (state === "play") setPose(memou, "memou-ouen"); }, ms); }
  }
  function anim(el, frames, ms) { if (calm || !el.animate) return; try { el.animate(frames, { duration: ms, easing: "ease-out" }); } catch (e) {} }
  function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function hud() { nEl.textContent = run ? run.n : 0; lvEl.textContent = run ? Math.min(G ? G.st : 0, 98) + 1 : 1; bestEl.textContent = rec.best; }
  function setScene(st) {
    var sc = stp(st).sc;
    scenes.forEach(function (e) { e.classList.toggle("on", +e.getAttribute("data-sc") === sc); });
    fogEl.classList.toggle("on", sc === 4);
    scname.innerHTML = poolHtml('[data-rz-sc="' + sc + '"]');
    stage.setAttribute("data-scene", sc);
  }
  function showBanner(html, ms) { banner.innerHTML = html; restart(banner, "on"); clearTimeout(showBanner.t); showBanner.t = setTimeout(function () { banner.classList.remove("on"); }, ms || 1200); }
  function showJudge(kind) {
    judgeEl.innerHTML = poolHtml('[data-rz-j="' + kind + '"]');
    judgeEl.className = "rz-judge rz-j--" + kind;
    restart(judgeEl, "on");
  }
  function setTag(name) { tagEl.innerHTML = name ? poolHtml('[data-rz-tag="' + name + '"]') : ""; tagEl.className = "rz-tag" + (name ? " on rz-tag--" + name : ""); }
  // 拍の升(4つ)。字は、メモうが言うと光る。答えの升は「?」
  function cellHtml(chs, cls) { return { h: chs, c: cls }; }
  function layout(br) {
    var out = [0, 1, 2, 3].map(function () { return cellHtml([], "rest"); }), w = br.w;
    if ((br.kind === "word" || br.kind === "demo") && w) {
      w.calls.forEach(function (c, j) { var o = out[Math.floor(c)]; o.h.push({ t: w.p[j], j: j }); o.c = "call"; });
      if (w.tame) out[2] = cellHtml([{ t: "〜" }], "tame");
      out[w.P] = cellHtml([{ t: "?" }], "ans");
    } else if (br.kind === "count") {
      out = [cellHtml([{ t: "い" }, { t: "く" }, { t: "よ" }], "call"), cellHtml([], "rest"), cellHtml([{ t: "せー" }], "call"), cellHtml([{ t: "の" }], "call")];
    } else if (br.kind === "react" && w && w.res) {
      var word = w.res.word, per = Math.ceil(word.length / 3);
      out = [0, 1, 2, 3].map(function (i) { return cellHtml(i < 3 ? word.slice(i * per, i * per + per).split("").map(function (t) { return { t: t }; }) : [{ t: "!" }], "gold"); });
    } else {
      out = [0, 1, 2, 3].map(function () { return cellHtml([{ t: "♪" }], "rest"); });
    }
    return out;
  }
  function drawBoard(br) {
    boardBar = br.i; litN = 0;
    var L = layout(br);
    cells.forEach(function (el, i) {
      var o = L[i];
      el.className = "rz-cell rz-c--" + o.c + (o.h.length > 1 ? " two" : "") + (o.h.length > 2 ? " three" : "");
      el.innerHTML = "";
      o.h.forEach(function (x) { var s = document.createElement("span"); s.textContent = x.t; if (x.j !== undefined) s.setAttribute("data-j", x.j); el.appendChild(s); });
    });
    boardEl.className = "rz-board rz-b--" + br.kind + (br.w && br.w.tame ? " rz-b--tame" : "") + " next";
  }
  function setButtons(br) {
    var w = br && (br.kind === "word" || br.kind === "demo") ? br.w : null, n = w ? w.btn.length : 0;
    var use = n === 3 ? [1, 2, 3] : n === 4 ? [0, 1, 2, 3] : n === 5 ? [0, 1, 2, 3, 4] : [];
    pad.setAttribute("data-n", n || 0);
    btns.forEach(function (b, i) {
      var u = use.indexOf(i);
      b.classList.remove("ok", "ng", "dim", "auto");
      b.classList.toggle("off", u < 0);
      b.disabled = u < 0 || !w || w.demo;
      b.setAttribute("data-u", u);
      keyEls[i].textContent = u >= 0 && w ? w.btn[u] : "・";
      hintEls[i].textContent = u >= 0 ? String(u + 1) : "";
      if (w && u >= 0) restart(b, "rz-new");
    });
  }
  function btnOf(u) { for (var i = 0; i < btns.length; i++) if (+btns[i].getAttribute("data-u") === u) return btns[i]; return null; }
  function lightCalls(br, p) {
    if (boardBar !== br.i || !br.w || !(br.kind === "word" || br.kind === "demo")) return;
    var w = br.w;
    while (litN < w.calls.length && swp(br, w.calls[litN]) <= p + 0.001) {
      var s = boardEl.querySelector('[data-j="' + litN + '"]');
      if (s) s.classList.add("lit");
      if (!calm) restart(memou, "rz-say");
      litN++;
    }
  }
  function onBarStart(br) {
    if (boardBar !== br.i) drawBoard(br);
    boardEl.classList.remove("next");
    if (br.kind === "demo") { setTag("demo"); setPose(ayu, "ayu-haneru"); }
    else if (br.kind === "kimi") { setTag("kimi"); setPose(memou, "memou-yubisasu", 1400); }
    else if (br.kind === "count") setTag("count");
    else if (br.kind === "fill") { setTag(""); setScene(br.st); hud(); showBanner(poolHtml("[data-rz-up]") + "<small>" + scname.innerHTML + "</small>", 1600); }
    else if (br.kind === "react") { setTag(""); special(br.w); if (D.sp[br.w.res.word] !== "ozu") $$("span", boardEl).forEach(function (s) { s.classList.add("lit"); }); }
    else setTag("");
    if (br.w && br.w.tame && br.kind === "word") restart(memou, "rz-tame");
  }
  function onBeat(br, beat) {
    visLog.push({ bi: br.i, beat: beat, t: now(), bt: barT(br, beat) });
    if (visLog.length > 600) visLog.shift();
    dots.forEach(function (d, i) { d.classList.toggle("on", i === beat); });
    restart(dots[beat], "p");
    if (!calm) memou.style.transform = (beat % 2 ? "rotate(4deg)" : "rotate(-4deg)");
    anim(memou, [{ translate: "0 -7px" }, { translate: "0 0" }], 200);
    restart(stage, "rz-beat");
    var cl = cells[beat];
    if (cl && boardBar === br.i) restart(cl, "now");
    if (br.kind === "count" && cl) $$("span", cl).forEach(function (s) { s.classList.add("lit"); });
    if (br.kind === "demo" && beat === br.w.P) demoAnswer(br);
    if (br.kind === "react" && br.w && D.sp[br.w.res.word] === "ozu" && beat < 3) { $$("span", cells[beat]).forEach(function (s) { s.classList.add("lit"); }); sparkle(beat === 2 ? 14 : 4); }
  }
  function demoAnswer(br) {
    var w = br.w, u = w.btn.indexOf(w.show[0]), b = btnOf(u);
    var a = cells[w.P]; a.className = "rz-cell rz-c--ans ok"; a.innerHTML = ""; var s = document.createElement("span"); s.textContent = w.show[0]; a.appendChild(s);
    if (b) { b.classList.add("ok", "auto"); restart(b, "down"); }
    setPose(ayu, "ayu-yorokobu"); restart(ayu, "rz-leap");
    showJudge("demo");
  }
  function sparkle(n) {
    restart(stage, "rz-glow");
    if (calm) return;
    for (var i = 0; i < n; i++) {
      var s = document.createElement("i");
      s.className = "rz-spark";
      s.style.left = (8 + Math.random() * 84) + "%"; s.style.top = (6 + Math.random() * 50) + "%";
      s.style.animationDelay = (Math.random() * 0.25).toFixed(2) + "s";
      fx.appendChild(s);
      setTimeout(function (e) { return function () { e.remove(); }; }(s), 1200);
    }
  }
  function special(w) {
    var sp = D.sp[w.res.word];
    if (sp === "ozu") { setPose(memou, "memou-banzai", 1800); setPose(ayu, "ayu-yorokobu"); restart(ayu, "rz-leap"); }
    else if (sp === "shiro") {
      var c = document.createElement("div"); c.className = "rz-castle";
      c.innerHTML = '<svg viewBox="0 0 100 110"><use href="#rz-shiro"></use></svg>';
      fx.appendChild(c); setTimeout(function () { c.remove(); }, 1800); sparkle(6);
    } else if (sp === "onara") {
      setPose(memou, "memou-warau", 1600); setPose(ayu, "ayu-tereru");
      for (var i = 0; i < 5; i++) {
        var p = document.createElement("i"); p.className = "rz-puff"; p.style.animationDelay = (i * 0.08) + "s"; p.style.marginLeft = (i * 9 - 16) + "px";
        fx.appendChild(p); setTimeout(function (e) { return function () { e.remove(); }; }(p), 1600);
      }
    } else if (sp === "oshiri") { setPose(memou, "memou-warau", 1600); restart(ayu, "rz-wiggle"); }
    else if (sp === "memou") { setPose(memou, "memou-hello", 1600); restart(memou, "rz-jump"); }
    else if (sp === "ayu") { setPose(ayu, "ayu-kirakira"); restart(ayu, "rz-bigleap"); }
  }
  function frame(ts) {
    raf = 0;
    if (lastF && ts - lastF > 34) jank++;
    lastF = ts || 0; frames++;
    if (state === "cal") { calFrame(); if (state === "cal") raf = requestAnimationFrame(frame); return; }
    if (state === "uta") { utaFrame(); if (state === "uta") raf = requestAnimationFrame(frame); return; }
    if (!G || state !== "play") return;          // ミスのあとは、絵を止める(升に まちがいの字を のこす)
    sample();
    var t = now();
    // つぎの小節は、いまの語の答えが決まってから作る(「おおず」のあとの見せ場が分かるように)
    while (bars[vb].t0 + 4 * bars[vb].spb <= t) { var nb0 = bar(vb + 1); vb++; lastBeat = -1; onBarStart(nb0); }
    var br = bars[vb], p = (t - br.t0) / br.spb;
    if (p >= 0) {
      if (vb === 0 && lastBeat < 0 && boardBar !== 0) onBarStart(br);
      var beat = Math.min(3, Math.floor(p));
      while (lastBeat < beat) { lastBeat++; onBeat(br, lastBeat); }
      lightCalls(br, p);
    }
    waterEl.style.backgroundPosition = (-(((t - G.t0) / br.spb) * 26) % 120).toFixed(1) + "px 0";
    if (p >= 3.3 && (br.kind !== "word" || (br.w.res && br.w.res.ok))) {
      var nb = bar(vb + 1);
      if (!nb.shown) { nb.shown = true; drawBoard(nb); setButtons(nb); }
    }
    if (br.kind === "word" && !br.w.res && p > br.w.P + 0.55) miss(br, "oshite", -1, null, null);
    if (state === "play") raf = requestAnimationFrame(frame);
  }

  // ───────── おす ─────────
  function press(u, t) {
    if (state === "cal") { calTap(t); var cb = btnOf(u); if (cb) restart(cb, "down"); return; }
    if (state === "uta") { utaPress(t); return; }
    if (state !== "play" || !G) return;
    var bi = vb, br = bars[bi];
    if (bars[bi + 1] && bars[bi + 1].t0 <= t) { bi++; br = bars[bi]; }   // 小節の切れ目のすぐ後
    var b = btnOf(u);
    if (br.kind !== "word" || br.w.res) {
      var nb = bars[bi + 1];                     // つぎの語が出ている(小節の前)なら、まだ。ゆらすだけ
      if (b) restart(b, "wait");
      return;
    }
    var w = br.w, T = barT(br, w.P), win = wins(br.spb), d = t - T - calOf(), letter = w.btn[u];
    if (b) restart(b, "down");
    if (d < -win.safe) return miss(br, "hayai", u, d, letter);
    if (d > win.safe) return miss(br, "osoi", u, d, letter);
    if (w.all.indexOf(letter) < 0) return miss(br, "chigau", u, d, letter);
    hit(br, u, letter, d, win);
  }
  function hit(br, u, letter, d, win) {
    var w = br.w, ad = Math.abs(d), g = ad <= win.pit ? "pitta" : ad <= win.ii ? "ii" : "safe";
    w.res = { ok: true, g: g, d: d, letter: letter, word: w.p + letter };
    run.n++; if (g === "pitta") run.pitta++; run.ds.push(Math.round(d * 1000));
    var isNew = rec.found.indexOf(w.res.word) < 0;
    w.res.isNew = isNew;
    if (isNew) { rec.found.push(w.res.word); run.nw.push(w.res.word); save(); }
    if (audio && ctx) {
      var T = barT(br, w.P), tA = Math.max(ctx.currentTime + 0.003, T);
      ta(tA, 1); voice("d-" + letter, tA, 1.05); pop(tA);
      if (g === "pitta") chime(tA + 0.02, semi(chord(br).f * 8, chord(br).tones[2]));
      if (w.P === 2) { chime(barT(br, 3), semi(chord(br).f * 4, chord(br).tones[0] + 12)); chime(barT(br, 3.5), semi(chord(br).f * 4, chord(br).tones[1] + 12)); }
    }
    var a = cells[w.P];
    if (boardBar === br.i) { a.className = "rz-cell rz-c--ans ok"; a.innerHTML = ""; var s = document.createElement("span"); s.textContent = letter; a.appendChild(s); restart(boardEl, "done"); }
    showJudge(g);
    var b = btnOf(u);
    btns.forEach(function (x) { x.disabled = true; if (x !== b) x.classList.add("dim"); });
    if (b) b.classList.add("ok");
    if (isNew) { var tt = document.createElement("p"); tt.className = "rz-toast"; tt.innerHTML = poolHtml("[data-rz-newtoast]"); fx.appendChild(tt); setTimeout(function () { tt.remove(); }, 1300); }
    setPose(ayu, g === "pitta" ? "ayu-yorokobu" : "ayu-haneru");
    restart(ayu, g === "pitta" ? "rz-bigleap" : "rz-leap");
    if (g === "pitta" && !calm) sparkle(3);
    hud();
  }
  function miss(br, why, u, d, letter) {
    if (state !== "play") return;
    state = "over";
    var w = br.w;
    w.res = { ok: false, why: why, d: d, letter: letter || "" };
    var a = cells[w.P];
    if (audio && ctx) {
      hush();
      var c0 = ctx.currentTime + 0.003, T = barT(br, w.P);
      if (why === "chigau") voice("q-" + letter, Math.max(c0, T), 1.05);                  // まちがいの字を、ちゃんと拍で言ってしまう
      else if (why === "hayai" || why === "osoi") voice((w.all.indexOf(letter) >= 0 ? "d-" : "q-") + letter, c0, 1.05);
      var tEnd = Math.max(c0, T) + 0.38;
      sfxDown(tEnd);
      voice("x-are", tEnd + 0.55);
      sfxSplash(tEnd + 0.55 + vdur("x-are") + 0.12);
    }
    if (letter && boardBar === br.i) { a.className = "rz-cell rz-c--ans ng"; a.innerHTML = ""; var s = document.createElement("span"); s.textContent = letter; a.appendChild(s); }
    else if (boardBar === br.i) a.className = "rz-cell rz-c--ans ng";
    showJudge(why);
    var b = u >= 0 ? btnOf(u) : null;
    if (b) b.classList.add("ng");
    btns.forEach(function (x) { x.disabled = true; });
    restart(stage, "rz-shake");
    memou.style.transform = "";
    setPose(memou, "memou-kashige"); setPose(ayu, "ayu-odoroku");
    setTimeout(function () { restart(ayu, "rz-fall"); }, 900);
    setTimeout(function () { setPose(ayu, "ayu-swim"); setPose(memou, "memou-warau"); restart(waterEl, "splash"); splashDrops(); }, 1350);
    run.why = why; run.ans = w.all.map(function (x) { return w.p + x; });
    setTimeout(endCard, 2600);
  }
  function splashDrops() {
    if (calm) return;
    for (var i = 0; i < 7; i++) {
      var s = document.createElement("i"); s.className = "rz-drop";
      s.style.setProperty("--dx", (Math.random() * 80 - 40).toFixed(0) + "px");
      s.style.animationDelay = (Math.random() * 0.1).toFixed(2) + "s";
      fx.appendChild(s); setTimeout(function (e) { return function () { e.remove(); }; }(s), 900);
    }
  }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; clearInterval(iv); iv = 0; }

  // ───────── 札 ─────────
  function tpl(name) {
    var t = root.querySelector('template[data-rz-t="' + name + '"]');
    box.innerHTML = "";
    box.appendChild(t.content.cloneNode(true));
    box.hidden = false;
    box.scrollTop = 0;
    // はじめと おわりの札は、舞台をのばして札をぜんぶ見せる(おわりの札が舞台の下で切れ、「見つけた ことば」とランキングの「のせる?」が かくれていた)
    root.classList.toggle("rz-big", name === "start" || name === "end" || name === "uta-end");
    $$("[data-rz-go]", box).forEach(function (b) { b.addEventListener("click", startGame); });
    $$("[data-rz-mode]", box).forEach(function (b) {
      b.setAttribute("aria-pressed", String(+b.getAttribute("data-rz-mode") === rec.snd));
      b.addEventListener("click", function () { rec.snd = +b.getAttribute("data-rz-mode"); save(); syncSnd(); tpl(name); if (name === "start") showStart(); });
    });
    $$("[data-rz-cal-open]", box).forEach(function (b) { b.addEventListener("click", function () { tpl("cal"); }); });
    $$("[data-rz-cal-go]", box).forEach(function (b) { b.addEventListener("click", startCal); });
    $$("[data-rz-back]", box).forEach(function (b) { b.addEventListener("click", showStart); });
    $$("[data-rz-uta-go]", box).forEach(function (b) { b.disabled = !rec.snd || !D.uta; b.addEventListener("click", startUta); });
    $$("[data-rz-uta-note]", box).forEach(function (n) { n.innerHTML = poolHtml('[data-rz-un="' + (rec.snd ? "on" : "off") + '"]'); });
    if (name === "cal") { var n = box.querySelector("[data-rz-cal-now]"); var v = rec.snd ? rec.cal.a : rec.cal.v; n.textContent = (v > 0 ? "+" : "") + (v || 0); }
    var go = box.querySelector("[data-rz-go], [data-rz-cal-go]");
    if (go) setTimeout(function () { try { go.focus({ preventScroll: true }); } catch (e) {} }, 30);
    return box;
  }
  function showStart() {
    tpl("start");
    var bl = box.querySelector("[data-rz-best-line]");
    if (rec.best || rec.found.length) {
      bl.hidden = false;
      box.querySelector("[data-rz-best2]").textContent = rec.best;
      box.querySelector("[data-rz-found]").textContent = rec.found.length;
      box.querySelector("[data-rz-all]").textContent = ALL;
    }
  }
  function syncSnd() {
    sndBtn.setAttribute("aria-pressed", String(!!rec.snd));
    if (master && ctx) master.gain.setValueAtTime(rec.snd ? 0.9 : 0, ctx.currentTime);
  }
  sndBtn.addEventListener("click", function () { rec.snd = rec.snd ? 0 : 1; save(); syncSnd(); if (state === "idle" || state === "end") showStart(); });

  function resetStage() {
    fx.innerHTML = ""; banner.classList.remove("on"); judgeEl.className = "rz-judge"; judgeEl.innerHTML = "";
    cells.forEach(function (c) { c.className = "rz-cell"; c.innerHTML = ""; }); boardEl.className = "rz-board";
    dots.forEach(function (d) { d.className = ""; });
    setPose(memou, "memou-ouen"); setPose(ayu, "ayu-haneru"); ayu.className = "rz-ayu"; memou.className = "rz-memou"; memou.style.transform = "";
    stage.classList.remove("rz-shake", "rz-glow"); waterEl.classList.remove("splash");
    setTag(""); setButtons(null);
    if (lifeEl) lifeEl.hidden = true;
  }
  function startGame() {
    if (rec.snd && ensureAudio()) {
      try { ctx.resume(); } catch (e) {}
      unlock();
      tpl("load");
      loadKoe().then(function () { begin(true); });
    } else begin(false);
  }
  function begin(a) {
    stopLoop(); resetStage(); U = null;
    audio = !!(a && ctx);
    run = { n: 0, pitta: 0, ds: [], nw: [], why: "", ans: [] };
    offs = []; visLog = []; bars = []; vb = 0; lastBeat = -1; boardBar = -1; sch = { bi: 0, s: 0 }; lateN = 0; jank = 0; frames = 0; lastF = 0;
    if (audio) {
      [music, sfxBus].forEach(function (g) { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(1, ctx.currentTime); });
      voiceBus.gain.cancelScheduledValues(ctx.currentTime); voiceBus.gain.setValueAtTime(1.15, ctx.currentTime);
      syncSnd(); sample();
    }
    G = { t0: ahead() + 0.8, nw: 0, st: 0, lastOzu: 0, lastP: "", lastTame: false, used: [], queue: [], fresh: null };
    bar(3);
    setScene(0); hud();
    drawBoard(bars[0]); setButtons(null);
    state = "play";
    box.hidden = true;
    root.classList.add("rz-playing");
    try { root.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" }); } catch (e) {}
    if (audio) { iv = setInterval(tick, 25); tick(); }
    raf = requestAnimationFrame(frame);
  }
  function endCard() {
    state = "end";
    root.classList.remove("rz-playing");
    var newBest = run.n > rec.best;
    if (newBest) rec.best = run.n;
    rec.plays = (rec.plays || 0) + 1;
    save();
    tpl("end");
    var kind = newBest && run.n > 0 ? "best" : run.n >= 5 ? "good" : "low";
    box.querySelector("[data-rz-end-t]").innerHTML = poolHtml('[data-rz-end="' + kind + '"]');
    box.querySelector("[data-rz-why]").innerHTML = poolHtml('[data-rz-why="' + run.why + '"]');
    box.querySelector("[data-rz-end-n]").textContent = run.n;
    box.querySelector("[data-rz-end-p]").textContent = run.pitta;
    box.querySelector("[data-rz-new]").hidden = !(newBest && run.n > 0);
    box.querySelector("[data-rz-ans-line]").hidden = false;
    box.querySelector("[data-rz-ans]").textContent = run.ans.join("・");
    if (run.nw.length) { box.querySelector("[data-rz-nw-line]").hidden = false; box.querySelector("[data-rz-nw]").textContent = run.nw.join("・"); }
    var pair = kind === "best" ? ["e-m-sugoi", "e-d-yatta"] : kind === "good" ? ["e-m-oshii", "e-d-mouikkai"] : ["e-m-donmai", "e-d-rizumu"];
    var lines = box.querySelector("[data-rz-lines]");
    pair.forEach(function (id) { var p = pool.querySelector('[data-rz-line="' + id + '"]'); if (p) { var c = p.cloneNode(true); c.className = "rz-line rz-line--" + id.charAt(2); lines.appendChild(c); } });
    box.querySelector("[data-rz-end-m]").setAttribute("src", IMG + (kind === "best" ? "memou-banzai" : kind === "good" ? "memou-kashige" : "memou-warau") + ".svg");
    box.querySelector("[data-rz-end-d]").setAttribute("src", IMG + (kind === "best" ? "ayu-yorokobu" : kind === "good" ? "ayu-kangaeru" : "ayu-swim") + ".svg");
    if (audio && ctx && koeBuf && rec.snd) {
      var t = ctx.currentTime + 0.3, e1 = voice(pair[0], t);
      voice(pair[1], (e1 || t) + 0.25);
    }
    zukanSync();
    hud();
    setTimeout(stopLoop, 300);
    try { document.dispatchEvent(new CustomEvent("kd-game-end", { detail: { board: "rizumu", score: run.n, card: box.querySelector(".kg-card") } })); } catch (e) {}
  }
  function stopGame() {
    if (audio && ctx) { hush(); voiceBus.gain.setValueAtTime(0, ctx.currentTime + 0.05); }
    if (state === "uta" || state === "utaover") stopUta(0.1);
    state = "end"; stopLoop(); root.classList.remove("rz-playing");
    tpl("stop");
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden && (state === "play" || state === "cal" || state === "over" || state === "uta" || state === "utaover")) stopGame(); });

  // ───────── タイミングあわせ(100 の速さで4つ数えて、10回おす) ─────────
  var calTaps = [], calT0 = 0, calSpb = 0.6, calLast = 13, calSeen = -1;
  function startCal() {
    var a = !!(rec.snd && ensureAudio());
    if (a) { try { ctx.resume(); } catch (e) {} unlock(); }
    stopLoop(); resetStage();
    audio = a; calTaps = []; offs = []; calSeen = -1; sch = { bi: 0, s: 0 }; G = null;
    if (audio) { music.gain.cancelScheduledValues(ctx.currentTime); music.gain.setValueAtTime(1, ctx.currentTime); syncSnd(); sample(); }
    calT0 = ahead() + 0.6;
    state = "cal"; box.hidden = true;
    pad.setAttribute("data-n", 3);
    btns.forEach(function (b, i) { var u = i >= 1 && i <= 3 ? i - 1 : -1; b.setAttribute("data-u", u); b.classList.toggle("off", u < 0); b.disabled = u < 0; keyEls[i].textContent = "・"; hintEls[i].textContent = u >= 0 ? String(u + 1) : ""; });
    setTag("cal");
    if (audio) { iv = setInterval(tick, 25); tick(); }
    raf = requestAnimationFrame(frame);
  }
  function calFrame() {
    sample();
    var p = (now() - calT0) / calSpb, b = Math.floor(p);
    while (calSeen < b && calSeen < calLast) { calSeen++; if (calSeen >= 0) { var i = calSeen % 4; dots.forEach(function (d, k) { d.classList.toggle("on", k === i); }); restart(dots[i], "p"); anim(memou, [{ translate: "0 -7px" }, { translate: "0 0" }], 200); restart(stage, "rz-beat"); visLog.push({ bi: -1, beat: calSeen, t: now(), bt: calT0 + calSeen * calSpb }); } }
    if (p > calLast + 0.7) calEnd();
  }
  function calTap(t) {
    var b = Math.round((t - calT0) / calSpb);
    if (b < 4 || b > calLast) return;
    calTaps.push(t - (calT0 + b * calSpb));
  }
  function calEnd() {
    state = "calend"; stopLoop();
    tpl("cal-end");
    var ok = calTaps.length >= 6, v = 0;
    if (ok) { var s = calTaps.slice(-8).sort(function (a, b) { return a - b; }); v = Math.round(Math.max(-0.3, Math.min(0.3, s[s.length >> 1])) * 1000); }
    box.querySelector("[data-rz-cal-v]").textContent = (v > 0 ? "+" : "") + v;
    box.querySelector("[data-rz-cal-msg]").innerHTML = poolHtml('[data-rz-cal-m="' + (ok ? "ok" : "few") + '"]');
    var okb = box.querySelector("[data-rz-cal-ok]");
    okb.hidden = !ok;
    var was = audio;
    okb.addEventListener("click", function () { if (was) rec.cal.a = v; else rec.cal.v = v; save(); showStart(); });
    box.querySelector("[data-rz-cal-zero]").addEventListener("click", function () { if (was) rec.cal.a = 0; else rec.cal.v = 0; save(); showStart(); });
    resetStage();
  }


  // ───────── おまけ: うたで てびょうし(本人の歌「霧のひとつぶ」の1番) ─────────
  // 曲の速さは そのまま(1分に約105拍)。手拍子は2拍目と4拍目。ハートが3つ。なくなるか、曲がおわったら おしまい。
  // 拍の時刻は、曲を数字で数えた格子(D.uta)。曲の声と重ならないように、メモうの声は前奏の「いくよ・せーの」だけ。
  var utaBuf = null, utaP = null, U = null, utaBus = null, lifeEl = $("[data-rz-life]");
  function loadUta() {
    if (utaBuf || !D.uta) return Promise.resolve();
    if (utaP) return utaP;
    utaP = fetch(ROOT + D.uta.src.replace("@root/", "")).then(function (r) { if (!r.ok) throw new Error("uta"); return r.arrayBuffer(); }).then(function (ab) {
      return new Promise(function (res, rej) { var q = ctx.decodeAudioData(ab, res, rej); if (q && q.then) q.then(res, rej); });
    }).then(function (buf) { utaBuf = buf; }).catch(function () { utaBuf = null; utaP = null; });
    return utaP;
  }
  function bj(j) { return U.t0 + D.uta.shift + D.uta.a0 + j * D.uta.T; }
  function startUta() {
    if (!D.uta || !rec.snd || !ensureAudio()) return;
    try { ctx.resume(); } catch (e) {}
    unlock();
    tpl("load");
    Promise.all([loadKoe(), loadUta()]).then(function () { if (utaBuf) beginUta(); else showStart(); });
  }
  function beginUta() {
    stopLoop(); resetStage();
    audio = true; offs = []; visLog = []; G = null; lateN = 0; jank = 0; frames = 0; lastF = 0;
    if (!utaBus) { utaBus = ctx.createGain(); utaBus.connect(master); }
    [music, sfxBus, utaBus].forEach(function (g) { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(1, ctx.currentTime); });
    voiceBus.gain.cancelScheduledValues(ctx.currentTime); voiceBus.gain.setValueAtTime(1.15, ctx.currentTime);
    syncSnd(); sample();
    U = { t0: ctx.currentTime + 0.6, life: 3, hits: 0, pitta: 0, ds: [], res: {}, next: 0, lastJ: -99, lastHit: -9, bar: -1 };
    var T = D.uta.T, j0 = Math.ceil((6.0 - D.uta.a0) / T);
    if (j0 % 2 !== D.uta.back) j0++;
    U.j0 = j0;
    U.targets = [];
    for (var j = j0; j < D.uta.end_i; j++) if (j % 2 === D.uta.back) U.targets.push(j);
    var s = ctx.createBufferSource();
    s.buffer = utaBuf; s.connect(utaBus); s.start(U.t0); U.src = s;
    voice("m-ikuyo", bj(j0 - 5)); voice("m-se", bj(j0 - 2)); voice("m-no", bj(j0 - 1));
    setScene(4); scname.innerHTML = poolHtml('[data-rz-sc="u"]'); stage.setAttribute("data-scene", "u");
    pad.setAttribute("data-n", 1);
    btns.forEach(function (b, i) { var u = i === 2 ? 0 : -1; b.setAttribute("data-u", u); b.classList.toggle("off", u < 0); b.classList.remove("ok", "ng", "dim", "auto"); b.disabled = u < 0; keyEls[i].textContent = u === 0 ? "タ" : "・"; hintEls[i].textContent = u === 0 ? "1" : ""; });
    drawLife(); setTag("uta"); hud();
    run = { n: 0, pitta: 0, ds: [], nw: [], why: "", ans: [] };
    state = "uta"; box.hidden = true;
    root.classList.add("rz-playing");
    try { root.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" }); } catch (e) {}
    iv = setInterval(sample, 50);
    raf = requestAnimationFrame(frame);
  }
  function drawLife() { if (!lifeEl) return; var h = ""; for (var i = 0; i < 3; i++) h += i < U.life ? "♥" : "♡"; lifeEl.textContent = U ? h : ""; lifeEl.hidden = !U; }
  function utaBoard(barN) {
    var head = D.uta.head0 + barN * 4;
    cells.forEach(function (el, k) {
      var j = head + k, tg = j >= U.j0 && j % 2 === D.uta.back && j < D.uta.end_i;
      var r = U.res[j];
      el.className = "rz-cell " + (tg ? "rz-c--ans" + (r ? (r.ok ? " ok" : " ng") : "") : "rz-c--rest");
      el.innerHTML = "";
      var s = document.createElement("span"); s.textContent = tg ? (r && r.ok ? "タ" : "タ") : (j < U.j0 ? "♪" : "・"); if (tg) s.className = "lit"; el.appendChild(s);
      el.setAttribute("data-j", j);
    });
    boardEl.className = "rz-board rz-b--uta";
  }
  function utaFrame() {
    sample();
    var t = now(), T = D.uta.T, j = Math.floor((t - bj(0)) / T + 1e-6);
    if (j > U.lastJ && t >= bj(0)) {
      U.lastJ = j;
      var barN = Math.floor((j - D.uta.head0) / 4), k = ((j - D.uta.head0) % 4 + 4) % 4;
      if (barN !== U.bar) { U.bar = barN; utaBoard(barN); }
      visLog.push({ bi: -2, beat: j, t: t, bt: bj(j) });
      if (visLog.length > 600) visLog.shift();
      dots.forEach(function (d, i) { d.classList.toggle("on", i === k); });
      restart(dots[k], "p");
      if (!calm) memou.style.transform = (j % 2 ? "rotate(4deg)" : "rotate(-4deg)");
      anim(memou, [{ translate: "0 -7px" }, { translate: "0 0" }], 200);
      restart(stage, "rz-beat");
      if (cells[k]) restart(cells[k], "now");
    }
    var win = wins(T), tg = U.targets[U.next];
    while (tg !== undefined && t > bj(tg) + win.safe + 0.05) {        // おさなかった手拍子
      if (!U.res[tg]) utaMiss(tg, "oshite", null);
      U.next++; tg = U.targets[U.next];
      if (state !== "uta") return;
    }
    if (t > bj(D.uta.end_i) + D.uta.fade - 0.3) return endUta(true);
  }
  function utaPress(t) {
    var T = D.uta.T, win = wins(T), b = btnOf(0);
    if (b) restart(b, "down");
    if (t - U.lastHit < 0.25) return;                                 // 1回の手拍子を、2回とかぞえない
    var best = -1, bd = 9;
    for (var i = Math.max(0, U.next - 1); i < Math.min(U.targets.length, U.next + 2); i++) {
      var d = t - bj(U.targets[i]) - calOf();
      if (Math.abs(d) < Math.abs(bd)) { bd = d; best = i; }
    }
    if (best < 0) return;
    var j = U.targets[best];
    if (t < bj(U.j0) - T) return;                                     // 前奏のうちは数えない
    if (U.res[j]) { if (Math.abs(bd) > win.safe) utaMiss(-1, bd < 0 ? "hayai" : "osoi", bd); return; }
    if (Math.abs(bd) > win.safe) { utaMiss(-1, bd < 0 ? "hayai" : "osoi", bd); return; }
    var ad = Math.abs(bd), g = ad <= win.pit ? "pitta" : ad <= win.ii ? "ii" : "safe";
    U.res[j] = { ok: true, g: g, d: bd }; U.hits++; U.lastHit = t; U.ds.push(Math.round(bd * 1000));
    if (g === "pitta") U.pitta++;
    run.n = U.hits; run.pitta = U.pitta;
    if (best >= U.next) U.next = best + 1;
    ta(Math.max(ctx.currentTime + 0.003, bj(j)), 0.42);
    var cl = boardEl.querySelector('[data-j="' + j + '"]');
    if (cl) { cl.className = "rz-cell rz-c--ans ok"; restart(cl, "now"); }
    showJudge(g);
    setPose(ayu, g === "pitta" ? "ayu-yorokobu" : "ayu-haneru");
    restart(ayu, g === "pitta" ? "rz-bigleap" : "rz-leap");
    if (g === "pitta" && !calm) sparkle(2);
    hud();
  }
  function utaMiss(j, why, d) {
    if (j >= 0) U.res[j] = { ok: false, why: why };
    U.life--; drawLife();
    restart(lifeEl, "lose");
    showJudge(why);
    sfxBoing(ctx.currentTime + 0.01);
    restart(stage, "rz-shake");
    setPose(memou, "memou-kashige", 700); setPose(ayu, "ayu-odoroku");
    setTimeout(function () { if (state === "uta") setPose(ayu, "ayu-haneru"); }, 700);
    if (j >= 0) { var cl = boardEl.querySelector('[data-j="' + j + '"]'); if (cl) cl.className = "rz-cell rz-c--ans ng"; }
    if (U.life <= 0) {
      state = "utaover";
      setTimeout(function () { restart(ayu, "rz-fall"); sfxSplash(ctx.currentTime + 0.35); }, 300);
      setTimeout(function () { setPose(ayu, "ayu-swim"); setPose(memou, "memou-warau"); splashDrops(); }, 750);
      setTimeout(function () { endUta(false); }, 1900);
    }
  }
  function stopUta(sec) {
    if (!U || !ctx) return;
    var t = ctx.currentTime;
    utaBus.gain.cancelScheduledValues(t); utaBus.gain.setValueAtTime(utaBus.gain.value, t); utaBus.gain.linearRampToValueAtTime(0, t + (sec || 0.1));
    try { U.src.stop(t + (sec || 0.1) + 0.05); } catch (e) {}
  }
  function endUta(done) {
    if (state === "end") return;
    var fin = done && U.life > 0;
    stopUta(fin ? 0.4 : 1.0);
    state = "end"; stopLoop(); root.classList.remove("rz-playing");
    rec.uta = rec.uta || 0;
    var newBest = U.hits > rec.uta;
    if (newBest) rec.uta = U.hits;
    save();
    tpl("uta-end");
    box.querySelector("[data-rz-end-t]").innerHTML = poolHtml('[data-rz-end="' + (fin ? "uta-ok" : "uta-ng") + '"]');
    box.querySelector("[data-rz-end-n]").textContent = U.hits;
    box.querySelector("[data-rz-end-p]").textContent = U.pitta;
    box.querySelector("[data-rz-end-a]").textContent = U.targets.length;
    box.querySelector("[data-rz-new]").hidden = !(newBest && U.hits > 0);
    box.querySelector("[data-rz-end-m]").setAttribute("src", IMG + (fin ? "memou-banzai" : "memou-warau") + ".svg");
    box.querySelector("[data-rz-end-d]").setAttribute("src", IMG + (fin ? "ayu-yorokobu" : "ayu-swim") + ".svg");
    if (koeBuf && rec.snd) voice(fin ? "e-m-sugoi" : "e-m-oshii", ctx.currentTime + 0.5);
    lifeEl.hidden = true;
    setTag("");
  }

  // ───────── ボタンとキー ─────────
  btns.forEach(function (b) {
    b.addEventListener("pointerdown", function (e) { if (e.button > 0) return; e.preventDefault(); press(+b.getAttribute("data-u"), evT(e)); });
    b.addEventListener("click", function (e) { if (e.detail === 0) press(+b.getAttribute("data-u"), evT(e)); });   // キーボードで Enter / スペース
  });
  document.addEventListener("keydown", function (e) {
    if (!(state === "play" || state === "cal" || state === "uta") || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    var n = +pad.getAttribute("data-n") || 0, u = -1, k = e.key;
    if (state === "uta") { if (/^[1-5]$/.test(k) || k === " " || k === "Enter" || /^Arrow/.test(k)) { e.preventDefault(); press(0, evT(e)); } return; }
    if (/^[1-5]$/.test(k)) u = +k - 1;
    else if (n === 3 && (k === "ArrowLeft" || k === "ArrowDown" || k === "ArrowUp" || k === "ArrowRight")) u = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 1, ArrowRight: 2 }[k];
    if (u < 0 || u >= n) return;
    e.preventDefault();
    press(u, evT(e));
  });

  // ───────── ことばずかん ─────────
  function zukanSync() {
    if (!zukan) return;
    var n = 0;
    $$(".rz-z", zukan).forEach(function (li) { var on = rec.found.indexOf(li.getAttribute("data-w")) >= 0; li.classList.toggle("on", on); if (on) n++; });
    var zn = document.querySelector("[data-rz-zn]"), za = document.querySelector("[data-rz-za]");
    if (zn) zn.textContent = n;
    if (za) za.textContent = ALL;
  }

  // ためしの道具が中を見るための口(読むだけ。何も送らない)
  window.kdRhythm = {
    state: function () { return state; },
    info: function () { return { now: now(), vb: vb, audio: audio, off: off, shift: koeShift, n: run ? run.n : 0, koe: !!koeBuf, lat: ctx ? [ctx.baseLatency || 0, ctx.outputLatency || 0] : null, st: G ? G.st : 0, calT0: calT0, calSpb: calSpb, late: lateN, jank: jank, frames: frames, pnow: pnow() }; },
    bars: function () { return bars.map(function (b) { var w = b.w; return { i: b.i, kind: b.kind, st: b.st, t0: b.t0, spb: b.spb, sw: b.sw, T: w ? barT(b, w.P) : null, p: w ? w.p : null, all: w ? w.all : null, btn: w ? w.btn : null, tame: w ? w.tame : null, res: w ? w.res : null }; }); },
    ds: function () { return run ? run.ds.slice() : []; },
    vis: function () { return visLog.slice(); },
    out: function () { return master; },
    ctx: function () { return ctx; },
    uta: function () { if (!U) return null; return { t0: U.t0, j0: U.j0, targets: U.targets.map(function (j) { return { j: j, T: bj(j) }; }), res: U.res, life: U.life, hits: U.hits, pitta: U.pitta, ds: U.ds.slice(), next: U.next }; }
  };

  syncSnd(); hud(); zukanSync(); setScene(0); setButtons(null);
  showStart();
})();
