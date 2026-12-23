// サイト内検索(2026-09-20)
// 索引は tools/make_search_index.py が作る assets/js/search-index.js。
// このファイルは「探し方」だけを持つ。検索ページ(search/)からだけ読み込む。
(function () {
  "use strict";

  // 人が打つ言葉と、記事が使う言葉のズレを埋める表。
  // ここに1行足すだけで、記事を1本も触らずに当たるようになる。
  // (2026-09-20 に索引を数えて、0本になっていた言葉から作った。
  //  例: 「ゴミ」はカタカナで書いた記事が1本も無く、それまで0本だった)
  var SYNONYMS = [
    ["ごみ", "ゴミ", "塵", "廃棄物", "分別"],
    ["マイナンバー", "マイナカード", "マイナンバーカード", "マイナ"],
    ["ワクチン", "予防接種", "接種"],
    ["高齢者", "お年寄り", "年寄り", "シニア", "老人"],
    ["保育園", "こども園", "幼稚園", "保育所", "認定こども園"],
    ["転入", "引っ越し", "引越し", "ひっこし", "転出", "住所変更"],
    ["医療", "病院", "診療所", "クリニック", "お医者", "通院"],
    ["バス", "路線バス", "コミュニティバス", "公共交通", "ぐるりんおおず"],
    ["子ども", "こども", "子供", "児童"],
    ["税金", "市税", "住民税", "固定資産税", "課税"],
    ["空き家", "空家", "あきや", "空き店舗"],
    ["補助金", "助成金", "支援金", "給付金", "補助"],
    ["移住", "定住", "田舎暮らし", "Iターン", "Uターン"],
    ["宿泊", "泊まる", "宿", "ホテル", "旅館", "民泊"],
    ["ふるさと納税", "ふるさと寄附", "返礼品"],
    ["介護", "要介護", "ケアマネ", "デイサービス", "特養"],
    ["防災", "災害", "避難", "ハザードマップ", "水害", "地震"],
    ["人口", "人口減少", "少子化", "過疎"],
    ["水道", "上水道", "下水道", "水道料金"],
    ["図書館", "蔵書"],
    ["学校", "小学校", "中学校", "高校", "統廃合"],
    ["市役所", "大洲市役所", "役所", "窓口"],
    ["議会", "市議会", "議員", "市議"],
    ["肱川", "ひじかわ"],
    ["大洲城", "おおずじょう", "お城"],
    // 2026-12-23 に、大洲の人が打ちそうな100語を実際に打って、0本だった言葉から足した。
    // 変換の打ち間違い(保険→保健、家→屋、場→上)も、ここで拾う。
    ["ひとり親", "母子家庭", "父子家庭", "シングルマザー", "シングルファーザー"],
    ["終活", "エンディングノート", "もしものとき"],
    ["出産", "お産", "分娩", "産科"],
    ["罹災証明", "り災証明", "罹災", "り災"],
    ["免許返納", "免許を返", "自主返納"],
    ["アパート", "賃貸", "借家", "貸家"],
    ["空き家", "空き屋", "空屋"],
    ["介護保険", "介護保健"],
    ["国民健康保険", "国民健康保健", "国保"],
    ["健康保険", "健康保健"],
    ["火葬場", "火葬上", "斎場", "火葬"],
    ["引っ越し", "引っ越", "引越", "引越し", "ひっこし"],
    ["水道料金", "水道代", "水道料"],
    ["ぐるりんおおず", "ぐるりんバス", "ぐるりん"],
    ["捨て方", "出し方", "捨てる", "処分"],
    ["お墓", "墓地", "墓所", "納骨"],
    ["実家", "親の家"],
    ["太陽光", "ソーラー", "太陽光発電", "ソーラーパネル"],
  ];

  // 1つの言葉から、探すべき言葉の一覧を作る
  var SYN_MAP = {};
  SYNONYMS.forEach(function (group) {
    group.forEach(function (w) {
      var k = norm(w);   // 打たれた言葉もそろえてから引くので、表の側もそろえておく
      SYN_MAP[k] = (SYN_MAP[k] || []).concat(group);
    });
  });

  // 「が」「の」だけで探されると全部の記事に当たって役に立たないので、条件から外す。
  // 本物の検索は辞書で単語に切ってこれを捨てているが、辞書は数MBあって静的サイトには重い。
  // ここでは「助詞と、意味の薄い1文字のかな」を並べるだけで、ほぼ同じ効果を出す。
  var STOP = ("が の に を は で と も や へ か ね よ な ん だ です ます した する して いる ある" +
              " こと もの ため これ それ あれ どれ そして しかし また など ほか について において" +
              " a an the of in on at to for and or is are").split(" ");

  // フレーズで打たれたとき、切れ目になりやすいところ(助詞・記号)。
  // 2文字以上のものを先に並べないと、1文字のほうが先に当たってしまうので順番が大事。
  var SPLIT_RE = /について|における|から|まで|より|[はがのにをでとやへも]|[\s、。，．･・,.!?！？「」『』（）()【】]/g;

  function norm(s) {
    // 全角の英数字を半角に、大文字を小文字にそろえる
    s = (s || "").normalize("NFKC").toLowerCase();
    return s.replace(/\s+/g, " ").trim();
  }

  function isUseful(t) {
    if (!t) return false;
    if (STOP.indexOf(t) !== -1) return false;
    // ひらがな・カタカナ1文字は、ほぼ全部の記事に当たるので条件にしない(漢字1文字は残す)
    if (t.length === 1 && /[ぁ-んァ-ヶー]/.test(t)) return false;
    return true;
  }

  // 索引の字をそろえるのは1ページ1回だけにする(打つたびに573ページぶんそろえ直すと重い)
  // 本文は、頭(it.b・600字)のあとに、読みこめていれば奥(it.f)をつなげて探す
  function cached(it) {
    if (!it._n) it._n = { t: norm(it.t), g: norm((it.g || []).join(" ")), b: norm((it.b || "") + (it.f || "")) };
    return it._n;
  }

  function terms(q) {
    // 空白(全角も)で区切る。それぞれが「全部入っていること」の条件になる
    return norm(q).split(" ")
      .filter(function (x) { return x.length > 0; })
      .filter(isUseful);
  }

  // 「が」「の」だけのように、どの記事にも当たってしまう探し方かどうか。
  // 0本と同じ扱いにせず、画面で別のことを言うために分けている。
  function isTooVague(q) {
    var raw = norm(q).split(" ").filter(function (x) { return x.length > 0; });
    return raw.length > 0 && terms(q).length === 0;
  }

  // フレーズで0本だったときに、助詞のところで切り直す。
  // 例:「大洲城に泊まる」→ ["大洲城","泊まる"] にして、両方入っている記事を探す
  function splitPhrase(q) {
    return norm(q).split(SPLIT_RE).filter(isUseful);
  }

  // ひらがなだけで打たれた言葉を、漢字の書き方に直す表(tools/make_search_index.py が
  // 記事の題・分類・要点から作る assets/js/search-yomi.js)。「ほいくえん」→「保育園」。
  function yomiOf(t) {
    var Y = (typeof OZU_SEARCH_YOMI !== "undefined") ? OZU_SEARCH_YOMI : null;
    if (!Y || !/^[ぁ-んー]+$/.test(t)) return null;
    return Y[t] || null;
  }

  // カタカナとひらがなの書き分け(「粗大ゴミ」と「粗大ごみ」、「ごみ出し」と「ゴミ出し」)。
  // 漢字がまじる言葉だけで使う(かなだけの短い言葉を折りかえすと、「バス」が「…ればすぐ」に当たるため)
  function kanaFolds(t) {
    if (!/[一-龥々]/.test(t)) return [];
    var out = [];
    var h = t.replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });
    if (h !== t) out.push(h);
    (t.match(/[ぁ-ゖ]{2,}/g) || []).forEach(function (run) {
      var k = run.replace(/[ぁ-ゖ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 0x60); });
      var v = t.replace(run, k);
      if (out.indexOf(v) === -1) out.push(v);
    });
    return out;
  }

  // 同じ物の、別の呼び名・別の書き方。言い換えの表より重く(ほぼ同じに)数える。
  // 「保育園」は記事では「保育所」と書くことが多い(市の呼び方)。言い換えの重さのままだと、
  // 「保育園」が本文に何回か出るだけの記事が、題に「保育所」とある記事より上に来ていた
  var EQUAL = [
    ["保育園", "保育所"],
    ["罹災証明", "り災証明"],
    ["引っ越し", "引越し", "引越", "引っ越"],
    ["空き家", "空家"],
    ["国民健康保険", "国保"],
    ["ぐるりんおおず", "ぐるりんバス", "ぐるりん"],
  ];
  var EQ_MAP = {};
  EQUAL.forEach(function (row) {
    row.forEach(function (w) {
      var k = norm(w);
      EQ_MAP[k] = row.filter(function (x) { return x !== w; }).map(norm);
    });
  });

  // 1つの言葉から、探す言葉の一覧を作る。[言葉, 重み] の並び。
  //  もとの言葉・漢字に直した形 … 1(読みの表の2つ目からは 0.9)
  //  かなの書き分け・同じ物の別の呼び名 … 0.9(同じ物なので、ほぼ同じに数える)
  //  言い換えの表                … 0.45(別の言葉なので、もとの言葉が本文に何度も出る記事より上に来ないように)
  function variantsOf(t) {
    var out = [], seen = {};
    function add(w, m) {
      w = norm(w);
      if (!w || seen[w] !== undefined) return;
      seen[w] = out.length;
      out.push([w, m]);
    }
    var y = yomiOf(t);
    if (y) y.forEach(function (w, i) { add(w, i === 0 ? 1 : 0.9); });
    add(t, 1);
    out.slice().forEach(function (v) { kanaFolds(v[0]).forEach(function (w) { add(w, 0.9); }); });
    out.slice().forEach(function (v) { (EQ_MAP[v[0]] || []).forEach(function (w) { add(w, 0.9); }); });
    out.slice().forEach(function (v) {
      (SYN_MAP[v[0]] || []).forEach(function (w) { add(w, 0.45); });
    });
    return out;
  }

  // 「何を知りたいか」を言うだけの言葉。これだけでは記事を選べないので、ほかに言葉があるときは外す。
  // 例:「仕事 探す」→「仕事」、「家賃 いくら」→「家賃」
  var INTENT = ("探す さがす 探したい 知りたい 調べる 調べたい 教えて 方法 やり方 したい ほしい 欲しい" +
                " とは どこ いつ いくら なに 何 どう どうする どうすれば").split(" ");

  function dropIntent(ts) {
    var kept = ts.filter(function (t) { return INTENT.indexOf(t) === -1; });
    return kept.length ? kept : ts;
  }

  function has(index, w) {
    for (var i = 0; i < index.length; i++) {
      var c = cached(index[i]);
      if (c.t.indexOf(w) !== -1 || c.b.indexOf(w) !== -1) return true;
    }
    return false;
  }

  // 語尾(送りがな)を落とす。長いものから試す。「生まれたら」→「生まれ」、「働けない」→「働け」、
  // 「児童手当て」→「児童手当」、「引っ越す」→「引っ越」。漢字が残らないときは落とさない。
  var ENDINGS = ("なくなったら なくなった ったら ている ていた ません ました たら ない ます たい れば よう" +
                 " して した する てる った る た て ば す う く む ぶ ぐ つ ぬ い").split(" ");

  function stem(t) {
    if (!/[一-龥々]/.test(t) || !/[ぁ-ん]$/.test(t)) return null;
    for (var i = 0; i < ENDINGS.length; i++) {
      var e = ENDINGS[i];
      if (t.length >= e.length + 2 && t.slice(-e.length) === e) {
        var s = t.slice(0, -e.length);
        if (/[一-龥々]/.test(s)) return s;
      }
    }
    return null;
  }

  // 1つの言葉を、ゆるめた形の並びにする(並びの中は全部そろうことが条件)。
  //  ・語尾を落とす               「生まれたら」→「生まれ」
  //  ・字の種類の境で切る         「ぐるりんバス」→「ぐるりん」「バス」、「めんきょ返納」→「めんきょ」「返納」
  //  ・漢字だけの長い言葉を2字ずつ 「免許返納」→「免許」「返納」(その形のまま本文にあるときは切らない)
  function loosen(t, index) {
    if (SYN_MAP[t] || yomiOf(t)) return [t];
    var s = stem(t);
    if (s && s.length >= 2) return [s];
    var runs = (t.match(/[ぁ-ん]+|[ァ-ヶー]+|[一-龥々]+|[a-z0-9]+|[^ぁ-んァ-ヶー一-龥々a-z0-9]+/g) || [t]).filter(isUseful);
    if (runs.length > 1) {
      var out = [];
      runs.forEach(function (r) { out = out.concat(loosen(r, index)); });
      return out;
    }
    if (/^[一-龥々]{4,}$/.test(t) && !has(index, t)) {
      var parts = [];
      for (var k = 0; k < t.length; k += 2) parts.push(t.slice(k, k + 2));
      return parts;
    }
    return [t];
  }

  // 広い言葉には、まず入口のページを1つ出す(こんなときは・お金の教科書)。点数の並べ方では届かない
  // 「どこから読めばいいか」の答え。言葉は、そのページの題と、題に出てくる状況の言い方から取った。
  var PINS = [
    [["税金", "市税"], "okane/index.html"],
    [["介護"], "sakuin/oya-kaigo.html"],
    [["出産", "子どもが生まれ", "子供が生まれ", "赤ちゃん", "妊娠"], "sakuin/kodomo-umareru.html"],
    [["引っ越し", "引っ越す", "引越", "部屋を借り", "賃貸", "アパート"], "sakuin/hikkoshi.html"],
    [["家を建て", "家を買", "新築", "マイホーム"], "sakuin/ie-tateru.html"],
    [["働けな", "休職", "傷病手当"], "sakuin/hatarakenai.html"],
    [["ひとり親", "母子家庭", "父子家庭", "シングルマザー", "離婚"], "sakuin/hitorioya.html"],
    [["車を手放", "車手放"], "sakuin/kuruma-tebanasu.html"],
    [["免許返納", "免許を返", "免許の返"], "sakuin/menkyo.html"],
    [["相続", "名義変更"], "sakuin/souzoku.html"],
    [["防災", "ハザードマップ", "避難", "備蓄"], "sakuin/bosai.html"],
    [["罹災", "り災", "被災"], "sakuin/risai.html"],
    [["ふるさと納税"], "sakuin/furusato-nozei.html"],
    [["相談"], "sakuin/komatta-soudan.html"],
    [["市に意見", "市に言いたい", "要望", "苦情"], "sakuin/shi-ni-iu.html"],
  ];

  function pinFor(query, ts) {
    var hay = [norm(query).replace(/ /g, "")];
    ts.forEach(function (t) { variantsOf(t).forEach(function (v) { if (v[1] >= 0.9) hay.push(v[0]); }); });
    var best = null, bestLen = 0;
    PINS.forEach(function (p) {
      p[0].forEach(function (key) {
        var k = norm(key);
        if (k.length > bestLen && hay.some(function (h) { return h.indexOf(k) !== -1; })) {
          best = p[1]; bestLen = k.length;
        }
      });
    });
    return best;
  }

  function addPin(query, ts, results, index) {
    var u = pinFor(query, ts);
    if (!u) return results;
    var at = -1;
    for (var i = 0; i < results.length; i++) if (results[i].it.u === u) { at = i; break; }
    var hit;
    if (at !== -1) {
      hit = results.splice(at, 1)[0];
    } else {
      var it = null;
      for (var j = 0; j < index.length; j++) if (index[j].u === u) { it = index[j]; break; }
      if (!it) return results;
      hit = { it: it, score: 0, pos: -1, used: ts };
    }
    hit.pin = true;
    results.unshift(hit);
    return results;
  }

  // ---- 探す ----
  // 1回目は打たれたまま探す。題・分類・本文の頭で当たる記事が無いか、3本に届かないときは、
  // 助詞のところで切った形・ゆるめた形でも探して、少し低い点で足す。
  // それでも0本なら、打たれた言葉のどれかがそろう記事を出す。最後に、入口のページを1つ先に置く。
  function search(query, index) {
    var ts = dropIntent(terms(query));
    var r = searchOnce(ts, index);
    if (!(r.length >= 3 && r.some(function (x) { return x.strong; }))) {
      var parts = dropIntent(splitPhrase(query));
      var base = parts.length > ts.length ? parts : ts;
      var units = base.map(function (t) { return loosen(t, index); });
      var loose = [];
      units.forEach(function (u) { u.forEach(function (w) { if (loose.indexOf(w) === -1) loose.push(w); }); });
      var tries = [];
      if (parts.length > 1 && parts.join(" ") !== ts.join(" ")) tries.push(parts);
      if (loose.join(" ") !== base.join(" ")) tries.push(loose);
      tries.forEach(function (list) { r = merge(r, searchOnce(list, index), 0.85); });
      // どの記事にも、全部の言葉はそろわなかった。打たれた言葉のどれかがそろう記事を、そろう数の多い順に出す。
      // 1つの言葉を切ったかけら(「資格確認書」の「書」など)だけで拾うと関係ない記事ばかりになるので、組ごとに数える。
      // 全部そろう記事が3本に届かないときも、そろう記事のあとに足す(「モバイルバッテリー 捨て方」で、
      // 「捨て方」の言い方が本文に無い答えの記事を落とさないため)
      if (r.length < 3 && units.length > 1) {
        // 1字だけの言葉(「夜の当番医」の「夜」など)でしか当たらない記事は出さない。どの記事にも出てくるため
        var weak = units.map(function (u) { return u.every(function (w) { return w.length < 2; }); });
        var some = searchSome(units, index).filter(function (x) {
          return x.n < units.length && !r.some(function (y) { return y.it.u === x.it.u; }) &&
            x.units.some(function (i) { return !weak[i]; });
        });
        var missing = [];
        units.forEach(function (u, i) {
          if (!r.length && !some.some(function (x) { return x.units.indexOf(i) !== -1; })) missing.push(base[i]);
        });
        some.forEach(function (x) { x.some = true; x.missing = missing; });
        r = r.concat(some);
      }
    }
    return addPin(query, ts, r, index);
  }

  // 2つの結果をまとめる。あとから足す側は点を f 倍にし、同じ記事は高いほうの点を使う
  function merge(a, b, f) {
    var byU = {};
    a.forEach(function (x) { byU[x.it.u] = x; });
    b.forEach(function (x) {
      var s = x.score * f, y = byU[x.it.u];
      if (!y) { x.score = s; x.split = true; byU[x.it.u] = x; a.push(x); }
      else if (s > y.score) { y.score = s; }
    });
    a.sort(order);
    return a;
  }

  function order(a, b) {
    if (b.score !== a.score) return b.score - a.score;
    return (b.it.d || "").localeCompare(a.it.d || "");
  }

  // 全部の言葉がそろわないときだけ使う。組が1つでもそろえば出し、そろう組の多い順に並べる
  function searchSome(units, index) {
    var all = [], byU = {};
    units.forEach(function (u, i) {
      searchOnce(u, index).forEach(function (x) {
        var hit = byU[x.it.u];
        if (!hit) { hit = byU[x.it.u] = { it: x.it, score: 0, n: 0, pos: x.pos, used: [], units: [] }; all.push(hit); }
        hit.score += x.score;
        hit.n += 1;
        hit.units.push(i);
        u.forEach(function (w) { if (hit.used.indexOf(w) === -1) hit.used.push(w); });
        if (hit.pos === -1 || (x.pos !== -1 && x.pos < hit.pos)) hit.pos = x.pos;
      });
    });
    all.sort(function (a, b) {
      if (b.n !== a.n) return b.n - a.n;
      return order(a, b);
    });
    return all;
  }

  // 画面に出す一言(言葉を区切った・いくつかの言葉が見つからなかった)
  function note(results) {
    if (!results.length) return "";
    var r = results[0].pin && results.length > 1 ? results[1] : results[0];
    if (results.some(function (x) { return x.some; }) && results.some(function (x) { return !x.some && !x.pin; })) {
      return "（全部の言葉がそろう記事のあとに、どれかが入っている記事も出しました）";
    }
    if (r.some && r.missing && r.missing.length) {
      return "（「" + r.missing.join("」「") + "」が入った記事は無かったので、ほかの言葉でさがしました）";
    }
    if (r.some) return "（全部の言葉がそろう記事は無かったので、どれかが入っている記事を出しました）";
    if (results.every(function (x) { return x.split || x.pin; })) return "（そのままでは見つからなかったので、言葉を区切ってさがしました）";
    return "";
  }

  // 本文の中で、その言葉が何回出るか(数えるのは30回まで)
  function count(body, w, from) {
    var n = 0, p = from;
    while (p !== -1 && n < 30) { n++; p = body.indexOf(w, p + w.length); }
    return n;
  }

  // 点のつけ方(2026-12-23 に、BM25 という検索の定番の式の考え方を入れた):
  //  題に入っている(頭なら14・途中なら10)/分類に入っている(7)
  //  本文: 前のほうに出るほど高い(1〜4)+何回も出るほど高い(0〜4.4。長い記事ほど回数を割り引く)
  //  どのページにも出てくるありふれた言葉は低く、少ないページにしか出ない言葉は高く数える
  //   (「ごみの日」を「ごみ」「日」に切ったとき、「日」でばかり当たらないように)
  function searchOnce(ts, index) {
    if (!ts || !ts.length) return [];
    var groups = ts.map(variantsOf);
    var N = index.length, total = 0, df = {}, rows = [];
    for (var i = 0; i < N; i++) {
      var it = index[i], c = cached(it), ok = true, per = [];
      total += c.b.length;
      for (var g = 0; g < groups.length; g++) {
        var hs = [];
        for (var k = 0; k < groups[g].length; k++) {
          var w = groups[g][k][0];
          var tp = c.t.indexOf(w), tg = c.g.indexOf(w) !== -1, bp = c.b.indexOf(w);
          if (tp === -1 && !tg && bp === -1) continue;
          df[w] = (df[w] || 0) + 1;
          hs.push({ w: w, m: groups[g][k][1], tp: tp, tg: tg, bp: bp, tf: bp === -1 ? 0 : count(c.b, w, bp) });
        }
        if (!hs.length) ok = false;   // 1つでも入っていない言葉があれば外す(ありふれ具合を数えるため、最後まで見る)
        per.push(hs);
      }
      if (ok) rows.push({ it: it, per: per, len: c.b.length });
    }
    var avg = total / Math.max(1, N);
    var idfMax = Math.log(1 + (N - 0.5) / 1.5);
    function idf(w) {
      var d = df[w] || 1;
      return Math.max(0.2, Math.log(1 + (N - d + 0.5) / (d + 0.5)) / idfMax);
    }
    var results = rows.map(function (row) {
      var score = 0, strong = true, firstPos = -1;
      row.per.forEach(function (hs) {
        var best = 0, bestH = null;
        hs.forEach(function (h) {
          var head = h.tp !== -1 ? (h.tp === 0 ? 14 : 10) : (h.tg ? 7 : 0);
          var body = 0;
          if (h.bp !== -1) {
            var tfPart = h.tf * 2.2 / (h.tf + 1.2 * (0.25 + 0.75 * row.len / avg));
            body = (4 - Math.min(3, h.bp / 250)) + 2 * tfPart;
          }
          var s = (head + body) * h.m * idf(h.w);
          if (s > best) { best = s; bestH = h; }
        });
        score += best;
        if (!(bestH.tp !== -1 || bestH.tg || (bestH.bp !== -1 && bestH.bp < 600))) strong = false;
        hs.forEach(function (h) { if (h.bp !== -1 && (firstPos === -1 || h.bp < firstPos)) firstPos = h.bp; });
      });
      if ((row.it.d || "") >= "2026-01-01") score += 0.4;   // 新しいものを少しだけ上に
      return { it: row.it, score: score, pos: firstPos, used: ts, strong: strong };
    });
    results.sort(order);
    return results;
  }

  // ---- 見つかったところの前後を切り出して、当たった字を目立たせる ----
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function snippet(r, query) {
    var body = (r.it.b || "") + (r.it.f || "");
    if (!body) return "";
    var start = r.pos > 0 ? Math.max(0, r.pos - 30) : 0;
    var text = body.slice(start, start + 150);
    if (start > 0) text = "…" + text;
    if (start + 150 < body.length) text = text + "…";

    var words = [];
    // 切り直して見つけた場合は、切り直したあとの言葉を目立たせる
    (r.used || terms(query)).forEach(function (t) {
      variantsOf(t).forEach(function (v) { if (v[0] && words.indexOf(v[0]) === -1) words.push(v[0]); });
    });
    words = words.filter(Boolean).sort(function (a, b) { return b.length - a.length; });
    if (!words.length) return esc(text);

    // 当たったところで切り分けて、当たった側だけ <mark> で包む。
    // 先にHTMLの記号を置き換えてから探すと &amp; のような字に引っかかるので、この順にしている。
    var re = new RegExp("(" + words.map(function (w) {
      return w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }).join("|") + ")", "gi");
    var parts = text.split(re);
    var out = "";
    for (var i = 0; i < parts.length; i++) {
      out += (i % 2 === 1) ? "<mark>" + esc(parts[i]) + "</mark>" : esc(parts[i]);
    }
    return out;
  }

  // ---- 本文の奥(全文の索引)を読みこむ(2026-12-23) ----
  // search-index.js は本文の頭600字だけ。奥は assets/search/zen-00.json〜zen-15.json に分けてあり
  // (索引と同じ tools/make_search_index.py が作る)、言葉が打たれたときに16個を並べて読む。
  // ページを開いただけでは読まない(全部で数MBある)。
  var ZEN_N = 16;
  var deep = { state: "none", waits: [], missing: 0 };   // none → loading → ready

  function loadDeep(base, index, done) {
    if (deep.state === "ready") { done(deep); return; }
    deep.waits.push(done);
    if (deep.state === "loading") return;
    deep.state = "loading";
    var byU = {}, left = ZEN_N;
    index.forEach(function (it) { byU[it.u] = it; });
    function one(i) {
      var name = "zen-" + (i < 10 ? "0" : "") + i + ".json";
      return fetch(base + name).then(function (res) {
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      }).then(function (box) {
        for (var u in box) {
          if (byU[u]) { byU[u].f = box[u]; byU[u]._n = null; }
        }
      }).catch(function () { deep.missing += 1; }).then(function () {
        left -= 1;
        if (left === 0) {
          deep.state = "ready";
          var w = deep.waits; deep.waits = [];
          w.forEach(function (fn) { fn(deep); });
        }
      });
    }
    for (var i = 0; i < ZEN_N; i++) one(i);
  }

  // 通信を節約する設定の端末では、自動では読まない(ボタンを押したときだけ)
  function deepAuto() {
    var c = navigator.connection;
    return !(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || "")));
  }

  window.OzuSearch = {
    loadDeep: loadDeep,
    deepState: function () { return deep.state; },
    deepMissing: function () { return deep.missing; },
    deepAuto: deepAuto,
    search: search,
    snippet: snippet,
    terms: terms,
    isTooVague: isTooVague,
    note: note,
    SYNONYMS: SYNONYMS,
  };
})();
