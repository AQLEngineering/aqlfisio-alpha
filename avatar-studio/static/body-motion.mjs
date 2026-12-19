import * as THREE from 'three';

// Estimate frontal pelvic obliquity from the hip line, not shoulder-to-hip pitch.
// Single-camera depth is noisy; limit pelvic roll and leave flexion to the spine.
export function pelvicAxis(v){
  const angle=Math.max(-Math.PI/12,Math.min(Math.PI/12,Math.atan2(v.y, Math.max(Math.abs(v.x),1e-6))));
  return new THREE.Vector3(Math.cos(angle),Math.sin(angle),0);
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smoothstep=(a,b,v)=>{const x=clamp((v-a)/(b-a),0,1);return x*x*(3-2*x);};
// MediaPipe world landmarks are relative to the hips. Lower foot points are
// likely support in standing exercises. This is not ground truth or a jump solver.
export function supportWeights(row,confidence,mirror=false){
  if(!row?.world)return {L:0,R:0};
  const foot=(indices)=>{
    const p=indices.map(i=>row.world[i]);
    if(p.some(v=>!v||!Number.isFinite(v[1])||v[3]<confidence))return null;
    return {height:Math.max(p[1][1],p[2][1]),flat:1-smoothstep(.04,.12,Math.abs(p[1][1]-p[2][1]))};
  };
  let L=foot([27,29,31]),R=foot([28,30,32]);if(mirror)[L,R]=[R,L];
  if(!L&&!R)return {L:0,R:0};
  const low=Math.max(L?.height??-Infinity,R?.height??-Infinity);
  const weight=p=>p?1-smoothstep(.025,.10,low-p.height):0;
  return {L:weight(L),R:weight(R),flatL:L?.flat??0,flatR:R?.flat??0};
}

// Confidence-aware blend for a raised foot over several frames. Ambiguous
// support (both feet on the floor, or neither reliable) leaves pitch alone.
export function singleSupportBlend(supports, index) {
  let total=0, weight=0;
  for(let j=Math.max(0,index-2);j<=Math.min(supports.length-1,index+2);j++){
    const {L=0,R=0}=supports[j], w=3-Math.abs(j-index);
    total+=w*smoothstep(.22,.82,Math.abs(L-R))*smoothstep(.55,.9,Math.max(L,R));
    weight+=w;
  }
  return weight?total/weight:0;
}

// Inês faces +Z; a negative change in sagittal pitch leans back. During
// single-support standing lifts, softly limit large *rearward* departures from
// the rig's neutral pitch. Keep small leans, forward flexion, lateral lean and
// the duration untouched. This is a monocular guard, not a 3D measurement.
export function limitStandingBackLean(v, rest, strength){
  const out=v.clone();
  if(!rest || !Number.isFinite(strength) || strength<=0 ||
     Math.hypot(rest[1],rest[2])<1e-6 || Math.hypot(v.y,v.z)<1e-6) return out;
  const delta=Math.atan2(v.z,v.y)-Math.atan2(rest[2],rest[1]);
  const rear=-Math.atan2(Math.sin(delta),Math.cos(delta));
  const free=5*Math.PI/180, soft=4*Math.PI/180;
  if(rear<=free) return out;
  const excess=rear-free;
  return out.applyAxisAngle(new THREE.Vector3(1,0,0),
    clamp(strength,0,1)*(excess-soft*Math.tanh(excess/soft)));
}

// Heel/toe virtual ground markers calibrated to the Inês standing rig.
// Ground contacts are baked into the pelvis translation track, not a viewport trick.
export function createGrounding(pelvis,feet){
  const V=()=>new THREE.Vector3();
  const base=pelvis.position.clone(),headingOrigin=pelvis.getWorldPosition(V()),previous=V(),anchors={},contact={},reference={};
  for(const s of ['L','R']){
    const b=feet[s],p=b.getWorldPosition(V());
    const heel=new THREE.Vector3(p.x,0,p.z-.055),toe=new THREE.Vector3(p.x,0,p.z+.135);
    reference[s]={q:b.getWorldQuaternion(new THREE.Quaternion()),heel:b.worldToLocal(heel.clone()),toe:b.worldToLocal(toe.clone()),center:heel.clone().lerp(toe,.5)};
  }
  function apply(weights,yaw=new THREE.Quaternion(),rearInstep={}){
    // Full-body mode only. A flat supporting foot keeps its original world
    // orientation, while the lifted foot retains its captured orientation.
    for(const s of ['L','R']){
      const b=feet[s],rear=rearInstep[s],rearWeight=rear?.weight||0;
      const w=(weights[s]||0)*(weights['flat'+s]||0)*(1-rearWeight);
      const parent=b.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
      if(w>0){
        const target=parent.clone().multiply(yaw).multiply(reference[s].q);
        b.quaternion.slerp(target,w);
      }
      if(rearWeight>0){
        // Align the neutral heel-to-toe axis in sagittal pitch, preserving
        // the facing direction and avoiding free axial roll of the shoe.
        const tilt=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),rear.pitch);
        const target=parent.clone().multiply(yaw).multiply(tilt).multiply(reference[s].q);
        b.quaternion.slerp(target,rearWeight);
      }
      if(w>0||rearWeight>0)b.updateWorldMatrix(true,true);
    }
    const contacts={};
    for(const s of ['L','R']){
      const b=feet[s],r=reference[s],heel=b.localToWorld(r.heel.clone()),toe=b.localToWorld(r.toe.clone());
      const center=heel.clone().lerp(toe,.5);center.y=Math.min(heel.y,toe.y);contacts[s]=center;
      const w=weights[s]||0;
      if(w>.20&&!contact[s]){
        anchors[s]=center.clone().add(previous);
        // Initial contact is aligned to the original stance.
        if(!contact.initialised)anchors[s].copy(r.center).sub(headingOrigin).applyQuaternion(yaw).add(headingOrigin);
      }else if(w<.08){delete anchors[s];}
      contact[s]=!!anchors[s];
    }
    const sum=V();let total=0;
    for(const s of ['L','R']){
      const w=weights[s]||0;if(!anchors[s]||w<=0)continue;
      const correction=anchors[s].clone().sub(contacts[s]);correction.y=-contacts[s].y;
      sum.addScaledVector(correction,w);total+=w;
    }
    if(total>0){
      sum.divideScalar(total);contact.initialised=true;
      // Guard against implausible monocular estimates.
      sum.x=clamp(sum.x,-.60,.60);sum.y=clamp(sum.y,-.50,.25);sum.z=clamp(sum.z,-.60,.60);
      previous.copy(sum);
    }
    const parent=pelvis.parent;
    const origin=parent.localToWorld(base.clone());
    pelvis.position.copy(parent.worldToLocal(origin.add(previous)));pelvis.updateWorldMatrix(true,true);
    return pelvis.position.clone();
  }
  return {apply,base,toeLocal:side=>reference[side]?.toe.clone()};
}
