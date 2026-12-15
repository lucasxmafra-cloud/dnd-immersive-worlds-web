const catalog=[
  {id:'xl-v1',label:'SDXL V1',file:'entreposto-xl-v1.jpg',description:'Primeiro teste SDXL. Referência frontal preservada; extensões com desfoque e estruturas inconsistentes. Montagem em 4K.'},
  {id:'xl-v2',label:'SDXL V2',file:'entreposto-xl-v2.jpg',description:'Segundo teste SDXL, com maior sobreposição. Versão 4K da montagem 8K; a resolução maior não resolveu o realismo das áreas novas.'},
  {id:'klein-v1',label:'Klein V1',file:'entreposto-klein-v1.jpg',description:'Primeiro teste Klein. Estrutura mais coerente, com tonalidade esverdeada. Referência frontal recolocada; síntese 2K montada em 4K.'},
  {id:'klein-v2',label:'Klein V2',file:'entreposto-klein-v2.jpg',description:'Segundo teste Klein. Piso e disposição dos objetos mais definidos. Referência frontal recolocada; diferenças visíveis na transição. Síntese 2K montada em 4K.'},
  {id:'uniforme',label:'Alternativa mais uniforme',file:'entreposto-uniforme.jpg',description:'Referência aprovada no Quest para presença e continuidade. Derivada de Klein V2, ampliada de 2K para 4K, sem reposição dos pixels da imagem frontal.'},
  {id:'f-sharp',label:'Maior nitidez',file:'entreposto-2f-sharp-4096.jpg',high:'entreposto-2f-sharp-8192.jpg',description:'Ampliação neural da versão uniforme para 8K, sem regenerar a arquitetura. Selecione 8K para comparar o detalhe; o modo 4K usa uma redução da mesma versão.'},
  {id:'f-light',label:'Nitidez + iluminação suave',file:'entreposto-2f-light-4096.jpg',high:'entreposto-2f-light-8192.jpg',description:'Mesma geometria da versão mais nítida, com sombras ligeiramente mais claras. Preserva o caráter quente das lanternas e a luz azulada das janelas. Candidata de combinação sem mudar a perspectiva.'},
  {id:'f-standing',label:'Observador em pé',file:'entreposto-2f-standing-4096.jpg',high:'entreposto-2f-standing-8192.jpg',description:'Tentativa de perspectiva regenerada para observador em pé, com altura solicitada de 1,65 m. A escala não é calibrada e a arquitetura pode variar. A percepção de altura depende do teste no Quest.'}
];
const scene=document.querySelector('a-scene'),sky=document.querySelector('#sky');
const selector=document.querySelector('#scenario'),status=document.querySelector('#status'),vr=document.querySelector('#enter-vr');
const previous=document.querySelector('#previous'),next=document.querySelector('#next');
const quality=document.querySelector('#quality');
let active=-1,serial=0,texture=null,supported=false,ready=false;
function updateVR(){vr.disabled=!ready||!supported;vr.textContent=supported?'Entrar em realidade virtual ↗':'Explore arrastando a paisagem';}
const loaded=scene.hasLoaded?Promise.resolve():new Promise(resolve=>scene.addEventListener('loaded',resolve,{once:true}));
async function show(id,{historyMode='push',requestedQuality=quality.value,fallbackNotice=''}={}){
  const index=catalog.findIndex(item=>item.id===id);if(index<0)return;
  const item=catalog[index],attempt=++serial;
  ready=false;vr.disabled=true;previous.disabled=true;next.disabled=true;
  selector.value=id;status.textContent=`Carregando ${item.label}…`;
  document.querySelector('#description').textContent=item.description;
  try{
    await loaded;if(attempt!==serial)return;
    const started=performance.now(),gl=scene.renderer.getContext();
    const highAvailable=!!item.high&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=8192;
    quality.hidden=!item.high;document.querySelector('#quality-label').hidden=!item.high;
    quality.querySelector('[value="8192"]').disabled=!highAvailable;
    const width=requestedQuality==='8192'&&highAvailable?8192:4096;
    quality.value=String(width);
    const image=new Image();image.src=new URL(`../assets/generated/${width===8192?item.high:item.file}`,import.meta.url).href;await image.decode();
    if(attempt!==serial)return;
    if(image.width!==width||image.height!==width/2)throw new Error('Resolução inesperada do panorama.');
    if(gl.isContextLost())throw new Error('A renderização foi interrompida; recarregue em 4K.');
    if(image.width>gl.getParameter(gl.MAX_TEXTURE_SIZE))throw new Error('O dispositivo não suporta esta textura.');
    const replacement=new AFRAME.THREE.Texture(image);replacement.colorSpace=AFRAME.THREE.SRGBColorSpace;replacement.needsUpdate=true;
    const material=sky.getObject3D('mesh').material;
    // Release the previous GPU image before allocating an 8K replacement.
    if(texture){material.map=null;texture.dispose();texture.image=null;texture=null;}
    try{scene.renderer.initTexture(replacement);}catch(error){replacement.dispose();throw error;}
    material.map=replacement;material.color.set('#ffffff');material.needsUpdate=true;texture=replacement;
    active=index;sky.dataset.scenario=id;ready=true;
    document.querySelectorAll('[data-scene]').forEach(link=>{if(link.dataset.scene===id)link.setAttribute('aria-current','true');else link.removeAttribute('aria-current');});
    const url=new URL(location.href);url.searchParams.set('scene',id);
    if(width===8192)url.searchParams.set('quality','8192');else url.searchParams.delete('quality');
    if(historyMode==='push')history.pushState(null,'',url);else if(historyMode==='replace')history.replaceState(null,'',url);
    previous.disabled=false;next.disabled=false;updateVR();
    sky.dataset.resolution=String(width);sky.dataset.loadMs=String(Math.round(performance.now()-started));
    status.textContent=`${fallbackNotice}${item.label} pronta · ${width} × ${width/2}. ${supported?'Entre em VR para explorar.':'Arraste para explorar. VR disponível no Quest em HTTPS.'}${width===8192?' 8K experimental: avalie nitidez e estabilidade.':''}`;
  }catch(error){
    if(attempt!==serial)return;
    if(requestedQuality==='8192'&&!scene.renderer.getContext().isContextLost()){
      await show(id,{historyMode:'replace',requestedQuality:'4096',fallbackNotice:'8K indisponível; usando 4K. '});return;
    }
    status.textContent=`Não foi possível carregar ${item.label}. ${error.message} Escolha novamente ou recarregue.`;
    previous.disabled=active<0;next.disabled=active<0;
  }
}
selector.addEventListener('change',()=>show(selector.value));
quality.addEventListener('change',()=>show(selector.value));
document.querySelectorAll('[data-scene]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();show(link.dataset.scene);}));
previous.addEventListener('click',()=>show(catalog[(active+catalog.length-1)%catalog.length].id));
next.addEventListener('click',()=>show(catalog[(active+1)%catalog.length].id));
window.addEventListener('popstate',()=>{const url=new URL(location.href);show(url.searchParams.get('scene')||'uniforme',{historyMode:'none',requestedQuality:url.searchParams.get('quality')||'4096'});});
vr.addEventListener('click',async()=>{try{await scene.enterVR();}catch{status.textContent='Não foi possível iniciar VR. Verifique a permissão do navegador e tente novamente.';}});
scene.addEventListener('enter-vr',()=>document.body.classList.add('immersive'));
scene.addEventListener('exit-vr',()=>{document.body.classList.remove('immersive');updateVR();});
document.querySelector('#hide-panel').addEventListener('click',()=>{document.body.classList.add('clear');document.querySelector('#show-panel').hidden=false;});
document.querySelector('#show-panel').addEventListener('click',()=>{document.body.classList.remove('clear');document.querySelector('#show-panel').hidden=true;});
window.addEventListener('pagehide',()=>texture?.dispose());
loaded.then(()=>scene.canvas.addEventListener('webglcontextlost',()=>{
  ++serial;ready=false;updateVR();previous.disabled=true;next.disabled=true;
  if(texture){sky.getObject3D('mesh').material.map=null;texture.dispose();texture.image=null;texture=null;}
  const url=new URL(location.href);url.searchParams.delete('quality');history.replaceState(null,'',url);
  status.textContent='A renderização foi interrompida. Recarregue a página em 4K.';
}));
(async()=>{
  try{supported=window.isSecureContext&&!!navigator.xr&&await navigator.xr.isSessionSupported('immersive-vr');}catch{supported=false;}
  const requested=new URL(location.href).searchParams.get('scene');
  await show(catalog.some(item=>item.id===requested)?requested:'uniforme',{historyMode:'replace',requestedQuality:new URL(location.href).searchParams.get('quality')||'4096'});
})();
