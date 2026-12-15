import { startComparison } from './compare-viewer.js?v=2g';

const catalog = [
  {id:'a',label:'A · Pipeline uniforme',file:'praca-pedra-a-4096.jpg',description:'Base 4B com condicionamento esférico e correção seletiva de verde, como a alternativa uniforme do Entreposto. Síntese 2048 × 1024 ampliada neuralmente para 4K. Praça aberta, mas há vestuário moderno, monumento diferente da referência e artefato radial no céu.'},
  {id:'b',label:'B · Referência artística',file:'praca-pedra-b-4096.jpg',description:'Modelo 9B com projeção esférica e referência artística. Maior semelhança dos rostos de pedra e vestuário medieval, mas duplica o monumento e aproxima pessoas demais. Síntese 1792 × 896, ampliada neuralmente e reamostrada para 4K.'},
  {id:'c',label:'C · Multivista + correções locais',file:'praca-pedra-c-4096.jpg',high:'praca-pedra-c-8192.jpg',description:'Prioriza a disposição aberta da A: refinamento 9B multivista, correções de vestuário, limpeza de figuras próximas e correção geométrica do céu. Base 1792 × 896, com inpainting em perspectivas 1024² e ampliação neural para 4K/8K. Relevos, pessoas e arquitetura ainda têm limitações; altura sem calibração métrica.'}
];

startComparison(catalog,{defaultId:'c',seamYaw:180});
