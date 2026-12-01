/* 문짝 오더: 문이 '차지하는 칸'(도면 · 양식 치수) → '실제 문짝 크기'(제작 치수)
 *
 * ★ 공제 기준은 KD.DOOR_RULES 한 곳에만 있다. 양식 · 생성기 · 오더서가 같은 값을 쓴다.
 * 2026-11-30 업자 손계산(덕산117.1103 오더)으로 확정:
 *   문 폭 = (칸 − 10) ÷ 문 수 + 1   → 800 두 짝 = 396, 750 두 짝 = 371, 710 = 351, 950 = 471  (= 칸 ÷ 문 수 − 4)
 *   한 장짜리 앞판(서랍 · 후드 플랩 · 코너 문) = 칸 − 4               → 서랍 600 = 596, 코너 1190(막힘 600) = 586
 *   하부 문 높이 = 하부 칸(하부 − 상판 − 걸레받이) − 55 (찬넬)    → 665 − 55 = 610
 *   상부 문 높이 = 상부장 높이 + 45 (아래로 내림)                  → 750 + 45 = 795
 *   서랍 2단 = (610 − 서랍 사이 30) ÷ 2 = 290 · 슬림후드장 플랩 = 600 − 4 = 596
 *   상부 코너: 코너장 문 −10 더, 코너에 붙은 옆 벽 상부장 문 −5 더  → 800(막힘 320) = 466, 400 = 391
 * 계산 방식 자체가 다른 업자가 오면 moduleDoors의 가장자리 판정을 고친다. */
