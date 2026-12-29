/* 고객용 결과물: PDF · 긴 이미지 · 고객용 3D 링크.
 * 생성기(viewer/index.html)와 고객 페이지(site/view)가 같이 쓴다. */
(function(KD){
/* 고객 페이지 주소. 도메인을 바꾸면 여기만 고친다 */
KD.SHARE_BASE = 'https://inhwa1025.github.io/drawing/view/';

KD.fileBase = job => job.meta.site.replace(/[\\/:*?"<>|()]/g,'').trim() || '현장';

async function svgToCanvas(svgStr,W){
  const vb=svgStr.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number), H=Math.round(W*vb[3]/vb[2]);
  const xml=svgStr.replace('<svg ',`<svg width="${W}" height="${H}" `);
  const img=new Image(); await new Promise((ok,no)=>{ img.onload=ok; img.onerror=no; img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml); });
  const c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'); g.fillStyle='#fbfaf6'; g.fillRect(0,0,W,H); g.drawImage(img,0,0,W,H); return c;
}
KD.svgToCanvas=svgToCanvas;

/* 1쪽: 3D 시안 + 마감 요약. 기준 폭 2400px로 배치하고 W에 맞게 비율 조정 */
function cover(job,st,v3,W){
  const k=W/2400, head=230, imgH=1440, foot=470, c=document.createElement('canvas'); c.width=W; c.height=Math.round((head+imgH+foot)*k);
  const g=c.getContext('2d'), F="'IBM Plex Sans KR','Malgun Gothic',sans-serif";
  g.fillStyle='#fbfaf6'; g.fillRect(0,0,W,c.height);
  if(v3) g.drawImage(v3.capture(W,Math.round(imgH*k)),0,head*k);
  g.scale(k,k);
  if(!v3){ g.fillStyle='#e4e6e6'; g.fillRect(0,head,2400,imgH); }
  g.fillStyle='#1b2427'; g.font=`700 84px ${F}`; g.fillText(`${job.meta.site} 주방 시안`,90,125);
  g.fillStyle='#5a676c'; g.font=`500 44px ${F}`; g.fillText([job.meta.shape&&`${job.meta.shape} 주방`,job.meta.company,job.meta.date].filter(Boolean).join('  ·  '),92,190);
  const sp=KD.ctrSpec(st.ctr), items=[['상부장 · 키큰장',KD.FIN[st.up].name,KD.FIN[st.up].color],['하부장',KD.FIN[st.low].name,KD.FIN[st.low].color],['상판',`${sp.brand} ${sp.name}`,'stone'],['손잡이',KD.HANDLE_NAME[st.handle||'channel'],null]];
  const y0=head+imgH+60;
  items.forEach(([key,v,col],i)=>{ const x=90+(i%2)*1110, y=y0+Math.floor(i/2)*170;
    if(col==='stone') g.drawImage(KD.stone(sp).canvas,0,0,200,200,x,y,130,130); else if(col){ g.fillStyle=col; g.fillRect(x,y,130,130); }
    if(col){ g.strokeStyle='#8a9296'; g.lineWidth=3; g.strokeRect(x,y,130,130); }
    const tx=col?x+165:x; g.fillStyle='#6a7478'; g.font=`500 38px ${F}`; g.fillText(key,tx,y+48); g.fillStyle='#1b2427'; g.font=`600 52px ${F}`; g.fillText(v,tx,y+115); });
  g.fillStyle='#8a9296'; g.font=`500 34px ${F}`; g.fillText('실제 색과 결은 샘플로 확인해 주세요. 치수는 다음 쪽 3D 오더 · 문짝 오더를 기준으로 합니다.',90,head+imgH+foot-40);
  return c;
}

/* 3D 시안, 3D 오더, 문짝 오더 → canvas 배열 */
KD.packPages=async function(job,st,v3,W){
  if(document.fonts&&document.fonts.ready) await document.fonts.ready;
  // 3D 오더 화면에서 저장해도 표지는 실사 3D로
  const pl=v3&&v3.isPlain&&v3.isPlain(); if(pl) v3.build(job,st,{plain:false});
  /* ㅁ자(D벽이 A벽을 마주 봄): 3D 오더를 3장으로 (2026-12-28 사용자 "앞판 전체 · 왼쪽 다 · 오른쪽이랑 1800 부분").
     장마다 앞을 가리는 벽을 통째로 숨기고(cutaway) 그 벽들을 정면에서 봄. 실사 표지는 1장 그대로 */
  const runs=job.runs, A=runs[0], Bq=runs.find(r=>r.kind==='right'), Cq=runs.find(r=>r.kind==='left'), Dq=runs.find(r=>r.kind==='far'&&r.placed.length);
  const multi=v3&&v3.getView&&v3.cutaway&&Dq&&Bq;
  const views=multi?(()=>{ const LA=A.len/1e3, LB=Bq.len/1e3, LC=Cq?Cq.len/1e3:1;
    /* 1 = A + C를 ㄱ자처럼 (B · D 숨김, 오른쪽 앞에서), 2 = B + D (사용자 2026-12-29) */
    return [Cq?{hide:[Bq.id,Dq.id],p:[LA+2.4,3.2,LC+2.6],t:[LA*.56,.95,LC*.42]}:{hide:[Dq.id],p:[LA*.5,3.1,LB+3.3],t:[LA*.5,1.05,.4]},
      {hide:[A.id,Cq&&Cq.id,'title'].filter(Boolean),p:[-.5,3.2,-.6],t:[LA*.75,.8,LB*.7]}].filter(Boolean); })():null;
  const shot=H=>{ const c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,W,H); g.drawImage(v3.capture(W,H),0,0); return c; };
  const viewShot=vw=>{ const keep=v3.getView(); try{ v3.cutaway(vw.hide); v3.setView(vw.p,vw.t); return shot(Math.round(W*.6)); } finally{ v3.cutaway(null); v3.setView(keep.p,keep.t); } };
  /* ㅁ자 표지: 천장을 빼고 방 안 위에서 내려다봐서 네 벽이 다 조금씩 보이게 (2026-12-29 사용자 "냉장고 쪽이 안 보임") */
  const cvView=multi?{p:[A.len/1e3*.6,6.2,Bq.len/1e3+3.4],t:[A.len/1e3*.47,.5,Bq.len/1e3*.42]}:null, keep0=cvView&&v3.getView();
  let cv; try{ if(cvView){ v3.cutaway([]); v3.setView(cvView.p,cvView.t); } cv=cover(job,st,v3,W); } finally{ if(cvView){ v3.cutaway(null); v3.setView(keep0.p,keep0.t); } if(pl) v3.build(job,st,{plain:true}); }
  const out=[cv];
  // 2쪽: 3D 오더 (고객 링크 탭과 같은 3장 구성: 3D · 3D 오더 · 문짝 오더. 평면 · 입면도는 뺌 2026-12-02)
  if(v3){ if(!pl) v3.build(job,st,{plain:true});
    try{ const H=Math.round(W*.6), c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d');
      if(views) for(const vw of views) out.push(viewShot(vw));
      else { g.fillStyle='#fff'; g.fillRect(0,0,W,H); g.drawImage(v3.capture(W,H),0,0); out.push(c); } }
    finally{ if(!pl) v3.build(job,st,{plain:false}); } }
  // 문짝 오더 한 장 (고친 문이 있으면 고친 크기). 업체가 그대로 문짝을 주문할 수 있게
  if(KD.doorOrder&&st.order!==false){ const o=KD.doorOrder(job,st); if(o.rows.length) out.push(await svgToCanvas(KD.orderPages(job,st,o,{})[0],W)); }
  return out;
};

/* kind: 'pdf' | 'long' → {blob, name} */
KD.packFile=async function(job,st,v3,kind){
  const pg=await KD.packPages(job,st,v3,kind==='pdf'?2400:1440);
  if(kind==='pdf'){
    if(!window.jspdf) throw new Error('PDF 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.');
    const PW=842; let pdf=null;
    for(const c of pg){ const PH=PW*c.height/c.width, o=PH>PW?'p':'l';
      if(!pdf) pdf=new window.jspdf.jsPDF({unit:'pt',format:[PW,PH],orientation:o,compress:true}); else pdf.addPage([PW,PH],o);
      pdf.addImage(c.toDataURL('image/jpeg',.9),'JPEG',0,0,PW,PH); }
    return {blob:pdf.output('blob'), name:`${KD.fileBase(job)}_주방도면.pdf`};
  }
  const gap=40, W=pg[0].width, H=pg.reduce((s,c)=>s+c.height,0)+gap*(pg.length-1), c=document.createElement('canvas'); c.width=W; c.height=H;
  const g=c.getContext('2d'); g.fillStyle='#d9dcdc'; g.fillRect(0,0,W,H); let y=0; for(const p of pg){ g.drawImage(p,0,y); y+=p.height+gap; }
  return {blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.9)), name:`${KD.fileBase(job)}_주방도면.jpg`};
};

