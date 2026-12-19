export function applyInesShirt(model){
  model.traverse(mesh=>{
    const original=mesh.material;
    if(mesh.isSkinnedMesh&&original?.name==='Inês · Bainha contínua mate'&&original.map?.image){
      // The opaque hem map spans the shirt and trousers: retint the teal
      // part of its existing ramp, preserving the navy trousers and opacity.
      const source=original.map.image;
      const canvas=document.createElement('canvas');
      canvas.width=source.width;canvas.height=source.height;
      const context=canvas.getContext('2d',{willReadFrequently:true});
      if(!context||canvas.width!==4||canvas.height!==512)return;
      context.drawImage(source,0,0);
      const pixels=context.getImageData(0,0,canvas.width,canvas.height);
      const rgba=pixels.data;
      for(let i=0;i<rgba.length;i+=4){
        const t=Math.max(0,Math.min(1,(rgba[i+1]-48)/(101-48)));
        if(t===0)continue;
        rgba[i]=Math.round(29+(128-29)*t);
        rgba[i+1]=Math.round(48+(151-48)*t);
        rgba[i+2]=Math.round(72+(213-72)*t);
      }
      context.putImageData(pixels,0,0);
      const hem=original.clone();
      hem.map=original.map.clone();hem.map.image=canvas;hem.map.needsUpdate=true;
      mesh.material=hem;
      return;
    }
    const points=mesh.geometry?.getAttribute('position');
    // The approved rig puts its shirt and two shoe accents in Atlântico,
    // with an empty height interval between them. Preserve the shoe accents.
    if(!mesh.isSkinnedMesh||original?.name!=='Atlântico'||!points||
       points.isInterleavedBufferAttribute||mesh.geometry.hasAttribute('color'))return;
    const fabric=original.color.clone().set(0x8097d5);
    const values=new Float32Array(points.count*3);
    for(let i=0;i<points.count;i++){
      const c=points.getY(i)>.75?fabric:original.color;
      values.set([c.r,c.g,c.b],i*3);
    }
    const shirt=original.clone();
    shirt.name='Inês · Camisola azul';
    shirt.vertexColors=true;
    shirt.color.set(0xffffff);
    mesh.geometry.setAttribute('color',new points.constructor(values,3));
    mesh.material=shirt;
  });
}

export function bindInesPreviewTheme(scene, makeGrid, host=document.body){
  let grid;
  new MutationObserver(paint).observe(host,{attributes:true,attributeFilter:['data-gallery-theme']});
  function paint(){
    const light=host.dataset.galleryTheme==='light';
    scene.background.set(light?0xdfe7f3:0x171d28);
    if(grid){
      scene.remove(grid);
      grid.geometry.dispose();
      grid.material.dispose();
    }
    grid=makeGrid(light?0x9aafd0:0x41516b,light?0xc1cee4:0x28344a);
    scene.add(grid);
  }
  paint();
}
