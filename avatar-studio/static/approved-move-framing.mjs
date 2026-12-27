// Same geometry-aware and SHA-specific framing rules validated in the local AQL review.
const colorFrameAliases=Object.freeze({"v1-move-ankle-band-dorsi:3e82798015a1db393113d829a9f130fcbf3b20750ca87ae14e648ac6b2f9e76b":"3b01a7360a22332258611620215c7278719753c0db732e43c1434f032110cb8e","v1-move-ankle-band-plantar:6d8815e6dd38f84228e2d541314791c25db124eeeee43d09c27efcf434fe3165":"b3a6bbf32148c0d44c4ea48981bda5e3ff1ec75d522135e9bb3da3827341d7f9","v1-move-elbow-curl-band:03051300710741bf477f3a9d9a41ff22fd78168a907d07b9d1a8379098b3dbf5":"e9f169f5232f173162daa036626668e53052b4c523c8b363e79a182733b9a2e8","v1-move-elbow-triceps-band:30a16b4bb103f929693459c0b1e396be9e1a1f558a17535a53b461971fd7a7d0":"8847077d50b45e2bc8ec652b2d753ac5c73f19879575cbc7c9906a81cae93e05","v1-move-hip-abduction-band:708082011db23624cfcb5c44a25f3234a1dcd58a6a0390915e7561948ea06cc4":"074c8e7a5339dc141ac2083eff550f9c9f37f920de2e14ffa9854f06cc3645a5","v1-move-shoulder-row-band:9c475301b60a5bfd1358b768c52f61db27e358f479af59d1bf71908656ffd0be":"35ebef6152a6bcc8558790f1471d28eedab333a7796acc9359d186a56c57da14"});
export function frameApprovedMove(T,camera,model,asset,width,height){
 const approvedParent=colorFrameAliases[asset?.exerciseId+':'+asset?.sha256];
 if(approvedParent)asset={...asset,sha256:approvedParent};
 camera.aspect=width/height;
 const box=new T.Box3().setFromObject(model),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),distance=Math.max(size.x,size.y,size.z)*2.1;
 camera.position.set(center.x+distance*.45,center.y+distance*.13,center.z+distance);camera.lookAt(center);
 let floorMat=null;model.traverse(node=>{if(node.isMesh&&/tapete/i.test(node.name))floorMat=node;});
 const floorBox=floorMat?new T.Box3().setFromObject(floorMat):null;
 const id=asset?.exerciseId||'',tan=Math.tan(T.MathUtils.degToRad(camera.fov/2));const frame=(target,height,width,azimuth,raise=0.1)=>{const fit=Math.max(height/(2*tan)*1.08,width/(2*tan*camera.aspect)*1.08);camera.position.set(target.x+Math.sin(azimuth)*fit,target.y+raise,target.z+Math.cos(azimuth)*fit);camera.lookAt(target);};
 if(id==='v1-move-hip-seated-abduct'&&asset?.sha256==='48baeedf0d0a965baccd79763a6ce47695669de23ad4431c938cefaac25cde9a'){frame(new T.Vector3(0,0.71,0.18),1.56,1.2,0,0.38);}
 else if(id==='v1-move-knee-ham-curl-band'&&asset?.sha256==='116ff2e13666d5864202082aa5e924c2fee4192078804b077037cea5ba2500af'){frame(new T.Vector3(0.08,0.88,0.17),1.88,1.45,-1.23,0.16);}
 else if(id==='v1-move-knee-ham-curl-band'&&asset?.sha256==='64e538a47f9f6c38773c8b197bc2e4ed7cbe37adf9b23ac153e9ba37043eca79'){frame(new T.Vector3(0.08,0.88,0.17),1.88,1.45,-1.23,0.16);}
 else if(id==='v1-move-knee-ham-curl-band'&&asset?.sha256==='93737483dea560477a9d54fd9b344e76cea49cfc7aec45a5f752c76f79a76546'){frame(new T.Vector3(0.08,0.88,0.17),1.88,1.45,-1.23,0.16);}
 else if(id==='v1-move-knee-ham-curl-band'&&asset?.sha256==='f9ef395a459e80d750344f5d0a8dc05e8de2d94fa91a417bc84cef1e3c220fb1'){frame(new T.Vector3(0.08,0.88,0.17),1.88,1.45,-1.23,0.16);}
 else if(id==='v1-move-knee-knee-ext-band'&&asset?.sha256==='52190d0992c2ba55fca58dffbb7d14bcd564bc552904eb56d04fe5abbaff7bad'){frame(new T.Vector3(0,0.69,0.32),1.54,1.55,-1.2,0.2);}
 else if(id==='v1-move-knee-knee-ext-band'&&asset?.sha256==='df46a01006a59d792bac9d2414850d59d296d60f2f3c6ee6373b97ab943e4cbc'){frame(new T.Vector3(0,0.69,0.32),1.54,1.55,-1.2,0.2);}
 else if(id==='v1-move-hip-abduction-band'&&asset?.sha256==='8ffcdcc1086c59e7eea4a45b258883d2bc11c93cb266e084a14bbf2f514dd5d9'){frame(new T.Vector3(0.1,0.88,0.18),1.9,1.6,-0.1,0.14);}
 else if(id==='v1-move-hip-abduction-band'&&asset?.sha256==='35f7f3e62ed2b0adb8f66a8e98eea04101ecd7729855d0abddc4e1d5029e71e3'){frame(new T.Vector3(0.1,0.88,0.18),1.9,1.6,-0.1,0.14);}
 else if(id==='v1-move-hip-extension-band'&&asset?.sha256==='c832a1d14001dfbe5bf04d0533007c5fe0813b40a877034192aa4c9681ce3598'){frame(new T.Vector3(0.06,0.88,0.12),1.9,1.48,-1.16,0.16);}
 else if(id==='v1-move-hip-extension-band'&&asset?.sha256==='e42ca3f725f84fc58e4a5082725fa0d13083a70758f7feb8c67aa32b51d31659'){frame(new T.Vector3(0.06,0.88,0.12),1.9,1.48,-1.16,0.16);}
 else if(id==='v1-move-balance-one-leg'&&asset?.sha256==='702ffff08dec14e527ed24012fe21db5ab656e7b8436ac6bf312e5a07e36e57a'){frame(new T.Vector3(0.2,0.91,0.08),1.92,1.5,-0.22,0.1);}
 else if(id==='v1-heel'&&asset?.sha256==='7fef90ffc11b02cd6b2977667672cd495c1ecdc3d8d722da7d87624ab0bc2b5e'){frame(new T.Vector3(0.01,0.95,0.1),2.02,1.3,-1.3,0.08);}
 else if(id==='v1-move-hip-extension-standing'&&asset?.sha256==='481486d577b13ad94ff690531ed23977bfca423b8eab2fca88ca08963b7c9b02'){frame(new T.Vector3(0.13,0.91,0.2),1.96,1.48,-1.14,0.12);}
 else if(id==='v1-move-hip-abduction-standing'&&asset?.sha256==='1df59029d60fa49d929e7f3e7d2a53a322fb5a09218ab9a2c9f2f617755261d4'){frame(new T.Vector3(0.1,0.91,0.07),1.93,1.78,-0.13,0.1);}
 else if(id==='v1-move-knee-ham-curl-stand'&&asset?.sha256==='49d1aa4ac89138d26a154da95280add536e077568d104b2488e7fa1a0173c365'){frame(new T.Vector3(0.13,0.91,0.17),1.96,1.45,-1.14,0.12);}
 else if(id==='v1-move-knee-mini-squat'&&asset?.sha256==='b1c178da0e18afd8c9e36466d54a550baaba1ea1af7a023f30572fbcf7dc95bd'){frame(new T.Vector3(0,0.91,0.2),1.94,1.5,-1.25,0.12);}
 else if(id==='v1-move-balance-toe-touch'&&asset?.sha256==='c04052b83553415858f4219ba43c1ae797ed4748c0d08b5a08881e726985770c'){frame(new T.Vector3(0.05,0.87,0.23),2.05,1.62,-1.14,0.11);}
 else if(id==='v1-move-hip-hip-flexor-standing'&&asset?.sha256==='d97b352268b7456d2fafb234da033c78d6ed0c7a4c4107d0d9cb3564060af826'){frame(new T.Vector3(0,0.9,0.17),1.9,1.55,-1.25,0.12);}
 else if(id==='v1-move-knee-quad-stretch'&&asset?.sha256==='09ebe6a3f17abfa6c229a23b3d2988079f6914c3c941ca40a4cad4db06df7474'){frame(new T.Vector3(0,0.9,0.17),1.9,1.55,-1.25,0.12);}
 else if(id==='v1-move-balance-tandem'&&asset?.sha256==='257789f6cc74130583e5010eba88957bb6d5e9f5c889dd964ed5bded4dd41055'){frame(new T.Vector3(0,0.9,0.17),1.9,1.55,-0.72,0.12);}
 else if(id==='v1-move-balance-weight-side'&&asset?.sha256==='e44be1bd6c3e5026749315807ebf802677f86158c349eae3ea07e9c4d2f883ee'){frame(new T.Vector3(0.08,0.9,0.17),1.9,1.65,-0.46,0.12);}
 else if(id==='v1-move-balance-side-step'&&asset?.sha256==='f4ce827da1d15373fb15c724f0dbd4026c0fe8b72f41ed7bae1ed1cbd5435f1d'){frame(new T.Vector3(0.08,0.9,0.17),1.9,1.65,-0.46,0.12);}
 else if(id==='v1-move-balance-reach'&&asset?.sha256==='1bf2df17f23c52c9c0202e894dd3f6ef46f97bd6cab33d7f86b25e9740d4183e'){frame(new T.Vector3(0,0.9,0.17),1.9,1.55,-1.25,0.12);}
 else if(id==='v1-move-balance-step-back'&&asset?.sha256==='4157e1ef0bb54305adabdde0f24423c96b8e40178399515a45e6664f55bfaf28'){frame(new T.Vector3(0,0.9,0.17),1.9,1.55,-1.25,0.12);}
 else if(id==='v1-move-hip-extension-standing'&&asset?.sha256==='54c6ef547f1520a922db9fb95bbee93d9ffd5755bdabd4fe9a16b6a71d986ec5'){frame(new T.Vector3(.12,.91,.06),1.92,1.65,-1.35,.1);}
 else if(id==='v1-heel'){frame(new T.Vector3(0,.95,.1),2.02,1.08,-1.30,.06);}
 else if(id==='v1-move-knee-squat'&&asset?.sha256==='37bef265016a9824e326bdedb3b28b81be66963f4fa132947b38b41e3a29be4f'){frame(new T.Vector3(0,0.89,0.16),1.95,1.52,-1.2,0.12);}
 else if(id==='v1-move-knee-shortarc'&&asset?.sha256==='3366eaa1b66ac18bf9a5a51920dc88d1cd177d80792e0075378f2ad99ad3ec55'){frame(new T.Vector3(-0.03,0.28,0),0.88,2.3,-0.24,0.18);}
 else if(id==='v1-move-balance-toe-touch'){frame(new T.Vector3(.05,.87,.23),2.05,1.62,-1.14,.11);}
 else if(id==='v1-move-hip-hip-flexor-stretch'&&asset?.sha256==='6adec33b89671b33434da3078943ac8ed34aeb1574942fa172d7e0c42137442d'){frame(new T.Vector3(0.01,0.67,0),1.58,1.83,-1.3,0.17);}
 else if(id==='v1-move-trunk-prone-press'&&asset?.sha256==='78347c4baf155fd5cd743b3a914a623cc45301415ce06b0d4015c1ace3d2c88a'){frame(new T.Vector3(-0.04,0.28,0),0.81,2.24,-0.2,0.12);}
 else if(id==='v1-move-trunk-bridge-load'&&asset?.sha256==='0cd81cc6e060e619e7f8c3e3137deba1e8a018f641ab939f575c237079b2df55'){frame(new T.Vector3(-0.04,0.29,0),0.94,2.38,-0.56,0.40);}
 else if(id==='v1-move-hip-march-standing'&&asset?.sha256==='8cc6165a01d4d3b8afdf005d6256b57024f07a1539b71585e3912335dcb7c392'){frame(new T.Vector3(0.13,0.91,0.26),2.0,1.55,-1.06,0.1);}
 else if(['v1-move-elbow-curl-seated','v1-move-elbow-supination','v1-move-elbow-pronation','v1-move-wrist-flex','v1-move-wrist-extension','v1-move-wrist-flex-load','v1-move-wrist-ext-load','v1-move-wrist-radial','v1-move-wrist-ulnar'].includes(id)){frame(new T.Vector3(-.12,.66,.20),1.64,1.42,-.50,.24);}
 else if(id==='v1-move-hand-open-close'&&asset?.sha256==='76743fe1527c99fbd26271c8e6029f8628a7ff16ba3cce6a73ce696587483a9b'){frame(new T.Vector3(-0.287,1.025,0.183),0.28,0.34,0,0.018);}
 else if(id==='v1-move-hand-open-close'&&asset?.sha256==='85360ebdefeaac4bda91c8a965a45cebe72723e9252176f054817fdf744d9ef8'){frame(new T.Vector3(-0.287,1.025,0.183),0.28,0.34,0,0.018);}
 else if(id==='v1-move-hand-spread'&&asset?.sha256==='5eb33a68f04ab939ba90dc29017ecc93c811bd357bce135538abbaa9d87d4919'){frame(new T.Vector3(-0.167,0.81,0.277),0.31,0.4,-0.18,0.032);}
 else if(id==='v1-move-hand-opposition'&&asset?.sha256==='c05bb80f1c1a481d88dfad1be4a324e33cfd47ca3a2c04d444a9c07b272cc12e'){frame(new T.Vector3(0.15,1.51,0.183),0.46,0.54,0,0.03);}
 else if(id==='v1-move-hand-ball'&&asset?.sha256==='9dc81a042fa0d6889502d1433519861443c30d5f8a387a267090d6424872a730'){frame(new T.Vector3(-0.167,0.775,0.375),0.29,0.39,-0.62,0.18);}
 else if(id==='v1-move-hand-spread'&&asset?.sha256==='3e0c67e1aed78eb2ee950994417bc0e53d264462cfb3a3316224d91dd002bf8e'){frame(new T.Vector3(-.334,.82,.248),.34,.43,-1.37,.06);}
 else if(id.startsWith('v1-move-hand-')){frame(new T.Vector3(-.19,.73,.40),.30,.58,-.70,.15);}
 else if(['v1-move-wrist-flex-load','v1-move-wrist-ext-load'].includes(id)){frame(new T.Vector3(-.19,.73,.38),.43,.74,-.81,.22);}
 else if(['v1-move-shoulder-abduction-load','v1-move-shoulder-overhead-press','v1-move-elbow-curl-load','v1-move-elbow-curl-band','v1-move-shoulder-row-band','v1-move-elbow-triceps-band'].includes(id)){const front=id.includes('abduction-load')||id.includes('overhead-press');frame(new T.Vector3(0,id.includes('overhead-press')?.93:.88,.18),id.includes('overhead-press')?1.98:1.85,id.includes('abduction-load')?1.98:1.32,front?-.07:-1.07,.08);}
 else if(id==='v1-move-hip-hip-flexor-stretch'){frame(new T.Vector3(0,.65,.09),1.49,1.67,-1.15,.20);}
 else if(id==='v1-move-ankle-band-plantar'&&asset?.sha256==='b3a6bbf32148c0d44c4ea48981bda5e3ff1ec75d522135e9bb3da3827341d7f9'){frame(new T.Vector3(.39,.40,.09),1.18,1.50,.08,.28);}
 else if(['v1-move-ankle-band-dorsi','v1-move-ankle-band-plantar'].includes(id)){const dorsi=id.endsWith('dorsi');frame(new T.Vector3(dorsi?.58:.25,.48,.06),1.13,dorsi?1.67:1.55,.14,.12);}
 else if(id==='v1-move-knee-step-down'&&asset?.sha256==='3bcbf5db6f54bc3ffe907ead73a534280245cafa28610a98fdbe49f773ca44a7'){frame(new T.Vector3(0,.99,.25),2.08,1.52,-1.48,.13);}
 else if(id==='v1-move-knee-ham-stretch-seated'&&asset?.sha256==='3f7fdeca678ba1c7ce6cd1fefb49502087ecda5d4d981c63cef912f4aec67a5a'){frame(new T.Vector3(0,.69,.34),1.55,1.40,-1.35,.13);}
 else if(id==='v1-move-ankle-calf-ecc'&&asset?.sha256==='a08bc95077485c090a5b94fd598a2d27d4d216fec45a508672b39f1e5f4888a1'){frame(new T.Vector3(0,0.99,0.2),2.22,1.45,-1.34,0.12);}
 else if(id==='v1-move-ankle-heel-single'&&asset?.sha256==='1912b3a622a66af6a169e200c60de12b9ae3119622319038a38aecd6f7c4f76f'){frame(new T.Vector3(0,0.95,0.2),2.04,1.45,-1.34,0.12);}
 else if(id==='v1-move-ankle-calf-seated'&&asset?.sha256==='dd1ead6deaec47b36c9203035be52d1188811ef6fe6621fb7801daa15225a48b'){frame(new T.Vector3(0,0.66,0.2),1.55,1.35,-1.34,0.12);}
 else if(['v1-move-hip-abduction-band','v1-move-hip-extension-band','v1-move-hip-hip-flexor-standing','v1-move-knee-ham-curl-band','v1-move-knee-step-up','v1-move-knee-step-down','v1-move-ankle-calf-ecc','v1-move-ankle-heel-single','v1-move-shoulder-pendulum'].includes(id)){const step=id.includes('step-'),heel=id.includes('calf-ecc')||id.includes('heel-single'),front=id.includes('hip-abduction');frame(new T.Vector3(0,step||heel?.95:.85,step?.28:.12),step||heel?1.95:1.75,1.35,front?-.16:-1.17,.10);}
 else if(id==='v1-move-shoulder-table-slide'){frame(new T.Vector3(0,.66,.36),1.65,1.66,-1.34,.27);}
 else if(['v1-move-hip-seated-abduct','v1-move-knee-knee-ext-band'].includes(id)){const front=id.includes('seated-abduct');frame(new T.Vector3(0,.68,.18),1.45,1.22,front?-.08:-1.01,.14);}
 else if(['v1-move-wrist-ext-stretch','v1-move-wrist-flex-stretch'].includes(id)){frame(new T.Vector3(0,.88,.25),1.96,1.25,-1.15,.18);}
 else if(id==='v1-move-trunk-pelvic-tilt'){frame(new T.Vector3(-.06,.27,0),.80,1.93,.11,.13);}
 else if(id==='v1-move-trunk-cat'){frame(new T.Vector3(-.10,.36,0),.96,1.58,.11,.13);}
 else if(id==='v1-move-knee-ham-curl-prone'){frame(new T.Vector3(.06,.32,0),.96,2.13,.08,.14);}
 else if(floorBox&&!floorBox.isEmpty()){const floorSize=floorBox.getSize(new T.Vector3()),target=floorBox.getCenter(new T.Vector3());target.y=floorBox.max.y+.31;
 const horizontal=Math.max(floorSize.x,floorSize.z)*1.12,vertical=.98;const tan=Math.tan(T.MathUtils.degToRad(camera.fov/2));const fit=Math.max(1.98,horizontal/(2*tan*camera.aspect),vertical/(2*tan));
 camera.position.set(target.x+fit*.18,target.y+fit*.20,target.z+fit);camera.lookAt(target);}
 else if(asset?.exerciseId==='v1-move-neck-chin-tuck'){const target=new T.Vector3(0,.72,0);const tan=Math.tan(T.MathUtils.degToRad(camera.fov/2));const fit=Math.max(2.55,1.05/(2*tan*camera.aspect));camera.position.set(fit,target.y+.08,fit*.12);camera.lookAt(target);}
 else if(['v1-move-balance-weight-side','v1-move-balance-side-step','v1-move-balance-step-back','v1-move-balance-reach','v1-move-knee-mini-squat','v1-move-balance-tandem','v1-move-balance-toe-touch','v1-move-knee-quad-stretch'].includes(asset?.exerciseId)){const target=new T.Vector3(.05,.86,.14),tan=Math.tan(T.MathUtils.degToRad(camera.fov/2));const fit=Math.max(3.13,1.35/(2*tan*camera.aspect));const profile=asset.exerciseId.endsWith('step-back')||asset.exerciseId.endsWith('reach')||asset.exerciseId.endsWith('toe-touch')||asset.exerciseId.endsWith('tandem')||asset.exerciseId.endsWith('mini-squat')||asset.exerciseId.endsWith('quad-stretch');camera.position.set(target.x-fit*(profile?.67:.12),target.y+.10,target.z+fit*(profile?.76:1));camera.lookAt(target);}
 else if(['v1-elbow','v1-move-elbow-triceps-overhead'].includes(asset?.exerciseId)){const high=asset.exerciseId.endsWith('overhead'),target=new T.Vector3(0,high?1.04:.86,0),tan=Math.tan(T.MathUtils.degToRad(camera.fov/2));const fit=Math.max(high?3.7:3.18,1.05/(2*tan*camera.aspect));camera.position.set(-fit*.72,target.y+.08,fit*.70);camera.lookAt(target);}
 else if(['v1-move-wrist-flex','v1-move-wrist-extension','v1-move-wrist-radial','v1-move-wrist-ulnar','v1-move-elbow-supination','v1-move-elbow-pronation','v1-move-elbow-curl-seated'].includes(asset?.exerciseId)){const target=new T.Vector3(-.12,.91,.10),tan=Math.tan(T.MathUtils.degToRad(camera.fov/2));const fit=Math.max(1.67,.88/(2*tan*camera.aspect));camera.position.set(target.x-fit*.72,target.y+.10,target.z+fit*.70);camera.lookAt(target);}
 else if(['v1-move-shoulder-wall-slide','v1-move-shoulder-wall-push','v1-move-knee-wall-squat','v1-move-ankle-calf-stretch','v1-move-ankle-soleus-stretch','v1-move-ankle-ankle-wall'].includes(asset?.exerciseId)){const back=asset.exerciseId.endsWith('wall-squat'),target=new T.Vector3(0,1.02,back?-.10:.21),tan=Math.tan(T.MathUtils.degToRad(camera.fov/2));const fit=Math.max(3.75,1.45/(2*tan*camera.aspect));camera.position.set(-fit*.96,target.y+.12,target.z+fit*(back?.28:-.32));camera.lookAt(target);}

 camera.updateProjectionMatrix();
}
