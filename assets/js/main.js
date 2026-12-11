/* 記事の題を、できるだけ横1行に収める(2026-09-12)
 *
 * ねらい: 題は1行・横1列が理想。字を小さくしてでも1行に収める。
 *
 * CSSだけでは行数を測れないので、ここで実際に測って字を詰める。
 * 本物のChromeで記事259本を測った結果(画面幅1280px・書体の読み込み後):
 *   何もしていなかったとき  1行  67本(26%)
 *   いま                    1行 219本(84%) / 2行 41本 / 3行以上 0本
 * 下限を21pxにしたのは、本文が16pxで、これ以上下げると題が本文と見分けにくく
 * なるため。残る41本は題そのものが長いので、収めるには題を短くするしかない
 * (公開済みの題を変えるのは、別の判断が要る)。
 *
 * 測るときの注意。**書体の読み込みを待ってから測ること。**
 * DOMContentLoadedの時点では代替フォントで組まれていて字幅が違う。
 * 待たずに測ると数字がずれるうえ、この処理自身も早く止まって2行のまま残る
 * (2026-09-12に実際そうなった。だから下で document.fonts.ready を待っている)。
 *
 * スマホ(幅700px未満)では詰めない。34字を1行に入れると11pxほどになり読めない。
 * 狭い画面では2〜3行で構わない。
 *
 * (2026-11-23 に直した)「スクリプトは </body> の直前にあるので、最初の描画より前に走る」と
 * 思っていたが、遅い回線では先に描かれてから走る。それで題の行の数が変わり、下がずれていた。
 * いまは PC の題を CSS で最初から1行にしておき、ここでは字の大きさだけを変える(下の fit)。
 *
 * 2026-10-09: 題が2文以上あるときは、1つ目の文を大きい1行に、残りを小さい副題に
 * 分けて見せる(.h1-main と .h1-sub)。題の字は変えない。見せ方だけ。
 * HTMLの h1 は1つのままなので、検索や読み上げには、今までどおり1つの題として届く。
 * 1行に収める処理は、分けたあとの「1つ目の文」にかける。
 * 自由研究の題(.jk-hero h1)は、CSSの字の大きさに !important が付いていて、
 * これまで字を詰める処理が効いていなかった。important を付けて書くように直した。
 * 下限は21pxから20pxに下げた(21pxでは、1文で39字の題が1本だけ2行に残った)。
 * 測った結果(画面幅1440px・377ページ): 前は2行が60本 → いまは全部1行。副題も全部1行。 */
(function () {
  var FLOOR = 20, MIN_WIDTH = 700;
  var h = document.querySelector(".article-page h1, .jk-hero h1");
  if (!h) return;

  // 1つ目の文の終わり(。？！)で、題を2つに分ける。あとに字が残らないときは分けない。
  function split() {
    if (h.querySelector(".h1-main")) return;
    var walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    var node, pos = -1;
    while ((node = walker.nextNode())) {
      pos = node.nodeValue.search(/[。？?！!]/);
      if (pos >= 0) break;
    }
    if (!node || pos < 0) return;
    var r = document.createRange();
    r.setStart(node, pos + 1);
    r.setEnd(h, h.childNodes.length);
    if (!r.toString().replace(/[\s　]/g, "")) return;
    var sub = document.createElement("span");
    sub.className = "h1-sub";
    sub.appendChild(r.extractContents());
    var first = sub.firstChild;
    if (first && first.nodeType === 3) first.nodeValue = first.nodeValue.replace(/^[\s　]+/, "");
    var main = document.createElement("span");
    main.className = "h1-main";
    while (h.firstChild) main.appendChild(h.firstChild);
    h.appendChild(main);
    h.appendChild(sub);
  }
  split();
  var target = h.querySelector(".h1-main") || h;

  // 2026-11-23: PC(幅700px以上)では、題は CSS で最初から1行(折り返さない)にしてある。
  // 前は「2行で描いてから、ここで1行に縮める」だったので、遅い回線では先に2行で描かれ、
  // 縮んだときに下の本文が40pxほど上へずれた(読みこみ中のずれ CLS。PCで0.4前後)。
  // いまは行の数ではなく「はみ出しているか」を見て縮める。高さは1行のまま変わらない。
  // 下限まで縮めても入らない題だけ、.h1-wrap を付けて折り返しを許す(前と同じ見た目)。
  // 題を2つに分ける(.h1-main/.h1-sub)のも、tools/kiji_atama.py が HTML に書いておく。
  // 上の split() は、まだ書いていないページのための逃げ道。
  function over() {
    return target.scrollWidth > target.clientWidth + 1;
  }
  function fit() {
    target.style.removeProperty("font-size");
    target.classList.remove("h1-wrap");
    if (window.innerWidth < MIN_WIDTH) return;
    var fs = parseFloat(getComputedStyle(target).fontSize);
    while (fs > FLOOR && over()) {
      fs -= 0.5;
      target.style.setProperty("font-size", fs + "px", "important");
    }
    if (over()) target.classList.add("h1-wrap");
  }
  fit();
  // 書体が届く前は代替フォントで組まれていて字幅が違う。そのままだと
  // 「収まった」と判断して途中で止まり、書体が来た瞬間に2行へ戻る。
  // 届いたらもう一度合わせる。
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(fit).catch(function () {});
  }
  var t;
  window.addEventListener("resize", function () {
    clearTimeout(t);
    t = setTimeout(fit, 150);
  });
})();