(function(KD){
KD.DOOR_RULES = {
  confirmed:true,
  note:'업자 손계산 기준 (덕산117.1103 오더, 2026-11-30)',
  side:2,                         // 장 끝 한쪽에서 빼는 값 (경첩 쪽 · 여는 쪽 같음)
  between:{door:4, drawer:30},    // 문↔문 사이 (양쪽 합) / 서랍↔서랍 · 서랍↔문 위아래 사이 (찬넬 홈)
  base:{top:55, bottom:0},        // 하부장: 상판 밑 찬넬 55 / 걸레받이 위
  upper:{top:0, bottom:-45},      // 상부장: 위 / 아래로 45 내림 (−45 = 칸보다 길어짐)
  tall:{top:0, bottom:0, unconfirmed:true}, // 키큰장: 아직 업자 기준 없음
  hood:{slot:600, top:2, bottom:2}, // 슬림후드장 플랩: 칸 높이 600 기준
  corner:{base:0, upper:10},      // 코너장 문: 막힌 쪽에서 더 빼는 값
  nearCorner:{base:0, upper:5},   // 코너장에 붙은 옆 벽 장의 문: 코너 쪽에서 더 빼는 값
  step:.5, maxDoorW:600
};
/* 양식에 문 높이를 적으면(기본 높이 칸의 상부장 · 하부장 문 높이) 그 값이 계산보다 우선 (2026-12-01, 외간1길: 업자는 보통 상부 795 · 하부 610).
 * 칸 − 문 높이를 공제로 바꿔 넣어서 서랍 나누기 등 나머지 계산은 그대로 쓴다 */
KD.rulesFor=function(STD){ const R=KD.DOOR_RULES; if(!STD||(!STD.baseDoorH&&!STD.upDoorH)) return R; const o={...R};
  if(STD.baseDoorH) o.base={top:(STD.baseZ1-STD.toe)-STD.baseDoorH,bottom:0,fixed:STD.baseDoorH};
  if(STD.upDoorH) o.upper={top:0,bottom:STD.upH-STD.upDoorH,fixed:STD.upDoorH};
  return o; };
/* 기준표 (화면 · 오더서 공통) */
KD.ruleLines=R=>[
  ['문 폭','(칸 − 10) ÷ 문 수 + 1'],['한 장 앞판 (서랍 · 플랩 · 코너 문)','칸 − 4'],
  ['하부 문 높이',`하부 칸 − ${R.base.top}`],['상부 문 높이',`상부장 높이 + ${-R.upper.bottom}`],
  ['서랍 사이',`${R.between.drawer}`],['상부 코너장 문 / 코너 옆 문',`−${R.corner.upper} / −${R.nearCorner.upper} 더`]];

const KIND={door:'문',drawer:'서랍',lift:'플랩',pull:'인출'}, LN={base:'하부',upper:'상부',tall:'키큰'};
const rnd=(x,s)=>Math.round(x/s)*s;
const fmt=KD.fmtmm=x=>{ const v=Math.round(x*10)/10; return Number.isInteger(v)?String(v):v.toFixed(1); };
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;');

/* 칸 높이 (양식 · 오더서): 왜 그 높이인지 보이게 */
KD.slotHeights=S=>({
  base:{h:S.baseZ1-S.toe, why:`하부장 ${S.baseH} − 상판 ${S.ctrT} − 걸레받이 ${S.toe}`},
  upper:{h:S.upH, why:`상부장 높이 ${S.upH}`},
  tall:{h:S.upZ1-S.toe, why:`천장 ${S.ceil} − 몰딩 ${S.mold} − 걸레받이 ${S.toe}`}
});

/* 모듈 하나의 앞판 목록 (위 → 아래, 왼쪽 → 오른쪽 순서. p.dw[i]가 이 순서의 직접 입력값).
 * p.cornerEdge = 'L'|'R' : 코너장에 붙은 쪽 (doorOrder가 넣는다) */
KD.moduleDoors=function(job,p,hood,R=KD.rulesFor(job.STD),raw=false){
  const all=KD.fronts(job,p,hood), ds=all.filter(f=>KIND[f.k]).sort((a,b)=>b.z1-a.z1||a.u0-b.u0), lay=R[p.layer]||R.base, near=(a,b)=>Math.abs(a-b)<1;
  const isHood=p.type==='hood';
  return ds.map((f,i)=>{
    const sameRow=g=>g!==f&&Math.min(f.z1,g.z1)-Math.max(f.z0,g.z0)>1;
    // 가로: 장 끝 2, 문 사이 2(합 4), 코너 막힘 쪽 / 코너 옆 쪽 추가
    const edge=s=>{ if(ds.some(g=>sameRow(g)&&near(s==='L'?g.u1:g.u0,s==='L'?f.u0:f.u1))) return {v:R.between.door/2,why:'사이'};
      const blindHere=all.some(g=>g.k==='blind'&&near(s==='L'?g.u1:g.u0,s==='L'?f.u0:f.u1));
      if(blindHere) return {v:R.side+(R.corner[p.layer]||0),why:'코너 막힘'};
      if(p.cornerEdge===s) return {v:R.side+(R.nearCorner[p.layer]||0),why:'코너 옆'};
      return {v:R.side,why:'끝'}; };
    const L=edge('L'), Rt=edge('R'), ow=f.u1-f.u0, W=rnd(ow-L.v-Rt.v,R.step);
    // 세로: 같은 세로줄(겹치는 앞판)을 한 묶음으로 보고, 칸 높이 − 위 − 아래 − 사이 를 비율로 나눈다
    let H, hWhy, oh=f.z1-f.z0;
    if(isHood&&f.k==='lift'){ oh=R.hood.slot; H=rnd(oh-R.hood.top-R.hood.bottom,R.step); hWhy=`후드장 칸 ${oh} − ${R.hood.top} − ${R.hood.bottom}`; }
    else { const col=ds.filter(g=>Math.min(f.u1,g.u1)-Math.max(f.u0,g.u0)>1), top=Math.max(...col.map(g=>g.z1)), bot=Math.min(...col.map(g=>g.z0)), tot=top-bot;
      const avail=tot-lay.top-lay.bottom-(col.length-1)*R.between.drawer, allDr=col.every(g=>g.k==='drawer'), rat=allDr&&KD.DRAWER_RATIO[col.length], pos=[...col].sort((a,b)=>b.z1-a.z1).indexOf(f);
      const share=rat?rat[pos]/rat.reduce((a,b)=>a+b,0):(f.z1-f.z0)/tot;
      H=rnd(avail*share,R.step);
      const base=lay.fixed?`양식 문 높이 ${fmt(lay.fixed)}${col.length>1?` − 사이 ${R.between.drawer}×${col.length-1}`:''}`:`칸 ${fmt(tot)}${lay.top?` − 위 ${fmt(lay.top)}`:''}${lay.bottom?(lay.bottom<0?` + 아래 ${fmt(-lay.bottom)}`:` − 아래 ${fmt(lay.bottom)}`):''}${col.length>1?` − 사이 ${R.between.drawer}×${col.length-1}`:''}`;
      hWhy=col.length>1?`(${base}) × ${Math.round(share*100)}%`:base; oh=tot/col.length; }
    const wWhy=`칸 ${fmt(ow)} − ${fmt(L.v)}(${L.why}) − ${fmt(Rt.v)}(${Rt.why})`;
    const d={f,i,kind:KIND[f.k],ow,oh,L,R:Rt,W,H,wWhy,hWhy,auto:{W,H},
      hinge:f.k==='door'?((f.hinge||'L')==='R'?'우':'좌'):f.k==='lift'?'위로':'-'};
    // 고친 문 크기 (양식 · 생성기 · 고객 보기의 문짝 오더에서 고침). 3D · 도면은 처음 적은 장 크기 그대로. raw = 고치기 전 오더
    const o=!raw&&Array.isArray(p.dw)&&p.dw[i]; const oW=o&&parseFloat(o.W), oH=o&&parseFloat(o.H);
    if(oW>0&&oW!==W){ d.W=oW; d.edited=true; } if(oH>0&&oH!==H){ d.H=oH; d.edited=true; }
    return d;
  });
};
KD.calcW=d=>`${d.wWhy} = ${fmt(d.auto.W)}${d.edited&&d.W!==d.auto.W?` → 직접 ${fmt(d.W)}`:''}`;
KD.calcH=d=>`${d.hWhy} = ${fmt(d.auto.H)}${d.edited&&d.H!==d.auto.H?` → 직접 ${fmt(d.H)}`:''}`;

/* 코너에 붙은 장 표시: 다른 벽 상부(하부) 코너장이 막고 있는 쪽 */
function markCorners(job){
  const runs=job.runs, A=runs[0], right=runs.find(r=>r.kind==='right'), left=runs.find(r=>r.kind==='left');
  for(const r of runs) for(const p of r.placed) delete p.cornerEdge;
  for(const layer of ['upper','base']){
    const L=r=>r.placed.filter(p=>p.layer===layer).sort((a,b)=>a.u0-b.u0);
    const blindAt=(r,end)=>{ const l=L(r), p=end==='start'?l[0]:l[l.length-1]; return p&&p.type==='corner'&&p.blind&&(end==='start'?p.u0<1:p.u1>r.len-1); };
    if(right){ const a=L(A), b=L(right);
      if(blindAt(right,'start')&&a.length) a[a.length-1].cornerEdge='R';        // B가 코너 → A 끝 장
      else if(blindAt(A,'end')&&b.length) b[0].cornerEdge='L'; }                 // A가 코너 → B 첫 장
    if(left){ const a=L(A), c=L(left);
      if(blindAt(left,'end')&&a.length) a[0].cornerEdge='L';
      else if(blindAt(A,'start')&&c.length) c[c.length-1].cornerEdge='R'; }
  }
}

/* 현장 전체 오더. 번호는 면마다 A-1, A-2 … (상부 → 키큰 → 하부, 왼쪽부터) */
KD.doorOrder=function(job,st,opt={}){
  const R=KD.rulesFor(job.STD), ORD={upper:0,tall:1,base:2}, rows=[], walls=[], warnings=[];
  const fin=l=>KD.FIN[l==='base'?st.low:st.up].name;
  markCorners(job);
  for(const r of job.runs){
    const list=r.placed.filter(p=>p.type!=='gap').sort((a,b)=>ORD[a.layer]-ORD[b.layer]||a.u0-b.u0), wr=[];
    for(const p of list){
      const ds=KD.moduleDoors(job,p,st.hood,R,!!opt.raw);
      for(const d of [...ds].sort((a,b)=>a.f.u0-b.f.u0||b.f.z1-a.f.z1)){
        wr.push({...d,no:`${r.id}-${wr.length+1}`,run:r.id,layer:p.layer,where:`${LN[p.layer]} ${p.idx||'-'}번`,mod:`${p.label.replace(/ \(.*\)/,'')} ${p.w}`,
          finish:fin(p.layer),p,note:[p.d!==p.defD?'D'+p.d:'',p.type==='corner'&&p.blind?`막힘 ${p.blind}`:'',d.edited?`고침 (처음 ${fmt(d.auto.W)} × ${fmt(d.auto.H)})`:''].filter(Boolean).join(' · ')}); }
    }
    for(const d of wr){
      if(d.kind==='문'&&d.W>R.maxDoorW) warnings.push(`${d.no} 문 한 짝 폭 ${fmt(d.W)} — ${R.maxDoorW} 넘음 (처짐 · 2짝 검토)`);
      if(d.W<=50||d.H<=50) warnings.push(`${d.no} 크기가 너무 작아요 (${fmt(d.W)} × ${fmt(d.H)})`);
      if(d.layer==='tall'&&R.tall.unconfirmed) warnings.push(`${d.no} 키큰장 문 — 키큰장 공제 기준은 아직 업자 확인 전이에요`); }
    if(r.baseSum!==r.len&&!(r.kind==='main'&&job.runs.some(x=>x.ownsCorner))) warnings.push(`${r.id}면 하부 칸 합계 ${r.baseSum} / 벽 ${r.len} (${r.len-r.baseSum>0?r.len-r.baseSum+' 남음':(r.baseSum-r.len)+' 넘침'})`);
    walls.push({run:r,rows:wr}); rows.push(...wr);
  }
  const edited=rows.filter(d=>d.edited);
  if(edited.length) warnings.unshift(`고친 문 ${edited.length}개 (${edited.map(d=>d.no).join(', ')}): 3D · 도면은 처음 적은 장 크기 그대로, 문짝만 고친 크기로 짜요`);
  for(const x of (job.issues||[]).filter(x=>x.lvl==='must').reverse()) warnings.unshift(`양식 미입력: ${x.msg} → ${x.fix}`);
  if(!R.confirmed) warnings.unshift('공제 기준이 임시값이에요. 업자 기준을 받아 확정하기 전에는 제작하지 마세요.');
  const g={}; for(const x of rows){ const k=[x.finish,x.kind,x.W,x.H].join('|'); (g[k]=g[k]||{finish:x.finish,kind:x.kind,W:x.W,H:x.H,qty:0,nos:[]}); g[k].qty++; g[k].nos.push(x.no); }
  const groups=Object.values(g).sort((a,b)=>a.finish.localeCompare(b.finish)||b.H-a.H||b.W-a.W);
  const count=k=>rows.filter(x=>x.kind===k).length;
  return {rows,walls,groups,warnings,edited,rules:R,totals:{문:count('문'),서랍:count('서랍'),플랩:count('플랩'),인출:count('인출')}};
};

/* 엑셀(CSV) */
KD.orderCSV=function(job,o,sign){
  const q=v=>`"${String(v??'').replace(/"/g,'""')}"`, L=[];
  L.push(['문짝 오더',job.meta.site,job.meta.company,`확인자 ${sign.name||'-'}`,sign.date||'',o.rules.note].map(q).join(','));
  L.push(['번호','위치','모듈','종류','실제 가로','실제 세로','경첩','색상','가로 계산','세로 계산','비고'].map(q).join(','));
  for(const x of o.rows) L.push([x.no,`${x.run}면 ${x.where}`,x.mod,x.kind,fmt(x.W),fmt(x.H),x.hinge,x.finish,KD.calcW(x),KD.calcH(x),x.note].map(q).join(','));
  L.push(''); L.push(['제작 목록 (같은 치수 묶음)'].map(q).join(','));
  L.push(['색상','종류','실제 가로','실제 세로','수량','번호'].map(q).join(','));
  for(const g of o.groups) L.push([g.finish,g.kind,fmt(g.W),fmt(g.H),g.qty,g.nos.join(' ')].map(q).join(','));
  return '\ufeff'+L.join('\r\n');
};

/* 오더서 (A4 세로 SVG, 1mm = 10단위). 1쪽에 끝낸다: 위 절반 = 면마다 칸 치수 + 문 번호, 아래 절반 = 번호별 문 크기 + 제작 합계.
 * opt.detail = true면 면마다 계산 근거 쪽을 덧붙인다. sign = {name, date} */
KD.orderPages=function(job,st,o,sign={},opt={}){
  const PW=2100, PH=2970, M=80, F="font-family:'Malgun Gothic','Apple SD Gothic Neo','IBM Plex Sans KR',sans-serif", INK='#1b2427', MUT='#5a676c', RED='#b3261e', BLUE='#1d5c74', EDIT='#c2410c';
  const S=job.STD, R=o.rules, pages=[];
  const t=(x,y,s,o2={})=>`<text x="${x}" y="${y}" style="${F};font-size:${o2.size||26}px;font-weight:${o2.w||400};fill:${o2.c||INK}" ${o2.a?`text-anchor="${o2.a}"`:''}>${esc(s)}</text>`;
  const finUp=KD.FIN[st.up].name, finLow=KD.FIN[st.low].name;
  const head=title=>t(M,M+56,title,{size:54,w:700})+t(PW-M,M+30,`${job.meta.site} · ${job.meta.company||'-'}`,{size:28,a:'end',w:600})
    +t(PW-M,M+68,`상부 ${finUp} · 하부 ${finLow} · 손잡이 ${KD.HANDLE_NAME[st.handle||'channel']}`,{size:24,a:'end',c:MUT})
    +`<line x1="${M}" y1="${M+92}" x2="${PW-M}" y2="${M+92}" stroke="${INK}" stroke-width="3"/>`;
  const foot=()=>`<line x1="${M}" y1="${PH-130}" x2="${PW-M}" y2="${PH-130}" stroke="#c9d0d2" stroke-width="2"/>`
    +t(M,PH-85,`확인자: ${sign.name||'________________'}     확인일: ${sign.date||'____________'}`,{size:30,w:600})
    +(()=>{ const c=KD.orderConfirm(job,opt.live||o); return c.ok?t(PW-M,PH-85,`업체 확인 ✓ ${c.by} · ${c.at} (확인 번호 ${c.sig})`,{size:26,w:700,c:'#2e7a4b',a:'end'}):t(PW-M,PH-85,c.by?'업체 확인 뒤 크기가 바뀜 · 다시 확인 필요':'업체 확인 전',{size:26,w:700,c:RED,a:'end'}); })()
    +t(M,PH-45,`기준: ${R.note} · 장 크기와 실제 문 크기는 다릅니다. 번호와 크기를 대조해 주세요.`,{size:21,c:MUT})
    +t(PW-M,PH-45,`엔진 v${KD.VERSION} · ${pages.length+1}쪽`,{size:21,c:MUT,a:'end'});
  const page=body=>pages.push(`<svg viewBox="0 0 ${PW} ${PH}" xmlns="http://www.w3.org/2000/svg"><rect width="${PW}" height="${PH}" fill="#fff"/>${body}${foot()}</svg>`);

  /* 위 절반: 면 그림 */
  const walls=o.walls.filter(w=>w.rows.length), topY=M+130, topH=1330, gapY=40, each=(topH-gapY*(walls.length-1))/Math.max(1,walls.length);
  let s=head(opt.title||'문짝 오더');
  walls.forEach(({run:r,rows},wi)=>{
    const y0=topY+wi*(each+gapY), GAP=180, cut=Math.max(0,S.upZ0-S.baseH-GAP), Z=z=>z<=S.baseH?z:z>=S.upZ0?z-cut:S.baseH+(z-S.baseH)*GAP/(S.upZ0-S.baseH), zTop=Z(S.upZ1), zH=zTop+40;
    const sc=Math.min((PW-2*M-160)/r.len,(each-170)/zH), ox=M+80+((PW-2*M-160)-r.len*sc)/2, base=y0+each-90;
    const X=u=>ox+u*sc, Y=z=>base-Z(z)*sc;
    s+=t(M,y0+26,`${r.name}`,{size:34,w:700})+t(M+110,y0+26,`${r.desc} · 벽 ${r.len}`,{size:24,c:MUT});
    s+=`<line x1="${X(0)-14}" y1="${Y(0)}" x2="${X(r.len)+14}" y2="${Y(0)}" stroke="${INK}" stroke-width="3"/>`;
    for(const p of r.placed) if(p.type!=='gap'){ const [z0,z1]=p.layer==='upper'?[S.upZ0,S.upZ1]:p.layer==='tall'?[0,S.upZ1]:[0,S.baseH];
      s+=`<rect x="${X(p.u0)}" y="${Y(z1)}" width="${p.w*sc}" height="${(z1-z0)*sc}" fill="${p.type==='corner'?'#eceae4':'none'}" stroke="#aeb6b9" stroke-width="1.5"/>`; }
    for(const d of rows){ const f=d.f, x0=X(f.u0)+2, x1=X(f.u1)-2, y1=Y(d.f.z0)-2, y0b=Y(d.f.z1)+2, w=x1-x0, h=y1-y0b;
      s+=`<g data-no="${d.no}" style="cursor:pointer"><rect x="${x0}" y="${y0b}" width="${w}" height="${h}" fill="${d.edited?'#fde7d6':d.layer==='base'?'#e6eaeb':'#f4f4f1'}" stroke="${d.edited?EDIT:INK}" stroke-width="2"/>`;
      if(d.kind==='문'){ const hx=d.hinge==='우'?x1:x0, tx=d.hinge==='우'?x0:x1; s+=`<path d="M${tx} ${y0b+3}L${hx} ${y0b+h/2}L${tx} ${y1-3}" fill="none" stroke="#9aa3a7" stroke-width="1.2" stroke-dasharray="5 4"/>`; }
      const fs=Math.max(15,Math.min(28,w/3.4,h/2.4)); s+=t(x0+w/2,y0b+h/2+fs*.36,d.no,{size:fs,w:700,a:'middle',c:d.edited?EDIT:INK})+'</g>'; }
    // 칸 치수: 위 = 상부, 아래 = 하부 · 키큰
    const chain=(us,y,above)=>{ let c=`<line x1="${X(us[0])}" y1="${y}" x2="${X(us[us.length-1])}" y2="${y}" stroke="${BLUE}" stroke-width="1.5"/>`;
      us.forEach(u=>c+=`<line x1="${X(u)}" y1="${y-8}" x2="${X(u)}" y2="${y+8}" stroke="${BLUE}" stroke-width="2"/>`);
      for(let i=1;i<us.length;i++){ const w=us[i]-us[i-1]; if(w>0) c+=t((X(us[i])+X(us[i-1]))/2,above?y-8:y+24,String(w),{size:w*sc<44?15:20,a:'middle',c:BLUE}); } return c; };
    const ups=[...new Set(r.placed.filter(p=>p.layer!=='base').flatMap(p=>[p.u0,p.u1]))].sort((a,b)=>a-b);
    const bas=[...new Set(r.placed.filter(p=>p.layer!=='upper').flatMap(p=>[p.u0,p.u1]))].sort((a,b)=>a-b);
    if(ups.length>1) s+=chain(ups,Y(S.upZ1)-14,true);
    if(bas.length>1) s+=chain(bas,Y(0)+22,false);
  });
  s+=`<line x1="${M}" y1="${topY+topH+18}" x2="${PW-M}" y2="${topY+topH+18}" stroke="#c9d0d2" stroke-width="2" stroke-dasharray="10 8"/>`;

  /* 아래 절반: 왼쪽 = 번호별 크기, 오른쪽 = 제작 합계 (업자 손계산처럼 '371 × 795 − 6') */
  const by0=topY+topH+60, byMax=PH-150, colW=(PW-2*M-60)/2;
  const rowsAll=o.rows; let y=by0+20;
  s+=t(M,y,'번호별 문 크기 (가로 × 세로)',{size:30,w:700}); y+=16;
  const lh=34, perCol=Math.floor((byMax-y-10)/lh); const twoCols=rowsAll.length>perCol;
  const listW=twoCols?colW:colW, cols2=twoCols?[rowsAll.slice(0,perCol),rowsAll.slice(perCol,perCol*2)]:[rowsAll];
  const overflow=rowsAll.slice(perCol*(twoCols?2:1));
  // 번호 목록이 길면 왼쪽 두 줄을 다 쓰고 합계를 다음 쪽으로
  cols2.forEach((list,ci)=>{ let yy=y+lh; const x=M+ci*(colW+60)*(twoCols?1:0);
    for(const d of list){ s+=`<g data-no="${d.no}" style="cursor:pointer"><rect x="${x-6}" y="${yy-lh+8}" width="${colW}" height="${lh}" fill="transparent"/>`
      +t(x,yy,d.no,{size:24,w:700,c:d.edited?EDIT:INK})+t(x+110,yy,`${fmt(d.W)} × ${fmt(d.H)}`,{size:26,w:700,c:d.edited?EDIT:INK})
      +(d.edited?t(x+360,yy,`고침 · 처음 ${fmt(d.auto.W)}×${fmt(d.auto.H)}`,{size:21,c:EDIT})
        :t(x+360,yy,`${LN[d.layer]} ${d.kind}${d.kind==='문'?' '+d.hinge:''}${d.p&&d.p.type==='corner'?' · 코너':''}`,{size:21,c:MUT}))+'</g>'; yy+=lh; } });
  const sumX=twoCols?null:M+colW+60;
  const sumBlock=(x,yy)=>{ let b=t(x,yy,'제작 합계',{size:30,w:700}); yy+=46;
    for(const g of o.groups){ b+=t(x,yy,`${fmt(g.W)} × ${fmt(g.H)}`,{size:30,w:700})+t(x+320,yy,`− ${g.qty}`,{size:30,w:700,c:BLUE})+t(x+420,yy,`${g.kind} · ${g.finish}`,{size:21,c:MUT}); yy+=44; }
    yy+=10; b+=t(x,yy,`문 ${o.totals.문} · 서랍 ${o.totals.서랍} · 플랩 ${o.totals.플랩}${o.totals.인출?' · 인출 '+o.totals.인출:''}`,{size:22,c:MUT}); yy+=40;
    const warn=o.warnings.filter(w=>!/양식 미입력/.test(w)).slice(0,5);
    for(const w of warn){ b+=t(x,yy,'• '+w.slice(0,52),{size:20,c:/고친/.test(w)?EDIT:RED}); yy+=30; }
    return b; };
  if(sumX) s+=sumBlock(sumX,by0+20);
  page(s);
  if(!sumX||overflow.length){ let s2=head('문짝 오더 (계속)'), yy=M+170;
    for(const d of overflow){ s2+=t(M,yy,d.no,{size:24,w:700})+t(M+110,yy,`${fmt(d.W)} × ${fmt(d.H)}`,{size:26,w:700})+t(M+360,yy,`${LN[d.layer]} ${d.kind}`,{size:21,c:MUT}); yy+=lh; }
    s2+=sumBlock(overflow.length?M+colW+60:M,M+170); page(s2); }

  /* 계산 근거 (선택) */
  if(opt.detail) for(const {run:r,rows} of walls){ let s3=head(`${r.name} 계산 근거`), yy=M+170;
    for(const d of rows){ if(yy>PH-200){ page(s3); s3=head(`${r.name} 계산 근거 (계속)`); yy=M+170; }
      s3+=t(M,yy,`${d.no}  ${d.where} ${d.mod}`,{size:24,w:700})+t(M+620,yy,`가로 ${KD.calcW(d)}`,{size:21})+t(M+620,yy+28,`세로 ${KD.calcH(d)}`,{size:21,c:MUT}); yy+=68; }
    page(s3); }
  return pages;
};

/* 고친 문 크기 저장: 양식 데이터(S) 모듈의 dw[i] = {W,H}. 처음 계산과 같으면 지운다 */
KD.findModule=(S,d)=>{ const w=S&&S.walls&&S.walls.find(x=>x.id===d.run); const l=w&&(d.layer==='upper'?w.upper:w.base); return l&&l[d.p.idx-1]; };
KD.setDoorEdit=function(S,d,ax,val){ const m=KD.findModule(S,d); if(!m) return false; const v=parseFloat(val);
  const dw=Array.isArray(m.dw)?m.dw.slice():[]; while(dw.length<=d.i) dw.push(null);
  const cur={...(dw[d.i]||{})}; if(v>0&&Math.abs(v-d.auto[ax])>.01) cur[ax]=String(v); else delete cur[ax];
  dw[d.i]=(cur.W||cur.H)?cur:null; while(dw.length&&!dw[dw.length-1]) dw.pop();
  if(dw.length) m.dw=dw; else delete m.dw; if(dw.length) d.p.dw=dw; else delete d.p.dw; return true; };
KD.clearDoorEdits=function(S,job){ for(const w of (S&&S.walls)||[]) for(const m of [...(w.base||[]),...(w.upper||[])]) delete m.dw; for(const r of job.runs) for(const p of r.placed) delete p.dw; };

/* 업체 확인: 고객 링크의 문짝 오더 탭에서 업체가 이름을 적고 "이 오더로 확인"을 누르면 S.orderOK = {by, at, sig}.
 * sig = 제작 합계(크기 · 수량 · 종류 · 색)로 만든 6자리 확인 번호. 확인 뒤 하나라도 바뀌면 번호가 달라져 '다시 확인 필요'가 된다 */
KD.orderSig=o=>{ let h=2166136261; const s=o.groups.map(g=>[g.W,g.H,g.qty,g.kind,g.finish].join('x')).join('|');
  for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619)>>>0; } return h.toString(36).padStart(7,'0').slice(-6); };