/* 고객용 링크: 양식 데이터 + 고른 마감을 압축해서 주소 # 뒤에 붙인다 (서버에 저장하지 않음)
 * 형식: #z=<deflate-raw base64url>  (압축 못 하는 브라우저면 #j=<base64url>) */
const b64u=bytes=>{ let s=''; for(let i=0;i<bytes.length;i+=8192) s+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192)); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); };
const unb64u=str=>{ const s=atob(str.replace(/-/g,'+').replace(/_/g,'/')); const b=new Uint8Array(s.length); for(let i=0;i<s.length;i++) b[i]=s.charCodeAt(i); return b; };
const pipe=async(bytes,stream)=>new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
KD.encodeShare=async function(S,st){
  const raw=new TextEncoder().encode(JSON.stringify({S,st}));
  if(window.CompressionStream){ try{ return 'z='+b64u(await pipe(raw,new CompressionStream('deflate-raw'))); }catch(e){} }
  return 'j='+b64u(raw);
};
KD.decodeShare=async function(hash){
  const m=String(hash).replace(/^#/,'').match(/^([zj])=(.+)$/); if(!m) return null;
  let bytes=unb64u(m[2]);
  if(m[1]==='z'){ if(!window.DecompressionStream) throw new Error('이 브라우저가 너무 오래돼서 열 수 없어요. 크롬이나 최신 사파리로 열어 주세요.'); bytes=await pipe(bytes,new DecompressionStream('deflate-raw')); }
  return JSON.parse(new TextDecoder().decode(bytes));
};
KD.shareLink=async(S,st)=>KD.SHARE_BASE+'#'+await KD.encodeShare(S,st);
})(window.KD = window.KD || {});
