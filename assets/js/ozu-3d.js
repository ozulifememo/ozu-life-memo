// 大洲を空から飛ぶ 3D。three.js だけで動く(three は同じサイトの中の写しを読む)。
// 押すまで何も読まない。コースごとの設定は下の COURSE。データは assets/ozu-3d/<名前>/。
// 地形と写真は地理院タイル(標高タイル・全国最新写真・全国ランドサットモザイク画像)を加工した物。
// 川の線は国土数値情報(河川データ)を加工した物。霧は絵で、計算した予報ではない。
import * as THREE from "../ozu-3d/three.module.min.js";

const BASE = new URL("../ozu-3d/", import.meta.url).href;
const $ = (s, r = document) => r.querySelector(s);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => { const f = clamp((x - a) / (b - a), 0, 1); return f * f * (3 - 2 * f); };

/* ---------- コース ---------- */
// keys の行 = [秒, u, v, 高さm, 見る u, 見る v, 見る高さm](u・v は模型の中の 0〜1。左上が 0,0)
export const COURSE = {
  asa: {
    dir: "asa", ex: 1.5, fov: 52, sun: [118, 16], sky: ["#7fa8d6", "#f1e7dc"], haze: 0.000036, far: 11000,
    fog: "sou", flow: [0.55, -0.85], fogTop: [[0, 125], [8, 118], [14, 100], [22, 92], [27, 96]],
    sea: { n: [-9, 9], w: [-9, 0.33] }, fade: 0,
    keys: [
      [0, 0.8563, 0.8545, 1500, 0.6173, 0.6135, 0], [3.5, 0.7615, 0.7818, 1150, 0.5794, 0.6271, 0],
      [7, 0.6553, 0.7091, 700, 0.5085, 0.6466, 20], [10, 0.5643, 0.6703, 420, 0.4809, 0.5544, 0],
      ["kawa", 12.2, 19.6, 330, 7, 0.10, 0.78],
      [21.0, 0.3602, 0.2657, 480, 0.2676, 0.1780, 0], [22.6, 0.2385, 0.2589, 680, 0.2676, 0.1780, 0],
      [24.3, 0.1675, 0.2144, 730, 0.2676, 0.1780, 0], [25.8, 0.1433, 0.1253, 790, 0.2676, 0.1780, 0],
      [27, 0.1528, 0.0502, 840, 0.2676, 0.1780, 0],
    ],
    fuda: [["大洲城", 0.5085, 0.6466, 90, 2, 13], ["冨士山", 0.5810, 0.6498, 50, 0, 12], ["東大洲", 0.6363, 0.5679, 140, 0, 9],
      ["神南山", 0.8563, 0.6107, 50, 0, 6], ["長浜大橋", 0.2749, 0.1917, 110, 18.5, 27], ["肱川の河口", 0.2676, 0.1780, 60, 22.5, 27]],
    ji: [[0, "朝の大洲盆地。冷えた空気と霧が、底にたまっている"], [11, "霧は、肱川の谷に沿って流れ下る"], [20, "長浜の河口。海の上の白い霧は、冷たい風が海面を吹いて新しく生まれた霧"]],
  },
  // 肱川あらし。長浜のまわり約8km。高さは本物どおり(1倍)
  arashi: {
    dir: "arashi", ex: 1, fov: 56, near: 2, sun: [122, 13], sky: ["#8fb0d4", "#f3e6d8"], haze: 0.00007, far: 5200, chikai: 60,
    fog: "nagare", sea: { n: [-9, 9], w: [-9, 0.65] }, fade: 1, fadeAt: 0.475, extra: nagare,
    keys: [
      [0, 0.970, 0.860, 640, 0.720, 0.660, 60], [5, 0.850, 0.760, 430, 0.600, 0.550, 60], [10, 0.735, 0.665, 250, 0.500, 0.480, 60],
      [14, 0.655, 0.580, 130, 0.470, 0.450, 50], [18, 0.565, 0.523, 70, 0.420, 0.410, 40], [22, 0.465, 0.449, 46, 0.340, 0.330, 30],
      [26, 0.392, 0.385, 34, 0.326, 0.313, 16], [29, 0.345, 0.333, 27, 0.290, 0.275, 14], [31.5, 0.300, 0.288, 48, 0.225, 0.230, 6],
      [34.5, 0.235, 0.245, 130, 0.150, 0.290, 0], [38, 0.165, 0.205, 230, 0.250, 0.315, 0], [42, 0.120, 0.130, 330, 0.310, 0.310, 30], [46, 0.105, 0.085, 400, 0.310, 0.300, 40],
    ],
    fuda: [["長浜大橋(赤橋)", 0.3258, 0.3132, 30, 0, 99], ["肱川の河口", 0.296, 0.2875, 30, 30, 99]],
    ji: [[0, "盆地にたまった冷たい空気と霧が、肱川の谷へ流れこむ"], [12, "いちばん狭い谷。風はここで強くなる"], [18, "霧の中を、風といっしょに下る"],
      [27, "長浜大橋(赤橋)をこえて、海へ"], [34, "上から来た霧は、海へ出る所で消えていく。海の上に広がる霧は、冷たい風が暖かい海面を吹いて、新しく生まれた霧"]],
    views: [
      { na: "橋のそばから", p: [0.3165, 0.3045, 9], l: [0.349, 0.3375, 62], ji: "長浜大橋(赤橋)の下手の川の上から、風の来る上流を見る" },
      { na: "霧の中", p: [0.500, 0.4865, 60], l: [0.420, 0.410, 44], ji: "谷を流れる霧の中。川の上 約60m" },
      { na: "山の上から", p: [0.372, 0.412, 300], l: [0.275, 0.248, 0], ji: "河口の南の山の上から、霧が海へ出ていくのを見下ろす" },
      { na: "海の上から", p: [0.205, 0.190, 40], l: [0.330, 0.320, 20], ji: "沖から河口を見る。霧と風は、こちらへ向かってくる" },
    ],
  },
  // 源流から河口まで。川の線は国土数値情報でたどれる約87km
  kawa: {
    dir: "kawa", ex: 1.5, fov: 54, sun: [128, 34], sky: ["#5f9bd6", "#e3ecf2"], haze: 0.000030, far: 9000, chikai: 500,
    fog: null, sea: { n: [-9, 9], w: [-9, 0.355] }, fade: 1, tokeru: 1, akari: 0.74, extra: kawasen, kyori: true, farAt: [106, 60000], hazeAt: [[96, 0.00003], [112, 0.000012]],
    kawaTobu: { byou: 116, nara: 20, ue: 620, yohaku: 280, saki: 4600, tooru: [4, 98],
      hajime: [9, [0.372, 0.500, 1250], [0.362, 0.580, 250]],
      owari: [94.5, [99, 0.222, 0.066, 900, 0.150, 0.130, 0], [104, 0.140, 0.040, 1900, 0.190, 0.210, 0], [110, 0.085, 0.000, 3600, 0.330, 0.330, 0], [116, 0.070, -0.050, 6200, 0.430, 0.480, 0]] },
    fuda: [["鳥坂峠(源流)", 0.4, 0.4, 120], ["野村ダム", "62.3", 0, 90], ["鹿野川ダム", "44", 0, 90], ["河辺川が合流", "42", 0, 90], ["小田川が合流", "36", 0, 90],
      ["大洲城", 0.4, 0.4, 90], ["矢落川が合流", "15", 0, 90], ["長浜大橋(赤橋)", "0.5", 0, 90]],
    ji: [[0, ""]],
    jiKm: [[99, "源流は西予市の鳥坂峠。標高460m"], [80, "川は、はじめ南へ。海から遠ざかる向きに流れる"], [63, "野村ダム"], [58, "谷を曲がりながら、向きを北へ変える"],
      [45, "鹿野川ダム"], [40, "山あいを抜けて、小田川と合わさる"], [27, "谷がひらけて、大洲盆地へ"], [17, "盆地の出口で、矢落川が合わさる"], [10, "もう一度、山にはさまれた谷へ"], [2.5, "長浜大橋をくぐると、伊予灘"]],
    jiAt: [[106, "ふり返ると、たどってきた川が見える。源流から河口まで、まっすぐなら18km"]],
  },
};

