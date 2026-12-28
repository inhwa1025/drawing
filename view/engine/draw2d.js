/* 평면도 · 입면도 SVG. 단위 mm = SVG 단위. 종이(흰 바탕) 고정 색 */
(function(KD){
const INK='#262a2c', DIMC='#2b3a40', STEEL='#a9aeb1', TOE='#4a4d50', WALLF='#f0eee8', BLUE='#1d5c74';
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;');
const R=(r,a)=>`<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" ${a}/>`;

/* 상판 무늬 (2D 패턴 · 3D 텍스처 공용) */
function rng(seed){ return ()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; }; }
const cache={};
KD.stone=function(spec){
  if(cache[spec.id]) return cache[spec.id];
  const S=512, c=document.createElement('canvas'); c.width=c.height=S; const g=c.getContext('2d');
  g.fillStyle=spec.base; g.fillRect(0,0,S,S);
  const r=rng(spec.id.length*7919+spec.id.charCodeAt(0));
  for(const [col,n,a,b] of spec.chips){ g.fillStyle=col;
    for(let i=0;i<n*4;i++){ const x=r()*S,y=r()*S,s=a+r()*(b-a); g.beginPath(); g.ellipse(x,y,s,s*(.55+r()*.45),r()*3.14,0,6.283); g.fill(); } }
  return cache[spec.id]={canvas:c,url:c.toDataURL('image/jpeg',.86)};
};
KD.ctrSpec=id=>KD.COUNTERS.find(c=>c.id===id)||KD.COUNTERS[2];

function defs(st,extra=''){
  const url=KD.stone(KD.ctrSpec(st.ctr)).url;
  return `<defs>
  <pattern id="hatch" patternUnits="userSpaceOnUse" width="60" height="60" patternTransform="rotate(45)"><rect width="60" height="60" fill="#e6e3dc"/><line x1="0" y1="0" x2="0" y2="60" stroke="#8d8a83" stroke-width="6"/></pattern>
  <pattern id="blind" patternUnits="userSpaceOnUse" width="80" height="80" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="80" stroke="#9a9a9a" stroke-width="5"/></pattern>
  <pattern id="ctr" patternUnits="userSpaceOnUse" width="500" height="500"><image href="${url}" width="500" height="500"/></pattern>
  <linearGradient id="gloss" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".05"/></linearGradient>
  <marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="${BLUE}"/></marker>
  ${extra}</defs>
  <style>
   .ext{stroke:#6a7478;stroke-width:4}.dim{stroke:${DIMC};stroke-width:5}.tk{stroke:${DIMC};stroke-width:9}
   .dt{font:500 68px 'IBM Plex Mono',monospace;fill:${DIMC};text-anchor:middle}.dt.sm{font-size:48px}
   .lb{font:600 66px 'IBM Plex Sans KR',sans-serif;fill:#222;text-anchor:middle}
   .lbn{font:500 60px 'IBM Plex Mono',monospace;fill:#333;text-anchor:middle}
   .lb2{font:500 50px 'IBM Plex Sans KR',sans-serif;fill:#555;text-anchor:middle}
   .ttl{font:700 96px 'IBM Plex Sans KR',sans-serif;fill:#1b2427}
   .ttl2{font:500 58px 'IBM Plex Sans KR',sans-serif;fill:#5a676c}
   .ft{font:500 46px 'IBM Plex Sans KR',sans-serif;fill:#1b2427}.ftk{font:500 34px 'IBM Plex Sans KR',sans-serif;fill:#6a7478}
   .ln{stroke:${INK};stroke-width:5;fill:none}.ln2{stroke:${INK};stroke-width:3;fill:none}
   .op{stroke:#777;stroke-width:3.5;stroke-dasharray:22 14;fill:none}
  </style>`;
}
const tick=(x,y)=>`<line class="tk" x1="${x-22}" y1="${y+22}" x2="${x+22}" y2="${y-22}"/>`;
function chainH(xs,y,ext){
  xs=[...new Set(xs.map(Math.round))].sort((a,b)=>a-b); if(xs.length<2) return ''; const dir=Math.sign(y-ext)||1; let o='', s=0;
  xs.forEach(x=>{ o+=`<line class="ext" x1="${x}" y1="${ext}" x2="${x}" y2="${y+dir*36}"/>`+tick(x,y); });
  o+=`<line class="dim" x1="${xs[0]}" y1="${y}" x2="${xs[xs.length-1]}" y2="${y}"/>`;
  for(let i=0;i<xs.length-1;i++){ const w=xs[i+1]-xs[i], sm=w<170, ty=y-20-(sm&&(s++%2)?52:0);
    o+=`<text class="dt${sm?' sm':''}" x="${(xs[i]+xs[i+1])/2}" y="${ty}">${w}</text>`; }
  return o;
}
function chainV(ys,x,ext){
  ys=[...new Set(ys.map(Math.round))].sort((a,b)=>a-b); if(ys.length<2) return ''; const dir=Math.sign(x-ext)||1; let o='', s=0;
  ys.forEach(y=>{ o+=`<line class="ext" x1="${ext}" y1="${y}" x2="${x+dir*36}" y2="${y}"/>`+tick(x,y); });
  o+=`<line class="dim" x1="${x}" y1="${ys[0]}" x2="${x}" y2="${ys[ys.length-1]}"/>`;
  for(let i=0;i<ys.length-1;i++){ const w=ys[i+1]-ys[i], sm=w<170, tx=x-20-(sm&&(s++%2)?52:0), m=(ys[i]+ys[i+1])/2;
    o+=`<text class="dt${sm?' sm':''}" transform="translate(${tx},${m}) rotate(-90)">${w}</text>`; }
  return o;
}
/* 벽(run)을 따라가는 치수: us = 벽 위 위치들, vLine = 치수선 위치, vExt = 보조선 시작 */
function chainAlong(r,us,vLine,vExt){
  const P=u=>KD.L2W(r,u,0);
  if(r.u[1]===0) return chainH(us.map(u=>P(u)[0]),KD.L2W(r,0,vLine)[1],KD.L2W(r,0,vExt)[1]);
  return chainV(us.map(u=>P(u)[1]),KD.L2W(r,0,vLine)[0],KD.L2W(r,0,vExt)[0]);
}
/* 벽 깊이 방향 치수 (상판 깊이 · 보조대) */
function chainAcross(r,vs,uLine,uExt){
  if(r.v[1]===0) return chainH(vs.map(v=>KD.L2W(r,0,v)[0]),KD.L2W(r,uLine,0)[1],KD.L2W(r,uExt,0)[1]);
  return chainV(vs.map(v=>KD.L2W(r,0,v)[1]),KD.L2W(r,uLine,0)[0],KD.L2W(r,uExt,0)[0]);
}
function footer(job,st,x,y,w){
  const sp=KD.ctrSpec(st.ctr), cells=[['현장',job.meta.site],['업체',job.meta.company||'-'],['상부장',KD.FIN[st.up].name],['하부장',KD.FIN[st.low].name],['상판',`${sp.brand} ${sp.name}`],['천장고',job.STD.ceil+' mm'],['작성일',job.meta.date||'-']];
  const cw=w/cells.length; let o=`<rect x="${x}" y="${y}" width="${w}" height="150" fill="#fff" stroke="${INK}" stroke-width="4"/>`;
  cells.forEach(([k,v],i)=>{ const cx=x+i*cw; if(i) o+=`<line x1="${cx}" y1="${y}" x2="${cx}" y2="${y+150}" stroke="${INK}" stroke-width="2"/>`;
    o+=`<text class="ftk" x="${cx+24}" y="${y+50}">${esc(k)}</text><text class="ft" x="${cx+24}" y="${y+115}">${esc(String(v).slice(0,14))}</text>`; });
  return o;
}

/* 도면 참고사항: 양식에서 빠진 정보를 어떤 기준으로 그렸는지 (engine/issues.js의 draw 문구). st.notes===false면 숨김 */
KD.drawNotes=(job,st)=>st.notes===false?[]:(job.issues||[]).filter(x=>x.draw).map(x=>x.draw);
function notesBox(job,st,x,w){
  const items=KD.drawNotes(job,st); if(!items.length) return {h:0,svg:()=>''};
  const per=Math.max(10,Math.floor((w-100)/56)), lines=[]; let cur='';
  for(const it of items){ const add=(cur?' · ':'')+it; if(cur&&(cur+add).length>per){ lines.push(cur); cur=it; } else cur+=add; }
  if(cur) lines.push(cur);
  const h=130+lines.length*76;
  return {h:h+40, svg:y=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff6e6" stroke="#c98a2b" stroke-width="4"/>`
    +`<text class="ft" x="${x+30}" y="${y+74}" style="fill:#8a5a12;font-weight:700;font-size:54px">참고 · 현장 확인 전이라 아래 기준으로 그렸어요</text>`
    +lines.map((l,i)=>`<text class="ftk" x="${x+30}" y="${y+150+i*76}" style="fill:#5c4a2e;font-size:50px">${esc(l)}</text>`).join('')};
}

KD.draw2d=function(job,st){
  const S=job.STD, up=()=>KD.FIN[st.up].color, low=()=>KD.FIN[st.low].color;
  const colOf=p=>p.layer==='base'?low():up(), glossOf=p=>(p.layer==='base'?KD.FIN[st.low]:KD.FIN[st.up]).gloss;
  const runOf=id=>job.runs.find(r=>r.id===id);

  function plan(){
    const b=KD.boundsWith(job,st); let s='';
    s+=`<rect x="${b.x0}" y="${b.y0}" width="${b.x1-b.x0}" height="${b.y1-b.y0+900}" fill="#f5f3ed"/>`;
    for(const r of job.runs) if(r.wall){ s+=R(KD.rectW(r,-150,r.len+150,-150,0),`fill="url(#hatch)" class="ln2"`); }
    for(const w of job.fx.windows){ const r=runOf(w.run), q=KD.rectW(r,w.u0,w.u1,-150,0);
      s+=R(q,`fill="#fff" stroke="${INK}" stroke-width="3"`); const a=KD.L2W(r,w.u0,-75), c=KD.L2W(r,w.u1,-75); s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#5b8fb0" stroke-width="8"/>`;
      const m=KD.L2W(r,(w.u0+w.u1)/2,-230); s+=`<text class="lb2" x="${m[0]}" y="${m[1]}" style="fill:#3d6f8c">창문</text>`; }
    const uppers=[];
    for(const r of job.runs) for(const p of r.placed){
      const q=KD.rectW(r,p.u0,p.u1,p.v0,p.v0+p.d+S.door);
      if(p.layer==='upper'){ uppers.push(q); continue; }
      if(p.layer==='tall'){
        s+=R(q,`fill="${up()}" class="ln"`);
        if(p.fridge){ const fp=KD.fridgePanels(p), dark=st.frc==='dgray'; s+=R(KD.rectW(r,fp.a,fp.b,10,10+fp.F.d),`fill="${KD.FRC[st.frc].color}" stroke="#555" stroke-width="4" stroke-dasharray="20 12"`);
          s+=`<text class="lb" x="${q.x+q.w/2}" y="${q.y+q.h/2}" style="fill:${dark?'#fff':'#222'}">${p.type==='kimchi'?'김치냉장고':'냉장고'}</text>`; }
        else if(p.type!=='ep'&&p.type!=='filler'){ s+=`<path class="ln2" d="M${q.x} ${q.y}L${q.x+q.w} ${q.y+q.h}M${q.x+q.w} ${q.y}L${q.x} ${q.y+q.h}"/>`;
          s+=`<rect x="${q.x+q.w/2-150}" y="${q.y+q.h/2-50}" width="300" height="80" fill="${up()}"/><text class="lb" x="${q.x+q.w/2}" y="${q.y+q.h/2+16}">${esc(p.label.replace(/ \(.*\)/,''))}</text>`; }
      } else if(p.type==='gap') s+=R(q,`fill="none" stroke="#999" stroke-width="3" stroke-dasharray="16 10"`);
      else s+=R(q,`fill="${low()}" class="ln2"`);
    }
    for(const r of job.runs){
      for(const c of r.counters){ s+=R(KD.rectW(r,c.u0,c.u1,c.v0,c.v1),`fill="url(#ctr)" class="ln"`); if(r.ledge){ const k=KD.ledgeSpan(job,r,c); s+=R(KD.rectW(r,k.u0,k.u1,0,r.ledge),`fill="#e9e4da" class="ln"`); } } /* 보조대 = 상판 뒤 따로 놓는 선반 */
      for(const p of r.placed) if(p.layer==='base') s+=R(KD.rectW(r,p.u0,p.u1,p.v0,p.v0+p.d+S.door),`fill="none" stroke="#555" stroke-width="2.5"`);
      if(r.ledge&&r.counters.length){ const c=r.counters[r.counters.length-1], a=KD.L2W(r,r.counters[0].u0,r.ledge), e=KD.L2W(r,c.u1,r.ledge);
        s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${e[0]}" y2="${e[1]}" stroke="#555" stroke-width="4" stroke-dasharray="24 14"/>`; }
    }
    for(const ck of job.fx.cooktops){ const r=runOf(ck.run); s+=R(KD.rectW(r,ck.u0,ck.u1,ck.v0,ck.v1),`fill="#1e1f21" rx="14"`);
      const pts=ck.n===2?[[ck.u0+150,(ck.v0+ck.v1)/2,95],[ck.u1-150,(ck.v0+ck.v1)/2,95]]:[[ck.u0+130,ck.v1-150,90],[ck.u1-130,ck.v1-150,90],[(ck.u0+ck.u1)/2,ck.v0+130,70]];
      for(const [u,v,rr] of pts){ const q=KD.L2W(r,u,v); s+=`<circle cx="${q[0]}" cy="${q[1]}" r="${rr}" fill="none" stroke="#8a8d90" stroke-width="8"/>`+(ck.kind==='gas'?`<circle cx="${q[0]}" cy="${q[1]}" r="${rr*.45}" fill="none" stroke="#8a8d90" stroke-width="6"/>`:''); }
      const q=KD.L2W(r,(ck.u0+ck.u1)/2,ck.v1+60); s+=`<text class="lb2" x="${q[0]}" y="${q[1]+30}">${ck.kind==='gas'?'가스 쿡탑':'인덕션'}</text>`; }
    for(const sk of job.fx.sinks){ const r=runOf(sk.run), h=sk.hole, q=KD.rectW(r,h.u0,h.u1,h.v0,h.v1);
      s+=R(q,`fill="#d3d7d9" stroke="#555" stroke-width="5" rx="${h.round?Math.min(q.w,q.h)/2:24}"`);
      const c0=KD.L2W(r,(h.u0+h.u1)/2,(h.v0+h.v1)/2), f=KD.L2W(r,sk.faucetU,sk.faucetV), t=KD.L2W(r,sk.faucetU,sk.faucetV+sk.reach*.9);
      s+=`<circle cx="${c0[0]}" cy="${c0[1]}" r="38" fill="#9ca1a4" stroke="#555" stroke-width="3"/><line x1="${f[0]}" y1="${f[1]}" x2="${t[0]}" y2="${t[1]}" stroke="#6f7477" stroke-width="16" stroke-linecap="round"/><circle cx="${f[0]}" cy="${f[1]}" r="30" fill="#6f7477"/>`; }
    for(const q of uppers) s+=R(q,`fill="none" stroke="${BLUE}" stroke-width="5" stroke-dasharray="30 16"`);
    if(job.fx.gas){ const g=job.fx.gas, q=KD.L2W(runOf(g.run),g.u,45);
      s+=`<circle cx="${q[0]}" cy="${q[1]}" r="52" fill="#fff" stroke="#c0392b" stroke-width="8"/><text x="${q[0]}" y="${q[1]+22}" text-anchor="middle" style="font:700 60px 'IBM Plex Sans KR';fill:#c0392b">G</text>`; }
    if(job.fx.water){ const w=job.fx.water, q=KD.L2W(runOf(w.run),w.u,45);
      s+=`<circle cx="${q[0]}" cy="${q[1]}" r="46" fill="#fff" stroke="#2f6fa3" stroke-width="8"/><text x="${q[0]}" y="${q[1]+20}" text-anchor="middle" style="font:700 54px 'IBM Plex Sans KR';fill:#2f6fa3">W</text>`; }
    for(const r of job.runs){
      const out=r.wall?-150:0;
      s+=chainAlong(r,[...r.basePts,r.len],out-280,out);
      s+=chainAlong(r,[0,r.len],out-570,out-280);
      if(r.ctrD!==S.ctrD||r.ledge) s+=chainAcross(r,[0,r.ledge,r.ctrD].filter((v,i,a)=>a.indexOf(v)===i),r.len+330,r.len);
      const m=KD.L2W(r,r.len/2,r.ctrD+520), e=KD.L2W(r,r.len/2,r.ctrD+150), dx=e[0]-m[0], dy=e[1]-m[1], L=Math.hypot(dx,dy)||1;
      s+=`<line x1="${m[0]+dx/L*75}" y1="${m[1]+dy/L*75}" x2="${e[0]}" y2="${e[1]}" stroke="${BLUE}" stroke-width="8" marker-end="url(#ar)"/><circle cx="${m[0]}" cy="${m[1]}" r="70" fill="${BLUE}"/><text x="${m[0]}" y="${m[1]+24}" text-anchor="middle" style="font:700 68px 'IBM Plex Sans KR';fill:#fff">${r.id}</text>`;
    }
    /* 아일랜드 식탁 */
    const isl=KD.island(job,st);
    if(isl){ const {x0:a,x1:c,y0:t,y1:u,bodyD}=isl, A=job.runs[0];
      for(const sx of isl.stools) s+=`<circle cx="${sx}" cy="${u+60}" r="190" fill="#e8dccb" stroke="#8a7a66" stroke-width="5"/>`;
      s+=R({x:a,y:t-20,w:c-a,h:u-t+20},`fill="url(#ctr)" class="ln"`);
      s+=R({x:a+30,y:t,w:c-a-60,h:bodyD},`fill="none" stroke="#555" stroke-width="3" stroke-dasharray="20 12"`);
      s+=`<rect x="${(a+c)/2-330}" y="${t+bodyD/2-70}" width="660" height="190" fill="#fff" fill-opacity=".85"/><text class="lb" x="${(a+c)/2}" y="${t+bodyD/2+8}">아일랜드 식탁</text><text class="lbn" x="${(a+c)/2}" y="${t+bodyD/2+90}">${Math.round(c-a)} × ${Math.round(u-t)}</text>`;
      s+=`<text class="lb2" x="${(a+c)/2}" y="${u+360}">의자 자리</text>`;
      s+=chainV([A.ctrD,t],a-260,a)+chainV([t,u],c+260,c);
      const right=job.runs.find(r=>r.kind==='right'), left=job.runs.find(r=>r.kind==='left'), my=(t+u)/2;
      if(right&&right.len>t) s+=chainH([c,A.len-right.ctrD],my+140,my+140);
      if(left&&left.len>t) s+=chainH([left.ctrD,a],my+140,my+140); }
    const x0=b.x0-1000, y0=b.y0-1250, W=b.x1-b.x0+2100, nb=notesBox(job,st,x0+80,W-160), H=b.y1-b.y0+2900+nb.h;
    const head=`<text class="ttl" x="${x0+80}" y="${y0+130}">평면도</text><text class="ttl2" x="${x0+520}" y="${y0+130}">위에서 본 배치 · 파란 점선 = 상부장 · G 가스 · W 수도</text>`;
    return `<svg viewBox="${x0} ${y0} ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="#fbfaf6"/>${defs(st)}${head}${s}${nb.svg(y0+H-230-nb.h)}${footer(job,st,x0+80,y0+H-230,W-160)}</svg>`;
  }

  function elevBody(id){
    const r=runOf(id), H=S.ceil, Y=z=>H-z, [r0,r1]=r.range; let s='';
    // 손잡이 (3D와 같은 규칙): 찬넬 = 진한 홈, 바 = 금속 막대
    const handle2d=(p,f,q)=>{ const Hd=st.handle||'channel'; if(Hd==='none'||!['door','drawer','lift'].includes(f.k)) return;
      const high=p.layer==='upper'||(p.layer==='tall'&&f.z0>=S.upZ0-1), tallDoor=p.layer==='tall'&&f.k==='door'&&f.z1-f.z0>900;
      if(Hd==='channel'){
        if(tallDoor){ const x=f.hinge==='L'?q.x+q.w-22:q.x; s+=R({x,y:Y(1600),w:22,h:500},`fill="#2b2d2f"`); }
        else s+=R({x:q.x,y:high?q.y+q.h-22:q.y,w:q.w,h:22},`fill="#2b2d2f"`);
      } else { const L=Math.min(200,q.w*.5), cx=q.x+q.w/2;
        if(tallDoor){ const x=f.hinge==='L'?q.x+q.w-60:q.x+60; s+=R({x:x-7,y:Y(1300),w:14,h:300},`fill="#8d9296" rx="7"`); }
        else s+=R({x:cx-L/2,y:(high?q.y+q.h-60:q.y+60)-7,w:L,h:14},`fill="#8d9296" rx="7"`); } };
    s+=`<rect x="${r0}" y="0" width="${r1-r0}" height="${H}" fill="${WALLF}"/>`;
    for(const w of job.fx.windows.filter(w=>w.run===id)) s+=R({x:w.u0,y:Y(w.z1),w:w.u1-w.u0,h:w.z1-w.z0},`fill="#dfeaf1" stroke="#5b8fb0" stroke-width="6"`)+`<text class="lb2" x="${(w.u0+w.u1)/2}" y="${Y(w.z1)+80}" style="fill:#3d6f8c">창문</text>`;
    s+=`<line x1="${r0-250}" y1="${H}" x2="${r1+250}" y2="${H}" stroke="${INK}" stroke-width="10"/>`;
    s+=`<line x1="${r0-250}" y1="0" x2="${r1+250}" y2="0" stroke="#888" stroke-width="4" stroke-dasharray="40 20"/><text class="lb2" x="${r0-240}" y="-24" style="text-anchor:start">천장</text>`;
    for(const p of r.placed){
      if(p.layer!=='upper'&&!['ep','filler','fridge','kimchi','gap'].includes(p.type)) s+=R({x:p.u0,y:Y(S.toe),w:p.u1-p.u0,h:S.toe},`fill="${TOE}"`);
      if(p.type==='gap'){ s+=R({x:p.u0,y:Y(S.baseZ1),w:p.w,h:S.baseZ1},`fill="none" stroke="#999" stroke-width="4" stroke-dasharray="20 12"`); }
      for(const f of KD.fronts(job,p,st.hood)){
        const q={x:f.u0,y:Y(f.z1),w:f.u1-f.u0,h:f.z1-f.z0};
        if(f.k==='blind'){ s+=R(q,`fill="#e2e2e0"`)+R(q,`fill="url(#blind)" class="ln"`); continue; }
        if(f.k==='slimhood'){ s+=R(q,`fill="${STEEL}" class="ln"`)+R({x:q.x-10,y:Y(f.z0+16),w:q.w+20,h:16},`fill="#222"`); continue; }
        if(f.k==='hoodstrip'){ s+=R(q,`fill="${STEEL}" class="ln"`); continue; }
        if(f.k==='chimney'){ const c=(f.u0+f.u1)/2;
          s+=`<path d="M${f.u0} ${Y(f.z0+60)}H${f.u1}V${Y(f.z0+150)}L${c+170} ${Y(f.z0+300)}H${c-170}L${f.u0} ${Y(f.z0+150)}Z" fill="${STEEL}" class="ln"/>`+R({x:c-140,y:Y(f.z1),w:280,h:f.z1-f.z0-300},`fill="${STEEL}" class="ln"`); continue; }
        if(f.k==='fridge'){ s+=R(q,`fill="${WALLF}" class="ln2"`); const fp=KD.fridgePanels(p);
          for(const [a,b,z0,z1] of fp.P) s+=R({x:a,y:Y(z1),w:b-a,h:z1-z0},`fill="${KD.FRC[st.frc].color}" stroke="#555" stroke-width="5"`);
          s+=`<text class="lb2" x="${(fp.a+fp.b)/2}" y="${Y(fp.F.h)-30}">${esc(fp.F.name)}</text>`; continue; }
        if(f.k==='open'){ s+=R(q,`fill="#cfccc5" class="ln"`); const c=(f.u0+f.u1)/2;
          if(f.app==='robot') s+=R({x:c-170,y:Y(f.z0+18+90),w:340,h:90},`fill="#2a2c2e" rx="20"`);
          else if(f.app==='micro') s+=R({x:c-240,y:Y(f.z0+18+290),w:480,h:290},`fill="#2a2c2e" rx="10"`)+R({x:c-215,y:Y(f.z0+18+260),w:330,h:230},`fill="#4a5258"`);
          else s+=R({x:f.u0+20,y:Y(f.z0+18),w:f.u1-f.u0-40,h:18},`fill="#999"`)+`<rect x="${c-140}" y="${Y(f.z0+18+250)}" width="280" height="250" rx="60" fill="#f2f2f0" stroke="#888" stroke-width="4"/>`;
          s+=`<text class="lb2" x="${f.u1+20}" y="${q.y+q.h/2}" style="text-anchor:start">${f.app==='micro'?'렌지 자리':f.app==='robot'?'로봇청소기 자리':'밥솥 자리'}</text>`; continue; }
        if(f.k==='shelf'){ s+=R(q,`fill="#e4e1da" class="ln"`)+`<line x1="${q.x}" y1="${q.y+q.h/2}" x2="${q.x+q.w}" y2="${q.y+q.h/2}" class="ln"/>`; continue; }
        if(f.k==='oven'){ s+=R(q,`fill="${INK}"`)+R({x:q.x+4,y:q.y+4,w:q.w-8,h:q.h-8},`fill="${colOf(p)}"`)+R({x:q.x+30,y:q.y+30,w:q.w-60,h:q.h-60},`fill="#1f2123"`); continue; }
        // EP · 휠라는 문짝이 아니라 판: 진한 틈 없이 같은 색으로 (20mm에 틈을 그리면 검은 줄처럼 보인다는 피드백 2026-12-01)
        if(f.k==='panel'&&(p.type==='ep'||p.type==='filler')){ s+=R(q,`fill="${colOf(p)}" stroke="#b4bbbe" stroke-width="1.5"`); continue; }
        // 문짝마다 진한 틈(줄눈)이 보이게: 뒤에 진한 바탕, 그 위에 4mm 안쪽으로 문짝
        const qi={x:q.x+4,y:q.y+4,w:q.w-8,h:q.h-8};
        s+=R(q,`fill="${INK}"`)+R(qi,`fill="${colOf(p)}" stroke="${INK}" stroke-width="3"`); if(glossOf(p)) s+=R(qi,`fill="url(#gloss)"`);
        handle2d(p,f,qi);
        const m=q.y+q.h/2;
        if(f.k==='door'){ const hx=f.hinge==='L'?q.x:q.x+q.w, ox=f.hinge==='L'?q.x+q.w:q.x; s+=`<path class="op" d="M${ox} ${q.y}L${hx} ${m}L${ox} ${q.y+q.h}"/>`; }
        if(f.k==='lift') s+=`<path class="op" d="M${q.x} ${q.y+q.h}L${q.x+q.w/2} ${q.y}L${q.x+q.w} ${q.y+q.h}"/>`;
        if(f.k==='pull') s+=`<line x1="${q.x+q.w/2}" y1="${q.y+30}" x2="${q.x+q.w/2}" y2="${q.y+q.h-30}" class="op"/>`;
        if(f.label) s+=`<text class="lb2" x="${q.x+q.w/2}" y="${m+16}">${esc(f.label)}</text>`;
      }
    }
    for(const c of r.counters){ s+=R({x:c.u0,y:Y(S.baseH),w:c.u1-c.u0,h:S.ctrT},`fill="url(#ctr)" class="ln"`);
      for(const h of c.holes) s+=R({x:h.u0,y:Y(S.baseZ1),w:h.u1-h.u0,h:210},`fill="none" stroke="#666" stroke-width="4" stroke-dasharray="20 12"`); }
    for(const [a,b] of r.molding) s+=R({x:a,y:0,w:b-a,h:S.mold},`fill="${up()}" class="ln"`);
    for(const ck of job.fx.cooktops.filter(c=>c.run===id)) s+=R({x:ck.u0,y:Y(S.baseH+8),w:ck.u1-ck.u0,h:8},`fill="#111"`)+`<text class="lb2" x="${(ck.u0+ck.u1)/2}" y="${Y(S.baseH+50)}">${ck.kind==='gas'?'가스 쿡탑':'인덕션'}</text>`;
    const g=job.fx.gas; if(g&&g.run===id){
      if(g.pipe){ s+=`<line x1="${g.u}" y1="${Y(g.z+45)}" x2="${g.u}" y2="${Y(S.upZ0)}" stroke="#d9a400" stroke-width="22"/><line x1="${g.u}" y1="${Y(S.upZ0)}" x2="${g.u}" y2="0" stroke="#d9a400" stroke-width="10" stroke-dasharray="30 18"/>`; }
      s+=`<circle cx="${g.u}" cy="${Y(g.z)}" r="46" fill="#fff" stroke="#c0392b" stroke-width="7"/><text class="lb2" x="${g.u+70}" y="${Y(g.z)+16}" style="text-anchor:start;fill:#c0392b">가스 밸브${g.pipe?' · 관은 상부장 관통':''}</text>`; }
    const wt=job.fx.water; if(wt&&wt.run===id) s+=`<circle cx="${wt.u}" cy="${Y(450)}" r="40" fill="#fff" stroke="#2f6fa3" stroke-width="6" stroke-dasharray="14 8"/><text class="lb2" x="${wt.u}" y="${Y(450)+110}" style="fill:#2f6fa3">수도 · 배수</text>`;
    for(const sk of job.fx.sinks.filter(x=>x.run===id)){ const fu=sk.faucetU, z=S.baseH;
      if(sk.faucet==='wall') s+=`<circle cx="${fu}" cy="${Y(z+300)}" r="45" fill="#c9cdcf" stroke="#6f7477" stroke-width="8"/><path d="M${fu} ${Y(z+300)}V${Y(z+420)}" stroke="#6f7477" stroke-width="18" stroke-linecap="round"/>`;
      else if(sk.faucet==='goose') s+=`<path d="M${fu} ${Y(z)}V${Y(z+330)}A70 70 0 0 1 ${fu+140} ${Y(z+330)}V${Y(z+260)}" fill="none" stroke="#6f7477" stroke-width="26" stroke-linecap="round"/>`;
      else s+=`<path d="M${fu} ${Y(z)}V${Y(z+230)}H${fu+150}" fill="none" stroke="#6f7477" stroke-width="26" stroke-linecap="round"/>`;
      s+=`<text class="lb2" x="${fu+200}" y="${Y(z+400)}" style="text-anchor:start">${sk.faucet==='goose'?'거위목 수전':sk.faucet==='wall'?'벽수전':'수전'}</text>`; }
    for(const c of r.context){ s+=R({x:c.u0,y:Y(c.z1),w:c.u1-c.u0,h:c.z1-c.z0},`fill="${c.up?up():low()}" fill-opacity=".9" stroke="#777" stroke-width="4" stroke-dasharray="26 14"`);
      if(c.ctr) s+=R({x:c.u0,y:Y(S.baseH),w:c.u1-c.u0,h:S.ctrT},`fill="url(#ctr)" stroke="#777" stroke-width="3"`);
      s+=`<text class="lb2" x="${(c.u0+c.u1)/2}" y="${Y((c.z0+c.z1)/2)}">${esc(c.label)}</text>`; }
    for(const p of r.placed){ if(p.w<150||['fridge','kimchi','appliance','gap'].includes(p.type)) continue;
      const [z0,z1]=KD.zRange(S,p.layer), cx=(p.u0+p.u1)/2;
      if(p.type==='hood'&&st.hood==='chimney'){ s+=`<text class="lb2" x="${cx}" y="${Y(z0+20)-10}">${KD.HOOD_NAME.chimney}</text>`; continue; }
      if(p.type==='dish') continue;
      const cy=Y((z0+z1)/2)+(p.type==='hood'?-60:0), bw=Math.min(380,p.w-28);
      const lab=p.type==='hood'?KD.HOOD_NAME[st.hood]:p.label.replace(/ \(.*\)/,'');
      s+=`<rect x="${cx-bw/2}" y="${cy-62}" width="${bw}" height="140" fill="#fff" fill-opacity=".8"/><text class="lbn" x="${cx}" y="${cy-4}">${p.w}${p.d!==p.defD?' · D'+p.d:''}</text><text class="lb2" x="${cx}" y="${cy+56}">${esc(lab)}</text>`; }
    const has=l=>r.placed.some(p=>p.layer===l);
    if(has('upper')) s+=chainH([...r.upperPts,...r.placed.filter(p=>p.layer==='tall').flatMap(p=>[p.u0,p.u1])],-260,0);
    s+=chainH([...r.basePts,r1],H+260,H);
    s+=chainH([0,r.len],H+560,H+260);
    const zs=[0,S.toe]; if(has('base')) zs.push(S.baseZ1,S.baseH); if(has('upper')) zs.push(S.upZ0,S.upZ1); if(has('tall')) zs.push(S.upZ1); if(r.molding.length) zs.push(H);
    const vx=r1+300; s+=chainV(zs.map(Y),vx,r1)+chainV([Y(0),Y(H)],vx+300,vx);
    const x0=r0-350, W=(r1-r0)+1150;
    const head=`<text class="ttl" x="${x0+50}" y="-700">${r.name} 입면도</text><text class="ttl2" x="${x0+560}" y="-700">${esc(r.desc)} · 정면에서 본 모습</text>`;
    return {s:head+s,x0,W,h:H+1550};
  }
  /* 한 면, 또는 id 없이 부르면 모든 면을 한 장에 위아래로 */
  function elev(id){
    const bs=(id?[id]:job.runs.map(r=>r.id)).map(elevBody), W=Math.max(...bs.map(b=>b.W));
    let y=0, s=''; bs.forEach((b,i)=>{ if(i) y+=150; s+=`<g transform="translate(${-b.x0} ${y+900})">${b.s}</g>`; y+=b.h; });
    const nb=notesBox(job,st,50,W-100), HH=y+200+nb.h;
    return `<svg${bs.length>1?' data-stack="1"':""} viewBox="0 0 ${W} ${HH}" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="${W}" height="${HH}" fill="#fbfaf6"/>${defs(st)}${s}${nb.svg(HH-200-nb.h)}${footer(job,st,50,HH-200,W-100)}</svg>`;
  }
  return {plan,elev};
};
})(window.KD = window.KD || {});
