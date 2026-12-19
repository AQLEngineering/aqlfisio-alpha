const joints=[0,11,12,13,14,15,16,19,20,23,24,25,26,27,28,29,30,31,32];
const edges=[[11,12],[11,13],[13,15],[15,19],[12,14],[14,16],[16,20],[11,23],[12,24],[23,24],[23,25],[25,27],[27,29],[29,31],[24,26],[26,28],[28,30],[30,32]];
const messages={
 frame:'Afasta-te um pouco para caber o corpo inteiro.',
 missing:'Posiciona-te de corpo inteiro à frente da câmara.',
 hands:'Mãos pouco visíveis. Evita tapá-las com o corpo.',
 feet:'Pés pouco visíveis. Mostra-os por inteiro à câmara.',
 body:'Alguns pontos não estão claros. Experimenta melhorar a luz ou o ângulo.',
 clear:'Corpo inteiro visível. Movimento a ser detetado.',
};
const visible=p=>p&&Math.min(p.visibility??1,p.presence??1)>=.52;
export function frameQuality(points){
 if(!points?.length)return 'missing';
 const close=i=>visible(points[i])&&(points[i].x<.045||points[i].x>.955||points[i].y<.045||points[i].y>.955);
 if(joints.some(close))return 'frame';
 if(![0,11,12,23,24].every(i=>visible(points[i])))return 'body';
 if(![27,28,31,32].every(i=>visible(points[i])))return 'feet';
 if(![15,16,19,20].every(i=>visible(points[i])))return 'hands';
 return 'clear';
}
export function trackCameraPose(video,canvas,status){
 let stopped=false,model,timer,lastFrame=-1,lastTime=0,current='',pending='',streak=0;
 const ctx=canvas.getContext('2d');
 function show(text){if(!stopped&&status.textContent!==text)status.textContent=text;}
 function paint(points){
  const w=Math.round(canvas.clientWidth),h=Math.round(canvas.clientHeight);
  if(!w||!h||!video.videoWidth)return;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  ctx.clearRect(0,0,w,h);
  if(!points?.length)return;
  const scale=Math.min(w/video.videoWidth,h/video.videoHeight),vw=video.videoWidth*scale,vh=video.videoHeight*scale;
  const coords=i=>[(w-vw)/2+points[i].x*vw,(h-vh)/2+points[i].y*vh];
  ctx.strokeStyle='#7ed6ff';ctx.lineWidth=2;ctx.fillStyle='#fff';
  for(const [a,b] of edges){if(!visible(points[a])||!visible(points[b]))continue;ctx.beginPath();ctx.moveTo(...coords(a));ctx.lineTo(...coords(b));ctx.stroke();}
  for(const i of joints){if(!visible(points[i]))continue;ctx.beginPath();ctx.arc(...coords(i),2.6,0,Math.PI*2);ctx.fill();}
 }
 function tick(){
  if(stopped)return;
  const begun=performance.now();
  try{
   if(document.visibilityState!=='hidden'&&video.readyState>=2&&video.currentTime!==lastFrame){
    lastFrame=video.currentTime;lastTime=Math.max(lastTime+1,begun);
    const points=model.detectForVideo(video,lastTime).landmarks?.[0];
    paint(points);
    const quality=frameQuality(points);
    if(quality===pending)streak++;else{streak=1;pending=quality;}
    if(streak>=3&&quality!==current){current=quality;show(messages[quality]);}
   }
   timer=setTimeout(tick,Math.max(145,(performance.now()-begun)*2));
  }catch{model?.close();model=null;paint();show('Pontos indisponíveis nesta sessão. Podes continuar a gravar.');}
 }
 show('A preparar os pontos do corpo…');
 void (async()=>{
  try{
   const {FilesetResolver,PoseLandmarker}=await import('./vision/vision_bundle.mjs');
   if(stopped)return;
   const files=await FilesetResolver.forVisionTasks(new URL('./vision/wasm',import.meta.url).href);
   if(stopped)return;
   const detector=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:new URL('../models/pose_landmarker_full.task',import.meta.url).href,delegate:'CPU'},runningMode:'VIDEO',numPoses:1});
   if(stopped){detector.close();return;}
   model=detector;tick();
  }catch{show('Pontos indisponíveis nesta sessão. Podes continuar a gravar.');}
 })();
 return ()=>{stopped=true;clearTimeout(timer);model?.close();model=null;ctx.clearRect(0,0,canvas.width,canvas.height);};
}