/* ---------- 部品 ---------- */
const FRAG_END = "\n#include <colorspace_fragment>\n";
function makeNoise() {
  const S = 256, d = new Uint8Array(S * S), g = new Float32Array(S * S);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [cell, amp] of [[32, 0.55], [16, 0.28], [8, 0.17]]) {
    const n = S / cell, grid = new Float32Array(n * n).map(rnd);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy);
      const fx = gx - x0, fy = gy - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = grid[(y0 % n) * n + (x0 % n)], b = grid[(y0 % n) * n + ((x0 + 1) % n)];
      const c = grid[((y0 + 1) % n) * n + (x0 % n)], e = grid[((y0 + 1) % n) * n + ((x0 + 1) % n)];
      g[y * S + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + e) * sx * sy);
    }
  }
  for (let i = 0; i < S * S; i++) d[i] = clamp(g[i] * 255, 0, 255);
  const t = new THREE.DataTexture(d, S, S, THREE.RedFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}
const lerpKeys = (list, t) => {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 0; i < list.length - 1; i++) if (t <= list[i + 1][0]) return list[i][1] + (list[i + 1][1] - list[i][1]) * smooth(list[i][0], list[i + 1][0], t);
  return list[list.length - 1][1];
};

/* ---------- 流れる霧(肱川あらし)。やわらかい雲の絵を、川の道にそって流す ---------- */
function nagare(o) {
  const { THREE, scene, meta, W, N, H, P, U, own, FRAG_END, small } = o;
  const kw = meta.kawa, L = kw.length, step = meta.step_m, sea = 4200, kawaL = (L - 1) * step, all = kawaL + sea, M = 512;
  // 道: 川すじ → 河口から沖(北西)へまっすぐ
  const last = P(kw[L - 1][0], kw[L - 1][1], 0), dir = P(kw[L - 1][0], kw[L - 1][1], 0).sub(P(kw[L - 14][0], kw[L - 14][1], 0)).normalize();
  const hf = THREE.DataUtils.toHalfFloat, raw = [];
  for (let i = 0; i < M; i++) { const d = i / (M - 1) * all; if (d <= kawaL) { const x = d / step, j = Math.min(L - 2, x | 0), f = x - j; raw.push(P(kw[j][0] + (kw[j + 1][0] - kw[j][0]) * f, kw[j][1] + (kw[j + 1][1] - kw[j][1]) * f, 0)); } else raw.push(last.clone().addScaledVector(dir, d - kawaL)); }
  const line = raw.map((_, i) => { const a = new THREE.Vector3(); let n = 0; for (let j = Math.max(0, i - 7); j <= Math.min(M - 1, i + 7); j++) { a.add(raw[j]); n++; } return a.divideScalar(n); });
  const d = new Uint16Array(M * 4); line.forEach((p, i) => { d[i * 4] = hf(p.x); d[i * 4 + 1] = hf(p.z); d[i * 4 + 3] = hf(1); });
  const mk = (arr, w, h, fmt) => { const t = own(new THREE.DataTexture(arr, w, h, fmt, THREE.HalfFloatType)); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const path = mk(d, M, 1, THREE.RGBAFormat);
  const hh = new Uint16Array(N * N); for (let i = 0; i < hh.length; i++) hh[i] = hf(H(i));
  const hTex = mk(hh, N, N, THREE.RedFormat);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const A = small ? 520 : 820, B = small ? 480 : 800, n = A + B, a = new Float32Array(n * 4), b = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const umi = i >= A; a.set([rnd(), rnd() * 2 - 1, rnd(), umi ? 1 : 0], i * 4); b.set([rnd(), rnd(), rnd() * 6.283, rnd()], i * 4); }
  const g = own(new THREE.InstancedBufferGeometry()); g.instanceCount = n;
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("a", new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute("b", new THREE.InstancedBufferAttribute(b, 4));
  U.path = { value: path }; U.hTex = { value: hTex }; U.mouth = { value: kawaL / all }; U.all = { value: all };
  const m = own(new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 a,b; uniform sampler2D path; uniform float time,mouth,all; varying vec2 vQ; varying vec3 vW; varying vec4 vR; varying float vA,vS;
      void main(){
        float umi=a.w; float v=mix(24.0,17.0,umi)*(0.8+0.4*b.x)/all;
        float s0=mix(0.0,mouth-0.24,umi), s1=mix(mouth+0.10,1.0,umi);
        float f=fract(a.x+time*v/(s1-s0)); float s=mix(s0,s1,f);
        vec2 c=texture2D(path,vec2(s,0.5)).rg, e=texture2D(path,vec2(min(s+0.012,1.0),0.5)).rg-texture2D(path,vec2(max(s-0.012,0.0),0.5)).rg;
        vec2 t=normalize(e+1e-4), nn=vec2(-t.y,t.x);
        float de=max(s-mouth,0.0)*all;
        float haba=mix(mix(330.0,150.0,smoothstep(0.25,mouth,s))+de*0.45, 78.0+de*0.66, umi);
        float side=a.y*haba+sin(time*0.13+b.z)*18.0;
        float h=mix(4.0+a.z*a.z*mix(190.0,120.0,smoothstep(0.3,mouth,s)), 3.0+a.z*a.z*(22.0+de*0.022), umi);
        float r=mix(70.0+90.0*b.y, 58.0+75.0*b.y+de*0.040, umi);
        vec3 w=vec3(c.x+nn.x*side,h,c.y+nn.y*side);
        vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        vec3 ne=normalize(cross(vec3(0.0,1.0,0.0),rt)); float hira=umi*smoothstep(0.03,0.30,abs(normalize(cameraPosition-w).y));
        w+=rt*position.x*r*1.55+mix(up*mix(0.62,0.42,umi),ne*1.25,hira)*position.y*r;
        vQ=position.xy; vW=w; vR=b; vS=umi;
        vA=mix(smoothstep(0.0,0.05,f)*(1.0-smoothstep(mouth-0.05,mouth+0.075,s))*0.30, smoothstep(0.0,0.10,f)*pow(1.0-f,0.8)*(1.0-0.55*abs(a.y))*0.50, umi);
        vA*=1.0-0.45*smoothstep(mouth-0.30,mouth-0.04,s)*(1.0-smoothstep(mouth,mouth+0.04,s));
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0);
      }`,
    fragmentShader: `precision highp float; uniform sampler2D noise,hTex; uniform float hw,haze,fogOn,time; uniform vec3 hor; varying vec2 vQ; varying vec3 vW; varying vec4 vR; varying float vA,vS;
      void main(){
        float q=dot(vQ,vQ); if(q>1.0||fogOn<=0.0) discard;
        vec2 u=vQ*vec2(0.17,0.12)+vR.xy*7.0+vec2(time*0.004,0.0);
        float n=texture2D(noise,u).r*0.62+texture2D(noise,u*2.7+vR.zw).r*0.38;
        float al=pow(1.0-q,1.25)*smoothstep(0.26,0.72,n+0.22*(1.0-q));
        vec2 g=vW.xz/(2.0*hw)+0.5; float gh=(g.x<0.0||g.y<0.0||g.x>1.0||g.y>1.0)?0.0:texture2D(hTex,g).r;
        al*=smoothstep(0.0,mix(20.0,5.0,vS),vW.y-gh);
        float d=length(vW-cameraPosition); al*=smoothstep(mix(14.0,8.0,vS),mix(150.0,75.0,vS),d)*vA;
        vec3 c=mix(vec3(0.66,0.72,0.80),vec3(1.0,0.975,0.93),clamp(0.52+vQ.y*0.30+(n-0.5)*0.9+vW.y*0.0012,0.0,1.0));
        c=mix(c,hor,1.0-exp(-d*haze));
        gl_FragColor=vec4(c,al*fogOn);${FRAG_END}}`,
  }));
  const o1 = new THREE.Mesh(g, m); o1.frustumCulled = false; o1.renderOrder = 20; scene.add(o1);

  // 霧の中に入ったときの、まわりの白さ
  o.S.onDraw = (t) => { const c = o.camera.position; let q = 1e9, k = 0; for (let i = 0; i < M; i += 4) { const e = Math.hypot(line[i].x - c.x, line[i].z - c.z); if (e < q) { q = e; k = i; } }
    const s = k / (M - 1), mo = kawaL / all; U.naka.value = U.fogOn.value * (1 - smooth(140, 330, q)) * (1 - smooth(70, 190, c.y)) * (1 - smooth(mo - 0.05, mo + 0.05, s)); };

  // 長浜大橋(赤橋)と新長浜大橋。写真に写っている端と端をむすんだ、かんたんな形
  const aka = own(new THREE.MeshBasicMaterial({ color: "#b5352c" })), kage = own(new THREE.MeshBasicMaterial({ color: "#8e2a24" })), hai = own(new THREE.MeshBasicMaterial({ color: "#a9adb0" }));
  const cube = own(new THREE.BoxGeometry(1, 1, 1));
  const bou = (p, q, w, h, mat) => { const e = new THREE.Mesh(cube, mat); e.position.copy(p).add(q).multiplyScalar(0.5); e.scale.set(w, h, p.distanceTo(q)); e.lookAt(q); scene.add(e); };
  const Q = (p, q, f, side, y) => { const v = p.clone().lerp(q, f), t = q.clone().sub(p).setY(0).normalize(); v.x += -t.z * side; v.z += t.x * side; v.y = y; return v; };
  const a1 = P(0.33252, 0.30095, 0), a2 = P(0.31909, 0.32536, 0), DECK = 8.5, SP = 7;
  bou(Q(a1, a2, 0, 0, DECK), Q(a1, a2, 1, 0, DECK), 6.5, 0.9, hai);
  for (let k = 0; k < SP; k++) {
    const f0 = k / SP, f1 = (k + 1) / SP; bou(Q(a1, a2, f0, 0, -2), Q(a1, a2, f0, 0.01, DECK - 0.5), 5, 5, hai);
    for (const sd of [-3.4, 3.4]) { let pt = Q(a1, a2, f0, sd, DECK); const K = 6;
      for (let i = 1; i <= K; i++) { const f = f0 + (f1 - f0) * i / K, hi = DECK + 6.4 * Math.pow(Math.sin(Math.PI * clamp(i / K, 0.0, 1)), 0.55), top = Q(a1, a2, f, sd, i === K ? DECK : hi), low = Q(a1, a2, f, sd, DECK);
        bou(pt, top, 0.55, 0.55, aka); if (i < K) { bou(low, top, 0.35, 0.35, kage); const n2 = Q(a1, a2, f0 + (f1 - f0) * (i + 1) / K, sd, DECK); if (i < K - 1) bou(top, n2, 0.3, 0.3, kage); } pt = top; }
      bou(Q(a1, a2, f0, sd, DECK), Q(a1, a2, f1, sd, DECK), 0.6, 0.9, aka); }
  }
  const b1 = P(0.30383, 0.28472, 0), b2 = P(0.28699, 0.30303, 0);
  bou(Q(b1, b2, -0.25, 0, 13), Q(b1, b2, 1.15, 0, 13), 11, 1.8, hai);
  for (let k = 0; k <= 4; k++) bou(Q(b1, b2, k / 4, 0, -2), Q(b1, b2, k / 4, 0.01, 12), 4, 6, hai);
}

/* ---------- 川の線(源流から河口まで)。帯にして地面の少し上に置く ---------- */
function kawasen(o) {
  const { THREE, scene, meta, hAt, P, U, own, FRAG_END } = o, kw = meta.kawa, n = kw.length;
  const yoko = new Float32Array(n * 6);
  const p = kw.map(([u, v, l]) => P(u, v, Math.max(l, hAt(u, v)) + 14)), pos = new Float32Array(n * 6), f = new Float32Array(n * 4), id = [];
  for (let i = 0; i < n; i++) {
    const a = p[Math.max(0, i - 2)], b = p[Math.min(n - 1, i + 2)], x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1, w = 30 + 34 * i / n;
    pos.set([p[i].x, p[i].y, p[i].z, p[i].x, p[i].y, p[i].z], i * 6); yoko.set([-z / l, w, x / l, z / l, w, -x / l], i * 6); f.set([i / (n - 1), -1, i / (n - 1), 1], i * 4);
    if (i) id.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  }
  const g = own(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("f", new THREE.BufferAttribute(f, 2)); g.setAttribute("yoko", new THREE.BufferAttribute(yoko, 3)); g.setIndex(id);
  const m = own(new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40,
    vertexShader: "attribute vec2 f; attribute vec3 yoko; varying vec2 vF; varying vec3 vW; void main(){ vF=f; float w=max(yoko.y,distance(position,cameraPosition)*0.0032); vW=position+vec3(yoko.x,0.0,yoko.z)*w; vW.y+=w*0.25; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.0); }",
    fragmentShader: `precision highp float; uniform float haze,time; uniform vec3 hor; varying vec2 vF; varying vec3 vW;
      void main(){ float e=1.0-smoothstep(0.55,1.0,abs(vF.y)); float w=0.5+0.5*sin(vF.x*2600.0-time*5.0);
        vec3 c=mix(vec3(0.05,0.42,0.80),vec3(0.42,0.80,1.0),0.35+0.4*w*w); c=mix(c,hor,1.0-exp(-length(vW-cameraPosition)*haze));
        gl_FragColor=vec4(c,0.88*e);${FRAG_END}}` }));
  const r = new THREE.Mesh(g, m); r.renderOrder = 5; r.frustumCulled = false; scene.add(r);
}

/* ---------- 1つのコースの舞台 ---------- */
export async function makeStage(canvas, labelBox, key, opt = {}) {
  const C = COURSE[key], EX = C.ex, dir = BASE + C.dir + "/";
  const small = opt.small ?? true;
  const renderer = opt.renderer;
  const get = async (n) => { const r = await fetch(dir + n); if (!r.ok) throw new Error(n + " " + r.status); return r; };
  const loader = new THREE.TextureLoader();
  const [meta, hbuf, photo, fogTex] = await Promise.all([
    get("meta.json").then((r) => r.json()), get("h.bin").then((r) => r.arrayBuffer()),
    loader.loadAsync(dir + (small ? "e_s.webp" : "e.webp")), C.fog === "sou" ? loader.loadAsync(dir + "fog.png") : null,
  ]);
  const N = meta.n, W = meta.w, hb = new Uint16Array(hbuf);
  const H = (i) => Math.max(hb[i] / 10 - 100, 0);
  const hAt = (u, v) => {
    const x = clamp(u, 0, 1) * (N - 1), y = clamp(v, 0, 1) * (N - 1), c = Math.min(N - 2, x | 0), r = Math.min(N - 2, y | 0), a = x - c, b = y - r, i = r * N + c;
    return (H(i) * (1 - a) + H(i + 1) * a) * (1 - b) + (H(i + N) * (1 - a) + H(i + N + 1) * a) * b;
  };
  const P = (u, v, alt) => new THREE.Vector3((u - 0.5) * W, alt * EX, (v - 0.5) * W);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(C.fov, 16 / 9, C.near || 20, 120000);
  const garbage = [photo];
  const own = (x) => { garbage.push(x); return x; };

  photo.colorSpace = THREE.SRGBColorSpace; photo.anisotropy = 8;
  if (fogTex) { fogTex.colorSpace = THREE.NoColorSpace; own(fogTex); }
  const noise = own(makeNoise());
  const az = C.sun[0] * Math.PI / 180, el = C.sun[1] * Math.PI / 180;
  const U = {
    photo: { value: photo }, sun: { value: new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)) },
    hor: { value: new THREE.Color(C.sky[1]) }, top: { value: new THREE.Color(C.sky[0]) },
    sea: { value: new THREE.Color().setRGB(...meta.sea.map((x) => x / 255), THREE.SRGBColorSpace) },
    haze: { value: C.haze }, fade: { value: C.fade }, ex: { value: EX }, hw: { value: W / 2 },
    seaN: { value: new THREE.Vector2(...(C.sea.n)) }, seaW: { value: new THREE.Vector2(...(C.sea.w)) },
    fogMask: { value: fogTex }, noise: { value: noise }, fogTop: { value: 0 }, fogOn: { value: 1 }, time: { value: 0 },
    flow: { value: new THREE.Vector2(...(C.flow || [0, 0])) }, naka: { value: 0 }, tokeru: { value: C.tokeru || 0 }, iro: { value: new THREE.Vector3(1.12, 1.03, 0.90) }, akari: { value: C.akari || 0.66 }, fadeAt: { value: C.fadeAt || 0.42 },
  };

  // 地面
  const geo = own(new THREE.PlaneGeometry(W, W, N - 1, N - 1)); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const h = H(i), e = Math.max(Math.abs((i % N) / (N - 1) - 0.5), Math.abs(((i / N) | 0) / (N - 1) - 0.5));
    pos.setY(i, (C.fade ? Math.max(Math.min(h, 1), h * (1 - smooth(0.455, 0.5, e))) : h) * EX);
  }
  geo.computeVertexNormals();
  const add = (g, m) => { own(g); own(m); const o = new THREE.Mesh(g, m); scene.add(o); return o; };
  add(geo, new THREE.ShaderMaterial({
    uniforms: U, defines: C.fog === "sou" ? { SOU: 1 } : {},
    vertexShader: "varying vec2 vUv; varying vec3 vN,vW; void main(){ vUv=uv; vN=normal; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0); }",
    fragmentShader: `precision highp float;
      uniform sampler2D photo,fogMask,noise; uniform float haze,fogTop,fogOn,time,ex,fade,naka,fadeAt,tokeru; uniform vec3 sun,hor,sea,iro; uniform float akari; uniform vec2 flow;
      varying vec2 vUv; varying vec3 vN,vW;
      void main(){
        vec3 c=texture2D(photo,vUv).rgb; vec2 q=abs(vUv-0.5); float edge=max(q.x,q.y);
        float isSea=1.0-smoothstep(0.02,0.4,vW.y/ex);
        c=mix(c,sea,isSea*smoothstep(0.40,0.495,edge));
        c*=mix(vec3(1.0),iro,1.0-isSea)*(akari+0.62*max(dot(normalize(vN),sun),0.0));
        #ifdef SOU
        if(fogOn>0.0){
          float m=texture2D(fogMask,vUv).r; m*=smoothstep(0.06,0.30,m);
          float n=texture2D(noise,vUv*9.0+flow*time*0.012).r*0.6+texture2D(noise,vUv*23.0+flow*time*0.03).r*0.4;
          c=mix(c,vec3(0.93,0.95,0.98),clamp(m*smoothstep(fogTop+6.0,fogTop-46.0,vW.y/ex)*(0.5+0.62*n)*fogOn,0.0,0.86));
        }
        #endif
        float hz=1.0-exp(-length(vW-cameraPosition)*haze);
        vec3 cs=pow(mix(pow(c,vec3(0.4545)),pow(hor,vec3(0.4545)),hz*0.8),vec3(2.2));
        c=mix(mix(c,hor,hz),cs,isSea);
        c=mix(c,hor,mix(fade,tokeru*smoothstep(0.0,0.36,1.0-vUv.y),isSea)*smoothstep(fadeAt,0.497,edge));
        c=mix(c,vec3(0.80,0.83,0.86),naka*(1.0-exp(-length(vW-cameraPosition)*0.0010)));
        gl_FragColor=vec4(c,1.0);${FRAG_END}}`,
  }));
  // 模型の外へ続く海(北と西の沖だけ)
  const sg = new THREE.PlaneGeometry(W * 14, W * 14); sg.rotateX(-Math.PI / 2);
  add(sg, new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: "varying vec3 vW; void main(){ vW=position-vec3(0.0,1.0,0.0); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.0); }",
    fragmentShader: `precision highp float; uniform vec3 sea,sun,hor; uniform float haze,hw; uniform vec2 seaN,seaW; uniform float tokeru; varying vec3 vW;
      void main(){ vec2 g=vW.xz/(2.0*hw)+0.5;
        bool n=g.y<0.002&&g.x>seaN.x&&g.x<seaN.y; bool w=g.x<0.002&&g.y>seaW.x&&g.y<seaW.y; if(!(n||w)) discard;
        vec3 c=sea*(0.62+0.62*max(sun.y,0.0)); float hz=1.0-exp(-length(vW-cameraPosition)*haze);
        c=pow(mix(pow(c,vec3(0.4545)),pow(hor,vec3(0.4545)),hz*0.8),vec3(2.2));
        c=mix(c,hor,tokeru*smoothstep(0.0,0.36,g.y));
        gl_FragColor=vec4(c,1.0);${FRAG_END}}`,
  }));
  // 空
  add(new THREE.SphereGeometry(90000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: "varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: `uniform vec3 top,hor; uniform float naka; varying vec3 vP; void main(){ float y=clamp(normalize(vP).y,0.0,1.0); gl_FragColor=vec4(mix(mix(hor,top,pow(y,0.45)),vec3(0.80,0.83,0.86),naka*(1.0-0.65*smoothstep(0.1,0.9,y))),1.0);${FRAG_END}}`,
  }));

  // 霧(1) うすい板を重ねる。盆地を上から見るコース
  const layers = [];
  if (C.fog === "sou") for (let i = 0; i < 14; i++) {
    const g = new THREE.PlaneGeometry(W, W); g.rotateX(-Math.PI / 2);
    const m = add(g, new THREE.ShaderMaterial({
      uniforms: { fogMask: U.fogMask, noise: U.noise, time: U.time, flow: U.flow, fogOn: U.fogOn, k: { value: i / 13 } }, transparent: true, depthWrite: false,
      vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: `precision highp float; uniform sampler2D fogMask,noise; uniform float time,fogOn,k; uniform vec2 flow; varying vec2 vUv;
        void main(){ float m=texture2D(fogMask,vUv).r;
          vec2 fd=normalize(-flow); vec2 fp=vec2(fd.y,-fd.x);
          float ni=texture2D(noise,vUv*6.0+flow*time*(0.006+0.003*k)+k*0.37).r*0.6+texture2D(noise,vUv*17.0+flow*time*0.014+k*0.71).r*0.4;
          float ns=texture2D(noise,vec2(dot(vUv,fd)*2.6-time*0.022+k*0.13,dot(vUv,fp)*15.0+k*0.29)).r*0.65+texture2D(noise,vec2(dot(vUv,fd)*6.0-time*0.04,dot(vUv,fp)*34.0)).r*0.35;
          float n=mix(ns*0.75+ni*0.25,ni,smoothstep(0.72,0.97,m)); float th=0.16+0.40*k+(1.0-m)*0.6*k;
          float al=smoothstep(0.10,0.36,m)*smoothstep(th,th+0.22,n*0.78+0.22*m)*0.2*mix(0.7,1.0,smoothstep(0.35,0.95,m))*fogOn;
          gl_FragColor=vec4(mix(vec3(0.80,0.84,0.90),vec3(1.0,0.985,0.955),k)*mix(0.885,1.0,smoothstep(0.25,0.8,ni)),al);${FRAG_END}}`,
    }));
    m.renderOrder = 10 + i; layers.push(m);
  }
  const S = { C, meta, yaw: 0, pitch: 0, fog: 1, view: null, f: 0, camera, scene };
  if (C.extra) C.extra({ THREE, scene, meta, W, N, EX, H, hAt, P, U, own, FRAG_END, small, camera, S });

  // カメラの道
  let D, camAt;
  if (C.kawaTobu) {
    // 川すじを上から追う。道はなめらかにし、下の地面にぶつからない高さを先に計算しておく
    const F = C.kawaTobu, kw = meta.kawa, L = kw.length - 1, M = 700, hen = (a, w) => a.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - w); j <= Math.min(a.length - 1, i + w); j++) { const g = 1 - Math.abs(j - i) / (w + 1); s += a[j] * g; n += g; } return s / n; });
    const at = (f, k) => { const x = clamp(f, 0, 1) * L, i = Math.min(L - 1, x | 0); return kw[i][k] + (kw[i + 1][k] - kw[i][k]) * (x - i); };
    const idx = [...Array(M + 1).keys()].map((i) => i / M);
    const us = hen(idx.map((f) => at(f, 0)), F.nara), vs = hen(idx.map((f) => at(f, 1)), F.nara), lv = hen(idx.map((f) => at(f, 2)), F.nara);
    let al = idx.map((_, i) => { let g = 0; for (let j = Math.max(0, i - 6); j <= Math.min(M, i + 6); j++) g = Math.max(g, hAt(us[j], vs[j])); return Math.max(lv[i] + F.ue, g + F.yohaku); });
    al = hen(al, 14);
    const pick = (a, f) => { const x = clamp(f, 0, 1) * M, i = Math.min(M - 1, x | 0); return a[i] + (a[i + 1] - a[i]) * (x - i); };
    D = F.byou;
    const [tA, tB] = F.tooru, susumu = (t) => { const x = clamp((t - tA) / (tB - tA), 0, 1), k = 0.05; return x < k ? x * x / (2 * k) / (1 - k / 2) : (x - k / 2) / (1 - k / 2); };
    const michi = (t, p, l) => { const f = susumu(t), o = F.saki / (meta.step_m * L), back = clamp(f - o * 0.55, 0, 1), fw = clamp(f + o * 0.45, 0, 1);
      p.copy(P(pick(us, back), pick(vs, back), pick(al, back))); l.copy(P(pick(us, fw), pick(vs, fw), pick(lv, fw))); return f; };
    // 終わり: 川の道からそのまま海へ出て、回りながら上がる
    const tE = F.owari[0], ek = [-3, 0].map((d) => { const p = new THREE.Vector3(), l = new THREE.Vector3(); michi(tE + d, p, l); return { t: tE + d, p, l }; })
      .concat(F.owari.slice(1).map((k) => ({ t: k[0], p: P(k[1], k[2], k[3]), l: P(k[4], k[5], k[6]) })));
    const ep = new THREE.CatmullRomCurve3(ek.map((k) => k.p), false, "centripetal"), eL = new THREE.CatmullRomCurve3(ek.map((k) => k.l), false, "centripetal");
    const h1 = P(...F.hajime[1]), h2 = P(...F.hajime[2]);
    camAt = (t, p, l) => { const f = michi(t, p, l);
      if (t < F.hajime[0]) { const e = 1 - smooth(0.5, F.hajime[0], t); p.lerp(h1, e); l.lerp(h2, e); }
      if (t > tE) { let i = 1; while (i < ek.length - 2 && ek[i + 1].t < t) i++; const u = (i + clamp((t - ek[i].t) / (ek[i + 1].t - ek[i].t), 0, 1)) / (ek.length - 1); ep.getPoint(u, p); eL.getPoint(u, l); }
      return f; };
  } else {
    const ks = [];
    for (const k of C.keys) {
      if (k[0] === "kawa") {
        const [, tA, tB, alt, n, from, to] = k, kw = meta.kawa, L = kw.length - 1;
        for (let i = 0; i < n; i++) {
          const j = Math.min(L, Math.round((from + (to - from) * i / (n - 1)) * L)), j2 = Math.min(L, j + Math.round(L * 0.16));
          ks.push({ t: tA + (tB - tA) * i / (n - 1), p: P(kw[j][0], kw[j][1], alt), l: P(kw[j2][0], kw[j2][1], 0) });
        }
      } else ks.push({ t: k[0], p: P(k[1], k[2], k[3]), l: P(k[4], k[5], k[6]) });
    }
    const cp = new THREE.CatmullRomCurve3(ks.map((k) => k.p), false, "centripetal"), cl = new THREE.CatmullRomCurve3(ks.map((k) => k.l), false, "centripetal");
    D = ks[ks.length - 1].t;
    camAt = (t, p, l) => { t = clamp(t, 0, D); let i = 0; while (i < ks.length - 2 && ks[i + 1].t < t) i++;
      const u = (i + (t - ks[i].t) / (ks[i + 1].t - ks[i].t)) / (ks.length - 1); cp.getPoint(u, p); cl.getPoint(u, l); return t / D; };
  }

  // 名前の札
  labelBox.textContent = "";
  const fuda = C.fuda.map(([na, u, v, up, from, to]) => {
    if (meta.basho && meta.basho[na]) [u, v] = meta.basho[na];
    if (typeof u === "string") { const km = +u, i = clamp(Math.round(meta.kawa.length - 1 - km * 1000 / meta.step_m), 0, meta.kawa.length - 1); [u, v] = meta.kawa[i]; }
    const e = document.createElement("div"); e.className = "o3-fuda"; e.textContent = na; labelBox.appendChild(e);
    return { e, p: P(u, v, hAt(u, v) + up), from: from ?? 0, to: to ?? 1e9 };
  });
  // 山の向こうの札は出さない
  const mieru = (p) => { const c = camera.position; for (let i = 1; i < 24; i++) { const f = i / 24, x = c.x + (p.x - c.x) * f, y = c.y + (p.y - c.y) * f, z = c.z + (p.z - c.z) * f; if (hAt(x / W + 0.5, z / W + 0.5) * EX > y + 8) return false; } return true; };

  const look = new THREE.Vector3(), tmp = new THREE.Vector3(), eul = new THREE.Euler(0, 0, 0, "YXZ");
  S.D = D;
  S.draw = (t, ft = t) => {
    const w = canvas.clientWidth, h = canvas.clientHeight, a = w / Math.max(1, h);
    if (S.view) { const v = S.view; camera.position.copy(P(v.p[0], v.p[1], v.p[2])); look.copy(P(v.l[0], v.l[1], v.l[2])); S.f = 0; } else S.f = camAt(t, camera.position, look);
    camera.fov = a < 1 ? Math.min(78, C.fov * (1 + 0.55 * (1 - a) + 0.12)) : C.fov; camera.aspect = a; camera.updateProjectionMatrix();
    camera.lookAt(look);
    if (S.yaw || S.pitch) { eul.setFromQuaternion(camera.quaternion); eul.y += S.yaw; eul.x = clamp(eul.x + S.pitch, -1.45, 1.2); camera.quaternion.setFromEuler(eul); }
    if (C.hazeAt) U.haze.value = lerpKeys(C.hazeAt, t);
    U.time.value = ft; U.fogOn.value = S.fog;
    if (layers.length) { const top = lerpKeys(C.fogTop, t); U.fogTop.value = top; layers.forEach((m, i) => { m.position.y = (top - 62 + 70 * (i / 13)) * EX; m.visible = S.fog > 0; }); }
    if (S.onDraw) S.onDraw(t, ft);
    camera.updateMatrixWorld(); renderer.render(scene, camera);
    const okare = [], far = C.farAt && t > C.farAt[0] ? C.farAt[1] : C.far;
    for (const l of fuda) {
      tmp.copy(l.p).project(camera); const dist = camera.position.distanceTo(l.p);
      const on = tmp.z < 1 && (S.view || (t >= l.from && t <= l.to)) && Math.abs(tmp.x) < 0.94 && tmp.y < 0.86 && tmp.y > -0.8 && dist < far && dist > (C.chikai || 0) && mieru(l.p);
      const sx = (tmp.x + 1) / 2 * w, sy = (1 - tmp.y) / 2 * h, hw2 = l.e.textContent.length * 8 + 12;
      if (on && okare.some((o) => Math.abs(o[0] - sx) < o[2] + hw2 && Math.abs(o[1] - sy) < 32)) { l.e.style.display = "none"; continue; }
      if (on) okare.push([sx, sy, hw2]);
      l.e.style.display = on ? "block" : "none";
      if (on) l.e.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-100%)`;
    }
  };
  S.dispose = () => { garbage.forEach((g) => g.dispose && g.dispose()); labelBox.textContent = ""; };
  S.jiAt = (t) => { if (C.jiAt && t >= C.jiAt[0][0]) return C.jiAt[0][1]; if (C.jiKm) { const km = (1 - S.f) * (meta.kawa.length - 1) * meta.step_m / 1000; let s = ""; for (const [a, j] of C.jiKm) if (km <= a) s = j; return s; } let s = ""; for (const [a, j] of C.ji) if (t >= a) s = j; return s; };
  return S;
}

