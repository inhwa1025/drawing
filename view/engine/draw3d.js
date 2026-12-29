/* 3D 보기 (three.js r128). KD.view3d(host) → {build(job,st), apply(st), snapshot()} */
(function(KD){
KD.view3d=function(host){
  if(!window.THREE) throw new Error('three.js 로드 실패');
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia("(pointer:coarse)").matches?1.5:2)); renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=.86;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap; renderer.shadowMap.autoUpdate=false; // 장면이 안 바뀌면 그림자를 다시 계산하지 않음 (프레임 드랍) // PCF + radius = 부드러운 그림자 가장자리
  host.prepend(renderer.domElement);
  const scene=new THREE.Scene(); scene.background=new THREE.Color('#e9e6e1');
  /* 2026-12-01 피드백: "너무 네모라 현장 사진이 낫겠다" → 실사 느낌:
   * 선 대신 문 틈 그림자, 나무 바닥 · 타일 · 천장 매입등, 상부장 밑 LED, 바닥 · 모서리 접촉 그림자, 밝은 실내 반사 */
  const pm=new THREE.PMREMGenerator(renderer), env=new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(12,6,12),new THREE.MeshBasicMaterial({color:0x55524d,side:THREE.BackSide})));
  { const f=new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.MeshBasicMaterial({color:0x6b5a48,side:THREE.DoubleSide})); f.rotation.x=-Math.PI/2; f.position.y=-2.9; env.add(f); } // 나무 바닥 반사
  for(const [x,y,z,w,h,k] of [[0,2.95,0,5,3.5,2.6],[5.9,1.6,0,3,2.2,1.2],[-5.9,1.8,2,3,2,.9],[0,1.5,5.9,4.5,2.2,1.3]]){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(k,k*.98,k*.94),side:THREE.DoubleSide})); m.position.set(x,y,z); m.lookAt(0,1,0); env.add(m); }
  scene.environment=pm.fromScene(env,.04).texture;
  scene.add(new THREE.HemisphereLight(0xfffaf2,0x8a7a66,.28));
  const sun=new THREE.DirectionalLight(0xfff4e6,.9); scene.add(sun,sun.target); const bulb=new THREE.PointLight(0xffefd9,.55,7,2); scene.add(bulb); // 방 가운데 천장등: 안쪽으로 갈수록 조금씩 어두워지게 // 천장 조명 역할: 앞 위에서 부드럽게
  sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:14}); sun.shadow.bias=-.0005; sun.shadow.normalBias=.01; sun.shadow.radius=5;
  /* 캔버스 텍스처 */
  const cv=(w,h,draw)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; t.anisotropy=8; t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; };
  let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  // 원목 마루: 1장 = 1200 × 200. 텍스처 한 장 = 2400 × 1200mm
  const woodTex=cv(1024,512,(g,w,h)=>{ const ph=h/6;
    for(let i=0;i<6;i++){ const off=(i%2?.5:0)+rnd()*.3;
      for(let k=-1;k<3;k++){ const x0=(k+off)*w/2, l=41+rnd()*6, hue=28+rnd()*4;
        g.fillStyle=`hsl(${hue},30%,${l}%)`; g.fillRect(x0,i*ph,w/2,ph);
        for(let n=0;n<26;n++){ g.strokeStyle=`hsla(${hue-4},40%,${l-10-rnd()*8}%,${.15+rnd()*.2})`; g.lineWidth=.6+rnd()*1.4; const y=i*ph+rnd()*ph;
          g.beginPath(); g.moveTo(x0,y); g.bezierCurveTo(x0+w*.15,y+(rnd()-.5)*8,x0+w*.35,y+(rnd()-.5)*8,x0+w/2,y+(rnd()-.5)*4); g.stroke(); }
        g.fillStyle='rgba(60,40,25,.35)'; g.fillRect(x0,i*ph,1.2,ph); }
      g.fillStyle='rgba(60,40,25,.3)'; g.fillRect(0,i*ph,w,1.2); } });
  // 벽 타일 600 × 300, 줄눈 2mm. 텍스처 한 장 = 1200 × 600mm
  const tileTex=cv(512,256,(g,w,h)=>{ g.fillStyle='#d9d6d0'; g.fillRect(0,0,w,h);
    for(let i=0;i<2;i++) for(let k=0;k<2;k++){ const l=94+rnd()*2.5; g.fillStyle=`hsl(40,12%,${l}%)`; g.fillRect(k*w/2+1,i*h/2+1,w/2-2,h/2-2);
      const gr=g.createLinearGradient(k*w/2,i*h/2,k*w/2+w/2,i*h/2+h/2); gr.addColorStop(0,'rgba(255,255,255,.25)'); gr.addColorStop(1,'rgba(0,0,0,.03)'); g.fillStyle=gr; g.fillRect(k*w/2+1,i*h/2+1,w/2-2,h/2-2); } });
  // 그림자 · 빛 번짐용 세로 그라데이션 (uv.y=0 진함 → 1 투명)
  const gradTex=cv(4,128,(g,w,h)=>{ const gr=g.createLinearGradient(0,h,0,0); gr.addColorStop(0,'#fff'); gr.addColorStop(.3,'#6a6a6a'); gr.addColorStop(1,'#000'); g.fillStyle=gr; g.fillRect(0,0,w,h); }); // alphaMap은 밝기(G)를 투명도로 씀
  gradTex.encoding=THREE.LinearEncoding; gradTex.wrapS=gradTex.wrapT=THREE.ClampToEdgeWrapping;
  const camera=new THREE.PerspectiveCamera(42,1,.05,60);
  const controls=new THREE.OrbitControls(camera,renderer.domElement); controls.enableDamping=true; controls.maxPolarAngle=Math.PI*.49; controls.minDistance=1; controls.maxDistance=14;
  const M=o=>new THREE.MeshPhysicalMaterial(o);
  const mats={up:M({}),low:M({}),upC:M({}),lowC:M({}),fr:M({}),frB:M({}),
    toe:M({color:0x3f4245,roughness:.7}), steel:M({color:0xc2c6c8,metalness:1,roughness:.32}),
    chrome:M({color:0xe4e6e8,metalness:1,roughness:.12}), glass:M({color:0x0d0e10,roughness:.08,clearcoat:1}),
    burner:M({color:0x2d2f31,metalness:.6,roughness:.45}), ring:M({color:0x8d9194,roughness:.4}), niche:M({color:0x9e9a92,roughness:.8}),
    wall:M({color:0xf2f0eb,roughness:.95}), floor:M({color:0xc9ab86,roughness:.6}), win:M({color:0xcfe3ef,roughness:.1,transparent:true,opacity:.55}),
    gas:M({color:0xe0ad00,roughness:.45}), white:M({color:0xf4f4f2,roughness:.35,clearcoat:.5}), black:M({color:0x1f2123,roughness:.3})};
  // r128은 색 코드를 선형값으로 취급 → sRGB 출력에서 하얗게 날아가므로 미리 선형으로 변환
  mats.groove=M({color:0x34363a,roughness:.45,metalness:.3}); mats.wood=M({color:0xb8946a,roughness:.55}); mats.bar=M({color:0xb9bdc0,metalness:1,roughness:.25});
  mats.gap=M({color:0x141516,roughness:1}); mats.ceil=M({color:0xf7f6f2,roughness:1,emissive:0x8d8a86});
  mats.wall.color.set(0xefece6);
  for(const m of Object.values(mats)) m.color.convertSRGBToLinear();
  mats.floor=new THREE.MeshStandardMaterial({map:woodTex,roughness:.45,metalness:0,envMapIntensity:.6});
  mats.tile=new THREE.MeshPhysicalMaterial({map:tileTex,roughness:.18,clearcoat:.6,clearcoatRoughness:.15});
  mats.ao=new THREE.MeshBasicMaterial({color:0x000000,alphaMap:gradTex,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
  mats.glow=new THREE.MeshBasicMaterial({color:0xffe7c4,alphaMap:gradTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3});
  mats.led=new THREE.MeshBasicMaterial({color:0xfff3df}); mats.dl=new THREE.MeshBasicMaterial({color:0xffffff});
  // 문 테두리선: 실제 싱크대처럼 문짝 하나하나가 구분되게 (색은 apply에서 마감색보다 어둡게)
  mats.lineUp=new THREE.LineBasicMaterial({color:0x777777}); mats.lineLow=new THREE.LineBasicMaterial({color:0x777777});
  mats.seam=new THREE.LineBasicMaterial({color:0x1a1c1e,transparent:true,opacity:.45}); // 실사 모드 문 줄눈: 5mm 틈은 화면에서 1px도 안 돼서 문 구분이 안 됨 → 얇은 선
  // 상판 테두리: 밝은 상판이 밝은 문과 섞이지 않게 (색은 apply에서 상판 바탕보다 어둡게)
  mats.ctrLine=new THREE.LineBasicMaterial({color:0x6b6e70});
  /* 3D 오더용 무채색 재질: 색 · 질감 없이 판 구분과 치수만 잘 보이게 (예전 네모난 3D + 테두리선) */
  const MATS=mats, S_=c=>new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear(),roughness:.85});
  const PL={...MATS, up:S_('#f6f6f4'), low:S_('#ecebe8'), toe:S_('#9a9c9e'), gap:S_('#d9d9d6'), floor:S_('#e3e1dc'), wall:S_('#f3f2ef'),
    ep:S_('#cfd6da'), ctr:S_('#d6d4cf'), lineUp:new THREE.LineBasicMaterial({color:0x4f565a}), lineLow:new THREE.LineBasicMaterial({color:0x4f565a}), ctrLine:new THREE.LineBasicMaterial({color:0x4f565a})};
  PL.upC=PL.up; PL.lowC=PL.low;
  let plain=false, camMode=false, saved=null, finLbl=null;
  const G=new THREE.Group(); scene.add(G); let ctrMeshes=[], fitted=false;
  /* 물체마다 어느 벽(run) 것인지 표시 → PDF 여러 시점에서 벽 단위로 숨기기(cutaway) */
  let CUR=null; { const _add=G.add.bind(G); G.add=(...o)=>{ for(const x of o) if(x&&x.userData&&x.userData.run==null&&CUR) x.userData.run=CUR; return _add(...o); }; }
  function dimLine(pts,mat){ const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),mat); l.renderOrder=9; G.add(l); return l; }
  const dimMat=new THREE.LineBasicMaterial({color:0x1d5c74});
  let dirty=true; const req=()=>{ dirty=true; }; controls.addEventListener("change",req);
  const ro=new ResizeObserver(()=>{ const w=host.clientWidth,h=host.clientHeight; if(!w||!h) return; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); dirty=true; });
  ro.observe(host);
  // 움직이거나 바뀔 때만 그린다 (가만히 있을 때 GPU 쉬게)
  let active=true; (function loop(){ if(active&&host.offsetParent!==null){ if(controls.update()||dirty){ dirty=false; renderer.render(scene,camera); } } else dirty=true; requestAnimationFrame(loop); })();

  function build(job,st,opt){ dirty=true; renderer.shadowMap.needsUpdate=true; CUR=null;
    if(opt&&'plain' in opt) plain=!!opt.plain;
    renderer.setPixelRatio(plain?Math.min(Math.max(devicePixelRatio,2),3):Math.min(devicePixelRatio,matchMedia('(pointer:coarse)').matches?1.5:2)); /* 3D 오더는 멈춘 그림이라 고해상도로 (화질 지적 2026-12-02) */
    const mats=plain?PL:MATS;
    finLbl=null; for(const c of [...G.children]){ G.remove(c); c.geometry&&c.geometry.dispose(); if(c.userData.txt){ c.material.map.dispose(); c.material.dispose(); } }
    ctrMeshes=[]; const S=job.STD, F=KD.FIXED;
    const box=(x0,x1,y0,y1,z0,z1,mat,sh=true)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(Math.max(1,x1-x0)/1e3,Math.max(1,z1-z0)/1e3,Math.max(1,y1-y0)/1e3),mat);
      m.position.set((x0+x1)/2e3,(z0+z1)/2e3,(y0+y1)/2e3); m.castShadow=sh; m.receiveShadow=true; G.add(m); return m; };
    const lbox=(r,u0,u1,v0,v1,z0,z1,mat,sh)=>{ const q=KD.rectW(r,u0,u1,v0,v1); return box(q.x,q.x+q.w,q.y,q.y+q.h,z0,z1,mat,sh); };
    const W3=(r,u,v,z)=>{ const q=KD.L2W(r,u,v); return new THREE.Vector3(q[0]/1e3,z/1e3,q[1]/1e3); };
    const add=m=>{ m.castShadow=true; m.receiveShadow=true; G.add(m); return m; };
    // 2026-12-01: 실사 3D는 테두리선 대신 실제 문 틈(어두운 뒤판)과 그림자로 구분. 3D 오더는 선으로 판을 구분
    const edge=(m,lm)=>{ if(!plain&&lm!==mats.seam) return; const e=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),lm); e.position.copy(m.position); G.add(e); };
    // 네 점으로 판 하나 (uv.y=0 쪽이 진함). 그림자 · 빛 번짐용
    const quad=(a,b,c,d,mat)=>{ const gm=new THREE.BufferGeometry(); gm.setAttribute('position',new THREE.Float32BufferAttribute([a,b,c,d].flatMap(p=>[p.x,p.y,p.z]),3));
      gm.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,1,1,1],2)); gm.setIndex([0,1,2,2,1,3]); const m=new THREE.Mesh(gm,mat); m.renderOrder=2; G.add(m); return m; };
    const aoCache={}, fade=(base,o)=>{ const k=base.uuid+o; return aoCache[k]||(aoCache[k]=Object.assign(base.clone(),{opacity:o})); };
    const wallStrip=(r,u0,u1,v,zA,zB,mat)=>quad(W3(r,u0,v,zA),W3(r,u1,v,zA),W3(r,u0,v,zB),W3(r,u1,v,zB),mat);   // zA 쪽이 진함
    const flatStrip=(r,u0,u1,vA,vB,z,mat)=>quad(W3(r,u0,vA,z),W3(r,u1,vA,z),W3(r,u0,vB,z),W3(r,u1,vB,z),mat);  // vA 쪽이 진함
    const texBox=(m,tex,ru,rv)=>{ const t=tex.clone(); t.needsUpdate=true; t.repeat.set(ru,rv); m.material=m.material.clone(); m.material.map=t; return m; };
    const g=2.5; // 문 사이 틈 5mm (실제 3mm보다 넓게 해서 화면에서 구분되게)
    const handle=(r,p,f,vf)=>{
      const H=st.handle||'channel'; if(H==='none'||!['door','drawer','lift','pull'].includes(f.k)) return;
      const high=p.layer==='upper'||(p.layer==='tall'&&f.z0>=S.upZ0-1), tallDoor=p.layer==='tall'&&f.k==='door'&&f.z1-f.z0>900, mid=(f.u0+f.u1)/2;
      if(H==='channel'){
        if(tallDoor){ const eu=f.hinge==='L'?f.u1-g-22:f.u0+g; lbox(r,eu,eu+22,vf,vf+1,1100,1600,mats.groove,false); }
        else if(high) lbox(r,f.u0+g,f.u1-g,vf,vf+1,f.z0+g,f.z0+g+22,mats.groove,false);
        else lbox(r,f.u0+g,f.u1-g,vf,vf+1,f.z1-g-22,f.z1-g,mats.groove,false);
      } else {
        const L=Math.min(200,(f.u1-f.u0)*.5);
        if(tallDoor){ const eu=f.hinge==='L'?f.u1-60:f.u0+60; lbox(r,eu-6,eu+6,vf,vf+28,1000,1300,mats.bar); }
        else { const z=high?f.z0+60:f.z1-60; lbox(r,mid-L/2,mid+L/2,vf,vf+28,z-6,z+6,mats.bar); }
      }
    };
    // 실제 문짝 높이 (양식 기본 상부 795 · 하부 610). 3D 오더는 문을 이 높이로 그린다: 하부 문 위는 찬넬, 상부 문은 장 아래로 내려옴
    const RR=KD.rulesFor?KD.rulesFor(S):KD.DOOR_RULES, DH=RR?{base:Math.round(S.baseZ1-S.toe-RR.base.top-RR.base.bottom),upper:Math.round(S.upH-RR.upper.top-RR.upper.bottom)}:null;
    const panel=(r,p,f,vb,vf,mat,lm)=>{ let z0=f.z0+g, z1=f.z1-g; const near=(a,b)=>Math.abs(a-b)<2;
      if(plain&&DH){ if(p.layer==='base'&&f.k==='door'&&near(f.z0,S.toe)&&near(f.z1,S.baseZ1)){ z1=S.toe+DH.base-g; lbox(r,f.u0+g,f.u1-g,vb-20,vb-18,z1+g,S.baseZ1,mats.groove,false); }
        if(p.layer==='upper'&&p.type!=='hood'&&(f.k==='door'||f.k==='lift')&&near(f.z0,S.upZ0)&&near(f.z1,S.upZ1)) z0=S.upZ1-DH.upper+g; }
      const m=lbox(r,f.u0+g,f.u1-g,vb,vf,z0,z1,mat); edge(m,plain?lm:mats.seam); if(!plain) handle(r,p,f,vf); return m; };
    const b=KD.boundsWith(job,st);
    { const fx0=b.x0-400, fx1=b.x1+400, fy0=b.y0-150, fy1=b.y1+1400;
      const fl=box(fx0,fx1,fy0,fy1,-20,0,mats.floor,false); if(mats.floor.map) mats.floor.map.repeat.set((fx1-fx0)/2400,(fy1-fy0)/1200);
      if(!plain){
      // 천장 (아래에서만 보임 → 위에서 내려다보면 사라짐) + 매입등
      const cl=new THREE.Mesh(new THREE.PlaneGeometry((fx1-fx0)/1e3,(fy1-fy0)/1e3),mats.ceil); cl.rotation.x=Math.PI/2; cl.position.set((fx0+fx1)/2e3,S.ceil/1e3,(fy0+fy1)/2e3); G.add(cl);
      for(const r of job.runs) for(let u=600;u<r.len-200;u+=1200){ const d=add(new THREE.Mesh(new THREE.CircleGeometry(.045,24),mats.dl)); d.castShadow=false; d.rotation.x=Math.PI/2; d.position.copy(W3(r,u,S.ctrD+350,S.ceil-2)); } } }
    for(const r of job.runs) if(r.wall&&r.kind!=='far'){ CUR=r.id; /* ㅁ자 D벽 벽체는 안 그림: 카메라 앞을 막음 (2026-12-28) */
      const wins=job.fx.windows.filter(w=>w.run===r.id).sort((a,c)=>a.u0-c.u0); let u=-150;
      for(const w of wins){ lbox(r,u,w.u0,-120,0,0,S.ceil,mats.wall,false); lbox(r,w.u0,w.u1,-120,0,0,w.z0,mats.wall,false); lbox(r,w.u0,w.u1,-120,0,w.z1,S.ceil,mats.wall,false); lbox(r,w.u0,w.u1,-70,-60,w.z0,w.z1,mats.win,false); u=w.u1; }
      lbox(r,u,r.len+150,-120,0,0,S.ceil,mats.wall,false);
      if(plain) continue;
      wallStrip(r,-150,r.len+150,1,0,180,fade(mats.ao,.22));                          // 벽 · 바닥 만나는 곳 그늘
      // 상판 위 벽 타일 (창문 자리는 창 아래까지만)
      for(const c of r.counters){ let pcs=[[c.u0,c.u1,S.upZ0]];
        for(const w of wins){ pcs=pcs.flatMap(([a,e,zt])=>{ if(w.u1<=a||w.u0>=e) return [[a,e,zt]]; return [[a,w.u0,zt],[Math.max(a,w.u0),Math.min(e,w.u1),Math.min(zt,w.z0)],[w.u1,e,zt]]; }); }
        for(const [a,e,zt] of pcs){ if(e-a<5||zt-S.baseH<5) continue; const h=zt-S.baseH;
          texBox(lbox(r,a,e,0,4,S.baseH,zt,mats.tile,false),tileTex,(e-a)/1200,h/600);
          wallStrip(r,a,e,5,S.baseH,S.baseH+70,fade(mats.ao,.3)); } }                   // 상판 · 벽 만나는 곳 그늘
    }
    for(const r of job.runs){ CUR=r.id;
      for(const p of r.placed){
        if(p.type==='gap') continue;
        const mat=p.layer==='base'?mats.low:mats.up, carc=p.layer==='base'?mats.lowC:mats.upC, lm=p.layer==='base'?mats.lineLow:mats.lineUp, v0=p.v0, vb=v0+p.d, vf=vb+S.door;
        if(p.type==='ep'||p.type==='filler'){ const z=p.layer==='upper'?[S.upZ0,S.upZ1]:[0,KD.zRange(S,p.layer)[1]]; edge(lbox(r,p.u0,p.u1,v0,vf,z[0],z[1],plain?mats.ep:mat),lm); continue; } // 테두리 선 없이: 얇은 판에 선 두 줄이 붙으면 가는 줄로 보임
        const fr=KD.fronts(job,p,st.hood);
        if(p.layer!=='upper'&&!p.fridge&&p.type!=='robot') lbox(r,p.u0,p.u1,v0,vb-S.toeInset,0,S.toe,mats.toe);
        if(p.layer!=='upper'&&!plain) flatStrip(r,p.u0,p.u1,(p.fridge?v0+p.fridge.d:vb-S.toeInset)+1,(p.fridge?v0+p.fridge.d:vf)+300,1,fade(mats.ao,.45)); // 바닥 접촉 그늘
        const segs=fr.filter(f=>!['open','fridge','slimhood','hoodstrip','chimney','shelf'].includes(f.k)).map(f=>[f.z0,f.z1]).sort((a,c)=>a[0]-c[0]);
        const merged=[]; for(const sg of segs){ const l=merged[merged.length-1]; if(l&&sg[0]<=l[1]+1) l[1]=Math.max(l[1],sg[1]); else merged.push([...sg]); }
        // 몸통 + 문 바로 뒤 어두운 면: 문 사이 틈이 선이 아니라 실제 그림자처럼 보이게
        for(const [z0,z1] of merged){ lbox(r,p.u0,p.u1,v0,vb-2,z0,z1,carc); lbox(r,p.u0+.5,p.u1-.5,vb-2,vb,z0+.5,z1-.5,mats.gap,false); }
        // 상부장 밑 LED: 앞쪽 아래 띠 + 벽 · 상판으로 번지는 빛
        if(p.layer==='upper'&&p.type!=='hood'&&!plain){ lbox(r,p.u0+15,p.u1-15,vb-70,vb-55,S.upZ0-4,S.upZ0,mats.led,false);
          wallStrip(r,p.u0,p.u1,6,S.upZ0,S.baseH,fade(mats.glow,.13)); flatStrip(r,p.u0,p.u1,6,S.ctrD,S.baseH+1.5,fade(mats.glow,.08)); }
        for(const f of fr){
          if(['door','drawer','pull','lift','panel'].includes(f.k)) panel(r,p,f,vb,vf,mat,lm);
          else if(f.k==='oven'){ panel(r,p,f,vb,vf,mat,lm); lbox(r,f.u0+30,f.u1-30,vf,vf+4,f.z0+30,f.z1-30,mats.glass); }
          else if(f.k==='slimhood'){ lbox(r,f.u0,f.u1,v0,vb,f.z0,f.z1,mats.steel); lbox(r,f.u0+10,f.u1-10,vb-40,vb+200,f.z0,f.z0+14,mats.glass); }
          else if(f.k==='hoodstrip'){ lbox(r,f.u0,f.u1,v0,vb,f.z0,f.z1,carc); lbox(r,f.u0+g,f.u1-g,vb,vf,f.z0+g,f.z1-g,mats.steel); }
          else if(f.k==='chimney'){ const c=(f.u0+f.u1)/2;
            lbox(r,f.u0,f.u1,v0,v0+500,f.z0+60,f.z0+150,mats.steel); lbox(r,c-200,c+200,v0,v0+330,f.z0+150,f.z0+300,mats.steel); lbox(r,c-140,c+140,v0,v0+250,f.z0+300,S.upZ1,mats.steel); }
          else if(f.k==='shelf'){ lbox(r,f.u0,f.u0+18,v0,vb,f.z0,f.z1,carc); lbox(r,f.u1-18,f.u1,v0,vb,f.z0,f.z1,carc); lbox(r,f.u0,f.u1,v0,v0+12,f.z0,f.z1,mats.niche);
            for(const z of [f.z0,(f.z0+f.z1)/2,f.z1-18]) lbox(r,f.u0,f.u1,v0,vb,z,z+18,carc); }
          else if(f.k==='open'){ const c=(f.u0+f.u1)/2;
            lbox(r,f.u0,f.u0+18,v0,vb,f.z0,f.z1,carc); lbox(r,f.u1-18,f.u1,v0,vb,f.z0,f.z1,carc); lbox(r,f.u0,f.u1,v0,v0+12,f.z0,f.z1,mats.niche); lbox(r,f.u0+18,f.u1-18,v0,vb,f.z0,f.z0+18,carc);
            if(f.app==='robot'){ const rb=add(new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.09,40),mats.black||mats.white)); rb.position.copy(W3(r,c,v0+320,f.z0+18+45)); }
            else if(f.app==='micro'){ lbox(r,c-240,c+240,v0+80,v0+450,f.z0+18,f.z0+308,mats.black); lbox(r,c-215,c+115,v0+450,v0+456,f.z0+48,f.z0+278,mats.glass); }
            else { lbox(r,f.u0+25,f.u1-25,v0+30,vb+10,f.z0+18,f.z0+34,mats.niche);
              const rc=add(new THREE.Mesh(new THREE.CylinderGeometry(.13,.14,.24,32),mats.white)); rc.position.copy(W3(r,c,v0+300,f.z0+154));
              const lid=add(new THREE.Mesh(new THREE.SphereGeometry(.13,32,12,0,Math.PI*2,0,Math.PI/2),mats.white)); lid.scale.y=.3; lid.position.copy(W3(r,c,v0+300,f.z0+274)); } }
          else if(f.k==='fridge'){ const fp=KD.fridgePanels(p);
            lbox(r,fp.a,fp.b,10,10+fp.F.d-30,0,fp.F.h,mats.frB); for(const [a,c,z0,z1] of fp.P) lbox(r,a,c,10+fp.F.d-30,10+fp.F.d,z0,z1,mats.fr); }
        }
      }
      for(const c of r.counters){
        const z0=S.baseZ1, z1=S.baseH, hs=[...c.holes].sort((a,d)=>a.u0-d.u0); let u=c.u0; const pcs=[];
        for(const h of hs){ pcs.push([u,h.u0,c.v0,c.v1],[h.u0,h.u1,c.v0,h.v0],[h.u0,h.u1,h.v1,c.v1]); u=h.u1; }
        pcs.push([u,c.u1,c.v0,c.v1]);
        for(const [a,e,f,h] of pcs){ if(e-a<1||h-f<1) continue; if(plain){ edge(lbox(r,a,e,f,h,z0,z1,mats.ctr),mats.ctrLine); continue; }
          const m=M({roughness:.32,clearcoat:.35,clearcoatRoughness:.2}); lbox(r,a,e,f,h,z0,z1,m); ctrMeshes.push({m,w:e-a,d:h-f}); }
        for(const h of hs){ const t=8, bz=z0-210;
          lbox(r,h.u0,h.u1,h.v0,h.v1,bz,bz+t,mats.steel); lbox(r,h.u0,h.u0+t,h.v0,h.v1,bz,z1-1,mats.steel); lbox(r,h.u1-t,h.u1,h.v0,h.v1,bz,z1-1,mats.steel);
          lbox(r,h.u0,h.u1,h.v0,h.v0+t,bz,z1-1,mats.steel); lbox(r,h.u0,h.u1,h.v1-t,h.v1,bz,z1-1,mats.steel); }
      }
      // 보조대: 상판 뒤(벽 쪽)에 따로 놓는 선반 — 상판보다 100 높게 (2026-12-02 덕산, 높이 확인 필요)
      if(r.ledge) for(const c0 of r.counters){ const c=KD.ledgeSpan(job,r,c0), zt=S.baseH+KD.FIXED.ledgeUp; if(plain){ edge(lbox(r,c.u0,c.u1,0,r.ledge,S.baseZ1,zt,mats.ctr),mats.ctrLine); continue; } const mm=M({roughness:.32,clearcoat:.35,clearcoatRoughness:.2}); lbox(r,c.u0,c.u1,0,r.ledge,S.baseZ1,zt,mm); ctrMeshes.push({m:mm,w:c.u1-c.u0,d:r.ledge}); }
      for(const [a,c,dd] of r.molding) edge(lbox(r,a,c,0,dd,S.upZ1,S.ceil,mats.up),mats.lineUp);
    }
    /* 아일랜드 식탁: 주방 쪽(-y)에 문 달린 수납장, 반대쪽은 의자 자리 오버행 */
    const isl=KD.island(job,st);
    if(isl){ const {x0,x1,y0,y1,bodyD}=isl, zt=isl.h-isl.topT, P=30;
      for(const [a,c] of [[x0,x0+P],[x1-P,x1]]) edge(box(a,c,y0,y1,0,zt,mats.low),mats.lineLow);           // 양옆 마감판 (바닥까지)
      box(x0+P,x1-P,y0+20,y0+bodyD,S.toe,zt,mats.lowC);                                                     // 몸통
      box(x0+P,x1-P,y0+bodyD,y0+bodyD+18,0,zt,mats.low);                                                   // 의자 쪽 뒤판
      box(x0+P,x1-P,y0+70,y0+bodyD,0,S.toe,mats.toe);                                                      // 걸레받이
      const n=isl.doors, dw=(x1-x0-2*P)/n, gg=2.5, H=st.handle||'channel';
      for(let i=0;i<n;i++){ const a=x0+P+dw*i, c=a+dw;
        edge(box(a+gg,c-gg,y0,y0+20,S.toe+gg,zt-gg,mats.low),mats.lineLow);
        if(H==='channel') box(a+gg,c-gg,y0-1,y0,zt-gg-22,zt-gg,mats.groove,false);
        else if(H==='bar'){ const m=(a+c)/2, L=Math.min(200,dw*.5); box(m-L/2,m+L/2,y0-28,y0,zt-66,zt-54,mats.bar); } }
      const top=M({roughness:.32,clearcoat:.35,clearcoatRoughness:.2}); edge(box(x0,x1,y0-20,y1,zt,isl.h,top),mats.ctrLine); ctrMeshes.push({m:top,w:x1-x0,d:y1-y0+20});
      for(const sx of isl.stools){ const sy=y1+60;                                                         // 의자
        const seat=add(new THREE.Mesh(new THREE.CylinderGeometry(.19,.18,.05,32),mats.wood)); seat.position.set(sx/1e3,.655,sy/1e3);
        const post=add(new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.62,12),mats.black)); post.position.set(sx/1e3,.33,sy/1e3);
        const foot=add(new THREE.Mesh(new THREE.CylinderGeometry(.2,.21,.02,32),mats.black)); foot.position.set(sx/1e3,.01,sy/1e3);
        const ring=add(new THREE.Mesh(new THREE.TorusGeometry(.16,.008,8,32),mats.chrome)); ring.rotation.x=Math.PI/2; ring.position.set(sx/1e3,.28,sy/1e3); }
    }
    const runOf=id=>job.runs.find(r=>r.id===id);
    for(const ck of job.fx.cooktops){ const r=runOf(ck.run), z=S.baseH; CUR=r.id; lbox(r,ck.u0,ck.u1,ck.v0,ck.v1,z,z+7,mats.glass);
      const pts=ck.n===2?[[ck.u0+150,(ck.v0+ck.v1)/2,95],[ck.u1-150,(ck.v0+ck.v1)/2,95]]:[[ck.u0+130,ck.v1-150,85],[ck.u1-130,ck.v1-150,85],[(ck.u0+ck.u1)/2,ck.v0+130,65]];
      for(const [u,v,rr] of pts){
        if(ck.kind==='gas'){ const t=add(new THREE.Mesh(new THREE.TorusGeometry(rr/1e3,9/1e3,8,32),mats.burner)); t.rotation.x=Math.PI/2; t.position.copy(W3(r,u,v,z+15));
          const cap=add(new THREE.Mesh(new THREE.CylinderGeometry(rr*.45/1e3,rr*.45/1e3,.012,24),mats.burner)); cap.position.copy(W3(r,u,v,z+16)); }
        else { const t=add(new THREE.Mesh(new THREE.TorusGeometry(rr/1e3,2/1e3,4,48),mats.ring)); t.rotation.x=Math.PI/2; t.position.copy(W3(r,u,v,z+8)); } } }
    for(const sk of job.fx.sinks){ const r=runOf(sk.run); CUR=r.id; const fu=sk.faucetU, fv=sk.faucetV, R_=sk.reach, z=S.baseH;
      if(sk.hole.round){ const h=sk.hole, cu=(h.u0+h.u1)/2, cv=(h.v0+h.v1)/2, rr=(h.u1-h.u0)/2e3; /* 원형볼: 상판 위에 둥근 볼(스테인리스 테 + 안쪽) */
        const t=add(new THREE.Mesh(new THREE.TorusGeometry(rr,.008,8,64),mats.steel||mats.chrome)); t.rotation.x=Math.PI/2; t.position.copy(W3(r,cu,cv,z+4));
        const d=add(new THREE.Mesh(new THREE.CircleGeometry(rr-.004,64),mats.steel||mats.chrome)); d.rotation.x=-Math.PI/2; d.position.copy(W3(r,cu,cv,z+2));
        const dr=add(new THREE.Mesh(new THREE.CircleGeometry(.03,24),mats.toe||mats.chrome)); dr.rotation.x=-Math.PI/2; dr.position.copy(W3(r,cu,cv,z+3)); }
      if(sk.faucet==='wall'){ /* 벽수전: 벽 둥근 판 + 손잡이 + 볼 쪽으로 뻗은 토수구 */
        const e=add(new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.012,32),mats.chrome)); e.rotation.x=Math.PI/2; e.lookAt(W3(r,fu,200,z+300)); e.rotateX(Math.PI/2); e.position.copy(W3(r,fu,6,z+300));
        const hd=add(new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.09,16),mats.chrome)); hd.position.copy(W3(r,fu,40,z+360));
        add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([W3(r,fu,0,z+300),W3(r,fu,R_*.8,z+300),W3(r,fu,R_,z+270)]),32,.014,12),mats.chrome)); continue; }
      const pts=sk.faucet==='goose'?[[0,0],[0,250],[30,380],[R_*.6,440],[R_,370],[R_+10,260]]:[[0,0],[0,200],[20,240],[R_*.7,250]];
      const curve=new THREE.CatmullRomCurve3(pts.map(([dv,dz])=>W3(r,fu,fv+dv,z+dz)));
      add(new THREE.Mesh(new THREE.TubeGeometry(curve,64,.013,12),mats.chrome));
      const base=add(new THREE.Mesh(new THREE.CylinderGeometry(.026,.03,.05,24),mats.chrome)); base.position.copy(W3(r,fu,fv,z+25)); }
    const gs=job.fx.gas; if(gs){ const r=runOf(gs.run);
      const v=add(new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.06,24),mats.white)); v.rotation.x=Math.PI/2; v.position.copy(W3(r,gs.u,50,gs.z));
      if(gs.pipe){ const p=add(new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,(S.ceil-gs.z)/1e3,12),mats.gas)); p.position.copy(W3(r,gs.u,25,(S.ceil+gs.z)/2)); }
      add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([W3(r,gs.u,50,gs.z-40),W3(r,gs.u,55,S.baseH+50),W3(r,gs.u,60,S.baseH+2)]),16,.008,8),mats.toe)); }
    if(plain){ /* 3D 오더 (2026-12-01): 평면 · 입면도처럼 치수선 + 숫자만 깔끔하게. 장 이름은 문 앞면에 작게 */
      const nrm=r=>{ const a=W3(r,0,0,0), c=W3(r,0,1000,0); return c.sub(a).normalize(); };
      // 벽과 나란히 선 글자판 (밖을 향함). h = 글자 높이 mm, rot = 세로 글자
      const ftext=(r,t,u,v,z,h,o={})=>{ const fs=200, c=document.createElement('canvas'), g=c.getContext('2d'), F=`${(o.w||800)>=700?'bold':'600'} ${fs}px 'Segoe UI','Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR',sans-serif`; /* 글자: 큰 캔버스 + 테두리 번짐 없음 + 톤매핑 끔 = 또렷하게 (2026-12-02) */
        g.font=F; const tw=Math.ceil(g.measureText(t).width)+40; c.width=tw; c.height=Math.round(fs*1.3); g.font=F; g.textAlign='center'; g.textBaseline='middle';
        g.fillStyle=o.c||'#111'; g.fillText(t,tw/2,c.height/2);
        const tex=new THREE.CanvasTexture(c); tex.encoding=THREE.sRGBEncoding; tex.anisotropy=renderer.capabilities.getMaxAnisotropy(); const k=h/fs/1e3;
        const m=new THREE.Mesh(new THREE.PlaneGeometry(tw*k,c.height*k),new THREE.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));
        const p=W3(r,u,v,z); m.position.copy(p); m.lookAt(p.clone().add(nrm(r))); if(o.rot) m.rotateZ(o.rot); m.renderOrder=5; m.userData.txt=1; G.add(m); return m; };
      const ln=(pts)=>dimLine(pts,dimMat);
      // 벽을 따라가는 치수 줄. 'air' = 벽 앞 공중(상부 위), 'floor' = 바닥 위
      // blk = 첫 벽 바닥 치수 구역(장 + 치수 줄). 다른 벽의 바닥 치수는 그 안에 선 · 숫자를 그리지 않는다 → 코너에서 숫자가 겹치지 않게 (2026-12-01)
      const inBlk=(r,u,v,blk)=>{ if(!blk) return false; if(Array.isArray(blk)) return blk.some(b=>inBlk(r,u,v,b)); const q=KD.L2W(r,u,v); return q[0]>blk.x&&q[0]<blk.x+blk.w&&q[1]>blk.y&&q[1]<blk.y+blk.h; };
      const chain=(r,us,v,z,mode,ext,ov,blk)=>{ us=[...new Set(us.map(Math.round))].sort((a,b)=>a-b); if(us.length<2) return;
        { let a=null; for(let u=us[0];u<=us[us.length-1]+5;u+=10){ const uu=Math.min(u,us[us.length-1]), out=!inBlk(r,uu,v,blk);
            if(out&&a===null) a=uu; if((!out||uu===us[us.length-1])&&a!==null){ if(uu>a) ln([W3(r,a,v,z),W3(r,uu,v,z)]); a=null; } if(uu===us[us.length-1]) break; } }
        for(const u of us){ if(inBlk(r,u,v,blk)) continue; if(mode==='air') ln([W3(r,u,v,ext),W3(r,u,v,z+40)]); else ln([W3(r,u,ext,z),W3(r,u,v+40,z)]);
          ln(mode==='air'?[W3(r,u-22,v,z-22),W3(r,u+22,v,z+22)]:[W3(r,u-22,v-22,z),W3(r,u+22,v+22,z)]); }
        let s=0; for(let i=0;i<us.length-1;i++){ let w=us[i+1]-us[i], o=ov&&ov.get(us[i]+'-'+us[i+1]), t=o?o.t:String(w), sm=w<170&&!o, lift=sm&&(s++%2)?95:0, um=(us[i]+us[i+1])/2;
          if(!t) continue; let hh=o&&o.small?50:sm?60:130;
          /* 글자 가운데나 양 끝이 다른 벽 장 구역에 걸리면 보이는 구간 중 가장 긴 곳 가운데로, 좁으면 글자를 줄임
             (덕산 B벽 1810 2026-12-02, 삼오 A벽 하부 1650이 B벽 하부장에 가리던 문제 2026-12-17) */
          if(blk){ const tw=hh*nw(t)+40, hit=x=>inBlk(r,x,v,blk), full=Array.isArray(blk); /* 배열 = 다른 벽 장 자리(A벽용): 글자 양 끝까지 피함. 하나 = 첫 벽 치수 구역(B벽용): 예전처럼 가운데만 */
            if(hit(um)||(full&&(hit(um-tw/2)||hit(um+tw/2)))){ let best=null,a=null;
              for(let x=us[i];x<=us[i+1]+5;x+=10){ const xx=Math.min(x,us[i+1]); if(hit(xx)) a=null; else { if(a===null) a=xx; if(!best||xx-a>best[1]-best[0]) best=[a,xx]; } if(xx===us[i+1]) break; }
              if(!best||best[1]-best[0]<300) continue; um=(best[0]+best[1])/2; if(full) hh=Math.max(90,Math.min(hh,(best[1]-best[0]-40)/nw(t))); } }
          ftext(r,t,um,v+(mode==='floor'?4:2),z+66+lift+(sm?0:6),hh,o&&o.c?{c:o.c,w:800}:{c:"#111",w:800}); } };
      // 3D 오더 (v0.26, 2026-12-02): 업자 요청 = 손 실측도처럼 장마다 폭(평면도 숫자)을 앞면 가운데에 크게. 문짝 가로×세로는 문짝 오더에만.
      // 남기는 치수: 장 폭(하부 · 상부 · 키큰장), EP · 휠라 폭(세로), 벽 전체 길이(바닥), 높이
      const nw=s=>[...String(s)].reduce((a,ch)=>a+(/[0-9]/.test(ch)?.6:1),0); // 글자 폭(글자 높이 배수)
      let r0=null, f0=0;
      const tallBlk=[]; { const A0=job.runs[0]; for(const q of job.runs) if(q.kind==='left'||q.kind==='right') for(const p of q.placed) if(p.layer==='tall'){ const dp=p.v0+p.d+S.door; tallBlk.push(q.kind==='left'?[0,dp]:[A0.len-dp,A0.len]); } }
      for(const r of job.runs){ let front=0; CUR=r.id;
        /* ㅁ자 D벽(far)은 앞면이 카메라 반대쪽(A벽 쪽) → 숫자 · 길이를 뒤판 쪽에 거꾸로 세운 판에 쓴다 (2026-12-28) */
        const back=r.kind==='far', rr=back?{...r,origin:KD.L2W(r,r.len,0),u:[-r.u[0],-r.u[1]],v:[-r.v[0],-r.v[1]]}:r, U=x=>back?r.len-x:x, FT=(t,u,fv,z,h,o)=>{ ftext(r,t,u,fv,z,h,o); if(back) ftext(rr,t,U(u),8,z,h,o); }; /* D벽: 앞면(PDF 2번째 시점) + 뒤판(1번째 시점) 둘 다. 판은 한쪽 면만 보임 */
        for(const p of r.placed){ if(p.type==='gap') continue; const vf=p.v0+p.d+S.door, L=p.layer||'base';
          if(L!=='upper') front=Math.max(front,p.fridge?p.v0+p.fridge.d:vf);
          const fv=(p.fridge?p.v0+p.fridge.d:vf)+5, w=Math.round(p.w), bl=p.type==='corner'&&p.blind&&p.w-p.blind>=150?p.blind:0; /* 코너장: 다른 벽 장에 가린 쪽을 빼고 보이는 문 가운데에 */
          let a0=p.u0+(bl&&p.blindSide==='L'?bl:0), a1=p.u1-(bl&&p.blindSide!=='L'?bl:0);
          if(r.kind==='main') for(const [x0,x1] of tallBlk){ const m=(a0+a1)/2; if(m>x0&&m<x1){ if(x1<a1-150) a0=x1; else if(x0>a0+150) a1=x0; } } /* 옆 벽 키큰장이 앞을 가리면 보이는 쪽으로 (2026-12-28 ㅁ자 C벽 로봇청소기장) */
          /* 같은 벽 키큰장 바로 옆 상부장: 키큰장 옆판이 비스듬히 가려서 숫자를 반대쪽으로 (2026-12-29 외간 460) */
          if(L==='upper'&&a1-a0>=300){ if(r.placed.some(q=>q.layer==='tall'&&Math.abs(q.u0-p.u1)<=25)) a1-=Math.min(160,(a1-a0)*.3); if(r.placed.some(q=>q.layer==='tall'&&Math.abs(q.u1-p.u0)<=25)) a0+=Math.min(160,(a1-a0)*.3); }
          const u=(a0+a1)/2;
          if(p.type==='ep'||p.type==='filler'){ const z=L==='upper'?(S.upZ0+S.upZ1)/2:L==='tall'?1300:(S.toe+S.baseZ1)/2;
            FT(`${p.type==='ep'?'EP':'휠라'} ${w}`,u,fv,z,62,{rot:Math.PI/2,c:'#111',w:800}); continue; }
          const [z0,z1]=L==='upper'?[S.upZ0,S.upZ1]:L==='tall'?[S.toe,Math.min(S.upZ1,2100)]:[S.toe,S.baseZ1];
          const zm=L==='tall'?(p.type==='appliance'?Math.min(S.upZ1,2100)-260:1300):(z0+z1)/2, t=String(w), h=Math.max(60,Math.min(170,(a1-a0-60)/nw(t),(z1-z0)/2.4));
          FT(t,u,fv,zm,h,{c:'#111',w:800});
          const name=p.fridge?'냉장고 자리':L==='tall'?String(p.label||'').replace(/ \(.*\)/,''):'';
          if(name) FT(name,u,fv,zm-h*.9,Math.min(64,p.w/6),{c:'#2f3d42',w:700}); }
        const blk=r0?(q=>({x:q.x,y:q.y,w:q.w,h:q.h}))(KD.rectW(r0,(r0.range||[0])[0]-50,(r0.range||[0,r0.len])[1]+50,-150,f0+420)):null;
        /* 기준 벽(A) 하부 길이는 코너 끝까지 재므로, 꺾인 벽 하부장이 앞을 가리는 구간은 피해서 글자를 둔다 (삼오 2026-12-17) */
        const frontOf=q=>{ let f=0; for(const p of q.placed){ if(p.type==='gap'||(p.layer||'base')==='upper') continue; f=Math.max(f,p.fridge?p.v0+p.fridge.d:p.v0+p.d+S.door); } return f; };
        const blkLo=r.kind==='main'?job.runs.filter(q=>q!==r&&q.placed.some(p=>p.layer!=='upper'&&p.type!=='gap')).map(q=>(x=>({x:x.x,y:x.y,w:x.w,h:x.h}))(KD.rectW(q,(q.range||[0])[0]-50,(q.range||[0,q.len])[1]+50,-150,frontOf(q)+420))):blk; /* 꺾인 벽 바닥 글자와도 안 겹치게 넉넉히 (2026-12-29 외간 1220 · 2380 겹침) */
        { /* 벽마다 하부 · 상부 총 길이 (2026-12-02 덕산: A 보조대 때문에 B 하부 1810 · 상부 1910처럼 다를 수 있음) */
          const lo=r.placed.filter(p=>p.layer==='base'&&p.type!=='gap'), hi=r.placed.filter(p=>p.layer==='upper');
          // A벽(기준 벽)은 코너 쪽 끝까지 잰 길이로 (덕산 업자 2026-12-02: A 하부 · 상부 둘 다 2970. 꺾인 벽은 자기 장 길이 1810 · 1910)
          const ext=(a,e)=>{ if(r.kind==='main'){ if(job.runs.some(q=>q.kind==='right'&&q.placed.length)) e=r.len; if(job.runs.some(q=>q.kind==='left'&&q.placed.length&&!q.ownsCorner)) a=0; /* 왼쪽 벽이 코너장을 가지면 A는 자기 장만 (사용자 2026-12-29: 3180) */ } return [a,e]; };
          if(lo.length){ let [a,e]=ext(Math.min(...lo.map(p=>p.u0)),Math.max(...lo.map(p=>p.u1))), cut=[];
            /* 보조대는 장 총 길이에 넣지 않는다 (사용자 2026-12-17 삼오: A 하부 1550, 끝 100은 B 보조대 자리) */
            if(r.kind==='main') for(const q of job.runs){ if(!q.ledge||!q.placed.length||(q.kind!=='right'&&q.kind!=='left')) continue;
              if(q.kind==='right'&&e>=r.len-1){ const e0=Math.max(...lo.map(p=>p.u1)); if(e0<=r.len-q.ledge+1){ e=e0; } } /* 글자는 '하부 1550'만: 괄호까지 쓰면 꺾인 벽 장에 가려짐. 보조대 100은 보조대 글자로 따로 보임 */
              if(q.kind==='left'&&a<=1){ const a0=Math.min(...lo.map(p=>p.u0)); if(a0>=q.ledge-1){ a=a0; } } }
            if(r.ledgeShift) cut.push(`A 보조대 ${r.ledgeShift} 뺌`);
            const mp=new Map([[Math.round(a)+'-'+Math.round(e),{t:`하부 몸통 ${Math.round(e-a)}${cut.length?` (${cut.join(' · ')})`:''}`,c:'#111'}]]), hasFar=job.runs.some(q=>q.kind==='far'&&q.placed.length);
            if(back){ chain(rr,[U(e),U(a)],220,2,'floor',0,new Map([[Math.round(U(e))+'-'+Math.round(U(a)),{t:`하부 몸통 ${Math.round(e-a)}`,c:'#111'}]]),null); chain(r,[a,e],r.ctrD+40,S.baseH+20,'air',S.baseH,mp,null); } /* 앞면 쪽은 바닥에 두면 B벽 글자와 겹쳐서 상판 위로 */
            else if((r.kind==='main'||r.kind==='left')&&hasFar) chain(r,[a,e],r.ctrD+40,S.baseH+20,'air',S.baseH,mp,null); /* ㅁ자: A벽 바닥 글자는 D벽에 가려서 상판 앞 위로 */
            else chain(r,[a,e],front+220,2,'floor',front,mp,blkLo); }
          if(hi.length){ const [a,e]=ext(Math.min(...hi.map(p=>p.u0)),Math.max(...hi.map(p=>p.u1))), vv=S.upD+S.door+160;
            chain(r,[a,e],vv,S.ceil+40,'air',S.upZ1,new Map([[Math.round(a)+'-'+Math.round(e),{t:`상부 몸통 ${Math.round(e-a)}`,c:'#111'}]]),null); }
          /* 벽 길이 (2026-12-28 사용자): 몸통 길이(상부 · 하부)와 벽 길이를 따로. 벽 길이는 상부장과 하부장 사이 벽면에 파란 글자 */
          if(back&&r.len){ const wm=k=>new Map([[k,{t:`벽 길이 ${Math.round(r.len)}`,c:'#1d4ed8'}]]); chain(rr,[0,r.len],580,2,'floor',0,wm('0-'+Math.round(r.len)),null); chain(r,[0,r.len],r.ctrD+40,S.baseH+300,'air',S.baseH,wm('0-'+Math.round(r.len)),null); }
          else if(r.wall&&r.len){ const z=(S.baseH+S.upZ0)/2, v=6;
            ln([W3(r,0,v,z),W3(r,r.len,v,z)]); for(const u of [0,r.len]){ ln([W3(r,u,v,z-70),W3(r,u,v,z+70)]); ln([W3(r,u-22,v,z-22),W3(r,u+22,v,z+22)]); }
            /* 키큰장 앞은 가려지니 키큰장 없는 가장 긴 구간 가운데에 (2026-12-28) */
            let lu=r.len/2; { const tl=r.placed.filter(p=>p.layer==='tall').map(p=>[p.u0,p.u1]).sort((x,y)=>x[0]-y[0]); if(tl.length){ let s=0, best=[0,0]; for(const [a,b] of [...tl,[r.len,r.len]]){ if(a-s>best[1]-best[0]) best=[s,a]; s=Math.max(s,b); } if(best[1]-best[0]>300) lu=(best[0]+best[1])/2; } }
            /* 키큰장이 벽 대부분을 차지하면 벽면 글자가 키큰장에 가림 → 바닥 앞 치수선으로 (2026-12-29 손도면 C 2900 안 보임) */
            const tlen=r.placed.filter(p=>p.layer==='tall').reduce((a,p)=>a+p.u1-p.u0,0);
            if(tlen>r.len*.4) chain(r,[0,r.len],front+520,2,'floor',front,new Map([['0-'+Math.round(r.len),{t:`벽 길이 ${Math.round(r.len)}`,c:'#1d4ed8'}]]),null);
            else ftext(r,`벽 길이 ${Math.round(r.len)}`,lu,v+2,z+75,100,{c:'#1d4ed8',w:800}); } }
        if(!r0){ r0=r; f0=front; } }
      // 높이 (2026-12-02 거제 업자 손표시): 몸통 짜는 숫자만 — 몰딩 / 상부장 / 하부장(걸레받이 · 상판 빼고) / 걸레받이. 문 높이 · 상판 위 · 천장 전체는 안 씀
      if(r0){ CUR=r0.id; const r=r0, u=(r0.range?r0.range[0]:0)-260;
        /* 왼쪽 벽 키큰장이 높이 치수를 가리면 그 앞으로 뺌 (2026-12-28 ㅁ자 로봇청소기장) */
        let ty=0; if(r0.kind==='main') for(const q of job.runs) if(q.kind==='left') for(const p of q.placed) if(p.layer==='tall') ty=Math.max(ty,KD.L2W(q,p.u0,0)[1],KD.L2W(q,p.u1,0)[1]);
        const v=ty?ty+120:Math.min(f0,S.ctrD+S.door)-10;
        const segs=[[0,S.toe,'걸레받이'],[S.toe,S.baseZ1,'하부장'],[S.upZ0,S.upZ1,'상부장'],[S.upZ1,S.ceil,'몰딩']].filter(([a,b])=>b-a>1);
        for(const [a,b,name] of segs){ const h=Math.round(b-a), sm=h<200;
          ln([W3(r,u,v,a),W3(r,u,v,b)]); for(const z of [a,b]){ ln([W3(r,u+260,v,z),W3(r,u-40,v,z)]); ln([W3(r,u-22,v,z-22),W3(r,u+22,v,z+22)]); }
          if(sm) ftext(r,`${name} ${h}`,u-330,v+2,(a+b)/2,72,{c:'#111',w:800});
          else ftext(r,`${name} ${h}`,u-60,v+2,(a+b)/2,92,{rot:Math.PI/2,c:'#111',w:800}); } }
      // 보조대 글자 (앞면에)
      for(const r of job.runs) if(r.ledge&&r.counters.length){ CUR=r.id; const c=r.counters.reduce((x,y)=>y.u1-y.u0>x.u1-x.u0?y:x); ftext(r,`보조대 ${r.ledge}`,(c.u0+c.u1)/2+(c.u1-c.u0)/4,r.ledge+4,S.baseH+KD.FIXED.ledgeUp/2,90,{c:'#111',w:800}); }
      // 벽 끝 상태 (양식 '왼쪽 끝 · 오른쪽 끝': 벽 / 오픈) — 뒷벽(타일 자리)에 크게
      for(const r of job.runs){ CUR=r.id; const src=r.src||{}, zb=(S.baseH+S.upZ0)/2;
        const lo=r.placed.length?Math.min(...r.placed.map(p=>p.u0)):0, hi=r.placed.length?Math.max(...r.placed.map(p=>p.u1)):r.len;
        if(src.endL) ftext(r,src.endL==='벽'?'◀ 벽':'◀ 오픈',lo+260,12,zb,120,{c:src.endL==='벽'?'#111':'#1d4ed8',w:800});
        if(src.endR) ftext(r,src.endR==='벽'?'벽 ▶':'오픈 ▶',hi-260,12,zb,120,{c:src.endR==='벽'?'#111':'#1d4ed8',w:800}); }
      CUR='title';
      // 맨 위: 현장명 + 마감 글자 (거제 2026-12-02). 마감은 색을 바꾸면 apply에서 다시 씀
      if(r0){ const a=r0.range?r0.range[0]:0, e=r0.range?r0.range[1]:r0.len, uc=(a+e)/2, site=String((job.meta&&job.meta.site)||'').trim();
        if(site) ftext(r0,site,uc,60,S.ceil+520,190,{c:'#111',w:800});
        finLbl=s=>{ if(finLbl.m){ const m=finLbl.m; G.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); }
          const up=KD.FIN[s.up], lo=KD.FIN[s.low], t=(up&&lo&&up.name===lo.name?`문짝 ${up.name}`:`상부 ${up?up.name:''} · 하부 ${lo?lo.name:''}`)+`  ·  상판 ${KD.ctrSpec(s.ctr).name}`;
          finLbl.m=ftext(r0,t,uc,60,S.ceil+330,105,{c:'#1d3a46',w:700}); }; } }
    apply(st); CUR=null;
    // 카메라: 방 앞쪽 왼편 위에서 전체가 보이게
    const cx=(b.x0+b.x1)/2e3, cz=(b.y0+b.y1)/2e3, span=Math.max(b.x1-b.x0,b.y1-b.y0)/1e3;
    controls.target.set(cx,1.1,cz*.8); sun.position.set(cx-1.2,6,cz+3); sun.target.position.set(cx,0,cz); bulb.position.set(cx,S.ceil/1e3-.25,cz+1.2);
    // 폰처럼 세로로 긴 화면이면 뒤로 더 물러나서 전체가 들어오게
    const asp=host.clientWidth&&host.clientHeight?host.clientWidth/host.clientHeight:1.6, far=Math.max(1,1.5/asp);
    const up=isl?.45:0; // 아일랜드가 있으면 조금 더 위에서 내려다봐 뒤쪽 하부장이 보이게
    if(!fitted){ camera.position.set(cx-span*.3*far,1.65+up+span*.04*far,cz*.8+(b.y1/1e3-cz*.8+span*.65+.7)*far); fitted=true; }
    // 3D 오더로 바뀔 때: 모든 벽 앞면이 보이게 벽 바깥 방향(법선) 평균 쪽 위에서 비스듬히. 돌아오면 원래 시점
    if(plain!==camMode){ camMode=plain;
      if(plain){ saved={p:camera.position.clone(),t:controls.target.clone()}; let nx=0,nz=0; for(const r of job.runs.filter(q=>q.kind!=='far')){ const a=W3(r,0,0,0), c=W3(r,0,1000,0); nx+=c.x-a.x; nz+=c.z-a.z; } /* ㅁ자 D벽은 빼고: 넣으면 평균이 0이 돼 시점이 무너짐 */
        const n=Math.hypot(nx,nz)||1, d=(span*1.05+2.0)*Math.max(1,1.45/asp); controls.target.set(cx,1.15,cz); /* 왼쪽 높이 글자 · 걸레받이까지 들어오게 조금 뒤로 (2026-12-02) */ camera.position.set(cx+nx/n*d,2.6+span*.12,cz+nz/n*d); }
      else if(saved){ camera.position.copy(saved.p); controls.target.copy(saved.t); } }
  }
  function setFin(mat,carc,line,f){ mat.color.set(f.color).convertSRGBToLinear(); mat.roughness=f.rough; mat.clearcoat=f.cc; mat.clearcoatRoughness=.04; mat.needsUpdate=true;
    carc.color.set(f.color).convertSRGBToLinear().multiplyScalar(.86); carc.roughness=Math.max(.35,f.rough); carc.needsUpdate=true; // 옆판 · 밑판은 문과 같은 색 (어두운 몸통은 그림 같아 보임)
    line.color.set(f.color).convertSRGBToLinear().multiplyScalar(.28); }
  let ctrId=null;
  function apply(st){ dirty=true; renderer.shadowMap.needsUpdate=true; if(plain&&finLbl) finLbl(st);
    setFin(mats.up,mats.upC,mats.lineUp,KD.FIN[st.up]); setFin(mats.low,mats.lowC,mats.lineLow,KD.FIN[st.low]);
    mats.toe.color.set(KD.FIN[st.low].color).convertSRGBToLinear().multiplyScalar(.5); mats.toe.roughness=.5; mats.toe.needsUpdate=true; // 걸레받이: 하부장 색보다 어둡게
    const fc=KD.FRC[st.frc]; mats.fr.color.set(fc.color).convertSRGBToLinear(); mats.fr.metalness=fc.metal; mats.fr.roughness=fc.metal?.3:.25; mats.fr.clearcoat=.7; mats.fr.needsUpdate=true;
    mats.frB.color.set(fc.color).convertSRGBToLinear().multiplyScalar(.7); mats.frB.metalness=fc.metal; mats.frB.roughness=.5; mats.frB.needsUpdate=true;
    const tex=new THREE.CanvasTexture(KD.stone(KD.ctrSpec(st.ctr)).canvas); tex.encoding=THREE.sRGBEncoding; tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.anisotropy=8;
    for(const c of ctrMeshes){ if(c.m.map) c.m.map.dispose(); const t=tex.clone(); t.needsUpdate=true; t.repeat.set(c.w/500,c.d/500); c.m.map=t; c.m.needsUpdate=true; }
    mats.ctrLine.color.set(KD.ctrSpec(st.ctr).base).convertSRGBToLinear().multiplyScalar(.35);
    ctrId=st.ctr;
  }
  function snapshot(){ controls.update(); renderer.render(scene,camera); return renderer.domElement; }
  /* 고객용 PDF에 넣을 고해상도 그림. 화면 크기는 끝나면 되돌린다 */
  function capture(w,h){
    const pr=renderer.getPixelRatio(), sz=new THREE.Vector2(); renderer.getSize(sz);
    renderer.setPixelRatio(1); renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); controls.update(); renderer.render(scene,camera);
    const c=document.createElement('canvas'); c.width=w; c.height=h; c.getContext('2d').drawImage(renderer.domElement,0,0,w,h);
    renderer.setPixelRatio(pr); if(sz.x&&sz.y){ renderer.setSize(sz.x,sz.y,false); camera.aspect=sz.x/sz.y; camera.updateProjectionMatrix(); }
    return c;
  }
  function resetView(){ fitted=false; dirty=true; }
  function setView(p,t){ camera.position.set(...p); controls.target.set(...t); fitted=true; dirty=true; }
  function getView(){ return {p:camera.position.toArray(),t:controls.target.toArray()}; }
  /* ㅁ자 PDF 2번째 시점: A벽 쪽(평면 y < zMax m) 물체와 천장을 잠깐 숨겨서 D벽 앞면이 보이게. cutaway(false)로 되돌림 */
  /* cutaway(['A','title']) = 그 벽 물체 + 천장을 숨김, cutaway(null) = 되돌림 */
  let hid=[]; function cutaway(ids){ for(const o of hid) o.visible=true; hid=[];
    if(ids){ const b=new THREE.Box3(), c=new THREE.Vector3(), s=new THREE.Vector3();
      scene.traverse(o=>{ if(!(o.isMesh||o.isLine||o.isLineSegments)||!o.visible) return; let q=o, run=null; while(q&&run==null){ run=q.userData&&q.userData.run; q=q.parent; }
        let hide=run!=null&&ids.includes(run);
        if(!hide&&o.isMesh){ b.setFromObject(o); if(!b.isEmpty()){ b.getCenter(c); b.getSize(s); hide=c.y>2.0&&s.y<.03&&s.x>.05; } }
        if(hide){ o.visible=false; hid.push(o); } }); }
    if(renderer.shadowMap) renderer.shadowMap.needsUpdate=true; dirty=true; }
  return {build,apply,snapshot,capture,resetView,setView,getView,cutaway,isPlain:()=>plain};
};
})(window.KD = window.KD || {});
