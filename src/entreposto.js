import { startComparison } from './compare-viewer.js?v=2g';
const catalog=[
  {id:'xl-v1',label:'SDXL V1',file:'entreposto-xl-v1.jpg',description:'Primeiro teste SDXL. Referência frontal preservada; extensões com desfoque e estruturas inconsistentes. Montagem em 4K.'},
  {id:'xl-v2',label:'SDXL V2',file:'entreposto-xl-v2.jpg',description:'Segundo teste SDXL, com maior sobreposição. Versão 4K da montagem 8K; a resolução maior não resolveu o realismo das áreas novas.'},
  {id:'klein-v1',label:'Klein V1',file:'entreposto-klein-v1.jpg',description:'Primeiro teste Klein. Estrutura mais coerente, com tonalidade esverdeada. Referência frontal recolocada; síntese 2K montada em 4K.'},
  {id:'klein-v2',label:'Klein V2',file:'entreposto-klein-v2.jpg',description:'Segundo teste Klein. Piso e disposição dos objetos mais definidos. Referência frontal recolocada; diferenças visíveis na transição. Síntese 2K montada em 4K.'},
  {id:'uniforme',label:'Alternativa mais uniforme',file:'entreposto-uniforme.jpg',description:'Referência aprovada no Quest para presença e continuidade. Derivada de Klein V2, ampliada de 2K para 4K, sem reposição dos pixels da imagem frontal.'},
  {id:'f-sharp',label:'Maior nitidez',file:'entreposto-2f-sharp-4096.jpg',high:'entreposto-2f-sharp-8192.jpg',description:'Ampliação neural da versão uniforme para 8K, sem regenerar a arquitetura. Selecione 8K para comparar o detalhe; o modo 4K usa uma redução da mesma versão.'},
  {id:'f-light',label:'Nitidez + iluminação suave',file:'entreposto-2f-light-4096.jpg',high:'entreposto-2f-light-8192.jpg',description:'Mesma geometria da versão mais nítida, com sombras ligeiramente mais claras. Preserva o caráter quente das lanternas e a luz azulada das janelas. Candidata de combinação sem mudar a perspectiva.'},
  {id:'f-standing',label:'Observador em pé',file:'entreposto-2f-standing-4096.jpg',high:'entreposto-2f-standing-8192.jpg',description:'Tentativa de perspectiva regenerada para observador em pé, com altura solicitada de 1,65 m. A escala não é calibrada e a arquitetura pode variar. O usuário não percebeu melhora de altura no teste físico.'},
  {id:'f-seam',label:'Junção reconstruída',file:'entreposto-2g-seam-4096.jpg',high:'entreposto-2g-seam-8192.jpg',description:'Parte da opção 7, com reconstrução localizada por IA da junção usando vistas sobrepostas. Compare 7 e 9 na região de encontro e nas margens. Mantém o contexto externo no mestre; podem restar alterações locais de arquitetura. Aprovada pelo usuário no Quest para uso na sessão; pequenas imperfeições permanecem aceitáveis no armazém abandonado.'}
];

startComparison(catalog,{defaultId:document.body.dataset.defaultScene||'uniforme'});
