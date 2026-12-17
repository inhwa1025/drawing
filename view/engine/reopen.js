/* 예전 현장 다시 열어 고치기 (2026-12-12)
 * 업자 어려움: 도면이 나온 뒤 자잘한 수정이 많은데, 매번 양식을 처음부터 다시 써야 했다.
 * - 양식: '예전 현장 불러오기' → 이 폰에서 보낸 현장 목록, 또는 예전 카톡 내용(#DATA) · 고객 링크(#z=)를 붙여넣으면 그대로 채워짐
 * - 보낼 때마다 / 새로 작성 · 불러오기 전에 지금 내용을 목록에 남김 (현장마다 최신 1개, 30개까지)
 * - 생성기: '양식에서 고치기' → 지금 데이터를 담은 양식 주소(#e=)를 연다
 * 다시 보내면 rev가 이어져서 '수정본 N'으로 나간다. 업체 확인(confirm)은 다시 받는다. */
(function(KD){
const RO={};
const b64u=bytes=>{ let s=''; for(let i=0;i<bytes.length;i+=8192) s+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192)); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); };
const unb64u=str=>{ const s=atob(str.replace(/-/g,'+').replace(/_/g,'/')); const b=new Uint8Array(s.length); for(let i=0;i<s.length;i++) b[i]=s.charCodeAt(i); return b; };
const pipe=async(bytes,stream)=>new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const PATH={kitchen:'form/',wardrobe:'wardrobe/',shoe:'shoe/',locker:'locker/'};
const NAME={kitchen:'주방',wardrobe:'붙박이장',shoe:'신발장',locker:'락카장'};
RO.typeOf=S=>S&&S.kind==='wardrobe'?(S.type||'wardrobe'):'kitchen';

/* 양식 주소용: #e=<deflate-raw> (압축 못 하면 #ej=<json>) */
RO.enc=async S=>{ const raw=new TextEncoder().encode(JSON.stringify(S));
  if(window.CompressionStream){ try{ return 'e='+b64u(await pipe(raw,new CompressionStream('deflate-raw'))); }catch(e){} }
  return 'ej='+b64u(raw); };
async function dec(k,v){ let b=unb64u(v);
  if(k==='e'||k==='z'){ if(!window.DecompressionStream) throw new Error('이 브라우저가 너무 오래돼서 열 수 없어요. 크롬이나 최신 사파리로 열어 주세요.'); b=await pipe(b,new DecompressionStream('deflate-raw')); }
  const d=JSON.parse(new TextDecoder().decode(b)); return (k==='z'||k==='j')?d&&d.S:d; }
/* 보낼 때 덧붙인 것은 빼고 양식 상태로 되돌림. 업체 확인은 고친 뒤 다시 받는다 */
RO.clean=S=>{ if(!S||typeof S!=='object'||S.v!==1) return null; const s=JSON.parse(JSON.stringify(S));
  /* 예전 주방 데이터(ledgeSep 없음)는 상판 깊이에 보조대가 들어 있음 → 지금 양식(보조대 빼고 적기)에 맞게 뺀다 */
  if(s.kind!=='wardrobe'&&!s.ledgeSep&&Array.isArray(s.walls)) for(const w of s.walls){ const l=parseInt(w.ledge)||0;
    if(l>0){ const d=(parseInt(w.ctrD)||parseInt(s.std&&s.std.ctrD)||600)-l; if(d>0) w.ctrD=String(d); } }
  delete s.ack; delete s.ackAt; delete s.ledgeSep; delete s.confirm; return s; };
