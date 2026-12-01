/* 3D 보기 (three.js r128). KD.view3d(host) → {build(job,st), apply(st), snapshot()} */
(function(KD){
KD.view3d=function(host){
  if(!window.THREE) throw new Error('three.js 로드 실패');
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=.92;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  host.prepend(renderer.domElement);
  const scene=new THREE.Scene(); scene.background=new THREE.Color('#dfe4e5');
  const pm=new THREE.PMREMGenerator(renderer), env=new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(12,6,12),new THREE.MeshBasicMaterial({color:0x4a4f52,side:THREE.BackSide})));
  for(const [x,y,z,w,h,k] of [[0,2.9,0,5,3,2.4],[5.9,1.5,0,3,2,1.4],[-5.9,1.8,2,3,2,1],[0,1.5,5.9,4,2,1.2]]){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(k,k,k),side:THREE.DoubleSide})); m.position.set(x,y,z); m.lookAt(0,1,0); env.add(m); }
  scene.environment=pm.fromScene(env,.03).texture;
  scene.add(new THREE.HemisphereLight(0xffffff,0x8a8378,.3));
  const sun=new THREE.DirectionalLight(0xfff8ef,1.0); scene.add(sun,sun.target);
  sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:14}); sun.shadow.bias=-.0004; sun.shadow.radius=4;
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
  mats.groove=M({color:0x26282a,roughness:.6}); mats.wood=M({color:0xb8946a,roughness:.55}); mats.bar=M({color:0xb9bdc0,metalness:1,roughness:.25});
  for(const m of Object.values(mats)) m.color.convertSRGBToLinear();
  // 문 테두리선: 실제 싱크대처럼 문짝 하나하나가 구분되게 (색은 apply에서 마감색보다 어둡게)
  mats.lineUp=new THREE.LineBasicMaterial({color:0x777777}); mats.lineLow=new THREE.LineBasicMaterial({color:0x777777});
  // 상판 테두리: 밝은 상판이 밝은 문과 섞이지 않게 (색은 apply에서 상판 바탕보다 어둡게)
  mats.ctrLine=new THREE.LineBasicMaterial({color:0x6b6e70});
  const G=new THREE.Group(); scene.add(G); let ctrMeshes=[], fitted=false;
  const ro=new ResizeObserver(()=>{ const w=host.clientWidth,h=host.clientHeight; if(!w||!h) return; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); });
  ro.observe(host);
  let active=true; (function loop(){ if(active&&host.offsetParent!==null){ controls.update(); renderer.render(scene,camera); } requestAnimationFrame(loop); })();

  function build(job,st){
    for(const c of [...G.children]){ G.remove(c); c.geometry&&c.geometry.dispose(); }
    ctrMeshes=[]; const S=job.STD, F=KD.FIXED;
    const box=(x0,x1,y0,y1,z0,z1,mat,sh=true)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(Math.max(1,x1-x0)/1e3,Math.max(1,z1-z0)/1e3,Math.max(1,y1-y0)/1e3),mat);
      m.position.set((x0+x1)/2e3,(z0+z1)/2e3,(y0+y1)/2e3); m.castShadow=sh; m.receiveShadow=true; G.add(m); return m; };
    const lbox=(r,u0,u1,v0,v1,z0,z1,mat,sh)=>{ const q=KD.rectW(r,u0,u1,v0,v1); return box(q.x,q.x+q.w,q.y,q.y+q.h,z0,z1,mat,sh); };
    const W3=(r,u,v,z)=>{ const q=KD.L2W(r,u,v); return new THREE.Vector3(q[0]/1e3,z/1e3,q[1]/1e3); };
    const add=m=>{ m.castShadow=true; m.receiveShadow=true; G.add(m); return m; };
    const edge=(m,lm)=>{ const e=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),lm); e.position.copy(m.position); G.add(e); };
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
    const panel=(r,p,f,vb,vf,mat,lm)=>{ const m=lbox(r,f.u0+g,f.u1-g,vb,vf,f.z0+g,f.z1-g,mat); edge(m,lm); handle(r,p,f,vf); return m; };
    const b=KD.boundsWith(job,st);
    box(b.x0-400,b.x1+400,b.y0,b.y1+1400,-20,0,mats.floor,false);
    for(const r of job.runs) if(r.wall){
      const wins=job.fx.windows.filter(w=>w.run===r.id).sort((a,c)=>a.u0-c.u0); let u=-150;
      for(const w of wins){ lbox(r,u,w.u0,-120,0,0,S.ceil,mats.wall,false); lbox(r,w.u0,w.u1,-120,0,0,w.z0,mats.wall,false); lbox(r,w.u0,w.u1,-120,0,w.z1,S.ceil,mats.wall,false); lbox(r,w.u0,w.u1,-70,-60,w.z0,w.z1,mats.win,false); u=w.u1; }
      lbox(r,u,r.len+150,-120,0,0,S.ceil,mats.wall,false);
    }
    for(const r of job.runs){
      for(const p of r.placed){
        if(p.type==='gap') continue;
        const mat=p.layer==='base'?mats.low:mats.up, carc=p.layer==='base'?mats.lowC:mats.upC, lm=p.layer==='base'?mats.lineLow:mats.lineUp, v0=p.v0, vb=v0+p.d, vf=vb+S.door;
        if(p.type==='ep'||p.type==='filler'){ const z=p.layer==='upper'?[S.upZ0,S.upZ1]:[0,KD.zRange(S,p.layer)[1]]; lbox(r,p.u0,p.u1,v0,vf,z[0],z[1],mat); continue; } // 테두리 선 없이: 얇은 판에 선 두 줄이 붙으면 가는 줄로 보임
        const fr=KD.fronts(job,p,st.hood);
        if(p.layer!=='upper'&&!p.fridge) lbox(r,p.u0,p.u1,v0,vb-S.toeInset,0,S.toe,mats.toe);
        const segs=fr.filter(f=>!['open','fridge','slimhood','hoodstrip','chimney','shelf'].includes(f.k)).map(f=>[f.z0,f.z1]).sort((a,c)=>a[0]-c[0]);
        const merged=[]; for(const sg of segs){ const l=merged[merged.length-1]; if(l&&sg[0]<=l[1]+1) l[1]=Math.max(l[1],sg[1]); else merged.push([...sg]); }
        for(const [z0,z1] of merged) lbox(r,p.u0,p.u1,v0,vb,z0,z1,carc);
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
            if(f.app==='micro'){ lbox(r,c-240,c+240,v0+80,v0+450,f.z0+18,f.z0+308,mats.black); lbox(r,c-215,c+115,v0+450,v0+456,f.z0+48,f.z0+278,mats.glass); }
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
        for(const [a,e,f,h] of pcs){ if(e-a<1||h-f<1) continue; const m=M({roughness:.32,clearcoat:.35,clearcoatRoughness:.2}); edge(lbox(r,a,e,f,h,z0,z1,m),mats.ctrLine); ctrMeshes.push({m,w:e-a,d:h-f}); }
        for(const h of hs){ const t=8, bz=z0-210;
          lbox(r,h.u0,h.u1,h.v0,h.v1,bz,bz+t,mats.steel); lbox(r,h.u0,h.u0+t,h.v0,h.v1,bz,z1-1,mats.steel); lbox(r,h.u1-t,h.u1,h.v0,h.v1,bz,z1-1,mats.steel);
          lbox(r,h.u0,h.u1,h.v0,h.v0+t,bz,z1-1,mats.steel); lbox(r,h.u0,h.u1,h.v1-t,h.v1,bz,z1-1,mats.steel); }
      }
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
    for(const ck of job.fx.cooktops){ const r=runOf(ck.run), z=S.baseH; lbox(r,ck.u0,ck.u1,ck.v0,ck.v1,z,z+7,mats.glass);
      const pts=ck.n===2?[[ck.u0+150,(ck.v0+ck.v1)/2,95],[ck.u1-150,(ck.v0+ck.v1)/2,95]]:[[ck.u0+130,ck.v1-150,85],[ck.u1-130,ck.v1-150,85],[(ck.u0+ck.u1)/2,ck.v0+130,65]];
      for(const [u,v,rr] of pts){
        if(ck.kind==='gas'){ const t=add(new THREE.Mesh(new THREE.TorusGeometry(rr/1e3,9/1e3,8,32),mats.burner)); t.rotation.x=Math.PI/2; t.position.copy(W3(r,u,v,z+15));
          const cap=add(new THREE.Mesh(new THREE.CylinderGeometry(rr*.45/1e3,rr*.45/1e3,.012,24),mats.burner)); cap.position.copy(W3(r,u,v,z+16)); }
        else { const t=add(new THREE.Mesh(new THREE.TorusGeometry(rr/1e3,2/1e3,4,48),mats.ring)); t.rotation.x=Math.PI/2; t.position.copy(W3(r,u,v,z+8)); } } }
    for(const sk of job.fx.sinks){ const r=runOf(sk.run), fu=sk.faucetU, fv=sk.faucetV, R_=sk.reach, z=S.baseH;
      const pts=sk.faucet==='goose'?[[0,0],[0,250],[30,380],[R_*.6,440],[R_,370],[R_+10,260]]:[[0,0],[0,200],[20,240],[R_*.7,250]];
      const curve=new THREE.CatmullRomCurve3(pts.map(([dv,dz])=>W3(r,fu,fv+dv,z+dz)));
      add(new THREE.Mesh(new THREE.TubeGeometry(curve,64,.013,12),mats.chrome));
      const base=add(new THREE.Mesh(new THREE.CylinderGeometry(.026,.03,.05,24),mats.chrome)); base.position.copy(W3(r,fu,fv,z+25)); }
    const gs=job.fx.gas; if(gs){ const r=runOf(gs.run);
      const v=add(new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.06,24),mats.white)); v.rotation.x=Math.PI/2; v.position.copy(W3(r,gs.u,50,gs.z));
      if(gs.pipe){ const p=add(new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,(S.ceil-gs.z)/1e3,12),mats.gas)); p.position.copy(W3(r,gs.u,25,(S.ceil+gs.z)/2)); }
      add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([W3(r,gs.u,50,gs.z-40),W3(r,gs.u,55,S.baseH+50),W3(r,gs.u,60,S.baseH+2)]),16,.008,8),mats.toe)); }
    apply(st);
    // 카메라: 방 앞쪽 왼편 위에서 전체가 보이게
    const cx=(b.x0+b.x1)/2e3, cz=(b.y0+b.y1)/2e3, span=Math.max(b.x1-b.x0,b.y1-b.y0)/1e3;
    controls.target.set(cx,1.0,cz*.8); sun.position.set(cx-1.5,4.4,cz+4.4); sun.target.position.set(cx,0,cz);
    // 폰처럼 세로로 긴 화면이면 뒤로 더 물러나서 전체가 들어오게
    const asp=host.clientWidth&&host.clientHeight?host.clientWidth/host.clientHeight:1.6, far=Math.max(1,1.5/asp);
    const up=isl?.45:0; // 아일랜드가 있으면 조금 더 위에서 내려다봐 뒤쪽 하부장이 보이게
    if(!fitted){ camera.position.set(cx-span*.3*far,1.9+up+span*.05*far,cz*.8+(b.y1/1e3-cz*.8+span*.65+.7)*far); fitted=true; }
  }
  function setFin(mat,carc,line,f){ mat.color.set(f.color).convertSRGBToLinear(); mat.roughness=f.rough; mat.clearcoat=f.cc; mat.clearcoatRoughness=.04; mat.needsUpdate=true;
    carc.color.set(f.color).convertSRGBToLinear().multiplyScalar(.3); carc.roughness=.8; carc.needsUpdate=true;
    line.color.set(f.color).convertSRGBToLinear().multiplyScalar(.28); }
  let ctrId=null;
  function apply(st){
    setFin(mats.up,mats.upC,mats.lineUp,KD.FIN[st.up]); setFin(mats.low,mats.lowC,mats.lineLow,KD.FIN[st.low]);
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
  function resetView(){ fitted=false; }
  return {build,apply,snapshot,capture,resetView};
};
})(window.KD = window.KD || {});
