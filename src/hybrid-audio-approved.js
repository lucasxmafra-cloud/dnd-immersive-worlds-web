import {SpatialSoundscape} from './spatial-audio.js?v=3';
import {anchors} from './hybrid-world-approved.js';
const at=(a,y,d)=>[Math.sin(a*Math.PI/180)*d,y,-Math.cos(a*Math.PI/180)*d];
export function config(music='a'){return{
  ambience:'battle-wind.mp3',music:`hybrid-music-${music}.mp3`,continuous:[
    {file:'battle-monument.mp3',bus:'magic',position:anchors.monument,gain:1.2},
    {file:'battle-aura.mp3',bus:'characters',binding:'elysia',position:[0,2,-7],gain:1.1},
    {file:'battle-morgrath.mp3',bus:'characters',binding:'morgrath',position:[0,3,-12],gain:1.5},
    ...anchors.braziers.map(position=>({file:'torch.mp3',bus:'ambience',position,gain:1}))
  ],events:[
    {file:'battle-wings.mp3',binding:'elysia',bus:'characters',position:[0,2,-7],gain:.7,interval:[28,61]},
    ...[-50,0,65].map(a=>({file:'battle-magic.mp3',bus:'magic',position:at(a,2,11),gain:.38,interval:[43,91]})),
    ...[-115,20,130].map(a=>({file:'battle-thunder.mp3',bus:'ambience',position:at(a,10,15),gain:.45,interval:[51,112]})),
    {file:'battle-debris.mp3',bus:'ambience',position:at(-105,.3,7),gain:.3,interval:[54,105]},
    {file:'hybrid-flags.mp3',bus:'ambience',position:at(75,4,9),gain:.32,interval:[34,76]},
    {file:'wood.mp3',bus:'ambience',position:at(-70,2,8),gain:.27,interval:[70,130]}
  ]};}
export class HybridSoundscape extends SpatialSoundscape{
  constructor(scene,world,onState){super(scene,config(),onState);this.world=world;this.levels={master:.55,ambience:.6,music:.35,effects:.4,characters:.5,magic:.4};this.lastEvent=-100;}
  graph(){super.graph();for(const name of ['characters','magic']){const gain=this.context.createGain();gain.gain.value=this.levels[name];gain.connect(this.gains.master);this.gains[name]=gain;}}
  play(file,bus,options={}){
    if(!options.loop){if(this.context.currentTime-this.lastEvent<8)return;this.lastEvent=this.context.currentTime;}
    const emitter=options.binding?this.world.emitter(options.binding):null;
    // Keep silent character loops alive while a model loads or is hidden, so
    // showing it later resumes its sound without restarting the whole scene.
    if(options.binding&&!options.loop&&!emitter?.visible)return;
    const entry=super.play(file,options.bus||bus,{...options,gain:options.binding&&!emitter?.visible?0:options.gain,position:emitter?.position||options.position});
    if(entry){entry.binding=options.binding;entry.baseGain=options.gain??1;if(entry.panner){entry.panner.refDistance=4;entry.panner.maxDistance=60;}}
    return entry;
  }
  updateListener(){super.updateListener();if(!this.context)return;
    for(const entry of this.active){if(!entry.binding)continue;const emitter=this.world.emitter(entry.binding);if(!emitter)continue;
      entry.position=emitter.position;for(const[i,axis]of ['X','Y','Z'].entries())entry.panner['position'+axis].setValueAtTime(emitter.position[i],this.context.currentTime);
      entry.level.gain.setTargetAtTime(emitter.visible?entry.baseGain:0,this.context.currentTime,.04);
    }
  }
  async chooseMusic(id){if(!['a','b'].includes(id))return;const old=this.config.music;await this.setConfig(config(id));if(old!==this.config.music)this.buffers.delete(old);}
}
