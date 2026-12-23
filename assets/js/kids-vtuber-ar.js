// こども大洲「机の上に、メモうとであゆ」(kids/ar.html)。
// model-viewer(Apache License 2.0。assets/kids-3d/lib/LICENSE-model-viewer.txt)を、このサイトの写しから読む。
// 圧縮した形の読み手(Draco・KTX2・Lottie)は、外のサイトから取りに行く作りなので、置き場をこのサイトの中にしておく。
// (Meshopt の読み手は、置き場を書くと、使わなくても読みに行くので書かない。書かなければ読まない)
// (2人の形は圧縮を使っていないので、読み手は使わない。外へは何も取りに行かない)
const LIB = new URL('../kids-3d/lib/', import.meta.url).href;
self.ModelViewerElement = Object.assign(self.ModelViewerElement || {}, {
  dracoDecoderLocation: LIB,
  ktx2TranscoderLocation: LIB,
  lottieLoaderLocation: LIB + 'none.js',
});
import(LIB + 'model-viewer.min.js').then(() => {
  const mv = document.querySelector('model-viewer');
  const note = document.querySelector('[data-ar-note]');
  if (!mv) return;
  mv.addEventListener('load', () => {
    if (note) note.textContent = mv.canActivateAR ? '「机の上に出す」をおすと、カメラの画面になります。' : 'この端末では、画面の中で2人を回して見られます(ARは、AR の使えるスマホ・タブレットで)。';
  });
  mv.addEventListener('error', () => { if (note) note.textContent = '2人を読みこめませんでした。'; });
}).catch(() => {
  const note = document.querySelector('[data-ar-note]');
  if (note) note.textContent = 'この端末では、見られませんでした。';
});
