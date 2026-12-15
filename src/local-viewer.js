const scene=document.querySelector('a-scene');
const sky=document.querySelector('#sky');
const input=document.querySelector('#local-panorama');
const button=document.querySelector('#enter-vr');
const status=document.querySelector('#status');
let currentURL=null,currentTexture=null,serial=0;
const say=text=>{status.textContent=text;};
input.addEventListener('change',async()=>{
  const file=input.files?.[0]; if(!file)return;
  const attempt=++serial;
  button.disabled=true;
  say('Verificando panorama local…');
  const url=URL.createObjectURL(file);
  try{
    if(!['image/jpeg','image/png'].includes(file.type))throw new Error('Selecione um JPEG ou PNG.');
    if(file.size>64*1024*1024)throw new Error('Arquivo muito grande. Use JPEG de até 64 MiB.');
    const image=new Image();image.src=url;await image.decode();
    if(image.width!==image.height*2)throw new Error('O panorama precisa ter proporção 2:1. Uma foto convencional não é um panorama esférico.');
    if(!window.AFRAME)throw new Error('O visualizador não carregou. Recarregue a página.');
    if(!scene.hasLoaded)await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{scene.removeEventListener('loaded',loaded);reject(new Error('O visualizador não iniciou. Recarregue a página.'));},20000);
      function loaded(){clearTimeout(timer);resolve();}
      scene.addEventListener('loaded',loaded,{once:true});
    });
    if(image.width>scene.renderer.getContext().getParameter(scene.renderer.getContext().MAX_TEXTURE_SIZE))throw new Error('A imagem excede a resolução suportada por este dispositivo.');
    if(attempt!==serial){URL.revokeObjectURL(url);return;}
    // A-Frame's legacy asset parser does not recognize blob URLs as image URLs.
    // Decode locally, then upload the image directly to its underlying Three material.
    const texture=new AFRAME.THREE.Texture(image);
    texture.colorSpace=AFRAME.THREE.SRGBColorSpace;
    texture.needsUpdate=true;
    scene.renderer.initTexture(texture);
    const material=sky.getObject3D('mesh').material;
    material.map=texture;material.color.set('#ffffff');material.needsUpdate=true;
    sky.dataset.localSource=url;
    if(currentTexture)currentTexture.dispose();
    currentTexture=texture;
    if(currentURL)URL.revokeObjectURL(currentURL);
    currentURL=url;
    const supported=!!navigator.xr&&await navigator.xr.isSessionSupported('immersive-vr').catch(()=>false);
    button.disabled=!supported;
    say(`Panorama local pronto: ${image.width} × ${image.height}. ${supported?'Entre em VR para explorar.':'Arraste para explorar. VR disponível no Quest em HTTPS.'}${image.width>4096?' Esta resolução usa mais memória; se houver instabilidade, escolha a versão 4K.':''}`);
  }catch(error){URL.revokeObjectURL(url);say(error.message||'Não foi possível abrir este arquivo.');}
});
button.addEventListener('click',async()=>{
  try{await scene.enterVR();}catch{say('Não foi possível iniciar VR. Verifique as permissões do navegador.');}
});
scene.addEventListener('enter-vr',()=>document.body.classList.add('immersive'));
scene.addEventListener('exit-vr',()=>document.body.classList.remove('immersive'));
document.querySelector('#hide-panel').addEventListener('click',()=>{
  document.body.classList.add('clear');document.querySelector('#show-panel').hidden=false;
});
document.querySelector('#show-panel').addEventListener('click',()=>{
  document.body.classList.remove('clear');document.querySelector('#show-panel').hidden=true;
});
window.addEventListener('pagehide',()=>{if(currentURL)URL.revokeObjectURL(currentURL);if(currentTexture)currentTexture.dispose();});
