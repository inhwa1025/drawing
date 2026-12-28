/* 도면·3D 공용: 좌표 변환, 문/서랍 구성(fronts), 냉장고 문 구성 */
(function(KD){
KD.L2W=(r,u,v)=>[r.origin[0]+u*r.u[0]+v*r.v[0], r.origin[1]+u*r.u[1]+v*r.v[1]];
KD.rectW=(r,u0,u1,v0,v1)=>{ const a=KD.L2W(r,u0,v0), b=KD.L2W(r,u1,v1);
  return {x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),w:Math.abs(a[0]-b[0]),h:Math.abs(a[1]-b[1])}; };
KD.zRange=(S,layer)=>layer==='base'?[S.toe,S.baseZ1]: layer==='upper'?[S.upZ0,S.upZ1]:[S.toe,S.upZ1];
KD.fridgeTop=(S,p)=>Math.min(S.upZ1-200,(p.fridge?p.fridge.h:1860)+50);

/* 모듈 앞면 구성. hood = 'slim'|'builtin'|'chimney' */
KD.fronts=function(job,p,hood){
  const S=job.STD, [z0,z1]=KD.zRange(S,p.layer), {u0,u1}=p, w=u1-u0, F=[];
  const door=(a,b,c,d,h)=>F.push({k:'door',u0:a,u1:b,z0:c,z1:d,hinge:h});
  const doors=(n,c,d)=>{ for(let i=0;i<n;i++) door(u0+w*i/n,u0+w*(i+1)/n,c,d,n===1?(p.hinge||'L'):(i<n/2?'L':'R')); };
  // 서랍: KD.DRAWER_RATIO는 위→아래 비율. 아래부터 쌓는다
  const drawers=(n,c=z0,d=z1)=>{ const R=(KD.DRAWER_RATIO[n]||Array(n).fill(1/n)).slice().reverse(), T=R.reduce((a,b)=>a+b,0); let z=c;
    R.forEach((r,i)=>{ const z1=i===R.length-1?d:Math.round(z+(d-c)*r/T); F.push({k:'drawer',u0,u1,z0:z,z1}); z=z1; }); }; // 칸 경계는 mm 정수
  const auto=()=>p.n??(w>=600?2:1);
  switch(p.type){
    case 'ep': case 'filler': F.push({k:'panel',u0,u1,z0:p.layer==='upper'?z0:0,z1}); break;
    case 'drawer': drawers(p.n??3); break;
    case 'drawerdoor': { const zt=z1-(z1-z0)*KD.TOP_DRAWER; doors(auto(),z0,zt); F.push({k:'drawer',u0,u1,z0:zt,z1}); break; }
    case 'cooktop': if(p.mode==='door') doors(auto(),z0,z1); else drawers(p.n??3); break;
    case 'door': case 'sink': doors(auto(),z0,z1); break;
    case 'spice': F.push({k:'pull',u0,u1,z0,z1}); break;
    case 'corner': {
      const b=p.blind||0, o=w-b;
      if(b&&o>=150){ if(p.blindSide==='L'){ F.push({k:'blind',u0,u1:u0+b,z0,z1}); door(u0+b,u1,z0,z1,'R'); } else { door(u0,u0+o,z0,z1,'L'); F.push({k:'blind',u0:u0+o,u1,z0,z1}); } }
      else if(b) F.push({k:'blind',u0,u1,z0,z1}); else doors(auto(),z0,z1);
      break; }
    case 'dish': F.push({k:'panel',u0,u1,z0,z1,label:'식세기'}); break;
    case 'oven': drawers(1,z0,z0+150); F.push({k:'oven',u0,u1,z0:z0+150,z1}); break;
    case 'gap': break;
    case 'robot': { const zo=KD.ROBOT_OPEN||250; F.push({k:'open',app:'robot',u0,u1,z0:0,z1:zo}); for(let i=0,n=auto();i<n;i++) F.push({k:'door',u0:u0+w*i/n,u1:u0+w*(i+1)/n,z0:zo,z1,hinge:n===1?(p.hinge||'L'):(i<n/2?'L':'R'),cut:zo-z0}); break; }
    case 'flap': F.push({k:'lift',u0,u1,z0,z1}); break;
    case 'shelf': F.push({k:'shelf',u0,u1,z0,z1}); break;
    case 'hood':
      if(hood==='slim'){ F.push({k:'slimhood',u0,u1,z0,z1:z0+90}); F.push({k:'lift',u0,u1,z0:z0+90,z1}); }
      else if(hood==='builtin'){ F.push({k:'hoodstrip',u0,u1,z0,z1:z0+40}); F.push({k:'lift',u0,u1,z0:z0+40,z1}); }
      else F.push({k:'chimney',u0,u1,z0,z1});
      break;
    case 'fridge': case 'kimchi': { const t=KD.fridgeTop(S,p); F.push({k:'fridge',u0,u1,z0:0,z1:t}); if(z1-t>=120) doors(w>=600?2:1,t,z1); else F.push({k:'panel',u0,u1,z0:t,z1}); break; }
    case 'appliance': { const A=KD.APPLIANCE;
      door(u0,u1,z0,A.riceZ,'L'); F.push({k:'open',app:'rice',u0,u1,z0:A.riceZ,z1:A.microZ});
      F.push({k:'open',app:'micro',u0,u1,z0:A.microZ,z1:S.upZ0}); door(u0,u1,S.upZ0,z1,'L'); break; }
    default: doors(auto(),z0,z1);
  }
  return F;
};

/* 아일랜드 식탁 위치 (월드 좌표 mm). A벽 앞, A벽 하부장(작업대) 가운데에 맞추고
 * 옆 벽 하부장과는 통로(sideGap)를 남긴다. 맞은편/대면형 벽이 있으면 넣지 않는다.
 * st.island = KD.ISLANDS 키, st.islandW/D/Gap = 양식에서 받은 크기 · 거리(있으면 우선) */
KD.island=function(job,st){
  const I=KD.ISLANDS[st.island||'none']; if(!I||!I.w) return null;
  const runs=job.runs, A=runs[0], S=job.STD, C=KD.ISLAND;
  if(runs.some(r=>r.kind==='opposite'||r.kind==='island'||r.kind==='far')) return null;
  let w=st.islandW||I.w; const d=st.islandD||I.d, gap=st.islandGap||C.gap, y0=A.ctrD+gap, y1=y0+d;
  const right=runs.find(r=>r.kind==='right'), left=runs.find(r=>r.kind==='left');
  const xa=left&&left.len>y0?left.ctrD+C.sideGap:0, xb=right&&right.len>y0?A.len-right.ctrD-C.sideGap:A.len;
  const work=A.placed.filter(p=>p.layer==='base'), cx=work.length?(Math.min(...work.map(p=>p.u0))+Math.max(...work.map(p=>p.u1)))/2:A.len/2;
  const narrow=xb-xa<w; if(narrow) w=Math.max(900,xb-xa);
  const x0=Math.max(Math.min(cx-w/2,xb-w),Math.min(xa,xb-w)), x1=x0+w, bodyD=Math.max(300,Math.min(C.bodyD,d-250));
  const n=Math.max(1,Math.round(w/C.stoolGap)), stools=[...Array(n)].map((_,i)=>x0+w*(i+.5)/n);
  return {x0,x1,y0,y1,w,d,gap,h:S.baseH,topT:C.topT,bodyD,doors:Math.max(1,Math.round((w-60)/450)),stools,narrow};
};
/* 평면 · 3D 범위: 기본 범위 + 아일랜드와 의자 자리 */
KD.boundsWith=function(job,st){ const b={...job.bounds}, i=KD.island(job,st);
  if(i){ b.x0=Math.min(b.x0,i.x0); b.x1=Math.max(b.x1,i.x1); b.y1=Math.max(b.y1,i.y1+550); } return b; };

/* 냉장고 문 패널 [u0,u1,z0,z1] 목록 */
KD.fridgePanels=function(p){
  const F=p.fridge, a=(p.u0+p.u1-F.w)/2, b=a+F.w, m=(a+b)/2, g=4, P=[];
  if(F.style==='4door') P.push([a,m-g,760,F.h],[m+g,b,760,F.h],[a,m-g,20,752],[m+g,b,20,752]);
  else if(F.style==='side') P.push([a,m-g,20,F.h],[m+g,b,20,F.h]);
  else if(F.style==='kimchi') P.push([a,b,1300,F.h],[a,b,880,1292],[a,b,450,872],[a,b,20,442]);
  else P.push([a,b,1250,F.h],[a,b,20,1242]);
  return {F,a,b,P};
};
})(window.KD = window.KD || {});
