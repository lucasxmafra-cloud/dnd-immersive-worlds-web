const catalog=[
  {id:'xl-v1',label:'SDXL V1',file:'entreposto-xl-v1.jpg',description:'Primeiro teste SDXL. Referência frontal preservada; extensões com desfoque e estruturas inconsistentes. Montagem em 4K.'},
  {id:'xl-v2',label:'SDXL V2',file:'entreposto-xl-v2.jpg',description:'Segundo teste SDXL, com maior sobreposição. Versão 4K da montagem 8K; a resolução maior não resolveu o realismo das áreas novas.'},
  {id:'klein-v1',label:'Klein V1',file:'entreposto-klein-v1.jpg',description:'Primeiro teste Klein. Estrutura mais coerente, com tonalidade esverdeada. Referência frontal recolocada; síntese 2K montada em 4K.'},
  {id:'klein-v2',label:'Klein V2',file:'entreposto-klein-v2.jpg',description:'Segundo teste Klein. Piso e disposição dos objetos mais definidos. Referência frontal recolocada; diferenças visíveis na transição. Síntese 2K montada em 4K.'},
  {id:'uniforme',label:'Alternativa mais uniforme',file:'entreposto-uniforme.jpg',description:'Derivada de Klein V2, com correção de cor e ampliação neural de 2K para 4K. Sem reposição exata da referência: transição mais uniforme, mas detalhes originais são modificados.'}
];
const scene=document.querySelector('a-scene'),sky=document.querySelector('#sky');
const selector=document.querySelector('#scenario'),status=document.querySelector('#status'),vr=document.querySelector('#enter-vr');
const previous=document.querySelector('#previous'),next=document.querySelector('#next');
let active=-1,serial=0,texture=null,supported=false,ready=false;
function updateVR(){vr.disabled=!ready||!supported;vr.textContent=supported?'Entrar em realidade virtual ↗':'Explore arrastando a paisagem';}
const loaded=scene.hasLoaded?Promise.resolve():new Promise(resolve=>scene.addEventListener('loaded',resolve,{once:true}));
async function show(id,{historyMode='push'}={}){
  const index=catalog.findIndex(item=>item.id===id);if(index<0)return;
  const item=catalog[index],attempt=++serial;
  ready=false;vr.disabled=true;previous.disabled=true;next.disabled=true;
  selector.value=id;status.textContent=`Carregando ${item.label}…`;
  document.querySelector('#description').textContent=item.description;
  try{
    const image=new Image();image.src=new URL(`../assets/generated/${item.file}`,import.meta.url).href;await image.decode();await loaded;
    if(attempt!==serial)return;
    if(image.width!==4096||image.height!==2048)throw new Error('Resolução inesperada do panorama.');
    const gl=scene.renderer.getContext();if(image.width>gl.getParameter(gl.MAX_TEXTURE_SIZE))throw new Error('O dispositivo não suporta esta textura 4K.');
    const replacement=new AFRAME.THREE.Texture(image);replacement.colorSpace=AFRAME.THREE.SRGBColorSpace;replacement.needsUpdate=true;
    try{scene.renderer.initTexture(replacement);}catch(error){replacement.dispose();throw error;}
    const material=sky.getObject3D('mesh').material;material.map=replacement;material.color.set('#ffffff');material.needsUpdate=true;
    if(texture){texture.dispose();texture.image=null;}texture=replacement;
    active=index;sky.dataset.scenario=id;ready=true;
    document.querySelectorAll('[data-scene]').forEach(link=>{if(link.dataset.scene===id)link.setAttribute('aria-current','true');else link.removeAttribute('aria-current');});
    const url=new URL(location.href);url.searchParams.set('scene',id);
    if(historyMode==='push')history.pushState(null,'',url);else if(historyMode==='replace')history.replaceState(null,'',url);
    previous.disabled=false;next.disabled=false;updateVR();
    status.textContent=`${item.label} pronta · 4096 × 2048. ${supported?'Entre em VR para explorar.':'Arraste para explorar. VR disponível no Quest em HTTPS.'}`;
  }catch(error){
    if(attempt!==serial)return;
    status.textContent=`Não foi possível carregar ${item.label}. ${error.message} Escolha novamente ou recarregue.`;
    previous.disabled=active<0;next.disabled=active<0;
  }
}
selector.addEventListener('change',()=>show(selector.value));
document.querySelectorAll('[data-scene]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();show(link.dataset.scene);}));
previous.addEventListener('click',()=>show(catalog[(active+catalog.length-1)%catalog.length].id));
next.addEventListener('click',()=>show(catalog[(active+1)%catalog.length].id));
window.addEventListener('popstate',()=>show(new URL(location.href).searchParams.get('scene')||'uniforme',{historyMode:'none'}));
vr.addEventListener('click',async()=>{try{await scene.enterVR();}catch{status.textContent='Não foi possível iniciar VR. Verifique a permissão do navegador e tente novamente.';}});
scene.addEventListener('enter-vr',()=>document.body.classList.add('immersive'));
scene.addEventListener('exit-vr',()=>{document.body.classList.remove('immersive');updateVR();});
document.querySelector('#hide-panel').addEventListener('click',()=>{document.body.classList.add('clear');document.querySelector('#show-panel').hidden=false;});
document.querySelector('#show-panel').addEventListener('click',()=>{document.body.classList.remove('clear');document.querySelector('#show-panel').hidden=true;});
window.addEventListener('pagehide',()=>texture?.dispose());
loaded.then(()=>scene.canvas.addEventListener('webglcontextlost',()=>{ready=false;updateVR();status.textContent='A renderização foi interrompida. Recarregue a página.';}));
(async()=>{
  try{supported=window.isSecureContext&&!!navigator.xr&&await navigator.xr.isSessionSupported('immersive-vr');}catch{supported=false;}
  const requested=new URL(location.href).searchParams.get('scene');
  await show(catalog.some(item=>item.id===requested)?requested:'uniforme',{historyMode:'replace'});
})();
