import {Vector3,Quaternion} from 'three';
const pos=b=>b.getWorldPosition(new Vector3());
const rot=b=>b.getWorldQuaternion(new Quaternion());
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function endpointOnPlane(root,end,height,limit){
 const source=end.clone().sub(root),len=source.length(),flat=source.clone();flat.y=0;
 const relative=height-root.y;
 if(len<.1||flat.length()<.015||Math.abs(relative)>len-.002)return null;
 const direction=flat.setLength(Math.sqrt(len*len-relative*relative));direction.y=relative;
 const turn=new Quaternion().setFromUnitVectors(source.normalize(),direction.normalize());
 if(turn.angleTo(new Quaternion())>limit)return null;
 return turn;
}
function applyTurn(parent,child,delta,w=1){
 const childWorld=rot(child),target=delta.clone().slerp(new Quaternion(),1-w).multiply(rot(parent));
 parent.quaternion.copy(rot(parent.parent).invert().multiply(target));parent.updateWorldMatrix(true,true);
 child.quaternion.copy(rot(parent).invert().multiply(childWorld));child.updateWorldMatrix(true,true);
}
function aim(parent,child,target){
 const root=pos(parent),from=pos(child).sub(root),to=target.clone().sub(root);
 if(from.length()<.03||to.length()<.03)return false;
 const d=new Quaternion().setFromUnitVectors(from.normalize(),to.normalize());
 if(d.angleTo(new Quaternion())>Math.PI*.44)return false;
 applyTurn(parent,child,d);return true;
}
function frontSolution(hip,ankle,oldKnee,a,b){
 const axis=ankle.clone().sub(hip),d=axis.length();
 if(d>=(a+b)-.004||d<=Math.abs(a-b)+.004)return null;
 axis.normalize();
 const x=(a*a-b*b+d*d)/(2*d),center=hip.clone().addScaledVector(axis,x);
 const pole=oldKnee.clone().sub(center);pole.addScaledVector(axis,-pole.dot(axis));
 if(pole.length()<.018)return null;
 return center.add(pole.setLength(Math.sqrt(Math.max(0,a*a-x*x))));
}

// The front ankle and its world rotation stay fixed. For deep kneeling,
// lower the pelvis just enough to make the rear knee reachable, then solve
// the front leg again without moving its foot or changing bone lengths.
export function plantKneelingLeg(thigh,shin,foot,frontFoot,toeLocal,strength,frontChain=null){
 if(!thigh||!shin||!foot||!frontFoot||!toeLocal||strength<.34)return null;
 const w=clamp(strength*1.16,0,1),k=pos(shin),h=pos(thigh);
 const beforeToe=foot.localToWorld(toeLocal.clone()).y,front=pos(frontFoot);
 const kneeHeight=.058; // Approximate knee centre above carpet, Inês rig in metres.
 const nodes=[thigh,shin,foot],pelvis=frontChain?.pelvis,frontShin=frontChain?.shin,frontThigh=frontChain?.thigh;
 if(pelvis&&frontThigh&&frontShin)nodes.push(frontThigh,frontShin,frontFoot);
 const original=nodes.map(b=>b.quaternion.clone()),originalRoot=pelvis?.position.clone();
 const restore=()=>{
  nodes.forEach((b,j)=>b.quaternion.copy(original[j]));if(originalRoot)pelvis.position.copy(originalRoot);
  (pelvis||thigh).updateWorldMatrix(true,true);return null;
 };
 const len=k.distanceTo(h),flatLen=Math.hypot(k.x-h.x,k.z-h.z),horizontal=Math.min(flatLen*.84,len*.82);
 const drop=h.y-kneeHeight-Math.sqrt(Math.max(0,len*len-horizontal*horizontal));
 if(pelvis&&frontThigh&&frontShin&&drop>.023&&beforeToe<.40){
  if(drop>.30)return null;
  const oldFrontKnee=pos(frontShin),a=oldFrontKnee.distanceTo(pos(frontThigh)),b=front.distanceTo(oldFrontKnee);
  const oldFootQ=rot(frontFoot);
  const lowered=pos(pelvis);lowered.y-=drop*w;
  pelvis.position.copy(pelvis.parent.worldToLocal(lowered));pelvis.updateWorldMatrix(true,true);
  const frontK=frontSolution(pos(frontThigh),front,oldFrontKnee,a,b);
  if(!frontK||!aim(frontThigh,frontShin,frontK)||!aim(frontShin,frontFoot,front))return restore();
  frontFoot.quaternion.copy(rot(frontFoot.parent).invert().multiply(oldFootQ));
  frontFoot.updateWorldMatrix(true,true);
 }
 const kh=pos(shin),hh=pos(thigh),turn=endpointOnPlane(hh,kh,kneeHeight,Math.PI*.27);
 if(!turn||Math.abs(kh.y-kneeHeight)>.27||beforeToe>.40)return restore();
 applyTurn(thigh,shin,turn,w);
 const newK=pos(shin),ankle=pos(foot);
 const toeOffset=foot.localToWorld(toeLocal.clone()).y-ankle.y;
 const footAim=endpointOnPlane(newK,ankle,.012-toeOffset,Math.PI*.25);
 if(!footAim)return restore();
 applyTurn(shin,foot,footAim,w);
 return {beforeKnee:k.y,afterKnee:pos(shin).y,beforeToe,afterToe:foot.localToWorld(toeLocal.clone()).y,
  frontShift:front.distanceTo(pos(frontFoot))};
}
