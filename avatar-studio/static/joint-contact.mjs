import * as THREE from './vendor/three/three.module.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const falloff=(lo,hi,x)=>{const t=clamp((x-lo)/(hi-lo),0,1);return 1-t*t*(3-2*t);};
const mid=(a,b)=>a.map((v,i)=>(v+b[i])/2);
const distance=(a,b,aspect=1)=>Math.hypot((a[0]-b[0])*aspect,a[1]-b[1]);
const distance3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const sides=['L','R'],indices={L:{elbow:13,knee:25,hip:23},R:{elbow:14,knee:26,hip:24}};

// A monocular camera can suggest, but cannot prove, physical contact.
// Require proximity in both image space and estimated world space, sufficient
// visibility, and a raised knee that is not carrying the body's weight.
export function contactCandidates(row,support,confidence,aspect=1,mirror=false,mode='auto'){
  if(mode==='off'||!row?.image||!row?.world)return [];
  const {image:i,world:w}=row,explicit=mode==='elbow-knee';
  const visible=(n,c)=>i[n]?.slice(0,4).every(Number.isFinite)&&i[n][3]>=c;
  const good=ids=>ids.every(n=>visible(n,explicit?Math.min(confidence,.25):confidence));
  if(!good([11,12,23,24]))return [];
  const t2=distance(mid(i[11],i[12]),mid(i[23],i[24]),aspect);
  if(t2<.025)return [];
  const worldValid=ns=>ns.every(n=>w[n]?.slice(0,4).every(Number.isFinite));
  const t3=worldValid([11,12,23,24])?distance3(mid(w[11],w[12]),mid(w[23],w[24])):0;
  const mapped=s=>mirror?(s==='L'?'R':'L'):s,contacts=[];
  for(const elbow of sides)for(const knee of sides){
    const e=indices[elbow].elbow,k=indices[knee].knee,h=indices[knee].hip;
    const other=indices[knee==='L'?'R':'L'].knee;
    if(!good([e,k,h,other]))continue;
    const side=mapped(knee),opposite=mapped(knee==='L'?'R':'L');
    // A substantially raised knee relative to the opposite knee is direct
    // image evidence of the swing leg, even when estimated 3D foot depth is poor.
    const rise=(i[other][1]-i[k][1])/t2;
    const swing=rise>.27&&(i[k][1]-i[h][1])/t2<.22;
    const supported=(support[side]??1)<=.25&&(support[opposite]??0)>=.65;
    if(explicit?!swing&&!supported:!supported)continue;
    const raised=falloff(.05,.35,(i[k][1]-i[h][1])/t2);
    const screenDistance=distance(i[e],i[k],aspect)/t2;
    const screen=explicit?falloff(.32,.68,screenDistance):falloff(.23,.48,screenDistance);
    const worldDistance=t3>.1&&worldValid([e,k])?distance3(w[e],w[k])/t3:Infinity;
    // Auto considers reliable depth; declared exercise intent prioritizes the
    // visible convergence and does not veto it on monocular depth alone.
    const world=explicit?1:falloff(.42,.85,worldDistance);
    const strength=raised*screen*world;
    if(strength>0)contacts.push({elbow:mapped(elbow),knee:side,strength,screenDistance,worldDistance,explicit,swing});
  }
  return contacts.sort((a,b)=>b.strength-a.strength);
}

// Only the clearly lifted leg may be released from ground contact; keep the
// opposite support leg grounded. Do not change support for vague candidates.
export function contactSupport(support,contacts){
  const c=contacts.find(c=>c.explicit&&c.swing&&c.strength>.48);
  if(!c)return support;
  const other=c.knee==='L'?'R':'L';
  return {...support,[c.knee]:0,[other]:1};
}