KD.orderConfirm=(job,o)=>{ const c=job&&job.src&&job.src.orderOK; if(!c||!c.sig) return {ok:false}; return {...c,ok:c.sig===KD.orderSig(o)}; };
const nowStr=()=>{ const d=new Date(), p=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };

/* 문짝 오더 화면 (생성기 · 고객 보기 공용)
 * ① 입력한 대로 = 양식에 적은 장 크기로 자동 계산한 오더 (고칠 수 없음)
 * ② 고친 오더 = 문을 눌러 크기를 바꾼 오더. 3D · 도면은 그대로.
 * o = {job, st, S, sign, onChange()} → {render()} */
KD.orderUI=function(el,o){
  // o.api: 붙박이장처럼 다른 장을 쓸 때 계산 함수 묶음 {order, pages, set, clear}. 없으면 주방
  const A=o.api||{order:KD.doorOrder,pages:KD.orderPages,set:KD.setDoorEdit,clear:KD.clearDoorEdits};
  if(!document.getElementById('kd-oui-css')){ const c=document.createElement('style'); c.id='kd-oui-css'; c.textContent=`
.oui{display:grid;gap:10px;color:var(--ink,#1b2427)}
.oui-help{background:var(--panel,#fff);border:1px solid var(--line,#d0d7d9);border-radius:6px;padding:10px 12px;font-size:13.5px;line-height:1.55}
.oui-help b{color:var(--accent,#1d5c74)}
.oui-seg{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--line,#d0d7d9);border-radius:6px;overflow:hidden}
.oui-seg button{appearance:none;border:0;background:var(--panel,#fff);color:var(--muted,#5a676c);font:600 14px inherit;padding:11px 6px;cursor:pointer;line-height:1.3}
.oui-seg button small{display:block;font-weight:400;font-size:11.5px}
.oui-seg button[aria-selected="true"]{background:var(--accent,#1d5c74);color:var(--accent-ink,#fff)}
.oui-tip{font-size:13px;color:var(--muted,#5a676c);display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.oui-tip.ed{color:#9a3412;font-weight:600}
.oui-tip button,.oui-ed button{appearance:none;border:1px solid var(--line,#d0d7d9);background:var(--panel,#fff);color:var(--ink,#1b2427);border-radius:5px;font:500 13px inherit;padding:6px 10px;cursor:pointer;min-height:36px}
.oui-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}
.oui-wl{grid-column:1/-1;font-weight:700;font-size:14px;margin-top:4px}
.oui-list button{appearance:none;text-align:left;border:1px solid var(--line,#d0d7d9);background:var(--panel,#fff);color:var(--ink,#1b2427);border-radius:6px;padding:7px 9px;font:15px inherit;cursor:pointer;min-height:44px}
.oui-list button b{margin-right:4px}.oui-list button small{display:block;font-size:11.5px;color:var(--muted,#5a676c)}
.oui-list button.ed{border-color:#c2410c;background:#fde7d6;color:#7a2e0b}.oui-list button.ed small{color:#9a3412}
.oui-page svg{width:100%;height:auto;display:block;box-shadow:0 1px 4px rgba(0,0,0,.18);background:#fff}
.oui-page.can [data-no]:hover rect{stroke:#c2410c}
.oui-ed{position:fixed;left:50%;bottom:0;transform:translateX(-50%);width:min(520px,100%);z-index:50;background:var(--panel,#fff);border:1px solid var(--line,#d0d7d9);border-radius:12px 12px 0 0;box-shadow:0 -6px 24px rgba(0,0,0,.18);padding:14px 16px calc(14px + env(safe-area-inset-bottom));display:grid;gap:10px}
.oui-ed h3{margin:0;font-size:16px}.oui-ed h3 small{font-weight:400;color:var(--muted,#5a676c);font-size:13px}
.oui-ed .row{display:flex;gap:8px;align-items:end;flex-wrap:wrap;font-size:13px}
.oui-ed label{display:grid;gap:3px;color:var(--muted,#5a676c)}
.oui-ed input{width:96px;min-height:44px;font:600 18px inherit;border:1px solid var(--line,#d0d7d9);border-radius:6px;padding:0 10px;background:var(--field,#f6f8f8);color:var(--ink,#1b2427)}
.oui-ed .was{font-size:13px;color:var(--muted,#5a676c)}
.oui-ed .acts{display:flex;gap:8px;justify-content:flex-end}
.oui-ed .ok{background:var(--accent,#1d5c74);color:var(--accent-ink,#fff);border-color:transparent}
.oui-okd{background:#e3f1e8;color:#1f5c37;border:1px solid #9ccdb0;border-radius:6px;padding:10px 12px;font-size:14px}
.oui-cf{border:2px solid #c2410c;border-radius:8px;padding:12px;display:grid;gap:8px;font-size:14px;background:var(--panel,#fff)}
.oui-cf .ck{display:flex;gap:8px;align-items:flex-start}.oui-cf .ck input{width:20px;height:20px;flex:none;margin:0}
.oui-cf label{display:grid;gap:3px;color:var(--muted,#5a676c);font-size:13px}.oui-cf .ck{color:var(--ink,#1b2427);font-size:14px}
.oui-cf input[type=text]{min-height:44px;border:1px solid var(--line,#d0d7d9);border-radius:6px;padding:0 10px;font:16px inherit;background:var(--field,#f6f8f8);color:var(--ink,#1b2427)}
.oui-cf button{appearance:none;border:0;border-radius:6px;min-height:46px;font:700 15px inherit;background:#c2410c;color:#fff;cursor:pointer}.oui-cf button:disabled{opacity:.45;cursor:not-allowed}`; document.head.appendChild(c); }
  let mode='raw', sel=null;
  const fm=KD.fmtmm;
  el.innerHTML=`<div class="oui">
    <div class="oui-help">3D와 도면은 <b>양식에 적은 장 크기</b>대로 그려요. 문짝 크기는 그 장 크기에서 자동으로 계산했어요(①).<br>
      현장에서 <b>문 크기만</b> 조금 바꿔야 하면 ② <b>고친 오더</b>에서 문을 눌러 숫자를 바꾸세요. 3D는 그대로이고 문짝 오더만 바뀌어요.</div>
    <div class="oui-seg" role="tablist"></div><div class="oui-tip"></div><div class="oui-ok"></div><div class="oui-list"></div><div class="oui-page"></div><div class="oui-edw"></div></div>`;
  const q=s=>el.querySelector(s);
  const paint=()=>{ const {job,st}=o, cur=A.order(job,st), n=cur.edited.length, ord=mode==='raw'?A.order(job,st,{raw:true}):cur;
    q('.oui-seg').innerHTML=`<button type="button" role="tab" data-m="raw" aria-selected="${mode==='raw'}">① 입력한 대로<small>양식 크기로 자동 계산</small></button>`
      +`<button type="button" role="tab" data-m="edit" aria-selected="${mode==='edit'}">② 고친 오더${n?` · ${n}개`:''}<small>문을 눌러 크기 바꾸기</small></button>`;
    const tip=q('.oui-tip'); tip.className='oui-tip'+(mode==='edit'&&n?' ed':'');
    tip.innerHTML=mode==='raw'?(n?`고친 문이 ${n}개 있어요. ②에서 확인하세요.`:'문 크기를 바꾸려면 ② 고친 오더를 누르세요.')
      :n?`주황색 = 고친 문 (${cur.edited.map(d=>d.no).join(', ')}) <button type="button" data-clear>모두 입력한 대로</button>`:'고칠 문을 누르세요 (아래 번호나 그림).';
    q('.oui-list').innerHTML=ord.walls.filter(w=>w.rows.length).map(w=>`<div class="oui-wl">${w.title||w.run.id+'면'}</div>`+w.rows.map(d=>`<button type="button" data-no="${d.no}" class="${d.edited?'ed':''}"><b>${d.no}</b> ${fm(d.W)} × ${fm(d.H)}<small>${d.layer?LN[d.layer]:d.where} ${d.kind}${d.edited?` · 처음 ${fm(d.auto.W)}×${fm(d.auto.H)}`:''}</small></button>`).join('')).join('');
    q('.oui-page').className='oui-page'+(mode==='edit'?' can':'');
    q('.oui-page').innerHTML=A.pages(o.job,o.st,ord,o.sign||{},{title:mode==='raw'?'문짝 오더 (입력한 대로)':'문짝 오더',live:cur})[0];
    const c=KD.orderConfirm(o.job,cur);
    q('.oui-ok').innerHTML=c.ok?`<div class="oui-okd">✓ <b>${esc(c.by)}</b> 님이 ${esc(c.at)}에 이 오더를 확인했어요 · 확인 번호 <b>${c.sig}</b></div>`
      :o.allowConfirm?`<div class="oui-cf"><b>${c.by?'확인한 뒤 문 크기가 바뀌었어요. 다시 확인해 주세요.':'이 오더로 문짝을 짜도 되는지 확인해 주세요. 확인 전에는 제작하지 않아요.'}</b>
        <label class="ck"><input type="checkbox" data-ok1><span>② 고친 오더의 <b>번호별 크기와 수량</b>을 다 봤어요${n?` (고친 문 ${n}개 포함)`:''}</span></label>
        <label>확인한 사람<input type="text" data-okby value="${esc((o.S&&o.S.person)||'')}" placeholder="이름" autocomplete="name"></label>
        <button type="button" data-okgo disabled>이 오더로 확인</button></div>`
      :`<div class="oui-tip ed">${c.by?'업체가 확인한 뒤 크기가 바뀌었어요 (다시 확인 필요)':'업체 확인 전이에요. 고객 링크의 문짝 오더 탭에서 업체가 확인하면 여기에 표시돼요.'}</div>`;
    return cur; };
  const okReady=()=>{ const b=q('[data-okgo]'); if(b) b.disabled=!(q('[data-ok1]').checked&&q('[data-okby]').value.trim()); };
  const editor=()=>{ const w=q('.oui-edw'); if(!sel||mode!=='edit'){ w.innerHTML=''; return; }
    const d=A.order(o.job,o.st).rows.find(x=>x.no===sel); if(!d){ w.innerHTML=''; return; }
    w.innerHTML=`<div class="oui-ed" role="dialog" aria-label="${d.no} 문 크기 바꾸기"><h3>${d.no} <small>${esc(d.where)} ${d.kind} · 장 ${fm(d.ow)} 자리</small></h3>
      <div class="was">① 입력한 대로: <b>${fm(d.auto.W)} × ${fm(d.auto.H)}</b></div>
      <div class="row"><label>실제로 짤 가로<input type="text" inputmode="decimal" data-ax="W" value="${fm(d.W)}"></label><span style="padding-bottom:12px">×</span><label>세로<input type="text" inputmode="decimal" data-ax="H" value="${fm(d.H)}"></label></div>
      <div class="acts"><button type="button" data-undo>입력한 대로 되돌리기</button><button type="button" class="ok" data-close>완료</button></div></div>`; };
  const changed=()=>{ paint(); o.onChange&&o.onChange(); };
  el.addEventListener('click',e=>{ const b=e.target.closest('button,[data-no]'); if(!b) return;
    if(b.hasAttribute('data-okgo')){ const by=q('[data-okby]').value.trim(); if(!by||!q('[data-ok1]').checked) return;
      o.S.orderOK={by,at:nowStr(),sig:KD.orderSig(A.order(o.job,o.st))}; mode='edit'; sel=null; changed(); editor(); return; }
    if(b.dataset.m){ mode=b.dataset.m; sel=null; paint(); editor(); return; }
    if(b.hasAttribute('data-clear')){ A.clear(o.S,o.job); sel=null; changed(); editor(); return; }
    if(b.hasAttribute('data-close')){ sel=null; editor(); return; }
    if(b.hasAttribute('data-undo')){ const d=A.order(o.job,o.st).rows.find(x=>x.no===sel); if(d){ A.set(o.S,d,'W',''); A.set(o.S,d,'H',''); } changed(); editor(); return; }
    if(b.dataset.no){ if(mode!=='edit'){ mode='edit'; paint(); } sel=b.dataset.no; editor(); const i=q('.oui-ed input'); if(i){ i.focus(); i.select(); } } });
  el.addEventListener('change',e=>{ if(e.target.hasAttribute&&e.target.hasAttribute('data-ok1')) okReady(); });
  el.addEventListener('input',e=>{ if(e.target.hasAttribute&&e.target.hasAttribute('data-okby')){ okReady(); return; }
    const ax=e.target.dataset&&e.target.dataset.ax; if(!ax||!sel) return;
    const d=A.order(o.job,o.st).rows.find(x=>x.no===sel); if(d&&A.set(o.S,d,ax,e.target.value)) changed(); });
  el.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.ax){ sel=null; editor(); } });
  const render=()=>{ paint(); editor(); };
  render(); return {render, close(){ sel=null; editor(); }};
};
})(window.KD = window.KD || {});
