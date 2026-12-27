// AQL Inês · visualização local. Paleta harmonizada com as ilustrações originais AQL.
// Não altera ficheiros GLB, posições/vértices físicos, movimento, UVs,
// doses, pontos de CV, hashes ou decisões de revisão.
export const INES_REVIEW_PALETTE_VERSION = 'ines-illustration-match-warm-20261227-v4';
export const INES_REVIEW_PALETTE = Object.freeze({
  'Petróleo': Object.freeze([.025,.115,.120]), // detalhe menor da sapatilha
  'Mel': Object.freeze([.69,.374,.257]),
  'Castanho': Object.freeze([.074,.039,.023]),
  'Reflexo': Object.freeze([.11,.056,.031]),
  'Gelo': Object.freeze([.85,.86,.89]),
  'Menta': Object.freeze([.13,.45,.43]),
  'Rosa': Object.freeze([.37,.13,.11]),
});
const shirtLinear=[.298,.383,.732],accentLinear=[.025,.22,.24];
const navyRGB=[29,38,57],shirtRGB=[149,166,222];
const done=new WeakSet();
const close=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<.006);
export function applyInesPalette(root) {
  if(!root || typeof root.traverse !== 'function') return false;
  if(done.has(root)) return true;
  const materials=new Set(), signature=new Set(), shirts=[],hems=[];
  root.traverse(node => {
    if(!node.isSkinnedMesh || !/^AQL[_ ]?[•·][_ ]?In[eê]s(?:[_ ]?\d+)?$/i.test(node.name || '')) return;
    for(const material of Array.isArray(node.material) ? node.material : [node.material]) {
      if(!material || !material.color || typeof material.color.setRGB !== 'function') continue;
      signature.add(material.name);
      if(material.name==='Inês · Camisola azul')shirts.push({node,material});
      else if(material.name==='Inês · Bainha contínua mate')hems.push(material);
      else if(Object.hasOwn(INES_REVIEW_PALETTE,material.name)) materials.add(material);
    }
  });
  // Only the known material signature of AQL Inês is eligible. Require the exact
  // original two vertex-color classes and 4x512 continuous clothing texture.
  // Never recolor third-party/custom rigs or unknown material variants.
  if(!['Inês · Camisola azul','Inês · Bainha contínua mate','Mel','Petróleo','Castanho','Reflexo','Gelo','Menta','Rosa','Inês · Íris castanha','Inês · Contorno de pestanas suave'].every(name=>signature.has(name)) || shirts.length!==1 || hems.length!==1) return false;
  const {node,material}=shirts[0],color=node.geometry?.getAttribute('color'),map=hems[0].map;
  if(!color || color.itemSize<3 || color.count!==17618 || !map?.image || map.image.width!==4 || map.image.height!==512 || !map.source?.constructor || typeof document==='undefined') return false;
  const copy=color.clone();
  for(let i=0;i<color.count;i++){
    const c=[color.getX(i),color.getY(i),color.getZ(i)];
    const rgb=close(c,[.216,.309,.665])?shirtLinear:close(c,[.005,.129,.171])?accentLinear:null;
    if(!rgb)return false;
    copy.setXYZ(i,...rgb); // color attribute only; positions, normals, UVs, weights and index unchanged
  }
  const canvas=document.createElement('canvas');canvas.width=4;canvas.height=512;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return false;
  try {
    ctx.drawImage(map.image,0,0,4,512);
    const pixels=ctx.getImageData(0,0,4,512);const a=pixels.data;
    let navy=0,blue=0;
    for(let i=0;i<a.length;i+=4){
      const f=(a[i]-29)/99;if(f<-.02||f>1.02||a[i+3]!==255)return false;
      const t=Math.max(0,Math.min(1,f));
      if(t<.01)navy++;if(t>.99)blue++;
      if(Math.abs(a[i+1]-(48+103*t))>4||Math.abs(a[i+2]-(72+141*t))>4)return false;
      for(let k=0;k<3;k++)a[i+k]=Math.round(navyRGB[k]+(shirtRGB[k]-navyRGB[k])*t);
    }
    if(navy<900||blue<700)return false;
    ctx.putImageData(pixels,0,0);
  }catch{return false;}
  // Clone texture + Source to keep the original image, sampling, flipY, color space and UV transform.
  const texture=map.clone();texture.source=new map.source.constructor(canvas);texture.needsUpdate=true;
  node.geometry.setAttribute('color',copy);
  copy.needsUpdate=true;
  material.color.setRGB(1,1,1);
  hems[0].map=texture;hems[0].color.setRGB(1,1,1);hems[0].needsUpdate=true;
  for(const mat of materials)mat.color.setRGB(...INES_REVIEW_PALETTE[mat.name]);
  done.add(root);
  return true;
}

