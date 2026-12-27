import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {applyInesPalette,applyInesRoom} from './ines-palette.mjs';
import {frameApprovedMove} from './approved-move-framing.mjs';
const sha=/^[a-f0-9]{64}$/;
const path=/^\/fisio\/exercises\/illustrations\/aql-ines-20261227\/v1-(?:move-)?[a-z0-9-]+-[a-f0-9]{16}-(?:768|1280)\.webp$/;
const MIB=1024*1024;
const hash=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
export function validApprovedMove(row){
 return !!row&&/^v1-(?:move-)?[a-z0-9-]+$/.test(row.id)&&typeof row.name==='string'&&sha.test(row.sha256)&&sha.test(row.gzipSha256)&&Number.isSafeInteger(row.bytes)&&row.bytes>=28&&row.bytes<=32*MIB&&Number.isSafeInteger(row.gzipBytes)&&row.gzipBytes>18&&row.gzipBytes<=32*MIB&&path.test(row.photo?.thumbnail)&&path.test(row.photo?.full)&&sha.test(row.photo.thumbSha256)&&sha.test(row.photo.fullSha256)&&[row.photo.thumbBytes,row.photo.fullBytes].every(n=>Number.isSafeInteger(n)&&n>=12&&n<=2*MIB);
}
export function validatePlaybackResponse(row,reply,base){
 if(!validApprovedMove(row)||!reply||reply.id!==row.id||reply.sha256!==row.sha256||reply.bytes!==row.bytes||reply.gzipBytes!==row.gzipBytes||reply.gzipSha256!==row.gzipSha256||reply.encoding!=='gzip')throw Error('Referência da animação inválida.');
 const url=new URL(reply.playbackUrl),prefix='/storage/v1/object/sign/avatar-studio-alpha-private/';
 if(url.origin!==base||!url.pathname.startsWith(prefix)||decodeURIComponent(url.pathname.slice(prefix.length))!=='approved-move-20261227/avatars/'+row.sha256+'.glb.gz'||!url.searchParams.has('token'))throw Error('A animação não está disponível.');
 return url.href;
}
export function validatePhotoResponse(row,width,reply,base){
 const sha256=width===768?row.photo.thumbSha256:row.photo.fullSha256,bytes=width===768?row.photo.thumbBytes:row.photo.fullBytes;
 if(!validApprovedMove(row)||![768,1280].includes(width)||!reply||reply.id!==row.id||reply.width!==width||reply.sha256!==sha256||reply.bytes!==bytes)throw Error('Referência da imagem inválida.');
 const url=new URL(reply.playbackUrl),prefix='/storage/v1/object/sign/avatar-studio-alpha-private/';
 if(url.origin!==base||!url.pathname.startsWith(prefix)||decodeURIComponent(url.pathname.slice(prefix.length))!=='approved-move-20261227/photos/'+sha256+'.webp'||!url.searchParams.has('token')||url.username||url.password||url.hash)throw Error('Imagem indisponível.');
 return url.href;
}
export async function decodeApprovedPhoto(response,row,width,signal){
 if(!validApprovedMove(row)||!response.ok||!response.body)throw Error('Imagem indisponível.');
 const sha256=width===768?row.photo.thumbSha256:row.photo.fullSha256,bytes=width===768?row.photo.thumbBytes:row.photo.fullBytes;
 const decoded=await boundedRead(response.body,bytes,signal),u=new Uint8Array(decoded);
 if(await hash(decoded)!==sha256||String.fromCharCode(...u.slice(0,4))!=='RIFF'||String.fromCharCode(...u.slice(8,12))!=='WEBP')throw Error('Imagem inválida.');
 return new Blob([decoded],{type:'image/webp'});
}
async function boundedRead(stream,max,signal){
 const reader=stream.getReader(),chunks=[];let total=0;
 try{for(;;){signal?.throwIfAborted();const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>max)throw Error('Ficheiro maior do que o manifesto.');chunks.push(value);}}
 catch(e){await reader.cancel().catch(()=>{});throw e;}finally{reader.releaseLock();}
 if(total!==max)throw Error('Tamanho da animação não corresponde ao manifesto.');
 const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}return bytes.buffer;
}
export async function decodeApprovedMove(response,row,signal){
 if(!validApprovedMove(row)||!response.ok||!response.body)throw Error('Animação indisponível.');
 const compressed=await boundedRead(response.body,row.gzipBytes,signal);
 if(await hash(compressed)!==row.gzipSha256)throw Error('Integridade do ficheiro comprimido não confirmada.');
 signal?.throwIfAborted();const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
 const decoded=await boundedRead(stream,row.bytes,signal);
 if(await hash(decoded)!==row.sha256)throw Error('Integridade da animação não confirmada.');
 const magic=new Uint8Array(decoded,0,4);if(magic[0]!==103||magic[1]!==108||magic[2]!==84||magic[3]!==70)throw Error('GLB inválido.');
 return decoded;
}
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
function disposeModel(scene){scene?.traverse(o=>{o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){for(const v of Object.values(m))if(v?.isTexture){v.dispose();const i=v.source?.data;if(typeof ImageBitmap!=='undefined'&&i instanceof ImageBitmap)i.close();}m.dispose?.();}});}
export function renderApprovedMoveGallery(panel,items,{readAnimation,readPhoto,isCurrent=()=>true}={}){
 if(!panel||typeof readAnimation!=='function'||typeof readPhoto!=='function'||!Array.isArray(items)||items.length!==100||new Set(items.map(x=>x.id)).size!==100||!items.every(validApprovedMove)||!isCurrent())throw Error('Catálogo aprovado indisponível.');
 panel.replaceChildren();
 const photoAbort=new AbortController(),photoURLs=new Map(),pending=new Map();
 let dead=false,photoObserver;
 const loadPhoto=async(row,width,img)=>{
  const key=row.id+':'+width;
  if(!pending.has(key))pending.set(key,(async()=>{const blob=await readPhoto(row,width,photoAbort.signal);if(dead||!isCurrent())throw Error('Sessão alterada');const url=URL.createObjectURL(blob);photoURLs.set(key,url);return url;})().catch(e=>{pending.delete(key);throw e;}));
  try{const u=await pending.get(key);if(!dead&&isCurrent()&&img.isConnected)img.src=u;}catch{}
 };
 let currentClose=()=>{};const heading=el('h2','', 'Catálogo AQL Move aprovado'),summary=el('p','helper','100 exercícios · ilustrações Inês e animações revistas. A publicação não altera prescrições existentes.'),
 search=el('input');search.type='search';search.placeholder='Pesquisar exercício';search.setAttribute('aria-label','Pesquisar catálogo aprovado');
 const counter=el('p','helper'),cards=el('div','library-list approved-move-grid');panel.append(heading,summary,search,counter,cards);panel.hidden=false;
 const open=async row=>{
  currentClose();if(!isCurrent())return;
  const controller=new AbortController(),signal=controller.signal;
  const dialog=el('dialog','approved-move-dialog'),title=el('h2','',row.name),actions=el('div','card-actions'),pause=el('button','secondary','Pausar'),close=el('button','secondary','Fechar'),status=el('p','helper','A carregar animação…'),compare=el('div','approved-move-compare'),photo=el('img'),mount=el('div','approved-move-player');
  photo.alt=row.name+' — Inês';compare.append(photo,mount);actions.append(pause,close);dialog.append(title,compare,status,actions);document.body.append(dialog);dialog.showModal();void loadPhoto(row,1280,photo);
  pause.disabled=true;let paused=false,raf=0,renderer,mixer,model,observer,roomDispose,disposed=false;
  const cleanup=()=>{if(disposed)return;disposed=true;controller.abort();cancelAnimationFrame(raf);observer?.disconnect();mixer?.stopAllAction();if(mixer&&model)mixer.uncacheRoot(model);disposeModel(model);roomDispose?.();renderer?.renderLists.dispose();renderer?.dispose();renderer?.forceContextLoss();if(dialog.open)dialog.close();dialog.remove();};
  currentClose=cleanup;close.onclick=cleanup;dialog.addEventListener('close',cleanup,{once:true});pause.onclick=()=>{paused=!paused;pause.textContent=paused?'Retomar':'Pausar';};
  try{
   const bytes=await readAnimation(row,signal);if(disposed||!isCurrent())return cleanup();
   const manager=new T.LoadingManager();manager.setURLModifier(u=>{if(!u.startsWith('blob:')&&!u.startsWith('data:'))throw Error('Recurso externo bloqueado.');return u;});
   const gltf=await new GLTFLoader(manager).parseAsync(bytes,'');model=gltf.scene;if(disposed){disposeModel(model);return;}if(!isCurrent())return cleanup();
   if(gltf.animations?.length!==1||gltf.animations[0].duration<=0)throw Error('Animação inválida.');
   renderer=new T.WebGLRenderer({antialias:true});const scene=new T.Scene();scene.background=new T.Color('#e8eff9');scene.add(model);const hemi=new T.HemisphereLight(0xffffff,0x40516a,2.1),sun=new T.DirectionalLight(0xffffff,3);sun.position.set(3,5,4);scene.add(hemi,sun);
   if(applyInesPalette(model))roomDispose=applyInesRoom(T,renderer,scene,model,hemi,sun);
   const camera=new T.PerspectiveCamera(36,1,.01,100);mount.replaceChildren(renderer.domElement);
   const resize=()=>{const w=Math.max(100,mount.clientWidth),h=Math.max(160,mount.clientHeight);renderer.setSize(w,h);frameApprovedMove(T,camera,model,{exerciseId:row.id,sha256:row.sha256},w,h);renderer.render(scene,camera);};resize();observer=new ResizeObserver(resize);observer.observe(mount);
   mixer=new T.AnimationMixer(model);mixer.clipAction(gltf.animations[0]).play();const clock=new T.Clock();pause.disabled=false;status.textContent='Animação aprovada · '+row.sha256.slice(0,12)+'…';
   const tick=()=>{if(disposed||!isCurrent())return cleanup();const dt=Math.min(.1,clock.getDelta());if(!paused){mixer.update(dt);renderer.render(scene,camera);}raf=requestAnimationFrame(tick);};tick();
  }catch(e){if(!disposed){status.textContent='Não foi possível reproduzir a animação. A ilustração permanece disponível.';pause.disabled=true;}}
 };
 const draw=()=>{if(!isCurrent())return;photoObserver?.disconnect();cards.replaceChildren();const q=search.value.toLocaleLowerCase('pt-PT').normalize('NFD').replace(/[\u0300-\u036f]/g,'');const visible=items.filter(x=>(x.name+' '+x.zone+' '+x.equipment).toLocaleLowerCase('pt-PT').normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(q));counter.textContent=visible.length+' exercícios';for(const row of visible){const card=el('article','exercise-card'),thumb=el('img');thumb.alt=row.name+' — Inês';thumb.loading='lazy';const view=el('button','primary','Ver animação');view.onclick=()=>void open(row);card.append(thumb,el('h3','',row.name),el('p','helper',row.zone+' · '+row.equipment),view);cards.append(card);if(!photoObserver)photoObserver=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){photoObserver.unobserve(entry.target);const r=items.find(x=>x.id===entry.target.dataset.approvedId);if(r)void loadPhoto(r,768,entry.target);}}, {rootMargin:'160px'});thumb.dataset.approvedId=row.id;photoObserver.observe(thumb);}};
 search.addEventListener('input',draw);draw();
 return ()=>{dead=true;photoAbort.abort();photoObserver?.disconnect();for(const u of photoURLs.values())URL.revokeObjectURL(u);photoURLs.clear();pending.clear();currentClose();search.removeEventListener('input',draw);panel.replaceChildren();panel.hidden=true;};
}
