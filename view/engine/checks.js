/* 자동 검사 규칙. 업자 피드백으로 "이런 실수 잡아줘"가 오면 여기에 규칙을 추가한다.
 * 결과: [{ok:true|false, t:'설명'}] */
(function(KD){
KD.checks=function(job,st){
  const out=[], S=job.STD, D=KD.FIXED.door, runOf=id=>job.runs.find(r=>r.id===id);
  const right=job.runs.find(r=>r.kind==='right'), left=job.runs.find(r=>r.kind==='left');
  for(const r of job.runs){
    const d=r.len-r.baseSum, own=r.kind==='main'&&right&&right.ownsCorner?right:null;
    const dAllow=own?own.ctrD-KD.FIXED.overhang:0;
    const ls=r.ledgeShift||0, d2=r.kind==='left'?d-ls:d; // A벽 보조대만큼 꺾인 벽 하부가 짧음 (덕산 2026-12-02)
    if(r.baseSum&&ls){
      out.push(d2===0?{ok:true,t:`${r.id}벽 하부 ${r.baseSum-(r.startU||0)} + A면 보조대 ${ls} = 벽 ${r.len}`}:{ok:false,t:`${r.id}벽 하부 ${r.baseSum-(r.startU||0)} + A면 보조대 ${ls} = ${r.baseSum-(r.startU||0)+ls} / 벽 ${r.len} → ${d2>0?d2+' 남음':(-d2)+' 넘침'}`});
    } else if(r.baseSum){
      const cs=r.cornerStart||0, lb=cs?`${r.id}벽 하부 ${r.baseSum-cs} + ${r.kind==='far'?`${r.parent.id}벽 보조대`:r.kind==='main'&&left?`코너(${left.id}벽 깊이)`:'코너(A벽 깊이)'} ${cs} = ${r.baseSum}`:`${r.id}벽 하부 합계 ${r.baseSum}`, nl=r.kind==='main'&&right?right.ledge:0;
      /* ㅁ자 (2026-12-28): 이 벽 먼 끝의 D벽 코너장 자리, 왼쪽 벽은 A벽 코너장 자리만큼 비는 게 정상 */
      const fr=job.runs.find(q=>q.kind==='far'&&q.parent===r), frOk=fr&&fr.placed.some(p=>p.type==='corner'&&p.blind)&&Math.abs(d-fr.ctrD)<=60;
      const A0=job.runs[0], lOk=r.kind==='left'&&A0.placed.some(p=>p.layer==='base'&&p.type==='corner'&&p.blindSide==='L')&&Math.abs(d-A0.ctrD)<=60;
      if(d===0) out.push({ok:true,t:`${lb} = 벽 ${r.len}`});
      else if(nl&&d===nl&&r.placed.some(p=>p.layer==='base'&&p.type==='corner'&&p.blindSide==='R')) out.push({ok:true,t:`${lb} + ${right.id}벽 보조대 ${nl} = 벽 ${r.len}`});
      else if(d>0&&r.src.endR==='오픈'&&r.upperSum&&Math.abs(r.upperEnd-r.baseSum)<=1) out.push({ok:true,t:`${lb}, 상부 끝과 같음 · 오픈 쪽 ${d} 비움`});
      else if(frOk) out.push({ok:true,t:`${lb} + ${fr.id}벽 코너장 자리 ${d} = 벽 ${r.len}`});
      else if(lOk) out.push({ok:true,t:`${lb} + A벽 코너장 자리 ${d} = 벽 ${r.len}`});
      else if(own&&Math.abs(d-dAllow)<=60) out.push({ok:true,t:`${r.id}벽 하부 ${r.baseSum} + ${own.id}벽 코너장 자리 ${d} = 벽 ${r.len}`});
      else out.push({ok:false,t:`${lb} / 벽 ${r.len} → ${d>0?d+' 남음':(-d)+' 넘침'}`});
    }
    if(r.upperSum){
      const du=r.len-(r.upEndCut||0)-r.upperEnd; let allow=[]; const off=r.upStartU&&r.kind!=='main'?` (A면 상부 깊이 ${r.upStartU}부터)`:r.upEndCut?` (A면 상부 깊이 ${r.upEndCut} 빼고)`:'';
      if(r.kind==='main'){ if(right&&right.placed.some(p=>p.layer==='upper'&&p.u0<1)) allow=[S.upD+D,S.upD]; }
      if(du===0) out.push({ok:true,t:`${r.id}벽 상부장 끝 = 벽 끝 ${r.len}${off}`});
      else if(du>0&&allow.includes(du)) out.push({ok:true,t:`${r.id}벽 상부장 ${r.upperEnd} + 코너 겹침 ${du} = 벽 ${r.len}`});
      else if(du>0&&(t=>t.length&&Math.abs(Math.min(...t.map(p=>p.u0))-r.upperEnd)<=1&&Math.abs(Math.max(...t.map(p=>p.u1))-(r.len-(r.upEndCut||0)))<=1)(r.placed.filter(p=>p.layer==='tall'&&p.u0>=r.upperEnd-1))) out.push({ok:true,t:`${r.id}벽 상부장 ${r.upperEnd} + 키큰장 자리 ${du} = 벽 ${r.len}`}); /* 키큰장 위는 상부장 없음 (외간 2026-12-02) */
      else if(du>0&&r.src.endR==='오픈'&&r.baseSum&&Math.abs(r.upperEnd-r.baseSum)<=1) out.push({ok:true,t:`${r.id}벽 상부장 끝 ${r.upperEnd} = 하부 끝 · 오픈 쪽 ${du} 비움`});
      else out.push({ok:false,t:`${r.id}벽 상부장 끝 ${r.upperEnd} / 벽 ${r.len}${off} → ${du>0?du+' 남음':(-du)+' 넘침'}`});
    }
    for(const p of r.placed) if(p.type==='corner'&&p.blind) out.push({ok:true,t:`${r.id}벽 ${p.layer==='upper'?'상부 ':''}코너장 ${p.w} 중 ${p.blind}는 ${p.layer==='upper'?'옆 벽 상부장에 가려짐':(r.kind==='main'?'꺾인 벽':'A벽')+' 상판 밑'} (막힘), 문 ${p.w-p.blind}`});
  }
  for(const ck of job.fx.cooktops){ const r=runOf(ck.run), c=(ck.u0+ck.u1)/2;
    const hood=r.placed.find(p=>p.type==='hood'&&p.u0<=c&&p.u1>=c);
    out.push(hood?{ok:Math.abs((hood.u0+hood.u1)/2-c)<60,t:`${KD.HOOD_NAME[st.hood]}가 쿡탑 위에 있음`}:{ok:false,t:`${r.id}벽 쿡탑 위에 후드장이 없어요`});
  }
  const g=job.fx.gas;
  if(g){ const cks=job.fx.cooktops.filter(c=>c.run===g.run);
    if(!job.fx.cooktops.length) out.push({ok:false,t:'쿡탑장이 없어요 (가스 밸브는 있음)'});
    else if(!cks.length) out.push({ok:false,t:`가스(${g.run}벽)와 쿡탑이 다른 벽에 있어요`});
    else { const dist=Math.min(...cks.map(c=>g.u<c.u0?c.u0-g.u:g.u>c.u1?g.u-c.u1:0)); out.push({ok:dist<=600,t:`가스 밸브 ↔ 쿡탑 거리 ${dist}mm${dist<=600?' (호스 연결 가능)':' → 멀어요'}`}); }
    if(g.pipe){ const r=runOf(g.run), cab=r.placed.find(p=>p.layer==='upper'&&p.u0<=g.u&&p.u1>=g.u);
      if(cab) out.push({ok:cab.d<=210,t:`가스관이 지나는 상부장 ${cab.w} 깊이 D${cab.d}${cab.d<=210?'':' → 210 이하인지 확인'}`}); }
  }
  const w=job.fx.water;
  if(w){ const sk=job.fx.sinks.filter(s=>s.run===w.run);
    if(!job.fx.sinks.length) out.push({ok:false,t:'싱크장이 없어요'});
    else if(!sk.length) out.push({ok:false,t:`수도(${w.run}벽)와 싱크가 다른 벽에 있어요`});
    else { const dist=Math.min(...sk.map(s=>Math.abs(s.faucetU-w.u))); out.push({ok:dist<=600,t:`수도 ↔ 싱크볼 가운데 ${dist}mm`}); } }
  for(const s of job.fx.sinks){ const r=runOf(s.run), c=(s.hole.u0+s.hole.u1)/2; if(r.placed.some(p=>p.layer==='upper'&&p.u0<c&&p.u1>c)) out.push({ok:true,t:`싱크볼 위 상부장 있음`}); }
  for(const wn of job.fx.windows){ const r=runOf(wn.run), hit=r.placed.filter(p=>p.layer!=='base'&&p.u1>wn.u0&&p.u0<wn.u1);
    out.push(hit.length&&wn.z1>S.upZ0?{ok:false,t:`창문이 상부장/키큰장 ${hit.map(p=>p.w).join(', ')}과 겹쳐요`}:{ok:true,t:'창문과 상부장 겹침 없음'}); }
  for(const r of job.runs) for(const p of r.placed) if(p.fridge){ const top=KD.fridgeTop(S,p), ok=p.fridge.w<=p.w-20&&p.fridge.h<=top;
    out.push({ok,t:`${p.type==='kimchi'?'김치냉장고':'냉장고'} ${p.fridge.w}×${p.fridge.h} → 장 ${p.w}×${top}${ok?' 안에 들어감':' 에 안 들어가요'}`}); }
  for(const t of job.warnings) out.push({ok:false,t});
  return out;
};
})(window.KD = window.KD || {});
