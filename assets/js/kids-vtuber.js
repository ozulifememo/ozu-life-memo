// こども大洲「メモうとであゆの おおずチャンネル」(kids/channel.html)
// 2人の3Dの形と動きは、Blender の台本(このサイトで作った物)から書き出した assets/kids-3d/*.glb。
// 表示は three.js(assets/kids-3d/lib/three-kids.js。MIT License)。外のサイトからは何も読まない。
// 音は「見る」を押すまで鳴らさない。うごきが重い端末・WebGL の無い端末・「動きをへらす」の設定では、絵だけで見る。
// 回の表(せりふの時刻・動きの合図・札・口の開き)は private-notes/kids/vtuber/make_kai.py が作る assets/kids-3d/kai/<回>.json。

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

  app.hidden = false;
  boxes.forEach(b => b.classList.add('kv-kai--js'));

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
  let curLine = -1, curCard = null;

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
    $$('.kv-card', box).forEach(c => cardBox.appendChild(c.cloneNode(true)));
    const b = picks.find(p => p.dataset.kai === id);
    titleEl.innerHTML = `<span class="kv-title-no">${$('.kv-pick-no', b).innerHTML}</span>${$('.kv-pick-t', b).innerHTML}`;
    if (push) history.replaceState(null, '', '#' + id);
    setState('idle');
    stage.dataset.sora = 'hiru';
    fetch(BASE + 'kai/' + id + '.json').then(r => r.json()).then(j => {
      if (kaiId !== id) return;
      kai = j;
      stage.dataset.sora = j.sora || 'hiru';
      audio.src = BASE + 'kai/' + id + '.mp3';
      audio.load();
      if (scene) scene.setProps(j.props || []);
    }).catch(() => { subEl.textContent = 'この回を読みこめませんでした。'; });
    resetPlayback();
  }
  picks.forEach(b => b.addEventListener('click', () => { pick(b.dataset.kai, true); stage.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }));

  function resetPlayback() {
    evIdx = 0; lastT = -1; curLine = -1; curCard = null;
    subEl.innerHTML = '';
    subEl.className = 'kv-sub';
    $$('.kv-card', cardBox).forEach(c => c.classList.remove('is-on'));
    progBar.style.width = '0%';
    pose.reset();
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
    if (playing) loop.wake();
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

  // 時刻 t のときの字幕・札・合図
  function tick(t) {
    if (!kai) return;
    if (t < lastT - 0.05) { evIdx = 0; curLine = -1; curCard = null; $$('.kv-card', cardBox).forEach(c => c.classList.remove('is-on')); }
    lastT = t;
    if (state === 'play' || state === 'pause') titleEl.hidden = t > kai.head - 0.1;
    progBar.style.width = (Math.min(1, t / kai.dur) * 100).toFixed(2) + '%';
    // 字幕: そのせりふの頭から、次のせりふの頭まで(最後は少しのこす)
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
    // 札
    let cc = null;
    for (const [at, id] of kai.cards) if (t >= at) cc = id === '-' ? null : id;
    if (cc !== curCard) {
      curCard = cc;
      $$('.kv-card', cardBox).forEach(c => c.classList.toggle('is-on', c.dataset.card === cc));
    }
    // 動きの合図
    while (evIdx < kai.ev.length && kai.ev[evIdx][0] <= t) {
      const [at, who, act] = kai.ev[evIdx++];
      if (t - at < 0.6) pose.gesture(who, act);
    }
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

  // ---------------------------------------------------------------
  // 絵だけで見る(軽い形)
  // ---------------------------------------------------------------
  const FLAT = {
    m: { base: 'memou-warau', unazuku: 'memou-warau', furu: 'memou-hello', kashige: 'memou-kashige', yubisasu: 'memou-yubisasu', hane: 'memou-banzai' },
    d: { base: 'ayu-futsu', unazuku: 'ayu-kirakira', furu: 'ayu-yorokobu', kashige: 'ayu-kangaeru', haneru: 'ayu-haneru', oyogu: 'ayu-swim', hane: 'ayu-haneru' },
  };
  // 絵のファイルは、どれも正方形の紙のまん中に、絵ごとにちがう枠(viewBox)で描いてある。
  // 枠を知っていれば、2人の座標(メモうは足が y=180、であゆは体のまん中が y=0)をそろえて置ける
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
    let K, ox, oy;                                  // 座標1つぶんの画素、と、座標の原点の画面の場所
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
    gesture(who, act) { if (mode === '3d' && scene) scene.gesture(who, act); else flatPose.set(who, act); },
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
      scene.setProps(kai ? kai.props || [] : []);
      loadEl.hidden = true;
      setMode('3d');
      if (!byHand) scene.watchSpeed(() => { setMode('flat', 'うごきが重かったので、絵だけで見るにしました。「3Dで見る」で、もどせます。'); });
    } catch (e) {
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
    const cam = new T.PerspectiveCamera(30, 1, 0.05, 40);
    const amb = 0.74;
    sc.add(new T.AmbientLight(0xffffff, amb * Math.PI));
    const dl = new T.DirectionalLight(0xffffff, (1 - amb) * Math.PI);
    dl.position.set(1.2, 2.5, 3);
    sc.add(dl);
    const grad = new T.DataTexture(new Uint8Array([0, 255]), 2, 1, T.RedFormat);
    grad.minFilter = grad.magFilter = T.NearestFilter;
    grad.needsUpdate = true;
    const fx = new T.OutlineEffect(renderer, { defaultThickness: 0.0035, defaultColor: [0.03, 0.05, 0.07] });
    const toonMat = (hex, outline = true) => {
      const m = new T.MeshToonMaterial({ color: new T.Color(hex), gradientMap: grad });
      if (!outline) m.userData.outlineParameters = { visible: false };
      return m;
    };
    const toonify = obj => obj.traverse(o => {
      if (o.isMesh) { const c = o.material.color.clone(); o.material = new T.MeshToonMaterial({ color: c, gradientMap: grad }); o.frustumCulled = false; }
    });

    // 川原の景色(このページで作る簡単な形)
    const world = new T.Group();
    sc.add(world);
    const bank = new T.Mesh(new T.BoxGeometry(5, 0.16, 14), toonMat('#a8c98a'));
    bank.position.set(-2.48, -0.04, 2.3);
    world.add(bank);
    const edge = new T.Mesh(new T.BoxGeometry(0.06, 0.12, 14), toonMat('#8fb276'));
    edge.position.set(0.03, -0.05, 2.3);
    world.add(edge);
    const water = new T.Mesh(new T.PlaneGeometry(7, 14), toonMat('#b6d6ea', false));
    water.rotation.x = -Math.PI / 2;
    water.position.set(3.5, -0.02, 2.3);
    world.add(water);
    const far = new T.Mesh(new T.BoxGeometry(14, 0.14, 2.5), toonMat('#a8c98a'));
    far.position.set(0, -0.03, -5.4);
    world.add(far);
    const hill = (x, z, rx, ry, rz, hex) => {
      const h = new T.Mesh(new T.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), toonMat(hex));
      h.scale.set(rx, ry, rz); h.position.set(x, 0, z);
      world.add(h);
      return h;
    };
    hill(-2.6, -7.2, 2.6, 1.15, 1.2, '#8fbf86');
    hill(0.4, -8.4, 3.4, 1.55, 1.3, '#a3c9a0');
    hill(3.4, -7.0, 2.4, 0.95, 1.1, '#93c18a');
    hill(-0.9, -6.4, 1.4, 0.6, 0.8, '#9ccc8c');
    const glints = [];
    for (let i = 0; i < 7; i++) {
      const g = new T.Mesh(new T.CircleGeometry(1, 20), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
      g.material.userData.outlineParameters = { visible: false };
      g.rotation.x = -Math.PI / 2;
      g.scale.set(0.09 + (i % 3) * 0.03, 0.012, 1);
      g.position.set(0.35 + (i * 0.37) % 1.4, -0.015, -0.6 + ((i * 0.53) % 1.2));
      g.userData.v = 0.05 + (i % 4) * 0.015;
      world.add(g);
      glints.push(g);
    }
    // 大洲城の回: 遠くの山の上に、四重の天守のかたち
    const shiro = new T.Group();
    {
      const stone = new T.Mesh(new T.CylinderGeometry(0.2, 0.27, 0.16, 4), toonMat('#b9b2a6'));
      stone.rotation.y = Math.PI / 4; stone.position.y = 0.08; shiro.add(stone);
      let y = 0.16, w = 0.26;
      for (let i = 0; i < 4; i++) {
        const h = i === 0 ? 0.12 : 0.085;
        const wall = new T.Mesh(new T.BoxGeometry(w, h, w * 0.82), toonMat('#f6f5f2'));
        wall.position.y = y + h / 2; shiro.add(wall);
        const roof = new T.Mesh(new T.ConeGeometry(w * 0.86, 0.07, 4), toonMat('#4a5866'));
        roof.rotation.y = Math.PI / 4; roof.scale.z = 0.82; roof.position.y = y + h + 0.03; shiro.add(roof);
        y += h + 0.05; w *= 0.78;
      }
      shiro.position.set(-0.35, 0.5, -6.4);
      shiro.scale.setScalar(0.8);
      shiro.visible = false;
      world.add(shiro);
    }
    // いもたきの回: メモうの横に、里芋(なべは置かない)
    const imo = new T.Group();
    for (const [x, z, s] of [[-0.2, 0.3, 1], [-0.09, 0.36, 0.85], [-0.28, 0.4, 0.9]]) {
      const m = new T.Mesh(new T.SphereGeometry(0.05, 14, 10), toonMat('#8b6a4c'));
      m.scale.set(s, s * 1.25, s); m.position.set(x, 0.04 + 0.06 * s, z);
      imo.add(m);
      const ring = new T.Mesh(new T.TorusGeometry(0.046 * s, 0.004, 5, 24), toonMat('#6e5038', false));
      ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.04 + 0.075 * s, z);
      imo.add(ring);
    }
    imo.visible = false;
    world.add(imo);

    // 2人
    const L = new T.GLTFLoader();
    const [gm, gd] = await Promise.all([L.loadAsync(BASE + 'memou.glb'), L.loadAsync(BASE + 'deayu.glb')]);
    toonify(gm.scene); toonify(gd.scene);
    const M = gm.scene, D = gd.scene;
    M.position.set(-0.42, 0.04, 0);
    M.rotation.y = -0.8;
    D.position.set(0.5, 0.05, -0.02);
    D.rotation.y = Math.PI + 0.55;
    D.scale.setScalar(1.2);
    sc.add(M, D);

    const chars = {};
    for (const [who, g, obj] of [['m', gm, M], ['d', gd, D]]) {
      const mixer = new T.AnimationMixer(obj);
      const clips = Object.fromEntries(g.animations.map(c => [c.name, c]));
      const act = {};
      const base = mixer.clipAction(clips.taiki);
      base.play();
      act.taiki = base;
      if (clips.oyogu) { act.oyogu = mixer.clipAction(clips.oyogu); act.oyogu.play(); act.oyogu.setEffectiveWeight(0.35); base.setEffectiveWeight(0.65); }
      // 足し算の動きは、写してから作る(glb の中で、動きどうしが同じ数字の並びを分け合っていることがある。
      // そのまま作りかえると、ふつうの動きの骨の位置まで0になり、体が消える)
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
      chars[who] = { mixer, act, obj, look: 0, bounce: 0, blinkAt: 1 + Math.random() * 2, blink: -1, swim: 0, home: obj.position.clone() };
    }
    const ALT = { m: { haneru: 'hane', oyogu: 'unazuku' }, d: { hane: 'haneru', yubisasu: 'furu' } };

    // 水の輪と、しぶき
    const ripples = [];
    const ringGeo = new T.TorusGeometry(0.12, 0.005, 5, 40);
    function ripple(x, z) {
      const r = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
      r.material.userData.outlineParameters = { visible: false };
      r.rotation.x = -Math.PI / 2; r.position.set(x, -0.01, z);
      r.userData.age = 0;
      sc.add(r); ripples.push(r);
    }
    const drops = [];
    const dropGeo = new T.SphereGeometry(0.016, 8, 6);
    const dropMat = toonMat('#d3e6f0');
    function splash(x, z) {
      for (let i = 0; i < 9; i++) {
        const d = new T.Mesh(dropGeo, dropMat);
        const a = (i / 9) * Math.PI * 2;
        d.position.set(x, 0.0, z);
        d.userData.v = new T.Vector3(Math.cos(a) * 0.35, 0.75 + (i % 3) * 0.18, Math.sin(a) * 0.25);
        sc.add(d); drops.push(d);
      }
      ripple(x, z);
    }

    // 大きさ
    let W = 0, H = 0;
    function fit() {
      const w = glBox.clientWidth, h = glBox.clientHeight;
      if (!w || !h || (w === W && h === H)) return;
      W = w; H = h;
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    }
    // カメラ: 2人(よこ -0.65〜0.85・高さ 0〜0.8)が、下の字幕をよけた所に入るように
    function placeCam(time, sp) {
      const tv = Math.tan(T.MathUtils.degToRad(cam.fov / 2));
      const top = 0.86, bottom = cam.aspect < 1 ? -0.26 : -0.36;
      const S = Math.max(0.8 / (top - bottom), 0.8 / (0.96 * cam.aspect));
      const d = S / tv, lookY = -bottom * S;
      const want = sp === 'm' ? -0.05 : sp === 'd' ? 0.05 : 0;
      placeCam.dx = (placeCam.dx || 0) + (want - (placeCam.dx || 0)) * 0.02;
      const sway = reduce ? 0 : Math.sin(time * 0.25) * 0.02;
      cam.position.set(0.1 + placeCam.dx + sway, lookY + d * 0.12, d);
      cam.lookAt(0.1 + placeCam.dx * 0.6, lookY, 0);
    }

    const api = {
      reset() {
        for (const who of ['m', 'd']) {
          const c = chars[who];
          for (const n of ['unazuku', 'furu', 'kashige', 'yubisasu', 'hane', 'haneru']) if (c.act[n]) c.act[n].stop();
          c.swim = 0;
        }
      },
      gesture(who, name) {
        const c = chars[who];
        if (!c) return;
        if (name === 'oyogu' && who === 'd') { c.swim = 2.2; ripple(c.obj.position.x, c.obj.position.z); return; }
        const n = c.act[name] ? name : ALT[who][name];
        const a = c.act[n];
        if (!a) return;
        a.reset(); a.setEffectiveWeight(1); a.play();
        if (who === 'd' && n === 'haneru') { splash(c.obj.position.x, c.obj.position.z); setTimeout(() => splash(c.obj.position.x, c.obj.position.z), 1050); }
      },
      setProps(list) { shiro.visible = list.includes('shiro'); imo.visible = list.includes('imo'); },
      slowCb: null,
      watchSpeed(cb) { this.slowCb = cb; this.frames = []; },
      frame(t, time, dt) {
        fit();
        const sp = state === 'play' || state === 'pause' ? speakerAt(t) : '';
        for (const who of ['m', 'd']) {
          const c = chars[who], A = c.act;
          // 口
          const v = mouthAt(who, t);
          if (A.kuchi) A.kuchi.time = Math.min(0.99, v * (who === 'm' ? 0.85 : 0.95)) * A.kuchi.getClip().duration;
          // まばたき
          c.blinkAt -= dt;
          if (c.blinkAt <= 0 && c.blink < 0) { c.blink = 0; c.blinkAt = 2.2 + Math.random() * 3.2; }
          let b = 0;
          if (c.blink >= 0) { c.blink += dt; const p = c.blink / 0.16; b = p < 0.5 ? p * 2 : 2 - p * 2; if (p >= 1) { c.blink = -1; b = 0; } }
          if (A.mabataki) A.mabataki.time = Math.min(0.99, Math.max(0, b)) * A.mabataki.getClip().duration;
          // 話す人はこちらを見る。聞く人は相手を見る
          const lookWant = sp === who ? 0.45 : sp ? 0.0 : 0.2;
          c.look += (lookWant - c.look) * Math.min(1, dt * 3);
          if (A.muku) A.muku.time = Math.min(0.99, c.look) * A.muku.getClip().duration;
          // はずむ(声の大きさに合わせて、少しだけ)
          const bw = sp === who ? 0.25 + v * 0.45 : 0;
          c.bounce += (bw - c.bounce) * Math.min(1, dt * 8);
          if (A.hazumi) A.hazumi.time = Math.min(0.99, c.bounce) * A.hazumi.getClip().duration;
          // であゆが、ぐるっと泳ぐ
          if (who === 'd') {
            if (c.swim > 0) {
              c.swim = Math.max(0, c.swim - dt);
              const p = 1 - c.swim / 2.2, ang = p * Math.PI * 2;
              c.obj.position.set(c.home.x + Math.sin(ang) * 0.16, c.home.y, c.home.z - (1 - Math.cos(ang)) * 0.12);
              c.obj.rotation.y = Math.PI + 0.55 - Math.sin(ang) * 0.9;
              if (A.oyogu) { A.oyogu.setEffectiveWeight(0.9); A.taiki.setEffectiveWeight(0.1); }
            } else {
              c.obj.position.copy(c.home);
              c.obj.rotation.y = Math.PI + 0.55;
              if (A.oyogu) { A.oyogu.setEffectiveWeight(0.35); A.taiki.setEffectiveWeight(0.65); }
            }
          }
          c.mixer.update(dt);
        }
        // 水
        for (const g of glints) { g.position.x += g.userData.v * dt; if (g.position.x > 2.2) g.position.x = 0.3; }
        if (!reduce && Math.floor(time / 1.6) !== Math.floor((time - dt) / 1.6)) ripple(chars.d.obj.position.x, chars.d.obj.position.z);
        for (let i = ripples.length - 1; i >= 0; i--) {
          const r = ripples[i];
          r.userData.age += dt;
          const a = r.userData.age / 1.8;
          r.scale.setScalar(1 + a * 1.6);
          r.material.opacity = 0.85 * (1 - a);
          if (a >= 1) { sc.remove(r); r.material.dispose(); ripples.splice(i, 1); }
        }
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.userData.v.y -= 3.2 * dt;
          d.position.addScaledVector(d.userData.v, dt);
          if (d.position.y < -0.03) { sc.remove(d); drops.splice(i, 1); }
        }
        placeCam(time, sp);
        fx.render(sc, cam);
        // うごきが重いか(はじめの3秒ほど)
        if (this.slowCb && this.frames) {
          this.frames.push(dt);
          if (this.frames.length === 75) {
            const f = this.frames.slice(15), avg = f.reduce((a, b) => a + b, 0) / f.length;
            const cb = this.slowCb; this.slowCb = null; this.frames = null;
            if (avg > 0.055) cb();
          }
        }
      },
    };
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
