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
  // 自由研究の目次(.jk-toc)を、記事の目次と同じ「畳んだ形」(<details>)に作りかえる(2026-12-24)。
  // 開いたままだと、目次だけでスマホの画面1つ分近くあり、本文の始まりが3画面目になっていた。
  // 作りかえるまでのあいだは、style.css の @media (scripting: enabled) が同じ高さの畳んだ形で見せている
  const jkToc = document.querySelector("div.jk-toc");
  const jkTocList = jkToc && jkToc.querySelector(":scope > ol");
  if (jkTocList) {
    const jkTocHead = jkToc.querySelector(":scope > h2");
    const jkTocFold = document.createElement("details");
    jkTocFold.className = "article-toc";
    const jkTocSum = document.createElement("summary");
    jkTocSum.textContent = (jkTocHead ? jkTocHead.textContent.trim() : "目次") + "（" + jkTocList.children.length + "項目）";
    jkTocFold.append(jkTocSum, jkTocList);
    jkToc.replaceWith(jkTocFold);
  }

  // Mobile nav toggle
  const navToggle = document.querySelector(".nav-toggle");
  const mainNav = document.querySelector(".main-nav");
  // 開いているかを、読み上げにも伝える(aria-expanded。2026-11-23)。閉じ方はほかに3つあるので、印の変化を見て合わせる
  const syncToggle = () => {
    if (!navToggle || !mainNav) return;
    const open = mainNav.classList.contains("open");
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navToggle.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
    // 開いている間は、ボタンの字も「とじる」にする(印は CSS が × にする)。スマホとタブレットでは開いたメニューが
    // 画面いっぱいになり、閉じるのはこのボタンだけなのに、字も印も開く前と同じで、閉じ方が見えなかった(2026-12-24)
    const label = navToggle.querySelector(".nav-icon-label");
    if (label) label.textContent = open ? "とじる" : "メニュー";
  };
  if (navToggle && mainNav) {
    navToggle.addEventListener("click", (e) => {
      const willOpen = !mainNav.classList.contains("open");
      mainNav.classList.toggle("open");
      // キーボード(Enter・スペース)で開いたときは、メニューの1つ目へ移る。
      // ≡ はメニューより後ろにあるので、そのまま Tab を押すと、開いたメニューを飛ばして本文へ進んでいた(2026-12-23)
      if (willOpen && e.detail === 0) {
        const first = mainNav.querySelector("a[href], button");
        if (first) first.focus();
      }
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
  // 開いているかは、見えているかで読み上げに伝える(フォーカス・マウスを乗せる・押す、のどれで開いても合うように。2026-12-23)。
  // Esc で閉じる(マウスやフォーカスが離れるまで閉じたまま。WCAG 1.4.13)
  dropdowns.forEach((d) => {
    const t = d.querySelector(".nav-dropdown-trigger");
    const menu = d.querySelector(".nav-dropdown-menu");
    if (!t || !menu) return;
    const sync = () => requestAnimationFrame(() =>
      t.setAttribute("aria-expanded", getComputedStyle(menu).display !== "none" ? "true" : "false"));
    new MutationObserver(sync).observe(d, { attributes: true, attributeFilter: ["class"] });
    d.addEventListener("focusin", sync);
    d.addEventListener("focusout", (e) => {
      if (!d.contains(e.relatedTarget)) d.classList.remove("is-dismissed");
      sync();
    });
    d.addEventListener("mouseenter", () => {
      d.classList.remove("is-dismissed");
      sync();
    });
    d.addEventListener("mouseleave", () => {
      if (!d.contains(document.activeElement)) d.classList.remove("is-dismissed");
      sync();
    });
    t.addEventListener("click", () => d.classList.remove("is-dismissed"));
    sync();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    dropdowns.forEach((d) => {
      const t = d.querySelector(".nav-dropdown-trigger");
      const menu = d.querySelector(".nav-dropdown-menu");
      if (!t || !menu || getComputedStyle(menu).display === "none") return;
      d.classList.remove("open");
      d.classList.add("is-dismissed");
      if (menu.contains(document.activeElement)) t.focus();
    });
  });

  // Contact modal
  const modal = document.querySelector("[data-modal]");
  const openers = document.querySelectorAll("[data-modal-open]");
  const closers = document.querySelectorAll("[data-modal-close]");

  // 窓を開いたら、フォーカスを窓の中(閉じるボタン)へ移し、閉じたら開いたボタンへ戻す。
  // 今までは開いてもフォーカスが後ろのページに残り、Tab で窓の後ろ(見えない所)を進んでいた(2026-12-23)
  let modalOpener = null;
  const modalFocusables = () =>
    modal ? [...modal.querySelectorAll("a[href], button")].filter((el) => el.getClientRects().length) : [];
  const openModal = (btn) => {
    const active = document.activeElement;
    modalOpener = active && active !== document.body ? active : btn;
    modal?.classList.add("open");
    // スマホのドロワーから開いたとき、後ろに開いたまま残るドロワーを閉じる
    mainNav?.classList.remove("open");
    const first = modal?.querySelector("[data-modal-close]");
    if (first) first.focus();
  };
  const closeModal = () => {
    if (!modal || !modal.classList.contains("open")) return;
    modal.classList.remove("open");
    const back = modalOpener;
    modalOpener = null;
    if (back && document.contains(back)) back.focus();
    // 開いたボタンが閉じたドロワーの中で、戻れなかったときは ≡ へ
    if (back && document.activeElement !== back && navToggle) navToggle.focus();
  };

  openers.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      openModal(btn);
    });
  });

  closers.forEach((btn) => {
    btn.addEventListener("click", closeModal);
  });

  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  // 窓が開いている間は、Tab で窓の中だけを回る
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !modal || !modal.classList.contains("open")) return;
    const items = modalFocusables();
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (!modal.contains(document.activeElement)) {
      e.preventDefault();
      first.focus();
    } else if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal();
      // メニューの中にいて閉じたら、≡ へ戻る(閉じたメニューの中にフォーカスが残って消えないように)
      if (mainNav?.classList.contains("open") && mainNav.contains(document.activeElement)) navToggle?.focus();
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
  const timeChips = document.querySelectorAll("#time-filter .tag-chip");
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
  let activeTime = "all";

  // 読む時間(2026-12-25)。分の数は assets/js/yomu-jikan.js(記事の頭の「約◯分で読める」の写し)
  const timeOk = (row) => {
    if (activeTime === "all" || typeof OZU_YOMU === "undefined") return true;
    const a = row.querySelector("a[href*='eachnews/']");
    const min = a && OZU_YOMU[a.getAttribute("href").split("/").pop().replace(".html", "")];
    if (!min) return false;
    return activeTime === "short" ? min <= 7 : activeTime === "mid" ? min >= 8 && min <= 12 : min >= 13;
  };

  // ?tag=観光 のようなURLで来たとき、該当のタグチップを自動選択する
  const presetTag = new URLSearchParams(location.search).get("tag");

  // テーマ・情報源で絞っているときは、一覧の上に1行で出す。その2つの札は「並び替え・絞り込み」に
  // 畳んであり、記事の終わりの「もっと見る」(?tag=)から来た人には、絞られていることが見えなかった(2026-12-23)
  //   ?tag= で来たときは、一覧のページが先に同じ1行を置いている(ずれないように)ので、それを使う
  const newsMain = document.querySelector(".news-main");
  let filterNote = newsMain ? newsMain.querySelector(".news-filter-now") : null;
  if (!filterNote && newsMain && tagChips.length) {
    filterNote = document.createElement("p");
    filterNote.className = "news-filter-now";
    filterNote.hidden = true;
    newsMain.insertBefore(filterNote, newsMain.firstChild);
  }

  function updateFilterNote() {
    if (!filterNote) return;
    const parts = [];
    if (activeTag !== "all") parts.push("テーマ「" + activeTag + "」");
    if (activeSourceType !== "all") parts.push("情報源「" + activeSourceType + "」");
    const timeNow = [...timeChips].find((c) => c.dataset.time === activeTime);
    if (activeTime !== "all" && timeNow) parts.push("読む時間「" + timeNow.textContent + "」");
    if (!parts.length) {
      filterNote.hidden = true;
      return;
    }
    const n = [...getRows()].filter((r) => r.style.display !== "none").length;
    const label = document.createElement("span");
    label.textContent = parts.join("・") + "で絞り込み中(" + n + "本)";
    const reset = document.createElement("button");
    reset.type = "button";
    reset.textContent = "すべての記事を見る";
    reset.addEventListener("click", () => {
      const t = [...tagChips].find((c) => c.dataset.tag === "all");
      const s = [...sourceChips].find((c) => c.dataset.sourceType === "all");
      if (t) t.click();
      if (s) s.click();
      if (timeChips[0]) timeChips[0].click();
      const q = new URLSearchParams(location.search);
      q.delete("tag");
      history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash);
    });
    filterNote.replaceChildren(label, reset);
    filterNote.hidden = false;
  }

  function applyNewsFilter() {
    getRows().forEach((row) => {
      const categoryOk = activeCategory === "all" || row.dataset.category === activeCategory;
      const rowTags = (row.dataset.tags || "").split(",").filter(Boolean);
      const tagOk = activeTag === "all" || rowTags.includes(activeTag);
      const sourceOk = activeSourceType === "all" || row.dataset.sourceType === activeSourceType;
      row.style.display = categoryOk && tagOk && sourceOk && timeOk(row) ? "" : "none";
    });
    updateFilterNote();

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

  timeChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      timeChips.forEach((c) => {
        c.classList.toggle("active", c === chip);
        c.setAttribute("aria-pressed", String(c === chip));
      });
      activeTime = chip.dataset.time;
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

  // ── 年ちがいのストリートビューは、押してから Google を読む(2026-12-27) ──
  // 図の道具(tools/zuhyo.py の svpair)がボタンだけを置く。1つ押すと、同じ図の枠を全部入れかえる。
  document.querySelectorAll(".zu-sv-grid").forEach((grid) => {
    grid.addEventListener("click", (e) => {
      if (!e.target.closest(".zu-sv-play")) return;
      grid.querySelectorAll(".zu-sv-play[data-src]").forEach((btn) => {
        const f = document.createElement("iframe");
        f.src = btn.dataset.src;
        f.title = btn.dataset.title || "ストリートビュー";
        f.allowFullscreen = true;
        f.referrerPolicy = "no-referrer-when-downgrade";
        btn.replaceWith(f);
      });
      const first = grid.querySelector("iframe");
      if (first) first.focus({ preventScroll: true });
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
    if (heads.length >= 4 && summary && !page.querySelector(".article-toc, .zu-nenpyo")) {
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
          // 「（直した記録）」は1つにまとめて折り返さない。リンクは押しやすくするため inline-block なので、
          // その前で行が切れ、「（」だけが行の終わりに残っていた(2026-12-23)
          const w = document.createElement("span");
          w.style.whiteSpace = "nowrap";
          w.append("（", a, "）");
          p.append("この記事の確認: " + parts.join("、") + "。", w);
          posted.insertAdjacentElement("afterend", p);
        })
        .catch(() => {});
    }
  })();

  // 1年のまとめ記事: 年表の月を押したら、その月のたたんだ段を開いてから、そこへ動く(2026-12-31)
  if (document.querySelector("details.tsuki")) {
    const hiraku = (hash) => {
      const saki = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
      const dan = saki && saki.closest("details.tsuki");
      if (!dan) return false;
      dan.open = true;
      requestAnimationFrame(() => dan.scrollIntoView({ block: "start" }));
      return true;
    };
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (a && hiraku(a.getAttribute("href"))) {
        e.preventDefault();
        history.replaceState(null, "", a.getAttribute("href"));
      }
    });
    window.addEventListener("hashchange", () => hiraku(location.hash));
    hiraku(location.hash);
  }

  // 紙に刷るときは、押すと開く形(わき道・式・数字の表)を全部開いて、終わったら元に戻す(2026-12-27)
  let foldHiraita = [];
  window.addEventListener("beforeprint", () => {
    foldHiraita = Array.from(document.querySelectorAll("details.zu-data:not([open]), details.jk-fold:not([open]), details.tsuki:not([open])"));
    foldHiraita.forEach((d) => { d.open = true; });
  });
  window.addEventListener("afterprint", () => {
    foldHiraita.forEach((d) => { d.open = false; });
    foldHiraita = [];
  });

  // 1列目が番号だけ(1〜3けたの数字)の表に印を付ける(2026-12-23)。スマホでは1列目に名前が入る表のために
  // 1列目を5.5字ぶん空けているが、番号の列ではその幅がむだになり、となりの名前の列が2字ずつ折れていた
  document.querySelectorAll("table.article-table").forEach((t) => {
    const firsts = Array.from(t.querySelectorAll("tbody tr"), (r) => r.children[0]).filter(Boolean);
    // 合計の行など、1列目が空のマスは番号の列のままとみなす
    const nums = firsts.filter((c) => /^\s*[0-9０-９]{1,3}\s*$/.test(c.textContent)).length;
    if (nums >= 2 && firsts.every((c) => /^\s*([0-9０-９]{1,3})?\s*$/.test(c.textContent))) {
      t.classList.add("is-no-col");
    }
  });

  // スマホで、列の多い表の短い字(「1日」「119件」「大洲市」など)が1字ずつ縦に折れるのを直す(2026-12-24)。
  // 効かせるのは、もともと横にはみ出している表と、短い字が3か所以上折れている表だけ。
  // 全部の表に効かせると、画面に収まっていた表が143個も横にはみ出したため(形は style.css の .is-tate)
  if (window.matchMedia("(max-width: 560px)").matches && location.pathname.indexOf("/kids/") === -1) {
    // 全角を1、半角を0.55として字の幅を数える。4字ぶんまでか、7字ぶんまでの数字を「短い」とみる
    const isShort = (s) => {
      let w = 0;
      for (const ch of s) w += ch.charCodeAt(0) < 256 ? 0.55 : 1;
      return w <= 4 || (w <= 7 && /^[約計▲△+−-]?[\d,.]+[^\d\s]{0,3}$/.test(s));
    };
    const range = document.createRange();
    const jobs = [];
    document.querySelectorAll("table.article-table, table.jk-table").forEach((t) => {
      if (!t.offsetWidth) return;
      const cells = Array.from(t.querySelectorAll("th, td")).filter((c) => c.textContent.trim() && !c.querySelector("br, img, svg"));
      const short = cells.filter((c) => isShort(c.textContent.trim()));
      const broken = short.filter((c) => {
        range.selectNodeContents(c);
        const b = range.getBoundingClientRect();
        const fs = parseFloat(getComputedStyle(c).fontSize);
        // 「依存/財源」のように2字ずつ折れたものは読めるので数えない。数字は、どこで折れても数える
        return b.height > fs * 2.2 && (b.width < fs * 1.9 || /^[約計▲△+−-]?[\d,.]+/.test(c.textContent.trim()));
      }).length;
      if (broken >= 3 || (broken && t.offsetWidth > t.parentElement.clientWidth + 1)) jobs.push([t, cells, short]);
    });
    // 測り終えてからまとめて印を付ける(測ると付けるを交互にすると、表のたびに並べ直しが起きる)
    jobs.forEach(([t, cells, short]) => {
      t.classList.add("is-tate");
      cells.forEach((c) => c.classList.add(short.indexOf(c) !== -1 ? "is-short" : "is-long"));
    });
  }

  // 横に動かす表と図に、キーボードでも入れるようにする(WCAG 2.1.1。2026-12-23)。
  // スマホの幅で表がはみ出すと、指では横に動かせるが、キーボードだけの人は中へ入れなかった。
  // はみ出しているときだけ Tab で止まる(矢印キーで左右に動く)。中にリンクなど押せる物があれば、
  // そこから入れるので付けない。こども大洲は別の作りなので触らない
  (function () {
    if (location.pathname.indexOf("/kids/") !== -1) return;
    const cands = Array.from(document.querySelectorAll('.article-table-wrap, [style*="overflow-x"], figure.zu-compass, .article-code'));
    try {
      document.querySelectorAll(':has(> svg[style*="--svg-minw"])').forEach((el) => cands.push(el));
    } catch (e) { /* :has を知らない端末 */ }
    if (!cands.length) return;
    const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]";
    const label = (el) => {
      const cap = el.querySelector("caption, figcaption");
      const t = cap ? cap.textContent.replace(/\s+/g, " ").trim() : "";
      if (t) return t.length > 60 ? t.slice(0, 60) + "…" : t;
      return el.querySelector("table") ? "横に動かせる表" : "横に動かせる図";
    };
    const mark = () => {
      cands.forEach((el) => {
        const ox = getComputedStyle(el).overflowX;
        const over = (ox === "auto" || ox === "scroll") && el.scrollWidth > el.clientWidth + 1;
        // 続きが右に隠れている表には、図と同じ「← 横に動かせます →」を上に出す(形は style.css の .is-yoko。2026-12-24)
        if (el.querySelector(":scope > table")) el.classList.toggle("is-yoko", over);
        if (el.dataset.ozuScroll === "1") {
          if (!over) {
            ["tabindex", "role", "aria-label"].forEach((a) => el.removeAttribute(a));
            delete el.dataset.ozuScroll;
          }
          return;
        }
        if (!over || el.hasAttribute("tabindex") || el.querySelector(FOCUSABLE)) return;
        el.setAttribute("tabindex", "0");
        if (el.tagName !== "FIGURE") {
          el.setAttribute("role", "region");
          el.setAttribute("aria-label", label(el));
        }
        el.dataset.ozuScroll = "1";
      });
    };
    mark();
    window.addEventListener("load", mark);
    let timer = 0;
    window.addEventListener("resize", () => {
      clearTimeout(timer);
      timer = setTimeout(mark, 200);
    });
  })();

  // ── 記事の終わりに、同じグループの5〜10本を読む順に出す(2026-12-28) ──
  // 元は「テーマで読む」(kumi/)と同じ台帳。tools/make_kumi.py が assets/data/kumi.json に書く。
  // 終わりの近くまで来たときだけ読むので、記事を開く速さは変わらない。入る場所は画面より下なので、読んでいる所は動かない
  (function groupNav() {
    const m = location.pathname.match(/\/(eachnews|jiyu-kenkyu|book)\/([^/]+?)(?:\.html)?$/);
    const before = document.querySelector(".article-page .related-list, nav.jk-next");
    if (!m || !before || !window.fetch || !window.IntersectionObserver) return;
    const here = m[1] + "/" + decodeURIComponent(m[2]) + ".html";
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      fetch("../assets/data/kumi.json").then((r) => (r.ok ? r.json() : [])).then((G) => {
        const g = G.find((x) => x[2].some((k) => k[0] === here));
        if (!g) return;
        const at = g[2].findIndex((k) => k[0] === here);
        const box = document.createElement("nav");
        box.className = "kumi-box";
        box.setAttribute("aria-label", "同じグループの記事");
        const h = document.createElement("h2");
        h.textContent = g[1];
        const sub = document.createElement("span");
        sub.textContent = g[2].length + "本のうち " + (at + 1) + "本め";
        h.append(sub);
        const ol = document.createElement("ol");
        g[2].forEach((k, i) => {
          const li = document.createElement("li");
          if (i === at) {
            li.className = "is-here";
            li.setAttribute("aria-current", "page");
            li.textContent = k[1];
          } else {
            const a = document.createElement("a");
            a.href = "../" + k[0];
            a.textContent = k[1];
            li.append(a);
          }
          ol.append(li);
        });
        const p = document.createElement("p");
        const all = document.createElement("a");
        all.href = "../kumi/#" + g[0];
        all.textContent = "ほかのテーマも見る";
        p.append(all);
        box.append(h, ol, p);
        before.parentNode.insertBefore(box, before);
      }).catch(() => {});
    }, { rootMargin: "1200px 0px" });
    io.observe(before);
  })();
});

