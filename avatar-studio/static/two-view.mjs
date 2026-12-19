const arms=[[11,13,15,17,19,21],[12,14,16,18,20,22]], feet=[27,28,29,30,31,32];
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const sub=(a,b)=>a.slice(0,3).map((v,i)=>v-b[i]);
const norm=v=>Math.hypot(...v);
const median=x=>x.sort((a,b)=>a-b)[Math.floor(x.length/2)];
const ok=p=>p?.length>=4&&p.slice(0,4).every(Number.isFinite);
const point=(row,id)=>row?.image?.[id];
const score=(row,id)=>Math.min(point(row,id)?.[3]||0,row?.world?.[id]?.[3]||0);
const diff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const yaw=(row,a,b)=>{
 if([a,b].some(i=>score(row,i)<.52))return null;
 const v=sub(row.world[a],row.world[b]);
 return Math.hypot(v[0],v[2])>.13?Math.atan2(v[2],v[0]):null;
};
const hip=(row)=>[0,1,2].map(axis=>(row.world[23][axis]+row.world[24][axis])/2);
function scaleOf(row){
 const p=row.world;
 if(!p||[11,12,23,24].some(i=>!ok(p[i])))return 0;
 return norm(sub([0,1,2].map(a=>(p[11][a]+p[12][a])/2),hip(row)));
}
const separation=(row,id,aspect,against)=>{
 const p=point(row,id);
 if(!ok(p))return 0;
 const d=Math.min(...against.map(i=>point(row,i)).filter(x=>ok(x)&&x[3]>.40).map(x=>Math.hypot((p[0]-x[0])*aspect,p[1]-x[1])));
 const hipP=point(row,23),shoulder=point(row,11);
 const torso=ok(hipP)&&ok(shoulder)?Math.hypot((hipP[0]-shoulder[0])*aspect,hipP[1]-shoulder[1]):.16;
 return clamp(d/(Math.max(.065,torso)*.30),0,1);
};
const armQuality=(row,arm,aspect,opposite)=>{
 const [,e,w,p,i]=arm;
 return .23*score(row,e)+.33*score(row,w)+.16*Math.max(score(row,p),score(row,i))+
        .23*separation(row,w,aspect,feet)+.05*separation(row,w,aspect,[opposite[2]]);
};
const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u);};

// Align metric poses by a single relative camera yaw estimated from paired
// shoulder/hip landmarks. Requires two fixed, level cameras. Not triangulation.
export function estimateTwoViewAlignment(main,side){
 const candidates=[],scales=[];
 for(let i=0;i<main.length;i++){
  const p=main[i],q=side[i],a=scaleOf(p??{}),b=scaleOf(q??{});
  if(!(a>.14&&b>.14))continue;
  const ratio=a/b;if(ratio<.65||ratio>1.55)continue;
  for(const [x,y] of [[11,12],[23,24]]){
   const f=yaw(p,x,y),g=yaw(q,x,y);
   if(f!==null&&g!==null)candidates.push(diff(f,g));
  }
  scales.push(ratio);
 }
 if(candidates.length<12||scales.length<8)return null;
 const s=candidates.reduce((n,a)=>n+Math.sin(a),0),c=candidates.reduce((n,a)=>n+Math.cos(a),0),x=Math.atan2(s,c);
 const consistent=candidates.filter(a=>Math.abs(diff(a,x))<.32);
 if(consistent.length<candidates.length*.65)return null;
 const angle=x+median(consistent.map(a=>diff(a,x)));
 if(Math.abs(angle)<.27||Math.abs(angle)>2.35)return null;
 return {angle,scale:median(scales)};
}
export function fuseTwoViewArms(main,side,aspectA=1,aspectB=1){
 const alignment=estimateTwoViewAlignment(main,side);
 if(!alignment)return null;
 const {angle,scale}=alignment,c=Math.cos(angle),s=Math.sin(angle);
 const rotate=v=>[(v[0]*c-v[2]*s)*scale,v[1]*scale,(v[0]*s+v[2]*c)*scale];
 const raw=main.map((p,k)=>arms.map((a,i)=>{
  const q=side[k],opp=arms[1-i];
  if(!p?.world||!q?.world||a.slice(0,3).some(j=>!ok(p.world[j])||!ok(q.world[j])))return 0;
  if(a.slice(0,3).some(j=>score(q,j)<.46))return 0;
  const improvement=armQuality(q,a,aspectB,opp)-armQuality(p,a,aspectA,opp);
  return smooth(.075,.24,improvement);
 }));
 let corrected=0;
 const frames=main.map((p,k)=>{
  const q=side[k];if(!p?.world||!q?.world)return p;
  let world=p.world;
  for(const [i,arm] of arms.entries()){
   const w=raw[k][i];
   if(w<.04)continue;
   const near=raw.slice(Math.max(0,k-2),k+3).map(x=>x[i]);
   const weight=.65*w+.35*near.reduce((a,b)=>a+b,0)/near.length;
   if(weight<.10)continue;
   const [shoulder,elbow,wrist,...hand]=arm,A=p.world[shoulder],B=q.world[shoulder];
   const pArm=norm(sub(p.world[elbow],A)),qArm=norm(sub(q.world[elbow],B))*scale;
   if(pArm<.08||qArm<.08||qArm/pArm<.55||qArm/pArm>1.7)continue;
   if(world===p.world)world=p.world.slice();
   let wristDelta=null;
   for(const j of [elbow,wrist]){
    const target=rotate(sub(q.world[j],B)).map((v,axis)=>v+A[axis]);
    world[j]=target.map((v,axis)=>p.world[j][axis]+(v-p.world[j][axis])*weight).concat(Math.max(p.world[j][3],score(q,j)*weight));
    if(j===wrist)wristDelta=sub(world[j],p.world[j]);
   }
   for(const j of hand){
    if(!ok(p.world[j]))continue;
    const fromWrist=score(q,j)>.47&&ok(q.world[j])?rotate(sub(q.world[j],q.world[wrist])):null;
    const current=sub(p.world[j],p.world[wrist]);
    const good=fromWrist&&norm(fromWrist)>.015&&norm(fromWrist)<.30;
    world[j]=current.map((v,axis)=>p.world[j][axis]+wristDelta[axis]+(good?(fromWrist[axis]-v)*weight:0))
      .concat(Math.max(p.world[j][3],good?score(q,j)*weight:0));
   }
   corrected++;
  }
  return world===p.world?p:{...p,world};
 });
 return {frames,corrected,angle};
}
