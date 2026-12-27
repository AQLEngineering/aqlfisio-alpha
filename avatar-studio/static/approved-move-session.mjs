import {renderApprovedMoveGallery,validatePlaybackResponse,decodeApprovedMove,validatePhotoResponse,decodeApprovedPhoto} from './approved-move-gallery.mjs?v=20261227';
export async function attachApprovedStudio({call,session,getSession,isCurrent,base}){
 const noop=()=>{},panel=document.querySelector('#studioApprovedMoveGallery');
 if(!panel||!isCurrent())return noop;
 const result=await call(session,{action:'approvedMoveCatalogue'});
 const approved=result.ok?await result.json():null;
 if(!isCurrent()||approved?.state!=='approved-content-private'||approved.count!==100)return noop;
 const read=async(row,width,signal)=>{
  const {data,error}=await getSession();
  if(error||!data.session||!isCurrent())throw Error('Sessão indisponível.');
  const photo=width!==null,sha256=photo?(width===768?row.photo.thumbSha256:row.photo.fullSha256):row.sha256;
  const reply=await call(data.session,{action:photo?'approvedMovePhoto':'approvedMovePlayback',id:row.id,sha256,...(photo?{width}:{})});
  const signed=reply.ok?await reply.json():null;
  if(!isCurrent())throw Error('Sessão indisponível.');
  const url=photo?validatePhotoResponse(row,width,signed,base):validatePlaybackResponse(row,signed,base);
  const file=await fetch(url,{signal,credentials:'omit',cache:'no-store',redirect:'error'});
  return photo?decodeApprovedPhoto(file,row,width,signal):decodeApprovedMove(file,row,signal);
 };
 return renderApprovedMoveGallery(panel,approved.items,{isCurrent,readPhoto:(row,width,signal)=>read(row,width,signal),readAnimation:(row,signal)=>read(row,null,signal)});
}
