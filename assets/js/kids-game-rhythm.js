// こども大洲のゲーム「お・お・ず! ことばリズム」(kids/game/rhythm.html)。
// 1語=1小節(4拍)。メモうが ことばの字を、さいごの1字の前まで言う(1・2拍目。4字・5字は半拍ずつ)。
// こどもは3拍目に、さいごの字をボタンからおす(曲のいちばん強い「タ」の所。おした音がその「タ」になる)。4拍目は休み。
// 目で合わせる流れる玉は使わない。メモうの声と曲のノリでおす。はじめと、新しい形が出る前に「おてほん」(であゆが自分で答える)。
// むずかしさは3つ(やさしい・ふつう・むずかしい)。1回は ことば16〜24こ(1分〜1分半)。4語ごとに速く、場所がかわる。
// 択は 3つ→4つ→5つ。ことばは 3字→4字→5字。とちゅうから「ため」(1拍まってから おす)。
// ミス(ちがう字・はやい・おそい・おさない)をしても、おわらない。てんが入らず、「つづけて」が0にもどるだけ。さいごのことばまで あそべる。
// てん: ぴったり100・いいね70・セーフ40。つづけて当てると、2こ目から +10 ずつ(+100 まで)。
// 時計: 音ありは AudioContext の時刻。絵と判定は getOutputTimestamp で「いま聞こえている時刻」にそろえる(スピーカーの遅れの分)。
//       音なしは performance.now。おした時刻は pointerdown・keydown の event.timeStamp(処理が遅れても、おした時刻で測る)。
// 字はすべて HTML の中(ふりがなが付く)。JS が作る字は、ひらがな・数字・記号だけ。
// 音楽と こうか音は Web Audio で、ここで作る。声は1つの mp3(koe.mp3)を「はじめる」をおしてから取りに行く。
// 音の「あり・なし」は、どのゲームも同じボタン(kids-game-oto.js の window.kdOto)。曲は ここで作るので、共通の曲は使わない。
// 記録・みつけたことば・ずれの直しは、この端末の中(localStorage)だけ。どこへも送らない。
(function () {
  "use strict";
  var root = document.querySelector(".kg-rz");
  if (!root) return;
  var KEY = "kd-game-rhythm2", KEY0 = "kd-game-rhythm";   // てんの数え方を変えたので、新しい名前で覚える(前の名前の物は消さない)
  var TEST = location.hash === "#tameshi";                  // 確かめ用(ことば6こ・記録とランキングを残さない)
  var OTO = window.kdOto || null;
  function sndOn() { return OTO ? !!OTO.on() : true; }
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
  var nEl = $("[data-rz-n]"), cEl = $("[data-rz-c]"), rEl = $("[data-rz-r]");
  var pool = $("[data-rz-pool]"), scenes = $$(".rz-sc");
  var zukan = document.querySelector("[data-rz-zukan]");
  var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (calm) root.classList.add("rz-calm");

  // 記録: hi=むずかしさごとの いちばんのてん・lv=えらんだ むずかしさ・found=みつけたことば・cal=ずれの直し・uta=おまけの いちばん・plays=あそんだ回数
  function load(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function save() { if (TEST) return; try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} }
  var rec = load(KEY);
  if (!rec || typeof rec !== "object") {
    // はじめて: 前の名前の記録から、みつけたことばと ずれの直しを引きつぐ。「音なし」にしていた人は、共通の設定に写す(まだ えらんでいないときだけ)
    var old = load(KEY0) || {}, had = null;
    rec = { found: Array.isArray(old.found) ? old.found.slice() : [], cal: old.cal };
    try { had = localStorage.getItem("kd-oto"); } catch (e) {}
    if (old.snd === 0 && OTO && had === null) OTO.set(false);
  }
  if (!Array.isArray(rec.found)) rec.found = [];
  if (!rec.cal || typeof rec.cal !== "object") rec.cal = { a: 0, v: 0 };
  if (!rec.hi || typeof rec.hi !== "object") rec.hi = {};
  var ALL = Object.keys(D.k).length;
  function poolHtml(sel) { var e = pool.querySelector(sel); return e ? e.innerHTML : ""; }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  // ───────── むずかしさと 面(4語ごと) ─────────
  // むずかしさ: per=1つの面のことばの数・wide=判定の幅の倍・st=面の並び。ことばの数は per × 面の数(やさしい16・ふつう20・むずかしい24)
  // 面: bpm=速さ・n=ボタンの数・lens=出ることばの字の数・tame=「ため」の出やすさ・sc=場面・key=調・sw=はねるリズム・intro=はじめに おてほん
  var LV = {
    e: { per: 4, wide: 1.3, st: [
      { bpm: 80, n: 3, lens: [3], tame: 0, sc: 0, key: 0, intro: "l3" },
      { bpm: 84, n: 3, lens: [3], tame: 0, sc: 1, key: 1 },
      { bpm: 88, n: 3, lens: [3], tame: 0, sc: 2, key: 2 },
      { bpm: 92, n: 3, lens: [3], tame: 0, sc: 3, key: 3 }] },
    n: { per: 4, wide: 1, st: [
      { bpm: 84, n: 3, lens: [3], tame: 0, sc: 0, key: 0, intro: "l3" },
      { bpm: 90, n: 3, lens: [3], tame: 0, sc: 1, key: 1 },
      { bpm: 94, n: 4, lens: [3, 4], tame: 0, sc: 2, key: 2, intro: "l4" },
      { bpm: 98, n: 4, lens: [3, 4], tame: 0.34, sc: 3, key: 3, intro: "tame" },
      { bpm: 102, n: 5, lens: [3, 4, 5], tame: 0.25, sc: 4, key: 4, intro: "l5" }] },
    h: { per: 4, wide: 1, st: [
      { bpm: 96, n: 4, lens: [3, 4], tame: 0, sc: 0, key: 0, intro: "l3" },
      { bpm: 102, n: 4, lens: [3, 4], tame: 0.34, sc: 1, key: 1, intro: "tame" },
      { bpm: 108, n: 5, lens: [3, 4, 5], tame: 0.25, sc: 2, key: 2 },
      { bpm: 114, n: 5, lens: [3, 4, 5], tame: 0.3, sc: 3, key: 3 },
      { bpm: 120, n: 5, lens: [3, 4, 5], tame: 0.3, sc: 4, key: 4 },
      { bpm: 126, n: 5, lens: [3, 4, 5], tame: 0.3, sc: 5, key: 5, sw: 1 }] },
    // おに: 30こ。はじめから 5つのボタン・字の数は まぜこぜ・「ため」多め。5回まちがえたら おしまい(kids-game-oni.js)
    o: { per: 6, wide: 1, st: [
      { bpm: 126, n: 5, lens: [3, 4, 5], tame: 0.4, sc: 0, key: 0 },
      { bpm: 134, n: 5, lens: [3, 4, 5], tame: 0.4, sc: 1, key: 1 },
      { bpm: 141, n: 5, lens: [3, 4, 5], tame: 0.45, sc: 2, key: 2, sw: 1 },
      { bpm: 148, n: 5, lens: [3, 4, 5], tame: 0.45, sc: 4, key: 3 },
      { bpm: 155, n: 5, lens: [4, 5], tame: 0.5, sc: 3, key: 5, sw: 1 }] }
  };
  var ONI = window.kdOni;
  var lvNow = LV[rec.lv] && rec.lv !== "o" ? rec.lv : "e", lvMae = lvNow;          // えらんでいる むずかしさ(はじめての人は やさしい)
  function wordsOf(lv) { return TEST ? 6 : LV[lv].per * LV[lv].st.length; }
  function stp(s) { var a = LV[G ? G.lv : lvNow].st; return a[Math.max(0, Math.min(a.length - 1, s))]; }
  // てん: ぴったり・いいね・セーフ。つづけて当てると、2こ目から +10 ずつ(+100 まで)。いちばん多くても 4,250(むずかしい・ぜんぶ ぴったり)
  var PTS = { pitta: 100, ii: 70, safe: 40 };
  // メモうが言う所(拍)。3字=1・2拍目、4字=1拍目と2拍目の表・裏、5字=半拍ずつ4つ。おすのは3拍目(ためのときは4拍目)
  var CALL = { 3: [0, 1], 4: [0, 1, 1.5], 5: [0, 0.5, 1, 1.5] };
  // ぴったり・いい・セーフ(秒)。速くなっても、1拍の3割より広くしない。k=幅の倍(やさしいは 1.3)
  function wins(spb, k) { var safe = Math.min(0.2, 0.3 * spb), ii = Math.min(0.12, 0.6 * safe); k = k || 1; return { safe: safe * k, ii: ii * k, pit: Math.min(0.06, 0.5 * ii) * k }; }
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
    master = ctx.createGain(); master.gain.value = sndOn() ? 0.9 : 0; master.connect(comp); comp.connect(ctx.destination);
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
  // ミス: やさしい2つの音(そのときの和音の5度→根音。曲とぶつからない。こわい音・せめる音にしない)
  function sfxSoft(t, br) {
    var ch = chord(br);
    osc("sine", semi(ch.f * 2, ch.tones[2]), t, sfxBus, 0.12, 0.012, 0.15);
    osc("sine", semi(ch.f * 2, ch.tones[0]), t + 0.13, sfxBus, 0.11, 0.012, 0.24);
  }
  function sfxFin(t, br) {                      // おわり: しめの和音(その調の主和音)と、きらきら
    var K = KEYS[stp(br.st).key % KEYS.length], third = K.mi ? 3 : 4;
    crash(t, 0.9); kick(t, 1); taiko(t, 0.7);
    bassN(t, K.f / 2, 1, 0.9);
    padC(t, [0, third, 7, 12].map(function (n) { return semi(K.f * 2, n); }), br.spb * 2.6, 1.5);
    [0, third, 7, 12].forEach(function (n, i) { osc("sine", semi(K.f * 4, n), t + 0.04 + i * 0.07, music, 0.07, 0.004, 0.5); });
  }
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
  var SPP = {};                                 // 見せ場のあることばの、はじめの字(おし・めも・であ・おな)。「おお」は別に数える
  Object.keys(D.sp).forEach(function (wd) { var p = wd.slice(0, -1); if (p !== "おお") SPP[p] = 1; });
  var G = null;                                 // 小節を作る係の いまの所
  function pickPrefix(st) {
    var S = stp(st), k = G.nw;
    if (k === 0 || k === G.N - 1) return "おお"; // はじめの1語は、おてほんと同じ「おおず」。さいごの1語も「おおず」で しめる
    if (!G.midOzu && k >= G.mid && !G.fresh) { G.midOzu = 1; return "おお"; }   // まん中あたりで、もう1回
    var L, newest = S.lens[S.lens.length - 1];
    if (G.fresh) L = newest;                     // 新しい形の おてほんの すぐあと
    else L = Math.random() < 0.5 ? newest : S.lens[rnd(S.lens.length)];
    // 見せ場(1小節のびる)のあることばは、1回に2つまで(1回の長さが のびすぎないように)
    var cand = BYLEN[L].filter(function (p) { return p !== "おお" && p !== G.lastP && !(G.spN >= 2 && SPP[p]); });
    var unf = cand.filter(function (p) { return Q[p].a.some(function (a) { return rec.found.indexOf(p + a) < 0; }) && G.used.indexOf(p) < 0; });
    var fresh = cand.filter(function (p) { return G.used.indexOf(p) < 0; });
    var from = (unf.length && Math.random() < 0.75) ? unf : fresh.length ? fresh : cand;
    return from[rnd(from.length)];
  }

  // ───────── 小節 ─────────
  // bar = {i, kind, st, t0, spb, sw, w}。kind: count(いくよ)・demo(おてほん)・kimi(きみのばん)・word(本番)・react(見せ場)・fill(つぎの面へ)・fin(おわり)・nil(おわりのあと。音なし)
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
    // 「きみの ばん!」の1小節を はさむのは、はじめと「ため」の おてほんのあとだけ。4字・5字の おてほんのあとは、すぐ つぎのことば(札だけ出す)
    if (st === 0 || S.intro === "tame") G.queue.push({ kind: "kimi", st: st });
    G.fresh = S.intro;
  }
  function makeNext() {
    var prev = bars[bars.length - 1];
    if (!prev) { newBar("count", 0); introBars(0); return; }
    if (G.queue.length) { var q = G.queue.shift(); newBar(q.kind, q.st, q.w); return; }
    if (prev.kind === "word" && prev.w.res && prev.w.res.ok && D.sp[prev.w.res.word] && !prev.reacted) {
      prev.reacted = 1; newBar("react", prev.st, prev.w); return;
    }
    if (G.nw >= G.N) { newBar(G.fin ? "nil" : "fin", G.st); G.fin = 1; return; }   // ことばを ぜんぶ言いおえた: おわりの小節
    var st = Math.floor(G.nw / G.per);
    if (st > G.st) {                             // 4語ごと: 速くなり、場所がかわる
      G.st = st; newBar("fill", st); introBars(st); return;
    }
    var S = stp(G.st), p = pickPrefix(G.st);
    var tame = S.tame > 0 && G.nw > 0 && p !== "おお" && (G.fresh === "tame" || (!G.lastTame && Math.random() < S.tame));
    var w = makeWord(p, S.n, tame, false);
    if (SPP[p]) G.spN++;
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
    // 当たりで見せ場のあることばは、先に見せ場の小節。答えがまだ無いとき(4拍目の前まで おしていない)は、もう当たらないので つぎへ進む
    if (br.kind === "word" && br.w.res && br.w.res.ok && D.sp[br.w.res.word] && !br.reacted) return false;
    if (G.nw >= G.N) return false;
    return Math.floor(G.nw / G.per) > G.st;
  }

  // ───────── 曲(16分の1つずつ入れる) ─────────
  function musicStep(br, s, t) {
    var S = stp(br.st), lay = Math.min(br.st, 5), w = br.w, kind = br.kind, sub = s & 3, ch = chord(br), K = ch.f;
    var P4 = w ? w.P * 4 : 8;
    if (kind === "nil") return;
    if (kind === "fin") { if (s === 0) sfxFin(t, br); return; }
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
  var state = "idle", run = null, raf = 0, iv = 0, vb = 0, lastBeat = -1, visLog = [], poseT = 0, boardBar = -1, litN = 0, utaOn = false;
  function setPose(el, name, ms) {
    var src = IMG + name + ".svg";
    if (el.getAttribute("src") !== src) el.setAttribute("src", src);
    if (el === memou) { clearTimeout(poseT); if (ms) poseT = setTimeout(function () { if (state === "play") setPose(memou, "memou-ouen"); }, ms); }
  }
  function anim(el, frames, ms) { if (calm || !el.animate) return; try { el.animate(frames, { duration: ms, easing: "ease-out" }); } catch (e) {} }
  function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  // 帯: てん・つづけて・のこり(ことばの数)。おまけ(うた)のあいだは、あてた数・つづけて・のこりの てびょうし
  function hud() {
    if (utaOn && U) { nEl.textContent = U.hits; cEl.textContent = U.combo; rEl.textContent = Math.max(0, U.targets.length - U.next); return; }
    nEl.textContent = run ? run.score : 0;
    cEl.textContent = run ? run.combo : 0;
    rEl.textContent = run && G ? Math.max(0, G.N - run.hit - run.miss) : wordsOf(lvNow);
  }
  function setScene(sc) {
    scenes.forEach(function (e) { e.classList.toggle("on", +e.getAttribute("data-sc") === sc); });
    fogEl.classList.toggle("on", sc === 4);
    scname.innerHTML = poolHtml('[data-rz-sc="' + sc + '"]');
    stage.setAttribute("data-scene", sc);
  }
  function showBanner(html, ms) { banner.innerHTML = html; restart(banner, "on"); clearTimeout(showBanner.t); showBanner.t = setTimeout(function () { banner.classList.remove("on"); }, ms || 1200); }
  function showJudge(kind, pts) {                // pts=入った てん(当たりのとき)
    judgeEl.innerHTML = poolHtml('[data-rz-j="' + kind + '"]') + (pts ? "<small>+" + pts + "</small>" : "");
    judgeEl.className = "rz-judge rz-j--" + kind;
    restart(judgeEl, "on");
  }
  function showKotae(w) {                        // ミスのあと: 正しいことばを、少しのあいだ見せる
    var tt = document.createElement("p"), b;
    tt.className = "rz-toast rz-toast--kotae"; tt.innerHTML = poolHtml("[data-rz-kotae]");
    b = tt.querySelector("b");
    if (b) b.textContent = w.show.map(function (x) { return w.p + x; }).join("・");
    fx.appendChild(tt); setTimeout(function () { tt.remove(); }, 1700);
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
    } else if (br.kind === "fin") {
      out = ["お", "わ", "り", "!"].map(function (t) { return cellHtml([{ t: t }], "gold"); });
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
      b.classList.remove("ok", "sei", "dim", "auto", "wait");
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
    else if (br.kind === "fill") { setTag(""); setScene(stp(br.st).sc); hud(); showBanner(poolHtml("[data-rz-up]") + "<small>" + scname.innerHTML + "</small>", 1600); }
    else if (br.kind === "react") { setTag(""); special(br.w); if (D.sp[br.w.res.word] !== "ozu") $$("span", boardEl).forEach(function (s) { s.classList.add("lit"); }); }
    else if (br.kind === "fin") {                // おわり: であゆが大きく はねる
      setTag(""); setButtons(null);
      $$("span", boardEl).forEach(function (s) { s.classList.add("lit"); });
      setPose(memou, "memou-banzai"); setPose(ayu, "ayu-yorokobu"); restart(ayu, "rz-bigleap"); sparkle(12);
    }
    else if (br.kind === "word" && br.i > 0 && bars[br.i - 1].kind === "demo") setTag("kimi");   // 4字・5字の おてほんの すぐあと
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
    if (!G || state !== "play") return;
    sample();
    var t = now();
    // つぎの小節は、いまの語の答えが決まってから作る(「おおず」のあとの見せ場が分かるように)
    while (bars[vb].t0 + 4 * bars[vb].spb <= t) {
      if (bars[vb].kind === "word" && !bars[vb].w.res) lost(bars[vb]);   // 絵が とんで、答えを決めそこねた語
      if (state !== "play") return;               // おにで、いまのミスで おしまいになった
      var nb0 = bar(vb + 1); vb++; lastBeat = -1; onBarStart(nb0);
    }
    var br = bars[vb], p = (t - br.t0) / br.spb;
    if ((br.kind === "fin" && p >= 1.6) || br.kind === "nil") { endCard(); return; }   // しめの音を聞いてから、おわりの札
    if (p >= 0) {
      if (vb === 0 && lastBeat < 0 && boardBar !== 0) onBarStart(br);
      var beat = Math.min(3, Math.floor(p));
      while (lastBeat < beat) { lastBeat++; onBeat(br, lastBeat); }
      lightCalls(br, p);
    }
    waterEl.style.backgroundPosition = (-(((t - G.t0) / br.spb) * 26) % 120).toFixed(1) + "px 0";
    // つぎの升とボタンは、答えが決まってから出す(当たりでも、ミスでも)
    if (p >= 3.3 && (br.kind !== "word" || br.w.res)) {
      var nb = bar(vb + 1);
      if (!nb.shown) { nb.shown = true; drawBoard(nb); setButtons(nb); }
    }
    if (br.kind === "word" && !br.w.res && p > br.w.P + 0.55) miss(br, "oshite", -1, null, null);
    if (state === "play") raf = requestAnimationFrame(frame);
  }
  function lost(br) { br.w.res = { ok: false, why: "oshite", d: null, letter: "" }; run.miss++; run.combo = 0; hud(); oniMiss(); }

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
    var w = br.w, T = barT(br, w.P), win = wins(br.spb, LV[G.lv].wide), d = t - T - calOf(), letter = w.btn[u];
    // おす所より1拍より前の おしは、数えない(ゆらすだけ)。おしそびれた子の おくれた1回が、つぎのことばの「はやい」にならないように
    if (d < -1.15 * br.spb) { if (b) restart(b, "wait"); return; }
    if (b) restart(b, "down");
    if (d < -win.safe) return miss(br, "hayai", u, d, letter);
    if (d > win.safe) return miss(br, "osoi", u, d, letter);
    if (w.all.indexOf(letter) < 0) return miss(br, "chigau", u, d, letter);
    hit(br, u, letter, d, win);
  }
  function hit(br, u, letter, d, win) {
    var w = br.w, ad = Math.abs(d), g = ad <= win.pit ? "pitta" : ad <= win.ii ? "ii" : "safe";
    w.res = { ok: true, g: g, d: d, letter: letter, word: w.p + letter };
    run.hit++; run.combo++; if (run.combo > run.maxc) run.maxc = run.combo;
    if (g === "pitta") run.pitta++;
    run.ds.push(Math.round(d * 1000));
    var pts = PTS[g] + Math.min(100, 10 * (run.combo - 1));
    run.score += pts;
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
    showJudge(g, pts);
    var b = btnOf(u);
    btns.forEach(function (x) { x.disabled = true; if (x !== b) x.classList.add("dim"); });
    if (b) b.classList.add("ok");
    if (isNew) { var tt = document.createElement("p"); tt.className = "rz-toast"; tt.innerHTML = poolHtml("[data-rz-newtoast]"); fx.appendChild(tt); setTimeout(function () { tt.remove(); }, 1300); }
    setPose(ayu, g === "pitta" ? "ayu-yorokobu" : "ayu-haneru");
    restart(ayu, g === "pitta" ? "rz-bigleap" : "rz-leap");
    if (g === "pitta" && !calm) sparkle(3);
    if (G.lv === "o") ONI.n(run.hit + run.miss);
    if (run.combo > 0 && run.combo % 5 === 0 && !calm) sparkle(8);   // 5こ つづくごとに、きらきら
    hud();
  }
  // ミス: おわらない。てんが入らず、「つづけて」が 0 にもどるだけ。正しい字を升とボタンで見せて、つぎのことばへ
  function miss(br, why, u, d, letter) {
    if (state !== "play") return;
    var w = br.w;
    w.res = { ok: false, why: why, d: d, letter: letter || "" };
    run.miss++; run.combo = 0;
    if (audio && ctx) {
      var c0 = ctx.currentTime + 0.003, T = barT(br, w.P), tv = c0;
      if (why === "chigau") { tv = Math.max(c0, T); voice("q-" + letter, tv, 1.0); }      // ちがう字は、であゆが その字を拍で言ってしまう
      else if (why === "hayai" || why === "osoi") voice((w.all.indexOf(letter) >= 0 ? "d-" : "q-") + letter, c0, 1.0);
      sfxSoft(tv + (why === "oshite" ? 0 : 0.26), br);
    }
    if (boardBar === br.i) {                     // 答えの升に、正しい字を うすく出す
      var a = cells[w.P], s = document.createElement("span");
      a.className = "rz-cell rz-c--ans oshii"; a.innerHTML = ""; s.textContent = w.show[0]; a.appendChild(s);
    }
    showJudge(why);
    showKotae(w);
    var b = u >= 0 ? btnOf(u) : null;
    btns.forEach(function (x) {                  // 正しいボタンに わく。ほかは うすく
      var k = +x.getAttribute("data-u"), ok = k >= 0 && w.show.indexOf(w.btn[k]) >= 0;
      x.disabled = true;
      x.classList.add(ok ? "sei" : "dim");
    });
    if (b) restart(b, "wait");
    setPose(memou, "memou-kashige", 900); setPose(ayu, "ayu-kangaeru"); restart(ayu, "rz-wiggle");
    setTimeout(function () { if (state === "play" && run && !utaOn) setPose(ayu, "ayu-haneru"); }, 900);
    hud();
    oniMiss();
  }
  // おに: ミスでハートが1つへる。なくなったら、答えを少し見せてから おしまい
  function oniMiss() {
    if (!G || G.lv !== "o") return;
    ONI.n(run.hit + run.miss);
    if (!ONI.miss()) return;
    state = "end"; stopLoop();
    if (audio && ctx) hush();
    var g = G;
    setTimeout(function () { if (G === g && state === "end") oniEnd(false); }, 1200);
  }
  function oniEnd(win) {
    state = "end";
    root.classList.remove("rz-playing");
    root.classList.add("rz-big");
    zukanSync();
    box.hidden = false;
    ONI.show(box, win, startOni, showStart, TEST);
    box.scrollTop = 0;
  }
  function startOni() { if (lvNow !== "o") lvMae = lvNow; lvNow = "o"; startGame(); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; clearInterval(iv); iv = 0; }

  // ───────── 札 ─────────
  function tpl(name, prep) {                     // prep=画面に出す前に、札の中を直す(絵の入れかえ。出したあとに入れかえると、絵を2回読みに行く)
    var t = root.querySelector('template[data-rz-t="' + name + '"]'), f = t.content.cloneNode(true);
    if (prep) prep(f);
    box.innerHTML = "";
    box.appendChild(f);
    box.hidden = false;
    box.scrollTop = 0;
    // はじめと おわりの札は、舞台をのばして札をぜんぶ見せる(おわりの札が舞台の下で切れ、「見つけた ことば」とランキングの「のせる?」が かくれていた)
    root.classList.toggle("rz-big", name === "start" || name === "end" || name === "uta-end");
    ONI.wire(box, startOni, showStart);
    $$("[data-rz-go]", box).forEach(function (b) { b.addEventListener("click", startGame); });
    // はじめの札: むずかしさのボタンを おすと、その むずかしさで すぐ始まる
    $$("[data-rz-lv]", box).forEach(function (b) {
      b.addEventListener("click", function () { lvNow = b.getAttribute("data-rz-lv"); rec.lv = lvNow; save(); startGame(); });
    });
    $$("[data-rz-cal-open]", box).forEach(function (b) { b.addEventListener("click", function () { tpl("cal"); }); });
    $$("[data-rz-cal-go]", box).forEach(function (b) { b.addEventListener("click", startCal); });
    $$("[data-rz-back]", box).forEach(function (b) { b.addEventListener("click", showStart); });
    $$("[data-rz-uta-go]", box).forEach(function (b) { b.addEventListener("click", startUta); });
    sndInfo();
    // キーボードの人のために、おすボタンへ(はじめの札は、前に あそんだ むずかしさ)
    var go = box.querySelector('[data-rz-lv="' + lvNow + '"], [data-rz-go], [data-rz-cal-go]');
    if (go) setTimeout(function () { try { go.focus({ preventScroll: true }); } catch (e) {} }, 30);
    return box;
  }
  // 札の中の、音の「あり・なし」で変わる所(おまけのボタン・その注の字・いまの ずれ)
  function sndInfo() {
    var on = sndOn(), n = box.querySelector("[data-rz-cal-now]"), v = on ? rec.cal.a : rec.cal.v;
    $$("[data-rz-uta-go]", box).forEach(function (b) { b.disabled = !on || !D.uta; });
    $$("[data-rz-uta-note]", box).forEach(function (x) { x.innerHTML = poolHtml('[data-rz-un="' + (on ? "on" : "off") + '"]'); });
    if (n) n.textContent = (v > 0 ? "+" : "") + (v || 0);
  }
  function showStart() {
    utaOn = false; root.classList.remove("rz-utamode");
    if (lvNow === "o") lvNow = lvMae;            // おにのあとの「ふつうに あそぶ」は、その前に えらんでいた むずかしさ
    ONI.off();
    run = null; G = null;
    tpl("start");
    startInfo();
  }
  // はじめの札の記録: むずかしさのボタンの中に、いちばんの てん(★と数字)。下の行に、みつけた ことばの数
  function startInfo() {
    var bl = box.querySelector("[data-rz-best-line]"), any = false;
    $$("[data-rz-hi]", box).forEach(function (s) { var v = rec.hi[s.getAttribute("data-rz-hi")] || 0; s.textContent = v ? "★" + v : ""; if (v) any = true; });
    if (bl) {
      bl.hidden = !(any || rec.found.length);
      box.querySelector("[data-rz-hi-note]").hidden = !any;
      box.querySelector("[data-rz-found]").textContent = rec.found.length;
      box.querySelector("[data-rz-all]").textContent = ALL;
    }
    hud();
  }
  function syncSnd() { if (master && ctx) master.gain.setValueAtTime(sndOn() ? 0.9 : 0, ctx.currentTime); }
  // 音の「あり・なし」が変わったら(どのゲームも同じボタン)、ここの音の大きさと、札の中の字を合わせる
  if (OTO && OTO.onChange) OTO.onChange(function () {
    syncSnd(); sndInfo();
    // 音なしで始めた回は、目の時計で進めている。とちゅうで「あり」にしても、その回は鳴らせないので、つぎの回から鳴ると知らせる
    if (state === "play" && !audio && sndOn()) showBanner("<small>" + poolHtml("[data-rz-otonext]") + "</small>", 1600);
  });

  function resetStage() {
    fx.innerHTML = ""; banner.classList.remove("on"); judgeEl.className = "rz-judge"; judgeEl.innerHTML = "";
    cells.forEach(function (c) { c.className = "rz-cell"; c.innerHTML = ""; }); boardEl.className = "rz-board";
    dots.forEach(function (d) { d.className = ""; });
    setPose(memou, "memou-ouen"); setPose(ayu, "ayu-haneru"); ayu.className = "rz-ayu"; memou.className = "rz-memou"; memou.style.transform = "";
    stage.classList.remove("rz-glow");
    setTag(""); setButtons(null);
  }
  function startGame() {
    if (sndOn() && ensureAudio()) {
      try { ctx.resume(); } catch (e) {}
      unlock();
      tpl("load");
      loadKoe().then(function () { if (document.hidden) showStart(); else begin(true); });   // 読みこむ間に ほかの画面へ うつっていたら、はじめない
    } else begin(false);
  }
  function begin(a) {
    stopLoop(); resetStage(); U = null; utaOn = false; root.classList.remove("rz-utamode");
    audio = !!(a && ctx);
    run = { score: 0, hit: 0, miss: 0, combo: 0, maxc: 0, pitta: 0, ds: [], nw: [] };
    offs = []; visLog = []; bars = []; vb = 0; lastBeat = -1; boardBar = -1; sch = { bi: 0, s: 0 }; lateN = 0; jank = 0; frames = 0; lastF = 0;
    if (audio) {
      [music, sfxBus].forEach(function (g) { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(1, ctx.currentTime); });
      voiceBus.gain.cancelScheduledValues(ctx.currentTime); voiceBus.gain.setValueAtTime(1.15, ctx.currentTime);
      syncSnd(); sample();
    }
    // N=ことばの数・per=1つの面のことばの数・mid=まん中の「おおず」が出る所・spN=見せ場のあることばを出した数・fin=おわりの小節を作ったか
    G = { lv: lvNow, per: LV[lvNow].per, N: wordsOf(lvNow), t0: ahead() + 0.8, nw: 0, st: 0, lastP: "", lastTame: false, used: [], queue: [], fresh: null, spN: 0, midOzu: 0, fin: 0 };
    G.mid = Math.floor(G.N / 2) - 1 + rnd(3);
    if (G.lv === "o") ONI.begin({ life: 5, all: G.N }); else ONI.off();
    bar(3);
    setScene(stp(0).sc); hud();
    drawBoard(bars[0]); setButtons(null);
    state = "play";
    box.hidden = true;
    root.classList.add("rz-playing");
    try { root.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" }); } catch (e) {}
    if (audio) { iv = setInterval(tick, 25); tick(); }
    raf = requestAnimationFrame(frame);
  }
  // おわりの札: てん(大きく)→ いちばんの記録 → あてた数 → もういちど → ランキングにのせる欄 → あたらしく みつけた ことば → ひとこと
  function endCard() {
    if (state !== "play") return;
    if (G.lv === "o") { setTimeout(stopLoop, 300); oniEnd(true); return; }
    state = "end";
    root.classList.remove("rz-playing");
    var lv = G.lv, old = rec.hi[lv] || 0, newBest = !TEST && run.score > old;
    if (newBest) rec.hi[lv] = run.score;
    rec.plays = (rec.plays || 0) + 1;
    save();
    // 題は、当てた割合で3つ(9割から・5割から・ほか)。どれも、さいごまで あそんだ人への ことば
    var rate = run.hit / G.N, kind = rate >= 0.9 ? "sugoi" : rate >= 0.5 ? "yatta" : "dekita";
    var top = newBest || kind === "sugoi";       // 絵は、よろこぶ絵だけ。札に はじめから在るのは、おうえんの絵
    tpl("end", function (f) {
      if (!top && kind !== "yatta") return;
      f.querySelector("[data-rz-end-m]").setAttribute("src", IMG + (top ? "memou-banzai" : "memou-kirakira") + ".svg");
      f.querySelector("[data-rz-end-d]").setAttribute("src", IMG + (top ? "ayu-yorokobu" : "ayu-kirakira") + ".svg");
    });
    box.querySelector("[data-rz-end-t]").innerHTML = poolHtml('[data-rz-end="' + kind + '"]');
    box.querySelector("[data-rz-end-lv]").innerHTML = poolHtml('[data-rz-lvname="' + lv + '"]');
    box.querySelector("[data-rz-end-s]").textContent = run.score;
    box.querySelector("[data-rz-new]").hidden = !newBest;
    box.querySelector("[data-rz-hi-line]").hidden = newBest || !old;
    box.querySelector("[data-rz-end-hi]").textContent = old;
    box.querySelector("[data-rz-end-n]").textContent = run.hit;
    box.querySelector("[data-rz-end-a]").textContent = G.N;
    box.querySelector("[data-rz-end-p]").textContent = run.pitta;
    box.querySelector("[data-rz-end-c]").textContent = run.maxc;
    if (run.nw.length) { box.querySelector("[data-rz-nw-line]").hidden = false; box.querySelector("[data-rz-nw]").textContent = run.nw.join("・"); }
    var pair = newBest ? ["e-m-sugoi", "e-d-yatta"] : kind === "dekita" ? ["e-d-rizumu", "e-d-mouikkai"] : ["e-d-yatta", "e-d-mouikkai"];
    var lines = box.querySelector("[data-rz-lines]");
    pair.forEach(function (id) { var p = pool.querySelector('[data-rz-line="' + id + '"]'); if (p) { var c = p.cloneNode(true); c.className = "rz-line rz-line--" + id.charAt(2); lines.appendChild(c); } });
    if (audio && ctx && koeBuf && sndOn()) {
      var t = ctx.currentTime + 0.3, e1 = voice(pair[0], t);
      voice(pair[1], (e1 || t) + 0.25);
    }
    zukanSync();
    hud();
    setTimeout(stopLoop, 300);
    // ランキングに のせるかを聞く欄は、「もういちど」のすぐ下に入る。0てんのときと、確かめのときは聞かない
    if (!TEST && run.score > 0) {
      try { document.dispatchEvent(new CustomEvent("kd-game-end", { detail: { board: "rizumu", score: run.score, card: box.querySelector("[data-rz-rank]") || box.querySelector(".kg-card") } })); } catch (e) {}
    }
  }
  function stopGame() {
    if (audio && ctx) { hush(); voiceBus.gain.setValueAtTime(0, ctx.currentTime + 0.05); }
    if (state === "uta") stopUta(0.1);
    state = "end"; stopLoop(); root.classList.remove("rz-playing");
    tpl("stop");
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden && (state === "play" || state === "cal" || state === "uta")) stopGame(); });

  // ───────── タイミングあわせ(100 の速さで4つ数えて、10回おす) ─────────
  var calTaps = [], calT0 = 0, calSpb = 0.6, calLast = 13, calSeen = -1;
  function startCal() {
    var a = !!(sndOn() && ensureAudio());
    if (a) { try { ctx.resume(); } catch (e) {} unlock(); }
    stopLoop(); resetStage();
    audio = a; calTaps = []; offs = []; calSeen = -1; sch = { bi: 0, s: 0 }; G = null; run = null; utaOn = false;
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


  // ───────── おまけ: うたで てびょうし(このサイトの うた「霧のひとつぶ」の1番) ─────────
  // 曲の速さは そのまま(1分に約105拍)。手拍子は2拍目と4拍目。ミスをしても、うたの おわりまで あそべる(「つづけて」が0にもどるだけ)。
  // 拍の時刻は、曲を数字で数えた格子(D.uta)。曲の声と重ならないように、メモうの声は前奏の「いくよ・せーの」だけ。
  var utaBuf = null, utaP = null, U = null, utaBus = null;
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
    if (!D.uta || !sndOn() || !ensureAudio()) return;
    try { ctx.resume(); } catch (e) {}
    unlock();
    tpl("load");
    Promise.all([loadKoe(), loadUta()]).then(function () { if (utaBuf && !document.hidden) beginUta(); else showStart(); });
  }
  function beginUta() {
    stopLoop(); resetStage();
    audio = true; offs = []; visLog = []; G = null; run = null; lateN = 0; jank = 0; frames = 0; lastF = 0;
    if (!utaBus) { utaBus = ctx.createGain(); utaBus.connect(master); }
    [music, sfxBus, utaBus].forEach(function (g) { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(1, ctx.currentTime); });
    voiceBus.gain.cancelScheduledValues(ctx.currentTime); voiceBus.gain.setValueAtTime(1.15, ctx.currentTime);
    syncSnd(); sample();
    U = { t0: ctx.currentTime + 0.6, hits: 0, pitta: 0, combo: 0, maxc: 0, ds: [], res: {}, next: 0, lastJ: -99, lastHit: -9, bar: -1 };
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
    btns.forEach(function (b, i) { var u = i === 2 ? 0 : -1; b.setAttribute("data-u", u); b.classList.toggle("off", u < 0); b.classList.remove("ok", "sei", "dim", "auto"); b.disabled = u < 0; keyEls[i].textContent = u === 0 ? "タ" : "・"; hintEls[i].textContent = u === 0 ? "1" : ""; });
    utaOn = true; root.classList.add("rz-utamode");
    setTag("uta"); hud();
    state = "uta"; box.hidden = true;
    root.classList.add("rz-playing");
    try { root.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" }); } catch (e) {}
    iv = setInterval(sample, 50);
    raf = requestAnimationFrame(frame);
  }
  function utaBoard(barN) {
    var head = D.uta.head0 + barN * 4;
    cells.forEach(function (el, k) {
      var j = head + k, tg = j >= U.j0 && j % 2 === D.uta.back && j < D.uta.end_i;
      var r = U.res[j];
      el.className = "rz-cell " + (tg ? "rz-c--ans" + (r ? (r.ok ? " ok" : " oshii") : "") : "rz-c--rest");
      el.innerHTML = "";
      var s = document.createElement("span"); s.textContent = tg ? "タ" : (j < U.j0 ? "♪" : "・"); if (tg) s.className = "lit"; el.appendChild(s);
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
      U.next++;
      if (!U.res[tg]) utaMiss(tg, "oshite");
      tg = U.targets[U.next];
    }
    if (t > bj(D.uta.end_i) + D.uta.fade - 0.3) return endUta();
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
    if (U.res[j]) { if (Math.abs(bd) > win.safe) utaMiss(-1, bd < 0 ? "hayai" : "osoi"); return; }
    if (Math.abs(bd) > win.safe) { utaMiss(-1, bd < 0 ? "hayai" : "osoi"); return; }
    var ad = Math.abs(bd), g = ad <= win.pit ? "pitta" : ad <= win.ii ? "ii" : "safe";
    U.res[j] = { ok: true, g: g, d: bd }; U.hits++; U.lastHit = t; U.ds.push(Math.round(bd * 1000));
    U.combo++; if (U.combo > U.maxc) U.maxc = U.combo;
    if (g === "pitta") U.pitta++;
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
  // おまけのミス: おわらない。「つづけて」が 0 にもどるだけ(音は鳴らさない。うたの じゃまをしない)
  function utaMiss(j, why) {
    if (j >= 0) U.res[j] = { ok: false, why: why };
    U.combo = 0;
    showJudge(why);
    if (j >= 0) { var cl = boardEl.querySelector('[data-j="' + j + '"]'); if (cl) cl.className = "rz-cell rz-c--ans oshii"; }
    hud();
  }
  function stopUta(sec) {
    if (!U || !ctx) return;
    var t = ctx.currentTime;
    utaBus.gain.cancelScheduledValues(t); utaBus.gain.setValueAtTime(utaBus.gain.value, t); utaBus.gain.linearRampToValueAtTime(0, t + (sec || 0.1));
    try { U.src.stop(t + (sec || 0.1) + 0.05); } catch (e) {}
  }
  function endUta() {                            // うたの おわりまで来た
    if (state !== "uta") return;
    stopUta(0.4);
    state = "end"; stopLoop(); root.classList.remove("rz-playing");
    rec.uta = rec.uta || 0;
    var newBest = !TEST && U.hits > rec.uta;
    if (newBest) rec.uta = U.hits;
    save();
    tpl("uta-end");
    box.querySelector("[data-rz-end-t]").innerHTML = poolHtml('[data-rz-end="uta-ok"]');
    box.querySelector("[data-rz-end-n]").textContent = U.hits;
    box.querySelector("[data-rz-end-p]").textContent = U.pitta;
    box.querySelector("[data-rz-end-a]").textContent = U.targets.length;
    box.querySelector("[data-rz-end-c]").textContent = U.maxc;
    box.querySelector("[data-rz-new]").hidden = !newBest;
    if (koeBuf && sndOn()) voice(newBest ? "e-m-sugoi" : "e-d-yatta", ctx.currentTime + 0.5);
    setTag("");
    hud();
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
    info: function () { return { now: now(), vb: vb, audio: audio, off: off, shift: koeShift, n: run ? run.hit : 0, miss: run ? run.miss : 0, score: run ? run.score : 0, combo: run ? run.combo : 0, maxc: run ? run.maxc : 0, pitta: run ? run.pitta : 0, lv: G ? G.lv : lvNow, N: G ? G.N : wordsOf(lvNow), nw: G ? G.nw : 0, snd: sndOn(), koe: !!koeBuf, lat: ctx ? [ctx.baseLatency || 0, ctx.outputLatency || 0] : null, st: G ? G.st : 0, calT0: calT0, calSpb: calSpb, late: lateN, jank: jank, frames: frames, pnow: pnow() }; },
    bars: function () { return bars.map(function (b) { var w = b.w; return { i: b.i, kind: b.kind, st: b.st, t0: b.t0, spb: b.spb, sw: b.sw, T: w ? barT(b, w.P) : null, p: w ? w.p : null, all: w ? w.all : null, btn: w ? w.btn : null, tame: w ? w.tame : null, res: w ? w.res : null }; }); },
    ds: function () { return run ? run.ds.slice() : []; },
    vis: function () { return visLog.slice(); },
    out: function () { return master; },
    ctx: function () { return ctx; },
    uta: function () { if (!U) return null; return { t0: U.t0, j0: U.j0, targets: U.targets.map(function (j) { return { j: j, T: bj(j) }; }), res: U.res, hits: U.hits, pitta: U.pitta, combo: U.combo, maxc: U.maxc, ds: U.ds.slice(), next: U.next }; }
  };

  zukanSync(); setScene(0); setButtons(null);
  showStart();
})();