/* 붙여넣은 글: 카톡 내용(#DATA …) · 고객 링크(…#z=…) · 양식 고치기 주소(…#e=…) */
RO.parse=async text=>{ const t=String(text||'');
  const m=t.match(/#DATA\s*(\{.*\})/); if(m){ try{ return RO.clean(JSON.parse(m[1])); }catch(e){ throw new Error('#DATA 줄이 잘렸어요. 카톡 메시지를 길게 눌러 전체 복사해 주세요.'); } }
  const h=t.match(/[#&](ej|e|z|j)=([A-Za-z0-9_-]{20,})/); if(h){ try{ return RO.clean(await dec(h[1],h[2])); }catch(e){ throw new Error(e&&/브라우저/.test(e.message)?e.message:'링크를 읽지 못했어요. 끝까지 복사했는지 확인해 주세요.'); } }
  return null; };
RO.fromHash=async()=>{ const h=location.hash.match(/(?:^#|&)(ej|e)=([A-Za-z0-9_-]+)/); return h?RO.clean(await dec(h[1],h[2])):null; };
RO.stripHash=()=>{ const h=location.hash.replace(/(^#|&)(ej|e)=[A-Za-z0-9_-]+/,'').replace(/^#?&?/,''); history.replaceState(null,'',location.pathname+location.search+(h?'#'+h:'')); };
/* 해당 종류 양식 주소. 공개 사이트 양식끼리는 상대 주소, 로컬 파일은 원본 양식, 생성기(아티팩트 등)는 공개 주소 */
RO.url=(S,enc)=>{ const t=RO.typeOf(S), p=location.pathname;
  if(location.protocol==='file:'||/-form\.html$/.test(p)||/\/viewer\/[^/]*$/.test(p)){
    const pre=/\/viewer\/[^/]*$/.test(p)?'../':''; return pre+(t==='kitchen'?'kitchen-form.html#':'wardrobe-form.html#'+(t==='wardrobe'?'':t+'&'))+enc; }
  if(/\/(form|wardrobe|shoe|locker)\/(index\.html)?$/.test(p)) return '../'+PATH[t]+'#'+enc;
  return String(KD.SHARE_BASE||'https://inhwa1025.github.io/drawing/view/').replace(/view\/?$/,'')+PATH[t]+'#'+enc; };

/* 이 폰에 남기는 현장 목록 (양식 종류마다) */
const rk=key=>key+'-recent';
RO.list=key=>{ try{ const l=JSON.parse(localStorage.getItem(rk(key))||'[]'); return Array.isArray(l)?l:[]; }catch(e){ return []; } };
RO.nowStr=()=>{ const d=new Date(), p=n=>String(n).padStart(2,'0'); return `${d.getMonth()+1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`; };
RO.remember=(key,S,note)=>{ if(!S) return; const s=RO.clean(S.kind==='wardrobe'?S:Object.assign({},S,{ledgeSep:true})); if(!s) return; /* 양식 상태는 이미 새 기준 */
  const id=(s.site||'').trim()||`(현장명 없음) ${s.date||''}`;
  const l=RO.list(key).filter(x=>x.id!==id); l.unshift({id,rev:s.rev||0,at:RO.nowStr(),note:note||'',data:s});
  try{ localStorage.setItem(rk(key),JSON.stringify(l.slice(0,30))); }catch(e){} };

/* 양식에 붙이기. o={key,type,has:S=>bool,get:()=>S,set:S=>void (render+save 포함)} */
RO.button='<button class="btn" type="button" id="roOpen">예전 현장 불러오기 · 고치기</button>';
RO.mount=o=>{
  const box=document.getElementById('ro'); if(!box) return;
  const st=document.createElement('style'); st.textContent=`.ro{margin-top:10px;border:1px solid var(--line);border-radius:8px;padding:12px;display:grid;gap:8px;background:var(--card)}
.ro b.t{font-size:15px}.ro .h{color:var(--muted);font-size:13px}.ro textarea{min-height:90px;font-size:13px}.ro .row{display:flex;gap:8px;flex-wrap:wrap}.ro .msg{font-size:13px;margin:0}.ro .msg.err{color:var(--bad,#c0392b)}.ro .msg.ok{color:var(--good,#1e7d4f)}`;
  document.head.appendChild(st);
  const show=(msg,cls)=>{ const l=RO.list(o.key);
    box.innerHTML=`<div class="ro"><b class="t">예전 현장 불러와서 고치기</b>
      <span class="h">처음부터 다시 쓰지 않아도 돼요. 불러온 뒤 <b>바뀐 칸만</b> 고치고 <b>보낼 내용 만들기</b>를 누르면 '수정본'으로 나가요.</span>
      ${l.length?`<label class="f"><span>이 폰에서 쓴 현장</span><select id="roSel"><option value="">고르세요 (${l.length}개)</option>${l.map((x,i)=>`<option value="${i}">${esc(x.id)} · ${x.rev?`보냄 ${x.rev}번`:'안 보냄'} · ${esc(x.at)}${x.note?` · ${esc(x.note)}`:''}</option>`).join('')}</select></label>`:''}
      <label class="f"><span>${l.length?'또는 ':''}예전에 보낸 카톡 내용이나 고객 링크를 붙여넣기</span><textarea id="roTxt" placeholder="카톡 메시지를 길게 눌러 전체 복사 → 여기에 붙여넣기 (맨 아래 #DATA 줄 포함). 고객 3D 링크도 돼요."></textarea></label>
      <div class="row"><button class="btn pri" type="button" id="roGo">불러오기</button><button class="btn" type="button" id="roX">닫기</button></div>
      <p class="msg ${cls||''}" id="roMsg">${msg||''}</p></div>`; box.hidden=false; };
  const apply=async(S2,how)=>{ const t2=RO.typeOf(S2);
    if(t2!==o.type){ const u=RO.url(S2,await RO.enc(S2)), a=new URL(u,location.href);
      if(a.pathname===location.pathname){ location.replace(a.href); location.reload(); } else location.href=a.href; return; }
    const cur=o.get(); if(o.has(cur)) RO.remember(o.key,cur,'불러오기 전 내용');
    o.set(S2); box.hidden=false;
    box.innerHTML=`<div class="ro"><p class="msg ok">${esc(S2.site||'현장')}${how?` (${how})`:''}을 불러왔어요. 바뀐 칸만 고친 뒤 맨 아래 <b>보낼 내용 만들기</b>를 누르세요.${S2.rev?` 이번에 보내면 <b>수정본 ${S2.rev+1}</b>이에요.`:''}${o.has(cur)?' 전에 쓰던 내용은 목록에 남겨뒀어요.':''}</p><div class="row"><button class="btn" type="button" id="roX">닫기</button></div></div>`;
    window.scrollTo(0,0); };
  document.addEventListener('click',async e=>{ const b=e.target.closest('#roOpen,#roGo,#roX'); if(!b) return;
    if(b.id==='roOpen'){ if(box.hidden) show(); else box.hidden=true; return; }
    if(b.id==='roX'){ box.hidden=true; box.innerHTML=''; return; }
    try{ const S2=await RO.parse(document.getElementById('roTxt').value);
      if(!S2) return show('읽을 내용이 없어요. 맨 아래 #DATA 줄까지 다 붙여넣었는지 봐주세요.','err');
      await apply(S2,NAME[RO.typeOf(S2)]+' 양식'); }catch(err){ show(err.message||String(err),'err'); } });
  document.addEventListener('change',async e=>{ if(e.target.id!=='roSel'||e.target.value==='') return;
    const x=RO.list(o.key)[+e.target.value]; if(x) await apply(JSON.parse(JSON.stringify(x.data))); });
  /* 생성기의 '양식에서 고치기'로 열린 주소 */
  return RO.fromHash().then(async S2=>{ if(!S2) return; RO.stripHash(); await apply(S2,''); })
    .catch(err=>{ RO.stripHash(); show(err.message||String(err),'err'); });
};
KD.RO=RO;
})(window.KD = window.KD || {});
