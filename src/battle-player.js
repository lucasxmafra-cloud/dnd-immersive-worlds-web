import {BattleSoundscape,battleSoundscape} from './battle-audio.js?v=3f2';
import {startComparison} from './compare-viewer.js?v=3';
const scene=document.querySelector('a-scene'),button=document.querySelector('#audio-toggle'),status=document.querySelector('#audio-status');
const audio=new BattleSoundscape(scene,battleSoundscape,({state,message})=>{
  status.textContent=message;status.dataset.state=state;button.textContent=state==='paused'?'Retomar batalha':audio.desired?'Desligar áudio':'Ativar trilha e ambiente';button.setAttribute('aria-pressed',String(audio.desired));
});window.soundscape=audio;
button.addEventListener('click',()=>audio.desired&&audio.state!=='paused'?audio.stop():audio.start());
document.querySelector('#resume-battle').addEventListener('click',()=>audio.start());
for(const name of ['master','ambience','music','effects'])document.querySelector(`#volume-${name}`).addEventListener('input',event=>audio.setVolume(name,event.target.value));
document.querySelector('#diagnostic-play').addEventListener('click',()=>audio.diagnostic(document.querySelector('#diagnostic-position').value));
document.querySelector('#diagnostic-sequence').addEventListener('click',()=>audio.sequence());
AFRAME.registerComponent('battle-listener',{tock(){audio.updateListener();},remove(){audio.stop();}});scene.setAttribute('battle-listener','');
startComparison([
 {id:'integrated-a',label:'F-A · Regeneração uniforme',file:'battle-a-4096.jpg',high:'battle-a-8192.jpg',description:'Panorama inteiro gerado por IA, incluindo personagens. Referência orienta identidade e arte; nenhuma fotografia ou recorte foi recolocado. Geração nativa 2048 × 1024, ampliação neural 4K/8K. Identidade/anatomia/arquitetura continuam experimentais.'},
 {id:'integrated-b',label:'F-B · Reconstrução integrada',file:'battle-b-4096.jpg',high:'battle-b-8192.jpg',description:'Candidata: inpainting SDXL com IP-Adapter Plus e referências individuais, após reconstrução do mundo. Elmo, traje e anatomia regenerados, sem fotografia ou plano de personagem colado. Montagem 4K preserva patches nativos 768²; 8K ampliado. Feições, escala e arquitetura ainda diferem da referência. Não é reconstrução 3D.'},
 {id:'previous-a',label:'Anterior · Região frontal protegida',file:'elysia-a-4096.jpg',high:'elysia-a-8192.jpg',description:'Versão anterior preservada para comparação; personagens reconhecíveis, mas transição frontal reprovada pelo usuário. A estratégia por camadas anterior continua no link de histórico.'}
],{defaultId:'integrated-b',seamYaw:180});
