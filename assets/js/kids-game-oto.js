// こども大洲のゲームの音。曲(BGM)と こうか音を、このページの中で作って鳴らす(Web Audio)。
// ・音のファイルは無い。外へは何も読みに行かない。曲は、このサイトのために作ったもの(下の KYOKU)。
// ・鳴らすのは、遊ぶ人がボタンをおしてから。ページを開いただけでは、音の道具も作らない。
// ・「おと あり・なし」(data-oto のボタン)は、この端末の中(localStorage の kd-oto)に覚える。どこへも送らない。
// ・ほかの画面にうつったら止める。読み上げの声が出ているあいだは、曲を小さくする。
// ゲームからは window.kdOto.bgm("なまえ")・stop()・se("なまえ") をよぶだけ。
(function () {
  "use strict";
  var KEY = "kd-oto";
  var AC = window.AudioContext || window.webkitAudioContext;
  var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  function lsGet() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function lsSet(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  var on = lsGet() !== "off";
  var subs = [];

  // ───────── 音の高さと和音 ─────────
  var NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  function midi(s) {
    var m = /^([a-g])([#b]?)(\d)$/.exec(s);
    return 12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
  }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  var QUAL = { "": [0, 4, 7], m: [0, 3, 7], "7": [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], "5": [0, 7] };
  function chordOf(sym) {
    var m = /^([A-G])([#b]?)(.*)$/.exec(sym);
    var pc = NOTE[m[1].toLowerCase()] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
    return { pc: (pc + 12) % 12, q: QUAL[m[3]] };
  }
  // 和音の n 番目の音(0=根音。和音の音を下から順に、足りなくなったら1オクターブ上へ)。base は根音を置く高さ(MIDI)
  function tone(ch, n, base) {
    var L = ch.q.length, root = base + ((ch.pc - base) % 12 + 12) % 12;
    return root + ch.q[((n % L) + L) % L] + 12 * Math.floor(n / L);
  }

  // ───────── 曲 ─────────
  // bpm=1分の拍の数・sig=1小節の拍・sub=1拍をいくつに分けるか・sw=はねる量(0〜0.2)
  // form=段の並び・chords=段ごとの和音(| で小節。1小節に2つ書くと半分ずつ)・lead=段ごとのメロディー(音:長さ。長さは sub の数)
  // parts=ばんそう。pat は「いつ,和音の何番目,長さ[,強さ]」。R=根音 F=5度 T=3度 O=1オクターブ上の根音 C=和音ぜんぶ
  var KYOKU = {
    // のんびり(えあわせ・まちがいさがし)。へ長調・ゆっくり
    nonbiri: {
      bpm: 88, sig: 4, sub: 4, sw: 0, vol: 1, form: "A B C B",
      chords: {
        A: "F | Dm7 | Bb | C7 | F | Dm7 | Gm7 | C7",
        B: "F | Dm7 | Bb | C7 | Am7 | Dm7 | Gm7 C7 | F",
        C: "Bb | Bb | Am7 | Dm7 | Gm7 | Gm7 | C7 | C7"
      },
      lead: {
        v: "piano", g: 0.62, rev: 0.3, pan: 0.06,
        A: "a4:2 c5:2 f5:4 g5:2 f5:2 c5:4 | d5:6 f5:2 e5:2 d5:2 a4:4 | bb4:2 d5:2 f5:4 g5:2 f5:2 d5:4 | e5:6 d5:2 c5:8 | a4:2 c5:2 f5:4 a5:2 g5:2 f5:4 | a5:6 g5:2 f5:2 e5:2 d5:4 | bb4:2 d5:2 g5:4 f5:2 d5:2 bb4:4 | c5:4 e5:4 g5:4 r:4",
        B: "a4:2 c5:2 f5:4 g5:2 f5:2 c5:4 | d5:6 f5:2 e5:2 d5:2 a4:4 | bb4:2 d5:2 f5:4 g5:2 f5:2 d5:4 | e5:6 d5:2 c5:8 | c5:2 e5:2 a5:4 g5:2 e5:2 c5:4 | d5:2 f5:2 a5:6 f5:2 d5:4 | g5:2 f5:2 d5:4 e5:2 d5:2 c5:4 | f5:8 r:8",
        C: "f5:4 d5:2 f5:2 bb5:6 a5:2 | g5:4 f5:2 d5:2 f5:8 | e5:4 c5:2 e5:2 a5:6 g5:2 | f5:4 e5:2 d5:2 a4:8 | bb4:4 d5:2 g5:2 bb5:6 a5:2 | g5:4 f5:2 d5:2 g5:8 | e5:2 g5:2 c6:4 bb5:2 g5:2 e5:4 | d5:4 e5:4 g5:4 r:4"
      },
      parts: [
        { v: "bass", g: 0.5, base: 36, pat: "0,R,10 12,F,4" },
        { v: "harp", g: 0.3, rev: 0.25, pan: -0.3, base: 48, pat: "0,0,2 2,2,2 4,3,2 6,2,2 8,4,2 10,2,2 12,3,2 14,2,2" },
        { v: "pad", g: 0.26, rev: 0.4, base: 55, pat: "0,C,16" }
      ],
      drums: { shaker: "2:.3 6:.22 10:.3 14:.22", tri: "0:.2/8" }
    },
    // わくわく(栗ひろい・赤橋)。と長調・はやめ
    wakuwaku: {
      bpm: 120, sig: 4, sub: 4, sw: 0, vol: 1, form: "A B C B",
      chords: {
        A: "G | G | C | D | G | Em | C | D",
        B: "G | G | C | D | Em | C | Am7 D7 | G",
        C: "C | C | G | G | Am | Am | D | D7"
      },
      lead: {
        v: "marimba", g: 0.72, rev: 0.22, pan: 0.05,
        A: "d5:2 g5:2 b5:2 g5:2 a5:2 g5:2 d5:4 | d5:2 g5:2 b5:2 d6:4 b5:2 g5:4 | e5:2 g5:2 c6:2 g5:2 a5:2 g5:2 e5:4 | f#5:2 a5:2 d6:4 c6:2 a5:2 f#5:4 | d5:2 g5:2 b5:2 g5:2 a5:2 g5:2 d5:4 | e5:2 g5:2 b5:2 e6:4 d6:2 b5:4 | c6:4 b5:2 a5:2 g5:4 e5:4 | d5:2 f#5:2 a5:2 f#5:2 d5:4 r:4",
        B: "d5:2 g5:2 b5:2 g5:2 a5:2 g5:2 d5:4 | d5:2 g5:2 b5:2 d6:4 b5:2 g5:4 | e5:2 g5:2 c6:2 g5:2 a5:2 g5:2 e5:4 | f#5:2 a5:2 d6:4 c6:2 a5:2 f#5:4 | b5:6 a5:2 g5:4 e5:4 | c6:6 b5:2 a5:4 g5:4 | a5:2 c6:2 e6:4 d6:2 c6:2 a5:4 | g5:2 b5:2 d6:2 b5:2 g5:4 r:4",
        C: "e5:4 g5:4 c6:6 b5:2 | a5:2 g5:2 e5:4 g5:8 | d5:4 g5:4 b5:6 a5:2 | g5:2 d5:2 b4:4 d5:8 | c5:4 e5:4 a5:6 g5:2 | e5:2 c5:2 a4:4 c5:4 e5:4 | f#5:2 a5:2 d6:2 a5:2 f#5:2 a5:2 d6:4 | c6:2 a5:2 f#5:2 d5:2 a5:4 r:4"
      },
      parts: [
        { v: "bass", g: 0.5, base: 36, pat: "0,R,3 4,O,2 8,F,3 12,O,2" },
        { v: "piano", g: 0.22, rev: 0.2, pan: -0.25, base: 55, pat: "2,C,2 6,C,2 10,C,2 14,C,2" },
        { v: "pad", g: 0.16, rev: 0.3, base: 55, pat: "0,C,16" }
      ],
      drums: { kick: "0:.7 8:.6", rim: "4:.5 12:.5", shaker: "0:.3 2:.5 4:.3 6:.5 8:.3 10:.5 12:.3 14:.5" }
    },
    // てくてく(すごろく)。は長調・歩くはやさ・すこし はねる
    tekuteku: {
      bpm: 104, sig: 4, sub: 4, sw: 0.13, vol: 1.2, form: "A B C B",
      chords: {
        A: "C | C | F | C | Am | Dm7 | G7 | C G7",
        B: "C | C | F | C | Am | Dm7 | G7 | C",
        C: "F | F | C | C | Dm7 | G7 | Em7 Am7 | Dm7 G7"
      },
      lead: {
        v: "flute", g: 0.5, rev: 0.28, pan: 0.05, cut: 0.82,
        A: "g4:2 c5:2 e5:4 g5:2 e5:2 c5:4 | d5:2 e5:2 d5:2 c5:2 g4:8 | a4:2 c5:2 f5:4 a5:2 f5:2 c5:4 | e5:2 f5:2 e5:2 d5:2 c5:8 | a4:2 c5:2 e5:4 a5:4 e5:4 | f5:2 e5:2 d5:4 a4:4 d5:4 | g4:2 b4:2 d5:2 f5:2 e5:2 d5:2 b4:4 | c5:6 r:2 g4:2 a4:2 b4:4",
        B: "g4:2 c5:2 e5:4 g5:2 e5:2 c5:4 | d5:2 e5:2 d5:2 c5:2 g4:8 | a4:2 c5:2 f5:4 a5:2 f5:2 c5:4 | e5:2 f5:2 e5:2 d5:2 c5:8 | a4:2 c5:2 e5:4 a5:4 e5:4 | f5:2 e5:2 d5:4 a4:4 d5:4 | g4:2 b4:2 d5:2 f5:2 e5:2 d5:2 b4:4 | c5:8 r:8",
        C: "c5:2 f5:2 a5:4 c6:4 a5:4 | g5:2 f5:2 d5:2 c5:2 f5:8 | g4:2 c5:2 e5:4 g5:4 e5:4 | d5:2 c5:2 a4:2 g4:2 c5:8 | d5:2 f5:2 a5:4 c6:4 a5:4 | b5:2 a5:2 g5:2 f5:2 d5:4 g5:4 | e5:2 g5:2 b5:4 a5:2 g5:2 e5:4 | d5:2 f5:2 a5:4 g5:2 f5:2 d5:4"
      },
      parts: [
        { v: "bass", g: 0.52, base: 36, pat: "0,R,3 8,F,3" },
        { v: "harp", g: 0.26, rev: 0.2, pan: -0.25, base: 55, pat: "4,C,2 12,C,2" },
        { v: "pad", g: 0.14, rev: 0.3, base: 55, pat: "0,C,16" }
      ],
      drums: { wood: "0:.5 8:.5", wood2: "4:.4 12:.4 14:.18", shaker: "2:.2 6:.2 10:.2" }
    },
    // かんがえる(くらべっこ・ごみわけ)。イ短調・はじく音・時計のチクタク
    kangae: {
      bpm: 96, sig: 4, sub: 4, sw: 0, vol: 1.9, form: "A C B",
      chords: {
        A: "Am | Am | Dm | E7 | Am | F | Dm | E7",
        B: "Am | Am | Dm | E7 | Am | F | Dm E7 | Am",
        C: "C | G | Am | Em | F | C | Dm | E7"
      },
      lead: {
        v: "pizz", g: 0.6, rev: 0.26, pan: 0.05,
        A: "a4:2 c5:2 e5:2 a5:2 r:8 | g5:2 e5:2 c5:2 a4:2 r:8 | d5:2 f5:2 a5:2 d6:2 r:4 a5:4 | g#5:2 e5:2 d5:2 b4:2 e5:8 | a4:2 c5:2 e5:2 a5:2 r:4 c6:4 | a5:2 f5:2 c5:2 a4:2 f5:8 | d5:2 e5:2 f5:2 a5:2 d6:4 a5:4 | g#5:4 b5:4 e5:4 r:4",
        B: "a4:2 c5:2 e5:2 a5:2 r:8 | g5:2 e5:2 c5:2 a4:2 r:8 | d5:2 f5:2 a5:2 d6:2 r:4 a5:4 | g#5:2 e5:2 d5:2 b4:2 e5:8 | a4:2 c5:2 e5:2 a5:2 r:4 c6:4 | a5:2 f5:2 c5:2 a4:2 f5:8 | d5:2 f5:2 a5:4 g#5:2 e5:2 b4:4 | a4:8 r:8",
        C: "e5:4 g5:4 c6:6 g5:2 | b5:4 g5:4 d5:8 | c5:4 e5:4 a5:6 e5:2 | g5:4 e5:4 b4:8 | a4:2 c5:2 f5:4 a5:2 c6:2 a5:4 | g5:2 e5:2 c5:4 e5:8 | d5:2 f5:2 a5:4 f5:2 d5:2 a4:4 | b4:2 d5:2 e5:2 g#5:2 b5:4 r:4"
      },
      parts: [
        { v: "pizz", g: 0.5, base: 36, pat: "0,R,4 8,F,4" },
        { v: "marimba", g: 0.22, rev: 0.25, pan: -0.3, base: 57, pat: "0,0,2 2,1,2 4,2,2 6,1,2 8,0,2 10,1,2 12,2,2 14,1,2" },
        { v: "pad", g: 0.34, rev: 0.35, base: 57, pat: "0,C,16" }
      ],
      drums: { wood: "0:.4", wood2: "8:.32", shaker: "4:.16 12:.16" }
    },
    // ほしぞら(星つなぎ)。変ホ長調・とてもゆっくり・ガラスの音
    yozora: {
      bpm: 66, sig: 4, sub: 4, sw: 0, vol: 1.1, form: "A B",
      chords: {
        A: "Ebmaj7 | Cm7 | Abmaj7 | Bb | Ebmaj7 | Gm7 | Abmaj7 | Bb",
        B: "Cm7 | Gm7 | Abmaj7 | Eb | Fm7 | Bb7 | Ebmaj7 | Bb"
      },
      lead: {
        v: "bell", g: 0.5, rev: 0.5, pan: 0.1,
        A: "g5:8 bb5:4 d6:4 | c6:8 bb5:4 g5:4 | ab5:6 g5:2 eb5:8 | f5:8 r:8 | g5:8 bb5:4 eb6:4 | d6:8 bb5:4 g5:4 | c6:6 bb5:2 ab5:4 g5:4 | f5:4 bb5:12",
        B: "eb5:4 g5:4 c6:8 | d5:4 g5:4 bb5:8 | c5:4 eb5:4 ab5:6 g5:2 | g5:12 r:4 | ab5:4 c6:4 eb6:8 | d6:6 c6:2 bb5:4 ab5:4 | g5:16 | r:8 f5:4 bb5:4"
      },
      parts: [
        { v: "bass", g: 0.42, base: 36, pat: "0,R,16" },
        { v: "piano", g: 0.3, rev: 0.4, pan: -0.25, base: 51, pat: "0,0,2 2,2,2 4,3,2 6,4,2 8,3,2 10,2,2 12,3,2 14,2,2" },
        { v: "pad", g: 0.3, rev: 0.5, base: 51, pat: "0,C,16" }
      ],
      drums: { tri: "10:.12/2" }
    },
    // かわ(川のぼり)。に長調・8分の6拍子・ながれるように
    kawa: {
      bpm: 232, sig: 6, sub: 2, sw: 0, vol: 1, form: "A B C B",
      chords: {
        A: "D | A | Bm | G | D | A | G | A",
        B: "D | A | Bm | G | Em | A7 | D | D",
        C: "G | D | Em | Bm | G | D | Em | A7"
      },
      lead: {
        v: "flute", g: 0.5, rev: 0.32, pan: 0.05,
        A: "f#5:6 a5:4 f#5:2 | e5:6 c#5:4 e5:2 | d5:4 f#5:2 b5:6 | b5:2 g5:2 d5:2 b4:6 | f#5:6 a5:4 d6:2 | c#6:6 a5:4 e5:2 | g5:2 b5:2 d6:2 b5:4 g5:2 | a5:6 e5:6",
        B: "f#5:6 a5:4 f#5:2 | e5:6 c#5:4 e5:2 | d5:4 f#5:2 b5:6 | b5:2 g5:2 d5:2 b4:6 | e5:4 g5:2 b5:6 | a5:2 g5:2 e5:2 c#5:6 | d5:4 f#5:2 a5:6 | d6:6 r:6",
        C: "b5:6 d6:4 b5:2 | a5:6 f#5:6 | g5:6 b5:4 g5:2 | f#5:6 d5:6 | g5:2 a5:2 b5:2 d6:6 | a5:2 f#5:2 d5:2 a5:6 | g5:4 e5:2 b5:6 | a5:4 g5:2 e5:4 c#5:2"
      },
      parts: [
        { v: "bass", g: 0.5, base: 38, pat: "0,R,10" },
        { v: "harp", g: 0.34, rev: 0.28, pan: -0.28, base: 50, pat: "0,0,2 2,2,2 4,3,2 6,4,2 8,3,2 10,2,2" },
        { v: "pad", g: 0.2, rev: 0.4, base: 57, pat: "0,C,12" }
      ],
      drums: { shaker: "0:.4 2:.16 4:.2 6:.34 8:.16 10:.2", kick: "0:.42" }
    },
    // おしろ(大洲城・カルタ)。5つの音の音階(ソラシレミ)・ことのような音
    oshiro: {
      bpm: 80, sig: 4, sub: 4, sw: 0, vol: 1.3, form: "A C B",
      chords: {
        A: "G5 | G5 | E5 | E5 | G5 | D5 | E5 | D5",
        B: "G5 | G5 | E5 | E5 | G5 | D5 | E5 D5 | G5",
        C: "A5 | A5 | E5 | E5 | D5 | D5 | G5 | D5"
      },
      lead: {
        v: "koto", g: 0.56, rev: 0.34, pan: 0.05,
        A: "d5:4 e5:2 g5:2 a5:6 g5:2 | e5:2 d5:2 b4:4 d5:8 | e5:4 g5:2 a5:2 b5:6 a5:2 | g5:2 e5:2 d5:4 e5:8 | d5:4 e5:2 g5:2 a5:4 b5:4 | d6:6 b5:2 a5:8 | b5:2 a5:2 g5:2 e5:2 g5:4 a5:4 | d5:12 r:4",
        B: "d5:4 e5:2 g5:2 a5:6 g5:2 | e5:2 d5:2 b4:4 d5:8 | e5:4 g5:2 a5:2 b5:6 a5:2 | g5:2 e5:2 d5:4 e5:8 | d5:4 e5:2 g5:2 a5:4 b5:4 | d6:6 b5:2 a5:8 | b5:2 a5:2 g5:2 e5:2 d5:4 e5:4 | g5:12 r:4",
        C: "a5:4 b5:2 d6:2 e6:6 d6:2 | b5:2 a5:2 e5:4 a5:8 | g5:4 a5:2 b5:2 e6:6 d6:2 | b5:2 a5:2 g5:4 e5:8 | d5:2 e5:2 g5:2 a5:2 d6:8 | b5:2 a5:2 g5:2 e5:2 d5:8 | g5:4 a5:2 b5:2 d6:4 b5:4 | a5:8 r:8"
      },
      parts: [
        { v: "bass", g: 0.42, base: 38, pat: "0,R,14" },
        { v: "koto", g: 0.3, rev: 0.3, pan: -0.28, base: 50, pat: "0,0,4 4,1,4 8,2,4 12,1,4" },
        { v: "pad", g: 0.22, rev: 0.45, base: 50, pat: "0,C,16" }
      ],
      drums: { taiko: "0:.3", wood: "12:.2 14:.12" }
    },
    // きしゃ(線路)。イ長調・はねる・シュッシュッ
    kisha: {
      bpm: 112, sig: 4, sub: 4, sw: 0.15, vol: 0.95, form: "A B C",
      chords: {
        A: "A | A | D | A | F#m | Bm7 | E7 | E7",
        B: "A | A | D | A | F#m | Bm7 | E7 | A",
        C: "D | D | A | A | Bm7 | E7 | A | E7"
      },
      lead: {
        v: "piano", g: 0.6, rev: 0.22, pan: 0.05, cut: 0.9,
        A: "e5:2 a5:2 c#6:4 b5:2 a5:2 e5:4 | c#5:2 e5:2 a5:4 e5:8 | f#5:2 a5:2 d6:4 c#6:2 a5:2 f#5:4 | e5:2 c#5:2 a4:4 c#5:4 e5:4 | f#5:2 a5:2 c#6:4 a5:4 f#5:4 | b4:2 d5:2 f#5:4 a5:4 f#5:4 | e5:2 g#5:2 b5:2 d6:2 b5:4 g#5:4 | e5:8 r:4 e5:2 g#5:2",
        B: "e5:2 a5:2 c#6:4 b5:2 a5:2 e5:4 | c#5:2 e5:2 a5:4 e5:8 | f#5:2 a5:2 d6:4 c#6:2 a5:2 f#5:4 | e5:2 c#5:2 a4:4 c#5:4 e5:4 | f#5:2 a5:2 c#6:4 a5:4 f#5:4 | b4:2 d5:2 f#5:4 a5:4 f#5:4 | e5:2 g#5:2 b5:2 d6:2 b5:4 g#5:4 | a5:8 r:8",
        C: "a5:4 f#5:4 d6:6 a5:2 | b5:2 a5:2 f#5:4 a5:8 | e5:4 c#5:4 a5:6 e5:2 | f#5:2 e5:2 c#5:4 e5:8 | d5:2 f#5:2 b5:4 a5:2 f#5:2 d5:4 | e5:2 g#5:2 b5:4 d6:4 b5:4 | c#6:4 a5:4 e5:4 a5:4 | g#5:4 b5:4 e5:4 r:4"
      },
      parts: [
        { v: "bass", g: 0.5, base: 33, pat: "0,R,3 4,T,3 8,F,3 12,T,3" },
        { v: "harp", g: 0.24, rev: 0.2, pan: -0.25, base: 57, pat: "6,C,2 14,C,2" },
        { v: "pad", g: 0.14, rev: 0.3, base: 57, pat: "0,C,16" }
      ],
      drums: { chug: "0:.5 2:.2 4:.34 6:.2 8:.5 10:.2 12:.34 14:.2", kick: "0:.5 8:.42", rim: "4:.3 12:.3" }
    }
  };

  // 曲を、小節ごとの音の表にする(はじめて流すときに1回だけ)
  function compile(K) {
    if (K.bars) return K;
    var spb = K.sig * K.sub, bars = [];
    K.form.split(" ").forEach(function (sec) {
      var chs = K.chords[sec].split("|").map(function (b) { return b.trim().split(/\s+/).map(chordOf); });
      var mel = K.lead[sec].split("|").map(function (b) { return b.trim().split(/\s+/); });
      chs.forEach(function (cb, bi) {
        var ev = [], at = function (s) { return cb[Math.min(cb.length - 1, Math.floor(s * cb.length / spb))]; };
        var s = 0;
        mel[bi].forEach(function (tk) {
          var p = tk.split(":"), len = Number(p[1]);
          if (p[0] !== "r") ev.push({ p: -1, s: s, len: len, m: [midi(p[0])], v: 1 });
          s += len;
        });
        if (s !== spb) throw new Error("kdOto: " + sec + (bi + 1) + " の長さが " + s);
        K.parts.forEach(function (pt, pi) {
          pt.pat.split(" ").forEach(function (tk) {
            var q = tk.split(","), st = Number(q[0]), ch = at(st), d = q[1], ms;
            if (d === "C") ms = ch.q.map(function (x, n) { return tone(ch, n, pt.base); });
            else if (d === "R") ms = [tone(ch, 0, pt.base)];
            else if (d === "O") ms = [tone(ch, 0, pt.base) + 12];
            else if (d === "F") ms = [tone(ch, 0, pt.base) + 7];
            else if (d === "T") ms = [tone(ch, 1, pt.base)];
            else ms = [tone(ch, Number(d), pt.base)];
            ev.push({ p: pi, s: st, len: Number(q[2]), m: ms, v: q[3] ? Number(q[3]) : 1 });
          });
        });
        bars.push({ ev: ev, n: bars.length });
      });
    });
    K.bars = bars;
    K.spb = spb;
    K.step = 60 / K.bpm / K.sub;
    K.barDur = spb * K.step;
    K.dr = {};
    Object.keys(K.drums || {}).forEach(function (name) {
      K.dr[name] = K.drums[name].split(" ").map(function (tk) {
        var a = tk.split("/"), b = a[0].split(":");
        return { s: Number(b[0]), v: Number(b[1]), every: a[1] ? Number(a[1]) : 1 };
      });
    });
    return K;
  }
  // はねるリズム: 拍のうしろ半分を、すこし おくらせる
  function swing(K, s) {
    if (!K.sw) return s;
    var b = Math.floor(s / K.sub), f = s / K.sub - b, m = 0.5 + K.sw;
    return (b + (f <= 0.5 ? f / 0.5 * m : m + (f - 0.5) / 0.5 * (1 - m))) * K.sub;
  }

  // ───────── 楽器の音 ─────────
  function osc(c, type, f) { var o = c.createOscillator(); o.type = type; o.frequency.value = f; return o; }
  var VOICE = {
    // やわらかいピアノ
    piano: function (A, out, t, f, d, v) {
      var c = A.ctx, g = c.createGain(), g2 = c.createGain(), o1 = osc(c, "sine", f), o2 = osc(c, "sine", f * 2), o3 = osc(c, "triangle", f);
      var g3 = c.createGain(), pk = 0.42 * v, end = t + d;
      g2.gain.setValueAtTime(0.3, t); g2.gain.setTargetAtTime(0.03, t, 0.16);
      g3.gain.value = 0.18;
      o1.connect(g); o2.connect(g2); g2.connect(g); o3.connect(g3); g3.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + 0.006);
      g.gain.setTargetAtTime(pk * 0.3, t + 0.006, 0.26);
      g.gain.setTargetAtTime(0, end, 0.09);
      g.connect(out);
      [o1, o2, o3].forEach(function (o) { o.start(t); o.stop(end + 0.6); });
    },
    // 木の音(マリンバ)
    marimba: function (A, out, t, f, d, v) {
      var c = A.ctx, g = c.createGain(), g2 = c.createGain(), o1 = osc(c, "sine", f), o2 = osc(c, "sine", f * 4);
      var pk = 0.5 * v;
      g2.gain.setValueAtTime(0.2, t); g2.gain.setTargetAtTime(0, t, 0.03);
      o1.connect(g); o2.connect(g2); g2.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + 0.003);
      g.gain.setTargetAtTime(0, t + 0.003, 0.14);
      g.connect(out);
      o1.start(t); o2.start(t); o1.stop(t + 0.9); o2.stop(t + 0.3);
    },
    // はじく音。tc は のこる長さ
    _pluck: function (A, out, t, f, d, v, tc, bright) {
      var c = A.ctx, o = osc(c, "sawtooth", f), fl = c.createBiquadFilter(), g = c.createGain(), pk = 0.26 * v;
      fl.type = "lowpass"; fl.Q.value = 0.6;
      fl.frequency.setValueAtTime(Math.min(7000, f * bright), t); fl.frequency.setTargetAtTime(Math.min(2400, f * 1.6), t, tc * 0.45);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + 0.004);
      g.gain.setTargetAtTime(0, t + 0.004, tc);
      o.connect(fl); fl.connect(g); g.connect(out);
      o.start(t); o.stop(t + tc * 6 + 0.1);
    },
    pizz: function (A, out, t, f, d, v) { VOICE._pluck(A, out, t, f, d, v, 0.17, 5); },
    harp: function (A, out, t, f, d, v) { VOICE._pluck(A, out, t, f, d, v, 0.3, 4); },
    koto: function (A, out, t, f, d, v) { VOICE._pluck(A, out, t, f, d, v, 0.42, 7); },
    // ガラスのような音
    bell: function (A, out, t, f, d, v) {
      var c = A.ctx, pk = 0.3 * v;
      [[1, 1, 0.75], [2, 0.26, 0.4], [3.01, 0.1, 0.22], [4.2, 0.05, 0.12]].forEach(function (p) {
        if (f * p[0] > 9000) return;
        var o = osc(c, "sine", f * p[0]), g = c.createGain();
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk * p[1], t + 0.004);
        g.gain.setTargetAtTime(0, t + 0.004, p[2]);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + p[2] * 6 + 0.1);
      });
    },
    // ふえ
    flute: function (A, out, t, f, d, v, cut) {
      var c = A.ctx, g = c.createGain(), g2 = c.createGain(), o1 = osc(c, "sine", f), o2 = osc(c, "sine", f * 2);
      var l = osc(c, "sine", 5.2), lg = c.createGain(), pk = 0.36 * v, end = t + d * (cut || 0.96);
      g2.gain.value = 0.13;
      lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + 0.12); lg.gain.linearRampToValueAtTime(f * 0.005, t + 0.32);
      l.connect(lg); lg.connect(o1.frequency);
      o1.connect(g); o2.connect(g2); g2.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + 0.045);
      g.gain.setTargetAtTime(pk * 0.86, t + 0.045, 0.2);
      g.gain.setTargetAtTime(0, end, 0.05);
      g.connect(out);
      [o1, o2, l].forEach(function (o) { o.start(t); o.stop(end + 0.4); });
    },
    // うしろで ふわっと鳴る和音
    pad: function (A, out, t, f, d, v) {
      var c = A.ctx, fl = c.createBiquadFilter(), g = c.createGain(), o1 = osc(c, "triangle", f * 1.003), o2 = osc(c, "triangle", f * 0.997);
      var pk = 0.2 * v, end = t + d;
      fl.type = "lowpass"; fl.frequency.value = 1100; fl.Q.value = 0.5;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + Math.min(0.35, d * 0.4));
      g.gain.setTargetAtTime(0, end - 0.05, 0.16);
      o1.connect(fl); o2.connect(fl); fl.connect(g); g.connect(out);
      o1.start(t); o2.start(t); o1.stop(end + 0.9); o2.stop(end + 0.9);
    },
    // ひくい音
    bass: function (A, out, t, f, d, v) {
      var c = A.ctx, g = c.createGain(), g2 = c.createGain(), fl = c.createBiquadFilter(), o1 = osc(c, "sine", f), o2 = osc(c, "triangle", f);
      var pk = 0.5 * v, end = t + d;
      g2.gain.value = 0.4; fl.type = "lowpass"; fl.frequency.value = 520;
      o1.connect(g); o2.connect(g2); g2.connect(fl); fl.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + 0.01);
      g.gain.setTargetAtTime(pk * 0.6, t + 0.01, 0.16);
      g.gain.setTargetAtTime(0, end, 0.05);
      g.connect(out);
      o1.start(t); o2.start(t); o1.stop(end + 0.35); o2.stop(end + 0.35);
    }
  };
  function nz(A, out, t, pk, type, ff, q, a, dec) {
    var c = A.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = A.noise; f.type = type; f.frequency.value = ff; f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + a); g.gain.setTargetAtTime(0, t + a, dec);
    s.connect(f); f.connect(g); g.connect(out);
    s.start(t, (t * 7.3) % 0.7); s.stop(t + a + dec * 6 + 0.05);
  }
  // こうか音のもとになる1つの音。f2 があれば、その高さへ すべる
  function pip(A, out, t, type, f, pk, a, dec, f2, gl) {
    var c = A.ctx, o = osc(c, type, f), g = c.createGain();
    if (f2) o.frequency.setValueAtTime(f, t), o.frequency.exponentialRampToValueAtTime(f2, t + (gl || dec * 2));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + a); g.gain.setTargetAtTime(0, t + a, dec);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + a + dec * 7 + 0.05);
  }
  var DRUM = {
    kick: function (A, out, t, v) { pip(A, out, t, "sine", 118, 0.5 * v, 0.003, 0.07, 50, 0.09); },
    taiko: function (A, out, t, v) { pip(A, out, t, "sine", 96, 0.55 * v, 0.004, 0.14, 60, 0.16); nz(A, out, t, 0.08 * v, "lowpass", 420, 0.7, 0.003, 0.03); },
    rim: function (A, out, t, v) { nz(A, out, t, 0.22 * v, "bandpass", 2300, 2.2, 0.001, 0.014); pip(A, out, t, "sine", 880, 0.05 * v, 0.001, 0.012); },
    shaker: function (A, out, t, v) { nz(A, out, t, 0.12 * v, "bandpass", 5600, 1.2, 0.008, 0.018); },
    chug: function (A, out, t, v) { nz(A, out, t, 0.16 * v, "bandpass", 2600, 0.9, 0.012, 0.03); },
    wood: function (A, out, t, v) { pip(A, out, t, "sine", 920, 0.22 * v, 0.001, 0.016, 860, 0.03); pip(A, out, t, "sine", 1380, 0.06 * v, 0.001, 0.008); },
    wood2: function (A, out, t, v) { pip(A, out, t, "sine", 690, 0.22 * v, 0.001, 0.018, 640, 0.03); pip(A, out, t, "sine", 1035, 0.06 * v, 0.001, 0.008); },
    tri: function (A, out, t, v) { pip(A, out, t, "sine", 2637, 0.1 * v, 0.002, 0.3); pip(A, out, t, "sine", 3951, 0.05 * v, 0.002, 0.18); }
  };

  // 1小節ぶんの音を、時刻 t0 から入れる。T は鳴らす先(曲ごとの線)
  function scheduleBar(A, K, bi, t0, T) {
    var bar = K.bars[bi % K.bars.length];
    bar.ev.forEach(function (e) {
      var pt = e.p < 0 ? K.lead : K.parts[e.p], out = e.p < 0 ? T.lead : T.parts[e.p];
      var t = t0 + swing(K, e.s) * K.step, d = (swing(K, e.s + e.len) - swing(K, e.s)) * K.step;
      var beat = e.s / K.sub, acc = beat === 0 ? 1 : beat % 1 === 0 ? 0.9 : 0.8;
      var v = e.v * (e.p < 0 ? acc : 0.92 + 0.08 * acc) / Math.sqrt(e.m.length);
      e.m.forEach(function (m) { VOICE[pt.v](A, out, t, hz(m), d, v, pt.cut); });
    });
    Object.keys(K.dr).forEach(function (name) {
      K.dr[name].forEach(function (h) {
        if (bar.n % h.every) return;
        DRUM[name](A, T.drum, t0 + swing(K, h.s) * K.step, h.v);
      });
    });
  }
  // 曲ごとの線: パートごとの大きさ・左右・ひびき
  function makeTrack(A, K) {
    var c = A.ctx, bus = c.createGain(), T = { bus: bus, parts: [] };
    function line(pt) {
      var g = c.createGain(), last = g;
      g.gain.value = pt.g;
      if (pt.pan && c.createStereoPanner) { var p = c.createStereoPanner(); p.pan.value = pt.pan; g.connect(p); last = p; }
      last.connect(bus);
      if (pt.rev) { var s = c.createGain(); s.gain.value = pt.rev; last.connect(s); s.connect(T.send); }
      return g;
    }
    T.vol = c.createGain(); T.vol.gain.value = K.vol || 1; bus.connect(T.vol); T.vol.connect(A.bgm);
    T.send = c.createGain(); T.send.gain.value = K.vol || 1; T.send.connect(A.revIn);
    T.lead = line(K.lead);
    K.parts.forEach(function (pt) { T.parts.push(line(pt)); });
    T.drum = line({ g: 0.6, rev: 0.12 });
    return T;
  }

  // ───────── 音の道具一式 ─────────
  function impulse(c) {                         // ひびき(部屋の中のような のこる音)のもと
    var sr = c.sampleRate, n = Math.floor(sr * 1.5), buf = c.createBuffer(2, n, sr);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch), lp = 0;
      for (var i = 0; i < n; i++) {
        var x = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6);
        lp += (x - lp) * 0.34;                  // 高い音を へらして、やわらかく
        d[i] = i < sr * 0.012 ? 0 : lp;
      }
    }
    return buf;
  }
  function build(c) {
    var A = { ctx: c };
    A.out = c.createGain();
    var comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.005; comp.release.value = 0.2;
    A.out.connect(comp); comp.connect(c.destination);
    A.bgm = c.createGain(); A.bgm.gain.value = BGM_VOL;
    var soft = c.createBiquadFilter(); soft.type = "lowpass"; soft.frequency.value = 6500; soft.Q.value = 0.5;
    A.bgm.connect(soft); soft.connect(A.out);
    A.se = c.createGain(); A.se.gain.value = SE_VOL; A.se.connect(A.out);
    A.revIn = c.createGain();
    var cv = c.createConvolver(); cv.buffer = impulse(c);
    var rv = c.createGain(); rv.gain.value = 0.9;
    A.revIn.connect(cv); cv.connect(rv); rv.connect(soft);
    A.seRev = c.createGain(); A.seRev.gain.value = 0.16; A.se.connect(A.seRev); A.seRev.connect(A.revIn);
    A.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    var d = A.noise.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return A;
  }
  var BGM_VOL = 0.2, SE_VOL = 0.9;
  var A = null, P = null, want = null, timer = 0, ducked = false, lastSe = {};
  function active() { return !navigator.userActivation || navigator.userActivation.hasBeenActive; }
  function ensure() {
    if (A) return A;
    if (!AC || !on || !active()) return null;   // おす前・音なし では、作らない
    var c;
    try { c = new AC(); } catch (e) { return null; }
    A = build(c);
    return A;
  }
  function wake() { if (A && A.ctx.state !== "running" && on && !document.hidden) { try { A.ctx.resume(); } catch (e) {} } }

  // ───────── 曲を流す ─────────
  function tick() {
    if (!P || !A) return;
    var c = A.ctx;
    if (c.state !== "running") return;
    if (P.tNext < c.currentTime - 0.05) P.tNext = c.currentTime + 0.08;   // 止まっていたあとは、いまから
    while (P.tNext < c.currentTime + 0.6) {
      scheduleBar(A, P.K, P.bar, P.tNext, P.T);
      P.tNext += P.K.barDur; P.bar++;
    }
  }
  function fadeOut(T, sec) {
    if (!T || !A) return;
    var c = A.ctx, t = c.currentTime;
    T.bus.gain.cancelScheduledValues(t); T.bus.gain.setValueAtTime(T.bus.gain.value, t); T.bus.gain.linearRampToValueAtTime(0, t + sec);
    setTimeout(function () { try { T.vol.disconnect(); T.send.disconnect(); } catch (e) {} }, sec * 1000 + 3500);
  }
  function play(name) {
    want = name;
    if (!on || !KYOKU[name]) return;
    if (P && P.name === name) { wake(); return; }
    if (!ensure()) return;
    wake();
    if (P) fadeOut(P.T, 0.4);
    var K = compile(KYOKU[name]), T = makeTrack(A, K), c = A.ctx;
    T.bus.gain.setValueAtTime(0, c.currentTime); T.bus.gain.linearRampToValueAtTime(1, c.currentTime + 0.5);
    P = { name: name, K: K, T: T, bar: 0, tNext: c.currentTime + 0.12 };
    clearInterval(timer); timer = setInterval(tick, 120);
    tick();
  }
  function stop(sec) {
    want = null;
    if (P) { fadeOut(P.T, sec === undefined ? 0.6 : sec); P = null; }
    clearInterval(timer); timer = 0;
  }
  function duck(b) {
    ducked = !!b;
    if (!A) return;
    A.bgm.gain.setTargetAtTime(ducked ? BGM_VOL * 0.25 : BGM_VOL, A.ctx.currentTime, 0.12);
  }

  // ───────── こうか音 ─────────
  // どれも みじかく、やさしい音。まちがいの音は、ひくく やわらかい「ぽよん」(せめる音にしない)
  var PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  function up(f, n) { return f * Math.pow(2, PENTA[Math.max(0, Math.min(PENTA.length - 1, n | 0))] / 12); }
  var SE = {
    tap: function (A, o, t) { pip(A, o, t, "sine", 640, 0.2, 0.003, 0.022, 860, 0.04); },
    start: function (A, o, t) { pip(A, o, t, "triangle", 660, 0.16, 0.004, 0.05); pip(A, o, t + 0.09, "triangle", 990, 0.17, 0.004, 0.09); pip(A, o, t + 0.09, "sine", 1980, 0.04, 0.004, 0.06); },
    ok: function (A, o, t) { [1047, 1319, 1568].forEach(function (f, i) { pip(A, o, t + i * 0.065, "sine", f, 0.15, 0.004, i === 2 ? 0.16 : 0.07); }); pip(A, o, t + 0.13, "sine", 3136, 0.03, 0.004, 0.1); },
    ng: function (A, o, t) { pip(A, o, t, "sine", 392, 0.2, 0.014, 0.07, 294, 0.2); pip(A, o, t, "triangle", 196, 0.07, 0.014, 0.06, 147, 0.2); },
    get: function (A, o, t, n) { var f = up(880, n); pip(A, o, t, "sine", f, 0.24, 0.003, 0.05, f * 1.5, 0.06); pip(A, o, t + 0.05, "sine", f * 2, 0.09, 0.003, 0.07); },
    ouch: function (A, o, t) { pip(A, o, t, "sine", 170, 0.3, 0.004, 0.05, 92, 0.1); nz(A, o, t, 0.08, "lowpass", 500, 0.7, 0.003, 0.02); pip(A, o, t + 0.1, "sine", 520, 0.09, 0.01, 0.05, 390, 0.12); },
    flip: function (A, o, t) { nz(A, o, t, 0.24, "bandpass", 2400, 0.8, 0.002, 0.012); pip(A, o, t, "sine", 520, 0.1, 0.002, 0.016); },
    turn: function (A, o, t) { nz(A, o, t, 0.17, "bandpass", 3100, 2, 0.001, 0.007); nz(A, o, t + 0.05, 0.22, "bandpass", 2500, 2, 0.001, 0.009); pip(A, o, t + 0.05, "sine", 330, 0.1, 0.002, 0.02); },
    drop: function (A, o, t, n) { var f = 150 * (1 + 0.14 * (n || 0)); pip(A, o, t, "sine", f * 1.6, 0.3, 0.004, 0.055, f, 0.07); nz(A, o, t, 0.1, "lowpass", 900, 0.7, 0.002, 0.016); },
    star: function (A, o, t) { pip(A, o, t, "sine", 1760, 0.14, 0.003, 0.05); },
    twinkle: function (A, o, t, n) { var f = up(1047, n); pip(A, o, t, "sine", f, 0.15, 0.004, 0.22); pip(A, o, t, "sine", f * 2.01, 0.045, 0.004, 0.12); pip(A, o, t + 0.07, "sine", f * 1.5, 0.05, 0.004, 0.16); },
    hint: function (A, o, t) { pip(A, o, t, "sine", 700, 0.16, 0.02, 0.07, 1050, 0.14); pip(A, o, t + 0.16, "sine", 1050, 0.12, 0.02, 0.09, 880, 0.2); },
    clear: function (A, o, t) { [523, 659, 784, 1047, 1319].forEach(function (f, i) { pip(A, o, t + i * 0.075, "triangle", f, 0.14, 0.005, i === 4 ? 0.26 : 0.07); pip(A, o, t + i * 0.075, "sine", f * 2, 0.04, 0.005, 0.06); }); pip(A, o, t + 0.36, "sine", 2637, 0.04, 0.005, 0.2); pip(A, o, t + 0.44, "sine", 3136, 0.03, 0.005, 0.22); },
    end: function (A, o, t) {
      [[523, 0, 0.07], [659, 0.11, 0.07], [784, 0.22, 0.07], [1047, 0.33, 0.12], [784, 0.52, 0.06], [1047, 0.63, 0.34]].forEach(function (x) {
        pip(A, o, t + x[1], "triangle", x[0], 0.15, 0.006, x[2]); pip(A, o, t + x[1], "sine", x[0] * 2, 0.04, 0.006, x[2] * 0.7);
      });
      [[392, 0.33, 0.12], [659, 0.63, 0.34], [523, 0.63, 0.34]].forEach(function (x) { pip(A, o, t + x[1], "sine", x[0], 0.07, 0.008, x[2]); });
    },
    best: function (A, o, t) { SE.end(A, o, t); [1568, 2093, 2637, 3136].forEach(function (f, i) { pip(A, o, t + 0.95 + i * 0.06, "sine", f, 0.07, 0.004, 0.16); }); },
    time: function (A, o, t) { DRUM.wood(A, o, t, 0.9); DRUM.wood(A, o, t + 0.12, 0.9); pip(A, o, t + 0.3, "sine", 1047, 0.17, 0.004, 0.42); pip(A, o, t + 0.3, "sine", 2094, 0.05, 0.004, 0.25); pip(A, o, t + 0.3, "sine", 1568, 0.05, 0.004, 0.3); },
    tick: function (A, o, t) { pip(A, o, t, "sine", 1100, 0.16, 0.002, 0.014); },
    dice: function (A, o, t) { var x = 0; [0, 0.05, 0.11, 0.18, 0.26, 0.36].forEach(function (d, i) { x = (x * 7 + 3) % 5; pip(A, o, t + d, "sine", 700 + x * 70, 0.17 - i * 0.012, 0.001, 0.012, 640 + x * 60, 0.02); }); },
    step: function (A, o, t, n) { var f = 620 * Math.pow(2, ((n || 0) % 8) / 24); pip(A, o, t, "sine", f, 0.19, 0.002, 0.018, f * 0.93, 0.03); },
    go: function (A, o, t) { [659, 784, 1047].forEach(function (f, i) { pip(A, o, t + i * 0.07, "triangle", f, 0.13, 0.004, 0.06); }); },
    back: function (A, o, t) { [523, 440, 349].forEach(function (f, i) { pip(A, o, t + i * 0.09, "sine", f, 0.14, 0.01, 0.07); }); },
    rest: function (A, o, t) { pip(A, o, t, "sine", 494, 0.19, 0.02, 0.12, 262, 0.36); },
    splash: function (A, o, t) { nz(A, o, t, 0.27, "lowpass", 1300, 0.7, 0.005, 0.07); pip(A, o, t, "sine", 520, 0.12, 0.004, 0.04, 150, 0.1); },
    heal: function (A, o, t) { [1319, 1568, 1976].forEach(function (f, i) { pip(A, o, t + i * 0.06, "sine", f, 0.11, 0.004, 0.12); }); },
    horn: function (A, o, t) { [220, 277].forEach(function (f) { pip(A, o, t, "triangle", f, 0.1, 0.07, 0.16); pip(A, o, t + 0.07, "sine", f, 0.07, 0.1, 0.2); }); pip(A, o, t + 0.45, "sine", 1319, 0.1, 0.004, 0.14); pip(A, o, t + 0.53, "sine", 1760, 0.1, 0.004, 0.2); },
    coin: function (A, o, t) { pip(A, o, t, "sine", 1319, 0.13, 0.003, 0.03); pip(A, o, t + 0.04, "sine", 1760, 0.11, 0.003, 0.05); },
    gate: function (A, o, t) { [0, 0.2].forEach(function (d) { pip(A, o, t + d, "sine", 700, 0.11, 0.004, 0.04); pip(A, o, t + d + 0.1, "sine", 560, 0.11, 0.004, 0.04); }); },
    bridge: function (A, o, t, n) { pip(A, o, t, "triangle", n ? 180 : 270, 0.13, 0.05, 0.14, n ? 270 : 180, 0.45); },
    gone: function (A, o, t) { pip(A, o, t, "sine", 440, 0.16, 0.015, 0.06, 330, 0.16); },
    train: function (A, o, t) {
      [[0, 0.1], [0.24, 0.3]].forEach(function (x) { [880, 1109].forEach(function (f) { pip(A, o, t + x[0], "sine", f, 0.085, 0.03, x[1]); pip(A, o, t + x[0], "triangle", f, 0.03, 0.03, x[1]); }); });
      [0.7, 0.86, 1.0, 1.12, 1.23, 1.33].forEach(function (d, i) { nz(A, o, t + d, 0.12 - i * 0.01, "bandpass", 2400, 0.9, 0.012, 0.03); });
    },
    yure: function (A, o, t) { [0, 0.07, 0.14, 0.21, 0.28, 0.35].forEach(function (d, i) { (i % 2 ? DRUM.wood2 : DRUM.wood)(A, o, t + d, 0.62 - i * 0.05); }); }
  };
  function se(name, n) {
    if (!on || !SE[name]) return;
    if (!ensure()) return;
    wake();
    var c = A.ctx, now = c.currentTime;
    if (lastSe[name] && now - lastSe[name] < 0.03) return;   // 同じ音を、つづけて重ねない
    lastSe[name] = now;
    SE[name](A, A.se, now + 0.005, n);
  }

  // ───────── 「おと あり・なし」のボタン ─────────
  function show() {
    var bs = document.querySelectorAll("[data-oto]");
    for (var i = 0; i < bs.length; i++) {
      var k = bs[i].getAttribute("data-oto");
      bs[i].setAttribute("aria-pressed", String(k === "off" ? !on : on));
    }
  }
  function set(v) {
    v = !!v;
    if (v === on) { show(); return; }
    on = v;
    lsSet(on ? "on" : "off");
    show();
    if (on) { if (want) play(want); }
    else {
      if (P) { fadeOut(P.T, 0.15); P = null; clearInterval(timer); timer = 0; }
      if (A) { var c = A.ctx; setTimeout(function () { if (!on) { try { c.suspend(); } catch (e) {} } }, 300); }
    }
    subs.forEach(function (fn) { try { fn(on); } catch (e) {} });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-oto]");
    if (!b) return;
    var k = b.getAttribute("data-oto");
    set(k === "on" ? true : k === "off" ? false : !on);
    if (on) se("tap");
  });
  // ほかの画面にうつったら止める。もどったら、つづきから
  document.addEventListener("visibilitychange", function () {
    if (!A) return;
    if (document.hidden) { try { A.ctx.suspend(); } catch (e) {} }
    else if (on && (P || want)) wake();
  });
  window.addEventListener("pagehide", function () { if (A) { try { A.ctx.suspend(); } catch (e) {} } });
  // iPhone・iPad は、おした その中でしか音の道具を起こせない。おしたときに(音ありなら)起こしておく。鳴らすのは、ゲームが呼んでから
  ["pointerup", "touchend", "click", "keydown"].forEach(function (n) {
    document.addEventListener(n, function () { if (on && ensure()) wake(); }, true);
  });
  // 読み上げの声(kids-koe.js)が出ているあいだは、曲を小さく
  if (window.MutationObserver) new MutationObserver(function () {
    var b = document.documentElement.classList.contains("kd-koe-on");
    if (b !== ducked) duck(b);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  window.kdOto = {
    on: function () { return on; },
    set: set,
    bgm: play,
    stop: stop,
    se: se,
    duck: duck,
    onChange: function (fn) { subs.push(fn); },
    // 確かめの道具が中を見るための口(スピーカーからは鳴らさない。数で見るだけ)
    _state: function () { return { on: on, made: !!A, state: A ? A.ctx.state : null, playing: P ? P.name : null, want: want, bar: P ? P.bar : 0 }; },
    _names: function () { return { kyoku: Object.keys(KYOKU), se: Object.keys(SE) }; },
    _info: function (name) { var K = compile(KYOKU[name]); return { bars: K.bars.length, barDur: K.barDur, len: K.bars.length * K.barDur, bpm: K.bpm, sig: K.sig, sub: K.sub, ev: K.bars.map(function (b) { return b.ev; }), form: K.form, chords: K.chords }; },
    _render: function (kind, name, loops, n) {
      var K = kind === "bgm" ? compile(KYOKU[name]) : null;
      var sec = K ? K.bars.length * K.barDur * loops + 2.5 : 2.6;
      var c = new OAC(2, Math.ceil(44100 * sec), 44100), B = build(c);
      if (K) { var T = makeTrack(B, K); for (var i = 0; i < K.bars.length * loops; i++) scheduleBar(B, K, i, 0.05 + i * K.barDur, T); }
      else SE[name](B, B.se, 0.05, n);
      return c.startRendering().then(function (buf) { return { sr: 44100, L: buf.getChannelData(0), R: buf.getChannelData(1), len: K ? K.bars.length * K.barDur : 0 }; });
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", show); else show();
})();
