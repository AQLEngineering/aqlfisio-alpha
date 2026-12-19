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
    result[side]={pitch,weight:smooth(.66,.83,Math.abs(xProjection))*smooth(.50,.8,quality)};
  }
  return result;
}

export function smoothedRearInstep(series,index){
  const result={};
  for(const side of ['L','R']){
    let pitch=0,accepted=0,total=0;
    for(let i=Math.max(0,index-2);i<=Math.min(series.length-1,index+2);i++){
      const sample=series[i][side], w=3-Math.abs(i-index);
      total+=w;
      if(sample){const strength=w*sample.weight;pitch+=sample.pitch*strength;accepted+=strength;}
    }
    if(accepted/total>=.20)result[side]={pitch:pitch/accepted,weight:Math.min(1,accepted/total*1.25)};
  }
  return result;
}
