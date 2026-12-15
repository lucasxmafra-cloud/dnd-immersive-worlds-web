export const warehouseSoundscape={
  ambience:'entreposto-ambience.mp3',music:'entreposto-music.mp3',
  continuous:[
    {file:'torch.mp3',position:[-4,1.3,-5],gain:.16},
    {file:'torch.mp3',position:[5,1.8,2],gain:.12}
  ],
  events:[
    {file:'drip.mp3',position:[-3,3,-7],gain:.5,interval:[12,34]},
    {file:'chain.mp3',position:[4,3,-4],gain:.32,interval:[39,89]},
    {file:'wood.mp3',position:[-4,4,3],gain:.26,interval:[32,83]},
    {file:'rats.mp3',position:[-4,-1.4,2],endPosition:[2,-1.4,3],gain:.2,interval:[57,117]}
  ]
};
export const warehouseAiSoundscape={...warehouseSoundscape,
  continuous:[...warehouseSoundscape.continuous,{file:'ai-wind.mp3',position:[-3,4,-7],gain:.12}],
  events:warehouseSoundscape.events.map(event=>event.file==='drip.mp3'?{...event,file:'ai-drip.mp3',interval:[27,57],gain:.35}:event.file==='chain.mp3'?{...event,file:'ai-chain.mp3',gain:.27}:event)
};
