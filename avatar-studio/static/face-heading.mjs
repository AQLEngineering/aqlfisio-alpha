import {Matrix4,Quaternion,Vector3} from 'three';

export const facePoints=[0,2,5,7,8,9,10];
export const faceEdges=[[7,2],[8,5],[2,5],[2,0],[5,0],[0,9],[0,10],[9,10]];
const swap={2:5,5:2,7:8,8:7,9:10,10:9};
const mid=(a,b)=>a.clone().add(b).multiplyScalar(.5);
const basis=(right,up,forward)=>new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right,up,forward));

export function faceRotation(row,minConfidence=.5,mirror=false){
  const read=id=>{
    const i=mirror?(swap[id]??id):id;
    const p=row?.world?.[i],image=row?.image?.[i];
    if(!p||!p.slice(0,4).every(Number.isFinite)||Math.min(p[3],image?.[3]??p[3])<Math.max(.45,minConfidence))return null;
    return new Vector3((mirror?-1:1)*p[0],-p[1],-p[2]);
  };
  const n=read(0),el=read(2),er=read(5),al=read(7),ar=read(8),ml=read(9),mr=read(10);
  if(!n)return null;
  if(el&&er&&ml&&mr){
    const across=el.clone().sub(er),up=mid(el,er).sub(mid(ml,mr));
    if(across.length()>.016&&up.length()>.018){
      across.normalize();up.addScaledVector(across,-up.dot(across));
      if(up.length()>.014){
        up.normalize();
        const forward=across.clone().cross(up).normalize();
        const middle=mid(mid(el,er),mid(ml,mr));
        // A normal pointing into the face means the landmark geometry is unreliable.
        if(n.clone().sub(middle).dot(forward)>.001)return basis(across,up,forward);
      }
    }
  }
  // With the full face obscured, use the ears and at least one matched
  // eye/mouth pair. Never infer a new turn from a nose alone.
  if(!al||!ar||!(el&&ml||er&&mr))return null;
  const across=al.clone().sub(ar),forward=n.clone().sub(mid(al,ar));
  if(across.length()<.025||forward.length()<.026)return null;
  across.normalize();forward.addScaledVector(across,-forward.dot(across));
  if(forward.length()<.022)return null;
  forward.normalize();
  const up=forward.clone().cross(across).normalize();
  const eyeUp=el&&ml?el.clone().sub(ml):er.clone().sub(mr);
  return eyeUp.length()>.015&&eyeUp.normalize().dot(up)>.38?basis(across,up,forward):null;
}

export function smoothFaceRotations(series){
  return series.map((center,i)=>{
    const nearest=(dir,max)=>{
      for(let d=1;d<=max;d++){const q=series[i+dir*d];if(q)return {q,d};}
      return null;
    };
    if(!center){
      const a=nearest(-1,4),b=nearest(1,4);
      if(a&&b&&a.d+b.d<=6&&a.q.angleTo(b.q)<.55)return a.q.clone().slerp(b.q,a.d/(a.d+b.d));
      return null;
    }
    const a=series[i-1],b=series[i+1];
    if(a&&b&&a.angleTo(b)<.20&&center.angleTo(a)>.58&&center.angleTo(b)>.58)return a.clone().slerp(b,.5);
    const out=center.clone();
    if(a&&b&&a.angleTo(center)<.35&&b.angleTo(center)<.35)out.slerp(a.clone().slerp(b,.5),.30);
    return out;
  });
}
