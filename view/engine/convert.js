/* 양식 데이터(#DATA) → 도면 데이터(job)
 * 벽 배치, 코너 처리, 키큰장 건너뛰기, 상판/몰딩 계산을 여기서 한다.
 * 좌표: mm. 각 벽(run)은 u = 벽을 바라보고 왼쪽→오른쪽, v = 벽에서 방 안쪽으로. */
(function(KD){
const num=x=>{ const n=parseInt(String(x??'').replace(/[^0-9]/g,''),10); return isNaN(n)?null:n; };
const size2=s=>{ const m=String(s||'').match(/(\d{3,4})\D+(\d{3,4})/); return m?[+m[1],+m[2]]:null; };
KD.num=num;

/* 카톡 붙여넣기 → 양식 객체. '#DATA {…}' 줄을 찾는다. JSON만 붙여넣어도 된다 */
KD.parsePaste=function(text){
  const t=String(text||'').trim();
  if(!t) throw new Error('비어 있어요. 카톡 내용을 붙여넣어 주세요.');
  const i=t.indexOf('#DATA'); const body=i>=0?t.slice(i+5):t;
  const a=body.indexOf('{'), b=body.lastIndexOf('}');
  if(a<0||b<0) throw new Error('#DATA 줄을 찾지 못했어요. 카톡 메시지 전체를 복사해서 붙여넣어 주세요.');
  try{ return JSON.parse(body.slice(a,b+1).replace(/\r?\n/g,'')); }
  catch(e){ throw new Error('#DATA 줄이 잘렸거나 바뀌었어요. 업자분께 "보낼 내용 만들기"로 다시 복사해 달라고 해주세요.'); }
};

/* 기본 치수(높이 · 깊이). 양식에서도 실제 문짝 크기를 보여줄 때 같은 계산을 쓴다 */
KD.makeSTD=function(S,W=[]){
  const F=KD.FIXED, sd={...KD.DEFAULT_STD}; for(const k in (S.std||{})){ const n=num(S.std[k]); if(n) sd[k]=n; }
  // 새 양식(v0.21~)은 장 높이 대신 문짝 높이만 받는다 → 장 높이를 문 높이에서 거꾸로 계산 (예전 양식처럼 장 높이를 적었으면 그 값)
  const has=k=>num((S.std||{})[k])>0;
  // 몸통 높이를 적었으면 그 값이 우선 (거제 2026-12-02: 업자는 몸통 짤 때 상부장 높이(몰딩 빼고) · 하부장 높이(걸레받이 빼고, 상판 빼고)를 씀)
  if(has('baseBodyH')) sd.baseH=sd.toe+sd.baseBodyH+F.ctrT; else
  if(!has('baseH')&&sd.baseDoorH) sd.baseH=sd.toe+sd.baseDoorH+F.baseOver;   // 걸레받이 + 하부 문 + (찬넬 + 상판)
  if(has('upBodyH')) sd.upH=sd.upBodyH; else if(!has('upH')&&sd.upDoorH) sd.upH=sd.upDoorH-F.upDrop;                  // 상부 문은 장보다 아래로 45 내려옴
  const ceil=num(S.ceil); if(!ceil) W.push(`천장고가 없어 ${sd.ceil}으로 그렸어요.`);
  const STD={ceil:ceil||sd.ceil, mold:sd.mold, upH:sd.upH, toe:sd.toe, ctrT:F.ctrT, door:F.door, gap:F.gap, toeInset:F.toeInset,
    ctrD:sd.ctrD, upD:sd.upD, tallD:sd.ctrD-F.overhang-F.door, baseZ1:sd.baseH-F.ctrT, baseH:sd.baseH,
    upDoorH:sd.upDoorH||0, baseDoorH:sd.baseDoorH||0}; // 문 높이: 양식에 적었으면 문짝 오더가 이 값을 씀 (비면 계산)
  STD.upZ1=STD.ceil-STD.mold; STD.upZ0=STD.upZ1-STD.upH;
  return STD;
};

KD.fromForm=function(S){
  const W=[], F=KD.FIXED, STD=KD.makeSTD(S,W);

  const app=S.app||{}, fin=S.fin||{}, util=S.util||{};
  const fr={...(KD.FRIDGES[app.fridge]||KD.FRIDGES['4도어'])}; const fs=size2(app.fridgeSize); if(fs){ fr.w=fs[0]; fr.h=fs[1]; }

  // 벽 길이를 안 적은 벽은 모듈 합계로 길이를 정한다 (예전에는 벽이 통째로 빠져 ㄱ자가 일자로 나왔음, 2026-12-01)
  const sumW=l=>(l||[]).reduce((a,m)=>a+(num(m.w)||0),0);
  const walls=(S.walls||[]).map(w=>{ if(num(w.len)) return w; const g=Math.max(sumW(w.base),sumW(w.upper)); if(!g) return w;
    W.push(`${w.id}벽 길이가 없어 모듈 합계 ${g}로 그렸어요. 실측 길이를 받아주세요.`); return {...w,len:String(g)}; }).filter(w=>num(w.len));
  if(!walls.length) throw new Error('벽 길이가 하나도 없어요. 양식의 A벽 길이를 확인해 주세요.');
  const LA=num(walls[0].len);
  /* ㅁ자 (2026-12-28): 'B벽 끝에서 꺾임' = 꺾인 벽(B · C)의 먼 끝에서 다시 꺾여 A벽을 마주 보는 벽(kind far) */
  const kindOf=(w,i)=> i===0?'main': /^[B-F]벽 끝에서 꺾임/.test(w.pos||'')?'far': /오른쪽/.test(w.pos||'')?'right': /왼쪽/.test(w.pos||'')?'left': /대면/.test(w.pos||'')?'island': /맞은편/.test(w.pos||'')?'opposite':'right';
  // 보조대 (2026-12-02): 상판 뒤 벽 쪽에 따로 놓는 선반. 새 양식(ledgeSep)은 상판 깊이를 보조대 빼고 받는다 → 내부 ctrD = 상판 + 보조대(벽에서 상판 앞까지). 예전 데이터는 상판 깊이에 보조대 포함
  const runs=walls.map((w,i)=>({id:w.id||'ABCDEF'[i], kind:kindOf(w,i), len:num(w.len), ctrD:(num(w.ctrD)||STD.ctrD)+(S.ledgeSep?(num(w.ledge)||0):0), ledge:num(w.ledge)||0, src:w}));
  const A=runs[0];
  for(const r of runs){
    r.name=r.id+'면'; r.wall=r.kind!=='island'; r.range=[0,r.len];
    if(r.kind==='main'){ r.origin=[0,0]; r.u=[1,0]; r.v=[0,1]; r.desc='정면 벽'; }
    else if(r.kind==='right'){ r.origin=[LA,0]; r.u=[0,1]; r.v=[-1,0]; r.desc='A벽 오른쪽 벽'; }
    else if(r.kind==='left'){ r.origin=[0,r.len]; r.u=[0,-1]; r.v=[1,0]; r.desc='A벽 왼쪽 벽'; }
    else if(r.kind==='far'){ const P=runs.find(q=>q.id===String(r.src.pos||'')[0]&&(q.kind==='right'||q.kind==='left'));
      if(!P){ r.kind='opposite'; r.aisle=F.aisle; r.origin=[LA,A.ctrD+r.aisle+r.ctrD]; r.u=[-1,0]; r.v=[0,-1]; r.desc='A벽 맞은편 벽'; W.push(`${r.id}벽: 이어지는 꺾인 벽이 없어 A벽 맞은편으로 그렸어요.`); continue; }
      r.parent=P; r.v=[0,-1]; if(P.kind==='right'){ r.origin=[LA,P.len]; r.u=[-1,0]; } else { r.origin=[0,P.len]; r.u=[1,0]; }
      r.desc=`${P.id}벽 끝에서 꺾인 벽 (A벽 맞은편)`; }
    else { r.aisle=num(r.src.aisle)||F.aisle; r.origin=[LA,A.ctrD+r.aisle+r.ctrD]; r.u=[-1,0]; r.v=[0,-1]; r.desc=r.kind==='island'?'대면형 (A벽 맞은편)':'A벽 맞은편 벽';
      if(!num(r.src.aisle)) W.push(`${r.id}벽 통로 폭이 없어 ${F.aisle}으로 그렸어요.`); }
  }
  const right=runs.find(r=>r.kind==='right'), left=runs.find(r=>r.kind==='left');
  for(const r of runs){ r.reserve=[];
    if(r.kind==='right') r.reserve.push([0,A.ctrD]);
    if(r.kind==='left') r.reserve.push([r.len-A.ctrD,r.len]); }

  /* 코너를 꺾인 벽이 갖는 경우 (2026-12-01 덕산117): A벽 하부가 코너 쪽에서 (꺾인 벽 상판 깊이 − 앞턱)쯤 비고,
   * 꺾인 벽 첫 장(코너 쪽)이 A 상판 밑으로 들어간다. 업자가 그 장을 '문 1짝'으로 적어도 코너장으로 본다. */
  const baseOf=r=>(r.src.base||[]).filter(m=>num(m.w));
  const aBase=baseOf(A), aGap=A.len-sumW(aBase);
  const isCorner=m=>m&&(KD.BASE_TYPES[m.t]||{}).type==='corner', autoCorner=new Set();
  /* 코너장 끝에 EP · 휠라가 붙어도 코너장으로 본다 (2026-12-28 ㅁ자: 코너장 1050 + EP 20) */
  const isPlate=m=>m&&['ep','filler'].includes((KD.BASE_TYPES[m.t]||{}).type);
  const aEnd={R:[...aBase].reverse().find(m=>!isPlate(m)), L:aBase.find(m=>!isPlate(m))};
  const tailEP=(()=>{ let s=0; for(let i=aBase.length-1;i>=0&&isPlate(aBase[i]);i--) s+=num(aBase[i].w); return s; })();
  for(const t of [right,left].filter(Boolean)){
    const list=baseOf(t), m=t.kind==='right'?list[0]:list[list.length-1], side=t.kind==='right'?'R':'L';
    if(!m||isCorner(aEnd[side])) continue;
    /* 왼쪽 벽이 코너를 갖고 A 오른쪽 끝이 B 보조대 앞 코너장이면 그 보조대만큼은 빈 게 아님 (2026-12-29 ㅁ자: 600 + 3180 + 100 = 3880) */
    const gap=side==='L'&&right&&isCorner(aEnd.R)?aGap-(right.ledge||0):aGap;
    const near=Math.abs(gap-(t.ctrD-F.overhang))<=60;
    if(isCorner(m)||(near&&num(m.w)>A.ctrD+200&&['door'].includes((KD.BASE_TYPES[m.t]||{}).type))){
      if(!isCorner(m)){ autoCorner.add(m); W.push(`${t.id}벽 ${t.kind==='right'?'첫':'마지막'} 장 ${num(m.w)}이 A벽 상판 밑으로 들어가 코너장으로 그렸어요. 양식에서 '코너장'으로 골라주세요.`); }
      t.ownsCorner=true; if(side==='L'&&near){ A.startU=gap; if(gap!==aGap) A.cornerStart=gap; } }
  }
  // 업자 관례 (2026-12-02 덕산117): A벽에 보조대가 있으면 코너를 가진 꺾인 벽의 하부는 보조대 폭 다음부터 짠다 (상부는 그대로 벽 처음부터).
  // 예: B벽 1910, A 보조대 100 → B 하부 1190 + 600 + 20 = 1810, B 상부 1910. 코너장 막힘 · 문 크기는 그대로
  if(A.ledge&&right&&right.ownsCorner){ right.startU=A.ledge; right.ledgeShift=A.ledge; }
  if(A.ledge&&left&&left.ownsCorner) left.ledgeShift=A.ledge;
  // A벽이 코너장을 가지면 꺾인 벽 하부는 A벽 상판 깊이 다음부터 놓인다 (2026-12-17 삼오르네상스: B 하부 1850을 코너 600 빼고 적음 → 600~2450, 쿡탑이 후드 밑).
  // 예전 방식(꺾인 벽 첫 칸에 '코너장 600'이나 빈칸을 적음)은 그 칸이 자리를 차지하므로 그대로 0부터
  const aGapR=aGap-(A.startU||0); /* 왼쪽 벽이 코너를 가져 A가 띄어 시작하면 그만큼 뺌 (2026-12-29) */
  if(right&&!right.ownsCorner&&isCorner(aEnd.R)&&aGapR>=-1&&aGapR<=right.ledge+60){ const l=baseOf(right), t0=l[0]&&(KD.BASE_TYPES[l[0].t]||{}).type, s=sumW(l);
    if(l.length&&t0!=='corner'&&t0!=='gap'){
      if(A.ctrD+s<=right.len+30){ right.startU=A.ctrD; right.cornerStart=A.ctrD; }
      else W.push(`${right.id}벽 하부 ${s}이 코너의 A벽 하부장(깊이 ${A.ctrD})과 겹쳐요. 코너 ${A.ctrD}을 빼고 적었는지 확인하세요.`); } }
  // ㅁ자: 꺾인 벽 끝에서 다시 꺾인 벽(far)의 하부는 꺾인 벽 보조대 다음부터 (보조대는 벽 끝까지 이어짐, 상부는 벽 처음부터)
  for(const r of runs) if(r.kind==='far'&&r.parent&&r.parent.ledge){ r.startU=r.parent.ledge; r.cornerStart=r.parent.ledge; }
  // 상부도 같다: A벽 상부가 코너 쪽에서 상부장 깊이(300~320)만큼 비면 꺾인 벽 코너 쪽 첫 상부장이 코너장 (앞 320 막힘)
  const upOf=r=>(r.src.upper||[]).filter(m=>num(m.w)), uGap=A.len-sumW(upOf(A)), autoCornerUp=new Set();
  const upNear=uGap>=STD.upD-10&&uGap<=STD.upD+F.door+10;
  for(const t of [right,left].filter(Boolean)){
    const list=upOf(t), m=t.kind==='right'?list[0]:list[list.length-1]; if(!m||!upNear) continue;
    const sp=KD.UPPER_TYPES[m.t]||{};
    if(sp.type==='door'&&num(m.w)>STD.upD+F.door+200){ autoCornerUp.add(m); W.push(`${t.id}벽 상부 ${num(m.w)}이 코너에 들어가 코너장(앞 ${STD.upD+F.door} 막힘)으로 그렸어요.`); }
    if(t.kind==='left'&&(sp.type==='corner'||autoCornerUp.has(m))) A.upStartU=uGap;
  }
  // 업자 관례 (2026-12-01 외간1길): A벽 상부가 코너까지 차면(코너장이 A벽 상부 끝) 꺾인 벽 상부 목록은
  // 'A벽 상부장 깊이(300)' 다음부터 잰다. 하부는 그대로 벽 처음부터(코너장 1030 등). 상부와 하부 기준이 다르다
  if(!upNear&&Math.abs(uGap)<STD.upD-10){ const la=upOf(A);
    for(const t of [right,left].filter(Boolean)){ if(!upOf(t).length) continue;
      const am=t.kind==='right'?la[la.length-1]:la[0], off=(am&&num(am.d))||STD.upD;
      if(t.kind==='right') t.upStartU=off; else t.upEndCut=off; } }

  for(const r of runs){
    const bodyD=r.ctrD-r.ledge-F.door-F.overhang; r.baseD=bodyD; r.placed=[]; r.basePts=[0];
    const base=(r.src.base||[]).filter(m=>num(m.w)), specs=base.map(m=>({m,s:autoCorner.has(m)?KD.BASE_TYPES['코너장']:KD.BASE_TYPES[m.t]}));
    let u=r.startU||0; if(u) r.basePts=r.cornerStart?[0,u]:[u];
    specs.forEach(({m,s},i)=>{
      const w=num(m.w); let spec=s;
      if(!spec){ W.push(`${r.id}벽 하부 ${i+1}번(${w})에 종류가 없어 문으로 그렸어요.`); spec={type:'door'}; }
      let layer=spec.tall?'tall':'base';
      if(spec.type==='ep'||spec.type==='filler'){ if([specs[i-1],specs[i+1]].some(x=>x&&x.s&&x.s.tall)) layer='tall'; }
      const p={idx:i+1,layer,type:spec.type,n:spec.n,mode:spec.mode,w,u0:u,u1:u+w,label:autoCorner.has(m)?'코너장':m.t||'문',v0:layer==='base'?r.ledge:0,d:layer==='base'?bodyD:STD.tallD};
      p.defD=p.d; if(m.h==='L'||m.h==='R') p.hinge=m.h; if(Array.isArray(m.dw)) p.dw=m.dw;
      if(r.reserve.some(([a,b])=>p.u0>=a-1&&p.u1<=b+1)&&(spec.type==='corner'||spec.type==='gap')) p.skip=true;
      if(spec.type==='corner'&&!p.skip){
        if(r.kind==='main'&&right&&p.u1>=r.len-right.ledge-tailEP-1&&p.u1>=r.len-right.ctrD/2){ p.blind=Math.min(right.ctrD-Math.max(0,r.len-p.u1),w); p.blindSide='R'; } /* 꺾인 벽 보조대 앞에서 끝나도 코너 (2026-12-17), 뒤에 EP가 있어도 (2026-12-28) */
        else if(r.kind==='far'&&p.u0<=(r.startU||0)+1){ const P=r.parent; p.blind=Math.min(P.ctrD-(r.startU||0),w); p.blindSide='L'; } /* ㅁ자: 꺾인 벽 끝 코너 */
        else if(r.kind==='main'&&left&&p.u0<=1){ p.blind=Math.min(left.ctrD,w); p.blindSide='L'; }
        // 코너장을 꺾인 벽 쪽에 두는 업자도 있다 (2026-12-01 덕산117): 꺾인 벽 첫 장이 A벽 상판 밑으로 들어가 막힘
        else if(r.kind==='right'&&p.u0<=(r.startU||0)+1){ p.blind=Math.min(A.ctrD-(S.ledgeSep?(r.ledgeShift||0):0),w); /* 하부가 A 보조대 다음부터라 막힘 = A 상판 깊이 (덕산 586 확정) */ p.blindSide='L'; }
        else if(r.kind==='left'&&p.u1>=r.len-(r.ledgeShift||0)-1){ p.blind=Math.min(A.ctrD-(S.ledgeSep?(r.ledgeShift||0):0),w); p.blindSide='R'; }
        else { p.blind=0; W.push(`${r.id}벽 코너장(${w})이 꺾이는 벽에 붙어 있지 않아 일반 장으로 그렸어요.`); }
      }
      if(spec.type==='fridge') p.fridge={...fr};
      if(spec.type==='kimchi') p.fridge={...KD.KIMCHI,w:Math.min(KD.KIMCHI.w,w-40)};
      if(!p.skip) r.placed.push(p);
      u+=w; r.basePts.push(u);
    });
    r.baseSum=u;
    const talls=r.placed.filter(p=>p.layer==='tall').map(p=>[p.u0,p.u1]);
    const free=x=>{ let mv=true; while(mv){ mv=false; for(const [a,b] of talls) if(x>=a-.5&&x<b-.5){ x=b; mv=true; } } return x; };
    // 목록이 키큰장 위 칸까지 포함해 벽 끝까지 적힌 경우(합계 ≈ 벽): 키큰장을 건너뛰지 않고, 키큰장 안에 들어가는 상부(위 칸 · EP)는 키큰장에 합친다
    const upList=(r.src.upper||[]).filter(m=>num(m.w)), upTot=upList.reduce((a,m)=>a+num(m.w),0), upEndAt=r.len-(r.upEndCut||0);
    const tallM=[]; for(const [a,b] of [...talls].sort((x,y)=>x[0]-y[0])){ const l=tallM[tallM.length-1]; if(l&&a<=l[1]+1) l[1]=Math.max(l[1],b); else tallM.push([a,b]); }
    const fullUp=talls.length&&Math.abs(upEndAt-((r.upStartU||0)+upTot))<=60;
    let uu=r.upStartU||0; r.upperSum=0; r.upperPts=[];
    if(r.kind==='left'&&!talls.length&&upTot&&upTot<upEndAt-1) uu=upEndAt-upTot; /* 왼쪽 벽 상부가 벽보다 짧으면 코너 쪽에 붙임 (2026-12-28 ㅁ자 C벽) */
    (r.src.upper||[]).filter(m=>num(m.w)).forEach((m,i)=>{
      const w=num(m.w); let spec=autoCornerUp.has(m)?KD.UPPER_TYPES['코너장']:KD.UPPER_TYPES[m.t];
      if(!spec){ W.push(`${r.id}벽 상부 ${i+1}번(${w})에 종류가 없어 문으로 그렸어요.`); spec={type:'door'}; }
      if(!fullUp) uu=free(uu); const d=num(m.d)||spec.d||STD.upD;
      if(fullUp){ const inT=tallM.find(([a,b])=>uu>=a-1&&uu+w<=b+1), part=!inT&&tallM.find(([a,b])=>uu<b-1&&uu+w>a+1);
        // 키큰장 위 칸까지 적은 경우: 키큰장에 합친다. 경고 없음 (키큰장은 상부 · 하부가 아니라 천장까지 한 덩어리, 2026-12-01)
        if(inT){ r.upperPts.push(uu,uu+w); uu+=w; r.upperSum+=w; return; }
        if(part) W.push(`${r.id}벽 상부 ${i+1}번(${w})이 키큰장 자리(${part[0]}~${part[1]})에 ${Math.round(Math.min(uu+w,part[1])-Math.max(uu,part[0]))} 걸쳐요. 키큰장 자리는 상부장 목록에 적지 않아요 — 앞쪽에 EP · 휠라가 빠졌는지 확인하세요.`); }
      const up={idx:i+1,layer:'upper',type:spec.type,n:spec.n,w,u0:uu,u1:uu+w,label:autoCornerUp.has(m)?'코너장':m.t||'문',v0:0,d,defD:STD.upD,...(m.h==='L'||m.h==='R'?{hinge:m.h}:{}),...(Array.isArray(m.dw)?{dw:m.dw}:{})};
      if(spec.type==='corner'){ // 상부 코너장: 다른 벽 상부장(깊이+문)에 가려지는 만큼 막힘
        const hid=STD.upD+F.door;
        if(r.kind==='main'&&right&&up.u1>=r.len-1){ up.blind=Math.min(hid,w); up.blindSide='R'; }
        else if(r.kind==='main'&&left&&up.u0<=1){ up.blind=Math.min(hid,w); up.blindSide='L'; }
        else if(r.kind==='right'&&up.u0<=1){ up.blind=Math.min(hid,w); up.blindSide='L'; }
        else if(r.kind==='left'&&up.u1>=r.len-1){ up.blind=Math.min(hid,w); up.blindSide='R'; }
        else up.blind=0; }
      r.placed.push(up);
      r.upperPts.push(uu,uu+w); uu+=w; r.upperSum+=w;
    });
    r.upperEnd=uu;
    const bs=r.placed.filter(p=>p.layer==='base').sort((a,b)=>a.u0-b.u0);
    r.counters=[]; for(const p of bs){ const l=r.counters[r.counters.length-1]; if(l&&p.u0<=l.u1+1) l.u1=Math.max(l.u1,p.u1); else r.counters.push({u0:p.u0,u1:p.u1,v0:r.ledge,v1:r.ctrD,holes:[]}); } /* 상판은 보조대 앞부터 */
    r.molding=[]; for(const p of r.placed.filter(p=>p.layer!=='base').sort((a,b)=>a.u0-b.u0)){ const dd=p.v0+p.d+F.door, l=r.molding[r.molding.length-1];
      if(l&&Math.abs(p.u0-l[1])<1&&l[2]===dd) l[1]=p.u1; else r.molding.push([p.u0,p.u1,dd]); }
  }

  const fx={cooktops:[],sinks:[],gas:null,water:null,windows:[]};
  const ck=KD.COOKTOPS[app.cooktop]||{kind:'gas',n:3}, ss=size2(app.sinkSize), faucet=KD.FAUCETS[app.faucet]||'goose';
  for(const r of runs) for(const p of r.placed){
    if(p.type==='cooktop'){ const w=Math.min(p.w-40,600), c=(p.u0+p.u1)/2; fx.cooktops.push({run:r.id,u0:c-w/2,u1:c+w/2,v0:r.ledge+40,v1:Math.min(r.ledge+540,r.ctrD-40),kind:ck.kind,n:ck.n}); }
    if(p.type==='sink'){ const round=/원형/.test(app.sink||''); /* 원형볼 = 둥근 볼, 상판은 안 자르고 위에 그림 (거제 2026-12-02) */
      const L=round?Math.min(ss?ss[0]:480,p.w-120,r.ctrD-r.ledge-110):Math.min(ss?ss[0]:780,p.w-120), D=round?L:Math.min(ss?ss[1]:440,r.ctrD-r.ledge-110), c=(p.u0+p.u1)/2, v1=r.ctrD-60, v0=v1-D;
      const hole={u0:c-L/2,u1:c+L/2,v0,v1,round}, k=r.counters.find(k=>hole.u0>=k.u0&&hole.u1<=k.u1); if(k&&!round) k.holes.push(hole);
      const fv=faucet==='wall'?0:Math.max(30,v0-35); fx.sinks.push({run:r.id,hole,faucetU:c,faucetV:fv,reach:(v0+v1)/2-fv,faucet}); }
  }
  const runOf=id=>runs.find(r=>r.id===id);
  if(runOf(util.gasWall)&&num(util.gasX)!=null) fx.gas={run:util.gasWall,u:num(util.gasX),z:num(util.gasZ)||1000,pipe:!!util.gasPipe};
  if(runOf(util.waterWall)&&num(util.waterX)!=null) fx.water={run:util.waterWall,u:num(util.waterX)};
  if(runOf(util.winWall)&&num(util.winX)!=null&&num(util.winW)){ const z0=num(util.winZ)||1000; fx.windows.push({run:util.winWall,u0:num(util.winX),u1:num(util.winX)+num(util.winW),z0,z1:Math.min(STD.ceil-150,z0+1100)}); }

  for(const r of runs){ r.context=[]; const bz=STD.baseH, F2=F.door;
    if(r.kind==='main'){
      if(right){ r.context.push({u0:r.len-(right.ownsCorner?right.ctrD-F.overhang:right.ctrD),u1:r.len,z0:0,z1:bz,label:right.id+'면 하부장 (측면)',ctr:true});
        if(right.placed.some(p=>p.layer==='upper'&&p.u0<1)) r.context.push({u0:r.len-(STD.upD+F2),u1:r.len,z0:STD.upZ0,z1:STD.upZ1,label:right.id+'면 상부',up:true}); }
      if(left){ r.context.push({u0:0,u1:left.ownsCorner?left.ctrD-F.overhang:left.ctrD,z0:0,z1:bz,label:left.id+'면 하부장 (측면)',ctr:true});
        if(left.placed.some(p=>p.layer==='upper'&&p.u1>left.len-1)) r.context.push({u0:0,u1:STD.upD+F2,z0:STD.upZ0,z1:STD.upZ1,label:left.id+'면 상부',up:true}); }
    }
    if(r.kind==='right') r.context.push({u0:0,u1:A.ctrD,z0:0,z1:bz,label:'A면 코너',ctr:true});
    if(r.kind==='left') r.context.push({u0:r.len-A.ctrD,u1:r.len,z0:0,z1:bz,label:'A면 코너',ctr:true});
  }

  const finKey=name=>Object.keys(KD.FIN).find(k=>KD.FIN[k].name===name);
  const ctr=KD.COUNTERS.find(c=>fin.ctr&&fin.ctr.includes(c.name));
  if(fin.ctr&&!ctr) W.push(`상판 "${fin.etc||fin.ctr}"는 목록에 없어 스톤파우더로 보여줘요.`);
  const opts={up:finKey(fin.up)||'wg', low:finKey(fin.low)||'gg', ctr:(ctr||KD.COUNTERS[2]).id, hood:KD.HOODS[app.hood]||'slim', handle:KD.HANDLES[app.handle]||'channel', frc:'white', island:KD.ISLAND_FORM[app.island]||'none'};
  { const is=size2(app.islandSize), ig=num(app.islandGap); if(is&&opts.island!=='none'){ opts.islandW=is[0]; opts.islandD=is[1]; } if(ig&&opts.island!=='none') opts.islandGap=ig; }

  const pts=[]; for(const r of runs){ for(const [u,v] of [[0,-150],[r.len,-150],[0,r.ctrD],[r.len,r.ctrD]]){ pts.push([r.origin[0]+u*r.u[0]+v*r.v[0], r.origin[1]+u*r.u[1]+v*r.v[1]]); } }
  const bounds={x0:Math.min(...pts.map(p=>p[0])),x1:Math.max(...pts.map(p=>p[0])),y0:Math.min(...pts.map(p=>p[1])),y1:Math.max(...pts.map(p=>p[1]))};

  const job={meta:{site:S.site||'현장 미입력',company:S.company||'',date:S.date||'',shape:S.shape||''},STD,runs,fx,opts,bounds,warnings:W,app,src:S};
  job.issues=KD.formIssues?KD.formIssues(S,job):[]; // engine/issues.js — 양식에서 빠진 정보와 그 처리
  return job;
};
})(window.KD = window.KD || {});
/* 보조대 길이: 상판 따라가되 A벽은 꺾인 벽 쪽 코너(벽 끝)까지 이어서 (덕산 2026-12-02 "상판 끝까지 연장") */
KD.ledgeSpan=function(job,r,c){ let u0=c.u0, u1=c.u1; if(r.cornerStart&&u0<=r.cornerStart+1) u0=0; /* 보조대는 벽 코너까지 */
  if(job.runs.some(q=>q.kind==='far'&&q.parent===r&&q.placed.length)){ if(r.kind==='right'&&u1>=Math.max(...r.counters.map(k=>k.u1))-1) u1=r.len; if(r.kind==='left'&&u0<=Math.min(...r.counters.map(k=>k.u0))+1) u0=0; } /* ㅁ자: 먼 끝 코너까지 */ if(r.kind==='main'){
  if(job.runs.some(q=>q.kind==='right'&&q.placed.length)&&u1>=Math.max(...r.counters.map(k=>k.u1))-1) u1=r.len;
  if(job.runs.some(q=>q.kind==='left'&&q.placed.length)&&u0<=Math.min(...r.counters.map(k=>k.u0))+1) u0=0; }
  return {u0,u1}; };
