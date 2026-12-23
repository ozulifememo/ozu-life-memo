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
  function cached(it) {
    if (!it._n) it._n = { t: norm(it.t), g: norm((it.g || []).join(" ")), b: norm(it.b || "") };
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

  function variantsOf(t) {
    var out = [];
    // 漢字の書き方が分かるときは、それを「もとの言葉」として先に置く(ひらがなのままより強く数える)
    var y = yomiOf(t);
    if (y) y.forEach(function (w) { if (out.indexOf(w) === -1) out.push(w); });
    if (out.indexOf(t) === -1) out.push(t);
    out.slice().forEach(function (base) {
      (SYN_MAP[norm(base)] || []).forEach(function (w) { if (out.indexOf(w) === -1) out.push(w); });
    });
    return out.map(norm);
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
      var it = index[i];
      var c = cached(it);
      if (c.t.indexOf(w) !== -1 || c.b.indexOf(w) !== -1) return true;
    }
    return false;
  }

  // 1つの言葉を、ゆるめた形の並びにする。打ったままでは1本も無かったときだけ使う。
  //  ・送りがなを後ろから落とす   「生まれたら」→「生まれ」、「児童手当て」→「児童手当」
  //  ・字の種類の境で切る         「ぐるりんバス」→「ぐるりん」「バス」
  //  ・漢字だけの長い言葉を2字ずつ 「免許返納」→「免許」「返納」
  function loosen(t, index) {
    if (has(index, t) || SYN_MAP[t] || yomiOf(t)) return [t];
    // 送りがな: 最後の漢字までは残す(長いほうから試して、索引にある形で止める)
    if (/[ぁ-ん]$/.test(t) && /[一-龥々]/.test(t)) {
      var last = -1;
      for (var i = 0; i < t.length; i++) if (/[一-龥々]/.test(t[i])) last = i;
      for (var n = t.length - 1; n >= Math.max(2, last + 1); n--) {
        if (has(index, t.slice(0, n))) return [t.slice(0, n)];
      }
    }
    // 字の種類(ひらがな・カタカナ・漢字・英数)の境
    var runs = t.match(/[ぁ-ん]+|[ァ-ヶー]+|[一-龥々]+|[a-z0-9]+|[^ぁ-んァ-ヶー一-龥々a-z0-9]+/g) || [t];
    runs = runs.filter(isUseful);
    if (runs.length > 1) {
      var out = [];
      runs.forEach(function (r) { out = out.concat(loosen(r, index)); });
      return out;
    }
    // 漢字だけで4字以上
    if (/^[一-龥々]{4,}$/.test(t)) {
      var parts = [];
      for (var k = 0; k < t.length; k += 2) parts.push(t.slice(k, k + 2));
      return parts;
    }
    return [t];
  }

  // ---- 探す ----
  // 1回目は打たれたまま探す。0本なら、助詞のところで切り直す。
  // それでも0本なら言葉をゆるめ、最後は「どれかが入っている記事」を出す。
  function search(query, index) {
    var ts = dropIntent(terms(query));
    var r = searchOnce(ts, index);
    if (r.length) return r;
    var parts = dropIntent(splitPhrase(query));
    if (parts.length > 1) {
      r = searchOnce(parts, index);
      r.forEach(function (x) { x.split = true; });   // 切り直したことを画面に出すため
      if (r.length) return r;
    }
    var base = parts.length > ts.length ? parts : ts;
    // 打たれた言葉1つずつを、ゆるめた形の組にする(組の中は全部そろうことが条件)
    var units = base.map(function (t) { return loosen(t, index); });
    var loose = [];
    units.forEach(function (u) { u.forEach(function (w) { if (loose.indexOf(w) === -1) loose.push(w); }); });
    if (loose.join(" ") !== base.join(" ")) {
      r = searchOnce(loose, index);
      r.forEach(function (x) { x.split = true; });
      if (r.length) return r;
    }
    // どの記事にも、全部の言葉はそろわなかった。打たれた言葉のどれかがそろう記事を、そろう数の多い順に出す。
    // 1つの言葉を切ったかけら(「資格確認書」の「書」など)だけで拾うと、関係ない記事ばかりになるので、
    // 組ごとに数える。
    if (units.length > 1) {
      r = searchSome(units, index);
      var missing = [];
      units.forEach(function (u, i) {
        if (!r.some(function (x) { return x.units.indexOf(i) !== -1; })) missing.push(base[i]);
      });
      r.forEach(function (x) { x.some = true; x.missing = missing; });
      return r;
    }
    return [];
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
      if (b.score !== a.score) return b.score - a.score;
      return (b.it.d || "").localeCompare(a.it.d || "");
    });
    return all;
  }

  // 画面に出す一言(言葉を区切った・いくつかの言葉が見つからなかった)
  function note(results) {
    if (!results.length) return "";
    var r = results[0];
    if (r.some && r.missing && r.missing.length) {
      return "（「" + r.missing.join("」「") + "」が入った記事は無かったので、ほかの言葉でさがしました）";
    }
    if (r.some) return "（全部の言葉がそろう記事は無かったので、どれかが入っている記事を出しました）";
    if (r.split) return "（そのままでは見つからなかったので、言葉を区切ってさがしました）";
    return "";
  }

  function searchOnce(ts, index) {
    if (!ts || !ts.length) return [];
    var groups = ts.map(variantsOf);

    var results = [];
    for (var i = 0; i < index.length; i++) {
      var it = index[i];
      var c = cached(it);
      var title = c.t, tags = c.g, body = c.b;
      var score = 0;
      var ok = true;
      var firstPos = -1;

      for (var g = 0; g < groups.length; g++) {
        var best = 0;
        for (var k = 0; k < groups[g].length; k++) {
          var w = groups[g][k];
          if (!w) continue;
          var mul = k === 0 ? 1 : 0.6;   // もとの言葉は、言い換えより強く数える
          var p = title.indexOf(w);
          if (p !== -1) best = Math.max(best, (p === 0 ? 14 : 10) * mul);
          if (tags.indexOf(w) !== -1) best = Math.max(best, 7 * mul);
          var bp = body.indexOf(w);
          if (bp !== -1) {
            // 本文の前のほうに出てくるほど、その記事の主題に近い
            best = Math.max(best, (4 - Math.min(3, bp / 250)) * mul);
            if (firstPos === -1 || bp < firstPos) firstPos = bp;
          }
        }
        if (best === 0) { ok = false; break; }   // 1つでも入っていない言葉があれば外す
        score += best;
      }
      if (!ok) continue;
      if ((it.d || "") >= "2026-01-01") score += 0.4;   // 新しいものを少しだけ上に
      results.push({ it: it, score: score, pos: firstPos, used: ts });
    }

    results.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return (b.it.d || "").localeCompare(a.it.d || "");
    });
    return results;
  }

  // ---- 見つかったところの前後を切り出して、当たった字を目立たせる ----
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function snippet(r, query) {
    var body = r.it.b || "";
    if (!body) return "";
    var start = r.pos > 0 ? Math.max(0, r.pos - 30) : 0;
    var text = body.slice(start, start + 150);
    if (start > 0) text = "…" + text;
    if (start + 150 < body.length) text = text + "…";

    var words = [];
    // 切り直して見つけた場合は、切り直したあとの言葉を目立たせる
    (r.used || terms(query)).forEach(function (t) {
      variantsOf(t).forEach(function (w) { if (w && words.indexOf(w) === -1) words.push(w); });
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

  window.OzuSearch = {
    search: search,
    snippet: snippet,
    terms: terms,
    isTooVague: isTooVague,
    note: note,
    SYNONYMS: SYNONYMS,
  };
})();
