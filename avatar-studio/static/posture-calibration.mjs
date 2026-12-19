import * as THREE from './vendor/three/three.module.js';
const V=(a)=>new THREE.Vector3(...a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const angle=(a,b)=>a.angleTo(b);
const pitch=v=>Math.atan2(v.z,v.y);
const valid=(p,c)=>p&&p.length>=4&&p.slice(0,4).every(Number.isFinite)&&p[3]>=c;
// Pitch offsets are per segment and only calibrated against a standing
// reference. Preserve lateral directions and all motion relative to reference.
export function pitchOffsets(neutral,rest,maxDegrees=30){
 const offsets={};
 for(const n of ['spine','chest','thigh.L','thigh.R','shin.L','shin.R','head']){
  const a=neutral[n],b=rest[n];if(!a||!b)continue;
  const u=V(a.v||a),v=V(b.v||b);
  if(u.lengthSq()<1e-8||v.lengthSq()<1e-8||Math.hypot(u.y,u.z)<.25||Math.hypot(v.y,v.z)<.25)continue;
  const max=maxDegrees*Math.PI/180;
  offsets[n]=clamp(wrap(pitch(v)-pitch(u)),-max,max);
 }
 return offsets;
}
export function correctedDirection(name,v,offsets){
 const a=offsets?.[name];return a===undefined?v.clone():v.clone().applyAxisAngle(new THREE.Vector3(1,0,0),a);
}
function standingScore(row,aspect,confidence){
 const ids=[11,12,23,24,25,26,27,28];
 if(!ids.every(n=>valid(row?.image?.[n],confidence)&&valid(row?.world?.[n],confidence)))return null;
 const i=row.image.map(p=>new THREE.Vector3(p[0]*aspect,-p[1],0)),w=row.world.map(p=>new THREE.Vector3(p[0],-p[1],-p[2]));
 const torso=i[11].clone().add(i[12]).sub(i[23]).sub(i[24]).multiplyScalar(.5);
 const scale=torso.length();if(scale<.025||torso.y<scale*.96)return null;
 const tw=w[11].clone().add(w[12]).sub(w[23]).sub(w[24]);
 if(tw.y<tw.length()*.87)return null;
 if(Math.abs(i[23].y-i[24].y)>scale*.12||Math.abs(i[27].y-i[28].y)>scale*.16)return null;
 let extension=0,bend=0;
 for(const [h,k,a] of [[23,25,27],[24,26,28]]){
  const u=i[k].clone().sub(i[h]),v=i[a].clone().sub(i[k]);
  const uw=w[k].clone().sub(w[h]),vw=w[a].clone().sub(w[k]);
  if(u.y>=-.025||v.y>=-.025||u.y>-u.length()*.94||v.y>-v.length()*.94)return null;
  if(angle(u,v)>.24||angle(uw,vw)>.62||uw.y>-uw.length()*.80||vw.y>-vw.length()*.80)return null;
  extension+=i[h].distanceTo(i[a])/scale;bend+=angle(u,v)+angle(uw,vw)*.3;
 }
 return {extension,bend,score:extension-.2*bend};
}
// Choose among plausible standing frames; require several consistent candidates.
// A short manual reference is available if the clip never includes neutral stance.
export function pickNeutral(frames,aspect=1,confidence=.45){
 const choices=frames.map((row,index)=>({index,row,score:standingScore(row,aspect,confidence)})).filter(c=>c.score);
 if(choices.length<3)return null;
 const max=Math.max(...choices.map(c=>c.score.extension));
 const top=choices.filter(c=>c.score.extension>=max*.96).sort((a,b)=>b.score.score-a.score.score);
 if(top.length<3)return null;
 return top.slice(0,Math.min(7,top.length)).map(c=>c.row);
}
export function averageDirections(series,confidence=.45){
 const result={};
 for(const n of ['spine','chest','thigh.L','thigh.R','shin.L','shin.R','head']){
  const vectors=series.map(s=>s[n]).filter(p=>p&&p.confidence>=confidence&&V(p.v).lengthSq()>1e-8).map(p=>V(p.v).normalize());
  if(!vectors.length)continue;
  const sum=vectors.reduce((a,b)=>a.add(b),new THREE.Vector3());
  if(sum.lengthSq()>1e-8)result[n]=sum.normalize().toArray();
 }
 return result;
}