/* 長い表は、はじめの数行だけ見せる(2027-01-02)。押すと全部出る。
 * スマホで画面1つ分より長い表・札・年表が、130本あまりの記事に在った。
 * 下の行のうち、色の付いた行(大洲の行など)は3つまで残すので、いちばん見たい行は隠れない。
 * HTML は全部の行を持ったまま(検索・印刷・JSが動かないときは、今までどおり全部出る)。
 * たたまない表は、表か囲みに data-zenbu を付ける。卓(tools/build_review.py)も、この段をそのまま使う。 */
/* nagai:hajime */
window.ozuNagai = function (root) {
  var TAKASA = 900, MADE = 470, K = "nagai-nai";
  function tojiru(box, rows, tani) {
    if (box.dataset.nagai || rows.length < 5) return;
    if (box.getBoundingClientRect().height <= TAKASA) return;
    var ue = rows[0].getBoundingClientRect().top, n = 0;
    while (n < rows.length && (n < 3 || rows[n].getBoundingClientRect().bottom - ue <= MADE)) n++;
    // 縦につながったマス(rowspan)の途中では切らない。切る所が無ければ、たたまない
    var tate = rows.some(function (r) { return r.querySelector && r.querySelector(":scope > [rowspan]"); });
    if (tate) {
      var made = 0, kireme = 0;
      for (var i = 0; i < rows.length; i++) {
        if (i >= made && i >= 3 && !kireme && i >= Math.min(n, 3)) kireme = i;
        rows[i].querySelectorAll(":scope > [rowspan]").forEach(function (c) { made = Math.max(made, i + (+c.getAttribute("rowspan") || 1)); });
      }
      if (!kireme) return;
      n = kireme;
    }
    var iro = 0, midashi = null;
    var ato = rows.slice(n).filter(function (r) {
      if (/\b(jk-group|zu-group)\b/.test(r.className)) { midashi = r; return true; }
      if (!tate && iro < 3 && /(^|\s)(zu-hl|hl)(\s|$)/.test(r.className)) { iro++; r.classList.add("nagai-nokosu"); return false; }
      return true;
    });
    if (ato.length < 2) { rows.forEach(function (r) { r.classList.remove("nagai-nokosu"); }); return; }
    box.dataset.nagai = "1";
    var b = document.createElement("button"), kazu = ato.filter(function (r) { return !/\b(jk-group|zu-group)\b/.test(r.className); }).length;
    b.type = "button"; b.className = "nagai-oshi";
    function kiru(shimeru) {
      ato.forEach(function (r) { r.classList.toggle(K, shimeru); });
      box.classList.toggle("is-nagai", shimeru);
      b.setAttribute("aria-expanded", shimeru ? "false" : "true");
      b.textContent = shimeru ? "続きを見る（あと" + kazu + tani + "）" : "たたむ";
    }
    b.addEventListener("click", function () {
      var toji = !box.classList.contains("is-nagai");
      kiru(toji);
      if (toji && box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: "start" });
    });
    box.nagaiAkeru = function () { kiru(false); };
    kiru(true);
    box.insertAdjacentElement("afterend", b);
  }
  function miru(box, rows, tani) {
    if (box.closest("[data-zenbu], [data-nagai], .kids")) return;
    tojiru(box, rows, tani);
  }
  // 列が細すぎて、1字ずつ縦に折れている所を広げる(入りきらない分は、表の中だけ横に動かす)
  root.querySelectorAll("table").forEach(function (t) {
    if (t.closest(".kids, [data-zenbu]") || t.querySelector("[colspan], [rowspan]") || !t.getBoundingClientRect().height) return;
    var r0 = t.rows[0]; if (!r0 || r0.cells.length < 3 || getComputedStyle(r0).display !== "table-row") return;
    Array.from(r0.cells).forEach(function (h, c) {
      var nagasa = 0, em = 0, haba = 0;
      Array.from(t.rows).forEach(function (r) {
        var x = r.cells[c]; if (!x) return;
        var k = getComputedStyle(x); em = parseFloat(k.fontSize); haba = x.clientWidth - parseFloat(k.paddingLeft) - parseFloat(k.paddingRight);
        nagasa = Math.max(nagasa, x.textContent.trim().replace(/[!-~]/g, "").length + x.textContent.trim().replace(/[^!-~]/g, "").length * .55);
      });
      if (nagasa >= 3 && haba < em * 1.95) h.style.minWidth = "calc(" + Math.min(4.4, nagasa + .3) + "em + 20px)";
    });
  });
  root.querySelectorAll(".zu-cardlist, .zu-tl-list").forEach(function (e) { miru(e, Array.from(e.children), "件"); });
  root.querySelectorAll("table").forEach(function (t) {
    var w = t.closest(".article-table-wrap, .jk-table-wrap, .table-wrap");
    if (w && w.querySelectorAll("table").length > 1) w = null;
    miru(w || t, Array.from(t.querySelectorAll("tr")).filter(function (r) { return !r.closest("thead") && r.closest("table") === t && !(r.parentNode.rows && r.parentNode.rows[0] === r && !t.tHead && !r.querySelector("td")); }), "行");
  });
};
/* nagai:owari */
(function () {
  if (!/\/(eachnews|jiyu-kenkyu|book)\//.test(location.pathname)) return;
  var main = document.querySelector("main") || document.body;
  function zenbu(f) { main.querySelectorAll(".is-nagai").forEach(function (b) { if (!f || f(b)) b.nagaiAkeru(); }); }
  function saki() {
    var e = null; try { e = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (_) {}
    if (e) { zenbu(function (b) { return b.contains(e); }); return e; }
  }
  document.addEventListener("DOMContentLoaded", function () {
    window.ozuNagai(main);
    saki();
    window.addEventListener("hashchange", function () { var e = saki(); if (e) e.scrollIntoView(); });
  });
  window.addEventListener("beforeprint", function () { zenbu(); });
})();

/* 元の資料の画面の切り抜き(.n-shot)は、スマホでは字が切れて読めない(2027-01-02)。
 * スマホの幅では絵を出さず「元の資料: ◯◯」の1行にする。PCでも、たてに長い表は同じ1行にする。見た目は style.css の .n-shot。 */
/* shiryo:hajime */
window.ozuShiryo = function (root) {
  root.querySelectorAll("figure.n-shot").forEach(function (g) {
    var i = g.querySelector(".qs-img img"), a = g.querySelector("figcaption .qs-url");
    if (!i || !a || a.querySelector(".qs-na")) return;
    var na = i.alt.replace(/^出典の画面:\s*/, "").replace(/\(数字に黄色の印\)$/, ""), u = document.createElement("span"), n = document.createElement("span");
    if (!na) return;
    for (var k = 0; k < 2 && na.length > 42; k++) na = na.replace(/[（(][^（()）]*[)）]/g, "");
    u.className = "qs-u"; u.textContent = a.textContent; n.className = "qs-na"; n.textContent = "元の資料: " + na;
    a.textContent = ""; a.append(u, n); g.classList.add("is-na");
    if (+i.getAttribute("height") > +i.getAttribute("width")) g.classList.add("is-tate");
  });
  root.querySelectorAll("blockquote.article-quote > .qs-img img").forEach(function (i) {
    if (+i.getAttribute("height") > +i.getAttribute("width")) i.closest("blockquote").classList.add("is-tate");
  });
};
/* shiryo:owari */
document.addEventListener("DOMContentLoaded", function () { window.ozuShiryo(document); });

/* むずかしい地名に、読みがなを付ける(2027-01-02)。1本の記事で、最初に出た1回だけ。
 * 記事の HTML は書きかえない。ここの表に1行足せば、全部の記事に効く。
 * 読みは、日本郵便の郵便番号の表と、国土地理院の地図の注記(ベクトルタイルの kana)で1つずつ確かめた物だけ。
 *   2つで食いちがう物(上老松・下須戒・大越・宇津・稲積・穂積)と、どちらにも無い物(都谷川・岩谷・汗生など)は入れない。
 *   上の2つに無くて、ほかで確かめた物: 少彦名神社=市の資料のふりがな / 十夜ヶ橋=四国の霊場の案内 / 三善=小学校の公式サイトの住所(miyoshi)
 * 付けない所: 題と見出し・引用・図と表・書いた人の言葉の箱・メモうの吹き出し・出典。人の名字と同じ字(田口・新谷など)は「さん」の前では付けない。
 * 大洲・肱川・長浜・内子のような、みんなが読める名前は入れていない。卓(tools/build_review.py)でも使えるように、印ではさんである。 */
/* yomi:hajime */
window.ozuYomi = function (root) {
  var Y = {
    鳥坂峠: "とさかとうげ", 冨士山: "とみすやま", 新冨士橋: "しんとみすばし", 冨士橋: "とみすばし", 神南山: "かんなんざん", 壺神山: "つぼがみやま",
    根太山: "ねぶとやま", 感応寺山: "かんのうじさん", 法華津峠: "ほけづとうげ", 夜昼峠: "よるひるとうげ",
    矢落川: "やおちがわ", 舟戸川: "ふなどがわ", 鹿野川: "かのがわ",
    如法寺: "にょほうじ", 金山出石寺: "きんざんしゅっせきじ", 出石寺: "しゅっせきじ", 明石寺: "めいせきじ", 少彦名神社: "すくなひこなじんじゃ", 臥龍山荘: "がりゅうさんそう", 十夜ヶ橋: "とよがはし",
    新谷: "にいや", 徳森: "とくのもり", 山鳥坂: "やまとさか", 柚木: "ゆのき", 上須戒: "かみすがい", 阿蔵: "あぞう", 北只: "きたただ", 田口: "たのくち",
    予子林: "よこはやし", 野佐来: "やさらい", 蔵川: "くらかわ", 春賀: "はるか", 八多喜: "はたき", 米津: "よなづ", 成能: "なるのう", 手成: "てなる", 市木: "いちぎ", 菅田: "すげた",
    戒川: "かいかわ", 今坊: "こんぼう", 豊茂: "とよしげ", 名荷谷: "みょうがだに", 中居谷: "なかいだに", 恋木: "こいのき", 櫛生: "くしゅう", 出海: "いずみ", 須沢: "すさわ", 田処: "たどころ",
    樫谷: "かしだに", 敷水: "しきみず", 正山: "しょうざん", 三善: "みよし", 常磐町: "ときわまち",
    五十崎: "いかざき", 知清: "ちせい", 坂石: "さかいし", 惣川: "そうがわ", 卯之町: "うのまち", 遊子: "ゆす", 三瓶: "みかめ"
  };
  var KANJI = /[一-龥々ヶ]/, MAE = /(?:市|町|村|市立|市道|旧|場所|年|年度|月|日|内子|西予)$/,
    ATO = /^(?:地区|地域|町|村|小|中|駅|公園|保育|団地|橋|川|峠|線|港|漁港|自治|分館|分校|公民館|[甲乙丙丁]|字|浄水|福祉|高山|方面|流域|側|沿|左岸|右岸|仏殿|河原|庭園|棚田|温泉|湖|荘|ダム|支所|付近|周辺|一帯|水荷|神楽|会|越|発電)/;
  var NA = Object.keys(Y).sort(function (a, b) { return b.length - a.length; }), sumi = {};
  var DAME = "h1,h2,h3,h4,h5,blockquote,figure,table,header,footer,nav,summary,ruby,button,.kakidashi,.owari,.memou-intro,.source-box,.jk-footnotes,.related-list,.article-date,.article-srcline,.article-summary-label,.zu-map-links,.kids";
  function tukeru(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), ts = [], t;
    while ((t = w.nextNode())) if (t.data.length > 1 && !t.parentElement.closest(DAME)) ts.push(t);
    ts.forEach(function (t) {
      for (var i = 0; i < t.data.length - 1; i++) {
        var n = NA.find(function (x) { return !sumi[x] && t.data.startsWith(x, i); });
        if (!n) continue;
        var mae = t.data.slice(0, i), ato = t.data.slice(i + n.length);
        if (!ato && t.parentElement.classList.contains("nb") && t.parentElement.nextSibling) ato = t.parentElement.nextSibling.textContent;
        if (!mae && t.parentElement.classList.contains("nb") && t.parentElement.previousSibling) mae = t.parentElement.previousSibling.textContent;
        if ((KANJI.test(mae.slice(-1)) && !MAE.test(mae)) || (KANJI.test(ato.charAt(0)) && !ATO.test(ato)) || /^(?:さん|氏|くん|君|ちゃん)/.test(ato)) continue;
        if (n === "三瓶" && !/^(?:町|総合)/.test(ato) || n === "予子林" && /野村町$/.test(mae) || n === "櫛生" && /^川/.test(ato)) continue;
        NA.forEach(function (x) { if (n.indexOf(x) !== -1) sumi[x] = 1; });
        if (/^[（(][ぁ-んァ-ヶー]{2}/.test(ato)) { i += n.length; continue; }   // もう読みが書いてある
        var b = t.splitText(i); t = b.splitText(n.length); i = -1;
        var r = document.createElement("ruby"), y = document.createElement("rt");
        r.className = "yomi"; y.textContent = Y[n]; b.parentNode.insertBefore(r, b); r.append(b, y);
      }
    });
  }
  var ps = Array.from(root.querySelectorAll("p, li")).filter(function (e) { return !e.closest(DAME) && !(e.tagName === "P" && e.closest("li")); });
  ps.filter(function (e) { return !e.closest("details"); }).concat(ps.filter(function (e) { return e.closest("details"); })).forEach(tukeru);
};
/* yomi:owari */
document.addEventListener("DOMContentLoaded", function () {
  if (/\/(eachnews|jiyu-kenkyu|book)\//.test(location.pathname)) window.ozuYomi(document.querySelector("main") || document.body);
});

/* 画像を押すと、画面いっぱいに浮き出る(2026-12-28)。中身は gazou-dai.js。
 * 写真の一覧(photo/)は自分の大きい画面を持っているので、二重にしない。 */
(function () {
  var me = document.querySelector('script[src$="assets/js/main.js"]');
  if (!me || !document.querySelector("img, figure svg")) return;
  var s = document.createElement("script");
  s.src = me.getAttribute("src").replace(/main\.js$/, "gazou-dai.js");
  s.async = true;
  document.body.appendChild(s);
})();
