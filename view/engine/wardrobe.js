/* 붙박이장 엔진 (2026-11-30 시작, 업자 손스케치 1건 기준)
 * 스케치: 전체 폭 3420 = 휠라 105 + 칸 1070 × 3 + 휠라 105, 높이 2280 = 상부 몰딩 100 + 몸통 2120 + 걸레받이 60, 깊이 600,
 *         문 531 × 2155 (1070칸에 문 2짝).
 * 양식 데이터: #DATA {v:1, kind:'wardrobe', ...} — 주방(kind 없음)과 같은 줄을 쓰고 kind로 구분한다.
 * 좌표: mm. x = 정면에서 왼쪽 → 오른쪽 (0 = 전체 왼쪽 끝), z = 바닥에서 위로. */
(function(KD){
const num=x=>{ const n=parseInt(String(x??'').replace(/[^0-9]/g,''),10); return isNaN(n)?null:n; };
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const WR=KD.WR={};

WR.DEF={H:2300, top:100, base:60, D:600, fill:0};
WR.DEF_SHOE={H:2280, top:80, base:200, D:350, fill:0}; // 신발장: base = 아래 띄움 (걸레받이 판 없음, 옆판이 바닥까지)
/* 락카장 (2026-12-09 수영장 스케치): 칸 300 × 7 = 2100 + 왼쪽 몰딩 20 + 오른쪽 EP 130 = 2250, 높이 1890 = 위 몰딩 20 + 칸 900 × 2단 + 아래 몰딩 70, 깊이 465.
 * 칸마다 단(rows)별로 문 1짝 + 열쇠(3D · 정면도만, 오더에는 안 씀) */
WR.DEF_LOCKER={H:1890, top:20, base:70, D:465, fill:0, rows:2};
WR.LOCKER_IN='락카장 (칸마다 봉 + 아래 선반 150)'; WR.LOCKER_IN_OLD='락카장 (맨 위 칸 봉)'; // 예전 이름(2026-12-09 첫 데이터)은 새 구성으로 읽음
WR.DOORS=['문 2짝','문 1짝','문 없음 (오픈)'];
/* 내부 구성. 칸 몸통 높이 h 기준으로 선반(shelf) · 옷봉(rod) · 서랍(drawer) 위치를 만든다 (z = 몸통 바닥에서) */
WR.INNER={
  '긴 옷 (봉 1개)':  h=>[{k:'shelf',z:h-350},{k:'rod',z:h-410}],
  '2단 옷걸이 (봉 2개)':h=>{ const m=Math.round((h-350)/2); return [{k:'shelf',z:h-350},{k:'rod',z:h-410},{k:'shelf',z:m},{k:'rod',z:m-60}]; },
  '봉 + 선반':       h=>[{k:'shelf',z:h-350},{k:'rod',z:h-410},{k:'shelf',z:900},{k:'shelf',z:450}],
  '서랍 + 봉':       h=>[{k:'shelf',z:h-350},{k:'rod',z:h-410},{k:'shelf',z:620},{k:'drawer',z0:0,z1:200},{k:'drawer',z0:205,z1:405},{k:'drawer',z0:410,z1:610}],
  '선반장':          h=>{ const n=Math.max(3,Math.round(h/360)), out=[]; for(let i=1;i<n;i++) out.push({k:'shelf',z:Math.round(h*i/n)}); return out; },
  '신발장 선반':     h=>[{k:'shelf',z:Math.round(h/2)}], // 몸통을 절반으로 가르는 칸막이 1개 (덕산 스케치 2026-12-02)
  '락카장 (칸마다 봉 + 아래 선반 150)': (h,u)=>{ const n=(u&&u.rows)||2, out=[]; /* 단마다: 위에 옷봉 + 바닥에서 150 위에 선반 (수영장 스케치, 2026-12-09) */
    for(let k=0;k<n;k++){ const za=Math.round(h*k/n), zb=Math.round(h*(k+1)/n); if(k) out.push({k:'shelf',z:za,div:1}); out.push({k:'shelf',z:za+150,low:150}); out.push({k:'rod',z:zb-70}); } return out; },
  '빈칸 (메모 참고)': ()=>[]
};
WR.INNER['락카장 (맨 위 칸 봉)']=WR.INNER['락카장 (칸마다 봉 + 아래 선반 150)'];
WR.INNER_LIST=Object.keys(WR.INNER).filter(k=>k!=='락카장 (맨 위 칸 봉)');
/* 칸 나누기 (2026-12-02 덕산 안방 업자 스케치): 칸마다 위에서부터 구역 [{h, rod:'있음', sh:선반 수, dn:서랍 수, dh:서랍 높이}].
 * 높이를 비운 구역은 남는 높이를 나눠 가진다. 구역이 있으면 '내부 구성' 대신 이걸로 그린다 (예전 데이터는 그대로 INNER) */
WR.ROD=['없음','있음'];
WR.secs=function(u,bh){ /* 빈 구역도 '나머지'로 남김 (신발장 820 아래 1000, 2026-12-02) */ const L=(u.sec||[]).filter(Boolean); if(!L.some(s=>num(s.h)||s.rod==='있음'||num(s.dn)||num(s.sh)||num(s.dh))) return null;
  const fixed=L.reduce((a,s)=>a+(num(s.h)||0),0), blanks=L.filter(s=>!num(s.h)).length, rest=Math.max(0,bh-fixed);
  let top=bh; return L.map(s=>{ const h=num(s.h)||(blanks?Math.round(rest/blanks):0), z1=top, z0=top-h; top=z0;
    return {z0,z1,h,rod:s.rod==='있음',sh:num(s.sh)||0,dn:num(s.dn)||0,dh:num(s.dh)||0,auto:!num(s.h)}; }); };
WR.secText=s=>[`${Math.round(s.h)}`,s.rod&&'봉',s.sh&&`선반 ${s.sh}`,s.dn&&`서랍 ${s.dn}${s.dh?`×${s.dh}`:''}`].filter(Boolean).join(' ');
/* 칸 안 부품: 구역 나눔판(shelf) · 봉(rod) · 서랍(drawer) · 선반(shelf). z = 몸통 바닥에서 */
WR.parts=function(u,bh){ const S=u.secs; if(!S) return WR.INNER[u.inner](bh,u); const out=[];
  S.forEach((s,i)=>{ if(i>0) out.push({k:'shelf',z:s.z1,div:1});
    let lo=s.z0; if(s.dn){ const dh=s.dh||Math.max(150,Math.min(250,Math.floor((s.h-(s.rod?900:0))/s.dn)));
      for(let k=0;k<s.dn;k++) out.push({k:'drawer',z0:lo+k*dh+(k?3:0),z1:lo+(k+1)*dh-2,h:dh}); lo+=s.dn*dh; if(lo<s.z1-40) out.push({k:'shelf',z:lo+9}); }
    let hi=s.z1; if(s.rod){ out.push({k:'rod',z:s.z1-60}); hi=s.z1; }
    if(s.sh){ const a=lo, b=s.rod?Math.max(lo,s.z1-1000):hi; for(let k=1;k<=s.sh;k++) out.push({k:'shelf',z:Math.round(a+(b-a)*k/(s.sh+1))}); } });
  return out; };
WR.BODY={white:{name:'백색 (속장)',color:'#f1f0eb'},gray:{name:'그레이 (속장)',color:'#b9bcbd'},oak:{name:'오크 (속장)',color:'#cfae84'}};
WR.BODY_FORM={'백색':'white','그레이':'gray','오크':'oak'};

/* 문짝 공제: 업자 스케치 1건(1070칸 → 531 × 2155)에서 뽑은 값. 다른 업자 기준이 오면 여기만 바꾼다 */
WR.RULES={confirmed:false, note:'업자 손스케치 1건 (2026-11-30): 1070칸 문 2짝 → 531 × 2155, 몸통 2120',
  perDoorW:4,   // 문 한 짝 폭 = 칸 ÷ 문 수 − 4  (1070 ÷ 2 − 4 = 531)
  addH:35,      // 문 높이 = 몸통 높이 + 35  (2120 + 35 = 2155)
  rowGap:4,     // 락카장처럼 단마다 문: 문 높이 = 단 칸 높이 − 4 (900 → 896). 업자 기준 없음, 확인 필요 (2026-12-09)
  step:.5};
const snap=(x,s)=>Math.round(x/s)*s;
WR.fromForm=function(S){
  const W=[], shoe=S.type==='shoe', lock=S.type==='locker', D=shoe?WR.DEF_SHOE:lock?WR.DEF_LOCKER:WR.DEF, DI=shoe?'신발장 선반':lock?WR.LOCKER_IN:'긴 옷 (봉 1개)';
  const rows=lock?Math.max(1,Math.min(4,num(S.rows)||D.rows)):1;
  const H=num(S.H)||D.H, top=num(S.top)??D.top, base=num(S.base)??D.base, dep=num(S.D)||D.D, fl=num(S.fl)||0, fr=num(S.fr)||0;
  if(!num(S.H)) W.push(`전체 높이가 없어 ${D.H}으로 그렸어요.`);
  const units=[]; let x=fl; const bh0=H-top-base;
  (S.units||[]).filter(u=>num(u.w)).forEach((u,i)=>{ const w=num(u.w), d=WR.DOORS.includes(u.doors)?u.doors:(w>=700?'문 2짝':'문 1짝');
    const n=d==='문 2짝'?2:d==='문 1짝'?1:0, inner=u.in===WR.LOCKER_IN_OLD?WR.LOCKER_IN:WR.INNER[u.in]?u.in:DI, secs=WR.secs(u,bh0);
    if(!WR.INNER[u.in]&&!secs) W.push(`${i+1}번 칸(${w}) 내부 구성이 없어 '${DI}'으로 그렸어요.`);
    units.push({idx:i+1,w,x0:x,x1:x+w,n,rows,doors:d,hinge:u.h==='R'?'R':'L',inner,secs,label:secs?secs.map(WR.secText).join(' / '):inner}); x+=w; });
  const sum=x+fr, Wt=num(S.W)||sum;
  if(!num(S.W)&&sum) W.push(`전체 폭이 없어 칸 합계 ${sum}으로 그렸어요.`);
  const job={kind:'wardrobe',type:shoe?'shoe':lock?'locker':'wardrobe',typeName:shoe?'신발장':lock?'락카장':'붙박이장',lift:shoe,locker:lock,rows,
    nameL:shoe||lock?'몰딩':'휠라', nameR:shoe?'몰딩':lock?'EP':'휠라', nameB:shoe?'아래 띄움':lock?'아래 몰딩':'걸레받이',meta:{site:S.site||'현장 미입력',company:S.company||'',date:S.date||'',room:S.room||''},
    W:Wt,H,top,base,D:dep,fl,fr,bodyH:H-top-base,units,sum,warnings:W,src:S,
    opts:{door:Object.keys(KD.FIN).find(k=>KD.FIN[k].name===(S.fin||{}).door)||'wg', body:WR.BODY_FORM[(S.fin||{}).body]||'white', handle:KD.HANDLES&&KD.HANDLES[(S.fin||{}).handle]||'channel'}};
  job.issues=WR.issues(S,job);
  return job;
};

/* 문짝 크기 */
WR.doors=function(job){
  const R=WR.RULES, rows=[];
  for(const u of job.units) for(const s of WR.slots(job,u)){ const j=s.j;
    const W=snap(u.w/u.n-R.perDoorW,R.step), H=s.R>1?snap(s.zb-s.za-R.rowGap,R.step):snap(job.bodyH+R.addH,R.step);
    rows.push({no:`${u.idx}-${s.k+1}`,unit:u.idx,i:s.k,row:s.r,W,H,hinge:u.n===1?(u.hinge==='R'?'우':'좌'):(j===0?'좌':'우'),slot:u.w,why:`${u.w} ÷ ${u.n} − ${R.perDoorW} / ${s.R>1?`칸 ${s.zb-s.za} − ${R.rowGap}`:`${job.bodyH} + ${R.addH}`}`,x0:u.x0+u.w*j/u.n,x1:u.x0+u.w*(j+1)/u.n,za:s.za,zb:s.zb,zc:s.zc,hh:s.hh}); }
  return rows;
};
/* 문 자리: 단(rows)마다 위에서부터, 단 안에서 왼쪽부터. za · zb = 몸통 바닥 기준 문 자리 아래 · 위, zc · hh = 3D · 정면도 문 가운데 높이 · 그릴 높이 */
WR.slots=function(job,u){ const R=u.rows||1, bh=job.bodyH, out=[]; let k=0;
  for(let r=0;r<R;r++){ const zb=Math.round(bh-bh*r/R), za=Math.round(bh-bh*(r+1)/R);
    for(let j=0;j<u.n;j++) out.push({r,j,k:k++,R,za,zb,zc:R>1?(za+zb)/2:bh/2,hh:R>1?zb-za-4:bh+31}); }
  return out; };

/* 빠진 정보 (주방 issues.js와 같은 모양: lvl · k · msg · fix · draw) */
WR.issues=function(S,job){
  const out=[], add=(lvl,k,msg,fix,draw='')=>out.push({lvl,k,msg,fix,draw}), D=S.type==='shoe'?WR.DEF_SHOE:S.type==='locker'?WR.DEF_LOCKER:WR.DEF;
  if(!String(S.site||'').trim()) add('must','site','현장(아파트 · 동호수)이 비어 있어요.','도면 제목이 "현장 미입력"으로 나가요.');
  if(!String(S.company||'').trim()) add('check','company','업체명이 비어 있어요.','도면 표제란 업체 칸이 비어요.');
  if(!num(S.W)) add('must','W','전체 폭(벽에서 벽까지)이 비어 있어요.','칸 합계를 전체 폭으로 그렸어요. 실제 벽이 더 넓으면 남는 자리가 안 나와요.','전체 폭 미측정 → 칸 합계 기준');
  else if(num(S.W)<1000) add('must','W',`전체 폭 ${num(S.W)} — mm로 적어주세요 (예: 342cm → 3420).`,`${num(S.W)}mm로 그렸어요.`);
  if(!num(S.H)) add('must','H','전체 높이(바닥에서 천장까지)가 비어 있어요. 문 높이가 여기서 정해져요.',`${D.H}으로 그렸어요. 실제와 다르면 문 높이가 달라져요.`,`높이 미측정 → ${D.H} 기준`);
  else if(num(S.H)<1500) add('must','H',`전체 높이 ${num(S.H)} — mm로 적어주세요 (예: 228cm → 2280).`,`${num(S.H)}mm로 그렸어요.`);
  if(num(S.top)==null) add('check','top','상부 몰딩(천장 쪽 막음) 높이가 비어 있어요. 없으면 0을 적어주세요.',`${D.top}으로 그렸어요.`);
  if(num(S.base)==null) add('check','base',S.type==='shoe'?'아래 띄움(바닥 ↔ 장 밑) 높이가 비어 있어요.':S.type==='locker'?'아래 몰딩(바닥 쪽) 높이가 비어 있어요. 없으면 0을 적어주세요.':'걸레받이(바닥 쪽) 높이가 비어 있어요. 없으면 0을 적어주세요.',`${S.type==='shoe'?WR.DEF_SHOE.base:S.type==='locker'?WR.DEF_LOCKER.base:D.base}으로 그렸어요.`);
  if(!num(S.D)) add('check','D','깊이가 비어 있어요.',`${D.D}으로 그렸어요.`);
  const us=(S.units||[]);
  if(!us.some(u=>num(u.w))) add('must','units.0.w','칸이 하나도 없어요. 왼쪽부터 칸 폭을 적어주세요.','장 없이 벽만 그렸어요.');
  us.forEach((u,i)=>{ const w=num(u.w);
    if(w&&w<150) add('must',`units.${i}.w`,`${i+1}번 칸 폭 ${w} — mm 맞나요? (예: 107cm → 1070)`,`${w}mm로 그렸어요.`);
    const hasSec=(u.sec||[]).some(s=>s&&(num(s.h)||s.rod==='있음'||num(s.dn)||num(s.sh)));
    if(w&&hasSec){ const bh=(num(S.H)||D.H)-(num(S.top)??D.top)-(num(S.base)??D.base), L=u.sec.filter(Boolean), fx=L.reduce((a,s)=>a+(num(s.h)||0),0), bl=L.some(s=>!num(s.h));
      if(bl?fx>=bh:fx!==bh) add('must',`units.${i}.sec`,`${i+1}번 칸 나누기 높이 합계 ${fx} / 몸통 ${bh} → ${bh>fx?(bh-fx)+' 남음':(fx-bh)+' 넘침'}. 마지막 칸 높이를 비우면 남는 만큼 자동이에요.`,'적은 높이대로 그렸어요.');
      for(const s of L) if(num(s.dn)&&num(s.dh)&&num(s.h)&&num(s.dn)*num(s.dh)>num(s.h)) add('must',`units.${i}.sec`,`${i+1}번 칸 서랍 ${num(s.dn)}×${num(s.dh)}가 구역 높이 ${num(s.h)}보다 커요.`,'적은 대로 그렸어요.'); }
    if(w&&!u.in&&!hasSec) add('must',`units.${i}.in`,`${i+1}번 칸(${w}) 내부 구성을 안 골랐어요 (긴 옷 / 2단 / 선반 …).`,S.type==='shoe'?`'신발장 선반'으로 그렸어요.`:S.type==='locker'?`'${WR.LOCKER_IN}'으로 그렸어요.`:`'긴 옷 (봉 1개)'로 그렸어요.`);
    if(w&&u.doors==='문 1짝'&&w>650) add('check',`units.${i}.doors`,`${i+1}번 칸 ${w}에 문 1짝이면 문 폭이 ${w-4}로 넓어요. 2짝 아닌가요?`,'적은 대로 그렸어요.');
    if(!w&&(u.in||u.doors)) add('must',`units.${i}.w`,`${i+1}번 칸 폭이 비어 있어요.`,'그 칸은 빠지고 그렸어요.'); });
  if(job&&num(S.W)&&job.sum&&job.sum!==num(S.W)){ const d=num(S.W)-job.sum;
    add('must','fl',`폭 합계가 안 맞아요: ${job.nameL} ${job.fl} + 칸 ${job.sum-job.fl-job.fr} + ${job.nameR} ${job.fr} = ${job.sum} / 전체 ${num(S.W)} → ${d>0?d+' 남음':(-d)+' 넘침'}. 남는 만큼 휠라(마감 막음)로 메우나요?`,
      d>0?'남는 자리를 빈칸으로 그렸어요.':'벽을 넘어가게 그렸어요.'); }
  const f=S.fin||{};
  if(!f.door) add('must','fin.door','문 색을 안 골랐어요.',`${KD.FIN.wg.name}으로 그렸어요.`,`문 색 미정 → ${KD.FIN.wg.name}로 표시`);
  else if(!Object.values(KD.FIN).some(x=>x.name===f.door)) add('check','fin.etc',`문 색 '${f.door}'은 도면 색 목록에 없어요.`,'백색 유광으로 그렸어요.');
  if(!f.body) add('check','fin.body','속장(몸통 안쪽) 색을 안 골랐어요.','백색으로 그렸어요.');
  const memo=[S.memo,...us.map(u=>u.memo)].filter(Boolean).join(' ');
  if(/서랍|선반|봉|옷걸이|2단/.test(memo)&&us.every(u=>(!u.in||u.in==='빈칸 (메모 참고)')&&!(u.sec||[]).length)) add('must','units.0.in','메모에 내부 구성(서랍 · 선반 · 봉)이 적혀 있어요. 메모는 도면에 안 들어가니 칸마다 내부 구성을 골라주세요.','메모는 무시하고 그렸어요.');
  return out;
};

/* ---------- 2D 도면 ---------- */
const INK='#1b2427', DIM='#1d5c74';
const css=`<style>.wt{font:500 46px 'IBM Plex Sans KR',sans-serif;fill:#1b2427}.wts{font:500 44px 'IBM Plex Sans KR',sans-serif;fill:#5a676c}.wtn{font:500 52px 'IBM Plex Mono',monospace;fill:${DIM}}.wttl{font:700 80px 'IBM Plex Sans KR',sans-serif;fill:#1b2427}.wttl2{font:500 40px 'IBM Plex Sans KR',sans-serif;fill:#6a7478}</style>`;
const dimH=(xs,y,ext)=>{ let s=`<line x1="${xs[0]}" y1="${y}" x2="${xs[xs.length-1]}" y2="${y}" stroke="${DIM}" stroke-width="3"/>`;
  xs.forEach(x=>{ s+=`<line x1="${x}" y1="${ext}" x2="${x}" y2="${y+(y>ext?20:-20)}" stroke="${DIM}" stroke-width="2"/><line x1="${x-14}" y1="${y+14}" x2="${x+14}" y2="${y-14}" stroke="${DIM}" stroke-width="4"/>`; });
  for(let i=1;i<xs.length;i++){ const w=xs[i]-xs[i-1]; if(w>0) s+=`<text class="wtn" x="${(xs[i]+xs[i-1])/2}" y="${y-14}" text-anchor="middle"${w<160?` style="font-size:30px"`:''}>${Math.round(w)}</text>`; } return s; };
const dimV=(zs,x,ext,Y)=>{ let s=`<line x1="${x}" y1="${Y(zs[0])}" x2="${x}" y2="${Y(zs[zs.length-1])}" stroke="${DIM}" stroke-width="3"/>`;
  zs.forEach(z=>{ s+=`<line x1="${ext}" y1="${Y(z)}" x2="${x+20}" y2="${Y(z)}" stroke="${DIM}" stroke-width="2"/><line x1="${x-14}" y1="${Y(z)+14}" x2="${x+14}" y2="${Y(z)-14}" stroke="${DIM}" stroke-width="4"/>`; });
  for(let i=1;i<zs.length;i++){ const h=zs[i]-zs[i-1]; if(h>0){ const m=(Y(zs[i])+Y(zs[i-1]))/2; s+=`<text class="wtn" x="${x+18}" y="${m}" transform="rotate(-90 ${x+18} ${m})" text-anchor="middle"${h<120?` style="font-size:28px"`:''}>${h}</text>`; } } return s; };
function footer(job,st,x,y,w){
  const cells=[['현장',job.meta.site],['방',job.meta.room||'-'],['업체',job.meta.company||'-'],['문 색',KD.FIN[st.door].name],['속장',WR.BODY[st.body].name.replace(' (속장)','')],['작성일',job.meta.date||'-']];
  const cw=w/cells.length; let o=`<rect x="${x}" y="${y}" width="${w}" height="140" fill="#fff" stroke="${INK}" stroke-width="4"/>`;
  cells.forEach(([k,v],i)=>{ const cx=x+i*cw; if(i) o+=`<line x1="${cx}" y1="${y}" x2="${cx}" y2="${y+140}" stroke="${INK}" stroke-width="2"/>`;
    o+=`<text class="wts" x="${cx+20}" y="${y+48}">${esc(k)}</text><text class="wt" x="${cx+20}" y="${y+108}">${esc(String(v).slice(0,12))}</text>`; });
  return o;
}
function notes(job,st,x,w){
  const items=st.notes===false?[]:(job.issues||[]).filter(i=>i.draw).map(i=>i.draw); if(!items.length) return {h:0,svg:()=>''};
  const per=Math.max(10,Math.floor((w-80)/52)), lines=[]; let cur='';
  for(const it of items){ const a=(cur?' · ':'')+it; if(cur&&(cur+a).length>per){ lines.push(cur); cur=it; } else cur+=a; } if(cur) lines.push(cur);
  const h=120+lines.length*70;
  return {h:h+40,svg:y=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff6e6" stroke="#c98a2b" stroke-width="4"/><text class="wt" x="${x+26}" y="${y+66}" style="fill:#8a5a12;font-weight:700">참고 · 현장 확인 전이라 아래 기준으로 그렸어요</text>`
    +lines.map((l,i)=>`<text class="wts" x="${x+26}" y="${y+134+i*70}" style="fill:#5c4a2e;font-size:44px">${esc(l)}</text>`).join('')};
}
const lum=hex=>{ const n=parseInt(hex.slice(1),16); return ((n>>16)*.3+((n>>8)&255)*.59+(n&255)*.11); };

/* view: 'front' 문 닫힘 · 'inside' 문 연 내부 */
WR.elev=function(job,st,view){
  const H=job.H, Y=z=>H-z, z0=job.base, z1=job.base+job.bodyH, door=KD.FIN[st.door], body=WR.BODY[st.body];
  const dk=lum(door.color)<110, seam=dk?'#0d0f10':'#5f686c'; let s='';
  s+=`<rect x="-300" y="-200" width="${job.W+600}" height="${H+200}" fill="#eceae4"/>`; // 벽
  s+=`<line x1="-300" y1="0" x2="${job.W+300}" y2="0" stroke="${INK}" stroke-width="5"/><line x1="-300" y1="${H}" x2="${job.W+300}" y2="${H}" stroke="${INK}" stroke-width="6"/>`;
  s+=`<text class="wts" x="-280" y="-20">천장</text><text class="wts" x="-280" y="${H+50}">바닥</text>`;
  // 몰딩 · 걸레받이 · 휠라 (문 색)
  if(job.top) s+=`<rect x="0" y="0" width="${job.W}" height="${job.top}" fill="${door.color}" stroke="${INK}" stroke-width="3"/>`;
  if(job.base&&!job.lift) s+=`<rect x="0" y="${Y(job.base)}" width="${job.W}" height="${job.base}" fill="${job.locker?door.color:dk?'#2a2d2f':'#d4d6d4'}" stroke="${INK}" stroke-width="3"/>`;
  if(job.fl) s+=`<rect x="0" y="${Y(z1)}" width="${job.fl}" height="${job.lift?z1:job.bodyH}" fill="${door.color}" stroke="${INK}" stroke-width="3"/>`;
  if(job.fr) s+=`<rect x="${job.W-job.fr}" y="${Y(z1)}" width="${job.fr}" height="${job.lift?z1:job.bodyH}" fill="${door.color}" stroke="${INK}" stroke-width="3"/>`;
  const gapEnd=job.sum<job.W?[job.sum-job.fr,job.W-job.fr]:null;
  if(gapEnd&&gapEnd[1]>gapEnd[0]) s+=`<rect x="${gapEnd[0]}" y="${Y(z1)}" width="${gapEnd[1]-gapEnd[0]}" height="${job.bodyH}" fill="#fbe9d0" stroke="#c98a2b" stroke-dasharray="20 12" stroke-width="3"/>`;
  const drs=WR.doors(job);
  for(const u of job.units){
    s+=`<rect x="${u.x0}" y="${Y(z1)}" width="${u.w}" height="${job.bodyH}" fill="${body.color}" stroke="${INK}" stroke-width="4"/>`;
    if(view==='inside'||!u.n){ // 내부
      for(const p of WR.parts(u,job.bodyH)){
        if(p.k==='shelf') s+=`<rect x="${u.x0+18}" y="${Y(z0+p.z)-9}" width="${u.w-36}" height="18" fill="${body.color}" stroke="${INK}" stroke-width="3"/>`;
        if(p.k==='rod'){ s+=`<line x1="${u.x0+40}" y1="${Y(z0+p.z)}" x2="${u.x1-40}" y2="${Y(z0+p.z)}" stroke="#7d8488" stroke-width="10" stroke-linecap="round"/>`;
          // 옷걸이 실루엣
          const hang=Math.min(900,p.z-(WR.parts(u,job.bodyH).filter(q=>q.k!=='rod'&&(q.z??q.z1)<p.z).reduce((a,q)=>Math.max(a,q.z??q.z1),0))-80);
          for(let x=u.x0+90;x<u.x1-60;x+=110) s+=`<path d="M${x} ${Y(z0+p.z)} l-40 60 v${Math.max(100,hang-60)} h80 v-${Math.max(100,hang-60)} z" fill="none" stroke="#b5bbbe" stroke-width="2"/>`; }
        if(p.k==='drawer'){ s+=`<rect x="${u.x0+22}" y="${Y(z0+p.z1)}" width="${u.w-44}" height="${p.z1-p.z0}" fill="${door.color}" stroke="${INK}" stroke-width="3"/><line x1="${u.x0+u.w/2-80}" y1="${Y(z0+p.z1)+30}" x2="${u.x0+u.w/2+80}" y2="${Y(z0+p.z1)+30}" stroke="${seam}" stroke-width="6"/>`; }
      }
      s+=`<text class="wts" x="${(u.x0+u.x1)/2}" y="${Y(z1)+90}" text-anchor="middle">${esc(u.label)}</text>`;
    }
    if(view==='front'&&u.n){ for(const d of drs.filter(d=>d.unit===u.idx)){
      const a=d.x0+2, b=d.x1-2, dt=Y(z0+d.zc+d.hh/2), db=Y(z0+d.zc-d.hh/2); s+=`<rect x="${a}" y="${dt}" width="${b-a}" height="${d.hh}" fill="${door.color}" stroke="${seam}" stroke-width="4"/>`;
      // 손잡이: 문 가운데 높이, 여는 쪽 끝 (단마다 문이면 그 문 가운데)
      const hx=d.hinge==='좌'?b-50:a+50, hz=Y(z0+(job.rows>1?d.zc:1050));
      if(job.locker){ const kx=d.hinge==='좌'?b-55:a+55, ky=dt+130; s+=`<circle cx="${kx}" cy="${ky}" r="28" fill="#c9cdcf" stroke="#4a5256" stroke-width="4"/><rect x="${kx-4}" y="${ky-16}" width="8" height="32" fill="#2b2f31"/>`; } // 열쇠 구멍
      if(st.handle==='bar') s+=`<line x1="${hx}" y1="${hz-180}" x2="${hx}" y2="${hz+180}" stroke="${dk?'#c9cdcf':'#4a5256'}" stroke-width="16" stroke-linecap="round"/>`;
      else if(st.handle!=='none') s+=`<line x1="${d.hinge==='좌'?b-6:a+6}" y1="${hz-260}" x2="${d.hinge==='좌'?b-6:a+6}" y2="${hz+260}" stroke="${dk?'#0d0f10':'#8a9296'}" stroke-width="12"/>`;
      // 여는 방향 점선
      const tip=d.hinge==='좌'?a:b, ex=d.hinge==='좌'?b:a; s+=`<path d="M${ex} ${dt+37}L${tip} ${(dt+db)/2}L${ex} ${db-37}" fill="none" stroke="${dk?'#6c7376':'#9aa2a5'}" stroke-width="3" stroke-dasharray="16 12"/>`;
      const ly=job.rows>1?Y(z0+d.zc-d.hh*.25):Y(z0+700), lw=Math.min(320,b-a-10), fs=Math.min(46,lw/5.6);
      s+=`<rect x="${(a+b)/2-lw/2}" y="${ly-56}" width="${lw}" height="84" fill="#fff" fill-opacity=".85"/><text class="wtn" x="${(a+b)/2}" y="${ly+6}" text-anchor="middle" style="font-size:${fs}px">${KD.fmtmm?KD.fmtmm(d.W):d.W}×${KD.fmtmm?KD.fmtmm(d.H):d.H}</text>`; } }
  }
  // 치수
  const xs=[0]; if(job.fl) xs.push(job.fl); for(const u of job.units) xs.push(u.x1); if(job.fr) xs.push(job.sum); if(job.sum!==job.W) xs.push(job.W);
  s+=dimH(xs,H+180,H+20)+dimH([0,job.W],H+360,H+180);
  const zs=[0]; if(job.base) zs.push(job.base); zs.push(z1); if(job.top) zs.push(H); s+=dimV(zs,job.W+160,job.W+20,Y)+dimV([0,H],job.W+330,job.W+160,Y);
  const x0=-450, y0=-520, W=job.W+1000, nb=notes(job,st,x0+40,W-80), HH=H+1100+nb.h;
  const head=`<text class="wttl" x="${x0+40}" y="${y0+120}">${view==='front'?'정면도':'내부도'}</text><text class="wttl2" x="${x0+(view==='front'?460:460)}" y="${y0+120}">${view==='front'?'문 닫은 모습 · 숫자 = 실제 문 크기 (폭 × 높이) · 점선 꼭짓점 = 경첩 쪽':'문을 뗀 모습 · 선반 · 옷봉 · 서랍 구성'}</text>`;
  return `<svg viewBox="${x0} ${y0} ${W} ${HH}" xmlns="http://www.w3.org/2000/svg"><rect x="${x0}" y="${y0}" width="${W}" height="${HH}" fill="#fbfaf6"/>${css}${head}${s}${nb.svg(y0+HH-190-nb.h)}${footer(job,st,x0+40,y0+HH-190,W-80)}</svg>`;
};

/* 평면도: 위에서 본 모습 · 문 여는 반경 */
WR.plan=function(job,st){
  const D=job.D, door=KD.FIN[st.door]; let s='';
  s+=`<rect x="-200" y="-150" width="${job.W+400}" height="150" fill="url(#h)" stroke="${INK}" stroke-width="4"/>`;
  s+=`<rect x="-200" y="-150" width="200" height="${D+900}" fill="url(#h)" stroke="${INK}" stroke-width="4"/><rect x="${job.W}" y="-150" width="200" height="${D+900}" fill="url(#h)" stroke="${INK}" stroke-width="4"/>`;
  s+=`<rect x="0" y="0" width="${job.W}" height="${D}" fill="${WR.BODY[st.body].color}" stroke="${INK}" stroke-width="4"/>`;
  for(const u of job.units) s+=`<line x1="${u.x1}" y1="0" x2="${u.x1}" y2="${D}" stroke="${INK}" stroke-width="3"/>`;
  if(job.fl) s+=`<rect x="0" y="0" width="${job.fl}" height="${D}" fill="${door.color}" stroke="${INK}" stroke-width="3"/>`;
  if(job.fr) s+=`<rect x="${job.W-job.fr}" y="0" width="${job.fr}" height="${D}" fill="${door.color}" stroke="${INK}" stroke-width="3"/>`;
  for(const d of WR.doors(job).filter(d=>!d.row)){ const L=d.hinge==='좌', hx=L?d.x0:d.x1, r=d.x1-d.x0; /* 단마다 문이면 맨 위 단만 (평면도는 위에서 봄) */
    s+=`<rect x="${d.x0+2}" y="${D}" width="${r-4}" height="20" fill="${door.color}" stroke="${INK}" stroke-width="3"/>`;
    s+=`<path d="M${hx} ${D+20} L${hx} ${D+20+r} A${r} ${r} 0 0 ${L?0:1} ${L?hx+r:hx-r} ${D+20}" fill="none" stroke="#9aa2a5" stroke-width="3" stroke-dasharray="14 10"/>`; }
  for(const u of job.units) s+=`<text class="wts" x="${(u.x0+u.x1)/2}" y="${D/2+14}" text-anchor="middle">${u.idx}번 · ${esc(u.secs?'칸 나눔':u.inner.replace(/ \(.*\)/,''))}</text>`;
  const xs=[0]; if(job.fl) xs.push(job.fl); for(const u of job.units) xs.push(u.x1); if(job.fr) xs.push(job.sum); if(job.sum!==job.W) xs.push(job.W);
  s+=dimH(xs,-260,-150)+dimH([0,job.W],-420,-260);
  const Y=z=>z; s+=dimV([0,D],-330,-200,z=>z);
  const maxR=Math.max(0,...WR.doors(job).map(d=>d.x1-d.x0));
  const x0=-650, y0=-760, W=job.W+1300, nb=notes(job,st,x0+40,W-80), HH=D+maxR+1300+nb.h;
  const head=`<text class="wttl" x="${x0+40}" y="${y0+120}">평면도</text><text class="wttl2" x="${x0+460}" y="${y0+120}">위에서 본 모습 · 깊이 ${D} · 점선 = 문 여는 자리</text>`;
  return `<svg viewBox="${x0} ${y0} ${W} ${HH}" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="h" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="40" stroke="#9aa2a5" stroke-width="6"/></pattern></defs><rect x="${x0}" y="${y0}" width="${W}" height="${HH}" fill="#fbfaf6"/>${css}${head}${s}${nb.svg(y0+HH-190-nb.h)}${footer(job,st,x0+40,y0+HH-190,W-80)}</svg>`;
};

/* ---------- 3D (three r128) ---------- */
WR.view3d=function(el){
  const T=window.THREE; if(!T) return null;
  const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}); r.setPixelRatio(Math.min(2,window.devicePixelRatio||1)); r.outputEncoding=T.sRGBEncoding;
  r.toneMapping=T.ACESFilmicToneMapping; r.toneMappingExposure=.9; r.shadowMap.enabled=true; r.shadowMap.type=T.PCFShadowMap;
  el.appendChild(r.domElement);
  /* 2026-12-01 실사 느낌 (주방 3D와 같은 방향): 실내 반사, 부드러운 그림자, 나무 바닥, 테두리선 없음 */
  const scene=new T.Scene(); scene.background=new T.Color(0xe9e6e1);
  { const pm=new T.PMREMGenerator(r), env=new T.Scene(); env.add(new T.Mesh(new T.BoxGeometry(12,6,12),new T.MeshBasicMaterial({color:0x55524d,side:T.BackSide})));
    for(const [x,y,z,w,h,k] of [[0,2.95,0,5,3.5,2.6],[5.9,1.6,0,3,2.2,1.2],[-5.9,1.8,2,3,2,.9],[0,1.5,5.9,4.5,2.2,1.3]]){ const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(k,k*.98,k*.94),side:T.DoubleSide})); m.position.set(x,y,z); m.lookAt(0,1,0); env.add(m); }
    scene.environment=pm.fromScene(env,.04).texture; }
  const cam=new T.PerspectiveCamera(40,1,10,40000), ctl=new T.OrbitControls(cam,r.domElement); ctl.enableDamping=true; ctl.maxPolarAngle=Math.PI*.49;
  scene.add(new T.HemisphereLight(0xfffaf2,0x8a7a66,.3)); const sun=new T.DirectionalLight(0xfff4e6,.85); sun.position.set(1200,5200,3800); sun.castShadow=true; scene.add(sun);
  sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-4000,right:4000,top:4000,bottom:-4000,near:100,far:14000}); sun.shadow.bias=-.0005; sun.shadow.radius=5;
  let grp=null, doors=[], open=true, job=null, plain=false, lastSt=null, gapBack=null;
  const seamM=new T.LineBasicMaterial({color:0x1a1a1a,transparent:true,opacity:.8});
  const col=h=>new T.Color(h).convertSRGBToLinear();
  const mat=(h,o={})=>plain?new T.MeshStandardMaterial({color:col(h),roughness:1,toneMapped:false}):new T.MeshPhysicalMaterial({color:col(h),roughness:o.r??.7,metalness:o.m??0,clearcoat:o.cc||0,clearcoatRoughness:.05});
  // 원목 마루 (1200 × 200). 텍스처 한 장 = 2400 × 1200mm
  const wood=(()=>{ const c=document.createElement('canvas'); c.width=1024; c.height=512; const g=c.getContext('2d'); let s=7; const rn=()=>(s=(s*16807)%2147483647)/2147483647, ph=512/6;
    for(let i=0;i<6;i++){ const off=(i%2?.5:0)+rn()*.3; for(let k=-1;k<3;k++){ const x0=(k+off)*512, l=41+rn()*6, hue=28+rn()*4; g.fillStyle=`hsl(${hue},30%,${l}%)`; g.fillRect(x0,i*ph,512,ph);
      for(let n=0;n<26;n++){ g.strokeStyle=`hsla(${hue-4},40%,${l-10-rn()*8}%,${.15+rn()*.2})`; g.lineWidth=.6+rn()*1.4; const y=i*ph+rn()*ph; g.beginPath(); g.moveTo(x0,y); g.bezierCurveTo(x0+150,y+(rn()-.5)*8,x0+360,y+(rn()-.5)*8,x0+512,y); g.stroke(); }
      g.fillStyle='rgba(60,40,25,.35)'; g.fillRect(x0,i*ph,1.2,ph); } g.fillStyle='rgba(60,40,25,.3)'; g.fillRect(0,i*ph,1024,1.2); }
    const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; t.wrapS=t.wrapT=T.RepeatWrapping; t.anisotropy=8; return t; })();
  const lineM=new T.LineBasicMaterial({color:0x333333,toneMapped:false}), dimM=new T.LineBasicMaterial({color:0x111111,toneMapped:false});
  const box=(w,h,d,m,x,y,z,g)=>{ const nol=g==='nol'; if(nol) g=null; const b=new T.Mesh(new T.BoxGeometry(w,h,d),m); b.position.set(x,y,z); b.castShadow=b.receiveShadow=!plain; (g||grp).add(b);
    if(plain&&!nol) b.add(new T.LineSegments(new T.EdgesGeometry(b.geometry),lineM)); return b; };
  /* 3D 오더 글자 (주방 ftext와 같은 규칙: 테두리 · 번짐 없음, 톤매핑 끔, 굵게) — 앞면(+z)을 보는 글자판 */
  function ftext(t,x,y,z,h,o={}){ const fs=200, F=`${(o.w||800)>=700?'bold':'600'} ${fs}px 'Segoe UI','Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR',sans-serif`;
    const c=document.createElement('canvas'), g=c.getContext('2d'); g.font=F; const tw=Math.ceil(g.measureText(t).width)+40; c.width=tw; c.height=Math.round(fs*1.3);
    g.font=F; g.fillStyle=o.c||'#111'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(t,tw/2,c.height/2);
    const tx=new T.CanvasTexture(c); tx.encoding=T.sRGBEncoding; tx.anisotropy=r.capabilities.getMaxAnisotropy();
    const k=h*1.3/c.height, m=new T.Mesh(new T.PlaneGeometry(tw*k,c.height*k),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,toneMapped:false}));
    m.position.set(x,y,z); if(o.rot) m.rotation.z=o.rot; m.renderOrder=5; grp.add(m); return m; }
  const ln=(pts,m=dimM)=>grp.add(new T.Line(new T.BufferGeometry().setFromPoints(pts.map(p=>new T.Vector3(...p))),m));
  function build(j,st,o={}){ if(o.plain!==undefined) plain=!!o.plain; job=j; lastSt=st; if(grp) scene.remove(grp); grp=new T.Group(); scene.add(grp); doors=[];
    r.setPixelRatio(plain?Math.min(Math.max(window.devicePixelRatio||1,2),3):Math.min(2,window.devicePixelRatio||1)); size();
    scene.background=new T.Color(plain?0xffffff:0xe9e6e1); r.shadowMap.enabled=!plain;
    const F=KD.FIN[st.door], dm=plain?mat('#fbfbfa'):mat(F.color,{r:F.rough??.5,cc:F.cc}), bm=plain?mat('#ececea'):mat(WR.BODY[st.body].color,{r:.55}), wall=mat(plain?'#f4f4f2':'#efece6',{r:.95});
    const W=j.W, H=j.H, D=j.D, z0=j.base, bh=j.bodyH, cx=W/2, FR=D+20; // FR = 문 앞면
    const ddm=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.3,depthWrite:false,toneMapped:false}); // 3D 오더 문: 열린 채 반투명
    const fw=W+1600, fd=D+2600;
    if(plain) box(fw,10,fd,mat('#f1f1ef'),cx,-5,fd/2-200,'nol');
    else { const ft=wood.clone(); ft.needsUpdate=true; ft.repeat.set(fw/2400,fd/1200); box(fw,10,fd,new T.MeshStandardMaterial({map:ft,roughness:.45}),cx,-5,fd/2-200);
      const cm=mat('#f7f6f2',{r:1}); cm.emissive=new T.Color(0x8d8a86); const cl=new T.Mesh(new T.PlaneGeometry(fw,FR),cm); cl.rotation.x=Math.PI/2; cl.position.set(cx,H+1,FR/2); grp.add(cl); } // 천장 (아래에서만 보임)
    // 옆벽은 장 앞면까지만 (예전엔 300 더 나와서 휠라 자리에 판이 튀어나온 것처럼 보였음, 덕산 안방 2026-12-02)
    box(W+1600,H,20,wall,cx,H/2,-10,plain?'nol':undefined); if(!plain){ box(20,H,FR,wall,-10,H/2,FR/2); box(20,H,FR,wall,W+10,H/2,FR/2); }
    // 몰딩 · 휠라는 문 앞면과 같은 면 (마감판)
    if(j.top) box(W,j.top,FR-10,dm,cx,H-j.top/2,(FR+10)/2);
    if(j.base&&!j.lift) box(W,j.base,j.locker?FR-10:D-40,j.locker?dm:plain?mat('#d9d9d6'):mat(lum(F.color)<110?'#2a2d2f':'#cfd1cf'),cx,j.base/2,j.locker?(FR+10)/2:(D-40)/2); /* 락카장 아래 몰딩 = 문 색 마감판 */
    { const fh=j.lift?H-j.top:bh, fy=j.lift?fh/2:z0+bh/2; /* 신발장: 옆판(지지대)이 바닥까지 */ if(j.fl) box(j.fl,fh,FR-10,dm,j.fl/2,fy,(FR+10)/2); if(j.fr) box(j.fr,fh,FR-10,dm,W-j.fr/2,fy,(FR+10)/2); }
    /* 신발장 아래 띄움 = 빈 공간 (2026-12-02): 3D 오더는 연파랑 판 + X선, 실사는 바닥 그늘 + 뒷벽 어둡게 → 떠 있는 게 잘 보이게 */
    if(j.lift&&j.base){ const lx0=j.fl||0, lx1=W-(j.fr||0), lw=lx1-lx0, lc=(lx0+lx1)/2;
      if(plain){ const pm=new T.MeshBasicMaterial({color:0xdcebf5,transparent:true,opacity:.85,toneMapped:false,side:T.DoubleSide}); const p=new T.Mesh(new T.PlaneGeometry(lw,j.base),pm); p.position.set(lc,j.base/2,FR-15); grp.add(p);
        const xm=new T.LineBasicMaterial({color:0x5b8fb0}); for(const [a,b] of [[[lx0,0],[lx1,j.base]],[[lx0,j.base],[lx1,0]]]) grp.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(a[0],a[1],FR-14),new T.Vector3(b[0],b[1],FR-14)]),xm)); }
      else { const sm=new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.22,depthWrite:false}); const s=new T.Mesh(new T.PlaneGeometry(lw,D),sm); s.rotation.x=-Math.PI/2; s.position.set(lc,1,D/2); grp.add(s);
        const bm=new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.12,depthWrite:false}); const b=new T.Mesh(new T.PlaneGeometry(lw,j.base),bm); b.position.set(lc,j.base/2,1); grp.add(b); } }
    const T18=18, inner=D-20;
    for(const u of j.units){ const ux=(u.x0+u.x1)/2;
      box(u.w,bh,T18,bm,ux,z0+bh/2,T18/2); box(T18,bh,inner,bm,u.x0+T18/2,z0+bh/2,inner/2); box(T18,bh,inner,bm,u.x1-T18/2,z0+bh/2,inner/2);
      box(u.w,T18,inner,bm,ux,z0+T18/2,inner/2); box(u.w,T18,inner,bm,ux,z0+bh-T18/2,inner/2);
      for(const p of WR.parts(u,bh)){
        if(p.k==='shelf') box(u.w-2*T18,T18,inner-20,bm,ux,z0+p.z,inner/2);
        if(p.k==='rod'){ /* 옷봉: 크기보다 잘 보이게 (2026-12-02) — 굵고 진한 색 + 양 끝 받침, 3D 오더는 검정 */
          const L=u.w-2*T18, rm=plain?new T.MeshBasicMaterial({color:0x222222,toneMapped:false}):mat('#2f3438',{r:.35,m:.6});
          const c=new T.Mesh(new T.CylinderGeometry(20,20,L,20),rm); c.rotation.z=Math.PI/2; c.position.set(ux,z0+p.z,inner*.55); c.castShadow=!plain; grp.add(c);
          for(const sx of [-1,1]){ const k=new T.Mesh(new T.BoxGeometry(8,70,70),rm); k.position.set(ux+sx*(L/2-4),z0+p.z+10,inner*.55); grp.add(k); } }
        if(p.k==='drawer') box(u.w-44,p.z1-p.z0-6,20,dm,ux,z0+(p.z0+p.z1)/2,inner-10); }
    }
    for(const d of WR.doors(j)){ const w=d.x1-d.x0-4, L=d.hinge==='좌', piv=new T.Group(); piv.position.set(L?d.x0+2:d.x1-2,0,D+10); grp.add(piv);
      const b=box(w,d.hh,20,plain?ddm:dm,(L?1:-1)*w/2,z0+d.zc,0,piv);
      if(!plain&&st.handle!=='none'){ const hb=new T.Mesh(new T.BoxGeometry(st.handle==='bar'?16:10,Math.min(st.handle==='bar'?360:520,d.hh*.45),st.handle==='bar'?30:12),mat(st.handle==='bar'?'#9ea4a7':'#3b4043',{r:.35,m:st.handle==='bar'?.7:0})); hb.position.set((L?1:-1)*(w/2-30),j.rows>1?0:1050-d.zc,st.handle==='bar'?28:12); b.add(hb); } /* 문 기준 좌표 (예전엔 문 밖 공중에 떠 있었음) */
      if(!plain&&j.locker){ /* 열쇠 구멍 (락카장, 2026-12-09): 실사 3D에만 — 공장 오더(3D 오더)에는 안 그림 */ const km=mat('#c9cdcf',{r:.25,m:.85}), kx=(L?1:-1)*(w/2-45), ky=d.hh/2-110;
        const kc=new T.Mesh(new T.CylinderGeometry(17,17,8,24),km); kc.rotation.x=Math.PI/2; kc.position.set(kx,ky,13); b.add(kc);
        const ks=new T.Mesh(new T.BoxGeometry(5,20,2),new T.MeshBasicMaterial({color:0x1d2022})); ks.position.set(kx,ky,18); b.add(ks); }
      if(!plain) b.add(new T.LineSegments(new T.EdgesGeometry(b.geometry),seamM)); /* 문 테두리 줄눈 (선 잘 보이게, 2026-12-02) */
      piv.userData.L=L; doors.push(piv); }
    // 문 뒤 어두운 판: 문 사이 틈이 그림자처럼 진하게 보이게 (주방 mats.gap과 같은 방법). 문 열면 숨김
    gapBack=null; if(!plain){ const xa=j.fl, xb=W-j.fr; gapBack=box(xb-xa,bh+31,2,new T.MeshStandardMaterial({color:0x2c2c2c,roughness:1}),(xa+xb)/2,z0+bh/2,D-1); gapBack.castShadow=false; }
    if(!plain) for(const x of [j.fl,W-j.fr]) if(x>0&&x<W) ln([[x,z0-15,FR+1],[x,z0+bh+16,FR+1]],seamM);
    if(j.top&&!plain) ln([[0,H-j.top,FR+1],[W,H-j.top,FR+1]],seamM);
    if(!plain){ ln([[0,z0-16,FR+1],[W,z0-16,FR+1]],seamM); ln([[0.5,0,FR+1],[0.5,H,FR+1]],seamM); ln([[W-.5,0,FR+1],[W-.5,H,FR+1]],seamM); } /* 걸레받이 위 · 양 끝 선 */
    if(plain) labels(j,st,FR+30);
    setOpen(open); fit(); /* 기본 = 문 열림 (2026-12-02), 3D 오더도 열린 채로 (문은 반투명) */
  }
  /* 3D 오더 (주방과 같은 규칙, 2026-12-02): 칸마다 폭 크게 · 휠라 폭 · 위에 칸 치수선 + 전체 폭 · 왼쪽에 몰딩 / 몸통 / 걸레받이 · 맨 위 현장명 + 마감 */
  function labels(j,st,z){ const W=j.W, H=j.H, z0=j.base, bh=j.bodyH, nw=t=>String(t).length*.62;
    for(const u of j.units){ const h=Math.max(90,Math.min(200,(u.w-260)/nw(u.w),bh/7)), cxu=(u.x0+u.x1)/2, zi=j.D-5;
      const S=u.secs||[{z0:0,z1:bh,h:bh}], big=S.reduce((a,s)=>s.z1-s.z0>a.z1-a.z0?s:a,S[0]);
      // 칸 폭은 위 치수선에만 (문 안쪽에 크게 쓰지 않음, 2026-12-02)
      // 구역 높이: 칸 오른쪽 안에 세로 치수선 (몸통 짜는 숫자)
      if(u.secs&&!j.lift){ const xd=u.x1-70; /* 신발장은 구역 높이(빨강) 안 씀 */ for(const s of u.secs){ ln([[xd,z0+s.z0,zi],[xd,z0+s.z1,zi]]); for(const y of [s.z0,s.z1]) ln([[xd-30,z0+y,zi],[xd+30,z0+y,zi]]);
          ftext(`높이 ${Math.round(s.h)}`,xd-48,z0+(s.z0+s.z1)/2,zi,Math.min(80,s.h*.22),{rot:Math.PI/2,c:'#b42318'}); } }
      // 신발장: 칸막이로 나뉜 칸 높이(1000 · 1000)를 검정으로. 서랍처럼 300 미만 조각은 합쳐서 (2026-12-02)
      if(j.lift||j.locker){ const xd=u.x1-60, zs=[0]; for(const z of WR.parts(u,bh).filter(p=>p.k==='shelf'&&p.z>=300&&bh-p.z>=300).map(p=>p.z).sort((a,b)=>a-b)){ const l=zs[zs.length-1]; if(zs.length>1&&z-l<300){ if(Math.abs(z-bh/2)<Math.abs(l-bh/2)) zs[zs.length-1]=z; } else zs.push(z); } zs.push(bh); /* 300 안쪽으로 붙은 칸막이(서랍 밑판)는 가운데에 가까운 것만 */
        ln([[xd,z0,zi],[xd,z0+bh,zi]]); for(const y of zs) ln([[xd-30,z0+y,zi],[xd+30,z0+y,zi]]);
        for(let k=1;k<zs.length;k++){ const a=zs[k-1], b=zs[k]; ftext(String(Math.round(b-a)),xd-50,z0+(a+b)/2,zi,Math.min(85,(b-a)*.2),{rot:Math.PI/2,c:'#111'}); } }
      else if(!j.lift) ftext(u.inner,cxu,z0+(big.z0+big.z1)/2-h*1.1,zi,Math.min(70,h*.35),{c:'#555',w:600});
      for(const p of WR.parts(u,bh)){ if(p.k==='drawer') ftext(`서랍 ${Math.round(p.h||p.z1-p.z0)}`,cxu,z0+(p.z0+p.z1)/2,j.D+8,Math.min(60,(p.z1-p.z0)*.4),{c:'#111'});
        if(p.k==='rod') ftext('옷봉',cxu,z0+p.z-90,zi,70,{c:'#111'});
        if(p.low) ftext(String(p.low),u.x0+75,z0+p.z-p.low/2,zi,60,{c:'#111'}); /* 락카장 아래 선반 높이 */ } }
    // 깊이: 오른쪽 옆면 위에 (정면만 보이면 깊이를 모름 → 비스듬히 보는 시점 + 옆면 글자)
    { const xr=W+40, yy=H+60; ln([[xr,yy,0],[xr,yy,j.D+20]]); for(const zz of [0,j.D+20]) ln([[xr,yy-35,zz],[xr,yy+35,zz]]); ln([[W,H,0],[xr,yy,0]]); ln([[W,H,j.D+20],[xr,yy,j.D+20]]); /* 오른쪽 위 모서리에 깊이 치수 (앞에서 읽히게 글자는 정면) */
      ftext(`깊이 ${j.D}`,xr+200,yy+60,j.D+20,100,{c:'#111'}); }
    for(const [w,x,nm] of [[j.fl,j.fl/2,j.nameL],[j.fr,W-j.fr/2,j.nameR]]) if(w) ftext(`${nm} ${w}`,x,z0+bh/2,z,Math.min(72,w*.65),{rot:Math.PI/2});
    if(j.lift&&j.base) ftext(`빈 공간 (띄움 ${j.base})`,((j.fl||0)+W-(j.fr||0))/2,j.base/2,j.D+40,Math.min(90,j.base*.42),{c:'#1d5c74'}); // 신발장 아래 빈 공간
    // 위: 칸 치수선 + 전체 폭
    const xs=[0]; if(j.fl) xs.push(j.fl); for(const u of j.units) xs.push(u.x1); if(j.fr) xs.push(W); const ys=H+140, yt=H+400;
    ln([[0,ys,z],[W,ys,z]]); for(const x of xs){ ln([[x,ys-40,z],[x,ys+60,z]]); ln([[x-18,ys-18,z],[x+18,ys+18,z]]); }
    for(let i=0;i<xs.length-1;i++){ const w=Math.round(xs[i+1]-xs[i]); if(w>=60) ftext(String(w),(xs[i]+xs[i+1])/2,ys+85,z,w<200?70:130,{c:'#111'}); else if(w>0) ftext(String(w),i===0?xs[0]-55:xs[i+1]+55,ys+85,z,60,{c:'#111'}); /* 좁은 몰딩(락카장 20)은 바깥쪽에 */ }
    ln([[0,yt,z],[W,yt,z]]); for(const x of [0,W]){ ln([[x,yt-40,z],[x,ys,z]]); ln([[x-18,yt-18,z],[x+18,yt+18,z]]); }
    ftext(`전체 폭 ${Math.round(W)}`,W/2,yt+80,z,110);
    // 왼쪽: 높이 (몸통 짜는 숫자)
    const x=-260, segs=[[0,z0,j.nameB],[z0,z0+bh,'몸통'],[H-j.top,H,'몰딩']].filter(([a,b])=>b-a>1);
    for(const [a,b,name] of segs){ const hh=Math.round(b-a), t=`${name} ${hh}`; ln([[x,a,z],[x,b,z]]); for(const y of [a,b]){ ln([[x-40,y,z],[x+220,y,z]]); ln([[x-18,y-18,z],[x+18,y+18,z]]); }
      if(hh<250) ftext(t,x-60-t.length*38,(a+b)/2,z,78); else ftext(t,x-70,(a+b)/2,z,95,{rot:Math.PI/2}); }
    ln([[x-260,0,z],[x-260,H,z]]); for(const y of [0,H]) ln([[x-300,y,z],[x-220,y,z]]); ftext(`전체 높이 ${Math.round(H)}`,x-330,H/2,z,80,{rot:Math.PI/2,c:'#333'});
    // 맨 위: 현장명 · 마감
    ftext([j.meta.site,j.meta.room].filter(Boolean).join(' · '),W/2,H+820,z,170,{w:800});
    ftext(`문 ${KD.FIN[st.door].name}  ·  속장 ${WR.BODY[st.body].name.replace(' (속장)','')}`,W/2,H+640,z,90,{c:'#1d3a46',w:700}); }
  function setOpen(v){ open=v; for(const p of doors) p.rotation.y=v?(p.userData.L?-1:1)*Math.PI*.58:0; if(gapBack) gapBack.visible=!v; }
  function fit(){ if(!job) return; const W=job.W, H=job.H, asp=cam.aspect||1.4;
    if(plain){ const w2=W+1900, h2=H+1500; ctl.target.set(W/2-80,H*.5+420,job.D/2); const dist=Math.max(w2/asp,h2)*1.12+900; cam.position.set(W/2-80+W*.42,H*.62+420,job.D+dist*.95); /* 오른쪽에서 비스듬히: 옆면 깊이가 보이게 */ ctl.update(); return; }
    ctl.target.set(W/2,H*.48,job.D/2); const dist=Math.max(W/asp,H)*1.25+Math.min(2600,W*.6+700); /* 작은 장(신발장)은 더 가깝게 */
    cam.position.set(W/2+W*.28,H*.62,job.D+dist); ctl.update(); }
  function size(){ const w=el.clientWidth||800, h=el.clientHeight||500; r.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); }
  new ResizeObserver(()=>{ size(); }).observe(el); size();
  (function loop(){ requestAnimationFrame(loop); ctl.update(); r.render(scene,cam); })();
  return {build, setOpen, isOpen:()=>open, resetView:fit, isPlain:()=>plain, setPlain(p){ if(!!p===plain) return; plain=!!p; if(job) build(job,lastSt); },
    capture(w,h){ const pw=el.clientWidth, ph=el.clientHeight; r.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); r.render(scene,cam);
      const c=document.createElement('canvas'); c.width=w; c.height=h; c.getContext('2d').drawImage(r.domElement,0,0,w,h); r.setSize(pw,ph,false); cam.aspect=pw/ph; cam.updateProjectionMatrix(); return c; }};
};
})(window.KD = window.KD || {});
/* 예시: 업자 손스케치 (2026-11-30) 그대로 */
(function(KD){ KD.WR.EXAMPLE={v:1,kind:'wardrobe',company:'예시 업체',person:'',phone:'',site:'예시 (손스케치)',room:'안방',date:'2026-11-30',
  W:'3420',H:'2280',top:'100',base:'60',D:'600',fl:'105',fr:'105',
  units:[{w:'1070',doors:'문 2짝',in:'봉 + 선반'},{w:'1070',doors:'문 2짝',in:'2단 옷걸이 (봉 2개)'},{w:'1070',doors:'문 2짝',in:'긴 옷 (봉 1개)'}],
  fin:{door:'백색 유광',body:'백색',handle:'J자 · 찬넬'},memo:''}; })(window.KD);
