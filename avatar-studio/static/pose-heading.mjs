const TAU=2*Math.PI;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

// A coherent turn estimate using two independent widths. The vector points
// from the subject's right to left in the renderer's world coordinates.
export function estimateHeading(shoulders,hips,previous=null){
  const axis=(item,weight)=>{
    if(!item||!Array.isArray(item.v)||!item.v.every(Number.isFinite)||!Number.isFinite(item.confidence)||item.confidence<.45)return null;
    const [x,,z]=item.v;
    if(Math.hypot(x,z)<.06)return null;
    const yaw=Math.atan2(-z,x);
    return {yaw,weight:item.confidence*weight};
  };
  const s=axis(shoulders,1.2),h=axis(hips,1);
  if(!s&&!h)return null;
  let result;
  if(s&&h&&Math.abs(wrap(s.yaw-h.yaw))<Math.PI/2.5){
    result=Math.atan2(Math.sin(s.yaw)*s.weight+Math.sin(h.yaw)*h.weight,Math.cos(s.yaw)*s.weight+Math.cos(h.yaw)*h.weight);
  }else if(s&&h){
    // Occluded left/right swaps can turn a single axis by 180 degrees.
    if(previous===null)return null;
    const best=[s,h].sort((a,b)=>Math.abs(wrap(a.yaw-previous))-Math.abs(wrap(b.yaw-previous)))[0];
    if(Math.abs(wrap(best.yaw-previous))>Math.PI/3)return null;
    result=best.yaw;
  }else{
    result=(s||h).yaw;
    if(previous!==null&&Math.abs(wrap(result-previous))>Math.PI/2)return null;
  }
  if(previous!==null&&Math.abs(wrap(result-previous))>2*Math.PI/3)return null;
  return previous===null?result:previous+wrap(result-previous);
}

export function stabilizeHeadings(samples){
  let previous=null, gap=0;
  return samples.map(({shoulders,hips})=>{
    const guess=estimateHeading(shoulders,hips,previous);
    if(guess===null){
      gap++;
      return previous??0;
    }
    const limited=previous===null?guess:previous+clamp(guess-previous,-TAU/24,TAU/24);
    previous=previous===null?limited:previous+(limited-previous)*(gap>2?.25:.45);
    gap=0;
    return previous;
  });
}
