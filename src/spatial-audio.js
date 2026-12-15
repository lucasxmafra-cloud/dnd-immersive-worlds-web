/** World-anchored Web Audio scene. No microphone, autoplay, network services or camera children. */
export class SpatialSoundscape {
  constructor(scene,config,onState=()=>{}) {
    this.scene=scene;this.config=config;this.onState=onState;this.context=null;this.buffers=new Map();
    this.active=new Set();this.timers=new Set();this.desired=false;this.serial=0;this.state='off';
    this.levels={master:.65,ambience:.65,music:.28,effects:.45};
    this.visibility=()=>this.handleVisibility();document.addEventListener('visibilitychange',this.visibility);
    this.hide=()=>this.stop();window.addEventListener('pagehide',this.hide);
  }
  notify(state,message){this.state=state;this.onState({state,message});}
  graph(){
    const C=window.AudioContext||window.webkitAudioContext;if(!C)throw new Error('Web Audio indisponível.');
    this.context=new C({latencyHint:'balanced'});const c=this.context;
    this.gains={};for(const name of ['master','ambience','music','effects']){this.gains[name]=c.createGain();this.gains[name].gain.value=this.levels[name];}
    const limiter=c.createDynamicsCompressor();limiter.threshold.value=-8;limiter.knee.value=12;limiter.ratio.value=4;
    this.gains.master.connect(limiter);limiter.connect(c.destination);
    for(const name of ['ambience','music','effects'])this.gains[name].connect(this.gains.master);
    this.analyser=c.createAnalyser();this.analyser.fftSize=1024;this.gains.master.connect(this.analyser);
    this.position=new AFRAME.THREE.Vector3();this.quaternion=new AFRAME.THREE.Quaternion();
    this.forward=new AFRAME.THREE.Vector3();this.up=new AFRAME.THREE.Vector3();
    c.onstatechange=()=>{if(this.desired&&c.state!=='running'&&!document.hidden){this.clearTimers();this.notify('paused','Áudio pausado pelo navegador. Toque em retomar.');}};
  }
  async load(){
    if(this.loading)return this.loading;
    const files=[this.config.ambience,this.config.music,...this.config.continuous.map(x=>x.file),...this.config.events.map(x=>x.file)];
    this.loading=Promise.allSettled([...new Set(files)].map(async file=>{
      if(this.buffers.has(file))return;
      const url=new URL(`../assets/audio/${file}`,import.meta.url);const response=await fetch(url);
      if(!response.ok)throw new Error(`Áudio indisponível: ${file}`);
      const decoded=await this.context.decodeAudioData(await response.arrayBuffer());this.buffers.set(file,decoded);
    })).then(results=>{this.failures=results.filter(x=>x.status==='rejected').length;
      if(!this.buffers.has(this.config.ambience)){this.loading=null;throw new Error('Ambiente não carregou. Tente novamente.');}
      if(this.failures)this.loading=null;
    });return this.loading;
  }
  async start(){
    if(this.desired&&this.state==='playing')return;
    this.desired=true;const serial=++this.serial;
    try{
      if(!this.context||this.context.state==='closed')this.graph();
      // Unlock synchronously within the user's gesture, before fetching/decoding.
      const unlocked=this.context.resume();this.notify('loading','Preparando o áudio…');await unlocked;await this.load();
      if(serial!==this.serial||!this.desired)return;
      this.clearSources();this.updateListener();
      this.play(this.config.ambience,'ambience',{loop:true});
      if(this.buffers.has(this.config.music))this.play(this.config.music,'music',{loop:true});
      for(const item of this.config.continuous)this.play(item.file,'effects',{...item,loop:true,offset:Math.random()*(this.buffers.get(item.file)?.duration||0)});
      this.schedule();this.notify('playing',this.failures?'Áudio ativo; alguns sons não carregaram.':'Áudio ativo · ambiente, música e efeitos espaciais.');
      if(document.hidden)await this.handleVisibility();
    }catch(error){if(serial===this.serial){this.desired=false;this.clearSources();this.context?.suspend();this.notify('error',error.message);}}
  }
  setVolume(name,value){
    value=Math.max(0,Math.min(1,Number(value)));if(!Number.isFinite(value)||!(name in this.levels))return;
    this.levels[name]=value;if(this.gains)this.gains[name].gain.setTargetAtTime(value,this.context.currentTime,.025);
  }
  async setConfig(config){const wanted=this.desired;const stop=this.stop(),serial=this.serial;await stop;if(serial!==this.serial)return;this.config=config;this.loading=null;if(wanted)await this.start();}
  play(file,bus,{loop=false,position=null,endPosition=null,gain=1,offset=0}={}){
    const buffer=this.buffers.get(file);if(!buffer||!this.desired)return;
    const c=this.context,source=c.createBufferSource(),level=c.createGain();source.buffer=buffer;source.loop=loop;
    level.gain.value=gain;source.connect(level);let panner=null;
    if(position){panner=c.createPanner();panner.panningModel='HRTF';panner.distanceModel='inverse';panner.refDistance=2;panner.maxDistance=40;panner.rolloffFactor=.65;
      for(const [i,axis] of ['X','Y','Z'].entries()){panner['position'+axis].setValueAtTime(position[i],c.currentTime);if(endPosition)panner['position'+axis].linearRampToValueAtTime(endPosition[i],c.currentTime+buffer.duration);}
      level.connect(panner);panner.connect(this.gains[bus]);
    }else level.connect(this.gains[bus]);
    const entry={source,level,panner,loop,file,position:position?.slice()};this.active.add(entry);
    source.onended=()=>{source.disconnect();level.disconnect();panner?.disconnect();this.active.delete(entry);};
    source.start(0,offset%buffer.duration);return entry;
  }
  schedule(){
    this.clearTimers();for(const event of this.config.events){
      const next=()=>{
        if(!this.desired||document.hidden||this.context.state!=='running')return;
        const delay=(event.interval[0]+Math.random()*(event.interval[1]-event.interval[0]))*1000;
        const timer=setTimeout(()=>{this.timers.delete(timer);
          if(this.desired&&this.context.state==='running'&&!document.hidden){
            if([...this.active].filter(x=>!x.loop).length<2)this.play(event.file,'effects',{...event,gain:event.gain*(.8+Math.random()*.4)});
            next();
          }
        },delay);this.timers.add(timer);
      };next();
    }
  }
  clearTimers(){for(const timer of this.timers)clearTimeout(timer);this.timers.clear();}
  clearSources(){this.clearTimers();for(const entry of [...this.active]){try{entry.source.stop();}catch{}entry.source.disconnect();entry.level.disconnect();entry.panner?.disconnect();this.active.delete(entry);}}
  async stop(){this.desired=false;++this.serial;this.clearSources();if(this.context?.state==='running')await this.context.suspend();if(!this.desired)this.notify('off','Áudio desligado.');}
  async handleVisibility(){
    if(!this.context||!this.desired)return;
    if(document.hidden){this.clearTimers();for(const entry of [...this.active])if(!entry.loop){try{entry.source.stop();}catch{}}
      await this.context.suspend();if(this.desired)this.notify('paused','Áudio pausado enquanto a página está em segundo plano.');
    }else{
      try{await this.context.resume();if(!this.desired)return;
        if(this.context.state!=='running')throw new Error();this.schedule();this.notify('playing','Áudio retomado.');
      }catch{this.desired=false;this.clearSources();this.notify('paused','Toque em ativar áudio para retomar.');}
    }
  }
  updateListener(){
    if(!this.context||!this.scene.camera)return;
    let camera=this.scene.camera;if(this.scene.renderer?.xr?.isPresenting)camera=this.scene.renderer.xr.getCamera(camera);
    camera.getWorldPosition(this.position);camera.getWorldQuaternion(this.quaternion);
    this.forward.set(0,0,-1).applyQuaternion(this.quaternion);this.up.set(0,1,0).applyQuaternion(this.quaternion);
    const l=this.context.listener,p=this.position,f=this.forward,u=this.up,t=this.context.currentTime;
    if(l.positionX){for(const [name,value] of Object.entries({positionX:p.x,positionY:p.y,positionZ:p.z,forwardX:f.x,forwardY:f.y,forwardZ:f.z,upX:u.x,upY:u.y,upZ:u.z}))l[name].setValueAtTime(value,t);}
    else{l.setPosition(p.x,p.y,p.z);l.setOrientation(f.x,f.y,f.z,u.x,u.y,u.z);}
  }
  debugState(){return {state:this.state,desired:this.desired,context:this.context?.state,active:this.active.size,loops:[...this.active].filter(x=>x.loop).length,timers:this.timers.size,positions:[...this.active].filter(x=>x.panner).map(x=>({file:x.file,position:x.position,panning:x.panner.panningModel})),levels:{...this.levels}};}
}