/* 락카장 예시: 수영장 스케치 (2026-12-09) — 칸 300 × 7, 2단, 왼쪽 몰딩 20 · 오른쪽 EP 130 */
(function(KD){ KD.WR.EXAMPLE_LOCKER={v:1,kind:'wardrobe',type:'locker',company:'예시 업체',person:'',phone:'',site:'예시 (수영장 락카장)',room:'탈의실',date:'2026-12-09',
  W:'2250',H:'1890',top:'20',base:'70',D:'465',fl:'20',fr:'130',rows:'2',
  units:Array.from({length:7},()=>({w:'300',doors:'문 1짝',in:'락카장 (칸마다 봉 + 아래 선반 150)'})),
  fin:{door:'백색 무광',body:'백색',handle:'없음 (푸시)',etc:''},memo:''}; })(window.KD);

/* 문짝 오더 · 고객용 묶음 (2026-11-30, 주방과 같은 흐름)
 * 고친 문 크기: S.units[i].dw[j] = {W,H} (j = 왼쪽부터 문 순서). 3D · 도면은 칸 크기 그대로.
 * WR.api는 KD.orderUI(doors.js)에 넘기는 계산 묶음. 업체 확인(KD.orderConfirm · orderSig)은 주방과 같은 것을 쓴다 */
