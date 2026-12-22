// Source video timestamps are seconds. The animation clock begins at the trim start.
export function samplePose(frames,t){
  if(!frames.length)return undefined;
  let lo=0,hi=frames.length-1;
  if(t<=frames[lo].t)return frames[lo];
  if(t>=frames[hi].t)return frames[hi];
  while(hi-lo>1){const m=(lo+hi)>>1;if(frames[m].t<=t)lo=m;else hi=m;}
  const a=frames[lo],b=frames[hi],dt=b.t-a.t;
  if(t===a.t||dt<=0)return a;
  if(t===b.t)return b;
  const u=(t-a.t)/dt;
  const blend=(key)=>{
    const x=a[key],y=b[key];
    if(!x||!y||x.length!==y.length||dt>.15){
      const nearest=u<=.5?a:b;
      return Math.abs(t-nearest.t)<=.075?nearest[key]:undefined;
    }
    return x.map((p,i)=>p.map((v,j)=>j===3?Math.min(v,y[i][j]):v+(y[i][j]-v)*u));
  };
  return {t,image:blend('image'),world:blend('world')};
}
export function clipTimes(start,end,fps=30){
  const duration=end-start,intervals=Math.max(1,Math.ceil(duration*fps-1e-8));
  return Array.from({length:intervals+1},(_,i)=>duration*i/intervals);
}
export function clipTime(sourceTime,start,duration){
  return Math.max(0,Math.min(duration,sourceTime-start));
}
function unit(v){
  if(!v)return null;
  const length=Math.hypot(...v);
  return Number.isFinite(length)&&length>1e-4?v.map(x=>x/length):null;
}
// Offline, symmetric smoothing: avoid a causal filter's systematic lag.
// At the boundaries or at confidence gaps, reduce the window symmetrically.
export function centeredDirection(samples,index,name,radius,minConfidence){
  const read=i=>{
    const d=samples[i]?.[name];
    return d&&d.confidence>=minConfidence?unit(d.v):null;
  };
  const center=read(index);
  if(!center)return null;
  const sum=center.slice();
  const limit=Math.min(radius,index,samples.length-1-index);
  for(let k=1;k<=limit;k++){
    const a=read(index-k),b=read(index+k);
    if(!a||!b)break;
    const w=1-k/(radius+1);
    for(let j=0;j<3;j++)sum[j]+=w*(a[j]+b[j]);
  }
  return unit(sum)||center;
}
