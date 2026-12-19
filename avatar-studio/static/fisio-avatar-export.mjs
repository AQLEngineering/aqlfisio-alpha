import {openMotionGlb,MAX_GLb_BYTES} from './motion-import.mjs?v=fisioavatar1219';

export async function exportFisioAvatar(glb,exerciseId){
 if(typeof exerciseId!=='string'||!exerciseId||exerciseId.length>128||!/^[a-zA-Z0-9_-]+$/.test(exerciseId))
  throw Error('Escolhe um exercício do AQL Fisio.');
 if(!(glb instanceof Blob)||glb.size>MAX_GLb_BYTES)throw Error('Escolhe um GLB de até 32 MB.');
 const motion=openMotionGlb(await glb.arrayBuffer());
 if(motion.clips.length!==1)throw Error('Guarda uma única animação antes de a associar.');
 return motion.select(0,{aqlFisioAvatar:{schemaVersion:1,channel:'alpha',exerciseId,review:'technical-test'}});
}