// AQL-owned procedural room surfaces, strictly playback-only. Called only after
// the exact Inês material/rig guard succeeded. No changes to the exported GLB.
export function applyInesRoom(T,renderer,scene,model,hemi,key,grid) {
  const N=512;
  const makeTexture=(wood)=> {
    const canvas=document.createElement('canvas');canvas.width=canvas.height=N;
    const c=canvas.getContext('2d');const pixels=c.createImageData(N,N),a=pixels.data;
    let seed=12731;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return ((seed>>>0)/4294967296)-.5;};
    const plank=[-1.6,1,-.6,1.4,-1,.3,1,-1.3];
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const i=(y*N+x)*4;let v;
      if(wood){const stripe=Math.floor(y/64),local=y%64;v=plank[stripe]+Math.sin(y*.57+Math.sin(x*.021)*.95)*.8+Math.sin(y*1.35+x*.009)*.45+rng()*2.2;
        if(local===0)v-=2.2;else if(local===1)v-=.8;
        if((x+stripe*173)%N===0)v-=3;
        const rgb=[180,165,150];for(let k=0;k<3;k++)a[i+k]=Math.round(rgb[k]+v);
      }else{v=Math.sin(x*.09)*.8+Math.sin(y*.11)*.8+rng()*3.2;const rgb=[223,211,197];for(let k=0;k<3;k++)a[i+k]=Math.round(rgb[k]+v);}
      a[i+3]=255;
    }
    c.putImageData(pixels,0,0);const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(wood?12:2,wood?12:2);t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t;
  };
  scene.background=new T.Color('#f2e8de');renderer.toneMapping=T.NoToneMapping;renderer.toneMappingExposure=1;
  if(grid){scene.remove(grid);grid.geometry?.dispose();grid.material?.dispose();}
  // Neutral warm studio light: avoid overly orange skin and blue shadow.
  hemi.color.set(0xfffaf3);hemi.groundColor.set(0xcab5a1);hemi.intensity=2.15;
  key.color.set(0xfff8ef);key.intensity=2.6;key.position.set(3,7,4);
  const floorTex=makeTexture(true),wallTex=makeTexture(false);
  const floor=new T.Mesh(new T.PlaneGeometry(16,16),new T.MeshStandardMaterial({map:floorTex,roughness:1,metalness:0}));
  floor.name='AQL ambiente local · piso';floor.rotation.x=-Math.PI/2;floor.position.y=-.018;floor.receiveShadow=true;scene.add(floor);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  key.castShadow=true;key.shadow.mapSize.set(innerWidth<700?512:1024,innerWidth<700?512:1024);
  Object.assign(key.shadow.camera,{left:-2.7,right:2.7,top:2.7,bottom:-2.7,near:.1,far:12});key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.0002;key.shadow.normalBias=.018;key.shadow.radius=4;key.shadow.intensity=.46;
  let wallUsed=false;
  model.traverse(o=>{
    if(!o.isMesh)return;
    const materials=Array.isArray(o.material)?o.material:[o.material];
    const isWall=/^Parede[ _-]*de[ _-]*apoio[ _-]*AQL/i.test(o.name||'');
    if(isWall){for(const m of materials){if(!m?.color)continue;m.color.setRGB(.96,.85,.74);if(o.geometry?.getAttribute('uv')){m.map=wallTex;wallUsed=true;}m.needsUpdate=true;}o.receiveShadow=true;return;}
    // Geometry, transparent props, mats and props' materials remain unchanged.
    o.castShadow=!materials.some(m=>m?.transparent);o.receiveShadow=!materials.some(m=>m?.transparent);
  });
  if(!wallUsed)wallTex.dispose();
  return ()=>{scene.remove(floor);floor.geometry.dispose();floor.material.dispose();floorTex.dispose();key.shadow.map?.dispose();};
}
