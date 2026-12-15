import {SpatialSoundscape} from './spatial-audio.js?v=3';
import {warehouseSoundscape,warehouseAiSoundscape} from './entreposto-soundscape.js?v=3';
const scene=document.querySelector('a-scene'),button=document.querySelector('#audio-toggle'),status=document.querySelector('#audio-status');
const audio=new SpatialSoundscape(scene,warehouseSoundscape,({state,message})=>{
  status.textContent=message;status.dataset.state=state;button.textContent=state==='paused'?'Retomar áudio':audio.desired?'Desligar áudio':'Ativar áudio';button.setAttribute('aria-pressed',String(audio.desired));
});window.soundscape=audio;
button.addEventListener('click',()=>audio.desired&&audio.state!=='paused'?audio.stop():audio.start());
document.querySelector('#audio-bank').addEventListener('change',event=>audio.setConfig(event.target.value==='ai'?warehouseAiSoundscape:warehouseSoundscape));
for(const name of ['master','ambience','music','effects'])document.querySelector(`#volume-${name}`).addEventListener('input',event=>audio.setVolume(name,event.target.value));
AFRAME.registerComponent('soundscape-listener',{tock(){audio.updateListener();},remove(){audio.stop();}});
scene.setAttribute('soundscape-listener','');
