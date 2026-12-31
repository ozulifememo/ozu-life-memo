(function () {
  function buildHeader(prefix) {
    var home = prefix === "" ? "./" : prefix;
    return (
      // キーボードで来た人が、ナビを飛ばして本文へ行ける入口(2026-11-23)。ふだんは見えず、Tabで出る
      '<a class="skip-link" href="#honbun">本文へ飛ぶ</a>' +
      '<div class="wrap">' +
      '<a href="' + home + '" class="logo">' +
      '<img src="' + prefix + 'assets/img/logo-mark.png" alt="" class="logo-mark" width="30" height="30" decoding="async">' +
      "<span>OZU LIFE MEMO</span></a>" +
      '<nav class="main-nav" id="site-nav" aria-label="サイトのメニュー">' +
      '<a href="' + home + '" class="nav-home">HOME</a>' +
      '<a href="' + prefix + 'concept/">サイト紹介</a>' +
      '<a href="' + prefix + 'link/">リンク集</a>' +
      '<a href="' + prefix + 'sakuin/">こんなときは</a>' +
      '<div class="nav-dropdown">' +
      '<button type="button" class="nav-dropdown-trigger" aria-expanded="false">読み物<span class="nav-caret" aria-hidden="true">▾</span></button>' +
      '<div class="nav-dropdown-menu">' +
      '<a href="' + prefix + 'news/">大洲ノート</a>' +
      '<a href="' + prefix + 'kumi/">テーマで読む</a>' +
      '<a href="' + prefix + 'best/">おすすめ10選</a>' +
      '<a href="' + prefix + 'monthly/">月間まとめ</a>' +
      '<a href="' + prefix + 'x-ozu/">Xの「大洲」</a>' +
      '<a href="' + prefix + 'history/">大洲の歴史</a>' +
      '<a href="' + prefix + 'book/">大洲と読書</a>' +
      '<a href="' + prefix + 'jiyu-kenkyu/">大洲の自由研究</a>' +
      '<a href="' + prefix + 'okane/">大洲のお金の教科書</a>' +
      '<a href="' + prefix + 'kurabe/">ストリートビューで見くらべる大洲</a>' +
      '<a href="' + prefix + 'data/">データで見る大洲</a>' +
      '<a href="' + prefix + 'tsunagari/">記事のつながり地図</a>' +
      "</div>" +
      "</div>" +
      '<a href="' + prefix + 'photo/">フリー写真</a>' +
      '<a href="' + prefix + 'map/">大洲の地図</a>' +
      '<div class="nav-dropdown">' +
      '<button type="button" class="nav-dropdown-trigger" aria-expanded="false">遊ぶ<span class="nav-caret" aria-hidden="true">▾</span></button>' +
      '<div class="nav-dropdown-menu">' +
      '<a href="' + prefix + 'quiz/">大洲検定</a>' +
      '<a href="' + prefix + 'geoguess/">大洲ジオゲッサー</a>' +
      '<a href="' + prefix + 'ozu-3d/">大洲を空から飛ぶ(3D)</a>' +
      '<a href="' + prefix + 'kids/">こども大洲(小中学生向け)</a>' +
      "</div>" +
      "</div>" +
      '<a href="' + prefix + 'interview/">大洲のとなり人</a>' +
      // 子ども向けのページへの入口(2026-12-22。遊ぶの中だけでは見つけにくかった)
      '<a href="' + prefix + 'kids/" class="nav-kids" title="小学生・中学生向けのページ「こども大洲」">こども<span class="nav-kids-sub">(小学生・中学生向けのページ)</span></a>' +
      '<a href="' + prefix + 'search/" class="nav-search">さがす</a>' +
      '<a href="#" class="cta-btn" data-modal-open>お問い合わせ</a>' +
      "</nav>" +
      // スマホ(メニューが≡に畳まれる幅)の頭にも、検索への入口を1つ出す(2026-11-23)。
      // PCではナビの「さがす」があるので、CSS で隠している。
      // 絵だけだと何のボタンか分かりにくいので、絵の下に字を添える(2026-12-23)。読み上げの名前は字を含む形のまま
      '<a href="' + prefix + 'search/" class="nav-search-m" aria-label="記事をさがす"><span class="nav-icon-label">さがす</span></a>' +
      '<button type="button" class="nav-toggle" aria-label="メニューを開く" aria-controls="site-nav" aria-expanded="false"><span></span><span class="nav-icon-label">メニュー</span></button>' +
      "</div>"
    );
  }

  // フッターは「2行だけ」だと、ページの終わりが唐突で作りかけに見える。
  // サイトの中身が一望できる索引として組み直した。
  // data-prefix はヘッダー側で持っているので、フッターも同じ値を使う。
  function buildFooter(prefix, variant) {
    var home = prefix === "" ? "./" : prefix;
    // こども大洲(kids/。2026-12-22)は、問い合わせ・SNS・RSS を出さない、短いフッター。漢字にはふりがな
    if (variant === "kids") {
      return (
        '<div class="wrap kd-foot">' +
        '<p class="footer-logo">こども<ruby>大洲<rt>おおず</rt></ruby></p>' +
        '<p>OZU LIFE MEMO の、<ruby>小学生<rt>しょうがくせい</rt></ruby>・<ruby>中学生<rt>ちゅうがくせい</rt></ruby>むけのページです。' +
        '<ruby>大洲市<rt>おおずし</rt></ruby>のページではありません。</p>' +
        '<p class="kd-foot-links">' +
        '<a href="' + prefix + 'kids/">こども<ruby>大洲<rt>おおず</rt></ruby>のトップ</a>' +
        '<a href="' + prefix + 'kids/shiraberu.html">しらべ<ruby>学習<rt>がくしゅう</rt></ruby>の<ruby>入口<rt>いりぐち</rt></ruby></a>' +
        '<a href="' + prefix + 'kids/tema.html"><ruby>自由研究<rt>じゆうけんきゅう</rt></ruby>のテーマさがし</a>' +
        '<a href="' + prefix + 'kids/kotoba.html">ことばじてん</a>' +
        '<a href="' + prefix + 'kids/quiz.html">クイズ</a>' +
        '<a href="' + prefix + 'kids/soudan.html">こまったときは</a>' +
        '<a href="' + prefix + 'kids/sensei.html"><ruby>先生<rt>せんせい</rt></ruby>・おうちの<ruby>方<rt>かた</rt></ruby>へ</a>' +
        '<a href="' + home + '">おとなむけのページ</a>' +
        "</p>" +
        '<p class="footer-copy">&copy; 2026 OZU LIFE MEMO</p>' +
        "</div>"
      );
    }
    var cols =
      '<div class="footer-cols">' +
      '<div class="footer-col footer-col--about">' +
      '<p class="footer-logo">OZU LIFE MEMO</p>' +
      "<p>大洲市の非公式生活情報サイト。市役所や議会の硬い資料、SNSの断片的な話題を、" +
      // 書いている人の呼び名から、その人のページへ(2026-12-26。呼び名は 2026-12-27)
      '1人の市民「<a class="footer-hito" href="' + prefix + 'kaiteru-hito/">結び目〈Knot〉</a>」の目線で読み解いています。</p>' +
      '<p class="footer-note">個人運営の非公式サイトです。大洲市の公式情報ではありません。' +
      "制度の詳細は必ず公式ホームページでご確認ください。</p>" +
      "</div>" +

      '<div class="footer-col">' +
      "<h3>読み物</h3>" +
      '<a href="' + prefix + 'sakuin/">こんなときは</a>' +
      '<a href="' + prefix + 'news/">大洲ノート</a>' +
      '<a href="' + prefix + 'kumi/">テーマで読む</a>' +
      '<a href="' + prefix + 'best/">おすすめ10選</a>' +
      '<a href="' + prefix + 'jiyu-kenkyu/">大洲の自由研究</a>' +
      '<a href="' + prefix + 'okane/">大洲のお金の教科書</a>' +
      '<a href="' + prefix + 'kurabe/">ストリートビューで見くらべる大洲</a>' +
      '<a href="' + prefix + 'nengaku/">暮らしの年額</a>' +
      '<a href="' + prefix + 'dogubako/">市を動かす道具箱</a>' +
      '<a href="' + prefix + 'gimon/">大洲の疑問</a>' +
      '<a href="' + prefix + 'data/">データで見る大洲</a>' +
      '<a href="' + prefix + 'monthly/">月間まとめ</a>' +
      '<a href="' + prefix + 'x-ozu/">Xの「大洲」</a>' +
      '<a href="' + prefix + 'history/">大洲の歴史</a>' +
      '<a href="' + prefix + 'book/">大洲と読書</a>' +
      '<a href="' + prefix + 'interview/">大洲のとなり人</a>' +
      "</div>" +

      '<div class="footer-col">' +
      "<h3>調べる・遊ぶ</h3>" +
      '<a href="' + prefix + 'map/">大洲の地図</a>' +
      '<a href="' + prefix + 'tsunagari/">記事のつながり地図</a>' +
      '<a href="' + prefix + 'dogubako/kotoba.html">議会のことばグラフ</a>' +
      '<a href="' + prefix + 'photo/">フリー写真</a>' +
      '<a href="' + prefix + 'link/">リンク集</a>' +
      '<a href="' + prefix + 'quiz/">大洲検定</a>' +
      '<a href="' + prefix + 'geoguess/">大洲ジオゲッサー</a>' +
      '<a href="' + prefix + 'ozu-3d/">大洲を空から飛ぶ(3D)</a>' +
      '<a href="' + prefix + 'kids/">こども大洲(小中学生向け)</a>' +
      "</div>" +

      '<div class="footer-col">' +
      "<h3>このサイトについて</h3>" +
      '<a href="' + prefix + 'concept/">サイト紹介</a>' +
      '<a href="' + prefix + 'kaiteru-hito/">書いている人(結び目)</a>' +
      '<a href="' + prefix + 'uta/">サイトの歌</a>' +
      '<a href="' + prefix + 'teisei/">直した記録</a>' +
      '<a href="' + prefix + 'koe/">読者の声</a>' +
      '<a href="' + prefix + 'shashin-boshu/">写真を募集しています</a>' +
      '<a href="' + home + '">トップページ</a>' +
      '<a href="#" data-modal-open>お問い合わせ</a>' +
      // 外部の発信先。なりすまし防止も兼ねて、本物はここから辿れる状態にしておく。
      '<a href="https://note.com/ozulifememo" target="_blank" rel="noopener">note</a>' +
      '<a href="https://www.instagram.com/ozulifememo/" target="_blank" rel="noopener">Instagram</a>' +
      '<a href="' + prefix + 'feed.xml">更新をRSSで受け取る</a>' +
      "</div>" +
      "</div>";

    var feedback =
      variant === "article"
        ? '<p class="footer-feedback">この記事の内容に誤りや古い情報があれば、ぜひ教えてください。' +
          '感想やご指摘も大歓迎です。 <a href="#" data-modal-open>お問い合わせはこちら</a></p>'
        : "";

    // 累計訪問数の行(トップページだけ。prefixが空=トップ)。
    // 中身はGoatCounterのカウンターAPIから後で入れる。取れないときは隠れたまま。
    var stats = prefix === "" ? '<p class="footer-stats" id="footer-stats" hidden></p>' : "";

    return (
      '<div class="wrap">' + cols + feedback + stats +
      '<p class="footer-copy">&copy; 2026 OZU LIFE MEMO</p>' +
      "</div>"
    );
  }

  // モーダルにも「メモう」を出す。案内役として、読者と接する場所にだけ顔を出す方針
  function buildModal(prefix) {
    return (
    // 読み上げに「窓」だと伝える(role=dialog・aria-modal。名前は見出し。2026-12-23)
    '<div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="ozu-modal-title">' +
    '<button class="modal-close" data-modal-close aria-label="閉じる">&times;</button>' +
    '<img src="' + prefix + 'assets/img/memou.svg" alt="" class="modal-memou" width="76" height="76" decoding="async">' +
    '<h3 id="ozu-modal-title">お問い合わせ・Googleフォームはこちら</h3>' +
    '<p class="modal-note">＼ 名前やメールアドレスの入力は一切不要です ／</p>' +
    '<p class="modal-note">調べてほしいことがあれば、1行で。それが次の記事の種になります。</p>' +
    '<p class="modal-note">大洲で小さな集まりを開くとき、知らせてほしい方は「知らせて」とだけ送ってください。メールアドレスの欄に書いてくれた方にだけ、知らせます。</p>' +
    '<p class="modal-warning">' +
    "<strong>【非公式・個人ボランティアです】</strong>" +
    "制度の詳細は必ず公式HPを確認してください。情報のまとめ・感想は個人の見解です。" +
    "</p>" +
    '<a href="https://docs.google.com/forms/d/e/1FAIpQLSfevBytb8aZmkEUX9m5aC0EUHxDmmYM0jYog33aPFr8AT_OEA/viewform?usp=dialog" class="form-btn" target="_blank" rel="noopener">Google フォーム</a>' +
    "</div>"
    );
  }

  function markCurrentNav() {
    var here = location.pathname.replace(/index\.html$/, "");
    var links = document.querySelectorAll(".main-nav a[href]");
    links.forEach(function (a) {
      var href = a.getAttribute("href");
      if (!href || href === "#") return;
      try {
        var resolved = new URL(href, location.href).pathname.replace(/index\.html$/, "");
        if (resolved === here) {
          a.classList.add("current");
          var dropdown = a.closest(".nav-dropdown");
          if (dropdown) dropdown.querySelector(".nav-dropdown-trigger").classList.add("current");
        }
      } catch (e) {}
    });
  }

  // スマホ(メニューが≡に畳まれる幅)で、主な入口を頭のすぐ下に字で並べる帯(2026-12-23)。
  // ≡の中に隠れていると、どんな入口があるか分からない。PCではナビが見えているので CSS で隠す。
  // 画面には付いてこない(頭の下に置くだけで、下へ送ると一緒に流れる)。こども大洲には出さない
  function buildSubnav(prefix) {
    var items = [
      ["sakuin/", "こんなときは"], ["news/", "大洲ノート"], ["kumi/", "テーマで読む"], ["jiyu-kenkyu/", "自由研究"]
    ];
    var here = location.pathname;
    return '<nav class="sub-nav" aria-label="主な入口"><div class="sub-nav-in">' +
      items.map(function (it) {
        var cur = here.indexOf("/" + it[0]) !== -1 ? ' aria-current="page"' : "";
        return '<a href="' + prefix + it[0] + '"' + cur + ">" + it[1] + "</a>";
      }).join("") +
      "</div></nav>";
  }

  // 年末年始だけ、どのページの頭にも「大洲市2026まとめ」への細い帯を出す(2026-12-31)。2027年2月10日で自分で消える。
  // トップ(大きい入口が在る)・まとめの記事そのもの・こども大洲には出さない
  function buildMatomeObi(prefix) {
    var here = location.pathname.replace(/index\.html$/, "");
    if (new Date() >= new Date(2027, 1, 10) || prefix === "" || /ozu-2026-matome/.test(here)) return "";
    return '<a class="matome-obi" href="' + prefix + 'eachnews/ozu-2026-matome.html">' +
      '<img src="' + prefix + 'assets/img/kids/memou-hello.svg" alt="" width="46" height="31">' +
      "<b>大洲市2026まとめ</b><span>月を選んで読めます</span></a>";
  }

  var headerEl = document.querySelector("[data-site-header]");
  if (headerEl) {
    var hp = headerEl.getAttribute("data-prefix") || "";
    var kidsPage = document.body && document.body.hasAttribute("data-kids");
    headerEl.outerHTML =
      '<header class="site-header">' + buildHeader(hp) + "</header>" + (kidsPage ? "" : buildSubnav(hp) + buildMatomeObi(hp));
  }
  // こども大洲(<body data-kids>)では、問い合わせの口を出さない(2026-12-22)
  if (document.body && document.body.hasAttribute("data-kids")) {
    document.querySelectorAll(".site-header .cta-btn").forEach(function (b) { b.parentNode.removeChild(b); });
  }

  var footerEl = document.querySelector("[data-site-footer]");
  if (footerEl) {
    var variant = footerEl.getAttribute("data-site-footer");
    // フッターのリンクもヘッダーと同じ相対パスを使う
    var footerPrefix = headerEl ? headerEl.getAttribute("data-prefix") || "" : "";
    footerEl.outerHTML = '<footer class="site-footer">' + buildFooter(footerPrefix, variant) + "</footer>";
  }

  var modalEl = document.querySelector("[data-site-modal]");
  if (modalEl) {
    var modalPrefix = headerEl ? headerEl.getAttribute("data-prefix") || "" : "";
    modalEl.outerHTML = '<div class="modal-overlay" data-modal>' + buildModal(modalPrefix) + "</div>";
  }

  markCurrentNav();

  // 「本文へ飛ぶ」の行き先。記事なら本文の箱、ほかはヘッダーのすぐ下の区切り(2026-11-23)
  var skip = document.querySelector(".skip-link");
  if (skip && !document.getElementById("honbun")) {
    var target = document.querySelector(".article-page, .jk-hero, .page-hero") ||
      document.querySelector(".site-header ~ section, .site-header ~ main, .site-header ~ div section");
    if (target) {
      target.id = target.id || "honbun";
      if (target.id !== "honbun") skip.setAttribute("href", "#" + target.id);
      target.setAttribute("tabindex", "-1");
    }
  }

  // ── 書いている人への入口(記事・読書・自由研究のページだけ。2026-12-26) ──────────────
  // 名前と顔を出さないサイトなので、「この人が書いている」と分かる場所を、型で決めて置く。
  //  1. 記事の頭の「結び目のメモ」(.kakidashi)の下の行の左に、書いている人のページへのリンク。
  //     入る分の高さは CSS で先に空けてあるので、足しても下の文は動かない
  //  2. 出典の箱のいちばん下の行に、呼び名とリンク
  var hitoPage = location.pathname.match(/\/(eachnews|book|jiyu-kenkyu)\/([^\/]+)\.html$/);
  if (hitoPage && hitoPage[2] !== "index") {
    var hitoHref = (headerEl ? headerEl.getAttribute("data-prefix") || "" : "") + "kaiteru-hito/";
    document.querySelectorAll(".kakidashi:not(.kakidashi-owari)").forEach(function (memo) {
      if (memo.querySelector(".kakidashi-who")) return;
      var who = document.createElement("a");
      who.className = "kakidashi-who";
      who.href = hitoHref;
      who.textContent = "結び目〈Knot〉について";
      memo.appendChild(who);
    });
    // 出典の箱の、いちばん下の行に続けて書く(2026-12-27。前は白い箱で、1本ごとに140px ほど長くなっていた)
    if (!document.querySelector(".hito-line")) {
      var hitoLine = document.createElement("span");
      hitoLine.className = "hito-line";
      hitoLine.innerHTML = '書いた人: <a href="' + hitoHref + '">結び目〈Knot〉</a>';
      var hitoPosted = document.querySelector(".source-box-posted");
      if (hitoPosted) {
        hitoPosted.append("　", hitoLine);                      // 記事: 「この記事をサイトに掲載した日」の行の続き
      } else {
        var hitoLast = document.querySelectorAll(".jk-footnotes ol, .content-block .source-link");
        if (hitoLast.length) {                                // 自由研究・読書: 出典の一覧のすぐ下
          hitoLine.className += " hito-line--row";
          hitoLast[hitoLast.length - 1].parentNode.appendChild(hitoLine);
        }
      }
    }
  }

  // ── 読者の声(記事のページだけ。2026-10-18) ──────────────
  // assets/js/koe-data.js に、この記事への声があれば、フッターのすぐ上に3件まで出す。
  // 声が1件も無い記事には何も出さない(空の箱を見せない)。一覧は koe/ のページ。
  if (variant === "article") {
    var here = (location.pathname.match(/[^\/]+\/[^\/]+\.html$/) || [""])[0];
    var koePrefix = headerEl ? headerEl.getAttribute("data-prefix") || "" : "";
    var koeScript = document.createElement("script");
    koeScript.src = koePrefix + "assets/js/koe-data.js";
    koeScript.onload = function () {
      var all = (typeof OZU_KOE !== "undefined" && OZU_KOE) || [];
      var mine = all.filter(function (k) { return here && k.page === here; }).slice(0, 3);
      var footer = document.querySelector(".site-footer");
      if (!mine.length || !footer) return;
      var esc = function (s) {
        return String(s || "").replace(/[&<>"]/g, function (c) {
          return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
        });
      };
      var box = document.createElement("section");
      box.className = "koe-box";
      box.innerHTML =
        '<div class="wrap"><h2>この記事に届いた声</h2><ul>' +
        mine.map(function (k) {
          var m = /^(\d{4})-(\d{2})$/.exec(k.month || "");
          return "<li><blockquote>" + esc(k.text) + "</blockquote>" +
            (m ? "<p>" + m[1] + "年" + Number(m[2]) + "月に届いた声</p>" : "") + "</li>";
        }).join("") +
        '</ul><p class="koe-box-more"><a href="' + koePrefix + 'koe/">ほかの記事に届いた声</a> ・ ' +
        '<a href="#" class="koe-box-send">声を送る</a></p></div>';
      footer.parentNode.insertBefore(box, footer);
      // main.js は読み込んだときに [data-modal-open] へ印を付けるので、あとから足したこのリンクには付かない。
      // フッターの「お問い合わせ」を押したのと同じにする
      box.querySelector(".koe-box-send").addEventListener("click", function (e) {
        e.preventDefault();
        var opener = footer.querySelector("[data-modal-open]");
        if (opener) opener.click();
      });
    };
    document.body.appendChild(koeScript);
  }

  // ── こども向けのやさしい版への入口(2026-12-22) ──────────────
  // もとの記事の終わり(フッターのすぐ上)に出す。やさしい版を足したら、ここに1行足す
  var KIDS_YASASHII = {
    "eachnews/hijikawa-nagare.html": ["kids/yomu/hijikawa.html", "肱川は、どこからどこまで?"],
    "eachnews/ozu-jo-nihonichi.html": ["kids/yomu/ozujo.html", "大洲城の天守は、日本一高い?"],
    "eachnews/ozu-imotaki-makete.html": ["kids/yomu/imotaki.html", "いもたきは、大洲から広がった"],
    "jiyu-kenkyu/jinko-47nen-graph.html": ["kids/yomu/jinko.html", "大洲の人口は、どうかわってきた?"],
    "eachnews/ozu-kyushoku-jimoto.html": ["kids/yomu/kyushoku.html", "給食の野菜は、どこでとれたもの?"],
    "eachnews/gomi-dashi-7bunbetsu.html": ["kids/yomu/gomi.html", "大洲のごみは、7つに分けて出す"],
    "eachnews/nagahama-akabashi.html": ["kids/yomu/akabashi.html", "長浜の赤橋は、日本一古い「動く橋」"],
    "eachnews/hijikawa-okami-kaseki.html": ["kids/yomu/okami.html", "肱川町から、むかしのオオカミの化石が出た"],
    "eachnews/ozu-chosen-sakumotsu.html": ["kids/yomu/sakumotsu.html", "大洲市は、どんな作物を試してきたの?"],
    "eachnews/ozu-ben.html": ["kids/yomu/hanashikata.html", "大洲では、「雨」と「飴」が同じ音"],
    "eachnews/ozu-kuri-ikura-doko.html": ["kids/yomu/kuri.html", "大洲の果物の畑で、いちばん広いのは栗"],
    "eachnews/ozu-toshokan-kashidashi.html": ["kids/yomu/toshokan.html", "大洲の図書館では、1年に何冊借りられている?"],
    "eachnews/hijikawa-osanshouo-kaseki.html": ["kids/yomu/osanshouo.html", "大洲から、オオサンショウウオの化石が出た"],
    "eachnews/tomisuyama-tsutsuji.html": ["kids/yomu/tsutsuji.html", "冨士山のツツジが、ほとんど咲かなかった年"],
    "eachnews/ozu-hoshizora.html": ["kids/yomu/hoshizora.html", "大洲の夜空は、どのくらい暗い?"],
    "eachnews/hijikawa-arashi-shohyo.html": ["kids/yomu/arashi.html", "肱川あらしは、どうして起きる?"],
    "eachnews/natsu-kion-20nen.html": ["kids/yomu/natsu.html", "大洲の夏は、ほんとうに暑くなった?"],
    "eachnews/hijikawabashi-chobo-hiroba.html": ["kids/yomu/hijikawabashi.html", "肱川橋の中から、100年前のレンガが出てきた"],
    "eachnews/ozu-furui-mise.html": ["kids/yomu/furuimise.html", "大洲でいちばん古いお店は、どこ?"],
    "jiyu-kenkyu/ozu-kyuson-mei.html": ["kids/yomu/kyuson.html", "久米小学校はあるのに、「久米」という住所はない?"],
    "eachnews/ozu-okashi-shigure.html": ["kids/yomu/shigure.html", "大洲のお菓子「志ぐれ」は、江戸で生まれた?"],
    "eachnews/yosan-noka.html": ["kids/yomu/yosan.html", "大洲は、カイコを育てるまちだった"],
    "eachnews/ozu-kisha-densha.html": ["kids/yomu/kisha.html", "大洲を走るのは、電車? 汽車?"],
    "eachnews/ozu-mizubusoku-shinso.html": ["kids/yomu/mizu.html", "雨がふらないと、水道の水は止まる?"],
    "jiyu-kenkyu/hijikawa-474-shisen.html": ["kids/yomu/shisen.html", "肱川には、流れこむ川が474本もある"],
    "eachnews/ozu-jo-matsu-hinoki.html": ["kids/yomu/hinoki.html", "大洲城の天守は、どんな木でできている?"],
    "eachnews/ozu-jo-kawara-kimei.html": ["kids/yomu/kawara.html", "大洲城の屋根には、名前を書いた瓦がある"],
    "eachnews/shisho-kamon.html": ["kids/yomu/shisho.html", "大洲市のマークは、お殿様の家紋から"],
    "eachnews/ozu-mugimiso-shoyu.html": ["kids/yomu/mugimiso.html", "愛媛のみそは、どうしてあまいの?"],
    "eachnews/ozu-character-ichiran.html": ["kids/yomu/kyara.html", "大洲には、どんなキャラクターがいる?"],
    "eachnews/ozu-toori-namae.html": ["kids/yomu/michi.html", "大洲の道の名前は、どうやってついた?"],
    "eachnews/ozu-shinrin-kankyozei-tsukue.html": ["kids/yomu/tsukue.html", "学校の木の机は、どんなお金でできた?"],
    "eachnews/ozu-denki-sanchi.html": ["kids/yomu/denki.html", "大洲は、使うより多くの電気を送り出している"],
    "eachnews/ozu-yasai-oroshi.html": ["kids/yomu/yasai.html", "大洲のきゅうりとトマトは、どこへ行く?"],
    "eachnews/ozu-haze-no-hosomichi.html": ["kids/yomu/haze.html", "大洲に、ハゼの木を植える「ハゼの細道」"],
    "eachnews/ozu-kodomo-gikai.html": ["kids/yomu/gikai.html", "大洲の「子ども議会」は、いつ開かれた?"],
    "eachnews/kokuritsu-seishonen-ozu.html": ["kids/yomu/seishonen.html", "大洲には、国の「青少年交流の家」がある"],
    "eachnews/chugakko-kyushoku-muryoka.html": ["kids/yomu/kyushokuhi.html", "大洲の給食費が、無料になった"],
    "eachnews/ehime-gomibukuro-20.html": ["kids/yomu/gomibukuro.html", "大洲のごみ袋は、なぜお金がかかる?"],
    "eachnews/ozu-recycle-ritsu.html": ["kids/yomu/recycle.html", "大洲のリサイクル率は、なぜ低い?"],
    "eachnews/gururin-ozu-bus-guide.html": ["kids/yomu/gururin.html", "循環バス「ぐるりんおおず」に乗ってみよう"],
    "eachnews/ozu-jitensha-michi.html": ["kids/yomu/jitensha.html", "大洲には、自転車だけの道がある?"],
    "eachnews/taiikukan-kucho.html": ["kids/yomu/taiikukan.html", "学校の体育館に、エアコンはある?"],
    "eachnews/ozu-shimin-no-uta.html": ["kids/yomu/shiminnouta.html", "「大洲市民の歌」に出てくる地名は?"],
    "eachnews/ozu-menma-takenoko.html": ["kids/yomu/menma.html", "大洲のタケノコが、メンマになった"],
    "eachnews/ozu-buta-sanshutsu.html": ["kids/yomu/buta.html", "大洲の農業で、いちばんお金になるのは豚"],
    "eachnews/ozu-kanko-visitor-ranking.html": ["kids/yomu/kanko.html", "大洲で、いちばん人が来る観光の場所は?"],
    "eachnews/juden-denchi-dashikata.html": ["kids/yomu/juden.html", "モバイルバッテリーは、何ごみ?"],
    "eachnews/bukatsu-chiiki-ido.html": ["kids/yomu/bukatsu.html", "中学校の部活が、学校の外へ出ていく"],
    "eachnews/mosho-alert.html": ["kids/yomu/shelter.html", "暑い日に、すずめる場所「クーリングシェルター」"],
    "eachnews/shikoku-shinkansen-53nen.html": ["kids/yomu/shinkansen.html", "四国に、新幹線は来る?"],
    "eachnews/bosai-song.html": ["kids/yomu/bosai.html", "大洲の防災ソング「ひなんもちだしひんマーチ」"],
    "jiyu-kenkyu/hijikawa-bod.html": ["kids/yomu/yogore.html", "肱川の水は、どのくらいきれい?"],
    "eachnews/ozu-jinden-ryu.html": ["kids/yomu/oyogi.html", "肱川で生まれた泳ぎ方が、いまも残っている"],
    "eachnews/ozu-keikan-iro.html": ["kids/yomu/yaneiro.html", "大洲の古い町なみでは、屋根の色が決まっている"],
    "jiyu-kenkyu/ozu-garyu-garyo.html": ["kids/yomu/garyu.html", "臥龍山荘の「龍」は、「りゅう」? 「りょう」?"],
    "jiyu-kenkyu/ozu-niiya-no-ya.html": ["kids/yomu/niiya.html", "新谷は、どうして「にいや」と読むの?"],
    "jiyu-kenkyu/ozu-koho-hiragana.html": ["kids/yomu/koho.html", "「広報おおず」は、どうしてひらがなで書くの?"],
    "eachnews/iyo-ozu-romaji.html": ["kids/yomu/romaji.html", "「大洲」をローマ字で書くと、どうなる?"],
    "eachnews/ozu-onaji-namae.html": ["kids/yomu/nigori.html", "「大洲」は、どうして「おおす」じゃないの?"],
    "jiyu-kenkyu/ozu-gikai-katakana.html": ["kids/yomu/katakana.html", "カタカナのことばは、20年でどのくらいふえた?"],
    "eachnews/ozu-bizplan-gp.html": ["kids/yomu/kurage.html", "長浜高校の発見から、クラゲよけのクリームができた"],
    "eachnews/kashidani-tanada-owner.html": ["kids/yomu/tanada.html", "長浜の山の上に、257枚の田んぼがある"],
    "jiyu-kenkyu/hijikawa-mukashi-uchiko.html": ["kids/yomu/nagare.html", "肱川は、むかし内子を通っていた?"],
    "jiyu-kenkyu/ozu-hoi-jishaku.html": ["kids/yomu/jishaku.html", "大洲の城下町の道は、どうして少しかたむいている?"],
    "jiyu-kenkyu/ozu-gikai-oideru.html": ["kids/yomu/oideru.html", "「駅長さん、おいでる?」の「おいでる」って、どんな意味?"],
    "jiyu-kenkyu/ozu-gikai-kasho.html": ["kids/yomu/kasho.html", "「3カ所」と「3か所」、どっちで書く?"],
    "eachnews/iyo-ozu-eki-3000nin.html": ["kids/yomu/erebeta.html", "伊予大洲駅に、エレベーターがないのはなぜ?"],
    "jiyu-kenkyu/jinko-suikei-592nin.html": ["kids/yomu/suikei.html", "5年後の人口は、どうやって計算する?"],
    "jiyu-kenkyu/ozu-anketo-kaishuritsu.html": ["kids/yomu/anketo.html", "アンケートは、答えのえらび方で数字がかわる?"]
  };
  var kidsHere = (location.pathname.match(/[^\/]+\/[^\/]+\.html$/) || [""])[0];
  var kidsTo = KIDS_YASASHII[kidsHere];
  var kidsFooter = document.querySelector(".site-footer");
  if (kidsTo && kidsFooter) {
    var kp = headerEl ? headerEl.getAttribute("data-prefix") || "" : "";
    var kbox = document.createElement("section");
    kbox.className = "kids-yasashii";
    kbox.innerHTML =
      '<div class="wrap"><a href="' + kp + kidsTo[0] + '">' +
      '<img src="' + kp + 'assets/img/kids/ayu-yorokobu.svg" alt="" width="84" height="48">' +
      "<span><b>この記事には、小学生・中学生向けのやさしい版があります</b>" +
      "「" + kidsTo[1] + "」(こども大洲。漢字にふりがなつき)</span></a></div>";
    kidsFooter.parentNode.insertBefore(kbox, kidsFooter);
  }

  // ── 累計訪問数(トップページのフッターだけ) ──────────────
  // GoatCounterの公式カウンターAPIで、サイト全体の累計訪問数を取って表示する。
  // GoatCounter側の設定「Allow adding visitor counts on your website」がONのときだけ動く。
  // 設定がOFF・広告ブロッカー・通信失敗のときは、行ごと隠れたままにする(何も壊れない)。
  // 数字は最大4時間キャッシュされるので、リアルタイムではない。
  var statsEl = document.getElementById("footer-stats");
  if (statsEl && window.fetch) {
    fetch("https://ozulifememo.goatcounter.com/counter/TOTAL.json")
      .then(function (res) {
        if (!res.ok) throw new Error("counter unavailable");
        return res.json();
      })
      .then(function (data) {
        var n = String(data.count || "").trim();
        if (!n || n === "0") return;
        // GoatCounterは桁区切りに細いスペースを使うので、コンマに直す
        n = n.replace(/[\s  ]+/g, ",");
        statsEl.textContent = "これまでの訪問: のべ" + n + "回(2026年8月からの累計)";
        statsEl.hidden = false;
      })
      .catch(function () {});
  }
})();
