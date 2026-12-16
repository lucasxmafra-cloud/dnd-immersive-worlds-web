const T=AFRAME.THREE;
export const anchors={monument:[0,3,-16],braziers:[[-3.08,.6,-8.46],[2.33,.6,-8.69]]};
export const approvedElysia={angle:29,distance:7,feet:-.55,height:2.55,yaw:-15,light:1,visible:true};
export const defaults={version:2,amplitude:.12,period:6,actors:{elysia:{...approvedElysia,distance:5.5,height:3.2,feet:-.65},morgrath:{angle:0,distance:12.5,feet:-.9,height:2.7,yaw:0,light:1,visible:true}}};
const limits={angle:[-180,180,1,'°'],distance:[3,25,.1,'m'],feet:[-6,6,.05,'m'],height:[1,5,.05,'m'],yaw:[-180,180,1,'°'],light:[0,3,.05,'']};
export function validateSettings(value){
  if(![1,2].includes(value?.version))throw Error('Versão de ajustes inválida.');
  const copy=structuredClone(defaults);
  for(const key of ['amplitude','period']){const n=value[key],range=key==='amplitude'?[0,.3]:[3,12];if(!Number.isFinite(n)||n<range[0]||n>range[1])throw Error('Animação inválida.');copy[key]=n;}
  for(const id of Object.keys(copy.actors))for(const key of Object.keys(copy.actors[id])){const v=value.actors?.[id]?.[key];if(key==='visible'){if(typeof v!=='boolean')throw Error('Visibilidade inválida.');}else if(!Number.isFinite(v)||v<limits[key][0]||v>limits[key][1])throw Error('Posição inválida.');copy.actors[id][key]=v;}
  return copy;
}
export class HybridWorld{
  constructor(scene){this.scene=scene;this.root=document.querySelector('#actors').object3D;this.actors={};this.settings=structuredClone(defaults);this.mode='full';this.time=0;this.modelsVisible=true;this.effectsVisible=true;this.ready=false;this.dead=false;
    try{const saved=localStorage.getItem('hybrid-composition-v2'),previous=localStorage.getItem('hybrid-composition-v1');if(saved)this.settings=validateSettings(JSON.parse(saved));else if(previous){this.settings=validateSettings(JSON.parse(previous));Object.assign(this.settings.actors.elysia,{distance:5.5,height:3.2,feet:-.65});}}catch{}
    this.lights=new T.Group();this.root.add(this.lights);this.lights.add(new T.HemisphereLight(0xb9b4e9,0x35262a,1.1));
    const fill=new T.DirectionalLight(0xffd7bc,.7);fill.position.set(0,4,3);this.lights.add(fill);
    const moon=new T.DirectionalLight(0xbab4ea,1.4);moon.position.set(-5,12,-3);this.lights.add(moon);
    for(const [color,power,position]of [[0x9f4fff,9,anchors.monument],...anchors.braziers.map(p=>[0xffa75c,9,p])]){const light=new T.PointLight(color,power,30,1.4);light.position.fromArray(position);this.lights.add(light);}
    this.buildControls();
  }
  async load(){
    if(this.loading)return this.loading;
    this.loading=(async()=>{for(const id of ['elysia','morgrath']){
      if(this.actors[id])continue;
      const el=document.createElement('a-entity');document.querySelector('#actors').append(el);el.object3D.visible=false;
      try{const object=await new Promise((resolve,reject)=>{let expired=false;const timer=setTimeout(()=>{expired=true;reject(Error('Tempo de carregamento excedido: '+id));},60000);el.addEventListener('model-loaded',e=>{clearTimeout(timer);if(expired||this.dead){this.disposeModel(el);return;}resolve(e.detail.model);},{once:true});el.addEventListener('model-error',()=>{clearTimeout(timer);reject(Error('Não foi possível carregar '+id));},{once:true});el.setAttribute('gltf-model','../assets/models/'+id+'.glb');});
        if(this.dead){this.disposeModel(el);return;}
        const bounds=new T.Box3().setFromObject(object),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
        object.position.set(-center.x,-bounds.min.y,-center.z);
        const actor={el,object,size,shadow:this.makeShadow(),light:new T.PointLight(0xc7a4ee,2,8,1.6)};el.object3D.add(actor.light);actor.light.position.set(-1,1,2);this.actors[id]=actor;
        object.traverse(node=>{if(node.isMesh){node.material.envMap=this.env?.texture||null;node.material.envMapIntensity=.5;node.material.needsUpdate=true;}});
      }catch(error){this.disposeModel(el);throw error;}
    }this.ready=true;this.apply();})().finally(()=>{this.loading=null;});return this.loading;
  }
  makeShadow(){
    if(!this.shadowTexture){const data=new Uint8Array(64*64*4);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const i=(y*64+x)*4,r=Math.hypot((x-31.5)/31.5,(y-31.5)/31.5);data[i+3]=Math.round(Math.max(0,1-r)**2*95);}this.shadowTexture=new T.DataTexture(data,64,64);this.shadowTexture.needsUpdate=true;}
    const plane=new T.Mesh(new T.PlaneGeometry(2,1.5),new T.MeshBasicMaterial({map:this.shadowTexture,transparent:true,depthWrite:false,side:T.DoubleSide}));plane.rotation.x=-Math.PI/2;plane.visible=false;this.root.add(plane);return plane;
  }
  updateEnvironment(){
    const map=document.querySelector('#sky').getObject3D('mesh')?.material.map;if(!map?.image)return;
    let texture,generator;
    try{
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;canvas.getContext('2d').drawImage(map.image,0,0,512,256);
      texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.mapping=T.EquirectangularReflectionMapping;
      generator=new T.PMREMGenerator(this.scene.renderer);const replacement=generator.fromEquirectangular(texture);
      for(const actor of Object.values(this.actors))actor.object.traverse(node=>{if(node.isMesh){node.material.envMap=replacement.texture;node.material.envMapIntensity=.5;node.material.needsUpdate=true;}});
      this.env?.dispose();this.env=replacement;this.environmentAvailable=true;return true;
    }catch{this.environmentAvailable=false;return false;}finally{texture?.dispose();generator?.dispose();}
  }
  apply(){
    for(const [id,actor]of Object.entries(this.actors)){const s=this.settings.actors[id],angle=s.angle*Math.PI/180;
      actor.el.object3D.position.set(Math.sin(angle)*s.distance,s.feet,-Math.cos(angle)*s.distance);
      actor.el.object3D.rotation.y=s.yaw*Math.PI/180;actor.el.object3D.scale.setScalar(s.height/actor.size.y);
      actor.el.object3D.visible=this.modelsVisible&&s.visible&&this.mode!=='empty';actor.light.intensity=12*s.light;
      actor.shadow.position.set(Math.sin(angle)*s.distance,(id==='elysia'?s.feet-.6:s.feet)+.012,-Math.cos(angle)*s.distance);
      actor.shadow.scale.setScalar(s.height/2.5);actor.shadow.visible=actor.el.object3D.visible&&this.effectsVisible;
    }
    if(!this.particles){const positions=new Float32Array(64*3);for(let i=0;i<64;i++){positions[i*3]=Math.sin(i*2.4)*(1+i%3*.2);positions[i*3+1]=(i%13)/6;positions[i*3+2]=Math.cos(i*2.4)*(1+i%3*.2);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3));this.particles=new T.Points(geo,new T.PointsMaterial({color:0xb46aff,size:.025,transparent:true,opacity:.5,depthWrite:false}));this.root.add(this.particles);}
    this.particles.visible=this.effectsVisible&&this.mode==='full'&&!!this.actors.elysia?.el.object3D.visible;
  }
  tick(delta){this.time+=Math.min(delta||0,100)/1000;
    const actor=this.actors.elysia;if(actor){actor.el.object3D.position.y=this.settings.actors.elysia.feet+(['full','levitate'].includes(this.mode)?Math.sin(this.time*2*Math.PI/this.settings.period)*this.settings.amplitude:0);if(this.particles){this.particles.position.copy(actor.el.object3D.position);this.particles.rotation.y=this.time*.06;}}
    this.root.updateMatrixWorld(true);
  }
  emitter(id){const actor=this.actors[id];if(!actor)return null;const position=actor.el.object3D.getWorldPosition(new T.Vector3());position.y+=this.settings.actors[id].height*.55;return{position:position.toArray(),visible:actor.el.object3D.visible};}
  buildControls(){
    const names={angle:'Direção horizontal',distance:'Distância',feet:'Elevação dos pés',height:'Altura corporal',yaw:'Rotação',light:'Iluminação'};
    const container=document.querySelector('#actor-controls');
    for(const id of ['elysia','morgrath']){const section=document.createElement('details');const summary=document.createElement('summary');summary.textContent=id==='elysia'?'Lady Elysia':'Morgrath';section.append(summary);container.append(section);
      for(const [key,[min,max,step,unit]]of Object.entries(limits)){const label=document.createElement('label');label.htmlFor=`${id}-${key}`;label.textContent=names[key];const output=document.createElement('output');const input=document.createElement('input');input.type='range';input.id=label.htmlFor;Object.assign(input,{min,max,step});label.append(output);section.append(label,input);input.addEventListener('input',()=>{this.settings.actors[id][key]=Number(input.value);output.textContent=input.value+' '+unit;this.apply();});}
      const label=document.createElement('label');label.className='check';const input=document.createElement('input');input.type='checkbox';input.id=id+'-visible';label.append(input,document.createTextNode('Visível'));section.append(label);input.addEventListener('change',()=>{this.settings.actors[id].visible=input.checked;this.apply();});
    }
    this.refreshControls();
    for(const key of ['amplitude','period'])document.querySelector('#'+key).addEventListener('input',e=>{this.settings[key]=Number(e.target.value);document.querySelector('#'+key+'-value').textContent=e.target.value+(key==='period'?' s':' m');});
    document.querySelector('#save-settings').onclick=()=>{try{localStorage.setItem('hybrid-composition-v2',JSON.stringify(validateSettings(this.settings)));document.querySelector('#settings-status').textContent='Ajustes salvos neste navegador.';}catch{document.querySelector('#settings-status').textContent='Não foi possível salvar. Exporte os ajustes.';}};
    document.querySelector('#export-settings').onclick=()=>{const blob=new Blob([JSON.stringify(validateSettings(this.settings),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='praca-composicao.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
    document.querySelector('#reset-settings').onclick=()=>{this.settings=structuredClone(defaults);try{localStorage.removeItem('hybrid-composition-v2');}catch{}this.refreshControls();this.apply();document.querySelector('#settings-status').textContent='Composição inicial restaurada.';};
    for(const [id,preset]of [['elysia-approved',approvedElysia],['elysia-imposing',defaults.actors.elysia]])document.querySelector('#'+id).onclick=()=>{this.settings.actors.elysia=structuredClone(preset);this.refreshControls();this.apply();document.querySelector('#settings-status').textContent='Elysia ajustada; Morgrath e levitação preservados.';};
  }
  refreshControls(){for(const[id,s]of Object.entries(this.settings.actors))for(const[key,value]of Object.entries(s)){const input=document.querySelector('#'+id+'-'+key);if(key==='visible')input.checked=value;else{input.value=value;input.previousElementSibling.querySelector('output').textContent=value+' '+limits[key][3];}}
    for(const key of ['amplitude','period']){document.querySelector('#'+key).value=this.settings[key];document.querySelector('#'+key+'-value').textContent=this.settings[key]+(key==='period'?' s':' m');}
  }
  disposeModel(el){el.getObject3D('mesh')?.traverse(node=>{if(node.isMesh){node.geometry.dispose();for(const value of Object.values(node.material))if(value?.isTexture&&value!==this.env?.texture)value.dispose();node.material.dispose();}});el.remove();}
  dispose(){this.dead=true;for(const actor of Object.values(this.actors)){this.disposeModel(actor.el);actor.shadow.geometry.dispose();actor.shadow.material.dispose();this.root.remove(actor.shadow);}this.particles?.geometry.dispose();this.particles?.material.dispose();this.shadowTexture?.dispose();this.env?.dispose();this.root.remove(this.particles,this.lights);this.actors={};}
}
