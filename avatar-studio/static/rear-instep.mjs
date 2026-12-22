const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const ids={L:[23,25,27,29,31],R:[24,26,28,30,32]};

// Only use the stronger visible 2D foot axis when the person is in profile
// and the same leg makes a low rear support (e.g. a kneeling lunge).
export function detectRearInstep(row,heading,aspect=1,confidence=.5,mirror=false){
  const image=row?.image,xProjection=Math.sin(heading);
  if(!image||!Number.isFinite(aspect)||aspect<=0||Math.abs(xProjection)<.66)return {};
  const paired=mirror?{11:12,12:11,23:24,24:23,25:26,26:25,27:28,28:27,29:30,30:29,31:32,32:31}:{};
  const get=id=>{
    const v=image[paired[id]??id];
    if(!v||!Number.isFinite(v[0])||!Number.isFinite(v[1])||!Number.isFinite(v[3]))return null;
    return [mirror?1-v[0]:v[0],v[1],v[3]];
  };
  const top=[get(11),get(12)].filter(Boolean),hips=[get(23),get(24)].filter(Boolean);
  if(!top.length||!hips.length)return {};
  const meanY=a=>a.reduce((s,p)=>s+p[1],0)/a.length;
  const scale=meanY(hips)-meanY(top);
  if(!Number.isFinite(scale)||scale<.035)return {};
  const visible=Math.max(.50,confidence), result={};
  for(const [side,list] of Object.entries(ids)){
    const [hip,knee,ankle,heel,toe]=list.map(get);
    if(!hip||!knee||!ankle||!heel||!toe||[knee,ankle,heel,toe].some(p=>p[2]<visible))continue;
    const backwards=(x2,x1)=>-(x2-x1)*aspect*Math.sign(xProjection);
    const rearShin=backwards(ankle[0],knee[0]),rearFoot=backwards(toe[0],heel[0]);
    if(rearShin<scale*.22||rearFoot<scale*.07||ankle[1]-hip[1]<scale*.22||
      Math.abs(ankle[1]-knee[1])>rearShin*.60||heel[1]-toe[1]>scale*.11)continue;
    const forward=(toe[0]-heel[0])*aspect/xProjection;
    const vertical=Math.max(0,toe[1]-heel[1]);
    const pitch=clamp(Math.atan2(vertical,forward),Math.PI*.57,Math.PI);
    const quality=Math.min(knee[2],ankle[2],heel[2],toe[2]);
    const other=ids[side==='L'?'R':'L'];
    const frontKnee=get(other[1]),frontHeel=get(other[3]),frontToe=get(other[4]);
    const frontGround=frontHeel&&frontToe?Math.max(frontHeel[1],frontToe[1]):NaN;
    // The rear knee must be visibly lower than the front knee, with the
    // rear toe near the standing foot's floor band. Direction alone is not contact.
    const kneeling=frontKnee&&frontHeel&&frontToe&&[frontKnee,frontHeel,frontToe].every(p=>p[2]>=visible)&&
      knee[1]-frontKnee[1]>scale*.35&&Math.abs(toe[1]-frontGround)<scale*.31&&
      Math.abs(toe[1]-knee[1])<scale*.26
      ?smooth(.35,.65,(knee[1]-frontKnee[1])/scale):0;
    result[side]={pitch,weight:smooth(.66,.83,Math.abs(xProjection))*smooth(.50,.8,quality),kneeling};
  }
  return result;
}

export function smoothedRearInstep(series,index){
  const result={};
  for(const side of ['L','R']){
    let pitch=0,accepted=0,total=0,kneeling=0;
    for(let i=Math.max(0,index-2);i<=Math.min(series.length-1,index+2);i++){
      const sample=series[i][side], w=3-Math.abs(i-index);
      total+=w;
      if(sample){const strength=w*sample.weight;pitch+=sample.pitch*strength;accepted+=strength;kneeling+=(sample.kneeling||0)*strength;}
    }
    if(accepted/total>=.20)result[side]={pitch:pitch/accepted,weight:Math.min(1,accepted/total*1.25),kneeling:kneeling/total};
  }
  return result;
}

// Repair only brief landmark jumps surrounded by the same planted rear-foot
// pose. Keep the model's original samples available for comparison.
export function stabilizeRearFootPoints(frames,aspect=1){
  if(!(aspect>0))return frames;
  const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
  const near=(a,b)=>Math.hypot((a[0]-b[0])*aspect,a[1]-b[1]);
  const angles=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  const bySide=Object.values(ids).map(([h,k,a,e,t])=>frames.map(({image})=>{
    if(!image)return null;
    const [hip,knee,ankle,heel,toe]=[h,k,a,e,t].map(id=>image[id]);
    if([hip,knee,ankle,heel,toe].some(p=>!p||!p.slice(0,4).every(Number.isFinite)))return null;
    const scale=(image[23]?.[1]+image[24]?.[1]-image[11]?.[1]-image[12]?.[1])/2;
    const dx=(ankle[0]-knee[0])*aspect;
    if(!(scale>.035)||Math.min(knee[3],ankle[3])<.6||Math.abs(dx)<scale*.40||
      Math.abs(ankle[1]-knee[1])>Math.abs(dx)*.24||ankle[1]-hip[1]<scale*.45)return null;
    const x=(toe[0]-heel[0])*aspect*Math.sign(dx), y=toe[1]-heel[1];
    const valid=Math.min(heel[3],toe[3])>=.55&&x>scale*.06&&Math.hypot(x,y)<scale*.65;
    return {ankle,knee,scale,dx,heel,toe,angle:Math.atan2(y,x),valid};
  }));
  const out=frames.map((frame,i)=>{
    let image=frame.image;
    for(const [side,series] of bySide.entries()){
      const current=series[i];if(!current?.valid)continue;
      const before=[],after=[];
      for(let j=Math.max(0,i-8);j<=Math.min(i+8,frames.length-1);j++){
        if(j===i||Math.abs(frames[j].t-frame.t)>.42)continue;
        const s=series[j];
        if(s?.valid&&Math.sign(s.dx)===Math.sign(current.dx)&&
          near(s.ankle,current.ankle)<current.scale*.09&&near(s.knee,current.knee)<current.scale*.09)
          (j<i?before:after).push(s);
      }
      if(before.length<3||after.length<3)continue;
      const left=median(before.map(s=>s.angle)),right=median(after.map(s=>s.angle));
      if(angles(left,right)>.15||angles(current.angle,(left+right)/2)<.23)continue;
      const good=[...before,...after].filter(s=>angles(s.angle,(left+right)/2)<.15);
      if(good.length<6)continue;
      if(image===frame.image)image=image.slice();
      for(const [id,key] of [[29+side,'heel'],[31+side,'toe']]){
        image[id]=[0,1].map(axis=>current.ankle[axis]+median(good.map(s=>s[key][axis]-s.ankle[axis])))
          .concat(image[id].slice(2));
      }
    }
    return image===frame.image?frame:{...frame,image,rawImage:frame.image};
  });
  return out;
}
