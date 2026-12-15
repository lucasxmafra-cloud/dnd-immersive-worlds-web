import {SpatialSoundscape} from './spatial-audio.js?v=3';
export const at=(degrees,height=0,distance=4)=>[Math.sin(degrees*Math.PI/180)*distance,height,-Math.cos(degrees*Math.PI/180)*distance];
export const battleSoundscape={
  ambience:'battle-wind.mp3',music:'battle-music.mp3',
  continuous:[
    {file:'battle-monument.mp3',position:at(-14,3),gain:.32},
    {file:'battle-aura.mp3',position:at(14,2),gain:.26},
    {file:'battle-morgrath.mp3',position:at(-14,.4),gain:.24},
    {file:'torch.mp3',position:at(-75,-.2),gain:.18},
    {file:'torch.mp3',position:at(75,-.2),gain:.18}
  ],
  events:[
    {file:'battle-wings.mp3',position:at(14,2),gain:.55,interval:[24,53]},
    ...[-55,0,55].map(angle=>({file:'battle-magic.mp3',position:at(angle,1,5),gain:.5,interval:[32,75]})),
    ...[-110,10,125].map(angle=>({file:'battle-thunder.mp3',position:at(angle,5,6),gain:.5,interval:[61,126]})),
    {file:'battle-debris.mp3',position:at(-100,0,5),gain:.45,interval:[42,99]},
    {file:'wood.mp3',position:at(110,2,5),gain:.45,interval:[70,140]},
    {file:'battle-bell.mp3',position:at(180,1,8),gain:.65,interval:[90,160]}
  ]
};
export class BattleSoundscape extends SpatialSoundscape {
  cancelSequence(){for(const timer of this.sequenceTimers||[])clearTimeout(timer);this.sequenceTimers=new Set();}
  stop(){this.cancelSequence();return super.stop();}
  start(){this.cancelSequence();this.mode='battle';this.lastEvent=null;return super.start();}
  play(file,bus,options={}){
    if(this.mode!=='diagnostic'&&!options.loop){
      if(this.lastEvent!==null&&this.lastEvent!==undefined&&this.context.currentTime-this.lastEvent<9)return;
      this.lastEvent=this.context.currentTime;
    }
    return super.play(file,bus,options);
  }
  async handleVisibility(){if(this.mode==='diagnostic'){if(document.hidden)await this.stop();return;}return super.handleVisibility();}
  async diagnostic(direction,silent=false){
    // Stop all music, ambience and random effects. The diagnostic shares only the
    // listener and volume graph, never mixes with the soundtrack.
    this.cancelSequence();this.mode='diagnostic';this.desired=false;++this.serial;this.clearSources();this.desired=true;const token=this.serial;
    try{
      if(!this.context||this.context.state==='closed')this.graph();
      const unlocked=this.context.resume();this.notify('loading','Preparando diagnóstico isolado…');await unlocked;
      const file='battle-diagnostic.mp3';
      if(!this.buffers.has(file)){
        const response=await fetch(new URL('../assets/audio/'+file,import.meta.url));if(!response.ok)throw new Error('Sinal de diagnóstico indisponível.');
        const buffer=await this.context.decodeAudioData(await response.arrayBuffer());if(token!==this.serial)return;this.buffers.set(file,buffer);
      }
      if(token!==this.serial||!this.desired)return;
      this.updateListener();const positions={front:[0,0,-4],back:[0,0,4],left:[-4,0,0],right:[4,0,0],above:[0,4,0]};
      if(!positions[direction])throw new Error('Direção inválida.');
      if(!silent)this.play(file,'effects',{position:positions[direction],gain:.85});
      this.notify('diagnostic','Diagnóstico isolado · '+direction+'. Música e demais sons desligados.');
    }catch(error){if(token===this.serial){this.desired=false;this.clearSources();this.notify('error',error.message);}}
  }
  async sequence(){
    await this.diagnostic('front',true);if(!this.desired||this.mode!=='diagnostic')return;
    const token=this.serial;
    this.notify('diagnostic','Entre em VR: frente em 15 s, atrás em 23 s, esquerda em 31 s, direita em 39 s, acima em 47 s. Música e ambiente desligados.');
    for(const [index,direction] of ['front','back','left','right','above'].entries()){
      const positions={front:[0,0,-4],back:[0,0,4],left:[-4,0,0],right:[4,0,0],above:[0,4,0]};
      const timer=setTimeout(()=>{this.sequenceTimers.delete(timer);if(token!==this.serial||!this.desired)return;
        this.clearSources();this.play('battle-diagnostic.mp3','effects',{position:positions[direction],gain:.85});
        this.notify('diagnostic','Sinal isolado: '+direction+' · fontes fixas na orientação inicial.');
      },(15+index*8)*1000);this.sequenceTimers.add(timer);
    }
  }
}
