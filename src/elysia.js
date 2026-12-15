import {startComparison} from './compare-viewer.js?v=3';
const scene=document.querySelector('a-scene'),sky=document.querySelector('#sky'),status=document.querySelector('#status'),vr=document.querySelector('#enter-vr');
let serial=0,group=null,textures=[];
function clear(){++serial;if(group){scene.object3D.remove(group);group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});group=null;}for(const texture of textures){texture.dispose();texture.image=null;}textures=[];}
scene.addEventListener('panorama-ready',async event=>{
  clear();const token=serial;sky.dataset.layersReady='ready';if(event.detail.id!=='b')return;
  sky.dataset.layersReady='loading';vr.disabled=true;status.textContent='Carregando as camadas originais dos personagens…';
  const T=AFRAME.THREE;
  const files=['elysia-layer.png','morgrath-layer.png'];
  const results=await Promise.allSettled(files.map(file=>new T.TextureLoader().loadAsync(new URL(`../assets/generated/${file}`,import.meta.url).href)));
  const loaded=results.filter(x=>x.status==='fulfilled').map(x=>x.value);
  if(token!==serial||results.some(x=>x.status==='rejected')){
    for(const texture of loaded)texture.dispose();
    if(token===serial){sky.dataset.layersReady='error';status.textContent='Não foi possível carregar as camadas. Selecione a versão A ou tente novamente.';}
    return;
  }
  textures=loaded;group=new T.Group();group.name='protected-character-layers';
  for(const [index,texture] of textures.entries()){
    texture.colorSpace=T.SRGBColorSpace;
    const distance=index===0?5.5:10,aspect=texture.image.width/texture.image.height;
    const material=new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.025,depthWrite:false,side:T.FrontSide});
    const mesh=new T.Mesh(new T.PlaneGeometry(2*distance,2*distance/aspect),material);mesh.position.set(0,0,-distance);mesh.renderOrder=index===0?2:1;mesh.name=index===0?'elysia':'morgrath';group.add(mesh);
  }
  scene.object3D.add(group);sky.dataset.layersReady='ready';vr.disabled=!event.detail.vrSupported;
  status.textContent=`B pronta · ${event.detail.width} × ${event.detail.width/2}, com personagens em planos fixos. Compare bordas e sensação de profundidade; não é reconstrução 3D.`;
});
const contextEvents=()=>scene.canvas.addEventListener('webglcontextlost',clear);
if(scene.hasLoaded)contextEvents();else scene.addEventListener('loaded',contextEvents,{once:true});
window.addEventListener('pagehide',clear);
startComparison([
  {id:'a',label:'A · Panorama protegido',file:'elysia-a-4096.jpg',high:'elysia-a-8192.jpg',description:'Referência frontal reprojetada geometricamente; personagens originais protegidos, sem regeneração de feições. Áreas ausentes geradas localmente. Fonte convencional 1774 × 887; ambiente nativo 2K ampliado. Transições e arquitetura podem apresentar diferenças. Altura de 1,65 m apenas pretendida.'},
  {id:'b',label:'B · Camadas 2,5D',file:'elysia-b-4096.jpg',high:'elysia-b-8192.jpg',description:'Fundo sem personagens e recortes transparentes originais em planos fixos, a distâncias distintas. Preserva RGB dos núcleos; máscaras conservadoras podem ter halos ou aparência de recorte. Personagens planos, sem volume anatômico. Compare com A antes de escolher para a sessão.'}
],{defaultId:'a',seamYaw:180});