(function(KD){
const WR=KD.WR, num=x=>{ const n=parseInt(String(x??'').replace(/[^0-9]/g,''),10); return isNaN(n)?null:n; };
const snap=(x,s)=>Math.round(x/s)*s, fm=x=>{ const v=Math.round(x*10)/10; return Number.isInteger(v)?String(v):v.toFixed(1); };
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;');

WR.order=function(job,st,opt={}){
  const R=WR.RULES, rows=[], warnings=[], fin=(KD.FIN[(st&&st.door)||job.opts.door]||KD.FIN.wg).name;
  const us=((job.src&&job.src.units)||[]).filter(u=>num(u.w));
  for(const u of job.units){ const src=us[u.idx-1]||null;
    for(const sl of WR.slots(job,u)){ const j=sl.j, i=sl.k; /* i = 칸 안 문 순서 (단 위 → 아래, 왼쪽부터) = dw 번호 */
      const aW=snap(u.w/u.n-R.perDoorW,R.step), aH=sl.R>1?snap(sl.zb-sl.za-R.rowGap,R.step):snap(job.bodyH+R.addH,R.step);
      const ov=!opt.raw&&src&&Array.isArray(src.dw)&&src.dw[i], oW=ov&&parseFloat(ov.W), oH=ov&&parseFloat(ov.H);
      const d={no:`${u.idx}-${i+1}`,i,row:sl.r,unit:u.idx,kind:'문',where:`${u.idx}번 칸${sl.R>1?(sl.r===0?' 위':sl.r===sl.R-1?' 아래':` ${sl.r+1}단`):''}`,ow:u.w,W:oW>0?oW:aW,H:oH>0?oH:aH,auto:{W:aW,H:aH},src,
        hinge:u.n===1?(u.hinge==='R'?'우':'좌'):(j===0?'좌':'우'),x0:u.x0+u.w*j/u.n,x1:u.x0+u.w*(j+1)/u.n,za:sl.za,zb:sl.zb,finish:fin};
      d.edited=d.W!==aW||d.H!==aH; rows.push(d); } }
  for(const d of rows) if(d.W>600) warnings.push(`${d.no} 문 폭 ${fm(d.W)} — 600 넘음 (처짐 · 3짝 검토)`);
  const edited=rows.filter(d=>d.edited);
  if(edited.length) warnings.unshift(`고친 문 ${edited.length}개 (${edited.map(d=>d.no).join(', ')}): 3D · 도면은 처음 적은 칸 크기 그대로, 문짝만 고친 크기로 짜요`);
  if(job.rows>1) warnings.push(`문 높이 = 단 칸 높이 − ${R.rowGap} (임시 기준). 확인 필요`);
  else if(!R.confirmed) warnings.push('문 높이 공제(몸통 + 35)는 업자 스케치 1건 기준이에요. 확인 필요');
  const g={}; for(const x of rows){ const k=[x.W,x.H].join('|'); (g[k]=g[k]||{finish:fin,kind:'문',W:x.W,H:x.H,qty:0,nos:[]}); g[k].qty++; g[k].nos.push(x.no); }
  const groups=Object.values(g).sort((a,b)=>b.H-a.H||b.W-a.W);
  return {rows,groups,warnings,edited,rules:R,walls:[{title:job.typeName||'붙박이장',rows}],totals:{문:rows.length,서랍:0,플랩:0,인출:0}};
};
WR.setDoorEdit=function(S,d,ax,val){ const m=d.src; if(!m) return false; const v=parseFloat(val);
  const dw=Array.isArray(m.dw)?m.dw.slice():[]; while(dw.length<=d.i) dw.push(null);
  const cur={...(dw[d.i]||{})}; if(v>0&&Math.abs(v-d.auto[ax])>.01) cur[ax]=String(v); else delete cur[ax];
  dw[d.i]=(cur.W||cur.H)?cur:null; while(dw.length&&!dw[dw.length-1]) dw.pop(); if(dw.length) m.dw=dw; else delete m.dw; return true; };
WR.clearDoorEdits=function(S){ for(const u of (S&&S.units)||[]) delete u.dw; };

/* 한 장짜리 문짝 오더 (A4 세로, 주방 오더서와 같은 모양) */
WR.orderPage=function(job,st,o,sign={},opt={}){
  const PW=2100, PH=2970, M=80, F="font-family:'Malgun Gothic','Apple SD Gothic Neo','IBM Plex Sans KR',sans-serif", INK='#1b2427', MUT='#5a676c', RED='#b3261e', BLUE='#1d5c74', EDIT='#c2410c';
  const t=(x,y,s,o2={})=>`<text x="${x}" y="${y}" style="${F};font-size:${o2.size||26}px;font-weight:${o2.w||400};fill:${o2.c||INK}" ${o2.a?`text-anchor="${o2.a}"`:''}>${esc(s)}</text>`;
  const door=KD.FIN[(st&&st.door)||job.opts.door]||KD.FIN.wg, body=WR.BODY[(st&&st.body)||job.opts.body]||WR.BODY.white;
  let s=t(M,M+56,opt.title||`문짝 오더 · ${job.typeName||'붙박이장'}`,{size:54,w:700})+t(PW-M,M+30,`${job.meta.site}${job.meta.room?' · '+job.meta.room:''} · ${job.meta.company||'-'}`,{size:28,a:'end',w:600})
    +t(PW-M,M+68,`문 ${door.name} · 속장 ${body.name.replace(' (속장)','')} · 손잡이 ${KD.HANDLE_NAME[(st&&st.handle)||'channel']||''}`,{size:24,a:'end',c:MUT})
    +`<line x1="${M}" y1="${M+92}" x2="${PW-M}" y2="${M+92}" stroke="${INK}" stroke-width="3"/>`;
  // 위: 정면 (칸 크기 + 문 번호)
  const boxW=PW-2*M-200, boxH=1150, sc=Math.min(boxW/job.W,boxH/job.H), ox=M+100+(boxW-job.W*sc)/2, oy=M+200;
  const X=x=>ox+x*sc, Y=z=>oy+(job.H-z)*sc, z0=job.base, z1=job.H-job.top;
  s+=`<rect x="${X(0)}" y="${Y(job.H)}" width="${job.W*sc}" height="${job.H*sc}" fill="#f7f6f2" stroke="#aeb6b9" stroke-width="1.5"/>`;
  if(job.top) s+=`<rect x="${X(0)}" y="${Y(job.H)}" width="${job.W*sc}" height="${job.top*sc}" fill="#eceae4" stroke="#aeb6b9"/>`;
  if(job.base&&!job.lift) s+=`<rect x="${X(0)}" y="${Y(job.base)}" width="${job.W*sc}" height="${job.base*sc}" fill="#e2e4e2" stroke="#aeb6b9"/>`;
  for(const d of o.rows){ const x0=X(d.x0)+2, x1=X(d.x1)-2, y0=(d.zb!=null?Y(z0+d.zb):Y(z1))+2, y1=(d.za!=null?Y(z0+d.za):Y(z0))-2, w=x1-x0, h=y1-y0;
    s+=`<g data-no="${d.no}" style="cursor:pointer"><rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="${d.edited?'#fde7d6':'#f4f4f1'}" stroke="${d.edited?EDIT:INK}" stroke-width="2"/>`;
    const hx=d.hinge==='우'?x1:x0, tx=d.hinge==='우'?x0:x1; s+=`<path d="M${tx} ${y0+4}L${hx} ${y0+h/2}L${tx} ${y1-4}" fill="none" stroke="#9aa3a7" stroke-width="1.2" stroke-dasharray="5 4"/>`;
    s+=t(x0+w/2,y0+h/2+12,d.no,{size:Math.max(18,Math.min(34,w/3)),w:700,a:'middle',c:d.edited?EDIT:INK})+'</g>'; }
  const xs=[0,...(job.fl?[job.fl]:[]),...job.units.map(u=>u.x1),...(job.fr?[job.W]:[])].filter((v,i,a)=>a.indexOf(v)===i), cy=Y(job.H)-24;
  s+=`<line x1="${X(xs[0])}" y1="${cy}" x2="${X(xs[xs.length-1])}" y2="${cy}" stroke="${BLUE}" stroke-width="1.5"/>`;
  xs.forEach(x=>s+=`<line x1="${X(x)}" y1="${cy-8}" x2="${X(x)}" y2="${cy+8}" stroke="${BLUE}" stroke-width="2"/>`);
  for(let i=1;i<xs.length;i++){ const w=xs[i]-xs[i-1]; s+=t((X(xs[i])+X(xs[i-1]))/2,cy-10,String(w),{size:w*sc<60?17:22,a:'middle',c:BLUE}); }
  s+=t(X(job.W/2),cy-48,`전체 ${job.W}`,{size:24,w:600,a:'middle',c:BLUE});
  const vx=X(0)-30; [[0,job.base,job.base],[z0,z1,job.bodyH],[z1,job.H,job.top]].forEach(([a,b,v])=>{ if(v>0) s+=t(vx,(Y(a)+Y(b))/2+8,String(v),{size:20,a:'end',c:BLUE}); });
  s+=t(M,oy+boxH+60,`몸통 ${job.bodyH} · 깊이 ${job.D} · 회색 = 몰딩 · 걸레받이`,{size:22,c:MUT});
  s+=`<line x1="${M}" y1="${oy+boxH+90}" x2="${PW-M}" y2="${oy+boxH+90}" stroke="#c9d0d2" stroke-width="2" stroke-dasharray="10 8"/>`;
  // 아래: 번호별 크기 + 제작 합계
  const y=oy+boxH+150; s+=t(M,y,'번호별 문 크기 (가로 × 세로)',{size:30,w:700});
  let yy=y+44; for(const d of o.rows){ s+=`<g data-no="${d.no}" style="cursor:pointer"><rect x="${M-6}" y="${yy-30}" width="880" height="36" fill="transparent"/>`
    +t(M,yy,d.no,{size:24,w:700,c:d.edited?EDIT:INK})+t(M+110,yy,`${fm(d.W)} × ${fm(d.H)}`,{size:26,w:700,c:d.edited?EDIT:INK})
    +t(M+360,yy,d.edited?`고침 · 처음 ${fm(d.auto.W)}×${fm(d.auto.H)}`:`${d.where} · 경첩 ${d.hinge}`,{size:21,c:d.edited?EDIT:MUT})+'</g>'; yy+=36; }
  const sx=M+1000; let sy=y; s+=t(sx,sy,'제작 합계',{size:30,w:700}); sy+=48;
  for(const g of o.groups){ s+=t(sx,sy,`${fm(g.W)} × ${fm(g.H)}`,{size:30,w:700})+t(sx+320,sy,`− ${g.qty}`,{size:30,w:700,c:BLUE})+t(sx+420,sy,`문 · ${g.finish}`,{size:21,c:MUT}); sy+=44; }
  sy+=16; for(const w of o.warnings.slice(0,5)){ s+=t(sx,sy,'• '+w.slice(0,44),{size:20,c:/고친/.test(w)?EDIT:RED}); sy+=30; }
  const c=KD.orderConfirm?KD.orderConfirm(job,opt.live||o):{ok:false};
  s+=`<line x1="${M}" y1="${PH-130}" x2="${PW-M}" y2="${PH-130}" stroke="#c9d0d2" stroke-width="2"/>`
    +t(M,PH-85,`확인자: ${sign.name||'________________'}     확인일: ${sign.date||'____________'}`,{size:30,w:600})
    +(c.ok?t(PW-M,PH-85,`업체 확인 ✓ ${c.by} · ${c.at} (확인 번호 ${c.sig})`,{size:26,w:700,c:'#2e7a4b',a:'end'}):t(PW-M,PH-85,c.by?'업체 확인 뒤 크기가 바뀜 · 다시 확인 필요':'업체 확인 전',{size:26,w:700,c:RED,a:'end'}))
    +t(M,PH-45,`문 폭 = 칸 ÷ 문 수 − ${WR.RULES.perDoorW} · 문 높이 = ${job.rows>1?`단 칸 높이 − ${WR.RULES.rowGap}`:`몸통 + ${WR.RULES.addH}`} · 칸 크기와 실제 문 크기는 달라요`,{size:21,c:MUT})+t(PW-M,PH-45,`엔진 v${KD.VERSION}`,{size:21,c:MUT,a:'end'});
  return `<svg viewBox="0 0 ${PW} ${PH}" xmlns="http://www.w3.org/2000/svg"><rect width="${PW}" height="${PH}" fill="#fff"/>${s}</svg>`;
};
WR.api={order:WR.order, pages:(job,st,o,sign,opt)=>[WR.orderPage(job,st,o,sign,opt)], set:WR.setDoorEdit, clear:S=>WR.clearDoorEdits(S)};

/* 고객용 묶음: 표지(3D) · 정면 · 내부 · 평면 · 문짝 오더 (KD.svgToCanvas · fileBase는 pack.js) */
function cover(job,st,v3,W){ const k=W/2400, c=document.createElement('canvas'); c.width=W; c.height=Math.round(1900*k); const g=c.getContext('2d'), F="'IBM Plex Sans KR','Malgun Gothic',sans-serif";
  g.fillStyle='#fbfaf6'; g.fillRect(0,0,W,c.height); if(v3) g.drawImage(v3.capture(W,Math.round(1440*k)),0,230*k); g.scale(k,k); if(!v3){ g.fillStyle='#e4e6e6'; g.fillRect(0,230,2400,1440); }
  g.fillStyle='#1b2427'; g.font=`700 84px ${F}`; g.fillText(`${job.meta.site} ${job.typeName||'붙박이장'} 시안`,90,125);
  g.fillStyle='#5a676c'; g.font=`500 44px ${F}`; g.fillText([job.meta.room,job.meta.company,job.meta.date].filter(Boolean).join('  ·  '),92,190);
  [['문 색',KD.FIN[st.door].name,KD.FIN[st.door].color],['속장',WR.BODY[st.body].name.replace(' (속장)',''),WR.BODY[st.body].color]].forEach(([a,b,col],i)=>{ const x=90+i*1110, y=1720;
    g.fillStyle=col; g.fillRect(x,y,120,120); g.strokeStyle='#8a9296'; g.lineWidth=3; g.strokeRect(x,y,120,120); g.fillStyle='#6a7478'; g.font=`500 38px ${F}`; g.fillText(a,x+150,y+45); g.fillStyle='#1b2427'; g.font=`600 52px ${F}`; g.fillText(b,x+150,y+108); });
  return c; }
/* 고객 링크 탭과 같은 3장: 실사 3D 표지 · 3D 오더 · 문짝 오더 (주방 2026-12-02와 같게. 정면 · 내부 · 평면은 생성기 화면에만) */WR.packPages=async function(job,st,v3,W){ if(document.fonts&&document.fonts.ready) await document.fonts.ready; const S2C=KD.svgToCanvas;  const pl=v3&&v3.isPlain&&v3.isPlain(); if(pl) v3.build(job,st,{plain:false}); const out=[];  try{ out.push(cover(job,st,v3,W)); if(v3){ v3.build(job,st,{plain:true}); const H=Math.round(W*.62), c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,W,H); g.drawImage(v3.capture(W,H),0,0); out.push(c); } }  finally{ if(v3) v3.build(job,st,{plain:pl}); }  if(st.order!==false&&job.units.length) out.push(await S2C(WR.orderPage(job,st,WR.order(job,st),{}),W)); return out; };
WR.packPages=async function(job,st,v3,W){ if(document.fonts&&document.fonts.ready) await document.fonts.ready; const S2C=KD.svgToCanvas;
  const pl=v3&&v3.isPlain&&v3.isPlain(); if(pl) v3.build(job,st,{plain:false}); const out=[];
  try{ out.push(cover(job,st,v3,W)); if(v3){ v3.build(job,st,{plain:true}); const H=Math.round(W*.62), c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,W,H); g.drawImage(v3.capture(W,H),0,0); out.push(c); } }
  finally{ if(v3) v3.build(job,st,{plain:pl}); }
  if(st.order!==false&&job.units.length) out.push(await S2C(WR.orderPage(job,st,WR.order(job,st),{}),W)); return out; };
