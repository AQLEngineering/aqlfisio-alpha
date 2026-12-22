export function isLocalVideo(file){
  return file instanceof File&&(Boolean(file.type?.startsWith('video/'))||/\.(?:mp4|mov|webm|m4v|ogv)$/i.test(file.name));
}

function waitUntilReady(video,minimum,timeout){
  return new Promise((resolve,reject)=>{
    let tick, deadline;
    const events=['loadedmetadata','loadeddata','canplay','seeked','progress','error'];
    function finish(error){
      clearInterval(tick);clearTimeout(deadline);
      for(const type of events)video.removeEventListener(type,check);
      if(error)reject(error);else resolve();
    }
    function check(){
      if(video.error)finish(new Error('Não foi possível ler este vídeo. Tenta um ficheiro MP4 (H.264) ou MOV compatível com o navegador.'));
      else if(video.readyState>=minimum)finish();
    }
    for(const type of events)video.addEventListener(type,check);
    tick=setInterval(check,120);
    deadline=setTimeout(()=>finish(new Error(minimum===1?'Não consegui abrir o vídeo. Tenta outro ficheiro MP4 ou MOV.':'O navegador não conseguiu ler os fotogramas. Tenta um MP4 com vídeo H.264.')),timeout);
    check();
  });
}

export async function loadLocalVideo(video,url){
  video.preload='auto';
  video.muted=true;
  video.playsInline=true;
  video.src=url;
  video.load();
  await waitUntilReady(video,1,16000);
  if(video.duration===Infinity){
    // MediaRecorder WebM may omit duration; seek to the end to discover it.
    await new Promise(resolve=>{
      const events=['durationchange','seeked','timeupdate','error'];
      const done=()=>{clearTimeout(timer);for(const type of events)video.removeEventListener(type,check);resolve();};
      const check=()=>{if(Number.isFinite(video.duration)||video.error)done();};
      const timer=setTimeout(done,5000);
      for(const type of events)video.addEventListener(type,check);
      try{video.currentTime=1e8;}catch{done();}
      check();
    });
    if(Number.isFinite(video.duration))video.currentTime=0;
  }
  if(!Number.isFinite(video.duration)||video.duration<.15)
    throw Error('Seleciona um vídeo com pelo menos 0,15 segundos.');
  if(video.readyState<2&&video.seekable.length){
    try { video.currentTime=Math.min(.01,video.duration/4); } catch {}
  }
  await waitUntilReady(video,2,16000);
}