document.addEventListener("DOMContentLoaded", () => {
  // Mobile nav toggle
  const navToggle = document.querySelector(".nav-toggle");
  const mainNav = document.querySelector(".main-nav");
  // 開いているかを、読み上げにも伝える(aria-expanded。2026-11-23)。閉じ方はほかに3つあるので、印の変化を見て合わせる
  const syncToggle = () => {
    if (!navToggle || !mainNav) return;
    const open = mainNav.classList.contains("open");
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navToggle.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
  };
  if (navToggle && mainNav) {
    navToggle.addEventListener("click", () => {
      mainNav.classList.toggle("open");
    });
    new MutationObserver(syncToggle).observe(mainNav, { attributes: true, attributeFilter: ["class"] });
  }

  // Nav dropdown (タップ/クリックでも開閉できるように。hoverが効かないタッチ端末向け)
  const dropdowns = document.querySelectorAll(".nav-dropdown");
  dropdowns.forEach((dropdown) => {
    const trigger = dropdown.querySelector(".nav-dropdown-trigger");
    trigger?.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = dropdown.classList.contains("open");
      dropdowns.forEach((d) => d.classList.remove("open"));
      if (!isOpen) dropdown.classList.add("open");
    });
  });
  document.addEventListener("click", () => {
    dropdowns.forEach((d) => d.classList.remove("open"));
  });
  dropdowns.forEach((d) => {
    const t = d.querySelector(".nav-dropdown-trigger");
    if (!t) return;
    new MutationObserver(() => t.setAttribute("aria-expanded", d.classList.contains("open") ? "true" : "false"))
      .observe(d, { attributes: true, attributeFilter: ["class"] });
  });

  // Contact modal
  const modal = document.querySelector("[data-modal]");
  const openers = document.querySelectorAll("[data-modal-open]");
  const closers = document.querySelectorAll("[data-modal-close]");

  // 開いたらキーボードの位置(フォーカス)を窓の中へ移し、閉じたら押したボタンへ戻す(2026-12-12)。
  // 前は窓が開いても位置が後ろのページに残り、Tab を押すと見えない所を進んでいた。
  let modalOpener = null;
  const modalBox = modal?.querySelector(".modal-box");
  if (modal && modalBox) {
    modalBox.setAttribute("role", "dialog");
    modalBox.setAttribute("aria-modal", "true");
    const title = modalBox.querySelector("h2, h3");
    if (title) {
      title.id = title.id || "modal-title";
      modalBox.setAttribute("aria-labelledby", title.id);
    }
    // 窓の外を見ている間に「閉じた」と分かるよう、class が外れたら位置を戻す
    new MutationObserver(() => {
      if (!modal.classList.contains("open") && modalOpener) {
        const back = modalOpener;
        modalOpener = null;
        if (document.contains(back)) back.focus();
      }
    }).observe(modal, { attributes: true, attributeFilter: ["class"] });
    // Tab で窓の外へ出ないよう、最後の次は最初へ、最初の前は最後へ回す
    modal.addEventListener("keydown", (e) => {
      if (e.key !== "Tab" || !modal.classList.contains("open")) return;
      const items = [...modalBox.querySelectorAll("a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])")];
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  openers.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      modalOpener = btn;
      modal?.classList.add("open");
      // スマホのドロワーから開いたとき、後ろに開いたまま残るドロワーを閉じる
      mainNav?.classList.remove("open");
      const close = modal?.querySelector("[data-modal-close]");
      if (close) close.focus();
    });
  });

  closers.forEach((btn) => {
    btn.addEventListener("click", () => modal?.classList.remove("open"));
  });

  modal?.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.remove("open");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      modal?.classList.remove("open");
      mainNav?.classList.remove("open");
    }
  });

  // ドロワーの外側(残り見えている本文)をタップしたら閉じる
  document.addEventListener("click", (e) => {
    if (!mainNav || !mainNav.classList.contains("open")) return;
    if (e.target.closest(".main-nav") || e.target.closest(".nav-toggle")) return;
    mainNav.classList.remove("open");
  });

  // Carousel
  const track = document.querySelector(".carousel-track");
  const prevBtn = document.querySelector("[data-carousel-prev]");
  const nextBtn = document.querySelector("[data-carousel-next]");
  const pauseBtn = document.querySelector("[data-carousel-pause]");

  if (track) {
    // 写真1枚分(gap込み)の幅ぴったりで動かす。scroll-snap-type:x mandatory と
    // 半端な量(clientWidthの割合など)を組み合わせると、ブラウザがスナップ位置に
    // 強制補正するたびに移動量がバラつき、動きがガタつく不具合があったための対応。
    const scrollStep = () => {
      const item = track.querySelector("img");
      if (!item) return track.clientWidth * 0.6;
      const gap = parseFloat(getComputedStyle(track).columnGap || "0") || 0;
      return item.getBoundingClientRect().width + gap;
    };
    let autoplayId = null;
    let isPaused = false;

    const startAutoplay = () => {
      if (autoplayId) return;
      autoplayId = setInterval(() => {
        if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 4) {
          track.scrollTo({ left: 0, behavior: "smooth" });
        } else {
          track.scrollBy({ left: scrollStep(), behavior: "smooth" });
        }
      }, 3500);
    };

    const stopAutoplay = () => {
      clearInterval(autoplayId);
      autoplayId = null;
    };

    startAutoplay();

    prevBtn?.addEventListener("click", () => {
      track.scrollBy({ left: -scrollStep(), behavior: "smooth" });
    });

    nextBtn?.addEventListener("click", () => {
      track.scrollBy({ left: scrollStep(), behavior: "smooth" });
    });

    pauseBtn?.addEventListener("click", () => {
      isPaused = !isPaused;
      pauseBtn.textContent = isPaused ? "▶" : "❚❚";
      if (isPaused) stopAutoplay();
      else startAutoplay();
    });
  }

  // News/Monthly category tab + tag chip + source-type chip filter
  const tabs = document.querySelectorAll(".news-tab");
  const tagChips = document.querySelectorAll("#tag-filter .tag-chip");
  const sourceChips = document.querySelectorAll("#source-filter .tag-chip");
  // 記事一覧は並び替えのたびに作り直されるので、NodeListを最初に1回取ると
  // 古い要素を掴んだままになり絞り込みが効かなくなる。毎回引き直す。
  const ROW_SELECTOR =
    ".news-cards .news-card[data-category], .news-table .news-row[data-category], .monthly-list li[data-category]";
  const getRows = () => document.querySelectorAll(ROW_SELECTOR);
  const monthlyCards = document.querySelectorAll(".monthly-card");

  let activeCategory = "all";
  let activeTag = "all";
  let activeSourceType = "all";

  // ?tag=観光 のようなURLで来たとき、該当のタグチップを自動選択する
  const presetTag = new URLSearchParams(location.search).get("tag");

  function applyNewsFilter() {
    getRows().forEach((row) => {
      const categoryOk = activeCategory === "all" || row.dataset.category === activeCategory;
      const rowTags = (row.dataset.tags || "").split(",").filter(Boolean);
      const tagOk = activeTag === "all" || rowTags.includes(activeTag);
      const sourceOk = activeSourceType === "all" || row.dataset.sourceType === activeSourceType;
      row.style.display = categoryOk && tagOk && sourceOk ? "" : "none";
    });

    monthlyCards.forEach((card) => {
      const items = card.querySelectorAll("li[data-category]");
      if (items.length === 0) return;
      const hasVisible = [...items].some((li) => li.style.display !== "none");
      card.style.display = hasVisible ? "" : "none";
    });
  }

  // 記事一覧ページの並び替えスクリプトから、再描画のあとに呼んでもらう
  window.ozuApplyNewsFilters = applyNewsFilter;

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      activeCategory = tab.dataset.category;
      applyNewsFilter();
    });
  });

  tagChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      tagChips.forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      activeTag = chip.dataset.tag;
      applyNewsFilter();
    });
  });

  if (presetTag) {
    const presetChip = [...tagChips].find((c) => c.dataset.tag === presetTag);
    if (presetChip) presetChip.click();
  }

  // ?cat=shiten のようなURLで来たとき(記事のパンくずの区分から。2026-11-23)、その区分のタブを選ぶ
  const presetCat = new URLSearchParams(location.search).get("cat");
  if (presetCat) {
    const presetTab = [...tabs].find((t) => t.dataset.category === presetCat);
    if (presetTab) presetTab.click();
  }

  sourceChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      sourceChips.forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      activeSourceType = chip.dataset.sourceType;
      applyNewsFilter();
    });
  });

  // ── noteに転載した記事の案内 ───────────────────────
  // 台帳(news-data.js)の note: にURLが入っている記事だけ、出典欄のあとに1行出す。
  // 記事HTMLを1本ずつ手で直さなくてよいように、ここでまとめて面倒を見る。
  // ── 動画は、押してから YouTube を読む(2026-11-23) ────────────
  // 図の道具(tools/zuhyo.py の video)が「再生する」のボタンだけを置く。押したら動画の枠に入れかえて、
  // そのまま再生を始める(押す回数は前と同じ1回)。開いただけで YouTube の部品を読まない。
  document.querySelectorAll(".zu-video-play[data-src]").forEach((btn) => {
    // 読み上げの名前は、見えている「動画を再生する」で始める(2026-12-12)。
    // 声で操作する人は、見えている字を言ってボタンを押すため。名前が字と違うと押せない
    // (ボタンの中の見えている字を全部、名前の頭に入れる。題はそのあと)
    const seen = btn.textContent.replace(/\s+/g, " ").trim();
    const name = btn.getAttribute("aria-label") || "";
    if (seen && name && name.indexOf(seen) !== 0) {
      btn.setAttribute("aria-label", seen + "：" + (btn.dataset.title || name.replace(/を再生する$/, "")));
    }
    btn.addEventListener("click", () => {
      const src = btn.dataset.src;
      const f = document.createElement("iframe");
      f.src = src + (src.indexOf("?") >= 0 ? "&" : "?") + "autoplay=1";
      f.title = btn.dataset.title || "YouTube";
      f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      f.allowFullscreen = true;
      btn.replaceWith(f);
      f.focus();
    });
  });

  (function renderNoteCrosslink() {
    const page = document.querySelector(".article-page[data-slug]");
    if (!page || typeof OZU_NEWS === "undefined") return;
    const item = OZU_NEWS.find((n) => n.slug === page.dataset.slug);
    if (!item || !item.note) return;
    const p = document.createElement("p");
    p.className = "note-crosslink";
    const a = document.createElement("a");
    a.href = item.note;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = "noteにも掲載しています";
    p.append("この記事は ", a, "。");
    const related = page.querySelector(".related-list");
    if (related) related.parentNode.insertBefore(p, related);
    else page.appendChild(p);
  })();

  // ── 表の左上の空いた見出しに、読み上げ用の名前(2026-12-12) ─────────
  // <th></th> は、読み上げでは名前の無い見出しになる(点検の道具 axe で104ページ154か所)。
  // 目には見えない字で「項目」と入れる。記事を1本ずつ直さず、ここでまとめて面倒を見る
  (function emptyTableHeaders() {
    document.querySelectorAll("th").forEach((th) => {
      if (th.textContent.replace(/[\s\u3000]/g, "") || th.querySelector("img[alt]:not([alt=''])") || th.getAttribute("aria-label")) return;
      const s = document.createElement("span");
      s.className = "sr-only";
      s.textContent = "項目";
      th.textContent = "";
      th.appendChild(s);
    });
  })();

  // ── 記事の頭に掲載日、長い記事に目次、出典欄に「いつ確かめたか」(2026-09-23) ──
  // 記事293本は静的なHTMLで、頭には日付が無く、目次も無かった(日付は最下部だけ)。
  // 1本ずつ書き換えるより、台帳(news-data.js)と確認の記録(assets/data/verified.json)から
  // ここで足すほうが、記事を足しても増やし忘れない。
  (function articleExtras() {
    const page = document.querySelector(".article-page[data-slug]");
    if (!page) return;
    const slug = page.dataset.slug;
    const item = typeof OZU_NEWS !== "undefined" ? OZU_NEWS.find((n) => n.slug === slug) : null;

    // 掲載日を、カテゴリ・出典・読了時間の行の先頭に
    const meta = page.querySelector(".article-date");
    if (meta && item && item.date && !meta.querySelector(".article-pubdate")) {
      const s = document.createElement("span");
      s.className = "article-pubdate";
      s.textContent = item.date.replace(/-/g, "/") + " 掲載";
      meta.prepend(s, " ・ ");
    }

    // 目次。本文の見出し(h2)が4つ以上ある記事だけ。出典欄と関連記事の見出しは数えない
    const heads = [...page.querySelectorAll("h2")].filter(
      (h) => !h.closest(".source-box") && !h.closest(".related-list") && !/同じテーマの記事|出典・参考/.test(h.textContent)
    );
    const summary = page.querySelector(".article-summary");
    if (heads.length >= 4 && summary && !page.querySelector(".article-toc")) {
      const details = document.createElement("details");
      details.className = "article-toc";
      const sum = document.createElement("summary");
      sum.textContent = "目次（" + heads.length + "項目）";
      const ol = document.createElement("ol");
      heads.forEach((h, i) => {
        if (!h.id) h.id = "sec-" + (i + 1);
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = "#" + h.id;
        a.textContent = h.textContent.trim();
        li.appendChild(a);
        ol.appendChild(li);
      });
      details.append(sum, ol);
      // 要点の箱のすぐ下に出典の1行(.article-srcline。2026-11-23 に頭の行から移した)があれば、その下に置く
      const after = summary.nextElementSibling && summary.nextElementSibling.classList.contains("article-srcline")
        ? summary.nextElementSibling : summary;
      after.insertAdjacentElement("afterend", details);
    }

    // いつ確かめたか。点検台帳から書き出した日付だけを読む(台帳そのものは公開していない)
    const posted = page.querySelector(".source-box-posted");
    const header = document.querySelector("[data-site-header]");
    const prefix = header ? header.dataset.prefix || "" : "../";
    if (posted && window.fetch) {
      fetch(prefix + "assets/data/verified.json")
        .then((r) => (r.ok ? r.json() : null))
        .then((v) => {
          const rec = v && v[slug];
          if (!rec) return;
          const parts = [];
          if (rec.human) parts.push(rec.human.replace(/-/g, "/") + " に出典を読んで裏取り");
          if (rec.numbers) parts.push(rec.numbers.replace(/-/g, "/") + " に数字と出典を機械で照合");
          if (rec.machine) parts.push(rec.machine.replace(/-/g, "/") + " に機械点検");
          if (!parts.length) return;
          const p = document.createElement("p");
          p.className = "source-box-verified";
          const a = document.createElement("a");
          a.href = prefix + "teisei/";
          a.textContent = "直した記録";
          p.append("この記事の確認: " + parts.join("、") + "。（", a, "）");
          posted.insertAdjacentElement("afterend", p);
        })
        .catch(() => {});
    }
  })();

  // ── 長い記事の右下に「目次」「上へ」(2026-11-23) ─────────────────
  // 目次は今の畳む形(details)のまま。「目次」を押すと、目次を開いてそこへ戻る。
  // 目次の無いページでも、画面4つ分より長ければ「上へ」だけ出す。
  // 位置は画面に貼りつける(position: fixed)ので、下の本文はずれない。
  (function floatNav() {
    const toc = document.querySelector(".article-toc, .jk-toc");
    const long = () => document.documentElement.scrollHeight > window.innerHeight * 4;
    if (!toc && !long()) return;
    const box = document.createElement("div");
    box.className = "float-nav";
    box.hidden = true;
    if (toc) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "float-nav-btn";
      b.textContent = "目次";
      b.addEventListener("click", () => {
        if (toc.tagName === "DETAILS") toc.open = true;
        toc.scrollIntoView({ behavior: "smooth", block: "start" });
        const first = toc.querySelector("summary, a");
        if (first) first.focus({ preventScroll: true });
      });
      box.appendChild(b);
    }
    const up = document.createElement("button");
    up.type = "button";
    up.className = "float-nav-btn";
    up.textContent = "上へ";
    up.setAttribute("aria-label", "ページのいちばん上へ");
    up.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
      const skip = document.querySelector(".skip-link");
      if (skip) skip.focus({ preventScroll: true });
    });
    box.appendChild(up);
    document.body.appendChild(box);
    // 目次(無ければ画面1つ分)より下まで読んだら出す
    let ticking = false;
    const check = () => {
      ticking = false;
      const line = toc ? toc.getBoundingClientRect().bottom : window.innerHeight - window.scrollY;
      box.hidden = !(line < 0 && long());
    };
    window.addEventListener("scroll", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(check); }
    }, { passive: true });
    check();
  })();

  // ── はみ出してスクロールする箱を、キーボードでも動かせるようにする(2026-12-12) ─────────
  // 表・図・コードの箱は、マウスやタッチなら動かせるが、キーボードでは中へ入れなかった(点検の道具 axe で134ページ)。
  // いま本当にはみ出している箱だけ、Tab で止まれるようにする(止まったら矢印キーで動かせる)。
  // 名前は「表3(横に動かせます)」のように番号をつけて、ページの中で1つずつ違う名前にする。
  // 記事を1本ずつ直さず、ここでまとめて面倒を見る
  (function scrollBoxesForEveryone() {
    const top = document.querySelector("main") || document.body;
    const FOCUSABLE = "a[href], button, input, select, textarea, iframe, [tabindex]:not([tabindex='-1'])";
    const scrolls = (v) => v === "auto" || v === "scroll";
    const kindOf = (box) => (box.querySelector("table") ? "表" : box.matches("pre, code, .jk-code") || box.querySelector("pre, code") ? "コード" : "図");
    const textOf = (box) => {
      const c = box.querySelector("caption, figcaption") || (box.closest("figure") && box.closest("figure").querySelector("figcaption"));
      return c ? c.textContent.replace(/\s+/g, " ").trim().slice(0, 50) : "";
    };
    const update = () => {
      const count = {};
      top.querySelectorAll("*").forEach((el) => {
        if (el.dataset.scrollFocus === undefined && el.hasAttribute("tabindex")) return;
        const st = getComputedStyle(el);
        const x = scrolls(st.overflowX) && el.scrollWidth > el.clientWidth + 1;
        const y = scrolls(st.overflowY) && el.scrollHeight > el.clientHeight + 1;
        const needs = (x || y) && !el.querySelector(FOCUSABLE);
        if (needs) {
          const kind = kindOf(el);
          count[kind] = (count[kind] || 0) + 1;
          const text = textOf(el);
          el.setAttribute("tabindex", "0");
          // <figure> は、もともと「図」の役割を持っていて、region にはできない(名前だけ付ける)
          if (el.tagName !== "FIGURE") el.setAttribute("role", "region");
          el.setAttribute("aria-label", kind + count[kind] + (text ? "「" + text + "」" : "") + (x ? "(横に動かせます)" : "(縦に動かせます)"));
          el.dataset.scrollFocus = "1";
        } else if (el.dataset.scrollFocus !== undefined) {
          el.removeAttribute("tabindex");
          el.removeAttribute("role");
          el.removeAttribute("aria-label");
          delete el.dataset.scrollFocus;
        }
      });
    };
    update();
    let timer = 0;
    window.addEventListener("resize", () => {
      clearTimeout(timer);
      timer = setTimeout(update, 200);
    });
  })();
});