WR.packFile=async function(job,st,v3,kind){ const pg=await WR.packPages(job,st,v3,kind==='pdf'?2400:1440), base=KD.fileBase(job);
  if(kind==='pdf'){ if(!window.jspdf) throw new Error('PDF 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); const PW=842; let pdf=null;
    for(const c of pg){ const PH=PW*c.height/c.width, o=PH>PW?'p':'l'; if(!pdf) pdf=new window.jspdf.jsPDF({unit:'pt',format:[PW,PH],orientation:o,compress:true}); else pdf.addPage([PW,PH],o); pdf.addImage(c.toDataURL('image/jpeg',.9),'JPEG',0,0,PW,PH); }
    return {blob:pdf.output('blob'),name:`${base}_${job.typeName||'붙박이장'}도면.pdf`}; }
  const gap=40, W=pg[0].width, H=pg.reduce((s,c)=>s+c.height,0)+gap*(pg.length-1), c=document.createElement('canvas'); c.width=W; c.height=H;
  const g=c.getContext('2d'); g.fillStyle='#d9dcdc'; g.fillRect(0,0,W,H); let y=0; for(const p of pg){ g.drawImage(p,0,y); y+=p.height+gap; }
  return {blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.9)),name:`${base}_${job.typeName||'붙박이장'}도면.jpg`}; };
})(window.KD);