export function smoothedContacts(series,index,radius=2){
  // Use only pairs evidenced in the current frame; smoothly vary their strength.
  const current=series[index]||[],result=[];
  for(const c of current){
    let sum=0,total=0;
    for(let d=-radius;d<=radius;d++){
      if(index+d<0||index+d>=series.length)continue;
      const weight=radius+1-Math.abs(d);
      total+=weight;sum+=weight*(series[index+d].find(x=>x.elbow===c.elbow&&x.knee===c.knee)?.strength||0);
    }
    result.push({...c,strength:.8*c.strength+.2*sum/total});
  }
  return result.sort((a,b)=>b.strength-a.strength);
}

// Solve the joint-center gap with fixed shoulder/hip pivots and bone lengths.
// Preserve distal world orientation and cap corrections to avoid snapping.
export function solveJointContact(upperArm,elbow,thigh,knee,strength,gap=.075,explicit=false){
  if(![upperArm,elbow,thigh,knee].every(Boolean)||strength<=0)return null;
  const pos=b=>b.getWorldPosition(new THREE.Vector3()),rot=b=>b.getWorldQuaternion(new THREE.Quaternion());
  const a=pos(upperArm),h=pos(thigh),e0=pos(elbow),k0=pos(knee);
  const el=e0.distanceTo(a),kl=k0.distanceTo(h),initial=e0.distanceTo(k0);
  if(initial<=gap||el<1e-5||kl<1e-5)return {before:initial,after:initial};
  const e=e0.clone(),k=k0.clone();
  const armMax=explicit?Math.PI*.44:Math.PI/3,legMax=explicit?Math.PI*.31:Math.PI/4;
  const constrain=(p,root,orig,length,limit)=>{
    const original=orig.clone().sub(root).normalize(),desired=p.clone().sub(root);
    if(desired.lengthSq()<1e-10)return orig.clone();
    desired.normalize();
    const delta=new THREE.Quaternion().setFromUnitVectors(original,desired);
    const angle=delta.angleTo(new THREE.Quaternion());
    if(angle>limit)delta.slerp(new THREE.Quaternion(),1-limit/angle);
    return original.applyQuaternion(delta).multiplyScalar(length).add(root);
  };
  // Move both endpoints toward one another, favoring the arm to preserve knee height.
  for(let n=0;n<40;n++){
    const v=k.clone().sub(e),d=v.length();
    if(d<=gap+.001)break;
    v.multiplyScalar((d-gap)/d);
    e.copy(constrain(e.clone().addScaledVector(v,.62),a,e0,el,armMax));
    k.copy(constrain(k.clone().addScaledVector(v,-.38),h,k0,kl,legMax));
  }
  const aim=(parent,endpoint,root,from,to)=>{
    const before=rot(endpoint),old=rot(parent);
    const desired=to.clone().sub(root).normalize(),dir=from.clone().sub(root).normalize();
    const delta=new THREE.Quaternion().setFromUnitVectors(dir,desired);
    delta.slerp(new THREE.Quaternion(),1-clamp(strength,0,1));
    const q=delta.multiply(old),parentQ=rot(parent.parent);
    parent.quaternion.copy(parentQ.invert().multiply(q));parent.updateWorldMatrix(true,true);
    endpoint.quaternion.copy(rot(parent).invert().multiply(before));endpoint.updateWorldMatrix(true,true);
  };
  // Never apply a solution that does not improve the gap.
  if(e.distanceTo(k)>=initial)return {before:initial,after:initial};
  aim(upperArm,elbow,a,e0,e);aim(thigh,knee,h,k0,k);
  return {before:initial,after:pos(elbow).distanceTo(pos(knee))};
}

export function applyJointContacts(joints,contacts){
  const usedElbows=new Set(),usedKnees=new Set();let applied=0;
  for(const c of contacts){
    if(c.strength<.04||usedElbows.has(c.elbow)||usedKnees.has(c.knee))continue;
    const r=solveJointContact(joints.get('upper_arm.'+c.elbow),joints.get('forearm.'+c.elbow),joints.get('thigh.'+c.knee),joints.get('shin.'+c.knee),c.strength,.075,c.explicit);
    if(r&&r.after<r.before-.001){applied++;usedElbows.add(c.elbow);usedKnees.add(c.knee);}
  }
  return applied;
}
