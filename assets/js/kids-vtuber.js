// こども大洲「メモうとであゆの おおずチャンネル」(kids/channel.html)
// 2人の3Dの形と動き、回ごとの場所(大洲城・肱川・長浜大橋など)は、Blender の台本(このサイトで作った物)から書き出した
// assets/kids-3d/*.glb と assets/kids-3d/basho/*.glb。表示は three.js(assets/kids-3d/lib/three-kids.js。MIT License)。
// 外のサイトからは何も読まない。音は「見る」を押すまで鳴らさない。
// うごきが重い端末・WebGL の無い端末・「動きをへらす」の設定では、絵だけで見る。
// 回の表(せりふ・動き・札・カメラ・表情・場所の時刻)は private-notes/kids/vtuber/make_kai.py が作る assets/kids-3d/kai/<回>.json。
// カメラ・表情・札の動き・湯気や霧は、どれも「音の時刻」だけで決まる(縦の動画を1コマずつ撮っても、同じ絵になる)。

const root = document.querySelector('[data-kv]');
if (root) start();

function start() {
  const BASE = new URL(root.dataset.base, location.href).href;
  const IMG = new URL(root.dataset.img, location.href).href;
  const $ = (s, el = root) => el.querySelector(s);
  const $$ = (s, el = root) => Array.from(el.querySelectorAll(s));
  const app = $('[data-app]');
  const stage = $('[data-stage]');
  const glBox = $('[data-gl]');
  const flat = $('[data-flat]');
  const flatM = $('[data-flat-m]');
  const flatD = $('[data-flat-d]');
  const cardBox = $('[data-cards]');
  const titleEl = $('[data-title]');
  const subEl = $('[data-sub]');
  const playBtn = $('[data-play]');
  const nextBtn = $('[data-next]');
  const loadEl = $('[data-load]');
  const toggleBtn = $('[data-toggle]');
  const againBtn = $('[data-again]');
  const modeBtn = $('[data-mode]');
  const prog = $('[data-prog]');
  const progBar = $('[data-prog] span');
  const picks = $$('.kv-pick');
  const boxes = $$('[data-kai-box]');
  const order = picks.map(b => b.dataset.kai);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  // 同じ値なら書かない(毎コマ書くと、そのたびに画面の計算がやりなおしになる)
  const css = (el, k, v) => { const c = el.__kv || (el.__kv = {}); if (c[k] !== v) { c[k] = v; el.style[k] = v; } };

  app.hidden = false;
  boxes.forEach(b => b.classList.add('kv-kai--js'));
  // 場所の名札と、場所が変わるときの白い幕
  const bashoTag = document.createElement('p');
  bashoTag.className = 'kv-basho';
  bashoTag.setAttribute('aria-hidden', 'true');
  stage.appendChild(bashoTag);
  const wipe = document.createElement('div');
  wipe.className = 'kv-wipe';
  stage.appendChild(wipe);
  const BASHO_NA = {
    kawara: '肱川の河原', nagare: '肱川', chizu: '肱川の模型(イメージ)', ozujo: '大洲城', aki: '秋の肱川の河原',
    garyu: '臥龍山荘の不老庵', nagahama: '長浜大橋(赤橋)', tomisu: '冨士山', machi: '大洲の城下町',
  };

  // ---------------------------------------------------------------
  // 回をえらぶ
  // ---------------------------------------------------------------
  const audio = new Audio();
  audio.preload = 'auto';
  let kai = null;        // いまの回の表
  let kaiId = '';
  let lines = [];        // [{w, html}] 字幕(ページのせりふの字。ふりがな付き)
  let state = 'idle';    // idle | play | pause | end
  let evIdx = 0, lastT = -1;
  let curLine = -1;
  let cardEls = {};      // 札の id → 札の要素

  function pick(id, push) {
    if (!order.includes(id)) id = order[0];
    if (id === kaiId && kai) return;
    stopAudio();
    kaiId = id;
    kai = null;
    picks.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kai === id)));
    boxes.forEach(b => { b.hidden = b.dataset.kaiBox !== id; });
    const box = boxes.find(b => b.dataset.kaiBox === id);
    lines = $$('.kv-l', box).map(li => ({ w: li.classList.contains('kv-l--d') ? 'd' : 'm', html: $('.kv-l-t', li).innerHTML }));
    cardBox.innerHTML = '';
    cardEls = {};
    $$('.kv-card', box).forEach(c => { const e = c.cloneNode(true); cardBox.appendChild(e); cardEls[e.dataset.card] = prepCard(e); });
    const b = picks.find(p => p.dataset.kai === id);
    titleEl.innerHTML = `<span class="kv-title-no">${$('.kv-pick-no', b).innerHTML}</span>${$('.kv-pick-t', b).innerHTML}`;
    if (push) history.replaceState(null, '', '#' + id);
    setState('idle');
    stage.dataset.sora = 'hiru';
    fetch(BASE + 'kai/' + id + '.json').then(r => r.json()).then(j => {
      if (kaiId !== id) return;
      kai = j;
      kai.basho = kai.basho && kai.basho.length ? kai.basho : [[0, 'kawara', kai.sora || 'hiru']];
      kai.cam = kai.cam || [];
      kai.kao = kai.kao || [];
      kai.fx = kai.fx || [];
      cardTimes();
      stage.dataset.sora = kai.basho[0][2] || 'hiru';
      audio.src = BASE + 'kai/' + id + '.mp3';
      audio.load();
      if (scene) scene.setKai(kai);
      loop.wake();
    }).catch(() => { subEl.textContent = 'この回を読みこめませんでした。'; });
    resetPlayback();
  }
  picks.forEach(b => b.addEventListener('click', () => { pick(b.dataset.kai, true); stage.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }));

  function resetPlayback() {
    evIdx = 0; lastT = -1; curLine = -1;
    subEl.innerHTML = '';
    subEl.className = 'kv-sub';
    Object.values(cardEls).forEach(c => { css(c.el, 'opacity', '0'); c.el.__on = false; c.el.classList.remove('is-on'); });
    css(progBar, 'width', '0%');
    pose.reset();
  }

  // ---------------------------------------------------------------
  // 札(数字が数えあがる・棒がのびる・きらっと光る)。どれも時刻で決める
  // ---------------------------------------------------------------
  function prepCard(el) {
    const c = { el, nums: [], bars: [], stars: [] };
    const big = $('.kv-card-b', el);
    const numNode = node => {
      // 数を数えあげてよいか(年は数えない。3けたごとの「,」がある数と、「〜」で幅をもたせた数もそのまま)
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        if (n.parentElement && n.parentElement.closest('rt')) continue;
        const m = n.nodeValue.match(/(\d+(?:\.\d+)?)/);
        if (!m) continue;
        const after = n.nodeValue.slice(m.index + m[1].length);
        if (/,\d|[〜~～]/.test(n.nodeValue)) return;     // 「約19〜20km」のような幅のある数も、そのまま
        if (m[1].length === 4 && /^年(?!ぶり)/.test(after)) return;
        if (/^\d$/.test(m[1])) return;                  // 「2つの霧」のような1けたの数は数えない(「0つ」が出てしまう)
        c.nums.push({ node: n, text: n.nodeValue, idx: m.index, str: m[1], v: parseFloat(m[1]), dec: (m[1].split('.')[1] || '').length });
        return;
      }
    };
    if (big) numNode(big);
    $$('.kv-bar', el).forEach((b, i) => {
      const bb = $('.kv-bar-b', b), vv = $('.kv-bar-v', b);
      c.bars.push({ b: bb, w: parseFloat(bb.style.getPropertyValue('--w')) || 100, i });
      if (vv) numNode(vv);
    });
    for (let i = 0; i < 6; i++) {
      const s = document.createElement('span');
      s.className = 'kv-star';
      s.setAttribute('aria-hidden', 'true');
      el.appendChild(s);
      c.stars.push(s);
    }
    el.style.transition = 'none';
    el.style.opacity = 0;
    return c;
  }
  let cardSpans = [];    // [{id, s, e}]
  function cardTimes() {
    cardSpans = [];
    const cs = kai.cards || [];
    for (let i = 0; i < cs.length; i++) {
      const [at, id] = cs[i];
      if (id === '-') continue;
      const nx = cs.slice(i + 1).find(x => x[0] > at);
      cardSpans.push({ id, s: at, e: nx ? nx[0] : kai.dur + 1 });
    }
  }
  function cardFrame(t) {
    const live = state === 'play' || state === 'pause';
    for (const [id, c] of Object.entries(cardEls)) {
      let sp = null;
      for (const x of cardSpans) if (x.id === id && t >= x.s) sp = x;
      const el = c.el;
      if (!live || !sp || t >= sp.e + 0.3) { css(el, 'opacity', '0'); if (el.__on) { el.__on = false; el.classList.remove('is-on'); } continue; }
      const p = t - sp.s;
      let op, sc, rot, dy;
      if (t >= sp.e) { const q = (t - sp.e) / 0.3; op = 1 - q; sc = 1 - 0.06 * q; rot = 0; dy = -10 * q; }
      else {
        op = clamp(p / 0.12, 0, 1);
        sc = p < 0.18 ? 0.7 + 0.42 * (p / 0.18) : p < 0.34 ? 1.12 - 0.12 * ease((p - 0.18) / 0.16) : 1;
        rot = reduce ? 0 : -4 * (1 - ease(p / 0.34));
        dy = -14 * (1 - ease(p / 0.25));
        if (reduce) sc = 1;
      }
      if (!el.__on) { el.__on = true; el.classList.add('is-on'); }
      css(el, 'opacity', op.toFixed(3));
      css(el, 'transform', `translateY(${dy.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`);
      // 数を数えあげる(0.9秒)。数えおわると、ぽんとはねる
      const k = reduce ? 1 : 1 - Math.pow(1 - clamp((p - 0.1) / 0.9, 0, 1), 3);
      for (const n of c.nums) {
        const v = n.v * k;
        const s = k >= 1 ? n.str : v.toFixed(n.dec);
        const txt = n.text.slice(0, n.idx) + s + n.text.slice(n.idx + n.str.length);
        if (n.node.nodeValue !== txt) n.node.nodeValue = txt;
      }
      const big = el.querySelector('.kv-card-b');
      if (big && !reduce) {
        const b = p > 1.0 && p < 1.3 ? 1 + 0.1 * Math.sin(Math.PI * (p - 1.0) / 0.3) : 1;
        css(big, 'display', 'inline-block');
        css(big, 'transformOrigin', '0 70%');
        css(big, 'transform', `scale(${b.toFixed(3)})`);
      }
      for (const b of c.bars) {
        const q = reduce ? 1 : ease((p - 0.15 - b.i * 0.18) / 0.75);
        css(b.b, 'width', (b.w * q).toFixed(2) + '%');
      }
      // きらっ(出てすぐの0.7秒)
      c.stars.forEach((s, i) => {
        const q = (p - 0.08 - i * 0.04) / 0.6;
        if (reduce || q <= 0 || q >= 1) { css(s, 'opacity', '0'); return; }
        const a = (i / c.stars.length) * Math.PI * 2 + 0.4;
        const r = 18 + 46 * ease(q);
        css(s, 'opacity', (Math.sin(Math.PI * q) * 0.95).toFixed(2));
        css(s, 'transform', `translate(${(Math.cos(a) * r * 1.6).toFixed(1)}px, ${(Math.sin(a) * r * 0.7).toFixed(1)}px) scale(${(0.6 + 0.6 * Math.sin(Math.PI * q)).toFixed(2)}) rotate(${(q * 90).toFixed(0)}deg)`);
      });
    }
  }

  // ---------------------------------------------------------------
  // 再生
  // ---------------------------------------------------------------
  function setState(s) {
    state = s;
    stage.dataset.state = s;
    const playing = s === 'play';
    toggleBtn.textContent = playing ? '❚❚ とめる' : '▶ 見る';
    playBtn.hidden = playing;
    playBtn.textContent = s === 'end' ? '▶ もういちど' : s === 'pause' ? '▶ つづきから' : '▶ 見る';
    nextBtn.hidden = s !== 'end' || order.indexOf(kaiId) >= order.length - 1;
    titleEl.hidden = !(s === 'idle' || s === 'end');
    loop.wake();
  }
  function play() {
    if (!kai) return;
    if (state === 'end') { audio.currentTime = 0; resetPlayback(); }
    const p = audio.play();
    if (p && p.catch) p.catch(() => setState('pause'));
    setState('play');
    titleEl.hidden = false;
  }
  function pause() { audio.pause(); setState('pause'); }
  function stopAudio() { audio.pause(); if (audio.src) { try { audio.currentTime = 0; } catch (e) { /* まだ読みこんでいない */ } } }
  playBtn.addEventListener('click', play);
  toggleBtn.addEventListener('click', () => (state === 'play' ? pause() : play()));
  againBtn.addEventListener('click', () => { if (!kai) return; audio.currentTime = 0; resetPlayback(); play(); });
  nextBtn.addEventListener('click', () => { const i = order.indexOf(kaiId); pick(order[i + 1], true); });
  audio.addEventListener('ended', () => { setState('end'); subEl.innerHTML = ''; });
  prog.addEventListener('click', e => {
    if (!kai || !audio.duration) return;
    const r = prog.getBoundingClientRect();
    const t = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * audio.duration;
    audio.currentTime = t;
    if (t < lastT) { resetPlayback(); }
    if (state !== 'play') play();
  });
  stage.addEventListener('keydown', e => { if (e.key === ' ' && e.target === stage) { e.preventDefault(); state === 'play' ? pause() : play(); } });

  // いまの場所(回の中で変わることがある)
  function bashoAt(t) {
    let b = kai.basho[0];
    for (const x of kai.basho) if (t >= x[0]) b = x;
    return b;
  }

  // 時刻 t のときの字幕・札・合図・場所の名札
  function tick(t) {
    if (!kai) return;
    if (t < lastT - 0.05) { evIdx = 0; curLine = -1; }
    lastT = t;
    if (state === 'play' || state === 'pause') titleEl.hidden = t > kai.head - 0.1;
    css(progBar, 'width', (Math.min(1, t / kai.dur) * 100).toFixed(1) + '%');
    let li = -1;
    for (let i = 0; i < kai.lines.length; i++) if (t >= kai.lines[i].s - 0.08) li = i;
    if (li >= 0 && li === kai.lines.length - 1 && t > kai.lines[li].e + 0.9) li = -1;
    if (li !== curLine) {
      curLine = li;
      if (li < 0) { subEl.innerHTML = ''; subEl.className = 'kv-sub'; }
      else {
        const L = lines[li] || { w: kai.lines[li].w, html: '' };
        subEl.className = 'kv-sub kv-sub--' + L.w + ' is-on';
        subEl.innerHTML = `<span class="kv-sub-n">${L.w === 'm' ? 'メモう' : 'であゆ'}</span><span class="kv-sub-t">${L.html}</span>`;
      }
    }
    if (li >= 0 && !reduce) {
      const p = t - kai.lines[li].s;
      const n = subEl.firstElementChild;
      if (n) css(n, 'transform', p > 0 && p < 0.25 ? `translateY(${(-4 * Math.sin(Math.PI * p / 0.25)).toFixed(1)}px)` : '');
    }
    while (evIdx < kai.ev.length && kai.ev[evIdx][0] <= t) {
      const [at, who, act] = kai.ev[evIdx++];
      if (t - at < 0.6) pose.gesture(who, act, at);
    }
  }
  function overlays(t) {
    const live = kai && (state === 'play' || state === 'pause');
    cardFrame(live ? t : -1);
    // 場所の名札(場所が出てから3.5秒。札が出ている間は引っこむ)
    let show = false, txt = '';
    if (live) {
      const b = bashoAt(t);
      const p = t - Math.max(b[0] + 0.3, kai.head + 0.1);
      txt = BASHO_NA[b[1]] || '';
      const cardOn = cardSpans.some(x => t >= x.s && t < x.e);
      show = txt && p > 0 && p < 3.6 && !cardOn;
      if (show) css(bashoTag, 'transform', `translateX(${(-18 * (1 - ease(p / 0.3)) + 18 * ease((p - 3.3) / 0.3)).toFixed(1)}px)`);
      css(bashoTag, 'opacity', show ? (ease(p / 0.25) * (1 - ease((p - 3.3) / 0.3))).toFixed(3) : '0');
    } else css(bashoTag, 'opacity', '0');
    if (bashoTag.dataset.t !== txt) { bashoTag.dataset.t = txt; bashoTag.textContent = txt ? 'ばしょ: ' + txt : ''; }
    // 場所が変わるときの、白い幕(0.5秒)
    let w = 0;
    if (live) for (const x of kai.basho) if (x[0] > 0.01) w = Math.max(w, 1 - Math.abs(t - x[0]) / 0.28);
    css(wipe, 'opacity', clamp(w, 0, 1).toFixed(3));
    if (live) { const s = bashoAt(t)[2] || 'hiru'; if (stage.dataset.sora !== s) stage.dataset.sora = s; }
  }
  function speakerAt(t) {
    if (!kai) return '';
    for (const L of kai.lines) if (t >= L.s - 0.1 && t <= L.e + 0.15) return L.w;
    return '';
  }
  function mouthAt(who, t) {
    if (!kai || state !== 'play' && state !== 'pause') return 0;
    const s = kai.kuchi[who];
    const f = t * kai.fps, i = Math.floor(f), a = f - i;
    const v0 = i >= 0 && i < s.length ? +s[i] : 0, v1 = i + 1 < s.length ? +s[i + 1] : 0;
    return (v0 + (v1 - v0) * a) / 9;
  }
  // 表情(笑う・おどろく・考える・きらきら)の強さ。時刻だけで決める
  const KAO = {
    warai: { me_warai: 1, hoho: 1, kuchi_warai: 1 }, odoroki: { me_odoroki: 1 }, kangae: { me_kangae: 1 }, kira: { me_kira: 1, kuchi_warai: 0.6 },
  };
  function kaoAt(who, t) {
    const out = { me_warai: 0, hoho: 0, kuchi_warai: 0, me_odoroki: 0, me_kangae: 0, me_kira: 0 };
    if (!kai || state === 'idle') { out.kuchi_warai = 0.4; return out; }
    for (const [at, w, face, dur] of kai.kao) {
      if (w !== who || t < at - 0.15 || t > at + dur + 0.2) continue;
      const k = Math.min(ease((t - at + 0.15) / 0.18), 1 - ease((t - at - dur) / 0.2));
      for (const [n, v] of Object.entries(KAO[face] || {})) out[n] = Math.max(out[n], v * k);
    }
    return out;
  }

  // ---------------------------------------------------------------
  // 絵だけで見る(軽い形)
  // ---------------------------------------------------------------
  const FLAT = {
    m: { base: 'memou-warau', unazuku: 'memou-warau', furu: 'memou-hello', kashige: 'memou-kashige', yubisasu: 'memou-yubisasu', hane: 'memou-banzai' },
    d: { base: 'ayu-futsu', unazuku: 'ayu-kirakira', furu: 'ayu-yorokobu', kashige: 'ayu-kangaeru', haneru: 'ayu-haneru', oyogu: 'ayu-swim', hane: 'ayu-haneru' },
  };
  const VB = {
    'memou-warau': [2.0, -8.6, 195.4, 188.6], 'memou-hello': [2.0, 31.1, 220.6, 148.9], 'memou-kashige': [2.0, -1.6, 220.6, 181.6],
    'memou-yubisasu': [2.0, 31.1, 220.6, 148.9], 'memou-banzai': [2.0, -2.1, 221.0, 180.1],
    'ayu-futsu': [-58.0, -31.8, 113.0, 58.8], 'ayu-kirakira': [-58.0, -49.3, 120.1, 85.3], 'ayu-yorokobu': [-62.3, -31.8, 117.7, 67.8],
    'ayu-kangaeru': [-58.0, -53.2, 113.0, 80.2], 'ayu-haneru': [-60.9, -36.8, 118.3, 72.0], 'ayu-swim': [-62.7, -31.8, 117.7, 62.9],
  };
  const flatName = { m: FLAT.m.base, d: FLAT.d.base };
  function flatPlace(who) {
    const img = who === 'm' ? flatM : flatD, name = flatName[who], vb = VB[name];
    const Wd = stage.clientWidth, Hd = stage.clientHeight, wide = Wd > Hd;
    let K, ox, oy;
    if (who === 'm') { K = Math.min(0.5 * Hd / 190, (wide ? 0.3 : 0.44) * Wd / 225); ox = Wd * (wide ? 0.13 : 0.03); oy = Hd * 0.7 - 180 * K; }
    else { K = (wide ? 0.25 : 0.36) * Wd / 121; ox = Wd * (wide ? 0.7 : 0.71); oy = Hd * 0.69; }
    const side = Math.max(vb[2], vb[3]) * K;
    const offX = (side - vb[2] * K) / 2, offY = (side - vb[3] * K) / 2;
    img.style.width = img.style.height = side.toFixed(1) + 'px';
    img.style.left = (ox + vb[0] * K - offX).toFixed(1) + 'px';
    img.style.top = (oy + vb[1] * K - offY).toFixed(1) + 'px';
  }
  function flatShow(who, name) {
    if (flatName[who] === name) return;
    flatName[who] = name;
    (who === 'm' ? flatM : flatD).src = IMG + name + '.svg';
    flatPlace(who);
  }
  const flatPose = {
    until: { m: 0, d: 0 },
    set(who, act) {
      flatShow(who, FLAT[who][act] || FLAT[who].base);
      this.until[who] = performance.now() + 1700;
    },
    frame(t, now) {
      for (const who of ['m', 'd']) {
        const img = who === 'm' ? flatM : flatD;
        if (this.until[who] && now > this.until[who]) { this.until[who] = 0; flatShow(who, FLAT[who].base); }
        if (reduce) continue;
        const v = mouthAt(who, t);
        img.style.transform = `translateY(${(-v * 6).toFixed(1)}px) scale(${(1 + v * 0.035).toFixed(3)})`;
      }
      const sp = speakerAt(t);
      flatM.classList.toggle('is-talk', sp === 'm');
      flatD.classList.toggle('is-talk', sp === 'd');
    },
  };
  flatPlace('m'); flatPlace('d');
  if ('ResizeObserver' in window) new ResizeObserver(() => { flatPlace('m'); flatPlace('d'); }).observe(stage);

  // ---------------------------------------------------------------
  // 3D
  // ---------------------------------------------------------------
  let scene = null;      // 3D が用意できたら入る
  let mode = 'flat';     // flat | 3d
  const pose = {
    reset() { if (scene) scene.reset(); },
    gesture(who, act, at) { if (mode === '3d' && scene) scene.gesture(who, act, at); else flatPose.set(who, act); },
  };
  function setMode(m, why) {
    mode = m;
    stage.dataset.mode = m;
    flat.hidden = m !== 'flat';
    glBox.hidden = m !== '3d';
    modeBtn.textContent = m === '3d' ? '絵だけで見る' : '3Dで見る';
    if (why) { loadEl.textContent = why; loadEl.hidden = false; setTimeout(() => { loadEl.hidden = true; }, 6000); }
    loop.wake();
  }
  modeBtn.addEventListener('click', () => {
    if (mode === '3d') { setMode('flat'); return; }
    if (scene) { setMode('3d'); return; }
    load3d(true);
  });

  function hasGL() {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
  }
  let loading = false;
  async function load3d(byHand) {
    if (loading || scene) return;
    if (!hasGL()) { setMode('flat', 'この端末では3Dが使えないので、絵だけで見ます。'); return; }
    loading = true;
    loadEl.textContent = '3Dのじゅんび中…'; loadEl.hidden = false;
    try {
      const T = await import(BASE + 'lib/three-kids.js');
      scene = await makeScene(T);
      if (kai) await scene.setKai(kai);
      loadEl.hidden = true;
      setMode('3d');
      if (!byHand) scene.watchSpeed(() => { setMode('flat', 'うごきが重かったので、絵だけで見るにしました。「3Dで見る」で、もどせます。'); });
    } catch (e) {
      console.error(e);
      setMode('flat', '3Dを読みこめなかったので、絵だけで見ます。');
    } finally { loading = false; }
  }

  async function makeScene(T) {
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = T.SRGBColorSpace;
    const small = Math.min(innerWidth, innerHeight) < 600;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75));
    glBox.appendChild(renderer.domElement);
    const sc = new T.Scene();
    const cam = new T.PerspectiveCamera(32, 1, 0.05, 160);
    const amb = new T.AmbientLight(0xffffff, 0.74 * Math.PI);
    sc.add(amb);
    const dl = new T.DirectionalLight(0xffffff, 0.26 * Math.PI);
    dl.position.set(1.2, 2.5, 3);
    sc.add(dl);
    sc.fog = new T.Fog(0xd9f0ff, 16, 90);
    const grad = new T.DataTexture(new Uint8Array([0, 255]), 2, 1, T.RedFormat);
    grad.minFilter = grad.magFilter = T.NearestFilter;
    grad.needsUpdate = true;
    const DBG = /[?&]kvdbg\b/.test(location.search);   // ?kvdbg のときだけ、重さを測る道具(hakaru.py)に中を見せる
    if (DBG) window.__kvDbg = { renderer, sc, cam };
    const fx = new T.OutlineEffect(renderer, { defaultThickness: 0.0035, defaultColor: [0.03, 0.05, 0.07] });
    const toonMat = (hex, outline = true) => {
      const m = new T.MeshToonMaterial({ color: new T.Color(hex), gradientMap: grad });
      if (!outline) m.userData.outlineParameters = { visible: false };
      return m;
    };
    const noLine = m => { m.userData.outlineParameters = { visible: false }; return m; };
    // 地面・水・山・草のような大きな面には、ふちどりを付けない(ふちどりは、もう1回えがくので重い。スマホで2倍ちかくかかった)
    const FLAT_LINE = /^mizu/;
    const toonify = (obj, keepLines = true) => obj.traverse(o => {
      if (!o.isMesh) return;
      const nm = o.material.name || '';
      const water = FLAT_LINE.test(nm);
      const c = o.material.color.clone();
      // 場所は、色を点の色(頂点カラー)で持っている(材質を2つにまとめて、えがく回数をへらした)
      o.material = new T.MeshToonMaterial({ color: c, gradientMap: grad, vertexColors: !!o.geometry.attributes.color });
      if (water || !keepLines) noLine(o.material);
      o.frustumCulled = !o.isSkinnedMesh;
    });
    const L = new T.GLTFLoader();
    if (T.MeshoptDecoder) L.setMeshoptDecoder(T.MeshoptDecoder);

    // 2人
    const [gm, gd] = await Promise.all([L.loadAsync(BASE + 'memou.glb'), L.loadAsync(BASE + 'deayu.glb')]);
    toonify(gm.scene); toonify(gd.scene);
    const M = gm.scene, D = new T.Group();
    D.add(gd.scene);
    gd.scene.scale.setScalar(1.2);
    sc.add(M, D);
    // であゆを入れる、しずく(水の無い場所)
    const drop = new T.Mesh(new T.SphereGeometry(0.42, 28, 18), noLine(new T.MeshToonMaterial({ color: new T.Color('#dff2fb'), gradientMap: grad, transparent: true, opacity: 0.3, depthWrite: false })));
    const dropHi = new T.Mesh(new T.SphereGeometry(0.05, 12, 8), noLine(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false })));
    dropHi.scale.set(1.4, 0.8, 0.4); dropHi.position.set(-0.18, 0.22, 0.3);
    drop.add(dropHi);
    const dropRim = new T.Mesh(new T.TorusGeometry(0.42, 0.006, 6, 48), noLine(new T.MeshBasicMaterial({ color: 0x8fc4dd, transparent: true, opacity: 0.8 })));
    drop.add(dropRim);
    drop.scale.set(1.0, 0.8, 0.82);
    drop.visible = false;
    D.add(drop);
    // 足もとの影
    const shadowMat = new T.MeshBasicMaterial({ color: 0x16232f, transparent: true, opacity: 0.16, depthWrite: false });
    noLine(shadowMat);
    const shM = new T.Mesh(new T.CircleGeometry(0.2, 24), shadowMat);
    shM.rotation.x = -Math.PI / 2; shM.scale.set(1.3, 0.85, 1);
    sc.add(shM);

    const chars = {};
    for (const [who, g, obj] of [['m', gm, M], ['d', gd, gd.scene]]) {
      const mixer = new T.AnimationMixer(obj);
      const clips = Object.fromEntries(g.animations.map(c => [c.name, c]));
      const act = {};
      const base = mixer.clipAction(clips.taiki);
      base.play();
      act.taiki = base;
      if (clips.oyogu) { act.oyogu = mixer.clipAction(clips.oyogu); act.oyogu.play(); act.oyogu.setEffectiveWeight(0.35); base.setEffectiveWeight(0.65); }
      // 足し算の動きは、写してから作る(glb の中で、動きどうしが同じ数字の並びを分け合っていることがある)
      const additive = n => T.AnimationUtils.makeClipAdditive(clips[n].clone());
      for (const n of ['unazuku', 'furu', 'kashige', 'yubisasu', 'hane', 'haneru']) {
        if (!clips[n]) continue;
        const a = mixer.clipAction(additive(n));
        a.blendMode = T.AdditiveAnimationBlendMode;
        a.setLoop(T.LoopOnce, 1);
        a.clampWhenFinished = false;
        act[n] = a;
      }
      for (const n of ['kuchi', 'mabataki', 'muku', 'hazumi']) {
        if (!clips[n]) continue;
        const a = mixer.clipAction(additive(n));
        a.blendMode = T.AdditiveAnimationBlendMode;
        a.play();
        a.paused = true;
        a.time = 0;
        act[n] = a;
      }
      const morphs = [];
      obj.traverse(o => { if (o.isMesh && o.morphTargetDictionary) morphs.push(o); });
      chars[who] = { mixer, act, obj, look: 0, bounce: 0, swim: -9, gest: {}, morphs };
    }
    const ALT = { m: { haneru: 'hane', oyogu: 'unazuku' }, d: { hane: 'haneru', yubisasu: 'furu' } };
    function setMorph(c, name, v) {
      for (const o of c.morphs) { const i = o.morphTargetDictionary[name]; if (i !== undefined) o.morphTargetInfluences[i] = v; }
    }

    // 水の輪と、しぶき(時刻で決める)
    const ringGeo = new T.TorusGeometry(0.12, 0.005, 5, 40);
    const ringMat = [];
    const rings = [];
    for (let i = 0; i < 6; i++) {
      const m = noLine(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      const r = new T.Mesh(ringGeo, m);
      r.rotation.x = -Math.PI / 2;
      sc.add(r); rings.push(r); ringMat.push(m);
    }
    const dropGeo = new T.SphereGeometry(0.016, 8, 6);
    const dropMat = toonMat('#d3e6f0');
    const drops = [];
    for (let i = 0; i < 18; i++) { const d = new T.Mesh(dropGeo, dropMat); d.visible = false; sc.add(d); drops.push(d); }
    // 水の上の光(流れる)
    const glintMat = noLine(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false }));
    const glints = new T.InstancedMesh(new T.CircleGeometry(1, 16), glintMat, 16);   // 16この光を、1回でえがく
    glints.frustumCulled = false;
    sc.add(glints);
    const gM = new T.Matrix4(), gQ = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0)), gP = new T.Vector3(), gS = new T.Vector3();
    // 湯気(いもたきのなべ)と、霧(肱川あらし)は、ぼかした丸い絵
    const puffTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 2, 32, 32, 31);
      gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    })();
    const puffs = [];
    for (let i = 0; i < 60; i++) {
      const s = new T.Sprite(new T.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0, fog: true }));
      s.visible = false; sc.add(s); puffs.push(s);
    }
    // いくつもの形を、1つの形にまとめる(えがく回数をへらす)。parts: [[形, 位置, 大きさ]]
    function merged(parts) {
      const pos = [], nor = [];
      const m = new T.Matrix4(), nm = new T.Matrix4(), v = new T.Vector3();
      for (const [geo, at, sc3] of parts) {
        const g = geo.index ? geo.toNonIndexed() : geo;
        m.compose(new T.Vector3(...at), new T.Quaternion(), new T.Vector3(...sc3));
        nm.copy(m).invert().transpose();
        const P = g.attributes.position, N = g.attributes.normal;
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
          v.fromBufferAttribute(N, i).applyMatrix4(nm).normalize(); nor.push(v.x, v.y, v.z);
        }
      }
      const out = new T.BufferGeometry();
      out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      return out;
    }
    // 雲(遠く、ゆっくり流れる)。1つの雲は、4つの丸を1つにまとめた形
    const clouds = new T.Group();
    const cloudMat = toonMat('#ffffff');
    for (let i = 0; i < 5; i++) {
      const ball = new T.SphereGeometry(1, 12, 7);
      const g = new T.Mesh(merged([0, 1, 2, 3].map(k => [ball, [(k - 1.5) * 1.1, (k % 2) * 0.35, 0], [1.4 - k * 0.15, 0.7 - k * 0.06, 0.6]])), cloudMat);
      g.position.set(-30 + i * 15, 9 + (i % 3) * 2.2, -60 - (i % 2) * 10);
      g.scale.setScalar(1.6 + (i % 2) * 0.6);
      g.userData.x0 = g.position.x;
      clouds.add(g);
    }
    sc.add(clouds);
    // 星(夜)
    const starGeo = new T.BufferGeometry();
    {
      const p = [];
      for (let i = 0; i < 260; i++) {
        const a = Math.random() * Math.PI - Math.PI / 2, e = 0.12 + Math.random() * 0.9;
        p.push(80 * Math.sin(a) * Math.cos(e), 80 * Math.sin(e), -80 * Math.cos(a) * Math.cos(e));
      }
      starGeo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    }
    const stars = new T.Points(starGeo, new T.PointsMaterial({ color: 0xfff6d0, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.95 }));
    stars.visible = false;
    sc.add(stars);
    // わき役「きりのこ」(肱川あらしの霧の子。白い雲の形。しゃべらない)
    const kiri = new T.Group();
    {
      const w = toonMat('#ffffff');
      for (const [x, y, z, r] of [[0, 0, 0, 0.2], [-0.15, -0.04, 0.02, 0.14], [0.16, -0.03, 0.01, 0.15], [0.02, 0.12, -0.02, 0.15]]) {
        const b = new T.Mesh(new T.SphereGeometry(r, 18, 12), w); b.position.set(x, y, z); kiri.add(b);
      }
      for (const sx of [-1, 1]) {
        const e = new T.Mesh(new T.SphereGeometry(0.03, 12, 8), toonMat('#16232f', false)); e.position.set(sx * 0.07, 0.03, 0.19); kiri.add(e);
        const h = new T.Mesh(new T.SphereGeometry(0.01, 8, 6), toonMat('#ffffff', false)); h.position.set(sx * 0.07 - 0.01, 0.045, 0.215); kiri.add(h);
        const ch = new T.Mesh(new T.SphereGeometry(0.03, 10, 6), toonMat('#f6b0c0', false)); ch.scale.set(1, 0.5, 0.3); ch.position.set(sx * 0.13, -0.03, 0.17); kiri.add(ch);
      }
      const mo = new T.Mesh(new T.TorusGeometry(0.025, 0.007, 6, 12, Math.PI), toonMat('#16232f', false)); mo.rotation.z = Math.PI; mo.position.set(0, -0.02, 0.2); kiri.add(mo);
    }
    kiri.visible = false;
    sc.add(kiri);
    // 志ぐれ(大洲のお菓子)。竹の皮の上に、小豆のつぶが見える細長いお菓子。店の名前や包みの絵は描かない
    const okashi = new T.Group();
    {
      const Y = 0.34, R = 0.06;                     // 台の高さ・お菓子の太さ
      const dai = new T.Mesh(new T.BoxGeometry(0.56, Y - 0.03, 0.3), toonMat('#a77a4c'));
      dai.position.y = (Y - 0.03) / 2; okashi.add(dai);
      const ita = new T.Mesh(new T.BoxGeometry(0.62, 0.03, 0.34), toonMat('#c79a63'));
      ita.position.y = Y - 0.015; okashi.add(ita);
      const kawa = new T.Mesh(new T.BoxGeometry(0.5, 0.008, 0.24), toonMat('#dcc08e'));
      kawa.position.y = Y + 0.004; kawa.rotation.y = 0.12; okashi.add(kawa);
      const body = new T.Mesh(new T.CapsuleGeometry(R, 0.3, 6, 16), toonMat('#5c2c2a'));
      body.rotation.z = Math.PI / 2; body.scale.set(1, 1, 0.85); body.position.set(-0.04, Y + R, 0); okashi.add(body);
      const cut = new T.Mesh(new T.CylinderGeometry(R, R, 0.05, 18), toonMat('#5c2c2a'));
      cut.rotation.z = Math.PI / 2; cut.position.set(0.2, Y + R, 0.04); okashi.add(cut);
      const mame = new T.SphereGeometry(1, 6, 4), parts = [];
      for (let i = 0; i < 22; i++) {               // 小豆のつぶ(時雨の雨つぶに見立てた、と伝わる)
        const a = (i * 2.4) % (Math.PI * 2);
        parts.push([mame, [-0.22 + (i / 21) * 0.36, Y + R + Math.sin(a) * R * 0.92, Math.cos(a) * R * 0.8], [0.012, 0.012, 0.012]]);
      }
      for (let i = 0; i < 5; i++) parts.push([mame, [0.228, Y + R + Math.sin(i * 1.3) * R * 0.6, 0.04 + Math.cos(i * 1.3) * R * 0.6], [0.011, 0.011, 0.011]]);
      okashi.add(new T.Mesh(merged(parts), toonMat('#2e1513', false)));
    }
    okashi.visible = false;
    sc.add(okashi);

    // 場所
    const sets = {};      // 名 → {root, pt(名)→Vector3, yaw(名), water, movers}
    let cur = null;       // いまの場所
    let kaiNow = null;
    // 重い機械では、場所のふちどりを消して、こまかさを1にする(それでも重ければ、絵だけにする)
    let karui = false;
    const setLines = root => root.traverse(o => { if (o.isMesh && karui) noLine(o.material); });
    function karuku() {
      karui = true;
      if (renderer.getPixelRatio() > 1) renderer.setPixelRatio(1);
      Object.values(sets).forEach(s => s && setLines(s.root));
    }
    async function loadSet(name) {
      if (sets[name]) return sets[name];
      const g = await L.loadAsync(BASE + 'basho/' + name + '.glb');
      toonify(g.scene);
      setLines(g.scene);
      g.scene.updateMatrixWorld(true);
      const pt = {}, yaw = {};
      g.scene.traverse(o => {
        if (!o.isMesh && o.name && o !== g.scene) {
          pt[o.name] = new T.Vector3().setFromMatrixPosition(o.matrixWorld);
          yaw[o.name] = new T.Euler().setFromQuaternion(o.getWorldQuaternion(new T.Quaternion()), 'YXZ').y;
        }
      });
      const movers = {};
      g.scene.traverse(o => { if (/^ugoku_/.test(o.name)) movers[o.name] = o; });
      const yuge = Object.keys(pt).filter(n => /^yuge/.test(n)).map(n => pt[n]);
      g.scene.visible = false;
      sc.add(g.scene);
      sets[name] = { name, root: g.scene, pt, yaw, movers, yuge, shizuku: 'shizuku' in pt };
      return sets[name];
    }
    function useSet(s) {
      if (cur === s) return;
      if (cur) cur.root.visible = false;
      cur = s;
      s.root.visible = true;
      const pm = s.pt.pos_m || new T.Vector3(-0.45, 0.04, 0), pd = s.pt.pos_d || new T.Vector3(0.55, 0, 0);
      M.position.copy(pm); M.rotation.y = s.pt.pos_m ? s.yaw.pos_m : -0.8;
      D.position.copy(pd); D.rotation.y = s.pt.pos_d ? s.yaw.pos_d : Math.PI + 0.55;
      D.userData.home = pd.clone();
      drop.visible = s.shizuku;
      shM.position.set(pm.x + 0.02, pm.y + 0.006, pm.z);
      camCache.clear();
    }
    const SORA = {
      asa: { fog: '#e6f4fb', amb: [1, 1, 1, 0.76], dir: [1, 0.98, 0.94, 0.24] },
      hiru: { fog: '#d9f0ff', amb: [1, 1, 1, 0.74], dir: [1, 1, 1, 0.26] },
      yugata: { fog: '#ffd9a8', amb: [1, 0.93, 0.86, 0.7], dir: [1, 0.82, 0.62, 0.3] },
      yoru: { fog: '#26344f', amb: [0.62, 0.68, 0.9, 0.62], dir: [0.7, 0.78, 1, 0.2] },
      fuyu: { fog: '#e8eef3', amb: [0.96, 0.98, 1, 0.78], dir: [0.95, 0.97, 1, 0.2], near: 5, far: 34 },
    };
    let soraNow = '';
    function useSora(s) {
      if (s === soraNow) return;
      soraNow = s;
      const v = SORA[s] || SORA.hiru;
      sc.fog.color.set(v.fog);
      sc.fog.near = v.near || 16; sc.fog.far = v.far || 90;
      amb.color.setRGB(v.amb[0], v.amb[1], v.amb[2]); amb.intensity = v.amb[3] * Math.PI;
      dl.color.setRGB(v.dir[0], v.dir[1], v.dir[2]); dl.intensity = v.dir[3] * Math.PI;
      stars.visible = s === 'yoru';
      clouds.visible = s !== 'yoru';
    }

    // 2人の目当ての点(場所の点から。体が動いても、カメラはゆらさない)
    const rotY = (v, a) => new T.Vector3(v.x * Math.cos(a) + v.z * Math.sin(a), v.y, -v.x * Math.sin(a) + v.z * Math.cos(a));
    function keyPts(who) {
      if (who === 'm') {
        const a = M.rotation.y, p = M.position;
        return {
          all: [[0, 0, 0], [0.2, 0.74, 0], [0.52, 0.6, 0], [-0.22, 0.15, 0], [0.1, 0.3, 0.12], [0.1, 0.3, -0.12]].map(v => p.clone().add(rotY(new T.Vector3(...v), a))),
          face: [[0.2, 0.74, 0], [0.52, 0.6, 0], [0.12, 0.47, 0], [0.2, 0.55, 0.1]].map(v => p.clone().add(rotY(new T.Vector3(...v), a))),
          head: p.clone().add(rotY(new T.Vector3(0.22, 0.6, 0), a)), front: rotY(new T.Vector3(1, 0, 0), a),
        };
      }
      const a = D.rotation.y, p = D.position, s = 1.2;
      return {
        all: [[0.3, 0, 0], [-0.33, 0, 0], [0.03, 0.17, 0], [0, -0.1, 0]].map(v => p.clone().add(rotY(new T.Vector3(...v).multiplyScalar(s), a))),
        face: [[0.29, 0, 0], [0.05, 0.1, 0], [0.05, -0.08, 0], [-0.1, 0.0, 0]].map(v => p.clone().add(rotY(new T.Vector3(...v).multiplyScalar(s), a))),
        head: p.clone().add(rotY(new T.Vector3(0.2, 0.02, 0).multiplyScalar(s), a)), front: rotY(new T.Vector3(1, 0, 0), a),
      };
    }
    const okashiPos = () => new T.Vector3((M.position.x + D.position.x) / 2 + 0.02, Math.min(M.position.y, 0.0), Math.max(M.position.z, D.position.z) + 0.32);
    // 画面の「あいている所」(字幕と札をよける)。NDC(-1〜1)
    function safeBox(kind) {
      const wide = cam.aspect > 1.05;
      // スマホ(たて長)は、上に札、下に字幕が出るので、まん中より少し下に入れる
      // 下のはしは、字幕の上(はばのせまいスマホでは字幕が3行になるので、そのぶん上げる)
      if (kind === 'yori') return wide ? [-0.92, 0.08, -0.5, 0.78] : [-0.82, 0.82, subNDC + 0.03, 0.24];
      // はじめと終わりの画面は、上に題、まん中にボタンが出るので、2人は下の帯に入れる
      if (kind === 'owari') return wide ? [-0.9, 0.9, -0.93, -0.47] : [-0.86, 0.86, -0.93, -0.5];
      return wide ? [-0.94, 0.94, -0.55, 0.62] : [-0.92, 0.92, subNDC, 0.2];
    }
    let subNDC = -0.47;
    function measureSub() {
      // 30字くらいのせりふが、いまの字の大きさで何行になるかから、字幕の上のはしを出す
      const fs = parseFloat(getComputedStyle(subEl).fontSize) || 16;
      const inner = boxW * 0.94 - 34;
      const lines = Math.min(3, Math.max(1, Math.ceil(33 / Math.max(8, Math.floor(inner / fs)))));
      const h = lines * fs * 1.85 + 26;
      const frac = (boxH * 0.03 + h + 8) / Math.max(1, boxH);
      return Math.min(-0.2, Math.max(-0.6, -1 + 2 * frac));
    }
    // 点の群れを、決めた向きから、あいている所に入れるカメラ
    function frame(points, dir, box, pad = 1.08) {
      dir = dir.clone().normalize();
      const C = new T.Vector3();
      points.forEach(p => C.add(p));
      C.multiplyScalar(1 / points.length);
      const up0 = new T.Vector3(0, 1, 0);
      const r = new T.Vector3().crossVectors(up0, dir).normalize();
      const u = new T.Vector3().crossVectors(dir, r).normalize();
      let amin = 1e9, amax = -1e9, bmin = 1e9, bmax = -1e9;
      for (const p of points) {
        const q = p.clone().sub(C);
        amin = Math.min(amin, q.dot(r)); amax = Math.max(amax, q.dot(r));
        bmin = Math.min(bmin, q.dot(u)); bmax = Math.max(bmax, q.dot(u));
      }
      const tv = Math.tan(T.MathUtils.degToRad(cam.fov / 2)), th = tv * cam.aspect;
      const [xl, xr, yb, yt] = box;
      const d = Math.max((amax - amin) * pad / ((xr - xl) / 2 * th * 2), (bmax - bmin) * pad / ((yt - yb) / 2 * tv * 2), 0.35);
      const ac = (amin + amax) / 2, bc = (bmin + bmax) / 2;
      const tgt = C.clone().add(r.clone().multiplyScalar(ac - (xl + xr) / 2 * d * th)).add(u.clone().multiplyScalar(bc - (yb + yt) / 2 * d * tv));
      return { pos: tgt.clone().add(dir.multiplyScalar(d)), tgt };
    }
    const camCache = new Map();
    // frame() は「平らに見た」ときの計算。近い物ほど大きく写るので、実際にうつして、はみ出た分だけ直す(4回)
    const camT = new T.PerspectiveCamera();
    function fitP(points, dir, box, pad = 1.08) {
      const p = frame(points, dir, box, pad);
      camT.fov = cam.fov; camT.aspect = cam.aspect; camT.near = 0.05; camT.far = 200; camT.updateProjectionMatrix();
      const [xl, xr, yb, yt] = box;
      const tv = Math.tan(T.MathUtils.degToRad(cam.fov / 2)), th = tv * cam.aspect;
      for (let it = 0; it < 4; it++) {
        camT.position.copy(p.pos); camT.lookAt(p.tgt); camT.updateMatrixWorld();
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (const q of points) {
          const v = q.clone().project(camT);
          x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
        }
        const k = Math.max((x1 - x0) * pad / (xr - xl), (y1 - y0) * pad / (yt - yb), 0.05);
        const dist = p.pos.distanceTo(p.tgt);
        const r = new T.Vector3().setFromMatrixColumn(camT.matrixWorld, 0), u = new T.Vector3().setFromMatrixColumn(camT.matrixWorld, 1);
        const sh = r.multiplyScalar(((x0 + x1) / 2 - (xl + xr) / 2) * dist * th).add(u.multiplyScalar(((y0 + y1) / 2 - (yb + yt) / 2) * dist * tv));
        p.pos.add(sh); p.tgt.add(sh);
        p.pos.copy(p.tgt.clone().add(p.pos.clone().sub(p.tgt).multiplyScalar(k)));
      }
      return p;
    }
    function shotPose(name) {
      const key = name + '|' + cam.aspect.toFixed(3);
      if (camCache.has(key)) return camCache.get(key);
      const km = keyPts('m'), kd = keyPts('d');
      let p;
      const front = new T.Vector3(0, 0.16, 1);
      if (name === 'futari') p = fitP([...km.all, ...kd.all], front, safeBox('futari'), 1.12);
      else if (name === 'm') p = fitP(km.face, km.front.clone().multiplyScalar(0.55).add(new T.Vector3(0, 0.08, 1)), safeBox('yori'), 1.9);
      else if (name === 'mm') p = fitP(km.face, km.front.clone().multiplyScalar(0.75).add(new T.Vector3(0, 0.05, 1)), safeBox('yori'), 1.3);
      else if (name === 'd') p = fitP(kd.face, kd.front.clone().multiplyScalar(0.55).add(new T.Vector3(0, 0.3, 1)), safeBox('yori'), 2.1);
      else if (name === 'dd') p = fitP(kd.face, kd.front.clone().multiplyScalar(0.8).add(new T.Vector3(0, 0.22, 1)), safeBox('yori'), 1.5);
      else if (name === 'kata_m') {       // メモうのかたごしに、であゆ
        const dir = kd.head.clone().sub(km.head).setY(0).normalize().multiplyScalar(-1).add(new T.Vector3(0, 0.22, 0)).add(rotY(new T.Vector3(0, 0, 0.5), M.rotation.y));
        p = fitP([...kd.all, km.head], dir, safeBox('futari'), 1.05);
      } else if (name === 'kata_d') {     // であゆのかたごしに、メモう
        const dir = km.head.clone().sub(kd.head).setY(0).normalize().multiplyScalar(-1).add(new T.Vector3(0, 0.3, 0)).add(new T.Vector3(0, 0, 0.6));
        p = fitP([...km.face, kd.head, km.all[0]], dir, safeBox('futari'), 1.1);
      } else if (name === 'owari') {
        // はじめと終わり: 2人を下に小さめに入れ、うしろに場所を見せる(向きは、その場所の引きのカメラを、低くしたもの)
        const dir = cur && cur.pt.cam_hiki ? (() => { const c0 = km.all[0].clone().add(kd.all[0]).multiplyScalar(0.5); const v = cur.pt.cam_hiki.clone().sub(c0).setY(0).normalize(); return v.setY(0.12); })() : new T.Vector3(0, 0.12, 1);
        p = fitP([...km.all, ...kd.all], dir, safeBox('owari'), 1.04);
      } else if (name === 'hiki' && cur && cur.pt.cam_hiki) {
        // 引き: 2人と、その場所の目当て(天守・橋など)が、どちらも入る所まで下がる
        const c0 = new T.Vector3(); [...km.all, ...kd.all].forEach(q => c0.add(q)); c0.multiplyScalar(1 / (km.all.length + kd.all.length));
        const two = [...km.all, ...kd.all], dir = cur.pt.cam_hiki.clone().sub(c0);
        const pts = [...two];
        if (cur.pt.mokuhyo && cur.pt.mokuhyo.distanceTo(c0) < 14) pts.push(cur.pt.mokuhyo);
        p = fitP(pts, dir, safeBox('futari'), 1.08);
        // 目当てが山の上や遠くにあると、カメラが下がりすぎて、2人が点のようになる。
        // そのときは、2人だけを写す距離の1.9倍で止め、2人が字幕のすぐ上に来るように向ける(目当ては、見えるぶんだけ)
        const two1 = fitP(two, dir, safeBox('futari'), 1.12), dF = two1.pos.distanceTo(two1.tgt);
        if (p.pos.distanceTo(p.tgt) > dF * 2) {
          const D = dF * 1.9, tv = Math.tan(T.MathUtils.degToRad(cam.fov / 2));
          const want = safeBox('futari')[2] + (cam.aspect > 1.05 ? 0.32 : 0.26);
          const tgt = c0.clone(); tgt.y -= want * D * tv;
          p = { pos: tgt.clone().add(dir.clone().normalize().multiplyScalar(D)), tgt };
        }
      } else if (cur && cur.pt['cam_' + name.replace(/^x:/, '')]) { const n = 'cam_' + name.replace(/^x:/, ''); p = { pos: cur.pt[n].clone(), tgt: cur.pt[n + '_t'].clone() }; }
      else if (name === 'hiki') { const f = fitP([...km.all, ...kd.all], front, safeBox('futari'), 2.6); p = f; }
      else if (name === 'okashi') {
        const o = okashiPos();
        p = fitP([km.head, kd.head, o.clone().add(new T.Vector3(-0.3, 0.3, 0.17)), o.clone().add(new T.Vector3(0.3, 0.3, 0.17)), o.clone().add(new T.Vector3(0, 0.46, 0))], new T.Vector3(0, 0.5, 1), safeBox('futari'), 1.1);
      }
      else p = fitP([...km.all, ...kd.all], front, safeBox('futari'), 1.12);
      camCache.set(key, p);
      return p;
    }
    // カメラの表 kai.cam: [[時刻, ショット, なめらかにうつる秒]]。ショットの中では、ゆっくり寄る
    // 終わったら、さいごのショットから、終わりの画面のショットへ、ゆっくりうつる
    let endAt = null;
    function camAt(t, time) {
      if (state !== 'end') { endAt = null; return camPlay(t, time); }
      if (endAt === null) endAt = time;
      const a = camPlay(t, time), o = shotPose('owari');
      const k = reduce ? 1 : ease(clamp((time - endAt) / 1.4, 0, 1));
      return { pos: a.pos.clone().lerp(o.pos, k), tgt: a.tgt.clone().lerp(o.tgt, k) };
    }
    function camPlay(t, time) {
      const list = kaiNow && kaiNow.cam.length ? kaiNow.cam : [[0, 'futari', 0]];
      const live = state === 'play' || state === 'pause' || state === 'end';
      if (!live) {
        const p = shotPose('owari');
        const sway = reduce ? 0 : Math.sin(time * 0.3) * 0.04;
        return { pos: p.pos.clone().add(new T.Vector3(sway, 0, 0)), tgt: p.tgt.clone() };
      }
      let i = 0;
      for (let k = 0; k < list.length; k++) if (t >= list[k][0]) i = k;
      const at = list[i][0], next = i + 1 < list.length ? list[i + 1][0] : (kaiNow.dur || at + 8);
      const one = (k, tt) => {
        const [a0, nm] = list[k];
        const n1 = k + 1 < list.length ? list[k + 1][0] : (kaiNow.dur || a0 + 8);
        const p = shotPose(nm);
        const q = clamp((tt - a0) / Math.max(0.5, n1 - a0), 0, 1);
        const push = reduce ? 0 : (nm.startsWith('x:') || nm === 'hiki' ? 0.05 : 0.07) * ease(q);
        const off = p.pos.clone().sub(p.tgt);
        const side = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), off).normalize().multiplyScalar(reduce ? 0 : off.length() * 0.035 * (q - 0.5) * (k % 2 ? 1 : -1));
        return { pos: p.tgt.clone().add(off.multiplyScalar(1 - push)).add(side), tgt: p.tgt.clone() };
      };
      const now = one(i, t);
      const bl = list[i][2] || 0;
      if (bl > 0 && i > 0 && t < at + bl) {
        const prev = one(i - 1, at);
        const k = ease((t - at) / bl);
        return { pos: prev.pos.lerp(now.pos, k), tgt: prev.tgt.lerp(now.tgt, k) };
      }
      void next;
      return now;
    }

    // 大きさ
    let W = 0, H = 0;
    let subCheck = 0;
    // 大きさは ResizeObserver で受けとる(毎コマ clientWidth を読むと、そのたびに画面の組み立てをやりなおすので重い)
    let boxW = glBox.clientWidth, boxH = glBox.clientHeight;
    if ('ResizeObserver' in window) new ResizeObserver(es => { const r = es[0].contentRect; boxW = Math.round(r.width); boxH = Math.round(r.height); subCheck = 0; }).observe(glBox);
    function fit() {
      const w = boxW, h = boxH;
      if (--subCheck <= 0) {                  // 「字を大きく」で字幕の大きさが変わるので、ときどき測りなおす(2秒に1回)
        subCheck = 120;
        const v = measureSub();
        if (Math.abs(v - subNDC) > 0.02) { subNDC = v; camCache.clear(); }
      }
      if (!w || !h || (w === W && h === H)) return;
      W = w; H = h;
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.fov = cam.aspect < 0.8 ? 38 : 32;
      cam.updateProjectionMatrix();
      camCache.clear();
    }

    // 時刻で決める、ことがら(fx)
    function fxAt(kind, t) {
      // kai.fx: [[時刻, 種類, 値]]。その時刻より前で、いちばん新しい物の値(0〜1)へ、なめらかにうつる
      let v = 0, prevV = 0, at = -99, dur = 1;
      for (const [a, k, val, d] of kaiNow ? kaiNow.fx : []) if (k === kind && t >= a) { prevV = v; v = val; at = a; dur = d || 1; }
      return prevV + (v - prevV) * ease((t - at) / dur);
    }

    const api = {
      async setKai(j) {
        kaiNow = j;
        const names = [...new Set(j.basho.map(b => b[1]))];
        await Promise.all(names.map(loadSet));
        if (kaiNow !== j) return;
        useSet(sets[j.basho[0][1]]);
        useSora(j.basho[0][2] || 'hiru');
        camCache.clear();
      },
      reset() {
        for (const who of ['m', 'd']) {
          const c = chars[who];
          for (const n of ['unazuku', 'furu', 'kashige', 'yubisasu', 'hane', 'haneru']) if (c.act[n]) c.act[n].stop();
          c.swim = -9; c.gest = {};
        }
      },
      gesture(who, name, at) {
        const c = chars[who];
        if (!c) return;
        if (name === 'oyogu' && who === 'd') { c.swim = at; return; }
        const n = c.act[name] ? name : ALT[who][name];
        const a = c.act[n];
        if (!a) return;
        a.reset(); a.setEffectiveWeight(1); a.play();
        if (who === 'd' && n === 'haneru') c.gest.haneru = at;
      },
      slowCb: null,
      watchSpeed(cb) { this.slowCb = cb; this.frames = []; },
      frame(t, time, dt) {
        fit();
        const live = state === 'play' || state === 'pause';
        // 場所(回の中で変わる)
        if (kaiNow) {
          const b = bashoAtK(kaiNow, live ? t : 0);
          if (sets[b[1]]) { useSet(sets[b[1]]); useSora(b[2] || 'hiru'); }
        }
        const sp = live ? speakerAt(t) : '';
        for (const who of ['m', 'd']) {
          const c = chars[who], A = c.act;
          const v = mouthAt(who, t);
          if (A.kuchi) A.kuchi.time = Math.min(0.99, v * (who === 'm' ? 0.85 : 0.95)) * A.kuchi.getClip().duration;
          // まばたき(時刻で決める。笑う目のときは、しない)
          const k = kaoAt(who, live ? t : time);
          const bt = (live ? t : time) + (who === 'm' ? 0.7 : 0);
          const per = 3.1 + (who === 'm' ? 0.6 : 0), ph = (bt % per) / 0.16;
          const b = ph < 1 ? (ph < 0.5 ? ph * 2 : 2 - ph * 2) : 0;
          if (A.mabataki) A.mabataki.time = Math.min(0.99, Math.max(0, b * (1 - k.me_warai))) * A.mabataki.getClip().duration;
          for (const [n, val] of Object.entries(k)) setMorph(c, n, val);
          // 話す人はこちらを見る。聞く人は相手を見る
          const lookWant = sp === who ? 0.45 : sp ? 0.0 : 0.2;
          c.look += (lookWant - c.look) * Math.min(1, dt * 3);
          if (A.muku) A.muku.time = Math.min(0.99, c.look) * A.muku.getClip().duration;
          const bw = sp === who ? 0.25 + v * 0.45 : 0;
          c.bounce += (bw - c.bounce) * Math.min(1, dt * 8);
          if (A.hazumi) A.hazumi.time = Math.min(0.99, c.bounce) * A.hazumi.getClip().duration;
          if (who === 'd') {
            const home = D.userData.home || D.position;
            const q = (t - c.swim) / 2.2;
            const bob = cur && cur.shizuku ? Math.sin(time * 1.6) * 0.025 : 0;
            if (live && q >= 0 && q < 1) {
              const ang = q * Math.PI * 2;
              D.position.set(home.x + Math.sin(ang) * 0.16, home.y + bob, home.z - (1 - Math.cos(ang)) * 0.12);
              gd.scene.rotation.y = -Math.sin(ang) * 0.9;
              if (A.oyogu) { A.oyogu.setEffectiveWeight(0.9); A.taiki.setEffectiveWeight(0.1); }
            } else {
              D.position.set(home.x, home.y + bob, home.z);
              gd.scene.rotation.y = 0;
              if (A.oyogu) { A.oyogu.setEffectiveWeight(0.35); A.taiki.setEffectiveWeight(0.65); }
            }
          }
          c.mixer.update(dt);
        }
        const water = cur && !cur.shizuku && cur.name !== 'machi';
        // 水の輪: 1.6秒ごと(時刻で)。はねたときは、しぶき
        const dp = D.position;
        rings.forEach((r, i) => {
          const a = ((time + i * 1.6) % 9.6) / 1.8;
          r.visible = water && !reduce && a < 1;
          r.position.set(dp.x, 0.005, dp.z);
          r.scale.setScalar(1 + a * 1.6);
          ringMat[i].opacity = 0.85 * (1 - a);
        });
        const hT = chars.d.gest.haneru;
        drops.forEach((d, i) => {
          const tt = live && hT != null ? t - hT - (i < 9 ? 0.05 : 1.1) : -1;
          if (!water || tt < 0 || tt > 0.6) { d.visible = false; return; }
          const a = (i % 9 / 9) * Math.PI * 2;
          const vx = Math.cos(a) * 0.35, vy = 0.75 + (i % 3) * 0.18, vz = Math.sin(a) * 0.25;
          d.visible = true;
          d.position.set(dp.x + vx * tt, vy * tt - 1.6 * tt * tt, dp.z + vz * tt);
        });
        glints.visible = water;
        if (water) {
          for (let i = 0; i < 16; i++) {
            const u = ((time * (0.05 + (i % 4) * 0.012) + i * 0.137) % 1);
            gP.set(dp.x - 1.6 + u * 4.2, 0.004, dp.z - 1.4 + ((i * 0.53) % 2.4) - 0.3 * Math.sin(i));
            gS.set(0.1 + (i % 3) * 0.04, 0.014, 1);
            glints.setMatrixAt(i, gM.compose(gP, gQ, gS));
          }
          glints.instanceMatrix.needsUpdate = true;
          glintMat.opacity = 0.55;
        }
        // 湯気・霧
        let pi = 0;
        const usePuff = (pos, size, op) => {
          if (pi >= puffs.length) return;
          const s = puffs[pi++];
          s.visible = op > 0.01;
          s.position.copy(pos);
          s.scale.setScalar(size);
          s.material.opacity = op;
        };
        if (cur && cur.yuge.length && !reduce) {
          cur.yuge.forEach((y0, k) => {
            for (let i = 0; i < 5; i++) {
              const u = ((time * 0.35 + i / 5 + k * 0.13) % 1);
              usePuff(new T.Vector3(y0.x + Math.sin(u * 5 + i) * 0.06, y0.y + u * 0.75, y0.z), 0.18 + u * 0.3, Math.sin(Math.PI * u) * 0.55);
            }
          });
        }
        const kf = cur && cur.pt.kiri_hajime ? fxAt('kiri', t) : 0;
        if (kf > 0.01) {
          // 霧は、2人のうしろ(川の上)を、海の方へ流れる。カメラの前には出さない(2人が白くかすまないように)
          const a = cur.pt.kiri_hajime.clone(), b = cur.pt.kiri_owari;
          a.z = Math.min(a.z, Math.min(M.position.z, D.position.z) - 1.3);
          for (let i = 0; i < 40; i++) {
            const u = ((t * 0.04 + i / 40) % 1);
            const p = a.clone().lerp(b, u);
            p.x += Math.sin(i * 2.3) * 2.6; p.y = 0.2 + (i % 5) * 0.18 + Math.sin(u * 9 + i) * 0.05;
            usePuff(p, 1.4 + (i % 4) * 0.5, kf * 0.62 * Math.min(1, u * 6) * Math.min(1, (1 - u) * 5));
          }
        }
        for (; pi < puffs.length; pi++) puffs[pi].visible = false;
        // きりのこ(霧の子)
        const kn = cur && cur.pt.kiri_hajime ? fxAt('kirinoko', t) : 0;
        kiri.visible = kn > 0.01;
        if (kiri.visible) {
          const base = M.position.clone().lerp(D.position, 0.5).add(new T.Vector3(0.15, 0.85, -0.6));
          kiri.position.set(base.x + Math.sin(t * 0.8) * 0.12, base.y + Math.sin(t * 2.1) * 0.05, base.z);
          kiri.rotation.z = Math.sin(t * 1.3) * 0.12;
          kiri.scale.setScalar(Math.max(0.01, kn));
        }
        // 志ぐれ(ぽんと出る)
        const ok = fxAt('shigure', t);
        okashi.visible = ok > 0.01;
        if (okashi.visible) {
          okashi.position.copy(okashiPos());
          const pop = reduce ? 1 : Math.min(1, ok * 1.15) - Math.max(0, ok * 1.15 - 1) * 1.0;
          okashi.scale.setScalar(Math.max(0.01, pop));
        }
        // 動く部品(橋)
        if (cur && cur.movers.ugoku_ha) {
          const h = fxAt('hashi', t);
          cur.movers.ugoku_ha.rotation.z = h * Math.PI / 2;
          if (cur.movers.ugoku_omori) cur.movers.ugoku_omori.rotation.z = h * Math.PI / 2 * 0.6;
        }
        if (cur && cur.movers.ugoku_sen) cur.movers.ugoku_sen.visible = !kaiNow || !kaiNow.fx.some(x => x[1] === 'sen') || fxAt('sen', t) > 0.5;
        clouds.children.forEach((g, i) => { g.position.x = g.userData.x0 + ((time * (0.12 + i * 0.03)) % 40) - 20; });
        // カメラ
        const cp = camAt(t, time);
        cam.position.copy(cp.pos);
        cam.lookAt(cp.tgt);
        if (drop.visible) dropRim.lookAt(cam.position);       // しずくのふちは、いつもカメラに向ける
        fx.render(sc, cam);
        if (this.slowCb && this.frames) {
          this.frames.push(dt);
          if (this.frames.length === (karui ? 75 : 50)) {    // はじめは早めに(約2〜3秒)、軽くしたあとは長めにはかる
            const f = this.frames.slice(karui ? 15 : 10), avg = f.reduce((a, b) => a + b, 0) / f.length;
            if (DBG) window.__kvAvg = (window.__kvAvg || []).concat([+(avg * 1000).toFixed(1)]);
            if (!karui && avg > 0.038) { karuku(); this.frames = []; }   // 26コマ/秒に足りない → 軽くして、もう一度はかる
            else {
              const cb = this.slowCb; this.slowCb = null; this.frames = null;
              if (avg > 0.055) cb();
            }
          }
        }
      },
    };
    function bashoAtK(j, t) { let b = j.basho[0]; for (const x of j.basho) if (t >= x[0]) b = x; return b; }
    return api;
  }

  // ---------------------------------------------------------------
  // 毎コマ
  // ---------------------------------------------------------------
  let visible = true;
  const loop = {
    raf: 0, prev: 0, time: 0,
    wake() { if (!this.raf) { this.prev = performance.now(); this.raf = requestAnimationFrame(n => this.step(n)); } },
    step(now) {
      this.raf = 0;
      const dt = Math.min(0.1, Math.max(0, (now - this.prev) / 1000));
      this.prev = now;
      this.time += dt;
      const t = audio.currentTime || 0;
      if (state === 'play' || state === 'pause') tick(t);
      overlays(t);
      if (mode === '3d' && scene) scene.frame(t, this.time, dt);
      else flatPose.frame(t, now);
      const keep = visible && !document.hidden && (state === 'play' || mode === '3d');
      if (keep) this.raf = requestAnimationFrame(n => this.step(n));
    },
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) loop.wake(); }).observe(stage);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loop.wake(); });
  if ('ResizeObserver' in window) new ResizeObserver(() => loop.wake()).observe(stage);

  // はじめ
  const first = decodeURIComponent(location.hash.slice(1));
  pick(order.includes(first) ? first : order[0], false);
  setMode('flat');
  if (!reduce) load3d(false);
  else { loadEl.textContent = '「動きをへらす」の設定なので、絵だけで見ます。「3Dで見る」で、3Dにもできます。'; loadEl.hidden = false; setTimeout(() => { loadEl.hidden = true; }, 6000); }
  loop.wake();
}
