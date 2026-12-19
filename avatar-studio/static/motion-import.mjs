const GLB=0x46546c67,JSON_CHUNK=0x4e4f534a,BIN=0x004e4942;
export const MAX_GLb_BYTES=32*1024*1024;
const label=s=>String(s||'').replace(/^\d+[-_ ]+/u,'').replace(/[-_]+/gu,' ').trim().slice(0,100);
const header=(size,type,magic)=>{const a=new Uint8Array(size),v=new DataView(a.buffer);if(magic){v.setUint32(0,GLB,true);v.setUint32(4,2,true);v.setUint32(8,type,true)}else{v.setUint32(0,type[0],true);v.setUint32(4,type[1],true)}return a};
export function openMotionGlb(bytes){
 if(!(bytes instanceof ArrayBuffer)||bytes.byteLength<28||bytes.byteLength>MAX_GLb_BYTES)throw Error('Escolhe um GLB de até 32 MB.');
 const v=new DataView(bytes);
 if(v.getUint32(0,true)!==GLB||v.getUint32(4,true)!==2||v.getUint32(8,true)!==v.byteLength)throw Error('O ficheiro não é um GLB 2.0 válido.');
 const count=v.getUint32(12,true),binOffset=20+count;
 if(count%4||binOffset+8>v.byteLength||v.getUint32(16,true)!==JSON_CHUNK||v.getUint32(binOffset+4,true)!==BIN||binOffset+8+v.getUint32(binOffset,true)!==v.byteLength)throw Error('O GLB não tem os dados incorporados.');
 let doc;try{doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,count)));}catch{throw Error('Não foi possível ler o conteúdo do GLB.');}
 if(doc?.asset?.version!=='2.0'||doc.buffers?.length!==1||doc.buffers.some(x=>x.uri)||doc.images?.some(x=>'uri' in x))throw Error('Usa um GLB autónomo, sem imagens ou ficheiros externos.');
 if(!Array.isArray(doc.animations)||!doc.animations.length||doc.animations.length>30)throw Error('O GLB deve ter entre 1 e 30 animações.');
 const clips=doc.animations.map((a,i)=>{
   const times=(a.samplers||[]).map(s=>doc.accessors?.[s.input]?.max?.[0]).filter(Number.isFinite);
   const duration=Math.max(...times);
   if(!a.channels?.length||!(duration>0&&duration<=600))throw Error('O GLB contém uma animação sem duração válida.');
   return {index:i,key:typeof a.name==='string'?a.name:'',name:label(a.name)||'Animação '+(i+1),duration};
 });
 const bin=new Blob([new Uint8Array(bytes,binOffset)]);
 return {clips,select(i,extras){
  if(!Number.isInteger(i)||!doc.animations[i])throw Error('A animação não existe neste ficheiro.');
  const raw=new TextEncoder().encode(JSON.stringify({...doc,animations:[doc.animations[i]],...(extras?{extras:{...doc.extras,...extras}}:{})}));
  const pad=new Uint8Array((4-raw.length%4)%4).fill(32);
  if(20+raw.length+pad.length+bin.size>MAX_GLb_BYTES)throw Error('O GLB resultante ultrapassa 32 MB.');
  return new Blob([header(12,20+raw.length+pad.length+bin.size,true),header(8,[raw.length+pad.length,JSON_CHUNK]),raw,pad,bin],{type:'model/gltf-binary'});
 }};
}
