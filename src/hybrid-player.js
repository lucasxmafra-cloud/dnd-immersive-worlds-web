import {startComparison} from './compare-viewer.js';
import {HybridWorld} from './hybrid-world.js?v=3gfinal1';
import {HybridSoundscape} from './hybrid-audio.js?v=3gfinal2';
const scene=document.querySelector('a-scene');
if(!scene.hasLoaded)await new Promise(resolve=>scene.addEventListener('loaded',resolve,{once:true}));
const world=new HybridWorld(scene);window.hybrid=world;
const audio=new HybridSoundscape(scene,world,({state,message})=>{const el=document.querySelector('#audio-status');el.dataset.state=state;el.textContent=message;document.querySelector('#audio-toggle').textContent=state==='paused'?'Retomar áudio':audio.desired?'Desativar áudio':'Ativar áudio';document.querySelector('#audio-toggle').setAttribute('aria-pressed',String(audio.desired));});window.soundscape=audio;
AFRAME.registerComponent('hybrid-update',{tick(time,delta){world.tick(document.hidden?0:delta);},tock(){audio.updateListener();}});scene.setAttribute('hybrid-update','');
for(const [key,label]of Object.entries({master:'Geral',music:'Música',storm:'Tempestade e trovões',wind:'Vento',monument:'Energia do monumento',characters:'Personagens',secondary:'Ambiente secundário'})){const l=document.createElement('label');l.htmlFor='volume-'+key;l.textContent=label;const input=document.createElement('input');input.type='range';input.id=l.htmlFor;input.min=0;input.max=1;input.step=.01;input.value=audio.levels[key];input.addEventListener('input',()=>audio.setVolume(key,input.value));document.querySelector('#audio-controls').append(l,input);}
document.querySelector('#audio-toggle').onclick=()=>audio.desired&&audio.state!=='paused'?audio.stop():audio.start();
document.querySelector('#music').onchange=e=>audio.chooseMusic(e.target.value);
document.querySelector('#sound-bank').onchange=e=>audio.chooseBank(e.target.value);
for(const[id,source]of Object.entries(audio.diagnosticSources())){const option=document.createElement('option');option.value=id;option.textContent=source.label;document.querySelector('#diagnostic-source').append(option);}
document.querySelector('#diagnostic-play').onclick=()=>audio.diagnostic(document.querySelector('#diagnostic-source').value);
document.querySelector('#diagnostic-repeat').onclick=()=>audio.diagnostic(document.querySelector('#diagnostic-source').value,true);
document.querySelector('#resume-storm').onclick=()=>audio.start();
document.querySelector('#models-visible').onchange=e=>{world.modelsVisible=e.target.checked;world.apply();};
document.querySelector('#effects-visible').onchange=e=>{world.effectsVisible=e.target.checked;world.apply();};
document.querySelector('#enter-vr').addEventListener('click',e=>{if(world.mode!=='empty'&&!world.ready){e.stopImmediatePropagation();document.querySelector('#model-status').textContent='Aguarde os modelos ou use a praça vazia.';}},true);
async function loadModels(){const status=document.querySelector('#model-status'),retry=document.querySelector('#retry-models');retry.hidden=true;status.dataset.state='loading';try{await world.load();status.dataset.state='ready';status.textContent='Elysia e Morgrath prontos · 60 mil triângulos no total.';}catch(error){status.dataset.state='error';status.textContent=error.message+' Use a praça vazia ou tente novamente.';retry.hidden=false;}}
document.querySelector('#retry-models').onclick=loadModels;
const descriptions={empty:'Somente o panorama; sem personagens ou efeitos 3D.',static:'GLBs imóveis para comparar escala, identidade e iluminação.',levitate:'Elysia inteira levita suavemente; Morgrath permanece imóvel.',full:'Personagens, levitação e efeitos opcionais. Ative o áudio por toque.'};
scene.addEventListener('panorama-ready',e=>{world.mode=e.detail.id;world.apply();world.updateEnvironment();document.querySelector('#audio-toggle').disabled=world.mode!=='full';if(world.mode!=='full')audio.stop();if(world.mode!=='empty'&&!world.ready&&!world.loading)loadModels();else if(world.mode==='empty'&&!world.ready&&!world.loading){document.querySelector('#model-status').dataset.state='off';document.querySelector('#model-status').textContent='Praça vazia. Escolha um modo 3D para carregar os personagens.';}});
startComparison(Object.entries(descriptions).map(([id,description])=>({id,label:document.querySelector(`#scenario option[value="${id}"]`).textContent,file:'hybrid-square-4096.jpg',high:'hybrid-square-8192.jpg',description})),{defaultId:'full'});
document.querySelector('#resolution-note').textContent='Geração nativa: 2304 × 1152. Visualizações 4096 × 2048 e 8192 × 4096 ampliadas com Real-ESRGAN; não são geração nativa 4K/8K. Reflexão ambiente LDR reduzida, sem HDR capturado.';
const stats=setInterval(()=>{const info=scene.renderer.info;document.querySelector('#render-stats').textContent=`${info.render.calls} chamadas de desenho · ${info.render.triangles.toLocaleString('pt-BR')} triângulos renderizados · ${info.memory.textures} texturas · medição neste navegador, sem certificação de desempenho do Quest.${world.environmentAvailable===false?' Reflexão ambiente indisponível; iluminação básica ativa.':''}`;},3000);
window.addEventListener('pagehide',()=>{clearInterval(stats);world.dispose();});
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
