import {SpatialSoundscape} from './spatial-audio.js?v=3';
import {anchors} from './hybrid-world.js?v=3gfinal1';
export const regions={primary:[-10,10,-8],secondary:[20,9,22]};
export function config(music='a',bank='recorded'){return{
 ambience:`storm-${bank}-wind.mp3`,music:`hybrid-music-${music}.mp3`,
 continuous:[{file:'storm-monument.mp3',bus:'monument',position:anchors.monument,gain:.8},{file:'storm-elysia.mp3',bus:'characters',binding:'elysia',position:[0,1,-5],gain:.65},{file:'storm-morgrath.mp3',bus:'characters',binding:'morgrath',position:[0,1,-12],gain:.8}],
 events:[...['close','distant','peal'].map(kind=>({file:`storm-${bank}-${kind}.mp3`,kind})),{file:'storm-ai-supernatural.mp3',kind:'supernatural'},{file:'storm-wind-gust.mp3',kind:'gust'},{file:'storm-arc.mp3',kind:'arc'},{file:'storm-cloth.mp3',kind:'cloth'}]
};}
const between=(a,b)=>a+Math.random()*(b-a);
export class HybridSoundscape extends SpatialSoundscape{
 constructor(scene,world,onState){super(scene,config(),onState);this.world=world;this.bank='recorded';this.musicId='a';this.mode='off';this.history=[];this.levels={master:.6,music:.30,storm:.9,wind:.5,monument:.5,characters:.5,secondary:.2};}
 graph(){
  const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('Web Audio indisponível.');const c=this.context=new C({latencyHint:'balanced'});this.gains={};for(const[name,value]of Object.entries(this.levels)){const gain=c.createGain();gain.gain.value=value;this.gains[name]=gain;}
  this.compressor=c.createDynamicsCompressor();this.compressor.threshold.value=-10;this.compressor.knee.value=6;this.compressor.ratio.value=12;this.compressor.attack.value=.003;this.compressor.release.value=.3;this.gains.master.connect(this.compressor);this.compressor.connect(c.destination);for(const name of Object.keys(this.levels).filter(x=>x!=='master'))this.gains[name].connect(this.gains.master);
  this.analyser=c.createAnalyser();this.analyser.fftSize=2048;this.gains.master.connect(this.analyser);this.position=new AFRAME.THREE.Vector3();this.quaternion=new AFRAME.THREE.Quaternion();this.forward=new AFRAME.THREE.Vector3();this.up=new AFRAME.THREE.Vector3();
  c.onstatechange=()=>{if(this.desired&&c.state!=='running'&&!document.hidden){this.clearTimers();this.notify('paused','Áudio pausado. Toque em retomar.');}};
 }
 async load(){
  if(!this.loading){const files=[this.config.ambience,this.config.music,...this.config.continuous.map(x=>x.file),...this.config.events.map(x=>x.file)];
   this.loading=Promise.allSettled([...new Set(files)].map(async file=>{if(this.buffers.has(file))return;const url=new URL('../assets/audio/'+file,import.meta.url);if(file.startsWith('storm-'))url.searchParams.set('revision','3gfinal2');const response=await fetch(url);if(!response.ok)throw Error('Áudio indisponível: '+file);this.buffers.set(file,await this.context.decodeAudioData(await response.arrayBuffer()));})).then(results=>{this.failures=results.filter(x=>x.status==='rejected').length;if(this.failures)this.loading=null;});
  }await this.loading;
  for(const file of [this.config.ambience,this.config.events[0].file,this.config.events[1].file,...this.config.continuous.map(x=>x.file)])if(!this.buffers.has(file)){this.loading=null;throw Error('Uma fonte principal não carregou. Tente ativar novamente.');}
 }
 async start(){
  if(this.desired&&this.state==='playing'&&this.mode==='storm')return;this.desired=true;this.mode='storm';const token=++this.serial;
  try{if(!this.context||this.context.state==='closed')this.graph();const unlocked=this.context.resume();this.notify('loading','Preparando a tempestade…');await unlocked;await this.load();if(token!==this.serial||!this.desired)return;
   this.clearSources();this.updateListener();this.play(this.config.ambience,'wind',{loop:true,gain:1});this.play(this.config.music,'music',{loop:true,gain:1});for(const item of this.config.continuous)this.play(item.file,item.bus,{...item,loop:true,offset:Math.random()*(this.buffers.get(item.file)?.duration||0)});this.schedule();this.notify('playing','Tempestade ativa. Primeiro trovão em 3–5 segundos.');if(document.hidden)await this.handleVisibility();
  }catch(error){if(token===this.serial){this.desired=false;this.clearSources();this.context?.suspend();this.notify('error',error.message);}}
 }
 play(file,bus,options={}){
  const emitter=options.binding?this.world.emitter(options.binding):null,diagnostic=this.mode==='diagnostic';if(options.binding&&!options.loop&&!emitter?.visible&&!diagnostic)return;const position=emitter?.position||options.position,buffer=this.buffers.get(file);if(position&&buffer&&buffer.numberOfChannels!==1)throw Error('Fonte posicional deve ser mono: '+file);
  const entry=super.play(file,bus,{...options,position,gain:options.binding&&!emitter?.visible&&!diagnostic?0:options.gain});if(entry){entry.binding=options.binding;entry.diagnostic=diagnostic;entry.baseGain=options.gain??1;entry.role=options.role||bus;if(entry.panner){entry.panner.refDistance=8;entry.panner.rolloffFactor=options.rolloff??.12;entry.panner.maxDistance=80;}}return entry;
 }
 updateListener(){super.updateListener();if(!this.context)return;for(const entry of this.active){if(!entry.binding)continue;const emitter=this.world.emitter(entry.binding);if(!emitter)continue;entry.position=emitter.position;for(const[i,axis]of ['X','Y','Z'].entries())entry.panner['position'+axis].setValueAtTime(emitter.position[i],this.context.currentTime);entry.level.gain.setTargetAtTime(emitter.visible||entry.diagnostic?entry.baseGain:0,this.context.currentTime,.04);}}
 later(callback,seconds){const timer=setTimeout(()=>{this.timers.delete(timer);if(this.desired&&!document.hidden&&this.context.state==='running')callback();},seconds*1000);this.timers.add(timer);return timer;}
 clearTimers(){super.clearTimers();this.ducked=false;if(this.gains?.music){this.gains.music.gain.cancelScheduledValues(this.context.currentTime);this.gains.music.gain.setTargetAtTime(this.levels.music,this.context.currentTime,.05);}}
 setVolume(name,value){super.setVolume(name,value);if(name==='music'&&this.ducked)this.gains?.music.gain.setTargetAtTime(this.levels.music*.65,this.context.currentTime,.05);}
 duckMusic(){this.ducked=true;this.gains.music.gain.cancelScheduledValues(this.context.currentTime);this.gains.music.gain.setTargetAtTime(this.levels.music*.65,this.context.currentTime,.08);this.later(()=>{this.ducked=false;this.gains.music.gain.setTargetAtTime(this.levels.music,this.context.currentTime,.8);},3.5);}
 transientCount(){return[...this.active].filter(x=>!x.loop).length;}
 schedule(){
  this.clearTimers();if(this.mode!=='storm')return;let first=true;
  const thunder=()=>{if(this.mode!=='storm')return;if(this.transientCount()>=2){this.later(thunder,1);return;}
   const primary=first||Math.random()<.75,kind=first?'close':primary?['close','peal','supernatural'][Math.floor(Math.random()*3)]:'distant';first=false;const source=this.config.events.find(x=>x.kind===kind),base=primary?regions.primary:regions.secondary,position=base.map((x,i)=>x+between(-1,1)*(i===1?1:2));
   const entry=this.play(source.file,'storm',{position,gain:primary?1:.72,role:'thunder'});if(entry){this.duckMusic();this.history.push({kind,primary,position:position.slice(),time:this.context.currentTime});this.history=this.history.slice(-16);}this.later(thunder,between(10,30));};this.later(thunder,between(3,5));
  const event=(kind,bus,position,gain,min,max)=>{const next=()=>{if(this.mode!=='storm')return;if(this.transientCount()<1){const source=this.config.events.find(x=>x.kind===kind);this.play(source.file,bus,{position,gain,role:'secondary'});}this.later(next,between(min,max));};this.later(next,between(min,max));};event('gust','wind',[-9,4,-4],.65,18,34);event('arc','secondary',anchors.monument,.6,22,46);event('cloth','secondary',[10,5,-4],.4,35,65);
 }
 diagnosticSources(){const event=kind=>this.config.events.find(x=>x.kind===kind).file;return{
  'thunder-primary':{label:'Trovão principal · acima à esquerda',file:event('close'),bus:'storm',position:regions.primary},'thunder-secondary':{label:'Trovão distante · atrás à direita',file:event('distant'),bus:'storm',position:regions.secondary},'thunder-peal':{label:'Descarga com cauda · acima à esquerda',file:event('peal'),bus:'storm',position:regions.primary},'thunder-supernatural':{label:'Estrondo sobrenatural · acima à esquerda',file:event('supernatural'),bus:'storm',position:regions.primary},
  wind:{label:'Vento difuso · sem direção única',file:this.config.ambience,bus:'wind'},gust:{label:'Rajada · esquerda frontal',file:event('gust'),bus:'wind',position:[-9,4,-4]},monument:{label:'Energia · monumento frontal',...this.config.continuous[0]},elysia:{label:'Aura · posição real de Elysia',...this.config.continuous[1]},morgrath:{label:'Ressonância · posição real de Morgrath',...this.config.continuous[2]},arc:{label:'Descarga mágica · monumento',file:event('arc'),bus:'secondary',position:anchors.monument},cloth:{label:'Bandeiras · direita',file:event('cloth'),bus:'secondary',position:[10,5,-4]}
 };}
 async diagnostic(id,repeat=false){
  const source=this.diagnosticSources()[id];if(!source)return;if(source.binding&&!this.world.ready){await this.stop();this.notify('error','Escolha um modo 3D e aguarde os modelos antes de diagnosticar o personagem.');return;}this.desired=true;this.mode='diagnostic';const token=++this.serial;this.clearSources();
  try{if(!this.context||this.context.state==='closed')this.graph();const unlocked=this.context.resume();this.notify('loading','Preparando fonte isolada…');await unlocked;await this.load();if(token!==this.serial||!this.desired)return;this.updateListener();const play=()=>{if(token===this.serial)this.play(source.file,source.bus,{...source,gain:.85,loop:repeat,role:'diagnostic'});};if(repeat)this.later(play,8);else play();this.notify('diagnostic',source.label+(repeat?' · começa em 8 s e repete. Entre em VR.':' · isolada; música e demais fontes desligadas.'));
  }catch(error){if(token===this.serial){this.desired=false;this.clearSources();this.notify('error',error.message);}}
 }
 async handleVisibility(){if(this.mode==='diagnostic'){if(document.hidden)await this.stop();return;}return super.handleVisibility();}
 async chooseMusic(id){if(!['a','b'].includes(id))return;const old=this.config.music;this.musicId=id;await this.setConfig(config(id,this.bank));if(old!==this.config.music)this.buffers.delete(old);}
 async chooseBank(id){if(!['recorded','ai'].includes(id))return;const old=[this.config.ambience,...this.config.events.map(x=>x.file)];this.bank=id;await this.setConfig(config(this.musicId,id));const keep=new Set([this.config.ambience,...this.config.events.map(x=>x.file)]);for(const file of old)if(!keep.has(file))this.buffers.delete(file);}
 debugState(){return{...super.debugState(),mode:this.mode,bank:this.bank,history:this.history.slice(),transients:this.transientCount()};}
}
