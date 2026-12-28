/* 양식 빠진 정보 검사 (2026-11-30, 덕산117 사례: B벽 길이 · 천장고 · 쿡탑장 · 후드장이 비었는데 그냥 보내져 일자로 나옴)
 * 양식 · 생성기 · 고객 보기가 모두 이 목록 하나를 쓴다.
 *   lvl  'must' = 비우면 도면이 틀려짐 / 'check' = 확인만
 *   k    양식에서 고치러 갈 칸 (data-k 경로)
 *   msg  업자에게 보여줄 말 (무엇이 비었고 왜 필요한지)
 *   fix  그냥 보냈을 때 생성기가 한 처리
 *   draw 도면(고객용)에 적을 짧은 참고 문구. 비우면 도면에는 안 나온다
 * 업자가 '그래도 보내기'를 누르면 양식이 #DATA에 ack(그때의 목록)를 넣는다. */
(function(KD){
const num=x=>{ const n=parseInt(String(x??'').replace(/[^0-9]/g,''),10); return isNaN(n)?null:n; };
const NEED={'일자':1,'ㄱ자':2,'ㄷ자':3,'ㅁ자':4,'11자':2,'대면형':2};
const STD_NAME={baseH:'하부 높이',toe:'걸레받이',upH:'상부장 높이',mold:'몰딩',ctrD:'상판 깊이',upD:'상부장 깊이'};
const LAYER={base:'하부',upper:'상부'};

KD.formIssues=function(S,job){
  if(!job){ try{ job=KD.fromForm(S); }catch(e){ job=null; } } // fromForm이 다시 이 함수를 부르지만 그때는 job이 있어 한 번만 돈다
  const out=[], add=(lvl,k,msg,fix,draw='')=>out.push({lvl,k,msg,fix,draw});
  const walls=S.walls||[], app=S.app||{}, util=S.util||{}, fin=S.fin||{}, std=S.std||{}, D=KD.DEFAULT_STD;
  const filled=w=>[...(w.base||[]),...(w.upper||[])].some(m=>num(m.w));
  const anyType=re=>walls.some(w=>[...(w.base||[]),...(w.upper||[])].some(m=>num(m.w)&&re.test(m.t||'')));
  const where=(w,kind,i,m)=>`${w.id}벽 ${LAYER[kind]} ${i+1}번${num(m.w)?`(${num(m.w)})`:''}`;

  // 현장 정보
  if(!String(S.site||'').trim()) add('must','site','현장(아파트 · 동호수)이 비어 있어요.','도면 제목이 "현장 미입력"으로 나가요.');
  if(!String(S.company||'').trim()) add('check','company','업체명이 비어 있어요.','도면 아래 표제란 업체 칸이 비어요.');
  if(!num(S.ceil)) add('must','ceil','천장고가 비어 있어요. 상부장 · 몰딩 · 키큰장 높이가 천장고로 정해져요.',
    `천장고 ${D.ceil}으로 그렸어요. 실제와 다르면 상부장 높이와 키큰장 문 크기가 달라져요.`,`천장고 미측정 → ${D.ceil} 기준`);
  else if(num(S.ceil)<1500) add('must','ceil',`천장고 ${num(S.ceil)} — mm로 적어주세요 (예: 229cm → 2290).`,`${num(S.ceil)}mm로 그렸어요.`);

  // 벽
  const need=NEED[S.shape]||1;
  walls.forEach((w,wi)=>{
    if(wi<need&&!filled(w)&&!num(w.len)){ add('must',`walls.${wi}.len`,`모양이 ${S.shape}인데 ${w.id}벽이 통째로 비어 있어요.`,`${w.id}벽 없이 그렸어요 (${S.shape} 모양이 안 나와요).`,`${w.id}벽 미입력`); return; }
    if(!filled(w)&&!num(w.len)) return;
    if(!num(w.len)){ const g=Math.max(...['base','upper'].map(k=>(w[k]||[]).reduce((a,m)=>a+(num(m.w)||0),0)));
      add('must',`walls.${wi}.len`,`${w.id}벽 길이가 비어 있어요. 벽 길이가 없으면 남는 자리 · 코너가 맞는지 알 수 없어요.`,
        `모듈 합계(${g})를 벽 길이로 그렸어요. 실제 벽이 더 길면 남는 자리가 안 나와요.`,`${w.id}벽 길이 미측정 → 모듈 합계 ${g} 기준`); }
    // 단위 실수: cm로 적음 (297 → 2970)
    if(num(w.len)&&num(w.len)<1000) add('must',`walls.${wi}.len`,`${w.id}벽 길이 ${num(w.len)} — mm로 적어주세요. cm로 적은 것 같아요 (예: 297cm → 2970).`,`${num(w.len)}mm로 그렸어요 (아주 짧은 벽).`);
    for(const kind of ['base','upper']) (w[kind]||[]).forEach((m,i)=>{ const x=num(m.w);
      if(x&&x>20&&x<150&&!/휠라|EP|빈칸/.test(m.t||'')) add('must',`walls.${wi}.${kind}.${i}.w`,`${where(w,kind,i,m)} ${m.t||''} 폭 ${x} — mm 맞나요? cm로 적은 것 같아요 (예: 60cm → 600).`,`${x}mm로 그렸어요.`); });
    if(wi>=need&&(filled(w)||num(w.len))) add('must',`walls.${wi}.len`,`모양은 ${S.shape}인데 ${w.id}벽이 적혀 있어요. 모양을 다시 골라주세요 (ㄱ자 = 벽 2개, ㄷ자 = 3개).`,`${w.id}벽도 같이 그렸어요.`);
    if(wi>0&&!w.pos) add('must',`walls.${wi}.pos`,`${w.id}벽 위치(A벽 어느 쪽으로 꺾이는지)를 안 골랐어요.`,'A벽 오른쪽 끝에서 꺾인 것으로 그렸어요.',`${w.id}벽 위치 미확인`);
    for(const kind of ['base','upper']) (w[kind]||[]).forEach((m,i)=>{
      if(num(m.w)&&!m.t) add('must',`walls.${wi}.${kind}.${i}.t`,`${where(w,kind,i,m)} 종류를 안 골랐어요.`,'문으로 그렸어요.');
      if(!num(m.w)&&m.t) add('must',`walls.${wi}.${kind}.${i}.w`,`${w.id}벽 ${LAYER[kind]} ${i+1}번(${m.t}) 폭이 비어 있어요.`,'그 칸은 빠지고 그렸어요.');
    });
  });

  // 잘못 적기 쉬운 것 (2026-11-30): 문짝 크기를 장 폭으로 적음 · 숫자 순서 바뀜 · 다른 벽 목록을 복사한 채로 둠
  const TYPES=k=>k==='upper'?(KD.UPPER_TYPES||{}):(KD.BASE_TYPES||{});
  walls.forEach((w,wi)=>{ for(const kind of ['base','upper']) (w[kind]||[]).forEach((m,i)=>{ const x=num(m.w), sp=TYPES(kind)[m.t]; if(!x||!sp) return;
    if(sp.type==='fridge'&&x<600) add('check',`walls.${wi}.${kind}.${i}.w`,`${where(w,kind,i,m)} 냉장고 자리 폭 ${x} — 냉장고보다 좁아요. 냉장고가 들어가는 전체 자리 폭을 적어주세요.`,`${x} 자리로 그렸어요.`);
    const doorish=['door','sink','drawerdoor'].includes(sp.type)||(sp.type==='cooktop'&&sp.mode==='door'); if(!doorish) return;
    const n=sp.n??(x>=600?2:1);
    if(n===2&&x<560) add('must',`walls.${wi}.${kind}.${i}.w`,`${where(w,kind,i,m)} ${m.t} — 문 두 짝인데 폭이 ${x}이에요. 문짝 한 장 크기를 적으신 것 아닌가요? 양식에는 문 두 짝이 들어가는 장 전체 폭을 적어요 (예: 800).`,`${x} 폭 장에 문 두 짝으로 그렸어요.`);
    else if(x%5!==0) add('check',`walls.${wi}.${kind}.${i}.w`,`${where(w,kind,i,m)} 폭 ${x} — 끝자리가 문짝 크기 같아요 (예: 396, 471). 양식에는 문짝이 아니라 장 폭(문이 들어가는 자리)을 적어요.`,`${x}를 장 폭으로 그렸어요.`);
  }); });
  const swaps=v=>{ const s=String(v), r=[]; for(let i=0;i<s.length-1;i++){ if(s[i]===s[i+1]) continue; const t=s.slice(0,i)+s[i+1]+s[i]+s.slice(i+2); if(t[0]!=='0') r.push(+t); } return r; };
  walls.forEach((w,wi)=>{ const L=num(w.len); if(!L) return;
    // 상판 깊이에 보조대까지 더해 적음 (2026-12-17 삼오르네상스: 상판 600 + 보조대 100 → 700으로 적음)
    const lg=num(w.ledge), cd=num(w.ctrD), sd=num(std.ctrD)||D.ctrD; if(S.ledgeSep&&lg&&cd===sd+lg)
      add('must',`walls.${wi}.ctrD`,`${w.id}벽 상판 깊이 ${cd} — 보조대 ${lg}까지 더한 숫자 아닌가요? 상판만 ${sd}이면 이 칸은 비워 두세요. 보조대는 따로 더해져요.`,`상판 ${cd} + 보조대 ${lg} = ${cd+lg} 깊이로 그렸어요.`);
    // 상부 끝과 하부 끝이 맞는 벽은 숫자가 바뀐 것이 아니라 끝을 비운 것
    const rr=job&&(job.runs||[]).find(r=>r.id===w.id); if(rr&&rr.baseSum&&rr.upperSum&&Math.abs(rr.baseSum-rr.upperEnd)<=1) return;
    for(const kind of ['base','upper']){ const list=w[kind]||[], sum=list.reduce((a,m)=>a+(num(m.w)||0),0); if(!sum||sum===L) continue;
      if(swaps(L).includes(sum)){ add('must',`walls.${wi}.len`,`${w.id}벽 길이 ${L}, ${LAYER[kind]} 합계 ${sum} — 숫자 순서가 바뀐 것 같아요. 벽 길이가 ${sum} 아닌가요?`,`벽 길이 ${L}로 그렸어요.`); break; }
      list.forEach((m,i)=>{ const x=num(m.w); if(!x) return; for(const y of swaps(x)) if(sum-x+y===L)
        add('must',`walls.${wi}.${kind}.${i}.w`,`${where(w,kind,i,m)} ${m.t||''} — ${x} 대신 ${y} 아닌가요? 숫자 순서가 바뀐 것 같아요. ${y}이면 합계가 벽 길이 ${L}에 딱 맞아요.`,`${x}로 그렸어요.`); }); } });
  const sigW=w=>['base','upper'].map(k=>(w[k]||[]).filter(m=>num(m.w)).map(m=>num(m.w)+(m.t||'')).join(',')).join('|');
  for(let a=0;a<walls.length;a++) for(let b=a+1;b<walls.length;b++){ const sa=sigW(walls[a]);
    if(sa.length>3&&sa===sigW(walls[b])) add('check',`walls.${b}.len`,`${walls[b].id}벽 목록이 ${walls[a].id}벽과 똑같아요. 복사한 채로 두신 건 아닌가요?`,'적은 대로 두 벽 다 그렸어요.'); }

  // 꼭 있어야 하는 장
  const firstBase=`walls.0.base.0.t`;
  if(!anyType(/^싱크장$/)) add('must',firstBase,`싱크장이 없어요. 싱크볼 · 수전이 들어갈 장을 '싱크장'으로 골라주세요.`,'싱크볼 · 수전 없이 그렸어요.','싱크볼 위치 미정');
  if(app.cooktop&&!anyType(/^쿡탑장/)) add('must',firstBase,`쿡탑(${app.cooktop})을 골랐는데 쿡탑이 들어갈 장이 없어요. '쿡탑장 (서랍)'이나 '쿡탑장 (문)'을 골라주세요.`,'쿡탑 없이 그렸어요.','쿡탑 위치 미정');
  if(app.hood&&!anyType(/^후드장$/)) add('must','walls.0.upper.0.t',`후드(${app.hood})를 골랐는데 상부에 '후드장'이 없어요. 쿡탑 위 상부장을 '후드장'으로 골라주세요.`,'후드 없이 그렸어요.','후드 위치 미정');
  if(/4도어|양문형|2도어/.test(app.fridge||'')&&!anyType(/^냉장고장$/)) add('check',firstBase,`냉장고(${app.fridge})를 골랐는데 '냉장고장' 자리가 없어요. 냉장고가 주방 라인에 들어가면 하부 목록에 넣어주세요.`,'냉장고 없이 그렸어요.');
  if(/빌트인/.test(app.dish||'')&&!anyType(/^식세기 자리$/)) add('check',firstBase,`빌트인 식세기를 골랐는데 '식세기 자리'가 없어요.`,'식세기 없이 그렸어요.');

  // 메모에만 적고 목록에서 안 고른 것 (메모는 도면에 안 들어간다)
  const memo=[S.memo,...walls.map(w=>w.memo)].filter(Boolean).join(' ');
  for(const [re,type,label] of [[/코너/,/^코너장$/,'코너장'],[/싱크|개수대|사각볼|원형볼|포켓볼/,/^싱크장$/,'싱크장'],[/쿡탑|인덕션|가스레인지|화구/,/^쿡탑장/,'쿡탑장'],[/후드/,/^후드장$/,'후드장'],[/식세기|식기세척/,/^식세기 자리$/,'식세기 자리']])
    if(re.test(memo)&&!anyType(type)){
      const same=out.find(x=>x.msg.includes(`'${label.replace(/장$/,'')}`)&&x.lvl==='must'&&!/^메모/.test(x.msg));
      if(same){ same.msg+=` (메모에만 적혀 있어요 — 메모는 도면에 안 들어가요)`; continue; }
      const auto=label==='코너장'&&job&&(job.warnings||[]).find(w=>/코너장(\(|으로)/.test(w));
      add('must',firstBase,`메모에 '${label}'이라고 적었는데 목록에서 '${label}'을 안 골랐어요. 메모는 도면에 안 들어가요. 해당 칸 종류를 '${label}'으로 바꿔주세요.`,
        auto?`벽 치수로 보아 코너장으로 자동 인식해서 그렸어요.`:'메모는 무시하고 목록대로 그렸어요.'); }

  // 설비
  if(!num(util.gasX)) add('check','util.gasX','가스 위치(벽 왼쪽 끝에서 mm)가 비어 있어요.','가스 표시와 쿡탑 거리 검사를 빼고 그렸어요.');
  // 모양에 없는 벽을 고름 (거제 2026-12-02: 일자인데 수도 B벽)
  const ids=walls.slice(0,need).map(w=>w.id);
  for(const [k,lab] of [['gasWall','가스'],['waterWall','수도 · 배수']]) if(util[k]&&!ids.includes(util[k]))
    add('must','util.'+k,`모양이 ${S.shape}인데 ${lab}를 ${util[k]}벽으로 골랐어요. ${ids.join(' · ')}벽 중에서 골라주세요.`,`${lab} 표시를 빼고 그렸어요.`);
  if(!util.waterWall||!num(util.waterX)) add('check','util.waterX','수도 · 배수 위치가 비어 있어요.','수도 표시를 빼고 그렸어요.');

  // 기본 치수
  for(const k in STD_NAME){ if((k==='baseH'&&(num(std.baseDoorH)||num(std.baseBodyH)||'baseBodyH' in std))||(k==='upH'&&(num(std.upDoorH)||num(std.upBodyH)||'upBodyH' in std))) continue; /* 새 양식: 문 높이로 장 높이를 계산 (2026-12-02) */ if(!num(std[k])) add('must','std.'+k,`${STD_NAME[k]}${(STD_NAME[k].charCodeAt(STD_NAME[k].length-1)-0xAC00)%28?'이':'가'} 비어 있어요.${k==='mold'?' 상부장 위부터 천장까지 높이를 재서 적어주세요.':''}`,`기본값 ${D[k]}으로 그렸어요.`,`${STD_NAME[k]} 미입력 → ${D[k]} 기준`); }
  // 몸통 높이 (2026-12-02 거제): 새 양식은 꼭 적는 칸. 비면 문 높이에서 계산
  for(const [k,lab,how] of [['upBodyH','상부장 높이','몰딩 빼고 상부장 몸통 높이를'],['baseBodyH','하부장 높이','걸레받이 · 상판 빼고 하부장 몸통 높이를']]) if(k in std&&!num(std[k])) add('must','std.'+k,`${lab}가 비어 있어요. ${how} 재서 적어주세요.`,'문 높이에서 계산해서 그렸어요.',`${lab} 미입력 → 문 높이로 계산`);
  const toe=num(std.toe); if(toe&&(toe<80||toe>180)) add('check','std.toe',`걸레받이 ${toe}가 보통(100~180)과 달라요. 맞으면 그대로 두세요.`,'적은 대로 그렸어요.');

  // 마감
  const finKey=n=>Object.keys(KD.FIN).find(k=>KD.FIN[k].name===n);
  if(!fin.up) add('must','fin.up','상부장 색을 안 골랐어요.',`${KD.FIN.wg.name}으로 그렸어요.`,`상부장 색 미정 → ${KD.FIN.wg.name}로 표시`);
  if(!fin.low) add('must','fin.low','하부장 색을 안 골랐어요.',`${KD.FIN.gg.name}으로 그렸어요.`,`하부장 색 미정 → ${KD.FIN.gg.name}로 표시`);
  if(!fin.ctr) add('must','fin.ctr','상판을 안 골랐어요.',`${KD.COUNTERS[2].name}으로 그렸어요.`,`상판 미정 → ${KD.COUNTERS[2].name}로 표시`);
  else if(fin.ctr==='기타'&&!fin.etc) add('check','fin.etc',`상판을 '기타'로 골랐는데 이름이 비어 있어요.`,`${KD.COUNTERS[2].name}으로 그렸어요.`);
  for(const [k,lab] of [['up','상부장'],['low','하부장']]) if(fin[k]&&!finKey(fin[k])) add('check','fin.etc',`${lab} 색 '${fin[k]}'은 도면 색 목록에 없어요.`,`기본 색으로 그렸어요. 고객용 화면에서 비슷한 색으로 바꿔주세요.`);

  // 합계 · 코너 (생성기와 같은 자동 검사)
  if(KD.checks&&job){ try{ const j=job, W=j.warnings||[];
    for(const c of KD.checks(j,j.opts)) if(!c.ok&&!W.includes(c.t)&&!/쿡탑장이 없어요/.test(c.t)) add('check','',c.t,'적은 대로 그렸어요. 실측과 다르면 도면도 달라요.'); }catch(e){} }
  return out;
};

/* 양식이 보낸 ack(업자가 보고도 그냥 보낸 목록)와 지금 목록을 합친다. 생성기 · 오더서 표시용 */
KD.issueView=function(S,issues){
  const ack=Array.isArray(S.ack)?S.ack:null, seen=new Set((ack||[]).map(a=>a.msg));
  return {acked:!!ack, ackAt:S.ackAt||'', list:issues.map(x=>({...x,acked:seen.has(x.msg)}))};
};
})(window.KD = window.KD || {});
