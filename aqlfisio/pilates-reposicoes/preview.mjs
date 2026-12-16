import { helpers, changes } from "./patch.mjs";

const origin = "https://alfa.aqlapps.com";
const file = "alpha-C50UU-oN.js";
const base = origin + "/assets/" + file;
const originalSha256 = "1348df8db76ea5a0def53c8f653c18b9514b5ff4ea371af0247bd94ffd1fcd74";
const storageKey = "aql-fisio-demo-group-classes-v2";
const search = new URLSearchParams(location.search);
search.set("mode","demo");search.set("channel","alpha");search.set("lang","pt");
history.replaceState(null,"",location.pathname+"?"+search.toString());
const dates = (() => {
  const format = d => [d.getFullYear(), d.getMonth()+1, d.getDate()].map((n,i)=>String(n).padStart(i?2:4,"0")).join("-");
  const day = offset => { const d = new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+offset);return format(d); };
  return { absence:day(-2), notice:day(-3), start:day(4), full:day(5), day60:day(58), day61:day(59) };
})();
const person = (id,name,time) => ({id, name, attendance:"Falta justificada",makeupNoticeAt:dates.notice+"T"+time});
const group = {id:"pilates-teste",name:"Pilates · Aviso e reposição",room:"Estúdio de teste",team:[],capacity:4};
const sess = (id,date,students=[])=>({id,groupId:group.id,date,time:"10:00",team:[],students,status:"marcada"});
let state = new Map([[storageKey,JSON.stringify({groups:[group],sessions:[
  sess("falta",dates.absence,[person("pilot-ana","Ana Teste (25 h)","09:00"),person("pilot-bruno","Bruno Teste (24 h)","10:00")]),
  sess("vaga",dates.start),sess("lotada",dates.full,Array.from({length:4},(_,i)=>({id:"lot-"+i,name:"Aluno teste "+(i+1),attendance:"Por registar"}))),
  sess("dia60",dates.day60),sess("dia61",dates.day61)
]})]]);
function localFacade(map,protect = false) {
  return {get length(){return map.size},key(i){return [...map.keys()][i]??null},getItem(k){return map.get(String(k))??null},setItem(k,v){map.set(String(k),String(v));},removeItem(k){if(!protect||k!==storageKey)map.delete(String(k));},clear(){for(const k of map.keys())if(!protect||k!==storageKey)map.delete(k);}};
}
Object.defineProperty(window,"localStorage",{configurable:true,value:localFacade(state,true)});
Object.defineProperty(window,"sessionStorage",{configurable:true,value:localFacade(new Map())});
const pt = d=>d.split("-").reverse().join("/");
document.querySelector("#pilot-dates").textContent = "Abre a aula de "+pt(dates.absence)+" às 10h00. Os avisos de 25 h (Ana) e 24 h (Bruno) já estão preenchidos.";
document.querySelector("#reset").addEventListener("click",()=>location.reload());
try {
  const response = await fetch(base,{credentials:"omit",referrerPolicy:"no-referrer"});
  if(!response.ok) throw Error("base");
  const buffer=await response.arrayBuffer();
  const sha=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",buffer)),n=>n.toString(16).padStart(2,"0")).join("");
  if(sha!==originalSha256)throw Error("integrity");
  let js = new TextDecoder().decode(buffer);
  for(const [a,b] of changes){if(js.split(a).length!==2)throw Error("patch");js=js.replace(a,()=>b);}
  if(location.hostname.startsWith("beta.")) js=js.replace('children:"ALFA"})]})','children:"BETA"})]})');
  js=js.replace(/(["'])\.\/([\w.-]+\.js)\1/g,(m,q,name)=>q+origin+"/assets/"+name+q);
  js=js.replace('Fye=function(e){return"/"+e}',()=>'Fye=function(e){return "'+origin+'/"+e}');
  const objectUrl=URL.createObjectURL(new Blob([helpers+"\n"+js],{type:"text/javascript"}));
  const map=document.createElement("script");map.type="importmap";
  map.textContent=JSON.stringify({imports:{[base]:objectUrl}});
  document.head.append(map);
  await import(objectUrl);
}catch(e){
  document.querySelector("#pilot-error").textContent=" Não foi possível abrir a demonstração. Atualiza a página e tenta novamente.";
  console.error("pilates-preview", e);
}
