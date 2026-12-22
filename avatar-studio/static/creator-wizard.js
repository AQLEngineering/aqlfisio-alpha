(() => {
  const get=id=>document.getElementById(id);
  const hiddenSteps=get('steps'), progress=get('studioWizardProgress');
  const uploadStage=get('studioUploadStage'), drop=get('studioDropVideo'), file=get('file');
  const upload=get('upload'), message=get('studioUploadMessage'), status=get('status'), detail=get('detail');
  const workflow=get('studioCreatorWorkflow');
  const video=get('source'), track=get('studioTrimTrack'), seek=get('seek');
  const start=get('start'), end=get('end'), handles=[get('studioTrimStart'),get('studioTrimEnd')];
  const keep=get('studioKeepVideo'), statusPanel=status.closest('.compact-editor-status');
  const steps=[...progress.children];
  let fileMessage='',drag=null,chosen=null,previous=-1,reached=0;
  function sync(){
    const engineStep=[...hiddenSteps.children].findIndex(x=>x.classList.contains('active'));
    reached=engineStep<=0?0:engineStep>=3&&get('report').textContent?2:1;
    if(reached!==previous){chosen=null;previous=reached;}
    const stage=chosen??reached;
    const isReading=stage===0&&upload.disabled;
    workflow.hidden=stage===0&&!isReading;
    workflow.classList.toggle('is-reading-video',isReading);
    workflow.inert=isReading;
    uploadStage.hidden=stage!==0;
    keep.hidden=reached===0;
    keep.disabled=upload.disabled;
    statusPanel.hidden=['Captura concluída','Movimento aplicado'].includes(status.textContent);
    drop.disabled=upload.disabled;
    drop.setAttribute('aria-busy',String(upload.disabled));
    steps.forEach((el,i)=>{
      const button=el.querySelector('button');
      button.disabled=i>reached||upload.disabled;
      el.classList.toggle('active',i===stage);
      el.classList.toggle('done',i<stage);
      if(i===stage)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
    });
    if(stage===0){
      const summary=upload.disabled?[status.textContent||'A abrir o vídeo…',detail.textContent].filter(Boolean).join(' · ')
        :status.textContent==='Não concluído'?detail.textContent:'';
      const textValue=fileMessage||summary;
      if(message.textContent!==textValue)message.textContent=textValue;
    }
    paint();
  }
  function go(stage){
    if(stage>reached||upload.disabled)return;
    chosen=stage;
    video.pause();
    sync();
    if(stage===2&&!get('studioOpenSave').disabled)get('studioOpenSave').click();
  }
  steps.forEach((el,i)=>el.querySelector('button').addEventListener('click',()=>go(i)));
  keep.addEventListener('click',()=>{
    go(1);
    steps[1].querySelector('button').focus();
  });
  function selectedFile(value){
    const type=value?.type||'', name=value?.name||'';
    return /^video\//i.test(type)||/\.(?:mp4|mov|webm|m4v|ogv)$/i.test(name);
  }
  drop.addEventListener('click',()=>{if(!drop.disabled)file.click();});
  file.addEventListener('change',e=>{
    if(!file.files.length)return;
    fileMessage='';
    if(!selectedFile(file.files[0])){
      fileMessage='Escolhe um ficheiro de vídeo, por exemplo MP4 ou MOV.';
      file.value='';e.stopImmediatePropagation();sync();
    }
  },{capture:true});
  function droppedFile(data){
    const files=Array.from(data?.files||[]);
    if(files.length)return files.length===1?files[0]:null;
    const items=Array.from(data?.items||[]).filter(item=>item.kind==='file');
    return items.length===1?items[0].getAsFile():null;
  }
  for(const name of ['dragenter','dragover','dragleave','drop']){
    uploadStage.addEventListener(name,e=>{
      e.preventDefault();
      drop.classList.toggle('is-dragging',(name==='dragenter'||name==='dragover')&&!drop.disabled);
      if((name==='dragenter'||name==='dragover')&&e.dataTransfer)e.dataTransfer.dropEffect=drop.disabled?'none':'copy';
      if(name!=='drop'||drop.disabled)return;
      const item=droppedFile(e.dataTransfer);
      if(!selectedFile(item)){
        fileMessage='Arrasta um ficheiro de vídeo do computador, não um link. Serve um MP4 ou MOV.';sync();return;
      }
      fileMessage='';
      const detail={file:item,handled:false};
      file.dispatchEvent(new CustomEvent('aql:creator-open-video',{detail}));
      if(!detail.handled){fileMessage='Não foi possível abrir o ficheiro arrastado. Usa Selecionar ficheiro para tentar novamente.';sync();}
    });
  }
  const stamp=t=>Number(t).toLocaleString('pt-PT',{minimumFractionDigits:2,maximumFractionDigits:2})+' s';
  const low=()=>Number(start.value)||0, high=()=>Number(end.value)||0;
  const duration=()=>Number.isFinite(video.duration)?video.duration:0;
  const gap=.10;
  const clamp=(n,min,max)=>Math.min(Math.max(min,max),Math.max(min,n));
  function paint(){
    const total=duration();
    const off=seek.disabled||start.disabled||end.disabled||!total;
    const values=[low(),high()];
    for(let i=0;i<2;i++){
      const handle=handles[i],min=i?Math.min(total,values[0]+gap):0,max=i?total:Math.max(0,values[1]-gap);
      handle.disabled=off;
      handle.setAttribute('aria-valuemin',min.toFixed(3));handle.setAttribute('aria-valuemax',max.toFixed(3));
      handle.setAttribute('aria-valuenow',values[i].toFixed(3));handle.setAttribute('aria-valuetext',stamp(values[i]));
      track.style.setProperty(i?'--clip-end':'--clip-start',total?clamp(values[i]/total,0,1)*100+'%':i?'100%':'0%');
    }
    get('studioTrimStartValue').textContent=stamp(values[0]);get('studioTrimEndValue').textContent=stamp(values[1]);
    const hint=get('studioTrimHint');
    const length=Math.max(0,values[1]-values[0]);
    const exceeded=length>60.0001;
    const notice=exceeded?'O excerto tem '+stamp(length)+'. Reduz para 60 s ou menos.':
      total?'Excerto: '+stamp(length)+' · máximo 60 s.':'Seleciona um excerto de até 60 segundos.';
    hint.dataset.limit=exceeded?'exceeded':'ok';
    if(hint.textContent!==notice)hint.textContent=notice;
  }
  function setBoundary(i,newValue){
    const total=duration(),input=i?end:start;
    if(handles[i].disabled||!total)return false;
    const next=clamp(newValue,i?Math.min(total,low()+gap):0,i?total:Math.max(0,high()-gap));
    if(Math.abs(Number(input.value)-next)<.0005)return false;
    input.value=next.toFixed(3);
    video.pause();video.currentTime=next;
    paint();return true;
  }
  function changed(i){(i?end:start).dispatchEvent(new Event('change',{bubbles:true}));}
  handles.forEach((h,i)=>{
    h.addEventListener('pointerdown',e=>{
      if(h.disabled||drag||e.button!==0)return;
      e.preventDefault();h.focus();h.setPointerCapture(e.pointerId);
      const rect=track.getBoundingClientRect();
      drag={id:e.pointerId,x:e.clientX,at:i?high():low(),width:rect.width,dirty:false};
    });
    h.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId||!drag.width)return;
      drag.dirty=setBoundary(i,drag.at+(e.clientX-drag.x)*duration()/drag.width)||drag.dirty;
    });
    const finish=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const dirty=drag.dirty;drag=null;
      if(dirty)changed(i);
    };
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])h.addEventListener(ev,finish);
    h.addEventListener('keydown',e=>{
      const delta=e.shiftKey?1:.1;
      let val=i?high():low();
      if(e.key==='Home')val=i?low()+gap:0;
      else if(e.key==='End')val=i?duration():high()-gap;
      else if(['ArrowRight','ArrowUp','ArrowLeft','ArrowDown'].includes(e.key))val+=['ArrowRight','ArrowUp'].includes(e.key)?delta:-delta;
      else return;
      e.preventDefault();if(setBoundary(i,val))changed(i);
    });
  });
  const observer=new MutationObserver(sync);
  observer.observe(hiddenSteps,{attributes:true,subtree:true,attributeFilter:['class']});
  for(const x of [upload,seek,start,end])observer.observe(x,{attributes:true,attributeFilter:['disabled','max']});
  for(const x of [status,detail,get('report')])observer.observe(x,{childList:true});
  video.addEventListener('loadedmetadata',paint);
  sync();
})();
