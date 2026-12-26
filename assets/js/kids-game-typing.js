// こども大洲のゲーム「大洲ことばタイピング」(kids/game/typing.html)。
// 冬の朝の大洲盆地。霧のかたまりに ことばや文が乗って、右から左へ流れてくる。流れていく前に打つと、つぎが来る。
// 打った字の数だけ霧がうすくなり、大洲城が見えてくる。
// ・パソコン: キーボードのローマ字(shi と si、tsu と tu、nn と n など、どの打ち方でも通す)。字を打つ欄は使わない
// ・スマホ: 下の欄に、いつものキーボードで ひらがなを打つ。漢字に変える前(変換の途中)の字を読む
//   変換の途中は、欄の中身を書きかえない(書きかえると、そのあと字が打てなくなる端末がある)。
//   1つ打ち終わるたびに、重ねてある もう1つの欄へ移って、前の欄を空にする(移れない端末では、確定したあとで空にする)
// ・欄に打った字は、どこにも送らない。残さない。残すのは、段ごとの いちばんの字数と、えらんだ打ち方だけ(この端末の中の localStorage)
// 字はすべて HTML の中(template)。JS が作る字は、数字と、ひらがな・ローマ字の1字ずつだけ。
(function () {
  "use strict";

  // ───── 1. ローマ字の打ち方 ─────
  // かな(1字か2字)→ 打ち方。はじめの1つが、うすく出す手本
  var T = {
    "あ": "a", "い": "i,yi", "う": "u,wu,whu", "え": "e", "お": "o",
    "か": "ka,ca", "き": "ki", "く": "ku,cu,qu", "け": "ke", "こ": "ko,co",
    "さ": "sa", "し": "shi,si,ci", "す": "su", "せ": "se,ce", "そ": "so",
    "た": "ta", "ち": "chi,ti", "つ": "tsu,tu", "て": "te", "と": "to",
    "な": "na", "に": "ni", "ぬ": "nu", "ね": "ne", "の": "no",
    "は": "ha", "ひ": "hi", "ふ": "fu,hu", "へ": "he", "ほ": "ho",
    "ま": "ma", "み": "mi", "む": "mu", "め": "me", "も": "mo",
    "や": "ya", "ゆ": "yu", "よ": "yo",
    "ら": "ra", "り": "ri", "る": "ru", "れ": "re", "ろ": "ro",
    "わ": "wa", "を": "wo", "ゐ": "wyi", "ゑ": "wye",
    "が": "ga", "ぎ": "gi", "ぐ": "gu", "げ": "ge", "ご": "go",
    "ざ": "za", "じ": "ji,zi", "ず": "zu", "ぜ": "ze", "ぞ": "zo",
    "だ": "da", "ぢ": "di", "づ": "du", "で": "de", "ど": "do",
    "ば": "ba", "び": "bi", "ぶ": "bu", "べ": "be", "ぼ": "bo",
    "ぱ": "pa", "ぴ": "pi", "ぷ": "pu", "ぺ": "pe", "ぽ": "po",
    "ぁ": "xa,la", "ぃ": "xi,li,xyi,lyi", "ぅ": "xu,lu", "ぇ": "xe,le,xye,lye", "ぉ": "xo,lo",
    "ゃ": "xya,lya", "ゅ": "xyu,lyu", "ょ": "xyo,lyo", "ゎ": "xwa,lwa", "っ": "xtu,ltu,xtsu,ltsu",
    "ゕ": "xka,lka", "ゖ": "xke,lke", "ー": "-", "ゔ": "vu",
    "きゃ": "kya", "きぃ": "kyi", "きゅ": "kyu", "きぇ": "kye", "きょ": "kyo",
    "ぎゃ": "gya", "ぎぃ": "gyi", "ぎゅ": "gyu", "ぎぇ": "gye", "ぎょ": "gyo",
    "しゃ": "sha,sya", "しぃ": "syi", "しゅ": "shu,syu", "しぇ": "she,sye", "しょ": "sho,syo",
    "じゃ": "ja,zya,jya", "じぃ": "zyi,jyi", "じゅ": "ju,zyu,jyu", "じぇ": "je,zye,jye", "じょ": "jo,zyo,jyo",
    "ちゃ": "cha,tya,cya", "ちぃ": "tyi,cyi", "ちゅ": "chu,tyu,cyu", "ちぇ": "che,tye,cye", "ちょ": "cho,tyo,cyo",
    "ぢゃ": "dya", "ぢぃ": "dyi", "ぢゅ": "dyu", "ぢぇ": "dye", "ぢょ": "dyo",
    "てゃ": "tha", "てぃ": "thi", "てゅ": "thu", "てぇ": "the", "てょ": "tho",
    "でゃ": "dha", "でぃ": "dhi", "でゅ": "dhu", "でぇ": "dhe", "でょ": "dho",
    "にゃ": "nya", "にぃ": "nyi", "にゅ": "nyu", "にぇ": "nye", "にょ": "nyo",
    "ひゃ": "hya", "ひぃ": "hyi", "ひゅ": "hyu", "ひぇ": "hye", "ひょ": "hyo",
    "びゃ": "bya", "びぃ": "byi", "びゅ": "byu", "びぇ": "bye", "びょ": "byo",
    "ぴゃ": "pya", "ぴぃ": "pyi", "ぴゅ": "pyu", "ぴぇ": "pye", "ぴょ": "pyo",
    "みゃ": "mya", "みぃ": "myi", "みゅ": "myu", "みぇ": "mye", "みょ": "myo",
    "りゃ": "rya", "りぃ": "ryi", "りゅ": "ryu", "りぇ": "rye", "りょ": "ryo",
    "ふぁ": "fa,fwa", "ふぃ": "fi,fwi,fyi", "ふぅ": "fwu", "ふぇ": "fe,fwe,fye", "ふぉ": "fo,fwo", "ふゃ": "fya", "ふゅ": "fyu", "ふょ": "fyo",
    "うぁ": "wha", "うぃ": "wi,whi", "うぇ": "we,whe", "うぉ": "who", "いぇ": "ye",
    "ゔぁ": "va", "ゔぃ": "vi,vyi", "ゔぇ": "ve,vye", "ゔぉ": "vo", "ゔゃ": "vya", "ゔゅ": "vyu", "ゔょ": "vyo",
    "くぁ": "qa,kwa,qwa", "くぃ": "qi,qwi,qyi", "くぅ": "qwu", "くぇ": "qe,qwe,qye", "くぉ": "qo,qwo", "くゃ": "qya", "くゅ": "qyu", "くょ": "qyo",
    "ぐぁ": "gwa", "ぐぃ": "gwi", "ぐぅ": "gwu", "ぐぇ": "gwe", "ぐぉ": "gwo",
    "つぁ": "tsa", "つぃ": "tsi", "つぇ": "tse", "つぉ": "tso",
    "とぁ": "twa", "とぃ": "twi", "とぅ": "twu", "とぇ": "twe", "とぉ": "two",
    "どぁ": "dwa", "どぃ": "dwi", "どぅ": "dwu", "どぇ": "dwe", "どぉ": "dwo",
    "すぁ": "swa", "すぃ": "swi", "すぅ": "swu", "すぇ": "swe", "すぉ": "swo"
  };
  Object.keys(T).forEach(function (k) { T[k] = T[k].split(","); });
  // 「し」を si で打つ人には「しゃ」も sya で出す、というように、打ち方をそろえる組
  var FAM = { "し": ["しゃ", "しゅ", "しぇ", "しょ"], "ち": ["ちゃ", "ちゅ", "ちぇ", "ちょ"], "じ": ["じゃ", "じゅ", "じぇ", "じょ"] };
  function inc(x) { return x + 1; }

  // i 字目から始まる かなのかたまり(きゃ・き など)と、その打ち方。r=ローマ字 n=かなの数 b=それぞれの かなが打ち終わる字数
  function units(k, i, pref) {
    var out = [];
    function add(key, n) {
      var a = T[key], p = pref[key], j;
      if (!a) return;
      if (p && a.indexOf(p) > 0) a = [p].concat(a.filter(function (x) { return x !== p; }));
      for (j = 0; j < a.length; j++) out.push({ r: a[j], n: n, b: n === 2 ? [a[j].length, a[j].length] : [a[j].length], u: key });
    }
    if (i + 1 < k.length) add(k.substr(i, 2), 2);
    add(k.charAt(i), 1);
    return out;
  }
  // i 字目で打てる物を、ぜんぶ出す(「ん」と小さい「っ」は、つぎの字とつなげて打てる)
  function alts(k, i, pref) {
    var c = k.charAt(i), nx, a = [], b;
    if (c === "ん") {
      nx = i + 1 < k.length ? alts(k, i + 1, pref) : [];
      // n を1回だけで「ん」になるのは、つぎが 母音・y・n でないとき
      nx.forEach(function (x) { if (!/[aiueoyn']/.test(x.r.charAt(0))) a.push({ r: "n" + x.r, n: x.n + 1, b: [1].concat(x.b.map(inc)), u: "ん", one: true, nx: x }); });
      b = [{ r: "nn", n: 1, b: [2], u: "ん" }, { r: "xn", n: 1, b: [2], u: "ん" }, { r: "n'", n: 1, b: [2], u: "ん" }];
      return pref["ん"] === "nn" ? b.concat(a) : a.concat(b);
    }
    if (c === "っ") {
      nx = i + 1 < k.length ? alts(k, i + 1, pref) : [];
      // つぎの字のはじめの子音を、2回打つ(n は「ん」になるので、できない)
      nx.forEach(function (x) { var h = x.r.charAt(0); if (/[bcdfghjklmpqrstvwxyz]/.test(h)) a.push({ r: h + x.r, n: x.n + 1, b: [1].concat(x.b.map(inc)), u: "っ", nx: x }); });
      b = units(k, i, pref);
      return pref["っ"] === "x" ? b.concat(a) : a.concat(b);
    }
    return units(k, i, pref);
  }
  // その人の打ち方を覚える(つぎから、うすい手本を その打ち方で出す)
  // all=その位置で打てた物ぜんぶ。ほかに打ち方が無かったとき(「な」の前の nn など)は、その人の好みとは見ない
  function learn(a, pref, all) {
    function has(k) { return !!all && all.some(function (x) { return !!x[k]; }); }
    if (a.u === "ん") { if (a.one) { pref["ん"] = "n"; learn(a.nx, pref); } else if (a.r === "nn" && has("one")) pref["ん"] = "nn"; return; }
    if (a.u === "っ") { if (a.nx) { pref["っ"] = "d"; learn(a.nx, pref); } else if (has("nx")) pref["っ"] = "x"; return; }
    pref[a.u] = a.r;
    var f = FAM[a.u], i = T[a.u].indexOf(a.r);
    if (f && i >= 0 && i < 2) f.forEach(function (u) { pref[u] = T[u][i]; });
  }

  // 1つの文を打つ係。kana=打つ ひらがな(ー もふくむ)。pos=打ち終わった かなの数
  function Matcher(kana, pref) {
    this.k = kana; this.pref = pref || {}; this.pos = 0; this.t = "";
    this.c = this.c0 = alts(kana, 0, this.pref);
    this.done = !kana.length || !this.c.length;
  }
  Matcher.prototype.step = function (n) {
    this.pos += n; this.t = "";
    this.c = this.c0 = alts(this.k, this.pos, this.pref);
    this.done = this.pos >= this.k.length || !this.c.length;
  };
  // ローマ字のキー1つ。合っていれば true
  Matcher.prototype.key = function (ch) {
    if (this.done) return false;
    var n = this.t.length, next = this.c.filter(function (a) { return a.r.charAt(n) === ch; }), i;
    if (!next.length) return false;
    this.t += ch; this.c = next;
    for (i = 0; i < next.length; i++) if (next[i].r.length === this.t.length) { learn(next[i], this.pref, this.c0); this.step(next[i].n); break; }
    return true;
  };
  // ひらがな1字(スマホ)。1=すすんだ 0=同じ行の字(にごる点や小さい字に変わるかもしれないので待つ) -1=ちがう
  Matcher.prototype.kana = function (ch) {
    if (this.done) return -1;
    var want = this.k.charAt(this.pos);
    if (ch === want) { this.step(1); return 1; }
    return gyo(ch) >= 0 && gyo(ch) === gyo(want) ? 0 : -1;
  };
  // 画面に見せる進み(かなの数)
  Matcher.prototype.shown = function () {
    if (this.done || !this.t) return this.pos;
    var b = this.c[0].b, n = 0, i;
    for (i = 0; i < b.length; i++) if (b[i] <= this.t.length) n++;
    return this.pos + n;
  };
  // これから打つローマ字(手本)
  Matcher.prototype.rest = function () {
    if (this.done) return "";
    var s = this.c[0].r.slice(this.t.length), i = this.pos + this.c[0].n, a;
    while (i < this.k.length) { a = alts(this.k, i, this.pref)[0]; if (!a) break; s += a.r; i += a.n; }
    return s;
  };
  // スマホのキーボードで、同じキーに乗っている字(同じ行)
  var ROWS = ["あいうえおぁぃぅぇぉゔ", "かきくけこがぎぐげごゕゖ", "さしすせそざじずぜぞ", "たちつてとだぢづでどっ", "なにぬねの",
    "はひふへほばびぶべぼぱぴぷぺぽ", "まみむめも", "やゆよゃゅょ", "らりるれろ", "わをんーゎゐゑ"];
  function gyo(ch) { for (var i = 0; i < ROWS.length; i++) if (ROWS[i].indexOf(ch) >= 0) return i; return -1; }

  // ───── 2. スマホの欄の字を読む ─────
  var DAKU = "かがきぎくぐけげこごさざしじすずせぜそぞただちぢつづてでとどはばひびふぶへべほぼうゔ", HAN = "はぱひぴふぷへぺほぽ";
  // にごる点・まるの点だけの字と、のばす音に使われる線は、字の番号で見分ける(画面には出さない字なので、ここに字そのものは書かない)
  var DAKUTEN = [0x309b, 0x3099, 0xff9e], HANDAKU = [0x309c, 0x309a, 0xff9f];
  var NOBASHI = [0xff70, 0xff0d, 0x2015, 0x2010, 0x2014];
  function mark(base, m) {   // 「か」と にごる点 →「が」
    var s = DAKUTEN.indexOf(m.charCodeAt(0)) >= 0 ? DAKU : HAN, i = s.indexOf(base);
    return i >= 0 && i % 2 === 0 ? s.charAt(i + 1) : "";
  }
  // カタカナは ひらがなに、全角の英字は半角の小文字に、のばす音の線は「ー」にそろえる
  function norm(s) {
    var out = "", i, c, n;
    for (i = 0; i < s.length; i++) {
      c = s.charAt(i); n = c.charCodeAt(0);
      if (n >= 0x30a1 && n <= 0x30f6) c = String.fromCharCode(n - 0x60);
      else if (n >= 0xff21 && n <= 0xff3a) c = String.fromCharCode(n - 0xff21 + 97);
      else if (n >= 0xff41 && n <= 0xff5a) c = String.fromCharCode(n - 0xff41 + 97);
      else if (n >= 65 && n <= 90) c = String.fromCharCode(n + 32);
      else if (NOBASHI.indexOf(n) >= 0) c = "ー";
      out += c;
    }
    return out;
  }
  function isKana(c) { return (c >= "ぁ" && c <= "ゖ") || c === "ー"; }
  function isAZ(c) { return (c >= "a" && c <= "z") || c === "'" || c === "-"; }
  function isMark(c) { var n = c.charCodeAt(0); return DAKUTEN.indexOf(n) >= 0 || HANDAKU.indexOf(n) >= 0; }
  function kanaOnly(s) { return norm(s).split("").filter(isKana).join(""); }

  // 欄の字を、前と今でくらべて、足された字だけを見る
  // pend=さいごの字が、まだ合っていない(同じ行の字で、待っている)  cnt=その字を、もう まちがいに数えた
  function Flow() { this.reset(""); }
  Flow.prototype.reset = function (v) { this.seen = norm(v || ""); this.pend = false; this.cnt = false; this.skip = ""; };
  // raw=欄の字 comp=変換の途中か m=いまの文
  // res={ok,ng,done,key,eigo}(すすんだ数・まちがいの数・文が終わったか・ローマ字で進んだか・英字がたまっているか)
  Flow.prototype.run = function (raw, comp, m, res) {
    var cur = norm(raw), seen = this.seen, self = this, p = 0, gone, add, i, c, x, tail;
    // 欄を移したすぐあとに、前の欄の字が そのまま入ってきたら、読みとばす
    if (this.skip) { if (!seen && cur.length >= this.skip.length && cur.indexOf(this.skip) === 0) seen = this.skip; this.skip = ""; }
    this.seen = cur;
    if (cur === seen) return;
    // 変換の途中なのに、英字が4つより多くつづく: 日本語でないキーボードで打っている
    tail = /[a-z]+$/.exec(cur);
    if (comp && tail && tail[0].length >= 4) res.eigo = true;
    while (p < seen.length && p < cur.length && seen.charAt(p) === cur.charAt(p)) p++;
    gone = seen.slice(p); add = cur.slice(p);
    function left() { if (self.pend && !self.cnt) res.ng++; self.pend = false; self.cnt = false; }   // 待っていた字が、合わないまま のこった
    function put(ch) {
      var r, was;
      if (res.done) return;
      if (isKana(ch)) {
        r = m.kana(ch);
        if (r > 0) { res.ok++; self.pend = false; self.cnt = false; if (m.done) res.done = true; }
        else { self.pend = true; self.cnt = r < 0; if (r < 0) res.ng++; }
      } else if (isAZ(ch) && !comp) {             // 英字のキーボード: ローマ字として読む
        was = m.pos;
        if (m.key(ch)) { res.ok += m.pos - was; res.key = true; if (m.done) res.done = true; } else res.ng++;
      }
    }
    function each(s) {
      for (i = 0; i < s.length; i++) {
        c = s.charAt(i);
        if (isMark(c)) {                            // にごる点だけが足された: 前の字と合わせる
          x = i > 0 ? mark(s.charAt(i - 1), c) : (p > 0 ? mark(cur.charAt(p - 1), c) : "");
          if (x) { self.pend = false; self.cnt = false; put(x); }
          continue;
        }
        if (isKana(c) || (isAZ(c) && !comp)) left();
        put(c);
      }
    }
    if (!gone) { each(add); return; }                                      // 足した
    if (!add) { this.pend = false; this.cnt = false; return; }             // 消した(まちがいには数えない)
    if (/^[a-z'\-]+$/.test(gone)) { each(add); return; }                   // ローマ字で打つ日本語入力: 英字が かなに変わった
    if (gone.length === 1 && add.length === 1 && isKana(add)) {            // さいごの1字が変わった(にごる点・小さい字・同じキーの打ち直し)
      this.pend = false; this.cnt = false; put(add); return;
    }
    this.pend = false; this.cnt = false;                                   // 漢字に変えた など: 何もしない
  };

  var E = { T: T, alts: alts, Matcher: Matcher, Flow: Flow, norm: norm, kanaOnly: kanaOnly };
  if (typeof module !== "undefined" && module.exports) module.exports = E;
  if (typeof document === "undefined") return;

  // ───── 3. ゲーム ─────
  var root = document.querySelector("[data-ty]");
  if (!root) return;
  var KEY = "kd-game-typing";
  var TEST = /[?&#]tameshi\b/.test(location.search + location.hash);   // 確かめ用: 1回を短くして、記録を残さない
  var mm = window.matchMedia ? function (q) { return window.matchMedia(q).matches; } : function () { return false; };
  var calm = mm("(prefers-reduced-motion: reduce)");
  function $(s, el) { return (el || root).querySelector(s); }
  var stage = $("[data-ty-stage]"), over = $("[data-ty-over]"), nag = $("[data-ty-nagare]"), fuda = nag.firstElementChild;
  var bunEl = $("[data-ty-bun]"), chuEl = $("[data-ty-chu]"), kanaEl = $("[data-ty-kana]"), romaEl = $("[data-ty-roma]"), barEl = $("[data-ty-bar]");
  var markEl = $("[data-ty-mark]"), stopEl = $("[data-ty-stop]");
  var tEl = $("[data-ty-t]"), nEl = $("[data-ty-n]"), xEl = $("[data-ty-x]");
  var inBox = $("[data-ty-in]"), inps = root.querySelectorAll("[data-ty-inp]"), hintEl = $("[data-ty-hint]");
  function oto(n, a) { if (window.kdOto) window.kdOto.se(n, a); }
  function kyoku(n) { if (window.kdOto) { if (n) window.kdOto.bgm(n); else window.kdOto.stop(); } }
  function tpl(name) { return root.querySelector('template[data-kg-t="' + name + '"]').content.cloneNode(true); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} }
  var rec = load();
  if (!rec.hi || typeof rec.hi !== "object") rec.hi = {};
  function nop() {}
  var ONI = window.kdOni || { off: nop, wire: nop, begin: nop, n: nop, bar: nop, show: nop, miss: function () { return false; } };

  // 段。sec=1回の長さ(秒)  base + かな1字あたりの秒(pc・fl)= その文が流れていくまでの時間  goal=霧がすっかり晴れる字数
  var LV = {
    e: { sec: 60, base: 8, pc: 3.2, fl: 2.4, goal: 40 },
    n: { sec: 60, base: 6, pc: 2.0, fl: 1.5, goal: 60 },
    h: { sec: 90, base: 6, pc: 1.3, fl: 1.0, goal: 110 },
    o: { sec: 0, base: 6, pc: 0.7, fl: 0.75, goal: 0 }   // おに: 記事の題を5本。流れていくと、ハートが1つへる
  };
  var ONI_ALL = 5, ONI_LIFE = 3;
  var mode = (rec.mode === "pc" || rec.mode === "fl") ? rec.mode : (mm("(pointer: coarse)") && !mm("(hover: hover) and (pointer: fine)") ? "fl" : "pc");
  var lv = "e", oni = false, playing = false, paused = false, wait = 0, left = 0, sec = 0;
  var cur = null, m = null, pref = {}, lim = 1, tl = 0, spans = [], strip = null, shownWas = -1, posX = 0;
  var nKana = 0, nBun = 0, nMiss = 0, used = 0, combo = 0, hare = false, raf = 0, last = 0, markT = 0, hintT = 0;
  var pools = {}, decks = {};

  function pool(l) {
    if (!pools[l]) {
      pools[l] = Array.prototype.map.call(root.querySelector('template[data-ty-pool="' + l + '"]').content.querySelectorAll("p"), function (p) {
        var y = p.getAttribute("data-y");
        return { y: y, k: kanaOnly(y), b: p.querySelector("b"), c: p.querySelector("i") };
      });
    }
    return pools[l];
  }
  // つぎの1つ。ぜんぶ出るまで、同じ物は出ない。first=1回のはじめは、短めの物から
  function draw(first) {
    var d = decks[lv], a, i, j, t, best;
    if (!d || d.i >= d.a.length) {
      a = pool(lv).slice();
      for (i = a.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
      if (d && a.length > 1 && a[0] === d.a[d.a.length - 1]) { t = a[0]; a[0] = a[1]; a[1] = t; }
      d = decks[lv] = { a: a, i: 0 };
    }
    if (first) {
      best = d.i;
      for (i = d.i + 1; i < Math.min(d.a.length, d.i + 5); i++) if (d.a[i].k.length < d.a[best].k.length) best = i;
      t = d.a[d.i]; d.a[d.i] = d.a[best]; d.a[best] = t;
    }
    return d.a[d.i++];
  }

  // ── 画面 ──
  var hudWas = "";
  function hud() {
    var s = Math.max(0, Math.ceil(left / 1000)), k = s + "/" + nKana + "/" + nMiss;
    if (k === hudWas) return;
    hudWas = k;
    tEl.textContent = s; nEl.textContent = nKana; xEl.textContent = nMiss;
  }
  function setFog(f) { stage.style.setProperty("--ty-fog", Math.max(0, Math.min(1, f)).toFixed(3)); }
  var markHold = 0;
  function showMark(name, ms) {
    var now = Date.now();
    if (name === "ok" && now < markHold) return;   // 「霧が晴れた」の知らせは、「できた」で消さない
    markHold = name === "hare" ? now + ms : 0;
    clearTimeout(markT);
    markEl.innerHTML = "";
    markEl.appendChild(tpl(name));
    markEl.className = "ty-mark ty-mark--" + name;
    markEl.hidden = false;
    markT = setTimeout(function () { markEl.hidden = true; }, ms);
  }
  function showHint(name, ms) {
    clearTimeout(hintT);
    hintEl.innerHTML = "";
    hintEl.appendChild(tpl(name));
    hintEl.hidden = false;
    hintT = setTimeout(function () { hintEl.hidden = true; }, ms || 5000);
  }
  function copyKids(from, to) {
    to.innerHTML = "";
    if (from) Array.prototype.forEach.call(from.childNodes, function (x) { to.appendChild(x.cloneNode(true)); });
  }
  // 打ち終わった(ok)・流れていった(gone)札を、その場で消していく(つぎの札は、もう右から来ている)
  function ghost(kind) {
    if (calm || nag.hidden) return;
    var g = fuda.cloneNode(true);
    g.classList.remove("ty-kita", "ty-ng");
    g.classList.add("ty-ghost", "ty-ghost--" + kind);
    g.setAttribute("aria-hidden", "true");
    // 写しには、JS が見る印(data-ty-…)を残さない
    Array.prototype.forEach.call(g.querySelectorAll("*"), function (e) {
      Array.prototype.slice.call(e.attributes).forEach(function (a) { if (a.name.indexOf("data-ty-") === 0) e.removeAttribute(a.name); });
    });
    g.style.left = (nag.offsetLeft + posX) + "px";
    g.style.top = nag.offsetTop + "px";
    g.style.width = nag.offsetWidth + "px";
    stage.appendChild(g);
    setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 560);
  }
  // いまの文を画面に出す
  function render() {
    var y = cur.y, i, c, s;
    copyKids(cur.b, bunEl);
    bunEl.classList.toggle("ty-long", cur.b.textContent.length > 60);
    copyKids(cur.c, chuEl);
    chuEl.hidden = !cur.c;
    kanaEl.innerHTML = "";
    strip = document.createElement("span");
    strip.className = "ty-strip";
    spans = [];
    for (i = 0; i < y.length; i++) {
      c = y.charAt(i);
      s = document.createElement("span");
      s.textContent = c;
      if (isKana(norm(c))) { s.className = "k"; spans.push(s); } else s.className = c === " " ? "g" : "p";
      strip.appendChild(s);
    }
    kanaEl.appendChild(strip);
    shownWas = -1;
    fuda.classList.remove("ty-kita", "ty-ng");
    void fuda.offsetWidth;
    fuda.classList.add("ty-kita");
    // スマホ: この札が、いまの遊ぶ場所に入らないときは、場所を決め直す
    if (mode === "fl" && playing && nag.offsetHeight + 16 > stage.clientHeight - 10) place();
  }
  // 打ち終わった所の色を変え、いま打つ字が見える所まで、ひらがなの行を動かす。パソコンでは、ローマ字の手本も出す
  function paint() {
    var sh = m.shown(), i, w, sw, x, at, r, b;
    if (sh !== shownWas) {
      for (i = 0; i < spans.length; i++) spans[i].className = i < sh ? "k d" : i === sh ? "k c" : "k";
      shownWas = sh;
      w = kanaEl.clientWidth; sw = strip.scrollWidth;
      if (sw <= w) x = (w - sw) / 2;
      else { at = spans[Math.min(sh, spans.length - 1)]; x = Math.max(w - sw, Math.min(0, w * 0.3 - (at ? at.offsetLeft : 0))); }
      strip.style.transform = "translateX(" + Math.round(x) + "px)";
    }
    if (mode === "pc" && (lv === "e" || lv === "n")) {
      r = m.rest();
      romaEl.hidden = false;
      romaEl.innerHTML = "";
      if (r) {
        b = document.createElement("b");
        b.textContent = r.charAt(0);
        romaEl.appendChild(b);
        romaEl.appendChild(document.createTextNode(r.slice(1, 26)));
      }
    } else romaEl.hidden = true;
  }
  // 霧のかたまり(札)を、のこり時間に合わせて右から左へ動かす
  var roomX = 0;
  function measure() { roomX = Math.max(0, stage.clientWidth - nag.offsetWidth - 16); }
  function move() {
    var f = Math.max(0, Math.min(1, tl / lim));
    posX = roomX * f;
    nag.style.transform = "translateX(" + posX.toFixed(1) + "px)";
    barEl.style.transform = "scaleX(" + f.toFixed(4) + ")";
    barEl.classList.toggle("low", f < 0.25);
    if (oni) ONI.bar(f);
  }

  // ── 進み ──
  function nextBun(first) {
    cur = draw(first);
    m = new Matcher(cur.k, pref);
    lim = tl = (LV[lv].base + LV[lv][mode] * cur.k.length) * 1000;
    render();
    paint();
    measure();
    move();
  }
  function addKana(n) {
    if (n <= 0) return;
    nKana += n;
    if (oni) return;
    setFog(1 - nKana / LV[lv].goal);
    if (!hare && nKana >= LV[lv].goal) { hare = true; stage.classList.add("ty-hare"); showMark("hare", 2600); oto("clear"); }
  }
  function miss(n) {
    nMiss += n || 1; combo = 0;
    oto("ng");
    if (oni) tl -= 500 * (n || 1);                 // おに: まちがえると、札が少し速く流れる
    fuda.classList.remove("ty-ng"); void fuda.offsetWidth; fuda.classList.add("ty-ng");
  }
  // 1つ打ち終わった
  function bunDone() {
    nBun++; combo++;
    oto("get", combo);
    showMark("ok", 480);
    ghost("ok");
    if (oni) {
      ONI.n(nBun);
      setFog(1 - nBun / ONI_ALL);
      if (nBun >= ONI_ALL) { stage.classList.add("ty-hare"); oniEnd(true); return; }
    }
    wait = mode === "pc" ? 150 : 200;
    nextBun(false);
    if (mode === "fl") tidy();
  }
  // 打ち終わる前に、流れていった
  function gone() {
    combo = 0;
    oto("gone");
    showMark("gone", 760);
    ghost("gone");
    if (oni && ONI.miss()) { oniEnd(false); return; }
    wait = 600;
    nextBun(false);
    if (mode === "fl") tidy();
  }
  function tick(now) {
    if (!playing) return;
    var dt = Math.min(100, now - last), s;   // 画面が見えないあいだは止まる。もどっても、時間がとばない
    last = now;
    if (!paused) {
      if (wait > 0) wait -= dt;
      else {
        used += dt; tl -= dt;
        if (!oni) left -= dt;
        move();
        s = Math.ceil(left / 1000);
        if (s !== sec) { sec = s; if (!oni && s >= 1 && s <= 3) oto("tick"); }
        if (!oni && left <= 0) { finish(); return; }
        if (tl <= 0) { gone(); if (!playing) return; }
      }
      hud();
    }
    raf = requestAnimationFrame(tick);
  }

  // ── 札 ──
  function showOver(name) {
    over.innerHTML = "";
    over.appendChild(tpl(name));
    over.hidden = false;
    stage.classList.add("ty-card");
    nag.hidden = true; markEl.hidden = true; stopEl.hidden = true;
    return over;
  }
  function focusGo(o) { var b = o.querySelector("[data-kg-go]"); if (b) setTimeout(function () { b.focus({ preventScroll: true }); }, 30); }
  // パソコンで大きくしているとき(kids-game-ui.js)。札が出て、遊ぶ場所が ふだん(--kg-ph)より高くなったあいだだけ、
  // その高さを --kg-ph に入れて、札がまるごと画面に入る大きさに合わせなおしてもらう。札が消えたら、もとにもどす
  var PH = parseFloat(getComputedStyle(root).getPropertyValue("--kg-ph")) || 0, phNow = 0;
  function fitCard() {
    if (!PH) return;
    var h = over.hidden ? 0 : root.offsetHeight, v = h > PH + 2 ? h : 0;
    if (v === phNow) return;
    phNow = v;
    if (v) root.style.setProperty("--kg-ph", String(v)); else root.style.removeProperty("--kg-ph");
    window.dispatchEvent(new Event("resize"));
  }
  // 札の高さが あとから変わったとき(字の読みこみ・「字を大きく」・窓の大きさ)も、合わせなおす
  if (window.ResizeObserver) new ResizeObserver(function () { fitCard(); }).observe(over);
  function wireMode(o) {
    var bs = o.querySelectorAll("[data-ty-mode]");
    function put() { Array.prototype.forEach.call(bs, function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-ty-mode") === mode ? "true" : "false"); }); }
    Array.prototype.forEach.call(bs, function (b) {
      b.addEventListener("click", function () { mode = b.getAttribute("data-ty-mode"); rec.mode = mode; save(); put(); setMode(); });
    });
    put();
  }
  // スマホの打ち方で遊んでいるあいだだけ、下の欄を出す
  function setMode() {
    root.classList.toggle("ty-fl", mode === "fl");
    inBox.hidden = !(playing && mode === "fl");
  }
  function showStart() {
    oni = false; ONI.off();
    setFog(1); stage.classList.remove("ty-hare");
    var o = showOver("start");
    Array.prototype.forEach.call(o.querySelectorAll("[data-ty-lv]"), function (b) {
      var l = b.getAttribute("data-ty-lv"), hi = b.querySelector("[data-ty-hi]");
      b.addEventListener("click", function () { start(l); });
      if (hi && rec.hi[l]) { hi.hidden = false; hi.querySelector("b").textContent = rec.hi[l]; }
    });
    wireMode(o);
    ONI.wire(o, startOni, showStart);
    setMode();
    fitCard();
  }
  function start(l) { oni = false; ONI.off(); lv = l; begin(); }
  function startOni() { oni = true; lv = "o"; ONI.begin({ life: ONI_LIFE, all: ONI_ALL }); begin(); }
  function begin() {
    nKana = nBun = nMiss = 0; used = 0; combo = 0; hare = false; hudWas = "";
    left = oni ? 0 : (TEST ? 12 : LV[lv].sec) * 1000;
    sec = Math.ceil(left / 1000);
    over.hidden = true;
    over.innerHTML = "";
    stage.classList.remove("ty-card", "ty-hare");
    stopEl.hidden = true; hintEl.hidden = true; markEl.hidden = true; markHold = 0;
    nag.hidden = false;
    fitCard();
    root.setAttribute("data-ty-l", lv);
    root.classList.add("ty-on");
    playing = true; paused = false; kbSeen = false;
    setMode();
    setFog(1);
    hud();
    if (mode === "fl") {
      document.documentElement.classList.add("ty-flick");
      inps[0].value = ""; inps[1].value = ""; ci = 0; root.classList.remove("ty-in2");
      flow.reset(""); comp = false;
      focusInp();                                  // おした その場で呼ぶ(あとで呼ぶと、キーボードが出ない)
      window.scrollBy(0, 0);                       // 共通の部品(kids-game-ui.js)に、ここは自分で動かすと知らせる
      placeSoon();
    } else {
      if (document.activeElement && document.activeElement.blur && root.contains(document.activeElement)) document.activeElement.blur();
      var r = root.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight - 4) root.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    }
    nextBun(true);
    wait = 900;                                    // はじめの「よーい」
    showMark("yoi", 900);
    kyoku("kawa");
    oto("start");
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }
  // 遊びを止めて、かたづける
  function halt() {
    var fl = mode === "fl";
    playing = false; paused = false;
    cancelAnimationFrame(raf);
    clearTimeout(shutT);
    root.classList.remove("ty-on", "ty-paused", "ty-semai", "ty-semai2");
    grow = 0; tight = false;
    document.documentElement.classList.remove("ty-flick");
    stage.style.removeProperty("--ty-h");
    stopEl.hidden = true; hintEl.hidden = true;
    if (fl) {
      if (isInp(document.activeElement)) document.activeElement.blur();   // キーボードを しまう
      inps[0].value = ""; inps[1].value = ""; flow.reset("");
    }
    setMode();
  }
  function finish() {
    halt();
    left = 0; hud();
    oto("time");
    var was = rec.hi[lv] || 0, isNew = !TEST && nKana > was;
    if (isNew) { rec.hi[lv] = nKana; save(); }
    var o = showOver("end"), v = used > 0 ? Math.round(nKana / (used / 1000) * 10) / 10 : 0, ato;
    function put(k, x) { var e = o.querySelector('[data-ty-r="' + k + '"]'); if (e) e.textContent = x; }
    put("k", nKana); put("s", nBun); put("x", nMiss); put("v", v.toFixed(1));
    put("f", Math.floor(Math.min(1, nKana / LV[lv].goal) * 100));
    o.querySelector("[data-ty-all]").hidden = !hare;
    o.querySelector("[data-kg-new]").hidden = !isNew;
    ato = o.querySelector("[data-ty-ato]");
    if (!isNew && was && nKana < was) { ato.hidden = false; ato.querySelector("b").textContent = was - nKana; }
    Array.prototype.forEach.call(o.querySelectorAll("[data-ty-name]"), function (e) { e.hidden = e.getAttribute("data-ty-name") !== lv; });
    o.querySelector("[data-kg-go]").addEventListener("click", function () { start(lv); });
    o.querySelector("[data-ty-back]").addEventListener("click", showStart);
    ONI.wire(o, startOni, showStart);
    if (window.kdOto) { window.kdOto.stop(); window.kdOto.se(isNew ? "best" : "end"); }
    focusGo(o);
    fitCard();
    if (mode === "fl") setTimeout(function () { root.scrollIntoView({ block: "start", behavior: "auto" }); }, 60);
  }
  function oniEnd(win) {
    halt();
    over.hidden = false;
    stage.classList.add("ty-card");
    nag.hidden = true; markEl.hidden = true;
    ONI.show(over, win, startOni, showStart, TEST);
    fitCard();
    if (mode === "fl") setTimeout(function () { root.scrollIntoView({ block: "start", behavior: "auto" }); }, 60);
  }
  // ひとやすみ(パソコンは Esc。スマホは、欄から出たとき・キーボードを しまったとき)
  function pause() {
    if (!playing || paused) return;
    paused = true;
    root.classList.add("ty-paused");
    stopEl.hidden = false;
    if (mode === "pc") setTimeout(function () { var b = stopEl.querySelector("[data-ty-on]"); if (b && paused) b.focus({ preventScroll: true }); }, 30);
  }
  function resume() {
    if (!playing || !paused) return;
    paused = false;
    root.classList.remove("ty-paused");
    stopEl.hidden = true;
    kbSeen = false;
    if (mode === "fl") { flow.reset(inp().value); placeSoon(); }
    else if (document.activeElement && document.activeElement.blur && root.contains(document.activeElement)) document.activeElement.blur();
    last = performance.now();
  }
  stopEl.querySelector("[data-ty-on]").addEventListener("click", function () {
    if (mode !== "fl") { resume(); return; }
    var el = inp();
    if (document.activeElement === el) el.blur();   // もう入っているときは、いちど出てから入りなおす(キーボードを出しなおすため)
    focusInp();
    if (paused) resume();
  });
  stopEl.querySelector("[data-ty-quit]").addEventListener("click", function () { halt(); kyoku(); showStart(); focusGo(over); });

  // 全画面(kids-game-ui.js)を Esc で終えたとき。ブラウザの全画面では、Esc はブラウザが取って、下のキーの受け口まで来ない。
  // 全画面が終わるのといっしょに、ひとやすみにする(遊んでいる途中で、画面の大きさだけが変わって、時間が進まないように)
  document.addEventListener("kd-game-zen", function (e) {
    var d = e.detail || {};
    if (!d.on && (d.how === "fs" || d.how === "esc") && playing && mode === "pc" && !paused) pause();
  });

  // ── パソコン: キーボードのローマ字 ──
  document.addEventListener("keydown", function (e) {
    if (!playing || mode !== "pc" || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, k = e.key, was;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (k === "Escape") { e.preventDefault(); if (paused) resume(); else pause(); return; }
    if (k === " " && !(t && t.tagName === "BUTTON")) { e.preventDefault(); return; }   // 空白で、画面が下へ動かないように
    if (k === "Process" || e.keyCode === 229) { showHint("eisu", 6000); return; }      // 日本語入力が入ったまま
    if (!k || k.length !== 1) return;
    k = norm(k);
    if (!isAZ(k)) return;
    e.preventDefault();
    if (e.repeat || paused || wait > 0) return;
    was = m.pos;
    if (m.key(k)) {
      addKana(m.pos - was);
      oto("tap");
      paint();
      if (m.done) bunDone();
    } else miss();
  });

  // ── スマホ: 下の欄 ──
  var flow = new Flow(), comp = false, ci = 0, hopBad = false, hopping = false, kbSeen = false;
  function inp() { return inps[ci]; }
  function isInp(el) { return el === inps[0] || el === inps[1]; }
  function focusInp() { try { inp().focus({ preventScroll: true }); } catch (e) { inp().focus(); } }
  function read(el, composing) {
    var res;
    if (el !== inp()) return;
    if (!playing || paused || wait > 0 || mode !== "fl") { flow.reset(el.value); return; }
    res = { ok: 0, ng: 0, done: false, key: false, eigo: false };
    flow.run(el.value, composing, m, res);
    if (res.ok) { addKana(res.ok); oto("tap"); }
    if (res.ng) miss(Math.min(3, res.ng));
    if (res.eigo) showHint("nihongo", 6000);
    if (res.ok || res.ng || res.key) paint();
    if (res.done) bunDone();
  }
  // 文の切れ目で、欄をかたづける。変換の途中でなければ空にする。途中なら、もう1つの欄へ移って、前の欄を空にする
  function tidy() {
    var el = inp();
    if (!comp) { if (el.value) el.value = ""; flow.reset(""); return; }
    if (!hopBad) hop();
    else if (flow.seen.length >= 40) showHint("kakutei", 6000);
  }
  function hop() {
    var a = inp(), b = inps[1 - ci], old = flow.seen;
    b.value = "";
    hopping = true;
    try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); }
    hopping = false;
    if (document.activeElement !== b) { hopBad = true; return; }
    ci = 1 - ci;
    root.classList.toggle("ty-in2", ci === 1);
    comp = false;
    a.value = "";
    flow.reset(b.value);
    flow.skip = old;
    setTimeout(function () { if (inp() !== a && a.value) a.value = ""; }, 300);   // 確定の字が、あとから前の欄に入る端末がある
  }
  Array.prototype.forEach.call(inps, function (el) {
    el.addEventListener("input", function (e) { read(el, comp || e.isComposing === true); });
    el.addEventListener("compositionstart", function () { if (el === inp()) comp = true; });
    el.addEventListener("compositionupdate", function () {
      if (el !== inp()) return;
      comp = true;
      setTimeout(function () { read(el, comp); }, 0);   // 字の知らせ(input)が来ないブラウザのために、少しあとで欄を読む(同じ字は2回数えない)
    });
    el.addEventListener("compositionend", function () {
      if (el !== inp()) return;
      comp = false;
      // 確定したあとで、欄を空にする(確定の知らせのあとに、字の知らせが来るブラウザがあるので、少しあとで)
      setTimeout(function () { if (el === inp() && !comp) { read(el, false); if (el.value) el.value = ""; flow.reset(""); } }, 0);
    });
    el.addEventListener("paste", function (e) { e.preventDefault(); });
    el.addEventListener("drop", function (e) { e.preventDefault(); });
    el.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) e.preventDefault(); });
    el.addEventListener("focus", function () { if (playing && paused && mode === "fl" && !hopping) resume(); });
    el.addEventListener("blur", function () {
      if (hopping) return;
      setTimeout(function () { if (playing && mode === "fl" && !paused && !isInp(document.activeElement)) pause(); }, 160);
    });
  });
  // キーボードが出ているあいだ、見えている高さに合わせて、遊ぶ場所の高さと位置を決める
  var vv = window.visualViewport, placeT = 0, placeAt = 0, shutT = 0, grow = 0, tight = false;
  function kbOpen() { return !!vv && window.innerHeight - vv.height * (vv.scale || 1) > 120; }
  function place() {
    if (!playing || mode !== "fl") return;
    // キーボードを しまったのに、欄に入ったまま(Android の「もどる」)のときは、ひとやすみにする
    if (kbOpen()) { kbSeen = true; clearTimeout(shutT); }
    else if (kbSeen && !paused) {
      clearTimeout(shutT);
      shutT = setTimeout(function () { if (playing && mode === "fl" && kbSeen && !paused && !kbOpen()) { hopBad = true; pause(); } }, 400);
    }
    var h = vv ? vv.height : window.innerHeight, top = vv ? vv.offsetTop : 0;
    var hudH = root.querySelector(".kg-hud").offsetHeight, inH = inBox.offsetHeight;
    var sh = Math.round(Math.max(150, Math.min(250, h - hudH - inH - 20))), need, r;
    root.classList.toggle("ty-semai", sh <= 215);    // 低いときは、札の字を小さめに
    root.classList.toggle("ty-semai2", sh <= 178 || tight);   // もっと低いとき(小さいスマホ)は、もう一段小さく
    need = nag.offsetHeight + (root.classList.contains("ty-semai2") ? 2 : 21) + 16;
    // 札が入らないときは、まず字を一段小さくする(1回のあいだは、もどさない)
    if (need > sh && !root.classList.contains("ty-semai2")) {
      tight = true;
      root.classList.add("ty-semai", "ty-semai2");
      need = nag.offsetHeight + 2 + 16;
    }
    // それでも入らないときは、遊ぶ場所を札の高さまで のばす(1回のあいだは、ちぢめない)。
    // 上の帯が画面の上へ出ることがあるが、札と打つ所が見えるほうを取る
    if (need > grow) grow = need;
    sh = Math.max(sh, Math.min(grow, Math.round(h - inH - 8)));
    stage.style.setProperty("--ty-h", sh + "px");
    measure(); move(); shownWas = -1; paint();
    r = root.getBoundingClientRect();
    var dy = r.top - top - 6, now = Date.now(), de, sb;
    if (r.height + 6 > h) dy = r.bottom - (top + h) + 4;   // 入りきらないときは、下(打つ所)をそろえる
    if (Math.abs(dy) < 8 || now - placeAt < 150) return;
    placeAt = now;
    de = document.documentElement; sb = de.style.scrollBehavior;
    de.style.scrollBehavior = "auto";
    window.scrollBy(0, dy);
    de.style.scrollBehavior = sb;
  }
  function placeSoon() { [0, 80, 350, 800].forEach(function (ms) { setTimeout(place, ms); }); }
  function placeLater() { clearTimeout(placeT); placeT = setTimeout(place, 120); }
  if (vv) { vv.addEventListener("resize", placeLater); vv.addEventListener("scroll", placeLater); }
  window.addEventListener("resize", function () { if (playing) { measure(); move(); shownWas = -1; paint(); placeLater(); } });

  showStart();
})();
