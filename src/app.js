const scene = document.querySelector('a-scene');
const panorama = document.querySelector('#panorama');
const button = document.querySelector('#enter-vr');
const status = document.querySelector('#status');
let ready = false;
let supported = false;
let failed = false;
const say = message => { status.textContent = message; };
function updateButton() {
  button.disabled = !ready || !supported;
  button.textContent = supported ? 'Entrar em realidade virtual ↗' : 'Explore arrastando a paisagem';
}
async function checkXR() {
  if (!window.isSecureContext) {
    say('VR exige HTTPS. Abra o endereço publicado no navegador do Quest.');
  } else {
    try { supported = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr'); }
    catch { supported = false; }
    say(supported ? 'Quest detectado. Pronto para entrar em VR.' : 'Modo computador disponível. Para VR, abra esta página no Meta Quest.');
  }
  updateButton();
}
const sky = document.querySelector('#sky');
const textureReady = new Promise(resolve => {
  if (sky.getObject3D('mesh')?.material?.map?.image?.complete) resolve();
  else sky.addEventListener('materialtextureloaded', resolve, { once: true });
});
async function initialize() {
  try { await panorama.decode(); }
  catch { failed = true; say('Não foi possível carregar o panorama. Recarregue a página.'); return; }
  if (panorama.naturalWidth !== panorama.naturalHeight * 2) {
    failed = true; say('O panorama precisa ser uma imagem equiretangular 2:1.'); return;
  }
  if (!scene.hasLoaded) await new Promise(resolve => scene.addEventListener('loaded', resolve, { once: true }));
  const gl = scene.renderer.getContext();
  scene.canvas.addEventListener('webglcontextlost', () => {
    ready = false; updateButton(); say('A renderização foi interrompida. Recarregue a página.');
  });
  if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < panorama.naturalWidth) {
    failed = true; say('Este dispositivo não suporta a textura 4K do protótipo.'); return;
  }
  await textureReady;
  ready = true;
  await checkXR();
}
initialize().catch(() => { failed = true; say('Não foi possível iniciar WebGL. Verifique o suporte do navegador.'); });
button.addEventListener('click', async () => {
  try {
    if (scene.is('vr-mode')) await scene.exitVR();
    else await scene.enterVR();
  } catch { say('Não foi possível iniciar VR. Verifique as permissões e tente novamente.'); }
});
scene.addEventListener('enter-vr', () => {
  document.body.classList.add('immersive');
  button.disabled = false; button.textContent = 'Sair de VR';
});
scene.addEventListener('exit-vr', () => {
  document.body.classList.remove('immersive'); updateButton();
});
document.querySelector('#hide-panel').addEventListener('click', () => {
  document.body.classList.add('clear'); document.querySelector('#show-panel').hidden = false;
});
document.querySelector('#show-panel').addEventListener('click', () => {
  document.body.classList.remove('clear'); document.querySelector('#show-panel').hidden = true;
});
setTimeout(() => {
  if (!ready && !failed) say('O ambiente ainda não carregou. Se persistir, recarregue a página e verifique a conexão e o suporte a WebGL.');
}, 25000);