/* ---------- ページの側 ---------- */
export function start(root) {
  const canvas = $("canvas", root), box = $(".o3-fudas", root), btn = $("[data-o3=play]", root), bar = $("[data-o3=bar]", root);
  const fogB = $("[data-o3=fog]", root), fullB = $("[data-o3=full]", root), ji = $(".o3-ji", root), msg = $(".o3-msg", root), views = $(".o3-views", root), km = $(".o3-km", root);
  const slow = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer = null, S = null, key = "", T = 0, ft = 0, playing = false, last = 0, ratio = Math.min(devicePixelRatio || 1, 1.5), seen = true, raf = 0, cost = 0, frames = 0, turn = 0;
  const say = (s) => { msg.textContent = s; msg.hidden = !s; };
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); };
  const paint = () => {
    S.draw(T, ft); bar.value = T;
    const s = S.view ? S.view.ji : S.jiAt(T); if (ji.textContent !== s) ji.textContent = s;
    if (S.C.kyori) { const n = Math.round((1 - S.f) * (S.meta.kawa.length - 1) * S.meta.step_m / 1000), x = n > 0 ? `河口まで 約${n}km` : "河口"; if (km.textContent !== x) km.textContent = x; }
  };
  const label = () => { btn.textContent = playing ? "止める" : (T >= (S ? S.D : 1) - 0.05 && !(S && S.view) ? "もう一度" : "動かす"); };
  function loop(now) {
    raf = 0; if (!S || !playing || !seen || document.hidden) { last = 0; return; }
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    // 重い端末では、絵のこまかさを下げる
    if (dt) { cost += dt; if (++frames === 30) { if (cost / 30 > 0.045 && ratio > 0.7) { ratio = Math.max(0.7, ratio * 0.75); size(); } cost = frames = 0; } }
    ft += dt; if (!S.view) { T += dt; if (T >= S.D) { T = S.D; playing = false; label(); } }
    paint(); if (playing) raf = requestAnimationFrame(loop);
  }
  const kick = () => { if (!raf && playing) { last = 0; raf = requestAnimationFrame(loop); } };
  const setView = (v) => {
    S.view = v; S.yaw = S.pitch = 0; bar.disabled = !!v;
    views.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.o3v === v)));
    if (!v && T >= S.D) T = ft = 0;
    playing = !slow; label(); paint(); kick();
  };
  async function open(k) {
    const my = ++turn; playing = false; key = k;
    root.classList.add("is-on"); root.classList.remove("is-ready");
    say("読みこみ中…");
    try {
      if (!renderer) { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); }
      if (S) { S.dispose(); S = null; }
      const s = await makeStage(canvas, box, k, { small: Math.min(innerWidth, innerHeight) < 700 || (navigator.connection && navigator.connection.saveData), renderer });
      if (my !== turn) { s.dispose(); return; }
      S = s;
    } catch (e) {
      if (my !== turn) return;
      console.error(e); say("この端末では3Dを出せませんでした。"); return;
    }
    T = ft = 0; bar.max = S.D; km.hidden = !S.C.kyori; fogB.hidden = !S.C.fog; fogB.setAttribute("aria-pressed", "true");
    views.textContent = "";
    if (S.C.views) [{ na: "飛ぶ", v: null }, ...S.C.views.map((v) => ({ na: v.na, v }))].forEach(({ na, v }) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = na; b.o3v = v; b.setAttribute("aria-pressed", String(!v)); b.onclick = () => setView(v); views.appendChild(b);
    });
    views.hidden = !S.C.views;
    size(); say(""); root.classList.add("is-ready"); bar.disabled = false;
    playing = !slow; label(); paint(); kick();
  }
  btn.onclick = () => { if (!S) return; playing = !playing; if (playing && T >= S.D - 0.05 && !S.view) T = ft = 0; label(); kick(); };
  bar.oninput = () => { if (!S) return; playing = false; T = ft = +bar.value; label(); paint(); };
  fogB.onclick = () => { if (!S) return; S.fog = S.fog ? 0 : 1; fogB.setAttribute("aria-pressed", String(!!S.fog)); paint(); };
  // 指やマウスで、まわりを見る(たての動きはページの送りに残す)
  let drag = null;
  canvas.addEventListener("pointerdown", (e) => { if (S) { drag = [e.clientX, e.clientY, S.yaw, S.pitch]; canvas.setPointerCapture(e.pointerId); } });
  canvas.addEventListener("pointermove", (e) => { if (!drag || !S) return; const k = 1.6 / canvas.clientHeight; S.yaw = drag[2] + (e.clientX - drag[0]) * k; if (e.pointerType === "mouse" || root.classList.contains("is-full")) S.pitch = clamp(drag[3] + (e.clientY - drag[1]) * k, -0.9, 0.9); if (!playing) paint(); });
  ["pointerup", "pointercancel"].forEach((n) => canvas.addEventListener(n, () => { drag = null; }));
  canvas.addEventListener("dblclick", () => { if (S) { S.yaw = S.pitch = 0; if (!playing) paint(); } });
  // 画面いっぱい(全画面が使えない iPhone では、ページの中で広げる)
  const full = (on) => { root.classList.toggle("is-full", on); document.documentElement.classList.toggle("o3-lock", on); fullB.textContent = on ? "もどす" : "大きく"; };
  fullB.onclick = () => { const on = !root.classList.contains("is-full"); full(on); if (on) { if (root.requestFullscreen) root.requestFullscreen().catch(() => {}); } else if (document.fullscreenElement) document.exitFullscreen(); };
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) full(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("is-full") && !document.fullscreenElement) full(false); });
  new ResizeObserver(() => { if (S) { size(); paint(); } }).observe(canvas);
  new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen) kick(); }).observe(root);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) kick(); });
  return { open, get key() { return key; }, get S() { return S; }, setT(t, f = t) { playing = false; T = t; ft = f; paint(); }, setView, size: (r) => { ratio = r; size(); } };
}
