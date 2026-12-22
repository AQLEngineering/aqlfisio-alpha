import {trackCameraPose} from './live-camera-pose.mjs?v=studio-record1';
const el=id=>document.getElementById(id);
const dialog=el('studioRecordDialog'),preview=el('studioCamera'),open=el('studioRecordOpen'),start=el('studioRecordStart'),stop=el('studioRecordStop'),cancel=el('studioRecordCancel'),overlay=el('studioRecordCountdown'),badge=el('studioRecordBadge'),clock=el('studioRecordClock'),status=el('studioRecordStatus');
const upload=el('upload'),file=el('file'),pose=el('studioCameraPose'),quality=el('studioCameraQuality');
const formats=['video/mp4','video/webm;codecs=vp8','video/webm'];
let active=null;
const update=(s,phase,detail)=>{
 if(active!==s)return;
 s.phase=phase;
 start.hidden=phase==='recording'||phase==='finishing';
 start.disabled=phase!=='ready';
 stop.hidden=phase!=='recording';
 badge.hidden=phase!=='recording';
 overlay.hidden=phase!=='countdown';
 status.textContent=detail;
};
function release(){
 const s=active;
 active=null;
 if(!s)return;
 clearInterval(s.timer);
 s.stopTracking?.();
 if(s.recorder?.state==='recording'){try{s.recorder.stop();}catch{}}
 s.stream?.getTracks().forEach(t=>t.stop());
 preview.srcObject=null;
}
function close(){release();if(dialog.open)dialog.close();}
function fail(s,message){
 if(active!==s)return;
 clearInterval(s.timer);
 s.stopTracking?.();
 if(s.recorder?.state==='recording'){try{s.recorder.stop();}catch{}}
 s.stream?.getTracks().forEach(t=>t.stop());
 preview.srcObject=null;
 update(s,'error',message);
}
open.addEventListener('click',async()=>{
 if(upload.disabled||dialog.open)return;
 const s={phase:'opening'};active=s;quality.textContent='';
 dialog.showModal();
 update(s,'opening','A abrir a câmara…');
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
  fail(s,'Este navegador não permite gravar aqui. Podes importar o vídeo como ficheiro.');return;
 }
 try{
  const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720},facingMode:{ideal:'user'}},audio:false});
  if(active!==s){stream.getTracks().forEach(t=>t.stop());return;}
  s.stream=stream;
  for(const track of stream.getVideoTracks())track.addEventListener('ended',()=>fail(s,'A câmara desligou-se. Fecha esta janela e tenta de novo.'));
  preview.srcObject=stream;
  await preview.play();
  if(active!==s)return;
  s.stopTracking=trackCameraPose(preview,pose,quality);
  update(s,'ready','A câmara está pronta. O vídeo fica neste navegador, sem som (até 5 minutos).');
 }catch(err){
  fail(s,err?.name==='NotAllowedError'?'Permite o acesso à câmara no navegador e tenta de novo.':'Não consegui abrir a câmara. Verifica se está ligada ou em uso noutra aplicação.');
 }
});
start.addEventListener('click',()=>{
 const s=active;
 if(s?.phase!=='ready')return;
 const deadline=performance.now()+10000;
 overlay.textContent='10';
 update(s,'countdown','A gravação começa dentro de 10 segundos.');
 s.timer=setInterval(()=>{
  const left=Math.ceil((deadline-performance.now())/1000);
  if(left>0){overlay.textContent=String(left);return;}
  clearInterval(s.timer);
  if(active===s)record(s);
 },50);
});
function record(s){
 try{
  const mimeType=formats.find(type=>MediaRecorder.isTypeSupported(type));
  s.recorder=new MediaRecorder(s.stream,mimeType?{mimeType,videoBitsPerSecond:4000000}:undefined);
  const chunks=[];
  s.recorder.addEventListener('dataavailable',event=>{if(event.data.size)chunks.push(event.data);});
  s.recorder.addEventListener('error',()=>fail(s,'A gravação falhou. Fecha esta janela e tenta de novo.'));
  s.recorder.addEventListener('stop',()=>{
   if(active!==s||s.phase!=='finishing')return;
   if(!chunks.length){fail(s,'A gravação não tem vídeo. Tenta novamente.');return;}
   const type=s.recorder.mimeType||chunks[0].type||'video/webm';
   const recorded=new File(chunks,'gravacao-'+Date.now()+(/mp4/i.test(type)?'.mp4':'.webm'),{type});
   const detail={file:recorded,handled:false};
   file.dispatchEvent(new CustomEvent('aql:creator-open-video',{detail}));
   if(detail.handled)close();else fail(s,'Não consegui abrir a gravação no editor.');
  });
  clock.textContent='00:00';
  s.recorder.start(500);
  update(s,'recording','A gravar. Carrega em «Terminar gravação» quando acabares.');
  const begun=performance.now();
  s.timer=setInterval(()=>{
   const elapsed=Math.floor((performance.now()-begun)/1000);
   clock.textContent=[Math.floor(elapsed/60),elapsed%60].map(n=>String(n).padStart(2,'0')).join(':');
   if(elapsed>=300)finish();
  },200);
 }catch{fail(s,'O navegador não conseguiu iniciar a gravação. Podes importar um vídeo.');}
}
function finish(){
 const s=active;
 if(s?.phase!=='recording')return;
 clearInterval(s.timer);
 s.stopTracking?.();
 update(s,'finishing','A preparar o vídeo…');
 try{s.recorder.stop();}catch{fail(s,'Não consegui terminar a gravação. Tenta de novo.');}
}
stop.addEventListener('click',finish);
cancel.addEventListener('click',close);
dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
dialog.addEventListener('close',()=>{if(!dialog.open)release();});
window.addEventListener('pagehide',close);
