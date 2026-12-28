/* =====================================================================
   SIP-L23 · Captação Alberto Pompeu — casca visual da dash do webinar
   (menu lateral, topbar fixa com período/plataforma/público, heatmaps,
   seleção de campanha/conjunto/anúncio que filtra a ABA INTEIRA).
   Dados: window.SIP.data.l23 (build.ps1 = mesmo motor da dash antiga
   scaleagenciaaa/sip-s1-dash → mesmos números). Meta já vem com imposto
   ×1,1385 no build; o toggle do topo tira (metas sempre c/ imposto).
===================================================================== */
(function(){
'use strict';
const SIP=window.SIP||{}, D=((SIP.data||{})[SIP.defaultFunnel||'l23'])||((SIP.data||{}).l23)||{};
const TAX=+D.taxMultiplier||1.1385;
const isQuente=c=>/QUENTE|RMKT|AQC|AQUEC/i.test(c||'');
const arr=a=>Array.isArray(a)?a:[];

/* ---------------- format ---------------- */
const nf0=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:0});
const nf1=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
const nf2=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const ok=v=>v!=null&&isFinite(v);
const brl=v=>!ok(v)?'-':'R$ '+nf2.format(v);
const brl0=v=>!ok(v)?'-':'R$ '+nf0.format(v);
const pct=v=>!ok(v)?'-':nf2.format(v*100)+'%';
const pct1=v=>!ok(v)?'-':nf1.format(v*100)+'%';
const pct0=v=>!ok(v)?'-':nf0.format(v*100)+'%';
const intf=v=>!ok(v)?'-':nf0.format(v);
const numf=v=>!ok(v)?'-':nf1.format(v);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm=s=>(s==null?'':String(s)).normalize('NFKD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const brdate=d=>{ if(!d) return '-'; const p=d.split('-'); return p[2]+'/'+p[1]+'/'+p[0]; };
const br5=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'-';
const WD=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const weekday=d=>{ const dt=new Date(d+'T00:00:00'); return isNaN(dt)?'':WD[dt.getDay()]; };
function pad(n){return String(n).padStart(2,'0');}
function dstr(dt){return dt.getFullYear()+'-'+pad(dt.getMonth()+1)+'-'+pad(dt.getDate());}
function addDays(s,n){const dt=new Date(s+'T00:00:00');dt.setDate(dt.getDate()+n);return dstr(dt);}
const ndays=(a,b)=>Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/86400000)+1;
const isDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'');
const clamp=v=>Math.max(0,Math.min(1,ok(v)?v:0));
const dv=(a,b)=>b?a/b:null;
const $=id=>document.getElementById(id);

/* ---------------- dados (grain compacto) ---------------- */
const NM={c:[],s:[],a:[]}, SC=[], IX={c:new Map(),s:new Map(),a:new Map()};
function intern(k,key,label){ const m=IX[k]; if(!m.has(key)){ m.set(key,NM[k].length); NM[k].push(label); } return m.get(key); }
const DC=((SIP.data||{}).cbn)||{};
const mapGrain=src=>arr(src).filter(r=>isDate(r.date)).map(r=>{
  const c=intern('c',r.campaign||'',r.campaign||'(sem campanha)');
  const s=intern('s',(r.campaign||'')+'\u001f'+(r.adset||''),r.adset||'(sem conjunto)'); SC[s]=c;
  const a=intern('a',r.ad||'',r.ad||'(sem anúncio)');
  return {d:r.date,p:r.channel==='meta'?'m':'g',t:isQuente(r.campaign)?'q':'f',c,s,a,
    sp:+r.spend||0,im:+r.impr||0,ck:+r.clicks||0,lp:+r.lpv||0,ld:+r.leads||0,la:+r.la||0,lb:+r.lb||0,lc:+r.lc||0}; });
const GRAIN_L23=mapGrain(D.grain), GRAIN_CBN=mapGrain(DC.grain);
let GRAIN=GRAIN_L23;
const CT=[]; GRAIN_L23.concat(GRAIN_CBN).forEach(r=>{ CT[r.c]=r.t; });
let DMIN=D.dateMin||null, DMAX=D.dateMax||null;
GRAIN.forEach(r=>{ if(!DMIN||r.d<DMIN) DMIN=r.d; if(!DMAX||r.d>DMAX) DMAX=r.d; });
const DM_L23=[DMIN,DMAX]; let DM_CBN=[DC.dateFrom||null,null];
GRAIN_CBN.forEach(r=>{ if(!DM_CBN[0]||r.d<DM_CBN[0]) DM_CBN[0]=r.d; if(!DM_CBN[1]||r.d>DM_CBN[1]) DM_CBN[1]=r.d; });
arr(DC.leadsDaily).forEach(r=>{ if(isDate(r.date)&&(!DM_CBN[1]||r.date>DM_CBN[1])) DM_CBN[1]=r.date; });
if(DM_CBN[1]&&(!DMAX||DM_CBN[1]>DMAX)) DMAX=DM_CBN[1];
function todayBR(){ try{ return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()); }catch(e){ return dstr(new Date()); } }
const TODAY_REAL=todayBR();
const TODAY=(DMAX&&DMAX>TODAY_REAL)?DMAX:TODAY_REAL;
const nameC=i=>NM.c[i]||('#'+i), nameS=i=>NM.s[i]||('#'+i), nameA=i=>NM.a[i]||('#'+i);

/* ---------------- metas ---------------- */
const GOAL={total:+(D.goal&&D.goal.spend)||500000, date:(D.goal&&D.goal.date)||'2027-01-10',
  split:D.goalSplit||{google:0.8,meta:0.2}, temp:D.goalTemp||{quente:0.7,frio:0.3}};
const TQ=+GOAL.temp.quente||0.7, TF=+GOAL.temp.frio||0.3;
const PSHARE={g:+GOAL.split.google||0.8, m:+GOAL.split.meta||0.2};
/* tudo SEM filtro (meta é do funil inteiro), Meta c/ imposto */
function goalStats(){
  const A={g:{s:0,q:0,f:0,by:{},byQ:{},byF:{},today:0},m:{s:0,q:0,f:0,by:{},byQ:{},byF:{},today:0}}, dates={};
  GRAIN.forEach(r=>{ const a=A[r.p]; a.s+=r.sp; a.by[r.d]=(a.by[r.d]||0)+r.sp; dates[r.d]=1;
    if(r.t==='q'){ a.q+=r.sp; a.byQ[r.d]=(a.byQ[r.d]||0)+r.sp; } else { a.f+=r.sp; a.byF[r.d]=(a.byF[r.d]||0)+r.sp; }
    if(r.d===TODAY_REAL) a.today+=r.sp; });
  const ds=Object.keys(dates).sort(), last7=ds.slice(-7);
  const daysLeft=TODAY_REAL<=GOAL.date?ndays(TODAY_REAL,GOAL.date):0;
  const start=ds[0]||TODAY_REAL, totalDays=Math.max(1,ndays(start,GOAL.date)), elapsed=Math.max(0,Math.min(totalDays,ndays(start,TODAY_REAL)));
  const avg7=by=>last7.length?last7.reduce((s,d)=>s+(by[d]||0),0)/last7.length:0;
  function box(k){ const a=A[k], G=GOAL.total*PSHARE[k], rem=Math.max(0,G-a.s), need=daysLeft?rem/daysLeft:0, pace=avg7(a.by);
    const gq=G*TQ, gf=G*TF;
    return {k,G,s:a.s,q:a.q,f:a.f,today:a.today,rem,need,pace,proj:a.s+pace*daysLeft,done:a.s>=G,
      gq,gf,remQ:Math.max(0,gq-a.q),remF:Math.max(0,gf-a.f),needQ:daysLeft?Math.max(0,gq-a.q)/daysLeft:0,needF:daysLeft?Math.max(0,gf-a.f)/daysLeft:0,
      paceQ:avg7(a.byQ),paceF:avg7(a.byF),shareQ:dv(a.q,a.q+a.f),by:a.by,byQ:a.byQ,byF:a.byF}; }
  const g=box('g'), m=box('m');
  const s=g.s+m.s, rem=Math.max(0,GOAL.total-s), byT={}; ds.forEach(d=>byT[d]=(g.by[d]||0)+(m.by[d]||0));
  const pace=avg7(byT);
  const q=g.q+m.q, f=g.f+m.f;
  return {g,m,s,rem,need:daysLeft?rem/daysLeft:0,pace,proj:s+pace*daysLeft,daysLeft,start,totalDays,elapsed,idealFrac:clamp(elapsed/totalDays),
    q,f,gq:GOAL.total*TQ,gf:GOAL.total*TF,needQ:daysLeft?Math.max(0,GOAL.total*TQ-q)/daysLeft:0,needF:daysLeft?Math.max(0,GOAL.total*TF-f)/daysLeft:0,
    shareQ:dv(q,q+f),dates:ds,byT,today:g.today+m.today};
}

/* ---------------- STATE ---------------- */
const STATE={
  page:'funil', from:null, to:null, preset:'todo', tax:true, plat:'all', temp:'all',
  selDays:new Set(), selC:new Set(), selA:new Set(), selAd:new Set(),
  sort:{}, colw:JSON.parse(localStorage.getItem('l23_colw')||'{}'), pgMetric:'conv', pgSel:null, profClass:'all',
};
function dateActive(d){
  if(!d) return false;
  if(STATE.selDays.size&&DAYSEL[STATE.page]) return STATE.selDays.has(d);
  return (!STATE.from||d>=STATE.from)&&(!STATE.to||d<=STATE.to);
}
const DAYSEL={funil:1,cbn:1};
const inPeriod=d=>d&&(!STATE.from||d>=STATE.from)&&(!STATE.to||d<=STATE.to);
const inRange=(d,a,b)=>d&&d>=a&&d<=b;
const platOk=r=>STATE.plat==='all'||r.p===STATE.plat;
/* ex = dimensões que NÃO filtram (C campanha, A conjunto, D anúncio, T público) */
function scope(ex, rows){
  ex=ex||'';
  let f=(rows||GRAIN).filter(platOk);
  if(ex.indexOf('T')<0&&STATE.temp!=='all') f=f.filter(r=>r.t===STATE.temp);
  if(ex.indexOf('C')<0&&STATE.selC.size) f=f.filter(r=>STATE.selC.has(String(r.c)));
  if(ex.indexOf('A')<0&&STATE.selA.size) f=f.filter(r=>STATE.selA.has(String(r.s)));
  if(ex.indexOf('D')<0&&STATE.selAd.size) f=f.filter(r=>STATE.selAd.has(String(r.a)));
  return f;
}
const active=ex=>scope(ex).filter(r=>dateActive(r.d));

/* ---------------- agregação ---------------- */
function newB(){return {spG:0,spM:0,spQ:0,spF:0,im:0,ck:0,ckM:0,lp:0,vis:0,ld:0,ldG:0,ldM:0,ldQ:0,ldF:0,visG:0,visM:0,la:0,lb:0,lc:0,n:0};}
const mf=()=>STATE.tax?1:1/TAX;              /* Meta: dado já com imposto */
function add(a,r){
  const sp=r.p==='m'?r.sp*mf():r.sp;
  if(r.p==='m'){ a.spM+=r.sp; a.ldM+=r.ld; a.vis+=r.lp; a.visM+=r.lp; a.ckM+=r.ck; }
  else { a.spG+=r.sp; a.ldG+=r.ld; a.vis+=r.ck; a.visG+=r.ck; }
  if(r.t==='q'){ a.spQ+=sp; a.ldQ+=r.ld; } else { a.spF+=sp; a.ldF+=r.ld; }
  a.im+=r.im; a.ck+=r.ck; a.lp+=r.lp; a.ld+=r.ld; a.la+=r.la; a.lb+=r.lb; a.lc+=r.lc; a.n++;
  return a;
}
function derive(a){
  const gG=a.spG, gM=a.spM*mf(), g=gG+gM;
  const sc=a.la+a.lb+a.lc;
  return {gasto:g, gG, gM, gQ:a.spQ, gF:a.spF, im:a.im, ck:a.ck, vis:a.vis, ld:a.ld, la:a.la, lb:a.lb, lc:a.lc, sc,
    cpm:a.im?g/a.im*1000:null, ctr:a.im?a.ck/a.im:null, cpc:a.ck?g/a.ck:null,
    cpv:a.vis?g/a.vis:null, cr:a.ckM?a.lp/a.ckM:null,
    cpl:a.ld?g/a.ld:null, conv:a.vis?a.ld/a.vis:null,
    cplG:a.ldG?gG/a.ldG:null, cplM:a.ldM?gM/a.ldM:null, cplQ:a.ldQ?a.spQ/a.ldQ:null, cplF:a.ldF?a.spF/a.ldF:null,
    convG:a.visG?a.ldG/a.visG:null, convM:a.visM?a.ldM/a.visM:null,
    pq:(a.spQ+a.spF)?a.spQ/(a.spQ+a.spF):null, cpla:a.la?g/a.la:null, pa:sc?a.la/sc:null};
}
function totals(rows){ const a=newB(); rows.forEach(r=>add(a,r)); return a; }
function daily(rows){
  const m={}; rows.forEach(r=>{ add(m[r.d]||(m[r.d]=Object.assign(newB(),{d:r.d})),r); });
  return Object.values(m).sort((a,b)=>a.d<b.d?-1:1);
}
function aggBy(rows,key){
  const m={}; rows.forEach(r=>{ const k=String(r[key]); const a=m[k]||(m[k]=Object.assign(newB(),{pg:0,pm:0,tq:0,tf:0})); add(a,r); if(r.p==='g') a.pg++; else a.pm++; if(r.t==='q') a.tq++; else a.tf++; });
  return m;
}

/* ---------------- tabela interativa ---------------- */
function colWidth(cfg,c){ const s=(STATE.colw[cfg.id]||{})[c.key]; if(s) return s; if(c.w) return c.w;
  if(c.type==='date') return 96; if(c.type==='dim') return c.big?300:150; return 88; }
const FMTT={brl:brl,brl0:brl0,pct:pct,pct1:pct1,int:intf,num:numf,date:brdate};
function fmtCell(t,v){ if(t==='html') return v==null?'':v; const f=FMTT[t]; return f?f(v):esc(v==null?'-':v); }
function renderTable(cfg){
  const table=$(cfg.id); if(!table) return;
  const ss=STATE.sort[cfg.id]; let rows=cfg.rows.slice();
  if(ss){ const c=cfg.cols.find(x=>x.key===ss.key);
    rows.sort((a,b)=>{ let va=a.cells[ss.key], vb=b.cells[ss.key];
      if(c&&(c.type==='dim'||c.type==='html')){ va=a.sort&&a.sort[ss.key]!=null?a.sort[ss.key]:va; vb=b.sort&&b.sort[ss.key]!=null?b.sort[ss.key]:vb;
        if(typeof va==='number'||typeof vb==='number'){ va=ok(va)?va:-Infinity; vb=ok(vb)?vb:-Infinity; return ss.dir==='asc'?va-vb:vb-va; }
        va=norm(va); vb=norm(vb); return ss.dir==='asc'?(va<vb?-1:va>vb?1:0):(va>vb?-1:va<vb?1:0); }
      va=ok(va)?va:-Infinity; vb=ok(vb)?vb:-Infinity; return ss.dir==='asc'?va-vb:vb-va; }); }
  const ext={};
  cfg.cols.forEach(c=>{ if(c.heat&&c.heat!=='cpl5'){ const vs=rows.map(r=>r.cells[c.key]).filter(ok); ext[c.key]=vs.length?[Math.min(...vs),Math.max(...vs)]:null; }});
  const widths=cfg.cols.map(c=>colWidth(cfg,c)), totalW=widths.reduce((a,b)=>a+b,0);
  const colgroup='<colgroup>'+cfg.cols.map((c,i)=>`<col style="width:${widths[i]}px">`).join('')+'</colgroup>';
  const thead='<thead><tr>'+cfg.cols.map((c,i)=>{
    const sc=ss&&ss.key===c.key?(ss.dir==='asc'?'sorted-asc':'sorted-desc'):'';
    return `<th class="${c.type==='dim'?'dim ':''}${sc}" data-k="${c.key}" data-ci="${i}"${c.tip?` title="${esc(c.tip)}"`:''}>${c.label}<span class="rsz"></span></th>`;
  }).join('')+'</tr></thead>';
  const tbody='<tbody>'+(rows.length?rows.map(r=>{
    const sel=cfg.selSet&&cfg.selSet.has(r.k);
    const tds=cfg.cols.map(c=>{ const v=r.cells[c.key]; let bg='';
      if(c.heat==='cpl5') bg=`background:${heat(v,0,0,'cpl5')}`;
      else if(c.heat&&ext[c.key]) bg=`background:${heat(v,ext[c.key][0],ext[c.key][1],c.heat)}`;
      const t=c.type==='dim'?` title="${esc(r.tip&&r.tip[c.key]||v)}"`:'';
      return `<td class="${c.type==='dim'?'dim':''}${c.type==='html'?' tg':''}" style="${bg}"${t}>${fmtCell(c.type,v)}${starOf(c,v)}</td>`; }).join('');
    return `<tr class="${sel?'sel':''}${r.cls?' '+r.cls:''}" data-k="${encodeURIComponent(r.k)}">${tds}</tr>`;
  }).join(''):`<tr><td class="dim" colspan="${cfg.cols.length}" style="color:var(--muted)">Sem dados no período/filtro.</td></tr>`)+'</tbody>';
  let tfoot='';
  if(cfg.total) tfoot='<tfoot><tr>'+cfg.cols.map((c,i)=>{ const v=cfg.total[c.key];
    return `<td class="${c.type==='dim'?'dim':''}">${i===0&&v==null?'Total Geral':fmtCell(c.type,v)+starOf(c,v)}</td>`; }).join('')+'</tr></tfoot>';
  table.style.width=totalW+'px';
  table.innerHTML=colgroup+thead+tbody+tfoot;
  const cols=table.querySelector('colgroup').children;
  table.querySelectorAll('thead th').forEach(th=>th.addEventListener('click',e=>{
    if(e.target.classList.contains('rsz')) return;
    const k=th.dataset.k, cur=STATE.sort[cfg.id];
    if(!cur||cur.key!==k) STATE.sort[cfg.id]={key:k,dir:'desc'};
    else if(cur.dir==='desc') STATE.sort[cfg.id]={key:k,dir:'asc'};
    else delete STATE.sort[cfg.id];
    renderTable(cfg);
  }));
  table.querySelectorAll('thead th .rsz').forEach(g=>g.addEventListener('mousedown',e=>{
    e.preventDefault(); e.stopPropagation();
    const th=g.parentElement, k=th.dataset.k, ci=+th.dataset.ci, x0=e.clientX, w0=cols[ci].offsetWidth, tw0=table.offsetWidth;
    document.body.style.userSelect='none';
    const mv=ev=>{ const nw=Math.max(56,w0+(ev.clientX-x0)); cols[ci].style.width=nw+'px'; table.style.width=(tw0-w0+nw)+'px';
      (STATE.colw[cfg.id]=STATE.colw[cfg.id]||{})[k]=nw; };
    const up=()=>{ document.removeEventListener('mousemove',mv); document.removeEventListener('mouseup',up); document.body.style.userSelect=''; localStorage.setItem('l23_colw',JSON.stringify(STATE.colw)); };
    document.addEventListener('mousemove',mv); document.addEventListener('mouseup',up);
  }));
  if(cfg.onSelect) table.querySelectorAll('tbody tr[data-k]').forEach(tr=>tr.addEventListener('click',e=>cfg.onSelect(decodeURIComponent(tr.dataset.k),e)));
  else table.classList.add('nosel');
}
const HEAT_HUE={gasto:'--heat-gasto',fat:'--heat-fat',roas:'--heat-roas'};
const CPL_IDEAL=5, CPL_MB=4.5, CPL_EXC=4;
const starOf=(c,v)=>c.heat==='cpl5'&&ok(v)&&Math.round(v*100)/100<=CPL_EXC?' <span class="cpl-star" title="CPL excelente (até R$ 4)">★</span>':'';
function heat(v,lo,hi,kind){
  if(kind==='roas'){ if(!ok(v)) return 'transparent';   /* ROAS (debriefing): >= 1,2x verde · < 0,8x vermelho */
    if(v>=1.2){ const c=hx2rgb(cvar('--heat-fat')); return `rgba(${c[0]},${c[1]},${c[2]},${(0.18+0.4*Math.min(1,(v-1.2)/1.8)).toFixed(3)})`; }
    if(v<0.8){ const c=hx2rgb(cvar('--heat-gasto')); return `rgba(${c[0]},${c[1]},${c[2]},${(0.15+0.4*Math.min(1,(0.8-v)/0.8)).toFixed(3)})`; }
    return 'transparent'; }
  if(kind==='cpl5'){ if(!ok(v)) return 'transparent'; v=Math.round(v*100)/100;   /* compara pelo valor exibido (centavos) */
    /* régua do CPL (21/12): ≤ R$ 5 bom (verde fraco) · ≤ R$ 4,50 muito bom (verde médio) · ≤ R$ 4 excelente (verde forte + ★) · acima de R$ 5 vermelho, cheio em R$ 10 */
    if(v<=CPL_IDEAL){ const a=v<=CPL_EXC?0.62:(v<=CPL_MB?0.40:0.20), c=hx2rgb(cvar('--heat-fat')); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
    const t=Math.min(1,(v-CPL_IDEAL)/CPL_IDEAL), c=hx2rgb(cvar('--heat-gasto')); return `rgba(${c[0]},${c[1]},${c[2]},${(0.10+0.5*t).toFixed(3)})`; }
  if(!ok(v)||hi===lo||!HEAT_HUE[kind]) return 'transparent';
  const t=Math.max(0,Math.min(1,(v-lo)/(hi-lo))), c=hx2rgb(cvar(HEAT_HUE[kind]));
  return `rgba(${c[0]},${c[1]},${c[2]},${(0.06+0.5*t).toFixed(3)})`;
}
function toggleSet(set,key,ctrl){
  if(ctrl){ set.has(key)?set.delete(key):set.add(key); }
  else { const only=set.has(key)&&set.size===1; set.clear(); if(!only) set.add(key); }
}

/* ---------------- gráficos ---------------- */
const charts={};
const cvar=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const hx2rgb=h=>{h=(h||'').replace('#','').trim();if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h||'888888',16);return [(n>>16)&255,(n>>8)&255,n&255];};
const PALV=['--cc1','--cc2','--cc3','--cc4','--cc5','--cc6','--cc7','--cc8','--cc9','--cc10'];
const pal=()=>PALV.map(v=>cvar(v)||'#888');
const cmuted=()=>cvar('--muted')||'#6B7280', cink=()=>cvar('--ink')||'#1A1D2E', cgrid=()=>cvar('--grid')||'#EEF0F5';
const colG=()=>cvar('--plat-g')||'#4285F4', colM=()=>cvar('--plat-m')||'#7C5CFF';
const colQ=()=>cvar('--hot')||'#FF7A45', colF=()=>cvar('--cold')||'#38BDF8';
function destroy(id){ if(charts[id]){ charts[id].destroy(); delete charts[id]; } }
const FMT={brl:brl,brl0:brl0,pct:pct,pct1:pct1,num:numf,int:intf};
const hasChart=()=>typeof window.Chart!=='undefined';
const lbl=d=>d.slice(8,10)+'/'+d.slice(5,7);
const baseOpts=(extra)=>Object.assign({responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false}},extra||{});
const legendOpts=()=>({labels:{color:cink(),boxWidth:10,usePointStyle:true,font:{size:11}}});

function comboChart(id,dd){
  destroy(id); const el=$(id); if(!el||!hasChart()) return;
  const mut=cmuted(), gr=cgrid();
  const sp=x=>x.spG+x.spM*mf();
  charts[id]=new Chart(el,{data:{labels:dd.map(x=>lbl(x.d)),datasets:[
      {type:'bar',label:'Leads Google',data:dd.map(x=>x.ldG),backgroundColor:colG(),stack:'l',yAxisID:'y',borderRadius:2,order:4},
      {type:'bar',label:'Leads Meta',data:dd.map(x=>x.ldM),backgroundColor:colM(),stack:'l',yAxisID:'y',borderRadius:2,order:4},
      {type:'line',label:'Gasto',data:dd.map(x=>+sp(x).toFixed(2)),borderColor:cvar('--chart-gasto'),backgroundColor:cvar('--chart-gasto'),yAxisID:'y1',borderWidth:2,pointRadius:2,tension:.25,order:2},
      {type:'line',label:'CPL',data:dd.map(x=>x.ld?+(sp(x)/x.ld).toFixed(2):null),borderColor:cink(),backgroundColor:cink(),yAxisID:'y2',borderWidth:2,pointRadius:2,spanGaps:true,tension:.25,order:0},
    ]},
    options:baseOpts({plugins:{legend:legendOpts(),
        tooltip:{callbacks:{label:c=>{const v=c.raw,ax=c.dataset.yAxisID;return c.dataset.label+': '+(ax==='y'?intf(v):brl(v));}}}},
      scales:{x:{stacked:true,ticks:{color:mut,font:{size:10}},grid:{display:false}},
        y:{stacked:true,position:'left',beginAtZero:true,ticks:{color:mut,font:{size:10}},grid:{color:gr},title:{display:true,text:'Leads',color:mut,font:{size:10}}},
        y1:{position:'right',beginAtZero:true,ticks:{color:mut,font:{size:10},callback:v=>brl0(v)},grid:{display:false},title:{display:true,text:'Gasto',color:mut,font:{size:10}}},
        y2:{position:'right',beginAtZero:true,ticks:{color:mut,font:{size:10},callback:v=>'R$'+nf0.format(v)},grid:{display:false},title:{display:true,text:'CPL',color:mut,font:{size:10}}}
}})});
}
function multiLine(id,labels,series,opts){
  destroy(id); const el=$(id); if(!el||!hasChart()) return;
  opts=opts||{}; const mut=cmuted(), useR=series.some(s=>s.axis==='R');
  const datasets=series.map(s=>({type:s.bar?'bar':'line',label:s.label,data:s.data,borderColor:s.color,backgroundColor:s.bar?s.color:s.color,yAxisID:s.axis==='R'?'y1':'y',borderDash:s.dash?[5,4]:[],
    borderWidth:s.bar?0:2,pointRadius:s.dash?0:2,spanGaps:true,tension:s.step?0:.25,stepped:s.step?'middle':false,stack:s.stack,borderRadius:s.bar?2:0,order:s.bar?5:1,_fmt:FMT[s.fmt]||numf}));
  const scales={x:{stacked:series.some(s=>s.stack),ticks:{color:mut,font:{size:9},maxRotation:0,autoSkip:true,autoSkipPadding:8},grid:{display:false}},
    y:{stacked:series.some(s=>s.stack&&s.axis!=='R'),position:'left',beginAtZero:true,ticks:{color:mut,font:{size:9},precision:(opts.L||{}).fmt==='int'?0:undefined,callback:v=>(FMT[(opts.L||{}).fmt]||numf)(v)},grid:{color:cgrid()}}};
  if(useR) scales.y1={position:'right',beginAtZero:true,max:(opts.R||{}).max,grid:{display:false},ticks:{color:mut,font:{size:9},callback:v=>(FMT[(opts.R||{}).fmt]||numf)(v)}};
  charts[id]=new Chart(el,{data:{labels,datasets},
    options:baseOpts({plugins:{legend:Object.assign(legendOpts(),{onClick:opts.onLegend||Chart.defaults.plugins.legend.onClick}),tooltip:{callbacks:Object.assign({label:c=>c.dataset.label+': '+(c.dataset._fmt||numf)(c.raw)},opts.footer?{footer:opts.footer}:{})}},
      scales})});
}
/* CPL por dia, 1 linha por item (top 6 por gasto) — segue a mesma seleção da tabela acima */
function cplDimChart(id,rows,key,nameFn){
  destroy(id); const el=$(id); if(!el||!hasChart()) return;
  const spT={}; rows.forEach(r=>{ spT[r[key]]=(spT[r[key]]||0)+r.sp*(r.p==='m'?mf():1); });
  let items=Object.keys(spT).sort((a,b)=>spT[b]-spT[a]);
  const sel={c:STATE.selC,s:STATE.selA,a:STATE.selAd}[key];
  if(sel&&sel.size) items=items.filter(k=>sel.has(String(k)));
  items=items.slice(0,6);
  const days=[...new Set(rows.map(r=>r.d))].sort();
  const K=(c,d)=>c+'|'+d, sp={}, ld={};
  rows.forEach(r=>{ const k=K(r[key],r.d); sp[k]=(sp[k]||0)+r.sp*(r.p==='m'?mf():1); ld[k]=(ld[k]||0)+r.ld; });
  const P=pal();
  const ds=items.map((c,i)=>{ const nm=nameFn(c); return {label:nm.length>26?nm.slice(0,26)+'…':nm,
    data:days.map(d=>{const l=ld[K(c,d)]||0; return l?+((sp[K(c,d)]||0)/l).toFixed(2):null;}),
    borderColor:P[i%P.length],backgroundColor:P[i%P.length],borderWidth:2,pointRadius:1.5,spanGaps:true,tension:.25}; });
  const mut=cmuted();
  charts[id]=new Chart(el,{type:'line',data:{labels:days.map(lbl),datasets:ds},
    options:baseOpts({plugins:{legend:{labels:{color:cink(),boxWidth:8,font:{size:9}}},tooltip:{callbacks:{label:c=>c.dataset.label+': '+brl(c.raw)}}},
      scales:{x:{ticks:{color:mut,font:{size:9},maxRotation:0,autoSkip:true,autoSkipPadding:8},grid:{display:false}},
        y:{beginAtZero:true,ticks:{color:mut,font:{size:9},callback:v=>'R$'+nf0.format(v)},grid:{color:cgrid()}}}})});
}

/* ---------------- badges ---------------- */
const tempBadge=t=>t==='q'?'<span class="tb q">Quente</span>':'<span class="tb f">Frio</span>';
const platBadge=a=>a.pg&&a.pm?'<span class="pb g">G</span><span class="pb m">M</span>':(a.pm?'<span class="pb m">Meta</span>':'<span class="pb g">Google</span>');
function pacePill(v,lo,hi){ if(!ok(v)) return '<span class="pace off">—</span>'; lo=lo||0.9; hi=hi||1.1; const c=v>=lo&&v<=hi?'ok':(v<lo-0.15||v>hi+0.2?'bad':'warn'); return `<span class="pace ${c}">${pct1(v)}</span>`; }
/* % quente vs alvo 70% (±5 pp = no alvo) */
function qPill(v){ if(!ok(v)) return '<span class="pace off">—</span>'; const d=Math.abs(v-TQ); const c=d<=0.05?'ok':(d<=0.12?'warn':'bad'); return `<span class="pace ${c}">${pct0(v)}</span>`; }

/* ---------------- colunas ---------------- */
const METRIC_COLS=[
  {key:'gasto',label:'Gasto',heat:'gasto',type:'brl',w:104},
  {key:'meta',label:'% da meta',heat:'fat',type:'pct',w:92,tip:'Gasto ÷ meta da plataforma × fatia do público (Google quente R$ 280 mil · Google frio R$ 120 mil · Meta quente R$ 70 mil · Meta frio R$ 30 mil)'},
  {key:'share',label:'% do Gasto',heat:'fat',type:'pct',w:90,tip:'Participação no gasto total do período'},
  {key:'im',label:'Impressões',heat:'fat',type:'int',w:96},
  {key:'cpm',label:'CPM',heat:'gasto',type:'brl',w:80},
  {key:'ck',label:'Cliques',heat:'fat',type:'int',w:76},
  {key:'ctr',label:'CTR',heat:'fat',type:'pct',w:72},
  {key:'cpc',label:'CPC',heat:'gasto',type:'brl',w:76},
  {key:'vis',label:'Visitas',heat:'fat',type:'int',w:76,tip:'Meta: visualizações da página de destino (LPV) · Google: cliques'},
  {key:'cr',label:'Connect',heat:'fat',type:'pct',w:80,tip:'LPV ÷ cliques (só Meta)'},
  {key:'cpv',label:'Custo/Visita',heat:'gasto',type:'brl',w:96},
  {key:'ld',label:'Leads',heat:'fat',type:'int',w:72},
  {key:'cpl',label:'CPL',heat:'cpl5',type:'brl',w:82,tip:'Até R$ 5 bom · até R$ 4,50 muito bom · até R$ 4 excelente (★) · acima de R$ 5 vermelho (R$ 10+ = vermelho cheio)'},
  {key:'conv',label:'Conv. Página',heat:'fat',type:'pct',w:100,tip:'Meta: leads ÷ LPV · Google: leads ÷ cliques'},
];
/* 21/12: Leads e CPL logo depois do Gasto nas tabelas de campanha/conjunto/anúncio */
(function(){ const mv=['ld','cpl'].map(k=>METRIC_COLS.find(c=>c.key===k)); mv.forEach(c=>METRIC_COLS.splice(METRIC_COLS.indexOf(c),1));
  METRIC_COLS.splice(METRIC_COLS.findIndex(c=>c.key==='gasto')+1,0,...mv); })();
function metricCells(d,skip){ const o={}; METRIC_COLS.forEach(c=>{ if(!skip||skip.indexOf(c.key)<0) o[c.key]=d[c.key]; }); return o; }
const DAILY_FIRST=['cpl','cpm','conv','ld','gasto'];
const DAILY_COLS=[{key:'date',label:'Data',type:'date'},{key:'wd',label:'Dia',type:'dim',w:52}]
  .concat(DAILY_FIRST.map(k=>METRIC_COLS.find(c=>c.key===k))).concat([
  {key:'gG',label:'Gasto Google',heat:'gasto',type:'brl',w:108},{key:'gM',label:'Gasto Meta',heat:'gasto',type:'brl',w:104},
  {key:'gQ',label:'🔥 Quente',heat:'gasto',type:'brl',w:104},{key:'gF',label:'❄️ Frio',heat:'gasto',type:'brl',w:100},
  {key:'pq',label:'% quente',type:'html',w:86,tip:'Parte do gasto em público quente · alvo 70% (±5 pp)'}])
  .concat(METRIC_COLS.filter(c=>['meta','share','lb','lc','la','cpla','gasto','cpl','cpm','conv','ld'].indexOf(c.key)<0));

/* sinal de otimização = CPL vs mediana da tabela */
function medianOf(a){ const s=a.filter(ok).sort((x,y)=>x-y); if(!s.length) return null; const m=s.length>>1; return s.length%2?s[m]:(s[m-1]+s[m])/2; }
function signal(d,med){
  if(d.gasto<=0) return {t:'—',c:'off',o:9};
  if(d.ld<3||d.cpl==null||!med.cpl) return {t:'🕐 Poucos leads',c:'wait',o:3};
  if(d.cpl<=0.8*med.cpl) return {t:'Acelerar',c:'go',o:0};
  if(d.cpl>=1.35*med.cpl) return {t:'Revisar',c:'bad',o:5};
  return {t:'Manter',c:'keep',o:2};
}

/* ---------------- deltas vs período anterior ---------------- */
function prevWindow(){
  if(STATE.selDays.size||!STATE.from||!STATE.to) return null;
  const span=ndays(STATE.from,STATE.to); if(!(span>=1)) return null;
  const from=addDays(STATE.from,-span); if(DMIN&&addDays(STATE.from,-1)<DMIN) return null;
  return {from,to:addDays(STATE.from,-1),span};
}
const GOOD_LOW={gasto:1,cpm:1,cpc:1,cpv:1,cpl:1,cpla:1};
function deltaBadge(cur,prev,key){
  if(!ok(cur)||!ok(prev)||prev===0) return '';
  const p=(cur-prev)/Math.abs(prev)*100; if(!isFinite(p)) return '';
  const flat=Math.abs(p)<0.05||key==='gasto', up=cur>prev, good=flat?null:(GOOD_LOW[key]?!up:up);
  if(key==='gasto') return `<span class="delta flat">${up?'▲':'▼'} ${nf1.format(Math.abs(p))}%</span>`;
  return `<span class="delta ${flat?'flat':(good?'good':'bad')}" title="vs ${nf0.format(prevWindow().span)} dias anteriores">${flat?'→':(up?'▲':'▼')} ${nf1.format(Math.abs(p))}%</span>`;
}

/* ---------------- funil vertical (cards) ---------------- */
function renderFunnel(id,steps){
  $(id).innerHTML=steps.map(s=>{
    const color=s[4]?`var(${s[4]})`:'var(--accent-blue)', hi=(s[3]==='gasto');
    const secs=s[2].map(x=>`<div><span class="s-label">${x[0]}</span><span class="s-val${x[2]?' s-pill '+x[2]:''}">${x[1]}</span></div>`).join('');
    return `<div class="step" style="${hi?'border-color:'+color:'border-left-color:'+color}"><div class="step-main"><div class="m-label">${s[0]}</div>
      <div class="m-val"${hi?` style="color:${color}"`:''}>${s[1]}</div>${s[5]?`<div class="m-delta">${s[5]}</div>`:''}</div><div class="secs">${secs}</div></div>`;
  }).join('');
}
function funnelSteps(d,p){
  const P=k=>p?p[k]:null;
  return [
    ['Gasto Total',brl(d.gasto),[['Google',brl0(d.gG)],['Meta',brl0(d.gM)],['🔥 Quente',brl0(d.gQ)],['❄️ Frio',brl0(d.gF)]],'gasto','--heat-gasto',deltaBadge(d.gasto,P('gasto'),'gasto')],
    ['Impressões',intf(d.im),[['CPM',brl(d.cpm)]],'im','--c6',deltaBadge(d.im,P('im'),'im')],
    ['Cliques',intf(d.ck),[['CPC',brl(d.cpc)],['CTR',pct(d.ctr)]],'ck','--c1',deltaBadge(d.ck,P('ck'),'ck')],
    ['Visitas na Página',intf(d.vis),[['Custo/Visita',brl(d.cpv)],['Connect (Meta)',pct(d.cr)]],'vis','--c4',deltaBadge(d.vis,P('vis'),'vis')],
    ['Leads',intf(d.ld),[['CPL',brl(d.cpl),'cac'],['Conv. Página',pct(d.conv)],['CPL Google',brl(d.cplG)],['CPL Meta',brl(d.cplM)]],'ld','--heat-fat',deltaBadge(d.ld,P('ld'),'ld')],
    ['Leadscore (pesquisa)',intf(d.la)+' <small class="abc-s">A</small>',[['B',intf(d.lb)],['C',intf(d.lc)],['% A',pct1(d.pa)],['CPL A',brl(d.cpla),'roas']],'la','--tier-funil',deltaBadge(d.la,P('la'),'la')],
  ];
}

/* ---------------- funil horizontal ---------------- */
function hfPhrase(r,one,many){
  if(!ok(r)||r<=0) return 'ninguém ainda';
  if(r>1.05) return 'mais que a etapa anterior';
  if(r>=0.95) return 'quase todos '+many;
  if(r>=0.5) return Math.round(r*10)+' a cada 10 '+many;
  return '1 a cada '+nf0.format(Math.round(1/r))+' '+one;
}
function renderHFunnel(id,d){
  const el=$(id); if(!el) return;
  const steps=[
    ['Impressões',d.im,null,'quem viu o anúncio'],
    ['Cliques',d.ck,['CTR',d.ctr,'clica','clicam']],
    ['Visitas na página',d.vis,['Visita/clique',d.ck?d.vis/d.ck:null,'abre a página','abrem a página']],
    ['Leads',d.ld,['Conv. pág.',d.conv,'vira lead','viram lead']]];
  const n=steps.length, H=150, hMax=150, hMin=92, hs=steps.map((_,i)=>hMax-(hMax-hMin)*i/(n-1));
  const shape='<div class="hf-shape">'+steps.map((s,i)=>{
    const hl=hs[i], hr=i<n-1?hs[i+1]:hs[i]-8, tl=(H-hl)/2, tr=(H-hr)/2;
    const r=s[2], rate=r?`<div class="hf-in-rate"><span class="hf-in-lbl">${r[0]}</span><span class="hf-in-val">${pct(r[1])}</span></div>`
      :`<div class="hf-in-rate"><span class="hf-in-lbl">CPM</span><span class="hf-in-val">${brl(d.cpm)}</span></div>`;
    return `<div class="hf-seg" style="background:var(--hf${i+1});clip-path:polygon(0 ${tl}px,100% ${tr}px,100% ${H-tr}px,0 ${H-tl}px)"><div class="hf-num">${intf(s[1])}</div>${rate}</div>`;
  }).join('')+'</div>';
  const names='<div class="hf-names">'+steps.map(s=>`<div><div class="hf-name">${s[0]}</div><div class="hf-phrase">${s[2]?hfPhrase(s[2][1],s[2][2],s[2][3]):s[3]}</div></div>`).join('')+'</div>';
  el.innerHTML=shape+names;
}

/* ---------------- visão macro ---------------- */
const mcard=(l,v,s,tier,neg)=>`<div class="mcard ${tier||''}"><div class="ml">${l}</div><div class="mv${neg?' neg':''}">${v}</div><div class="ms">${s||''}</div></div>`;
const mrow=(t,c)=>`<div class="macro-row-title">${t}</div><div class="macro-row${c.length===5?' r5':''}">${c.join('')}</div>`;
function renderMacro(id,a,d){
  const el=$(id); if(!el) return;
  const invTxt=STATE.tax?'Meta c/ imposto':'Meta sem imposto';
  const nd=STATE.selDays.size?STATE.selDays.size:(STATE.from&&STATE.to?ndays(STATE.from,STATE.to):1);
  el.innerHTML=
    mrow('Investimento',[
      mcard('Investimento total',brl(d.gasto),invTxt+' · Google sem'),
      mcard('Google Ads',brl(d.gG),pct1(dv(d.gG,d.gasto))+' do total · alvo 80%'),
      mcard('Meta Ads',brl(d.gM),pct1(dv(d.gM,d.gasto))+' do total · alvo 20%'),
      mcard('Imposto Meta',brl(a.spM-a.spM/TAX),'+'+nf2.format((TAX-1)*100)+'% sobre o gerenciador'),
      mcard('Média por dia',brl(nd?d.gasto/nd:null),nd+' dia'+(nd>1?'s':'')+' no período')])+
    mrow('Público quente × frio',[
      mcard('🔥 Quente',brl(d.gQ),pct1(d.pq)+' do gasto · alvo 70%','t-hot'),
      mcard('❄️ Frio',brl(d.gF),pct1(ok(d.pq)?1-d.pq:null)+' do gasto · alvo 30%','t-cold'),
      mcard('CPL quente',brl(d.cplQ),'<b>'+intf(a.ldQ)+'</b> leads','t-hot'),
      mcard('CPL frio',brl(d.cplF),'<b>'+intf(a.ldF)+'</b> leads','t-cold')])+
    mrow('Captação (leads atribuídos às campanhas)',[
      mcard('Leads',intf(d.ld),'<b>'+intf(a.ldG)+'</b> Google · <b>'+intf(a.ldM)+'</b> Meta','t-front'),
      mcard('CPL',brl(d.cpl),'Google <b>'+brl(d.cplG)+'</b> · Meta <b>'+brl(d.cplM)+'</b>','t-front'),
      mcard('Conversão de página',pct1(d.conv),'Google <b>'+pct1(d.convG)+'</b> · Meta <b>'+pct1(d.convM)+'</b>','t-front'),
      mcard('Leads por dia',intf(nd?d.ld/nd:null),'média do período','t-front')]);
}

/* ---------------- faixa da meta de verba ---------------- */
const bar=(v,color,ideal)=>`<div class="ws-bar"><i style="width:${(clamp(v)*100).toFixed(1)}%${color?';background:'+color:''}"></i>${ok(ideal)&&ideal>0&&ideal<1?`<em style="left:${(ideal*100).toFixed(1)}%" title="ritmo ideal hoje"></em>`:''}</div>`;
function statusTxt(need,pace,done){
  if(done) return '<b class="g-ok">✓ meta batida</b>';
  if(pace<=0) return '<span class="muted">sem gasto nos últimos dias</span>';
  const diff=need-pace; return diff>1?'<b class="g-bad">acelerar +'+brl0(diff)+'/dia</b>':'<b class="g-ok">ritmo atual cobre ✓</b>';
}
function qfBar(share,tgt){
  const s=ok(share)?share:0;
  return `<div class="qf-bar"><i class="q" style="width:${(s*100).toFixed(1)}%"></i><i class="f" style="width:${((1-s)*100).toFixed(1)}%"></i><em style="left:${(tgt*100).toFixed(1)}%" title="alvo ${pct0(tgt)} quente"></em></div>`;
}
function renderGoalStrip(){
  const el=$('goalStrip'); if(!el) return;
  const S=goalStats(), dl=brdate(GOAL.date);
  const plat=(x,name,color,isM)=>`<div class="ws-c"><div class="ws-l"><span class="dot" style="background:${color}"></span>${name} · meta ${brl0(x.G)}</div>
    <div class="ws-v">${brl0(x.s)} <small>${pct1(dv(x.s,x.G))}</small></div>${bar(dv(x.s,x.G),color,S.idealFrac)}
    <div class="ws-x">investir <b>${brl0(x.need)}/dia</b>${isM?' <span class="muted">(≈ '+brl0(x.need/TAX)+' no gerenciador)</span>':''}</div>
    <div class="ws-x qf-need"><span class="hot">🔥 ${brl0(x.needQ)}/dia</span><span class="cold">❄️ ${brl0(x.needF)}/dia</span></div></div>`;
  el.innerHTML=`<div class="ws">
    <div class="ws-head"><div><div class="ws-t">🎯 Meta de verba SIP-L23 · ${brl0(GOAL.total)} até ${dl}</div>
      <div class="ws-s"><b>${intf(S.daysLeft)}</b> dias restantes (incl. hoje) · 80% Google / 20% Meta · dentro de cada uma 70% quente / 30% frio · Meta c/ imposto · não muda com o filtro de período</div></div>
      <button class="btn" id="gsGo">Ver Metas de verba →</button></div>
    <div class="ws-grid">
      <div class="ws-c"><div class="ws-l">Investido no L23</div><div class="ws-v">${brl0(S.s)} <small>${pct1(dv(S.s,GOAL.total))}</small></div>${bar(dv(S.s,GOAL.total),null,S.idealFrac)}<div class="ws-x">falta <b>${brl0(S.rem)}</b> · ritmo ideal hoje ${pct0(S.idealFrac)}</div></div>
      <div class="ws-c hl"><div class="ws-l">Quanto investir por dia</div><div class="ws-v">${brl0(S.need)}<small>/dia</small></div><div class="ws-x">ritmo 7 dias <b>${brl0(S.pace)}/dia</b></div><div class="ws-x">${statusTxt(S.need,S.pace,S.s>=GOAL.total)}</div></div>
      ${plat(S.g,'Google Ads',colG(),false)}
      ${plat(S.m,'Meta Ads',colM(),true)}
      <div class="ws-c"><div class="ws-l">Público quente × frio</div><div class="ws-v"><span class="hot">${pct0(S.shareQ)}</span> <small>/</small> <span class="cold">${pct0(ok(S.shareQ)?1-S.shareQ:null)}</span></div>${qfBar(S.shareQ,TQ)}
        <div class="ws-x">alvo <b>70 / 30</b> · Google ${pct0(S.g.shareQ)} quente · Meta ${pct0(S.m.shareQ)} quente</div></div>
    </div></div>`;
  const b=$('gsGo'); if(b) b.addEventListener('click',()=>setPage('verba'));
}


/* ---------------- meta × investido do período (dinâmica, igual ao "quanto investir por dia") ----------------
   meta do dia d (por nível) = (meta do nível − investido do nível até d−1) ÷ dias de d até a data final (inclusive).
   meta do período = soma das metas dos dias do período. Sempre o funil L23 inteiro (ignora filtros de campanha/plataforma/temperatura). */
const GP_SPD=(()=>{ const m={}; GRAIN_L23.forEach(r=>{ const k=r.p+(r.t==='q'?'q':'f'); (m[r.d]=m[r.d]||{gq:0,gf:0,mq:0,mf:0})[k]+=r.sp; }); return m; })();
const GP_LV={gq:['gq'],gf:['gf'],mq:['mq'],mf:['mf'],g:['gq','gf'],m:['mq','mf']};
const gpShare=k=>(k[0]==='g'?PSHARE.g:PSHARE.m)*(k.length===1?1:(k[1]==='q'?TQ:TF));
function goalPeriod(){
  const start=DM_L23[0]; if(!start) return null;
  let dates;
  if(STATE.selDays.size&&DAYSEL[STATE.page]) dates=[...STATE.selDays].sort();
  else { dates=[]; let a=STATE.from||start, b=STATE.to||TODAY_REAL; if(a<start) a=start; if(b>TODAY_REAL) b=TODAY_REAL;
    for(let d=a; d<=b; d=addDays(d,1)) dates.push(d); }
  dates=dates.filter(d=>d>=start&&d<=TODAY_REAL); if(!dates.length) return null;
  const last=dates[dates.length-1], cum={gq:0,gf:0,mq:0,mf:0}, R={};
  Object.keys(GP_LV).forEach(k=>R[k]={goal:0,act:0});
  const want=new Set(dates);
  for(let d=start; d<=last; d=addDays(d,1)){
    const sp=GP_SPD[d]||{gq:0,gf:0,mq:0,mf:0};
    if(want.has(d)){ const left=d<=GOAL.date?ndays(d,GOAL.date):0;
      Object.entries(GP_LV).forEach(([k,bs])=>{ const done=bs.reduce((s,b)=>s+cum[b],0), G=GOAL.total*gpShare(k);
        R[k].goal+=left?Math.max(0,G-done)/left:0; R[k].act+=bs.reduce((s,b)=>s+sp[b],0); }); }
    Object.keys(cum).forEach(b=>cum[b]+=sp[b]);
  }
  const f=mf(); ['m','mq','mf'].forEach(k=>{ R[k].goal*=f; R[k].act*=f; });
  R.all={goal:R.g.goal+R.m.goal, act:R.g.act+R.m.act};
  R.q={goal:R.gq.goal+R.mq.goal, act:R.gq.act+R.mq.act}; R.f={goal:R.gf.goal+R.mf.goal, act:R.gf.act+R.mf.act};
  return {R,dates,n:dates.length,today:want.has(TODAY_REAL)};
}
function gpStatus(x){
  const p=x.goal>0?x.act/x.goal:(x.act>0?Infinity:null), diff=x.act-x.goal;
  if(p===null) return {cls:'ok',p:null,txt:'sem meta'};
  if(p>1.10) return {cls:'over',p,txt:'▲ passou '+brl0(diff)};
  if(p<0.90) return {cls:'under',p,txt:'▼ faltou '+brl0(-diff)};
  return {cls:'ok',p,txt:'✓ no alvo ('+(diff>=0?'+':'−')+brl0(Math.abs(diff))+')'};
}
function gpLine(x,label){
  const s=gpStatus(x), mx=Math.max(x.goal,x.act)||1;
  return `<div class="gp ${s.cls}"><span class="gp-l">🎯 ${label}</span>
    <span><em>Meta</em><b>${brl0(x.goal)}</b></span><span><em>Investido</em><b>${brl0(x.act)}</b></span>
    <span class="gp-bar" title="barra = investido · traço = meta"><i style="width:${(x.act/mx*100).toFixed(1)}%"></i><u style="left:${(x.goal/mx*100).toFixed(1)}%"></u></span>
    <span class="gp-p">${s.p===Infinity?'acima':pct0(s.p)}</span><span class="gp-s">${s.txt}</span></div>`;
}
function gpMini2(x,label){ return `<span class="gp-tl"><span class="gp-tn">${label}</span>${gpMini(x)}<em>Investido</em><b>${brl0(x.act)}</b></span>`; }
function gpMini(x){ const s=gpStatus(x);
  return `<span class="gp-mini ${s.cls}" title="Meta ${brl0(x.goal)} · Investido ${brl0(x.act)}"><em>Meta</em><b>${brl0(x.goal)}</b> <i>${s.p===Infinity?'acima':pct0(s.p)} ${s.cls==='over'?'▲':s.cls==='under'?'▼':'✓'}</i></span>`; }

/* ---------------- cabeçalho: total · Meta · Google (com quente/frio) ---------------- */
function qfSplit(rows){
  const G={all:newB(),g:newB(),m:newB(),gq:newB(),gf:newB(),mq:newB(),mf:newB()};
  rows.forEach(r=>{ add(G.all,r); add(G[r.p],r); add(G[r.p+(r.t==='q'?'q':'f')],r); });
  const o={}; Object.keys(G).forEach(k=>o[k]=derive(G[k])); return o;
}
function renderHeader(id,rows,pw){
  const el=$(id); if(!el) return;
  const X=qfSplit(rows), P=pw?qfSplit(scope('').filter(r=>inRange(r.d,pw.from,pw.to))):null;
  const GP=STATE.page==='funil'?goalPeriod():null;
  const dl=(k,key)=>P?deltaBadge(X[k][key],P[k][key],key):'';
  const kpi=(lab,val,delta,cls)=>`<div class="hk ${cls||''}"><div class="hk-l">${lab}</div><div class="hk-v">${val}</div><div class="hk-d">${delta||''}</div></div>`;
  const tline=(k,icon,name,cls)=>{ const x=X[k]; return `<div class="hq ${cls}"><span class="hq-n">${icon} ${name}</span>
    <span><em>Invest.</em><b>${brl0(x.gasto)}</b></span><span><em>Leads</em><b>${intf(x.ld)}</b></span><span><em>CPL</em><b>${brl(x.cpl)}</b></span>${GP?gpMini(GP.R[k]):''}</div>`; };
  const plat=(k,name,color)=>{ const x=X[k];
    return `<div class="hp" style="--pc:${color}"><div class="hp-t"><span class="dot" style="background:${color}"></span>${name}<small>${pct1(dv(x.gasto,X.all.gasto))} do investimento</small></div>
      <div class="hk-row">${kpi('Investimento',brl(x.gasto),dl(k,'gasto'))}${kpi('Leads',intf(x.ld),dl(k,'ld'))}${kpi('CPL',brl(x.cpl),dl(k,'cpl'),'cpl')}</div>
      ${GP?gpLine(GP.R[k],'Meta do período'):''}
      ${tline(k+'q','🔥','Quente','hot')}${tline(k+'f','❄️','Frio','cold')}</div>`; };
  const A=X.all;
  el.innerHTML=`<div class="hdr">
    <div class="hp hp-all"><div class="hp-t">Total do período<small>${STATE.tax?'Meta c/ imposto':'Meta sem imposto'} · leads atribuídos às campanhas</small></div>
      <div class="hk-row">${kpi('Investimento total',brl(A.gasto),dl('all','gasto'),'big')}${kpi('Leads total',intf(A.ld),dl('all','ld'),'big')}${kpi('CPL geral',brl(A.cpl),dl('all','cpl'),'big cpl')}</div>
      <div class="hq-all"><span class="hot">🔥 Quente <b>${pct0(A.pq)}</b> do investimento · CPL ${brl(A.cplQ)}</span><span class="cold">❄️ Frio <b>${pct0(ok(A.pq)?1-A.pq:null)}</b> · CPL ${brl(A.cplF)}</span></div>
      ${GP?`<div class="gp-box"><div class="gp-h">Meta de verba × investido · ${GP.n===1?br5(GP.dates[0]):br5(GP.dates[0])+' a '+br5(GP.dates[GP.n-1])} (${GP.n} ${GP.n===1?'dia':'dias'})${GP.today?' · <b>hoje ainda em andamento</b>':''}
        <span class="gp-i" title="Meta do dia = (meta da plataforma/temperatura − o que já foi investido até o dia anterior) ÷ dias que faltam até ${brdate(GOAL.date)}. Meta do período = soma das metas de cada dia. Compara o funil L23 inteiro: não muda com filtro de campanha, plataforma ou temperatura.">ⓘ</span></div>
        ${gpLine(GP.R.all,'Geral')}
        <div class="gp-t">${gpMini2(GP.R.q,'🔥 Quente')}${gpMini2(GP.R.f,'❄️ Frio')}</div></div>`:''}</div>
    <div class="hdr-plats">${plat('m','Meta Ads',colM())}${plat('g','Google Ads',colG())}</div>
  </div>`;
}

/* ---------------- barra de filtros ativos ---------------- */
function renderFilterBar(){
  const el=$('filterBar'); if(!el) return;
  const chips=[];
  const addc=(lab,set,nameFn,k)=>set.forEach(v=>chips.push(`<span class="fchip"><em>${lab}</em>${esc(nameFn(v))}<button data-fk="${k}" data-fv="${encodeURIComponent(v)}" title="Remover">✕</button></span>`));
  if(DAYSEL[STATE.page]){
    addc('Campanha',STATE.selC,nameC,'C'); addc('Conjunto',STATE.selA,nameS,'A'); addc('Anúncio',STATE.selAd,nameA,'D');
    if(STATE.selDays.size) chips.push(`<span class="fchip"><em>Dias</em>${[...STATE.selDays].sort().map(br5).join(', ')}<button data-fk="T" title="Remover">✕</button></span>`);
  }
  if(STATE.plat!=='all'&&PAGE_PLAT[STATE.page]) chips.push(`<span class="fchip"><em>Plataforma</em>${STATE.plat==='g'?'Google':'Meta'}<button data-fk="P" title="Remover">✕</button></span>`);
  if(STATE.temp!=='all'&&PAGE_TEMP[STATE.page]) chips.push(`<span class="fchip"><em>Público</em>${STATE.temp==='q'?'Quente':'Frio'}<button data-fk="Q" title="Remover">✕</button></span>`);
  el.hidden=!chips.length;
  el.innerHTML=chips.length?'<span class="fb-t">Filtrando a aba inteira:</span>'+chips.join(''):'';
  el.querySelectorAll('button[data-fk]').forEach(b=>b.addEventListener('click',()=>{
    const k=b.dataset.fk, v=decodeURIComponent(b.dataset.fv||'');
    if(k==='C') STATE.selC.delete(v); else if(k==='A') STATE.selA.delete(v); else if(k==='D') STATE.selAd.delete(v);
    else if(k==='T') { STATE.selDays.clear(); syncDateInputs(); } else if(k==='P') { STATE.plat='all'; renderSwitches(); }
    else if(k==='Q') { STATE.temp='all'; renderSwitches(); }
    renderAll();
  }));
}

/* =====================================================================
   PAGE: Funil & Otimização
===================================================================== */
function selDim(dim,key,ctrl){
  const sets={C:STATE.selC,A:STATE.selA,D:STATE.selAd}, s=sets[dim];
  if(ctrl){ s.has(key)?s.delete(key):s.add(key); }
  else { const sole=s.has(key)&&s.size===1&&!Object.entries(sets).some(([k,x])=>k!==dim&&x.size);
    Object.values(sets).forEach(x=>x.clear()); if(!sole) s.add(key); }
  renderAll();
}
function renderFunil(){
  const rows=active(''), a=totals(rows), d=derive(a);
  const pw=prevWindow(), pd=pw?derive(totals(scope('').filter(r=>inRange(r.d,pw.from,pw.to)))):null;
  renderHeader('fHeader',rows,pw);
  renderHFunnel('fHFunnel',d);
  renderMacro('fMacro',a,d);
  const dd=daily(rows), L=dd.map(x=>lbl(x.d));
  comboChart('fCombo',dd);
  const dv2=(f,n)=>dd.map(x=>{const v=derive(x)[f];return ok(v)?+v.toFixed(n):null;});
  multiLine('fCpmCtr',L,[{label:'CPM',data:dv2('cpm',2),color:cvar('--chart-cpm'),fmt:'brl',axis:'L'},
    {label:'CTR',data:dv2('ctr',4),color:cvar('--chart-ctr'),fmt:'pct',axis:'R'}],{L:{fmt:'brl'},R:{fmt:'pct'}});
  multiLine('fCplPlat',L,[{label:'CPL Google',data:dv2('cplG',2),color:colG(),fmt:'brl'},
    {label:'CPL Meta',data:dv2('cplM',2),color:colM(),fmt:'brl'},
    {label:'CPL geral',data:dv2('cpl',2),color:cink(),fmt:'brl'}],{L:{fmt:'brl'}});
  multiLine('fConv',L,[{label:'Conv. Google (lead ÷ clique)',data:dv2('convG',4),color:colG(),fmt:'pct'},
    {label:'Conv. Meta (lead ÷ LPV)',data:dv2('convM',4),color:colM(),fmt:'pct'},
    {label:'Conv. geral',data:dv2('conv',4),color:cink(),fmt:'pct'}],{L:{fmt:'pct'}});

  renderTable({id:'fDaily',cols:DAILY_COLS,
    rows:dd.slice().reverse().map(x=>{ const e=derive(x); return {k:x.d,sort:{pq:e.pq},cells:Object.assign({date:x.d,wd:weekday(x.d),gG:e.gG,gM:e.gM,gQ:e.gQ,gF:e.gF,pq:qPill(e.pq)},metricCells(e,['meta','share']))}; }),
    total:Object.assign({date:null,wd:'',gG:d.gG,gM:d.gM,gQ:d.gQ,gF:d.gF,pq:qPill(d.pq)},metricCells(d,['meta','share'])), selSet:STATE.selDays,
    onSelect:(k,e)=>{ toggleSet(STATE.selDays,k,e&&(e.ctrlKey||e.metaKey)); syncDateInputs(); renderAll(); }});

  renderTempSection();
  hierTable('tCamp','C','c',nameC,'Campanha',STATE.selC);
  hierTable('tAdset','A','s',nameS,'Conjunto / Grupo',STATE.selA);
  hierTable('tAd','D','a',nameA,'Anúncio',STATE.selAd);
  cplDimChart('chCamp',active('C'),'c',nameC);
  cplDimChart('chAdset',active('A'),'s',nameS);
  cplDimChart('chAd',active('D'),'a',nameA);
}
/* ---- Público quente × frio no período (mesmo filtro da aba, menos o filtro de público) ---- */
function renderTempSection(){
  const rows=active('T');
  const grp={gq:newB(),gf:newB(),mq:newB(),mf:newB()};
  rows.forEach(r=>add(grp[r.p+(r.t==='q'?'q':'f')],r));
  const merge=(...xs)=>{ const o=newB(); xs.forEach(x=>Object.keys(o).forEach(k=>o[k]+=x[k]||0)); return o; };
  const G={g:merge(grp.gq,grp.gf),m:merge(grp.mq,grp.mf),q:merge(grp.gq,grp.mq),f:merge(grp.gf,grp.mf)}, T=merge(G.g,G.m);
  const dT=derive(T), dQ=derive(G.q), dF=derive(G.f);
  const card=(t,cls,dd,share,tgt)=>`<div class="qf-card ${cls}"><div class="qf-h">${t}</div>
    <div class="qf-v">${brl0(dd.gasto)} <small>${pct1(share)} do gasto · alvo ${pct0(tgt)}</small></div>
    <div class="qf-grid"><div><span>Leads</span><b>${intf(dd.ld)}</b></div><div><span>CPL</span><b>${brl(dd.cpl)}</b></div>
      <div><span>CTR</span><b>${pct(dd.ctr)}</b></div><div><span>Conv. pág.</span><b>${pct1(dd.conv)}</b></div>
      <div><span>Lead A</span><b>${intf(dd.la)}</b></div><div><span>CPL A</span><b>${brl0(dd.cpla)}</b></div></div></div>`;
  const pq=dT.pq;
  $('qfCards').innerHTML=card('🔥 Público quente','q',dQ,pq,TQ)+card('❄️ Público frio','f',dF,ok(pq)?1-pq:null,TF)
    +`<div class="qf-card mix"><div class="qf-h">Divisão do gasto no período</div>
      <div class="qf-mixrow"><span>Geral</span>${qfBar(pq,TQ)}<b>${pct0(pq)}</b></div>
      <div class="qf-mixrow"><span>Google</span>${qfBar(derive(G.g).pq,TQ)}<b>${pct0(derive(G.g).pq)}</b></div>
      <div class="qf-mixrow"><span>Meta</span>${qfBar(derive(G.m).pq,TQ)}<b>${pct0(derive(G.m).pq)}</b></div>
      <div class="qf-note">% do gasto em quente · traço = alvo 70% · campanha com QUENTE, RMKT, AQC ou AQUEC no nome = quente; o resto = frio</div></div>`;
  /* tabela plataforma × público */
  const S=goalStats();
  const goalOf=(p,t)=>GOAL.total*(p==='g'?PSHARE.g:p==='m'?PSHARE.m:1)*(t==='q'?TQ:t==='f'?TF:1);
  const accOf=(p,t)=>{ const x=p==='all'?null:S[p]; if(p==='all') return t==='q'?S.q:t==='f'?S.f:S.s; return t==='q'?x.q:t==='f'?x.f:x.s; };
  const needOf=(p,t)=>{ if(p==='all') return t==='q'?S.needQ:t==='f'?S.needF:S.need; const x=S[p]; return t==='q'?x.needQ:t==='f'?x.needF:x.need; };
  const line=(k,label,b,p,t,cls)=>{ const e=derive(b), gl=goalOf(p,t), acc=accOf(p,t), base=p==='g'?derive(G.g).gasto:p==='m'?derive(G.m).gasto:dT.gasto;
    return {k,cls,cells:{dim:label,gasto:e.gasto,shp:t==='all'?null:dv(e.gasto,base),tgt:t==='q'?TQ:t==='f'?TF:null,
      acc,goal:gl,pg:dv(acc,gl),need:needOf(p,t),ld:e.ld,cpl:e.cpl,ctr:e.ctr,conv:e.conv,la:e.la,cpla:e.cpla}}; };
  const rowsT=[
    line('gq','Google · 🔥 quente',grp.gq,'g','q'), line('gf','Google · ❄️ frio',grp.gf,'g','f'), line('g','Google · total',G.g,'g','all','sub'),
    line('mq','Meta · 🔥 quente',grp.mq,'m','q'), line('mf','Meta · ❄️ frio',grp.mf,'m','f'), line('m','Meta · total',G.m,'m','all','sub'),
    line('q','Total · 🔥 quente',G.q,'all','q'), line('f','Total · ❄️ frio',G.f,'all','f')];
  const tot=line('all','Total',T,'all','all').cells; tot.dim=null;
  renderTable({id:'tTemp',cols:[{key:'dim',label:'Plataforma · público',type:'dim',w:200},
      {key:'gasto',label:'Gasto período',type:'brl',w:118},{key:'shp',label:'% na plataforma',type:'pct1',w:112,tip:'Fatia do gasto da plataforma no período'},{key:'tgt',label:'Alvo',type:'pct1',w:64},
      {key:'acc',label:'Investido L23',type:'brl0',w:116,tip:'Acumulado desde 01/12 (independe do período)'},{key:'goal',label:'Meta',type:'brl0',w:104},{key:'pg',label:'% da meta',heat:'fat',type:'pct1',w:90},
      {key:'need',label:'Investir/dia',type:'brl0',w:100,tip:'(meta − investido) ÷ dias restantes, incl. hoje'},
      {key:'ld',label:'Leads',type:'int',w:76},{key:'cpl',label:'CPL',heat:'gasto',type:'brl',w:84},{key:'ctr',label:'CTR',type:'pct',w:72},{key:'conv',label:'Conv. pág.',type:'pct',w:88},
      {key:'la',label:'Lead A',type:'int',w:70},{key:'cpla',label:'CPL A',type:'brl0',w:84}],
    rows:rowsT,total:tot,
    onSelect:k=>{ const p=k[0], t=k.length>1?k[1]:(k==='q'||k==='f'?k:null);
      if(k==='q'||k==='f'){ STATE.temp=STATE.temp===k?'all':k; } else { STATE.plat=STATE.plat===p&&(!t||STATE.temp===t)?'all':p; STATE.temp=t&&STATE.plat!=='all'?t:'all'; }
      renderSwitches(); renderAll(); }});
  /* gráfico diário */
  const dd=daily(rows), L=dd.map(x=>lbl(x.d));
  multiLine('fTemp',L,[{label:'🔥 Quente',data:dd.map(x=>+x.spQ.toFixed(2)),color:colQ(),fmt:'brl',bar:true,stack:'s'},
    {label:'❄️ Frio',data:dd.map(x=>+x.spF.toFixed(2)),color:colF(),fmt:'brl',bar:true,stack:'s'},
    {label:'% quente',data:dd.map(x=>{const v=derive(x).pq;return ok(v)?+v.toFixed(4):null;}),color:cink(),fmt:'pct1',axis:'R'},
    {label:'alvo 70%',data:dd.map(()=>TQ),color:cmuted(),fmt:'pct1',axis:'R',dash:true}],{L:{fmt:'brl0'},R:{fmt:'pct1',max:1}});
  multiLine('fTempCpl',L,[{label:'CPL quente',data:dd.map(x=>{const v=derive(x).cplQ;return ok(v)?+v.toFixed(2):null;}),color:colQ(),fmt:'brl'},
    {label:'CPL frio',data:dd.map(x=>{const v=derive(x).cplF;return ok(v)?+v.toFixed(2):null;}),color:colF(),fmt:'brl'},
    {label:'CPL geral',data:dd.map(x=>{const v=derive(x).cpl;return ok(v)?+v.toFixed(2):null;}),color:cink(),fmt:'brl'}],{L:{fmt:'brl'}});
}
function hierTable(id,dim,key,nameFn,label,selSet,cbn){
  const rows=active(dim), map=aggBy(rows,key);
  const ents=Object.entries(map).filter(([,a])=>a.spG+a.spM>0||a.ld>0).map(([k,a])=>({k,a,d:derive(a)}));
  const med={cpl:medianOf(ents.filter(e=>e.d.ld>=3).map(e=>e.d.cpl))};
  const totSp=ents.reduce((x,e)=>x+e.d.gasto,0);
  const glOf=a=>(a.pg?GOAL.total*PSHARE.g*((a.tq&&a.tf)?1:(a.tq?TQ:TF)):0)+(a.pm?GOAL.total*PSHARE.m*((a.tq&&a.tf)?1:(a.tq?TQ:TF)):0);
  ents.forEach(e=>{ const gl=cbn?0:glOf(e.a); e.d.meta=gl?(e.a.spG+e.a.spM)/gl:null; e.d.share=totSp?e.d.gasto/totSp:null; });
  const tempOf=a=>a.tq&&a.tf?'<span class="tb q">Q</span><span class="tb f">F</span>':tempBadge(a.tq?'q':'f');
  const hasTop=(dim==='C'||dim==='D')&&!cbn&&!!DB22;
  const cols=(hasTop?[{key:'top',label:'TOP',type:'html',w:62,tip:dim==='C'?'Tipo de campanha (canal · temperatura · página) no debriefing do L22: 🏆 = ROAS acima de 1,2x · foice = R$ 1.500+ investidos e ROAS abaixo de 0,8x. Clique para ordenar; filtre nos botões acima da tabela.':'Mesmo criativo no debriefing do L22: 🏆 = ROAS acima de 1,2x · foice = R$ 1.500+ investidos e ROAS abaixo de 0,8x. Clique para ordenar; filtre nos botões acima da tabela.'}]:[]).concat([{key:'dim',label,type:'dim',big:true,w:dim==='A'?340:420},{key:'plat',label:'Plat.',type:'html',w:72},{key:'temp',label:'Público',type:'html',w:78},
    {key:'sig',label:'Sinal',type:'html',w:124,tip:'CPL ≤ 0,8× a mediana da tabela = Acelerar · ≥ 1,35× = Revisar · senão Manter (mínimo 3 leads).'}]).concat(cbn?CBN_COLS:METRIC_COLS);
  let tr=ents.map(e=>{ const s=signal(e.d,med), tb=hasTop?topBadgeL23(dim,nameFn(e.k),e.a):null;
    return {k:e.k, tb:tb?tb.t:'', tip:{dim:dim==='A'?nameC(SC[+e.k])+' › '+nameFn(e.k):nameFn(e.k)}, sort:{plat:e.a.pm?'m':'g', temp:e.a.tq?'q':'f', sig:String(s.o), top:tb?tb.s:1},
      cells:Object.assign({top:tb?tb.html:'', dim:nameFn(e.k), plat:platBadge(e.a), temp:tempOf(e.a), sig:`<span class="sig ${s.c}">${s.t}</span>`}, metricCells(e.d))}; });
  if(hasTop){ renderTopF(id); const tf=STATE.topF[id]||'all'; if(tf!=='all') tr=tr.filter(r=>r.tb===tf); }
  if(!STATE.sort[id]) tr.sort((x,y)=>(y.cells.gasto||0)-(x.cells.gasto||0));
  const t=totals(rows), td=derive(t); td.share=totSp?1:null;
  const tq=rows.some(r=>r.t==='q'), tf=rows.some(r=>r.t==='f'), pg=rows.some(r=>r.p==='g'), pm=rows.some(r=>r.p==='m');
  const glT=cbn?0:glOf({pg,pm,tq,tf}); td.meta=glT?(t.spG+t.spM)/glT:null;
  renderTable({id,cols,rows:tr,total:Object.assign({top:'',dim:hasTop?'Total Geral':null,plat:'',temp:'',sig:''},metricCells(td)),selSet,
    onSelect:(k,e)=>selDim(dim,k,e&&(e.ctrlKey||e.metaKey))});
}

/* =====================================================================
   PAGE: Metas de verba
===================================================================== */
function renderVerba(){
  const S=goalStats(), dl=brdate(GOAL.date), root=$('vRoot');
  const hero=`<div class="gcard"><div class="gcard-h">🎯 Meta de investimento do L23 <span>${brl0(GOAL.total)} (c/ imposto Meta) até ${dl} · o valor/dia se reajusta sozinho a cada atualização</span></div>
    <div class="ghero-grid">
      <div class="ghero ${S.proj<GOAL.total?'behind':'okdone'}"><div class="gh-v">${S.s>=GOAL.total?'Meta batida 🎉':brl0(S.need)+'<small>/dia</small>'}</div><div class="gh-l">investir por dia até <b>${dl}</b> (Google + Meta)</div></div>
      <div class="gside">
        <div class="gbar">${bar(dv(S.s,GOAL.total),null,S.idealFrac)}<div class="gbar-leg"><span>Investido <b>${brl0(S.s)}</b> (${pct1(dv(S.s,GOAL.total))})</span><span class="muted">▏ritmo ideal hoje ${pct0(S.idealFrac)}</span><span>Meta <b>${brl0(GOAL.total)}</b></span></div></div>
        <div class="gchips">
          <div><b>${brl0(S.rem)}</b><span>falta investir</span></div>
          <div><b>${intf(S.daysLeft)}</b><span>dias restantes (incl. hoje)</span></div>
          <div><b>${brl0(S.pace)}</b><span>ritmo 7 dias /dia</span></div>
          <div><b class="${S.proj>=GOAL.total?'g-ok':'g-bad'}">${brl0(S.proj)}</b><span>projeção em ${dl}</span></div>
          <div><b>${brl0(S.today)}</b><span>investido hoje até agora</span></div>
        </div>
      </div></div>
    <div class="gnote">${S.pace>0?'No ritmo atual (~<b>'+brl0(S.pace)+'</b>/dia) o L23 chega a <b>'+brl0(S.proj)+'</b> em '+dl+' — '+(S.proj>=GOAL.total?'<b class="g-ok">supera a meta</b>.':'<b class="g-bad">'+brl0(GOAL.total-S.proj)+' abaixo</b>. Precisa acelerar <b class="g-bad">+'+brl0(S.need-S.pace)+'/dia</b> ('+nf1.format(dv(S.need,S.pace)||0)+'× o ritmo).'):'Ainda sem gasto registrado.'}</div></div>`;
  const box=(x,name,color,isM)=>`<div class="gdc" style="border-top-color:${color}">
    <div class="gdc-h"><span class="dot" style="background:${color}"></span><b>${name}</b><small>${pct0(PSHARE[x.k])} da verba · meta ${brl0(x.G)}${isM?' (c/ imposto)':''}</small></div>
    <div class="gdc-hero">${x.done?'Meta batida 🎉':brl0(x.need)+'<small>/dia</small>'}</div>
    <div class="gdc-lab">${x.done?'já investiu '+brl0(x.s):'investir por dia até <b>'+dl+'</b>'}${isM&&!x.done?' · ≈ <b>'+brl0(x.need/TAX)+'/dia no gerenciador</b>':''}</div>
    <div class="gdc-temp">
      <div class="hot"><span>🔥 Quente · meta ${brl0(x.gq)}</span><b>${brl0(x.needQ)}/dia</b>${isM?'<small>≈ '+brl0(x.needQ/TAX)+' no gerenciador</small>':''}<em>investido ${brl0(x.q)} (${pct1(dv(x.q,x.gq))}) · ritmo ${brl0(x.paceQ)}/dia</em></div>
      <div class="cold"><span>❄️ Frio · meta ${brl0(x.gf)}</span><b>${brl0(x.needF)}/dia</b>${isM?'<small>≈ '+brl0(x.needF/TAX)+' no gerenciador</small>':''}<em>investido ${brl0(x.f)} (${pct1(dv(x.f,x.gf))}) · ritmo ${brl0(x.paceF)}/dia</em></div>
    </div>
    ${bar(dv(x.s,x.G),color,S.idealFrac)}
    <div class="gdc-leg"><span>Investido <b>${brl0(x.s)}</b> (${pct1(dv(x.s,x.G))})</span><span>faltam <b>${brl0(x.rem)}</b></span></div>
    <div class="gdc-rows"><div><span>Hoje até agora</span><b>${brl0(x.today)}</b></div><div><span>Ritmo 7 dias</span><b>${brl0(x.pace)}/dia</b></div>
      <div><span>Projeção em ${dl}</span><b class="${x.proj>=x.G?'g-ok':'g-bad'}">${brl0(x.proj)}</b></div>
      <div><span>Quente × frio hoje (acum.)</span><b>${pct0(x.shareQ)} / ${pct0(ok(x.shareQ)?1-x.shareQ:null)}</b></div></div>
    <div class="gdc-st">${statusTxt(x.need,x.pace,x.done)}</div></div>`;
  const split=`<div class="gcard"><div class="gcard-h">⚖️ Divisão da verba <span>alvo 80% Google / 20% Meta · dentro de cada plataforma 70% quente / 30% frio · tolerância ±5 pp</span></div>
    <div class="splits">
      <div class="srow"><span class="sl">Plataforma (acumulado)</span><div class="pbar"><i style="width:${(clamp(dv(S.g.s,S.s))*100).toFixed(1)}%;background:${colG()}">Google ${pct0(dv(S.g.s,S.s))}</i><i style="width:${(clamp(dv(S.m.s,S.s))*100).toFixed(1)}%;background:${colM()}">Meta ${pct0(dv(S.m.s,S.s))}</i><em style="left:${PSHARE.g*100}%"></em></div><span class="st ${Math.abs((dv(S.g.s,S.s)||0)-PSHARE.g)<=0.05?'g-ok':'g-bad'}">${Math.abs((dv(S.g.s,S.s)||0)-PSHARE.g)<=0.05?'no alvo ✓':'fora do alvo'}</span></div>
      <div class="srow"><span class="sl">Google · quente × frio</span>${qfBar(S.g.shareQ,TQ)}<span class="st ${Math.abs((S.g.shareQ||0)-TQ)<=0.05?'g-ok':'g-bad'}">${pct0(S.g.shareQ)} quente</span></div>
      <div class="srow"><span class="sl">Meta · quente × frio</span>${qfBar(S.m.shareQ,TQ)}<span class="st ${Math.abs((S.m.shareQ||0)-TQ)<=0.05?'g-ok':'g-bad'}">${pct0(S.m.shareQ)} quente</span></div>
      <div class="srow"><span class="sl">Geral · quente × frio</span>${qfBar(S.shareQ,TQ)}<span class="st ${Math.abs((S.shareQ||0)-TQ)<=0.05?'g-ok':'g-bad'}">${pct0(S.shareQ)} quente</span></div>
    </div></div>`;
  root.innerHTML=hero+`<h2 class="sec-title">Quanto investir por dia em cada plataforma</h2><div class="gdc-grid">${box(S.g,'Google Ads',colG(),false)}${box(S.m,'Meta Ads',colM(),true)}</div>`
    +split
    +`<h2 class="sec-title">Tabela da meta · plataforma × público</h2><div class="panel"><div class="tbl-wrap"><table class="dt" id="vTable"></table></div></div>
      <p class="note">Investido = acumulado desde ${brdate(S.start)} · por dia = (meta − investido) ÷ ${intf(S.daysLeft)} dias restantes, contando hoje · ritmo = média dos últimos 7 dias com dados · Meta sempre com imposto (×${String(TAX).replace('.',',')}).</p>
      <h2 class="sec-title">Investimento acumulado × caminho ideal até ${dl}</h2>
      <div class="card"><p class="hint">Linha cheia = investido acumulado · tracejada = caminho linear até a meta de cada plataforma · as linhas param no último dia com dados.</p><div class="chart-box tall"><canvas id="vCum"></canvas></div></div>
      <h2 class="sec-title">Gasto diário por plataforma e público</h2>
      <div class="card"><p class="hint">Barras empilhadas = gasto do dia (Meta c/ imposto) · tracejadas = quanto precisa por dia hoje.</p><div class="chart-box tall"><canvas id="vDaily"></canvas></div></div>
      <div class="panel" style="margin-top:16px"><div class="tbl-wrap tbl-double"><table class="dt" id="vDays"></table></div></div>`;
  const row=(k,label,inv,G,need,pace,cls)=>({k,cls,cells:{dim:label,inv,pg:dv(inv,G),goal:G,rem:Math.max(0,G-inv),need,needM:k[0]==='m'?need/TAX:null,pace,proj:inv+pace*S.daysLeft,st:statusTxt(need,pace,inv>=G)}});
  const rr=[row('gq','Google · 🔥 quente',S.g.q,S.g.gq,S.g.needQ,S.g.paceQ),row('gf','Google · ❄️ frio',S.g.f,S.g.gf,S.g.needF,S.g.paceF),row('g','Google · total',S.g.s,S.g.G,S.g.need,S.g.pace,'sub'),
    row('mq','Meta · 🔥 quente',S.m.q,S.m.gq,S.m.needQ,S.m.paceQ),row('mf','Meta · ❄️ frio',S.m.f,S.m.gf,S.m.needF,S.m.paceF),row('m','Meta · total (c/ imposto)',S.m.s,S.m.G,S.m.need,S.m.pace,'sub')];
  const tot=row('t','',S.s,GOAL.total,S.need,S.pace).cells; tot.dim=null; tot.needM=null;
  renderTable({id:'vTable',cols:[{key:'dim',label:'Plataforma · público',type:'dim',w:220},{key:'inv',label:'Investido',type:'brl',w:120},{key:'pg',label:'% da meta',type:'pct1',w:90,heat:'fat'},
    {key:'goal',label:'Meta',type:'brl0',w:104},{key:'rem',label:'Falta',type:'brl',w:116},{key:'need',label:'Por dia',type:'brl',w:106},{key:'needM',label:'No gerenciador',type:'brl',w:116,tip:'Meta ÷ 1,1385 (sem imposto)'},
    {key:'pace',label:'Ritmo 7d',type:'brl0',w:96},{key:'proj',label:'Projeção',type:'brl0',w:104},{key:'st',label:'Status',type:'html',w:200}],rows:rr,total:tot});
  /* acumulado × ideal */
  const days=[]; for(let d=S.start; d<=GOAL.date; d=addDays(d,1)) days.push(d);
  const lastD=S.dates[S.dates.length-1]||S.start;
  const cum=by=>{ let c=0; return days.map(d=>{ c+=by[d]||0; return d<=lastD?+c.toFixed(2):null; }); };
  const ideal=G=>days.map((d,i)=>+(G*(i+1)/days.length).toFixed(2));
  multiLine('vCum',days.map(lbl),[
    {label:'Total',data:cum(S.byT),color:cink(),fmt:'brl0'},{label:'Total ideal',data:ideal(GOAL.total),color:cink(),fmt:'brl0',dash:true},
    {label:'Google',data:cum(S.g.by),color:colG(),fmt:'brl0'},{label:'Google ideal',data:ideal(S.g.G),color:colG(),fmt:'brl0',dash:true},
    {label:'Meta',data:cum(S.m.by),color:colM(),fmt:'brl0'},{label:'Meta ideal',data:ideal(S.m.G),color:colM(),fmt:'brl0',dash:true}],{L:{fmt:'brl0'}});
  const ds=S.dates;
  multiLine('vDaily',ds.map(lbl),[
    {label:'Google 🔥',data:ds.map(d=>+(S.g.byQ[d]||0).toFixed(2)),color:colG(),fmt:'brl',bar:true,stack:'g'},
    {label:'Google ❄️',data:ds.map(d=>+(S.g.byF[d]||0).toFixed(2)),color:cvar('--plat-g-soft')||colG(),fmt:'brl',bar:true,stack:'g'},
    {label:'Meta 🔥',data:ds.map(d=>+(S.m.byQ[d]||0).toFixed(2)),color:colM(),fmt:'brl',bar:true,stack:'m'},
    {label:'Meta ❄️',data:ds.map(d=>+(S.m.byF[d]||0).toFixed(2)),color:cvar('--plat-m-soft')||colM(),fmt:'brl',bar:true,stack:'m'},
    {label:'Google precisa/dia',data:ds.map(()=>+S.g.need.toFixed(2)),color:colG(),fmt:'brl',dash:true},
    {label:'Meta precisa/dia',data:ds.map(()=>+S.m.need.toFixed(2)),color:colM(),fmt:'brl',dash:true}],{L:{fmt:'brl0'}});
  const drows=ds.slice().reverse().map(d=>{ const gq=S.g.byQ[d]||0,gf=S.g.byF[d]||0,mq=S.m.byQ[d]||0,mfv=S.m.byF[d]||0, t=gq+gf+mq+mfv;
    return {k:d,cells:{date:d,wd:weekday(d),gq,gf,g:gq+gf,mq,mf:mfv,m:mq+mfv,mg:(mq+mfv)/TAX,t,pg:qPill(dv(gq,gq+gf)),pm:qPill(dv(mq,mq+mfv)),pt:qPill(dv(gq+mq,t)),sg:pct0(dv(gq+gf,t))},sort:{pt:dv(gq+mq,t)}}; });
  renderTable({id:'vDays',cols:[{key:'date',label:'Data',type:'date'},{key:'wd',label:'Dia',type:'dim',w:52},
    {key:'gq',label:'Google 🔥',type:'brl',heat:'gasto',w:104},{key:'gf',label:'Google ❄️',type:'brl',heat:'gasto',w:104},{key:'g',label:'Google',type:'brl',w:108},{key:'pg',label:'% quente G',type:'html',w:92},
    {key:'mq',label:'Meta 🔥',type:'brl',heat:'gasto',w:96},{key:'mf',label:'Meta ❄️',type:'brl',heat:'gasto',w:96},{key:'m',label:'Meta',type:'brl',w:100},{key:'mg',label:'Meta gerenciador',type:'brl',w:124},{key:'pm',label:'% quente M',type:'html',w:92},
    {key:'t',label:'Total',type:'brl',heat:'gasto',w:110},{key:'pt',label:'% quente',type:'html',w:84},{key:'sg',label:'% Google',type:'dim',w:76}],rows:drows});
}

/* =====================================================================
   PAGE: Leads & Metas (orgânicos, TikTok, segmentos, fontes)
===================================================================== */
const LG=D.leadGoal||null;
const LGS=(LG&&LG.start)||'2026-12-02', LGE=(LG&&LG.date)||GOAL.date;
const WEEKS=arr(LG&&LG.weeks).filter(w=>isDate(w.from)&&isDate(w.to));
const weekOf=d=>WEEKS.find(w=>d>=w.from&&d<=w.to)||null;
const curveDay=d=>{ const w=weekOf(d); return w?(+w.perDay||0):0; };
const curveCum=d=>{ let c=0; WEEKS.forEach(w=>{ const t=+w.total||0; if(d>=w.to) c+=t; else if(d>=w.from) c+=t*ndays(w.from,d)/ndays(w.from,w.to); }); return c; };
/* trilha de uma meta de volume (mesma regra da dash antiga) */
function track(map,G,S,E,plan){
  const tISO=TODAY_REAL, keys=Object.keys(map||{}).filter(isDate).sort();
  const lastData=keys.length?keys[keys.length-1]:tISO, top=tISO>lastData?tISO:lastData, endIt=top<E?top:E;
  let cum=0; keys.forEach(d=>{ if(d<S) cum+=+map[d]||0; });
  const rows=[];
  for(let d=S; d<=endIt; d=addDays(d,1)){
    const got=+map[d]||0, req=plan?plan.day(d):Math.max(0,(G-cum)/ndays(d,E));
    rows.push({date:d,got,req,reqC:Math.ceil(req),cumBefore:cum,partial:d===tISO,ok:got>=Math.ceil(req)});
    cum+=got;
  }
  let before=0, achieved=0; keys.forEach(d=>{ if(d>E) return; achieved+=+map[d]||0; if(d<tISO) before+=+map[d]||0; });
  const totalDays=Math.max(1,ndays(S,E)), over=tISO>E, daysLeft=over?0:ndays(tISO<S?S:tISO,E);
  const elapsed=Math.max(0,Math.min(totalDays,ndays(S,tISO)-1));
  const idealBefore=plan?plan.cum(addDays(tISO,-1)):G*elapsed/totalDays;
  const full=rows.filter(r=>r.date<tISO), last7=full.slice(-7);
  const pace=last7.length?last7.reduce((s,r)=>s+r.got,0)/last7.length:0;
  return {G,S,E,rows,achieved,before,today:+(map||{})[tISO]||0,daysLeft,
    reqToday:over?0:(plan?plan.day(tISO<S?S:tISO):Math.max(0,(G-before)/daysLeft)),idealBefore,ahead:before-idealBefore,pace,
    projected:before+pace*daysLeft,done:achieved>=G,over,totalDays,elapsed,okDays:full.filter(r=>r.ok).length,nDays:full.length};
}
function stChip(T){
  if(T.done) return '<span class="lg-chip done">✓ meta batida</span>';
  if(T.over) return '<span class="lg-chip bad">prazo encerrado</span>';
  return T.ahead>=0?'<span class="lg-chip ok">no plano · +'+intf(Math.round(T.ahead))+'</span>':'<span class="lg-chip bad">atrás · −'+intf(Math.round(-T.ahead))+'</span>';
}
const SEGINFO={igbio:{c:'#E1306C',r:'utm_source instagram + utm_term bio'},igstories:{c:'#F77737',r:'utm_source instagram + utm_term stories'},
  manychat:{c:'#2F6BFF',r:'utm_source manychat'},youtube:{c:'#FF3B47',r:'utm_source youtube / yt'},wladir:{c:'#C13584',r:'utm_source instagram-wladir…'},
  igdirect:{c:'#FCAF45',r:'utm_source instagram + utm_term direct'},antigos:{c:'#16D66B',r:'utm_source whatsapp / wpp (sem tráfego pago)'},
  prosperus:{c:'#9D5CFF',r:'utm_source indicaprosperus / indica-prosperus'},alunos:{c:'#1FD5EC',r:'utm alunos + tráfego p/ a página de alunos'}};
function renderLeads(){
  const root=$('lRoot'), dl=brdate(LGE);
  /* ---- meta orgânica ---- */
  const org={}, tk={}, map={};
  arr(D.paidDaily).forEach(r=>{ if(isDate(r.date)) org[r.date]=+r.org||0; });
  arr(D.tiktokDaily).forEach(r=>{ if(isDate(r.date)) tk[r.date]=+r.n||0; });
  Object.keys(org).forEach(d=>{ if(d>=LGS) map[d]=(map[d]||0)+org[d]; });
  const TG=D.tiktokGoal||{}; const tkOn=+TG.perDay>0;
  if(tkOn) Object.keys(tk).forEach(d=>{ if(d>=LGS) map[d]=(map[d]||0)+tk[d]; });
  const plan=WEEKS.length?{day:curveDay,cum:curveCum}:null;
  const G=+(LG&&LG.total)||50000, T=track(map,G,LGS,LGE,plan);
  let tkTot=0; Object.keys(tk).forEach(d=>{ if(d>=LGS&&d<=LGE) tkTot+=tk[d]; });
  const wNow=weekOf(TODAY_REAL<LGS?LGS:TODAY_REAL);
  const orgHero=`<div class="gcard"><div class="gcard-h">🌱 Meta de leads orgânicos <span>${intf(G)} de ${brdate(LGS)} a ${dl} · orgânico = utm_medium não pago + vendas MPI do TikTok orgânico · curva semanal do João</span></div>
    <div class="ghero-grid">
      <div class="ghero ${T.done?'okdone':(T.ahead<0?'behind':'')}"><div class="gh-v">${T.done?'Meta batida 🎉':intf(Math.ceil(T.reqToday))+'<small> leads hoje</small>'}</div>
        <div class="gh-l">meta do dia ${wNow?'(semana '+wNow.n+(wNow.note?' · '+esc(wNow.note):'')+')':''} · hoje até agora <b>${intf(T.today)}</b></div></div>
      <div class="gside">
        <div class="gbar">${bar(dv(T.achieved,G),cvar('--good'),dv(T.idealBefore,G))}<div class="gbar-leg"><span>Acumulado <b>${intf(T.achieved)}</b> (${pct1(dv(T.achieved,G))})</span><span class="muted">▏ideal até ontem ${intf(Math.round(T.idealBefore))}</span><span>Meta <b>${intf(G)}</b></span></div></div>
        <div class="gchips">
          <div><b class="${T.ahead>=0?'g-ok':'g-bad'}">${T.ahead>=0?'+':'−'}${intf(Math.abs(Math.round(T.ahead)))}</b><span>vs ideal até ontem</span></div>
          <div><b>${intf(Math.round(T.pace))}</b><span>ritmo 7 dias /dia</span></div>
          <div><b class="${T.projected>=G?'g-ok':'g-bad'}">${intf(Math.round(T.projected))}</b><span>projeção em ${dl}</span></div>
          <div><b>${intf(Math.max(0,G-T.achieved))}</b><span>faltam</span></div>
          <div><b>${intf(tkTot)}</b><span>vendas TikTok somadas</span></div>
        </div>
      </div></div>
    <div class="cols2"><div class="chart-box"><canvas id="lOrgChart"></canvas></div><div class="tbl-wrap"><table class="dt" id="lWeeks"></table></div></div></div>`;
  /* ---- TikTok ---- */
  let tkHtml='';
  if(tkOn){ const tS=TG.start||LGS, tE=TG.end||LGE, per=+TG.perDay;
    const tT=track(tk,per*ndays(tS,tE),tS,tE,{day:()=>per,cum:d=>d<tS?0:per*Math.min(ndays(tS,tE),ndays(tS,d))});
    tkHtml=`<div class="gcard"><div class="gcard-h">🎵 Vendas MPI · TikTok orgânico <span>meta ${intf(per)} vendas/dia de ${brdate(tS)} a ${brdate(tE)} · utm_source contém tiktok · produto MPI · contam como lead orgânico</span></div>
      <div class="tk-grid"><div class="tk-k"><b>${intf(tT.achieved)}</b><span>vendas no período</span></div><div class="tk-k"><b>${intf(tT.today)}</b><span>hoje (meta ${intf(per)})</span></div>
        <div class="tk-k"><b>${numf(tT.nDays?tT.before/tT.nDays:null)}</b><span>média por dia</span></div><div class="tk-k"><b>${intf(tT.okDays)} de ${intf(tT.nDays)}</b><span>dias que bateram 25</span></div>
        <div class="tk-k"><b class="${tT.ahead>=0?'g-ok':'g-bad'}">${tT.ahead>=0?'+':'−'}${intf(Math.abs(Math.round(tT.ahead)))}</b><span>vs meta acumulada até ontem (${intf(Math.round(tT.idealBefore))})</span></div></div>
      <div class="chart-box chart-sm"><canvas id="lTk"></canvas></div></div>`;
    T._tk=tT; }
  /* ---- segmentos ---- */
  const SG=arr(D.segGoals), segMaps={};
  SG.forEach(g=>segMaps[g.key]={});
  arr(D.segDaily).forEach(r=>{ if(!isDate(r.date)) return; const v=r.vals||{}; SG.forEach(g=>{ if(+v[g.key]) segMaps[g.key][r.date]=+v[g.key]; }); });
  const segs=SG.map(g=>{ const tt=track(segMaps[g.key],+g.goal,LGS,LGE), by={}; tt.rows.forEach(r=>by[r.date]=r); return {g,T:tt,by,info:SEGINFO[g.key]||{c:'#8093b3',r:''}}; });
  const segRows=segs.map(x=>{ const t=x.T, p=dv(t.achieved,t.G);
    return `<div class="seg-row"><div class="seg-l"><span class="dot" style="background:${x.info.c}"></span><div><b>${esc(x.g.label)}</b><small>${esc(x.info.r)}</small></div></div>
      <div class="seg-mid">${bar(p,x.info.c,dv(t.idealBefore,t.G))}<div class="seg-nums"><span><b>${intf(t.achieved)}</b> de ${intf(t.G)} · <b>${pct1(p)}</b></span><span>projeção <b class="${t.projected>=t.G?'g-ok':'g-bad'}">${intf(Math.round(t.projected))}</b></span></div></div>
      <div class="seg-k"><b>${t.done?'—':intf(Math.ceil(t.reqToday))}</b><span>mínimo/dia</span></div>
      <div class="seg-k"><b>${intf(t.today)}</b><span>hoje</span></div>
      <div class="seg-k"><b>${intf(Math.round(t.pace))}</b><span>ritmo 7d</span></div>
      <div class="seg-st">${stChip(t)}</div></div>`; }).join('');
  const segHtml=SG.length?`<div class="gcard"><div class="gcard-h">🧩 Metas por segmento de lead <span>prazo ${dl} · o mínimo/dia de cada segmento se reajusta sozinho · soma das metas = ${intf(SG.reduce((s,g)=>s+(+g.goal||0),0))}</span></div>
    <div class="seg-rows">${segRows}</div>
    <div class="sub-h">Acompanhamento diário por segmento <span><b class="g-ok">verde</b> = bateu o mínimo do dia · <b class="g-bad">vermelho</b> = abaixo · cinza = hoje (parcial)</span></div>
    <div class="tbl-wrap tbl-double"><table class="dt seg-tbl" id="lSegs"></table></div></div>`:'';
  /* ---- fontes no período ---- */
  root.innerHTML=orgHero+tkHtml+segHtml
    +`<h2 class="sec-title">Captação no período <small>(filtro de período do topo)</small></h2><div class="macro" id="lMacro"></div>
      <div class="grid two-eq">
        <div class="card"><h3>Fontes de lead no período</h3><p class="hint">utm_source agrupado (Insta bio/stories/direct pelo utm_term) · % do total do período</p><div id="lSrcBars" class="hbars"></div></div>
        <div class="card"><h3>Leads por dia · por fonte</h3><p class="hint">Top 8 fontes do período · o resto em “Outras”</p><div class="chart-box tall"><canvas id="lSrcDaily"></canvas></div></div>
      </div>
      <div class="card" style="margin-top:16px"><h3>Pago × orgânico por dia</h3><p class="hint">Pago = utm_medium com pago/cpc/paid/ppc ou utm_source facebook-ads · resto = orgânico</p><div class="chart-box"><canvas id="lPaid"></canvas></div></div>
      <h2 class="sec-title">Base completa do L23 <small>(desde ${brdate(D.leadDateMin||DMIN)})</small></h2>
      <div class="grid three-eq">
        <div class="card"><h3>Canais de origem</h3><p class="hint">com detalhe (bio / stories / direct…)</p><div id="lChannels" class="hbars"></div></div>
        <div class="card"><h3>Estados</h3><p class="hint">Top 12</p><div id="lGeo" class="hbars"></div></div>
        <div class="card"><h3>Cidades</h3><p class="hint">Top 12</p><div id="lCities" class="hbars"></div></div>
      </div>`;
  /* gráfico orgânico */
  const rows=T.rows;
  multiLine('lOrgChart',rows.map(r=>lbl(r.date)),[
    {label:'Orgânicos',data:rows.map(r=>org[r.date]||0),color:cvar('--good'),fmt:'int',bar:true,stack:'o'},
    {label:'Vendas TikTok',data:rows.map(r=>tk[r.date]||0),color:'#FF4D8D',fmt:'int',bar:true,stack:'o'},
    {label:'Meta do dia',data:rows.map(r=>r.reqC),color:cvar('--yellow'),fmt:'int',dash:true,step:true}],{L:{fmt:'int'}});
  const wr=WEEKS.map(w=>{ let got=0; for(let d=w.from; d<=w.to; d=addDays(d,1)) got+=map[d]||0;
    let st, cls; const idealNow=TODAY_REAL>w.to?w.total:(TODAY_REAL<w.from?0:(+w.perDay||0)*(ndays(w.from,TODAY_REAL)-1));
    if(TODAY_REAL<w.from){ st='<span class="lg-chip">a começar</span>'; }
    else if(TODAY_REAL>w.to){ st=got>=w.total?'<span class="lg-chip done">✓ bateu</span>':'<span class="lg-chip bad">abaixo ('+pct0(dv(got,w.total))+')</span>'; }
    else { st=got>=w.total?'<span class="lg-chip done">✓ bateu</span>':(got>=idealNow?'<span class="lg-chip ok">no ritmo</span>':'<span class="lg-chip bad">abaixo do ritmo</span>'); cls='cur'; }
    return {k:'w'+w.n,cls,cells:{dim:'S'+w.n+(w.note?' · '+w.note:''),per:br5(w.from)+'–'+br5(w.to),pd:+w.perDay,tot:+w.total,got,pg:dv(got,w.total),st}}; });
  renderTable({id:'lWeeks',cols:[{key:'dim',label:'Semana',type:'dim',w:120},{key:'per',label:'Período',type:'dim',w:96},{key:'pd',label:'Meta/dia',type:'int',w:76},{key:'tot',label:'Meta sem.',type:'int',w:84},
    {key:'got',label:'Realizado',type:'int',w:84},{key:'pg',label:'%',type:'pct1',w:64},{key:'st',label:'Status',type:'html',w:140}],rows:wr,
    total:{dim:null,per:'',pd:null,tot:G,got:T.achieved,pg:dv(T.achieved,G),st:''}});
  if(T._tk){ const tr=T._tk.rows; multiLine('lTk',tr.map(r=>lbl(r.date)),[{label:'Vendas TikTok',data:tr.map(r=>r.got),color:'#FF4D8D',fmt:'int',bar:true},
    {label:'Meta 25/dia',data:tr.map(r=>r.reqC),color:cvar('--yellow'),fmt:'int',dash:true}],{L:{fmt:'int'}}); }
  if(SG.length){ const dates=segs[0].T.rows.map(r=>r.date).reverse();
    const cols=[{key:'date',label:'Dia',type:'date'}].concat(segs.map(x=>({key:x.g.key,label:esc(x.g.label),type:'html',w:104}))).concat([{key:'tot',label:'Total',type:'int',w:80}]);
    const rr=dates.map(d=>{ let tot=0; const c={date:d}; segs.forEach(x=>{ const r=x.by[d]; if(!r){ c[x.g.key]='—'; return; } tot+=r.got;
      c[x.g.key]=`<span class="sc ${r.partial?'p':(r.ok?'ok':'bad')}" title="mínimo do dia: ${intf(r.reqC)}">${intf(r.got)}</span>`; }); c.tot=tot; return {k:d,cells:c,sort:{}}; });
    const tc={date:null,tot:segs.reduce((s,x)=>s+x.T.achieved,0)}; segs.forEach(x=>tc[x.g.key]='<b>'+intf(x.T.achieved)+'</b> <small>'+pct0(dv(x.T.achieved,x.T.G))+'</small>');
    renderTable({id:'lSegs',cols,rows:rr,total:tc}); }
  /* período: pago/orgânico + fontes */
  const pdays=arr(D.paidDaily).filter(r=>inPeriod(r.date));
  const pago=pdays.reduce((s,r)=>s+(+r.pago||0),0), orgP=pdays.reduce((s,r)=>s+(+r.org||0),0), totL=pago+orgP, nd=Math.max(1,pdays.length);
  const tkP=arr(D.tiktokDaily).filter(r=>inPeriod(r.date)).reduce((s,r)=>s+(+r.n||0),0);
  const gP=GRAIN.filter(r=>inPeriod(r.d)); const att=gP.reduce((s,r)=>s+r.ld,0), spP=gP.reduce((s,r)=>s+r.sp*(r.p==='m'?mf():1),0);
  $('lMacro').innerHTML=mrow('Leads no período',[mcard('Leads totais',intf(totL),'média <b>'+intf(totL/nd)+'</b>/dia','t-front'),
    mcard('Pagos',intf(pago),pct1(dv(pago,totL))+' do total'),mcard('Orgânicos',intf(orgP),pct1(dv(orgP,totL))+' do total · + <b>'+intf(tkP)+'</b> vendas TikTok'),
    mcard('Atribuídos a campanha',intf(att),'CPL <b>'+brl(dv(spP,att))+'</b> · '+pct1(dv(att,pago))+' dos pagos'),
    mcard('CPL geral (todos os leads)',brl(dv(spP,totL)),'gasto ÷ leads totais do período','t-funil')]);
  const srcAgg={}; arr(D.srcDaily).filter(r=>inPeriod(r.date)).forEach(r=>Object.entries(r.vals||{}).forEach(([k,v])=>srcAgg[k]=(srcAgg[k]||0)+(+v||0)));
  const srcList=Object.entries(srcAgg).sort((a,b)=>b[1]-a[1]), srcTot=srcList.reduce((s,x)=>s+x[1],0);
  const P=pal();
  const colorOf=k=>({'Google Ads':colG(),'Facebook Ads':colM()}[k]||P[(srcList.findIndex(x=>x[0]===k)+2)%P.length]);
  $('lSrcBars').innerHTML=hbars(srcList.map(([k,v])=>({label:k,n:v,color:colorOf(k)})),srcTot);
  const top=srcList.slice(0,8).map(x=>x[0]), sd=arr(D.srcDaily).filter(r=>inPeriod(r.date));
  multiLine('lSrcDaily',sd.map(r=>lbl(r.date)),top.map(k=>({label:k,data:sd.map(r=>+(r.vals||{})[k]||0),color:colorOf(k),fmt:'int',bar:true,stack:'s'}))
    .concat(srcList.length>8?[{label:'Outras',data:sd.map(r=>Object.entries(r.vals||{}).filter(([k])=>top.indexOf(k)<0).reduce((s,[,v])=>s+(+v||0),0)),color:cmuted(),fmt:'int',bar:true,stack:'s'}]:[]),{L:{fmt:'int'}});
  multiLine('lPaid',pdays.map(r=>lbl(r.date)),[{label:'Pago',data:pdays.map(r=>+r.pago||0),color:cvar('--accent-blue'),fmt:'int',bar:true,stack:'p'},
    {label:'Orgânico',data:pdays.map(r=>+r.org||0),color:cvar('--good'),fmt:'int',bar:true,stack:'p'},
    {label:'% orgânico',data:pdays.map(r=>{const t=(+r.pago||0)+(+r.org||0);return t?+((+r.org||0)/t).toFixed(4):null;}),color:cink(),fmt:'pct1',axis:'R'}],{L:{fmt:'int'},R:{fmt:'pct1'}});
  /* base completa */
  const subs={}; arr(D.channelSub).forEach(c=>subs[c.label]=arr(c.subs));
  const ch=arr(D.channels), chTot=ch.reduce((s,c)=>s+(+c.n||0),0);
  $('lChannels').innerHTML=hbars(ch.map(c=>({label:c.label,n:+c.n,color:colorOf(c.label==='Meta (Facebook Ads)'?'Facebook Ads':c.label),sub:(subs[c.label]||[]).map(s=>s.label+' '+intf(s.n)).join(' · ')})),chTot);
  const geo=arr(D.geo), gt=geo.reduce((s,c)=>s+(+c.n||0),0); $('lGeo').innerHTML=hbars(geo.slice(0,12).map(c=>({label:c.label,n:+c.n,color:cvar('--c6')})),gt);
  const ci=arr(D.cities), ct=ci.reduce((s,c)=>s+(+c.n||0),0); $('lCities').innerHTML=hbars(ci.slice(0,12).map(c=>({label:c.label,n:+c.n,color:cvar('--c4')})),ct);
}
function hbars(items,tot){
  if(!items.length) return '<div class="muted">Sem dados no período.</div>';
  const mx=Math.max(...items.map(i=>i.n),1);
  return items.map(i=>`<div class="hb"><div class="hb-t"><span>${esc(i.label)}</span><b>${intf(i.n)} <small>${pct1(dv(i.n,tot))}</small></b></div>
    <div class="hb-bar"><i style="width:${(i.n/mx*100).toFixed(1)}%;background:${i.color||'var(--accent-blue)'}"></i></div>${i.sub?`<div class="hb-s">${esc(i.sub)}</div>`:''}</div>`).join('');
}

/* =====================================================================
   PAGE: Qualidade & Perfil (leadscore A/B/C)
===================================================================== */
const PROFQ=[
  {pos:2, q:'Idade', opts:['18 a 24','25 a 30','31 a 39','40 a 49','50 anos ou +'], buyer:[2,6.2,14.2,34.3,43.2]},
  {pos:3, q:'Momento profissional', opts:['CLT','Autônomo / MEI','Servidor público','Não trabalhando','Estudante','Aposentado / Pensionista','Outro'], buyer:[28,26.2,21.1,10.3,1,7.1,6.2]},
  {pos:4, q:'Renda mensal', opts:['Não possui','Menos de R$1k','R$1–2k','R$2–5k','R$5–10k','Mais de R$10k'], buyer:[2.5,4.1,18.3,41,23.2,10.8]},
  {pos:5, q:'Disponível p/ investir por mês', opts:['Até R$100','R$100–500','R$500–1k','R$1–5k','Mais de R$5k'], buyer:[14.9,39,26.8,13.8,5.4]},
  {pos:6, q:'Já investiu (total)', opts:['Ainda não','Até R$10k','R$10–50k','R$50–100k','R$100–500k','R$500k–1M','Mais de R$1M'], buyer:[54.5,24.2,10.8,5.2,3,1.4,0.8]},
  {pos:7, q:'Já comprou curso', opts:['Não','Sim','Sim, sou aluno'], buyer:[67.6,26.1,6.3]}];
const BUY_ABC={A:53.1,B:43.7,C:3.2};
function renderQual(){
  const root=$('qRoot'), RL=D.respLeg||{src:[],med:[],camp:[]};
  const resp=arr(D.resp).filter(r=>inPeriod(r[0]));
  const cnt={A:0,B:0,C:0}; resp.forEach(r=>{ if(cnt[r[1]]!=null) cnt[r[1]]++; });
  const rTot=cnt.A+cnt.B+cnt.C;
  const eb=arr((D.engage||{}).byDay).filter(r=>inPeriod(r.date)), leadsP=eb.reduce((s,r)=>s+(+r.leads||0),0), survP=eb.reduce((s,r)=>s+(+r.survey||0),0);
  const rows=GRAIN.filter(r=>inPeriod(r.d)&&platOk(r)&&(STATE.temp==='all'||r.t===STATE.temp));
  const a=totals(rows), d=derive(a);
  root.innerHTML=`<div class="macro">${mrow('Leadscore no período (pesquisa de perfil)',[
      mcard('Respostas classificadas',intf(rTot),'<b>'+intf(survP)+'</b> respostas · taxa de resposta <b>'+pct1(dv(survP,leadsP))+'</b>'),
      mcard('Lead A · perseguir',intf(cnt.A),'<b>'+pct1(dv(cnt.A,rTot))+'</b> · compradores Prosperus '+nf1.format(BUY_ABC.A)+'%','t-front'),
      mcard('Lead B',intf(cnt.B),'<b>'+pct1(dv(cnt.B,rTot))+'</b> · compradores '+nf1.format(BUY_ABC.B)+'%'),
      mcard('Lead C · cortar',intf(cnt.C),'<b>'+pct1(dv(cnt.C,rTot))+'</b> · compradores '+nf1.format(BUY_ABC.C)+'%','',true),
      mcard('CPL A (campanhas)',brl(d.cpla),'<b>'+intf(d.la)+'</b> leads A atribuídos · gasto '+brl0(d.gasto),'t-funil')])}</div>
    <div class="banner-info">A = idade 40+ <b>e</b> (renda ≥ R$5 mil ou disponível ≥ R$500/mês <b>ou</b> servidor/aposentado/pensionista) · C = até 39 anos <b>e</b> disponível até R$100/mês · B = o resto que respondeu. Cruzamento pesquisa × lead pelo e-mail.</div>
    <h2 class="sec-title">Qualidade por campanha</h2>
    <div class="panel"><div class="tbl-wrap tbl-double"><table class="dt" id="qCamp"></table></div></div>
    <h2 class="sec-title">Perfil do lead × perfil comprador Prosperus <small>(respostas do período)</small></h2>
    <div class="prof-filter" id="qClass"></div>
    <div class="prof-grid" id="qProf"></div>`;
  /* tabela por campanha */
  const map=aggBy(rows,'c');
  const ents=Object.entries(map).map(([k,x])=>({k,a:x,d:derive(x)})).filter(e=>e.d.gasto>0||e.d.ld>0);
  renderTable({id:'qCamp',cols:[{key:'dim',label:'Campanha',type:'dim',w:420},{key:'plat',label:'Plat.',type:'html',w:72},{key:'temp',label:'Público',type:'html',w:78},
      {key:'gasto',label:'Gasto',type:'brl',heat:'gasto',w:104},{key:'ld',label:'Leads',type:'int',heat:'fat',w:72},{key:'cpl',label:'CPL',type:'brl',heat:'gasto',w:82},
      {key:'sc',label:'Responderam',type:'int',w:96},{key:'tr',label:'% resposta',type:'pct1',w:88},{key:'la',label:'A',type:'int',heat:'fat',w:56},{key:'lb',label:'B',type:'int',w:56},{key:'lc',label:'C',type:'int',w:56},
      {key:'pa',label:'% A',type:'pct1',heat:'fat',w:70},{key:'cpla',label:'CPL A',type:'brl',heat:'gasto',w:96}],
    rows:ents.map(e=>({k:e.k,sort:{plat:e.a.pm?'m':'g',temp:e.a.tq?'q':'f'},cells:{dim:nameC(e.k),plat:platBadge(e.a),temp:tempBadge(e.a.tq?'q':'f'),gasto:e.d.gasto,ld:e.d.ld,cpl:e.d.cpl,sc:e.d.sc,tr:dv(e.d.sc,e.d.ld),la:e.d.la,lb:e.d.lb,lc:e.d.lc,pa:e.d.pa,cpla:e.d.cpla}}))
      .sort((x,y)=>y.cells.gasto-x.cells.gasto),
    total:{dim:null,plat:'',temp:'',gasto:d.gasto,ld:d.ld,cpl:d.cpl,sc:d.sc,tr:dv(d.sc,d.ld),la:d.la,lb:d.lb,lc:d.lc,pa:d.pa,cpla:d.cpla}});
  /* perfil */
  const CL=[['all','Todas'],['A','Lead A'],['B','Lead B'],['C','Lead C']];
  $('qClass').innerHTML='<span>Mostrar respostas:</span>'+CL.map(c=>`<button class="chip ${STATE.profClass===c[0]?'active':''}" data-c="${c[0]}">${c[1]}</button>`).join('');
  $('qClass').querySelectorAll('.chip').forEach(b=>b.addEventListener('click',()=>{ STATE.profClass=b.dataset.c; renderQual(); }));
  const pr=resp.filter(r=>STATE.profClass==='all'||r[1]===STATE.profClass);
  $('qProf').innerHTML=PROFQ.map(Q=>{ const n=Q.opts.length, c=new Array(n).fill(0); let qt=0;
    pr.forEach(r=>{ const i=r[Q.pos]; if(i==null||i<0||i>=n) return; c[i]++; qt++; });
    let ov=0; const lines=Q.opts.map((o,i)=>{ const lp=qt?c[i]/qt*100:0, bp=Q.buyer[i]||0; ov+=Math.min(lp,bp);
      return `<div class="pq-r"><span class="pq-o">${esc(o)}</span><div class="pq-bars"><i class="l" style="width:${Math.min(100,lp).toFixed(1)}%"></i><i class="b" style="width:${Math.min(100,bp).toFixed(1)}%"></i></div><span class="pq-v"><b>${nf1.format(lp)}%</b> <small>${nf1.format(bp)}%</small></span></div>`; }).join('');
    return `<div class="card pq"><div class="pq-h"><h3>${esc(Q.q)}</h3><span class="pq-ad" title="sobreposição com o perfil comprador">${qt?Math.round(ov)+'% igual ao comprador':'sem respostas'}</span></div>${lines}
      <div class="pq-leg"><span><i class="l"></i>leads (${intf(qt)})</span><span><i class="b"></i>compradores Prosperus</span></div></div>`; }).join('');
}

/* =====================================================================
   PAGE: Visão das Páginas
===================================================================== */
function renderPages(){
  const root=$('pRoot');
  const rows=arr(D.pagesRows).filter(r=>inPeriod(r.date)&&(STATE.plat==='all'||(STATE.plat==='m'?r.ch==='meta':r.ch==='google')));
  const agg={}; rows.forEach(r=>{ const k=r.page||'(sem pagina)', a=agg[k]||(agg[k]={sp:0,ld:0,vis:0,la:0,ck:0,lp:0,im:0,by:{}});
    const sp=(+r.spend||0)*(r.ch==='meta'?mf():1), vis=r.ch==='google'?(+r.clicks||0):(+r.lpv||0);
    a.sp+=sp; a.ld+=+r.leads||0; a.vis+=vis; a.la+=+r.la||0; a.ck+=+r.clicks||0; a.lp+=+r.lpv||0; a.im+=+r.impr||0;
    const b=a.by[r.date]||(a.by[r.date]={sp:0,ld:0,vis:0}); b.sp+=sp; b.ld+=+r.leads||0; b.vis+=vis; });
  const ents=Object.entries(agg).map(([k,a])=>({k,a,conv:dv(a.ld,a.vis),cpl:dv(a.sp,a.ld)})).filter(e=>e.a.sp>0||e.a.ld>0);
  const T=ents.reduce((s,e)=>{ s.sp+=e.a.sp; s.ld+=e.a.ld; s.vis+=e.a.vis; s.la+=e.a.la; return s; },{sp:0,ld:0,vis:0,la:0});
  const ranked=ents.filter(e=>e.k!=='(sem pagina)'&&e.a.ld>=20).sort((a,b)=>(b.conv||0)-(a.conv||0));
  const medal={}; ranked.slice(0,3).forEach((e,i)=>medal[e.k]=['🥇','🥈','🥉'][i]);
  const best=ranked[0];
  root.innerHTML=`<div class="macro">${mrow('Páginas no período',[
      mcard('Páginas ativas',intf(ents.filter(e=>e.k!=='(sem pagina)').length),'com gasto ou lead pago no período'),
      mcard('Melhor conversão',best?esc(best.k):'-',best?'<b>'+pct1(best.conv)+'</b> · '+intf(best.a.ld)+' leads · CPL '+brl(best.cpl):'mín. 20 leads','t-front'),
      mcard('Leads pagos',intf(T.ld),'investido <b>'+brl0(T.sp)+'</b>'),
      mcard('Conversão média',pct1(dv(T.ld,T.vis)),'leads ÷ visitas (Meta LPV + Google cliques)'),
      mcard('CPL médio',brl(dv(T.sp,T.ld)),'gasto ÷ leads atribuídos','t-funil')])}</div>
    <div class="banner-info"><b>Conversão de página</b> = leads ÷ visitas (Meta: leads ÷ LPV · Google: leads ÷ cliques). A página de cada anúncio é descoberta pelos leads (página mais comum do anúncio → conjunto → campanha). Medalhas = top 3 em conversão com pelo menos 20 leads. <b>Clique numa linha</b> para isolar a página no gráfico.</div>
    <div class="panel"><div class="tbl-wrap tbl-double"><table class="dt" id="pTable"></table></div></div>
    <div class="metric-sw" id="pMetric"></div>
    <div class="card"><h3 id="pChartT"></h3><p class="hint">Top 8 páginas por leads no período${STATE.pgSel?' · isolando <b>'+esc(STATE.pgSel)+'</b>':''}</p><div class="chart-box tall"><canvas id="pChart"></canvas></div></div>`;
  renderTable({id:'pTable',cols:[{key:'dim',label:'Página',type:'dim',w:300},{key:'conv',label:'Conversão',type:'pct1',heat:'fat',w:96},{key:'ld',label:'Leads',type:'int',heat:'fat',w:80},
      {key:'vis',label:'Visitas',type:'int',w:90},{key:'sp',label:'Gasto',type:'brl',heat:'gasto',w:110},{key:'cpl',label:'CPL',type:'brl',heat:'gasto',w:90},{key:'share',label:'% dos leads',type:'pct1',w:92}],
    rows:ents.map(e=>({k:e.k,sort:{dim:e.k},cells:{dim:(medal[e.k]?medal[e.k]+' ':'')+e.k,conv:e.conv,ld:e.a.ld,vis:e.a.vis,sp:e.a.sp,cpl:e.cpl,la:e.a.la,cpla:dv(e.a.sp,e.a.la),share:dv(e.a.ld,T.ld)}}))
      .sort((x,y)=>y.cells.ld-x.cells.ld),
    total:{dim:null,conv:dv(T.ld,T.vis),ld:T.ld,vis:T.vis,sp:T.sp,cpl:dv(T.sp,T.ld),la:T.la,cpla:dv(T.sp,T.la),share:1},
    selSet:new Set(STATE.pgSel?[STATE.pgSel]:[]), onSelect:k=>{ STATE.pgSel=STATE.pgSel===k?null:k; renderPages(); }});
  const MS=[['conv','📄 Conversão'],['cpl','🎯 CPL'],['ld','👥 Leads']];
  $('pMetric').innerHTML='<span>Métrica do gráfico:</span>'+MS.map(m=>`<button class="chip ${STATE.pgMetric===m[0]?'active':''}" data-m="${m[0]}">${m[1]}</button>`).join('');
  $('pMetric').querySelectorAll('.chip').forEach(b=>b.addEventListener('click',()=>{ STATE.pgMetric=b.dataset.m; renderPages(); }));
  $('pChartT').textContent=({conv:'Conversão por dia',cpl:'CPL por dia',ld:'Leads por dia'})[STATE.pgMetric]+' · por página';
  let top=ents.filter(e=>e.k!=='(sem pagina)').sort((a,b)=>b.a.ld-a.a.ld).slice(0,8);
  if(STATE.pgSel) top=ents.filter(e=>e.k===STATE.pgSel);
  const days=[...new Set(rows.map(r=>r.date))].sort(), P=pal();
  const val=(b)=>!b?null:STATE.pgMetric==='conv'?(b.vis?+(b.ld/b.vis).toFixed(4):null):STATE.pgMetric==='cpl'?(b.ld?+(b.sp/b.ld).toFixed(2):null):b.ld;
  const fmt=STATE.pgMetric==='conv'?'pct1':STATE.pgMetric==='cpl'?'brl':'int';
  multiLine('pChart',days.map(lbl),top.map((e,i)=>({label:e.k,data:days.map(d=>val(e.a.by[d])),color:P[i%P.length],fmt})),{L:{fmt}});
}

/* =====================================================================
   PAGE: Pesquisa & Grupos
===================================================================== */
function renderGrupos(){
  const root=$('gRoot'), E=D.engage||{};
  const rows=arr(E.byDay).filter(r=>inPeriod(r.date));
  const s=k=>rows.reduce((t,r)=>t+(+r[k]||0),0);
  const L=s('leads'), SV=s('survey'), SA=s('surveyAll'), GI=s('groupIn'), GO=s('groupOut');
  root.innerHTML=`<div class="macro">${mrow('Pesquisa de perfil',[mcard('Leads no período',intf(L),'cadastros (tag SIP-L23)'),
      mcard('Responderam a pesquisa',intf(SV),'<b>'+intf(SA)+'</b> respostas no total (inclui sem lead)'),
      mcard('Taxa de resposta',pct1(dv(SV,L)),'respostas casadas com lead ÷ leads','t-front'),
      mcard('Base completa',intf(((E.survey||{}).respondedLeads)||0),'leads que responderam desde o início · <b>'+intf(((E.survey||{}).completed)||0)+'</b> completas')])}
    ${mrow('Grupos de WhatsApp',[mcard('Entraram',intf(GI),'no período','t-front'),mcard('Saíram',intf(GO),pct1(dv(GO,GI))+' das entradas','',true),
      mcard('Saldo',intf(GI-GO),'entradas − saídas'),mcard('Entrada ÷ leads',pct1(dv(GI,L)),'quantos leads foram p/ o grupo'),
      mcard('Saldo total (base)',intf(((E.groups||{}).net)||0),'<b>'+intf(((E.groups||{}).entered)||0)+'</b> entradas · <b>'+intf(((E.groups||{}).left)||0)+'</b> saídas')])}</div>
    <div class="grid two-eq">
      <div class="card"><h3>Leads × entradas no grupo por dia</h3><p class="hint">Barras = leads · linhas = entradas e saídas dos grupos</p><div class="chart-box tall"><canvas id="gChart"></canvas></div></div>
      <div class="card"><h3>Respostas da pesquisa por dia</h3><p class="hint">Barras = respostas casadas com lead · linha = taxa de resposta</p><div class="chart-box tall"><canvas id="gSurv"></canvas></div></div>
    </div>
    <div class="panel" style="margin-top:16px"><div class="tbl-wrap tbl-double"><table class="dt" id="gTable"></table></div></div>`;
  const lab=rows.map(r=>lbl(r.date));
  multiLine('gChart',lab,[{label:'Leads',data:rows.map(r=>+r.leads||0),color:cvar('--accent-blue'),fmt:'int',bar:true},
    {label:'Entraram no grupo',data:rows.map(r=>+r.groupIn||0),color:cvar('--good'),fmt:'int'},
    {label:'Saíram',data:rows.map(r=>+r.groupOut||0),color:cvar('--bad'),fmt:'int'}],{L:{fmt:'int'},
    footer:items=>{ const r=rows[items[0].dataIndex]; const l=+r.leads||0, gi=+r.groupIn||0; return 'Taxa de entrada: '+(l?pct1(gi/l):'-')+' ('+intf(gi)+' de '+intf(l)+' leads)'; }});
  multiLine('gSurv',lab,[{label:'Respostas',data:rows.map(r=>+r.survey||0),color:cvar('--tier-funil'),fmt:'int',bar:true},
    {label:'Taxa de resposta',data:rows.map(r=>r.leads?+((+r.survey||0)/r.leads).toFixed(4):null),color:cink(),fmt:'pct1',axis:'R'}],{L:{fmt:'int'},R:{fmt:'pct1'}});
  renderTable({id:'gTable',cols:[{key:'date',label:'Data',type:'date'},{key:'wd',label:'Dia',type:'dim',w:52},{key:'leads',label:'Leads',type:'int',heat:'fat',w:84},
      {key:'sv',label:'Respostas',type:'int',w:90},{key:'tr',label:'Taxa resp.',type:'pct1',heat:'fat',w:90},{key:'gi',label:'Entraram',type:'int',heat:'fat',w:90},
      {key:'go',label:'Saíram',type:'int',heat:'gasto',w:84},{key:'net',label:'Saldo',type:'int',w:84},{key:'gl',label:'Entrada ÷ leads',type:'pct1',w:120}],
    rows:rows.slice().reverse().map(r=>({k:r.date,cells:{date:r.date,wd:weekday(r.date),leads:+r.leads||0,sv:+r.survey||0,tr:dv(+r.survey||0,+r.leads||0),gi:+r.groupIn||0,go:+r.groupOut||0,net:(+r.groupIn||0)-(+r.groupOut||0),gl:dv(+r.groupIn||0,+r.leads||0)}})),
    total:{date:null,wd:'',leads:L,sv:SV,tr:dv(SV,L),gi:GI,go:GO,net:GI-GO,gl:dv(GI,L)}});
}

/* ---------------- período ---------------- */
const PRESETS=[
  ['hoje','Hoje',()=>[TODAY,TODAY]],
  ['ontem','Ontem',()=>[addDays(TODAY,-1),addDays(TODAY,-1)]],
  ['3d','3 dias',()=>[addDays(TODAY,-2),TODAY]],
  ['7d','7 dias',()=>[addDays(TODAY,-6),TODAY]],
  ['14d','14 dias',()=>[addDays(TODAY,-13),TODAY]],
  ['30d','30 dias',()=>[addDays(TODAY,-29),TODAY]],
  ['mes','Este mês',()=>[TODAY.slice(0,8)+'01',TODAY]],
  ['todo','Tudo',()=>[DMIN||TODAY,TODAY]],
];
function syncDateInputs(){
  const el=$('periodBtnLabel'); if(!el) return;
  if(STATE.selDays.size&&DAYSEL[STATE.page]){ el.textContent=STATE.selDays.size+(STATE.selDays.size>1?' dias selecionados':' dia selecionado'); return; }
  const pr=PRESETS.find(p=>p[0]===STATE.preset);
  el.textContent=STATE.from&&STATE.to?brdate(STATE.from)+' – '+brdate(STATE.to)+(pr?' · '+pr[1].replace(/ \(.*\)/,''):''):'Selecionar período';
}
function applyPreset(id){ const p=PRESETS.find(x=>x[0]===id); if(!p) return; const [f,t]=p[2]();
  STATE.from=f; STATE.to=t; STATE.preset=id; STATE.selDays.clear(); ppClose(); syncDateInputs(); }
const MONTHS_PT=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const DOW_PT=['D','S','T','Q','Q','S','S'];
const PP={from:null,to:null,preset:'',fromView:'',toView:''};
const ymView=ds=>(ds||TODAY).slice(0,7);
function shiftView(v,dl){ const [y,m]=v.split('-').map(Number); const dt=new Date(y,m-1+dl,1); return dt.getFullYear()+'-'+pad(dt.getMonth()+1); }
function ppIsOpen(){ const p=$('periodPop'); return p&&!p.hidden; }
function ppOpen(){ PP.from=STATE.from; PP.to=STATE.to; PP.preset=STATE.selDays.size?'':STATE.preset;
  PP.toView=ymView(STATE.to); PP.fromView=ymView(STATE.from); if(PP.fromView===PP.toView) PP.fromView=shiftView(PP.toView,-1);
  $('periodPop').hidden=false; $('periodBtn').setAttribute('aria-expanded','true'); ppRenderAll(); }
function ppClose(){ const p=$('periodPop'); if(p) p.hidden=true; const b=$('periodBtn'); if(b) b.setAttribute('aria-expanded','false'); }
function ppRenderAll(){ ppRenderPresets(); ppRenderCal('from'); ppRenderCal('to'); ppRenderRange(); }
function ppRenderPresets(){
  const h=$('ppPresets');
  h.innerHTML=PRESETS.map(p=>`<button class="pp-preset ${PP.preset===p[0]?'active':''}" data-p="${p[0]}">${p[1]}</button>`).join('');
  h.querySelectorAll('.pp-preset').forEach(c=>c.addEventListener('click',()=>{ const p=PRESETS.find(x=>x[0]===c.dataset.p); const [f,t]=p[2]();
    PP.from=f; PP.to=t; PP.preset=p[0]; PP.toView=ymView(t); PP.fromView=ymView(f); if(PP.fromView===PP.toView) PP.fromView=shiftView(PP.toView,-1); ppRenderAll(); }));
}
function ppRenderCal(side){
  const h=$(side==='from'?'ppCalFrom':'ppCalTo'), view=side==='from'?PP.fromView:PP.toView;
  const [y,m]=view.split('-').map(Number), sd=new Date(y,m-1,1).getDay(), dim=new Date(y,m,0).getDate();
  let cells=''; for(let i=0;i<sd;i++) cells+='<span class="pp-day empty"></span>';
  for(let d=1;d<=dim;d++){ const ds=view+'-'+pad(d), inR=PP.from&&PP.to&&ds>=PP.from&&ds<=PP.to;
    const cls=['pp-day']; if(inR) cls.push('in'); if(ds===PP.from) cls.push('edge-l'); if(ds===PP.to) cls.push('edge-r'); if(ds===PP.from||ds===PP.to) cls.push('sel');
    cells+=`<button class="${cls.join(' ')}" data-d="${ds}">${d}</button>`; }
  h.innerHTML=`<div class="pp-cal-head"><span class="pp-cal-title">${side==='from'?'Data de início':'Data de término'}</span></div>
    <div class="pp-cal-nav"><button class="pp-nav" data-nav="-1">‹</button><span class="pp-cal-month">${MONTHS_PT[m-1]} ${y}</span><button class="pp-nav" data-nav="1">›</button></div>
    <div class="pp-dow">${DOW_PT.map(x=>`<span>${x}</span>`).join('')}</div><div class="pp-grid">${cells}</div>`;
  h.querySelectorAll('.pp-nav').forEach(b=>b.addEventListener('click',()=>{ const nv=shiftView(view,+b.dataset.nav); if(side==='from') PP.fromView=nv; else PP.toView=nv; ppRenderCal(side); }));
  h.querySelectorAll('.pp-day[data-d]').forEach(b=>b.addEventListener('click',()=>{ const ds=b.dataset.d; PP.preset='';
    if(side==='from'){ PP.from=ds; if(PP.to&&PP.from>PP.to) PP.to=PP.from; } else { PP.to=ds; if(PP.from&&PP.to<PP.from) PP.from=PP.to; }
    ppRenderAll(); }));
}
function ppRenderRange(){ const el=$('ppRange');
  el.textContent=PP.from&&PP.to?brdate(PP.from)+' – '+brdate(PP.to)+' · '+ndays(PP.from,PP.to)+(ndays(PP.from,PP.to)>1?' dias':' dia'):'Selecione as datas'; }
function ppApply(){ if(!PP.from||!PP.to){ ppClose(); return; }
  STATE.from=PP.from; STATE.to=PP.to; STATE.preset=PP.preset||''; STATE.selDays.clear(); ppClose(); syncDateInputs(); renderAll(); }

/* ---------------- plataforma / público ---------------- */
function renderSwitches(){
  const el=$('platSw'); if(el){
    el.innerHTML=[['all','Todos'],['g','Google'],['m','Meta']].map(p=>`<button class="chip ${STATE.plat===p[0]?'active':''}" data-p="${p[0]}">${p[1]}</button>`).join('');
    el.querySelectorAll('.chip').forEach(c=>c.addEventListener('click',()=>{ STATE.plat=c.dataset.p; renderSwitches(); renderAll(); })); }
  const t=$('tempSw'); if(t){
    t.innerHTML=[['all','Quente + Frio'],['q','🔥 Quente'],['f','❄️ Frio']].map(p=>`<button class="chip ${p[0]} ${STATE.temp===p[0]?'active':''}" data-t="${p[0]}">${p[1]}</button>`).join('');
    t.querySelectorAll('.chip').forEach(c=>c.addEventListener('click',()=>{ STATE.temp=c.dataset.t; renderSwitches(); renderAll(); })); }
}

/* =====================================================================
   PAGE: Carboon (CBN & GPN) · funil de captação próprio
   Dados: SIP.data.cbn (build.ps1 → Build-Carboon). Gasto = campanhas
   "CBN & GPN" das queries; leads = formulário Respondi (Mentoria Individual).
===================================================================== */
const cbnCol=c=>c&&c.heat==='cpl5'?Object.assign({},c,{heat:'gasto',tip:null}):c;   /* Carboon: CPL bem diferente do L23 -> heatmap normal */
const CBN_COLS=METRIC_COLS.filter(c=>['meta','la','lb','lc','cpla'].indexOf(c.key)<0).map(cbnCol);
const CBN_DAILY=[{key:'date',label:'Data',type:'date'},{key:'wd',label:'Dia',type:'dim',w:52}]
  .concat(['cpl','cpm','conv','ld','gasto'].map(k=>cbnCol(METRIC_COLS.find(c=>c.key===k))))
  .concat([{key:'lf',label:'Leads formulário',heat:'fat',type:'int',w:110,tip:'Todos os leads do formulário no dia (pagos + orgânicos/sem UTM), já sem testes e duplicados'},
    {key:'cplf',label:'CPL geral',heat:'gasto',type:'brl',w:92,tip:'Gasto ÷ todos os leads do formulário'}])
  .concat(METRIC_COLS.filter(c=>['im','ctr','ck','cpc','vis','cr','cpv'].indexOf(c.key)>=0));
const CBN_ORIG={m:['Meta (atribuído à campanha)','--plat-m'],g:['Google (atribuído)','--plat-g'],p:['Pago sem campanha identificada','--c4'],o:['Orgânico / sem UTM','--c6']};
function cbnSteps(d,p,f){
  const P=k=>p?p[k]:null;
  return [
    ['Gasto Total',brl(d.gasto),[['Meta',brl0(d.gM)],['Google',brl0(d.gG)],['Média/dia',brl0(f.nd?d.gasto/f.nd:null)]],'gasto','--heat-gasto',deltaBadge(d.gasto,P('gasto'),'gasto')],
    ['Impressões',intf(d.im),[['CPM',brl(d.cpm)]],'im','--c6',deltaBadge(d.im,P('im'),'im')],
    ['Cliques no link',intf(d.ck),[['CPC',brl(d.cpc)],['CTR',pct(d.ctr)]],'ck','--c1',deltaBadge(d.ck,P('ck'),'ck')],
    ['Visitas na Página',intf(d.vis),[['Custo/Visita',brl(d.cpv)],['Connect',pct(d.cr)]],'vis','--c4',deltaBadge(d.vis,P('vis'),'vis')],
    ['Leads (campanha)',intf(d.ld),[['CPL',brl(d.cpl),'cac'],['Conv. Página',pct(d.conv)],['Form. total',intf(f.n)],['CPL geral',brl(f.n?d.gasto/f.n:null)]],'ld','--heat-fat',deltaBadge(d.ld,P('ld'),'ld')],
  ];
}
function renderCbn(){
  const root=$('page-cbn'); if(!root) return;
  const T=DC.totals||{};
  if(!GRAIN_CBN.length&&!arr(DC.leadsDaily).length){
    $('cbnWarn').innerHTML='<div class="banner-info err">Sem dados do Carboon ainda: o build não achou campanhas "CBN & GPN" nas queries nem leads no formulário.</div>'; }
  else $('cbnWarn').innerHTML=`<div class="banner-info">Gasto = campanhas <b>CBN &amp; GPN</b> (fonte: ${esc(DC.querySrc||'-')}) · leads = formulário da Mentoria Individual, desde ${brdate(DC.dateFrom)}, sem testes e sem WhatsApp repetido.`+
    (T.idUtm?` <b>${intf(T.idUtm)}</b> lead(s) vieram com UTM em ID do Meta: entram na campanha, mas sem conjunto/anúncio (aparecem como "SEM_RASTREIO").`:'')+'</div>';
  const rows=active(''), a=totals(rows), d=derive(a);
  const pw=prevWindow(), pd=pw?derive(totals(scope('').filter(r=>inRange(r.d,pw.from,pw.to)))):null;
  const LD=arr(DC.leadsDaily).filter(r=>dateActive(r.date)), lfMap={}; LD.forEach(r=>lfMap[r.date]=r);
  const f={n:LD.reduce((s,r)=>s+(+r.n||0),0), comp:LD.reduce((s,r)=>s+(+r.comp||0),0), org:LD.reduce((s,r)=>s+(+r.org||0),0), paid:LD.reduce((s,r)=>s+(+r.paid||0),0),
    nd:STATE.selDays.size?STATE.selDays.size:(STATE.from&&STATE.to?ndays(STATE.from,STATE.to):1)};
  renderFunnel('cFunnel',cbnSteps(d,pd,f));
  renderHFunnel('cHFunnel',d);
  $('cMacro').innerHTML=
    mrow('Captação no período',[
      mcard('Leads no formulário',intf(f.n),'<b>'+intf(f.comp)+'</b> completos · '+intf(f.n-f.comp)+' recuperados','t-front'),
      mcard('Leads pagos',intf(f.paid),'<b>'+intf(d.ld)+'</b> atribuídos às campanhas CBN','t-front'),
      mcard('Orgânicos / sem UTM',intf(f.org),pct1(dv(f.org,f.n))+' do formulário','t-front'),
      mcard('CPL (campanha)',brl(d.cpl),'gasto ÷ leads atribuídos','t-front'),
      mcard('CPL geral',brl(f.n?d.gasto/f.n:null),'gasto ÷ todos os leads do formulário','t-front')])+
    mrow('Mídia',[
      mcard('Investimento',brl(d.gasto),(STATE.tax?'Meta c/ imposto ×1,1385':'Meta sem imposto')),
      mcard('Média por dia',brl(f.nd?d.gasto/f.nd:null),f.nd+' dia'+(f.nd>1?'s':'')+' no período'),
      mcard('CPM · CTR',brl(d.cpm)+' · '+pct(d.ctr),intf(d.im)+' impressões'),
      mcard('Connect (LPV ÷ clique)',pct1(d.cr),intf(d.vis)+' visitas'),
      mcard('Conversão de página',pct1(d.conv),'lead ÷ visita')]);
  const dd=daily(rows), L=dd.map(x=>lbl(x.d));
  comboChart('cCombo',dd);
  const dv2=(fk,n)=>dd.map(x=>{const v=derive(x)[fk];return ok(v)?+v.toFixed(n):null;});
  multiLine('cCpmCtr',L,[{label:'CPM',data:dv2('cpm',2),color:cvar('--chart-cpm'),fmt:'brl',axis:'L'},
    {label:'CTR',data:dv2('ctr',4),color:cvar('--chart-ctr'),fmt:'pct',axis:'R'}],{L:{fmt:'brl'},R:{fmt:'pct'}});
  multiLine('cCpl',L,[{label:'CPL (campanha)',data:dv2('cpl',2),color:cink(),fmt:'brl'},
    {label:'CPL geral (formulário)',data:dd.map(x=>{const n=(lfMap[x.d]||{}).n; const g=derive(x).gasto; return n?+(g/n).toFixed(2):null;}),color:cvar('--c4'),fmt:'brl',dash:true}],{L:{fmt:'brl'}});
  multiLine('cConv',L,[{label:'Conv. página (lead ÷ LPV)',data:dv2('conv',4),color:cvar('--heat-fat'),fmt:'pct'},
    {label:'Connect (LPV ÷ clique)',data:dv2('cr',4),color:cvar('--c1'),fmt:'pct'}],{L:{fmt:'pct'}});
  const days=new Set(dd.map(x=>x.d)); LD.forEach(r=>days.add(r.date));
  const byD={}; dd.forEach(x=>byD[x.d]=x);
  renderTable({id:'cDaily',cols:CBN_DAILY,
    rows:[...days].sort().reverse().map(dt=>{ const x=byD[dt]||Object.assign(newB(),{d:dt}), e=derive(x), n=(lfMap[dt]||{}).n||0;
      return {k:dt,cells:Object.assign({date:dt,wd:weekday(dt),lf:n,cplf:n?e.gasto/n:null},metricCells(e,['meta','share']))}; }),
    total:Object.assign({date:null,wd:'',lf:f.n,cplf:f.n?d.gasto/f.n:null},metricCells(d,['meta','share'])), selSet:STATE.selDays,
    onSelect:(k,e)=>{ toggleSet(STATE.selDays,k,e&&(e.ctrlKey||e.metaKey)); syncDateInputs(); renderAll(); }});
  hierTable('cTCamp','C','c',nameC,'Campanha',STATE.selC,true);
  hierTable('cTAdset','A','s',nameS,'Conjunto',STATE.selA,true);
  hierTable('cTAd','D','a',nameA,'Anúncio',STATE.selAd,true);
  cplDimChart('cChCamp',active('C'),'c',nameC);
  cplDimChart('cChAdset',active('A'),'s',nameS);
  cplDimChart('cChAd',active('D'),'a',nameA);
  renderCbnProfile();
}
function renderCbnProfile(){
  const el=$('cProf'); if(!el) return;
  const flt=STATE.cbnOrig||'all';
  const R=arr(DC.resp).filter(r=>dateActive(r[0])&&(flt==='all'||(flt==='paid'?r[1]!=='o':r[1]==='o')));
  const allP=arr(DC.resp).filter(r=>dateActive(r[0]));
  const orig={}; allP.forEach(r=>orig[r[1]]=(orig[r[1]]||0)+1);
  const P=pal();
  const cards=[`<div class="card"><h3>Origem dos leads</h3><p class="hint">${intf(allP.length)} leads no período</p>${hbars(Object.entries(orig).sort((a,b)=>b[1]-a[1]).map(([k,n])=>({label:(CBN_ORIG[k]||[k])[0],n,color:cvar((CBN_ORIG[k]||[])[1]||'--c6')})),allP.length)}</div>`];
  arr(DC.questions).forEach((q,qi)=>{ if(!q.found) return;
    const cnt={}; let tot=0; R.forEach(r=>{ const v=r[3+qi]; if(v==null||v<0) return; cnt[v]=(cnt[v]||0)+1; tot++; });
    let items=Object.entries(cnt).map(([k,n])=>({label:arr(q.opts)[+k]||'?',n})).sort((a,b)=>q.key==='urg'?(a.label<b.label?-1:1):b.n-a.n);
    if(items.length>10){ const rest=items.slice(9).reduce((s,x)=>s+x.n,0); items=items.slice(0,9).concat([{label:'Outras respostas',n:rest}]); }
    items.forEach((x,i)=>x.color=P[(qi+i)%P.length]);
    cards.push(`<div class="card"><h3>${esc(q.label)}</h3><p class="hint">${intf(tot)} respostas</p>${tot?hbars(items,tot):'<p class="note">Sem respostas no período.</p>'}</div>`);
  });
  el.innerHTML=cards.join('');
  const sw=$('cProfSw'); if(sw){ sw.innerHTML=[['all','Todos'],['paid','Só pagos'],['org','Só orgânicos']].map(p=>`<button class="chip ${flt===p[0]?'active':''}" data-o="${p[0]}">${p[1]}</button>`).join('');
    sw.querySelectorAll('.chip').forEach(c=>c.addEventListener('click',()=>{ STATE.cbnOrig=c.dataset.o; renderCbnProfile(); })); }
}

/* =====================================================================
   PAGE: Cruzamento c/ Debriefing L22 (23/12) + coluna TOP (🏆 / foice) nas tabelas do Funil
   Fonte: debrief-l22.js (só agregados). Projeção = leads do L23 × valor por lead do L22 (receita ÷ leads).
===================================================================== */
const DB22=window.DEBRIEF_L22||null;
FMTT.roas=v=>ok(v)?nf2.format(v)+'x':'-';
const SICKLE='<svg class="sickle" viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M20.5 3.2c-4.6-.9-9.6 1-11.9 5.2-1.6 2.9-1.4 6.3.3 8.9l1.5-1.5c-1.1-2-1.2-4.5 0-6.6 1.8-3.3 5.8-4.9 9.5-4.1-2.6.3-5 1.8-6.3 4.2-.9 1.6-1.1 3.4-.7 5.1l1.6-1.6c-.1-1 .1-2.1.6-3 1.3-2.4 4-3.5 6.5-3l-.1-3.6z" fill="currentColor"/><path d="M3.2 20.8l6.9-6.9 1.4 1.4-6.9 6.9a1 1 0 0 1-1.4-1.4z" fill="#8b5a2b"/></svg>';
const L22K=300;   /* suavização do valor por lead: criativo/tipo com poucos leads puxa para a média do canal × temperatura */
const ckey=s=>{ let x=String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  x=x.replace(/\.(mp4|mov|png|jpe?g)/g,'').replace(/(\s*[\u2014\u2013-]\s*copia)+/g,'').replace(/_v\d+_hash_\d+$/,'').replace(/_l2\d\b/g,'');
  return x.replace(/[^a-z0-9]/g,''); };
const tOfName=n=>/QUENTE|RMKT|AQC|AQUEC/i.test(n)?'q':'f';
const pageOf=n=>{ const s=String(n||'').toUpperCase(); if(/GITHUB/.test(s)) return 'GITHUB'; const m=s.match(/LPV\s*(\d)/); if(m) return 'LPV'+m[1];
  if(/ALUNOS/.test(s)) return 'ALUNOS'; if(/LEADS[-_ ]?ANTIGOS/.test(s)) return 'LEADS-ANTIGOS'; return 'OUTRA'; };
const famLabel=k=>{ const [p,t,pg]=k.split('|'); return (p==='g'?'Google':'Meta')+' · '+(t==='q'?'🔥 Quente':'❄️ Frio')+' · '+(pg==='OUTRA'?'outras páginas':pg==='GITHUB'?'Página GitHub':pg==='ALUNOS'?'LP Alunos':pg==='LEADS-ANTIGOS'?'LP Leads antigos':pg); };
const PTL={gq:'Google · 🔥 Quente',gf:'Google · ❄️ Frio',mq:'Meta · 🔥 Quente',mf:'Meta · ❄️ Frio'};
const nb22=()=>({inv:0,ld:0,fat:0,v:0});
const ad22=(b,inv,ld,fat,v)=>{ b.inv+=inv; b.ld+=ld; b.fat+=fat; b.v+=v; return b; };
let X22=null;
function l22Index(){
  if(X22||!DB22) return X22;
  const pt={all:nb22(),g:nb22(),m:nb22(),gq:nb22(),gf:nb22(),mq:nb22(),mf:nb22()}, fam={}, cr={}, sets=[];
  DB22.camps.forEach(([p,n,inv,ld,fat,v])=>{ if(!inv||!/^SIP-L22/i.test(n)) return; const t=tOfName(n), k=p+'|'+t+'|'+pageOf(n);
    [pt.all,pt[p],pt[p+t]].forEach(b=>ad22(b,inv,ld,fat,v)); ad22(fam[k]||(fam[k]=Object.assign(nb22(),{camps:[]})),inv,ld,fat,v); fam[k].camps.push(n); });
  DB22.ads.forEach(([p,c,s,a,inv,ld,fat,v])=>{ if(!inv&&!v) return; const k=ckey(a), t=tOfName(c);
    const o=cr[k]||(cr[k]={k,name:a,big:0,all:nb22(),g:nb22(),m:nb22(),pt:{}});
    if(inv>o.big){ o.big=inv; o.name=a; }
    ad22(o.all,inv,ld,fat,v); ad22(o[p],inv,ld,fat,v); ad22(o.pt[p+t]||(o.pt[p+t]=nb22()),inv,ld,fat,v); });
  DB22.sets.forEach(([p,c,s,inv,ld,fat,v])=>{ if(!inv&&!v) return; const parts=String(s).split('|'), last=parts[parts.length-1];
    sets.push({p,c,s,t:tOfName(c),inv,ld,fat,v,ck:/AD_?\d+/i.test(last)?ckey(last):null}); });
  const vl=b=>b&&b.ld?b.fat/b.ld:null;
  const VL={}; Object.keys(pt).forEach(k=>VL[k]=vl(pt[k])); if(!ok(VL.mf)) VL.mf=VL.m; if(!ok(VL.gf)) VL.gf=VL.g;
  X22={pt,fam,cr,sets,VL};
  return X22;
}
/* selo: 🏆 ROAS > 1,2x · foice = investiu >= cutMin e ROAS < 0,8x (mesmo princípio da coluna TOP do webinar) */
function l22Sel(st){ if(!st||!st.inv) return null; const roas=st.fat/st.inv;
  if(roas>DB22.trophy) return {t:'top',s:2,roas}; if(st.inv>=DB22.cutMin&&roas<DB22.cutRoas) return {t:'cut',s:0,roas}; return {t:'mid',s:1,roas}; }
const l22Line=(lab,st)=>`${lab}: ROAS ${nf2.format(st.fat/st.inv)}x · ${intf(st.v)} venda(s) · ${brl0(st.fat)} de receita com ${brl0(st.inv)} investidos · ${intf(st.ld)} leads`;
function l22BadgeHtml(sel,title){
  if(!sel||sel.t==='mid') return '';
  if(sel.t==='top') return `<span class="top-b" title="${esc('TOP no debriefing L22 (ROAS acima de '+nf2.format(DB22.trophy)+'x) · '+title)}">🏆<small>${nf2.format(sel.roas)}x</small></span>`;
  return `<span class="top-b cut" title="${esc('Foice: muito gasto e pouco retorno no L22 ('+brl0(DB22.cutMin)+'+ investidos e ROAS abaixo de '+nf2.format(DB22.cutRoas)+'x). Não insistir. · '+title)}">${SICKLE}<small>${nf2.format(sel.roas)}x</small></span>`;
}
/* coluna TOP do Funil: anúncio casa pelo criativo (nome sem "— Cópia", "_L23", ".mp4"…), campanha pelo tipo (canal · temperatura · página) */
function topBadgeL23(dim,name,a){
  const X=l22Index(); if(!X) return null;
  if(dim==='D'){ const c=X.cr[ckey(name)]; if(!c) return null;
    const hits=[]; if(a.pg&&c.g.inv) hits.push(['Google',c.g]); if(a.pm&&c.m.inv) hits.push(['Meta',c.m]);
    let note=''; if(!hits.length){ hits.push(['Todos os canais',c.all]); note=' (no L22 rodou em '+(c.g.inv&&c.m.inv?'Google e Meta':c.g.inv?'Google':'Meta')+')'; }
    const sels=hits.map(h=>Object.assign({h},l22Sel(h[1]))).filter(x=>x.t);
    const top=sels.filter(x=>x.t==='top'), cut=sels.filter(x=>x.t==='cut'), pick=top.length?top.reduce((m,x)=>x.roas>m.roas?x:m):cut.length?cut.reduce((m,x)=>x.roas<m.roas?x:m):null;
    if(!pick) return {t:'',s:1,html:''};
    return {t:pick.t,s:pick.s,html:l22BadgeHtml(pick,'Criativo '+c.name+note+' · '+sels.map(x=>l22Line(x.h[0],x.h[1])).join(' | '))}; }
  if(dim==='C'){ const sels=[]; [['g',a.pg],['m',a.pm]].forEach(([p,on])=>{ if(!on) return; const k=p+'|'+(a.tq?'q':'f')+'|'+pageOf(name), f=X.fam[k];
      if(f&&f.inv){ const s=l22Sel(f); if(s) sels.push(Object.assign({k,f},s)); } });
    const top=sels.filter(x=>x.t==='top'), cut=sels.filter(x=>x.t==='cut'), pick=top[0]||cut[0]||null;
    if(!pick) return {t:'',s:1,html:''};
    return {t:pick.t,s:pick.s,html:l22BadgeHtml(pick,'Tipo de campanha '+famLabel(pick.k)+' no L22 · '+l22Line('Total do tipo',pick.f)+' · '+pick.f.camps.length+' campanha(s)')}; }
  return null;
}
STATE.topF=STATE.topF||{};
function renderTopF(id,opts,rerender){
  const el=document.getElementById('tf-'+id); if(!el) return;
  if(!DB22){ el.innerHTML=''; return; }
  const cur=STATE.topF[id]||'all';
  el.innerHTML=(opts||[['all','Todos'],['top','🏆 Só TOP'],['cut',SICKLE+' Só foice']]).map(o=>`<button class="chip${cur===o[0]?' active':''}" data-v="${o[0]}">${o[1]}</button>`).join('');
  el.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click',ev=>{ ev.stopPropagation(); STATE.topF[id]=b.dataset.v; (rerender||renderAll)(); }));
}

function renderL22(){
  const root=$('xRoot'); if(!root) return;
  const X=l22Index();
  if(!X){ root.innerHTML='<p class="note">Debriefing do L22 não carregado (debrief-l22.js).</p>'; return; }
  const rows=GRAIN_L23.filter(r=>inPeriod(r.d)), VL=X.VL;
  /* L23 por canal × temperatura */
  const P23={gq:{sp:0,ld:0},gf:{sp:0,ld:0},mq:{sp:0,ld:0},mf:{sp:0,ld:0}};
  rows.forEach(r=>{ const b=P23[r.p+r.t]; if(b){ b.sp+=r.sp; b.ld+=r.ld; } });
  const fatP=k=>P23[k].ld*(VL[k]||0);
  const T23={sp:0,ld:0,fat:0}; Object.keys(P23).forEach(k=>{ T23.sp+=P23[k].sp; T23.ld+=P23[k].ld; T23.fat+=fatP(k); });
  /* projeção na meta: verba da meta por canal × temperatura, no CPL do período */
  const GM={}; let gmL=0,gmF=0,gmV=0;
  Object.keys(P23).forEach(k=>{ const sp=GOAL.total*(k[0]==='g'?PSHARE.g:PSHARE.m)*(k[1]==='q'?TQ:TF), cpl=dv(P23[k].sp,P23[k].ld);
    const ld=cpl?sp/cpl:0, conv=dv(X.pt[k].v,X.pt[k].ld)??dv(X.pt[k[0]].v,X.pt[k[0]].ld)??0; GM[k]={sp,ld,fat:ld*(VL[k]||0)}; gmL+=ld; gmF+=GM[k].fat; gmV+=ld*conv; });
  const A=X.pt.all, nd=STATE.from&&STATE.to?ndays(STATE.from,STATE.to):null;
  const per=(STATE.from?br5(STATE.from):'início')+' a '+(STATE.to?br5(STATE.to):'hoje');
  const cards=mrow('Debriefing L22 · vendas Prosperus atribuídas ao tráfego pago (Meta c/ imposto)',[
      mcard('Investido L22',brl0(A.inv),'Google '+brl0(X.pt.g.inv)+' · Meta '+brl0(X.pt.m.inv)),
      mcard('Receita L22',brl0(A.fat),intf(A.v)+' vendas · ticket '+brl0(dv(A.fat,A.v))),
      mcard('ROAS L22',FMTT.roas(dv(A.fat,A.inv)),'Google <b>'+FMTT.roas(dv(X.pt.g.fat,X.pt.g.inv))+'</b> · Meta <b>'+FMTT.roas(dv(X.pt.m.fat,X.pt.m.inv))+'</b>','t-front'),
      mcard('Valor do lead L22',brl(VL.all),'receita ÷ '+intf(A.ld)+' leads · CPL L22 '+brl(dv(A.inv,A.ld))),
      mcard('Conversão lead → venda',pct(dv(A.v,A.ld)),'1 venda a cada '+intf(dv(A.ld,A.v))+' leads')])+
    mrow('Projeção do L23 com os números do L22 · período '+per,[
      mcard('Investido L23',brl0(T23.sp),intf(T23.ld)+' leads · CPL '+brl(dv(T23.sp,T23.ld))),
      mcard('Receita projetada',brl0(T23.fat),'leads × valor do lead do L22 (canal × temperatura)'),
      mcard('ROAS projetado',FMTT.roas(dv(T23.fat,T23.sp)),'L22 fechou em '+FMTT.roas(dv(A.fat,A.inv)),dv(T23.fat,T23.sp)>=1.2?'t-front':''),
      mcard('Vendas projetadas',intf(Object.keys(P23).reduce((s,k)=>s+P23[k].ld*(dv(X.pt[k].v,X.pt[k].ld)??dv(X.pt[k[0]].v,X.pt[k[0]].ld)??0),0)),'conversão lead → venda do L22'),
      mcard('CPL de equilíbrio',brl(VL.all),'ROAS 1,0x · p/ 1,2x: CPL até <b>'+brl(VL.all/1.2)+'</b>')])+
    mrow('Se o L23 investir a meta de '+brl0(GOAL.total)+' (80/20 e 70/30) no CPL do período',[
      mcard('Leads na meta',intf(gmL),'verba de cada canal × temperatura ÷ CPL do período'),
      mcard('Receita projetada',brl0(gmF),'leads × valor do lead do L22'),
      mcard('ROAS projetado',FMTT.roas(dv(gmF,GOAL.total)),'sobre '+brl0(GOAL.total),dv(gmF,GOAL.total)>=1.2?'t-front':''),
      mcard('Vendas projetadas',intf(gmV),'L22: '+intf(A.v)+' vendas no tráfego pago')]);
  /* ---- Como trabalhar (leitura automática) ---- */
  const crRows=l22CreativeRows(X,rows);
  const esc5=a=>a.slice(0,5).map(r=>`<b>${esc(r.name)}</b> <span class="muted">(${r.why})</span>`).join(' · ');
  const scale=crRows.filter(r=>r.act==='scale').sort((a,b)=>b.sp23-a.sp23);
  const test=crRows.filter(r=>r.act==='test').sort((a,b)=>b.fat22-a.fat22);
  const cut=crRows.filter(r=>r.act==='cut').sort((a,b)=>b.sp23-a.sp23);
  const ptR=Object.keys(P23).filter(k=>P23[k].ld>=50).map(k=>({k,r:dv(fatP(k),P23[k].sp)})).sort((a,b)=>b.r-a.r);
  const newSp=crRows.filter(r=>r.act==='new').reduce((s,r)=>s+r.sp23,0);
  const tips=[];
  if(ptR.length) tips.push(`<b>Canal × temperatura:</b> melhor projeção em <b>${PTL[ptR[0].k]}</b> (${FMTT.roas(ptR[0].r)}), pior em <b>${PTL[ptR[ptR.length-1].k]}</b> (${FMTT.roas(ptR[ptR.length-1].r)}). CPL de equilíbrio do L22: Google quente ${brl(VL.gq)}, Google frio ${brl(VL.gf)}, Meta quente ${brl(VL.mq)}.`);
  if(scale.length) tips.push(`<b>🚀 Escalar</b> (🏆 no L22 e CPL do L23 dentro do ROAS 1,2x): ${esc5(scale)}`);
  if(test.length) tips.push(`<b>🧪 Testar no L23</b> (🏆 no L22 com 2+ vendas e sem gasto no período): ${esc5(test)}`);
  if(cut.length) tips.push(`<b>✂️ Cortar</b> (foice no L22 e ainda gastando no L23): ${esc5(cut)}`);
  tips.push(`<b>Criativos novos</b> (sem histórico no L22) levam <b>${pct0(dv(newSp,T23.sp))}</b> do investido do período. Nesses, a projeção usa o valor do lead do canal × temperatura.`);
  root.innerHTML=`<p class="note"><b>${esc(DB22.titulo)}</b> · ${esc(DB22.nota)} Fonte: ${esc(DB22.fonte)}. A projeção supõe que o lead do L23 vale o mesmo que o do L22 (receita ÷ leads). Criativo/tipo com poucos leads é puxado para a média do canal × temperatura (${L22K} leads de peso). 🏆 = ROAS acima de ${nf2.format(DB22.trophy)}x · ${SICKLE} foice = ${brl0(DB22.cutMin)}+ investidos e ROAS abaixo de ${nf2.format(DB22.cutRoas)}x. Período do L23 = filtro de datas no topo.</p>
    <div class="macro">${cards}</div>
    <div class="card l22-tips"><h3>Como trabalhar no L23 a partir do L22</h3><ul>${tips.map(t=>'<li>'+t+'</li>').join('')}</ul></div>
    <h2 class="sec-title">Canal × temperatura</h2>
    <div class="panel"><div class="tbl-wrap"><table class="dt" id="xPT"></table></div></div>
    <h2 class="sec-title">Tipo de campanha (canal · temperatura · página)</h2>
    <p class="note" style="margin-top:-4px">Campanhas do L22 e do L23 agrupadas pela página (LPV1, LPV2…). É o mesmo cruzamento da coluna TOP das campanhas no Funil.</p>
    <div class="panel"><div class="tbl-wrap tbl-full"><table class="dt" id="xFam"></table></div></div>
    <h2 class="sec-title">Criativos · L22 × L23 <span class="top-f" id="tf-xCr"></span></h2>
    <p class="note" style="margin-top:-4px">Mesmo criativo = mesmo nome sem "— Cópia", "_L23", ".mp4" e "_hash". Soma todos os canais/campanhas onde rodou. É o mesmo cruzamento da coluna TOP dos anúncios no Funil.</p>
    <div class="panel"><div class="tbl-wrap tbl-full"><table class="dt" id="xCr"></table></div></div>
    <h2 class="sec-title">Conjuntos do L22 (referência) <span class="top-f" id="tf-xSet"></span></h2>
    <p class="note" style="margin-top:-4px">No Meta o conjunto do L22 leva o nome do criativo; "no L23" mostra se esse criativo teve gasto no período.</p>
    <div class="panel"><div class="tbl-wrap tbl-double"><table class="dt" id="xSet"></table></div></div>`;
  /* ---- tabela canal × temperatura ---- */
  const C22=[{key:'inv',label:'Invest. L22',type:'brl0',w:104},{key:'ld',label:'Leads L22',type:'int',w:84},{key:'cpl',label:'CPL L22',type:'brl',w:80},{key:'v',label:'Vendas',type:'int',w:66},
    {key:'conv',label:'Lead→venda',type:'pct',w:84},{key:'fat',label:'Receita L22',type:'brl0',w:108},{key:'roas',label:'ROAS L22',type:'roas',heat:'roas',w:80},{key:'vl',label:'Valor do lead',type:'brl',w:92,tip:'Receita ÷ leads no L22 = CPL de equilíbrio (ROAS 1,0x)'}];
  const C23=[{key:'sp',label:'Invest. L23',type:'brl0',w:104},{key:'ld23',label:'Leads L23',type:'int',w:84},{key:'cpl23',label:'CPL L23',type:'brl',heat:'cpl5',w:80},
    {key:'roasP',label:'ROAS proj.',type:'roas',heat:'roas',w:82,tip:'Valor do lead do L22 ÷ CPL do L23'},{key:'fatP',label:'Receita proj.',type:'brl0',w:108}];
  const c22=b=>({inv:b.inv,ld:b.ld,cpl:dv(b.inv,b.ld),v:b.v,conv:dv(b.v,b.ld),fat:b.fat,roas:dv(b.fat,b.inv),vl:dv(b.fat,b.ld)});
  const ptRows=Object.keys(P23).map(k=>{ const b=X.pt[k], f=fatP(k), vlx=VL[k];
    return {k, cells:Object.assign({dim:PTL[k]+(b.inv?'':' <small class="muted">(sem no L22: usa Meta geral)</small>')},c22(b),{vl:vlx,sp:P23[k].sp,ld23:P23[k].ld,cpl23:dv(P23[k].sp,P23[k].ld),roasP:dv(f,P23[k].sp),fatP:f,eq12:vlx?vlx/1.2:null})}; });
  renderTable({id:'xPT',cols:[{key:'dim',label:'Canal · temperatura',type:'html',w:230}].concat(C22,[{key:'eq12',label:'CPL p/ ROAS 1,2x',type:'brl',w:104,tip:'Valor do lead ÷ 1,2'}],C23),rows:ptRows,
    total:Object.assign({dim:'Total'},c22(A),{sp:T23.sp,ld23:T23.ld,cpl23:dv(T23.sp,T23.ld),roasP:dv(T23.fat,T23.sp),fatP:T23.fat,eq12:VL.all/1.2})});
  /* ---- tipos de campanha ---- */
  const F23={}; rows.forEach(r=>{ const k=r.p+'|'+r.t+'|'+pageOf(nameC(r.c)), b=F23[k]||(F23[k]={sp:0,ld:0,n:new Set()}); b.sp+=r.sp; b.ld+=r.ld; if(r.sp>0||r.ld>0) b.n.add(r.c); });
  const famRows=[...new Set(Object.keys(X.fam).concat(Object.keys(F23)))].map(k=>{ const f=X.fam[k]||nb22(), g=F23[k]||{sp:0,ld:0,n:new Set()}, base=VL[k.slice(0,1)+k.slice(2,3)]||VL.all;
      const vls=(f.fat+L22K*base)/(f.ld+L22K), fp=g.ld*vls, sel=f.inv?l22Sel(f):null;
      return {k, sort:{top:sel?sel.s:1}, cells:Object.assign({top:sel?l22BadgeHtml(sel,l22Line('Total do tipo',f)):'',dim:famLabel(k),nc:(f.camps?f.camps.length:0)+' / '+g.n.size},
        f.inv?c22(f):{},{sp:g.sp,ld23:g.ld,cpl23:dv(g.sp,g.ld),roasP:dv(fp,g.sp),fatP:fp})}; })
    .filter(r=>r.cells.inv||r.cells.sp).sort((a,b)=>(b.cells.sp||0)-(a.cells.sp||0)||(b.cells.inv||0)-(a.cells.inv||0));
  renderTable({id:'xFam',cols:[{key:'top',label:'TOP',type:'html',w:62},{key:'dim',label:'Tipo de campanha',type:'dim',w:250},{key:'nc',label:'Camp. L22 / L23',type:'dim',w:96}].concat(C22,C23),rows:famRows});
  /* ---- criativos ---- */
  const fC=STATE.topF.xCr||'all';
  renderTopF('xCr',[['all','Todos'],['run','Rodando no L23'],['top','🏆 TOP no L22'],['test','🧪 TOP fora do L23'],['cut',SICKLE+' Foice'],['new','Novos (sem L22)']],renderL22);
  const crF=crRows.filter(r=>fC==='all'||(fC==='run'&&r.sp23>0)||(fC==='top'&&r.sel&&r.sel.t==='top')||(fC==='test'&&r.act==='test')||(fC==='cut'&&r.sel&&r.sel.t==='cut')||(fC==='new'&&r.act==='new'));
  const ACT={scale:'<span class="sig go">🚀 Escalar</span>',keep:'<span class="sig keep">✅ Manter</span>',cplhi:'<span class="sig bad">⚠️ CPL alto p/ o histórico</span>',watch:'<span class="sig keep">👀 Observar</span>',
    cut:'<span class="sig bad">✂️ Cortar</span>',test:'<span class="sig go">🧪 Testar no L23</span>',luck:'<span class="sig keep">🎲 1 venda: testar com cautela</span>',noreact:'<span class="sig bad">⛔ Não reativar</span>',new:'<span class="sig keep">🆕 Novo · sem histórico</span>',none:''};
  renderTable({id:'xCr',cols:[{key:'top',label:'TOP',type:'html',w:62},{key:'dim',label:'Criativo',type:'dim',big:true,w:380},{key:'act',label:'Ação',type:'html',w:178},
      {key:'pl22',label:'Canal L22',type:'html',w:84},{key:'inv',label:'Invest. L22',type:'brl0',w:100},{key:'ld',label:'Leads L22',type:'int',w:80},{key:'cpl',label:'CPL L22',type:'brl',w:78},
      {key:'v',label:'Vendas',type:'int',w:62},{key:'roas',label:'ROAS L22',type:'roas',heat:'roas',w:78},{key:'det',label:'L22 por canal · temp.',type:'html',w:210},
      {key:'pl23',label:'Canal L23',type:'html',w:84}].concat(C23),
    rows:crF.map(r=>({k:r.k,tip:{dim:r.names.join(' | ')},sort:{top:r.sel?r.sel.s:1,act:r.ord,pl22:r.pl22t,pl23:r.pl23t,det:r.inv22},
      cells:{top:r.badge,dim:r.name,act:ACT[r.act]||'',pl22:r.pl22,inv:r.inv22||null,ld:r.c?r.c.all.ld:null,cpl:r.c?dv(r.c.all.inv,r.c.all.ld):null,v:r.c?r.c.all.v:null,roas:r.c?dv(r.c.all.fat,r.c.all.inv):null,
        det:r.det,pl23:r.pl23,sp:r.sp23||null,ld23:r.sp23||r.ld23?r.ld23:null,cpl23:dv(r.sp23,r.ld23),roasP:r.roasP,fatP:r.fatP}})).sort((a,b)=>(b.cells.sp||0)-(a.cells.sp||0)||(b.cells.inv||0)-(a.cells.inv||0))});
  /* ---- conjuntos L22 ---- */
  const fS=STATE.topF.xSet||'all';
  renderTopF('xSet',null,renderL22);
  const run=new Set(crRows.filter(r=>r.sp23>0).map(r=>r.k));
  const setRows=X.sets.filter(s=>s.inv>=300||s.v>0).map((s,i)=>{ const sel=l22Sel(s);
      return {k:'s'+i,sel,tip:{dim:s.c+' › '+s.s},sort:{top:sel?sel.s:1,pl:s.p,temp:s.t,l23:s.ck&&run.has(s.ck)?1:0},
        cells:{top:sel?l22BadgeHtml(sel,l22Line(s.p==='g'?'Google':'Meta',s)):'',pl:s.p==='g'?'<span class="pb g">Google</span>':'<span class="pb m">Meta</span>',temp:tempBadge(s.t),
          camp:s.c,dim:s.s,inv:s.inv,ld:s.ld,cpl:dv(s.inv,s.ld),v:s.v,roas:dv(s.fat,s.inv),vl:dv(s.fat,s.ld),
          l23:s.ck?(run.has(s.ck)?'<span class="sig go">no L23</span>':'<span class="muted">fora</span>'):''}}; })
    .filter(r=>fS==='all'||(r.sel&&r.sel.t===fS)).sort((a,b)=>b.cells.fat-a.cells.fat||b.cells.inv-a.cells.inv);
  renderTable({id:'xSet',cols:[{key:'top',label:'TOP',type:'html',w:62},{key:'pl',label:'Canal',type:'html',w:76},{key:'temp',label:'Público',type:'html',w:76},{key:'camp',label:'Campanha L22',type:'dim',w:300},
    {key:'dim',label:'Conjunto L22',type:'dim',w:330},{key:'l23',label:'Criativo no L23',type:'html',w:96},{key:'inv',label:'Invest. L22',type:'brl0',w:100},{key:'ld',label:'Leads',type:'int',w:72},{key:'cpl',label:'CPL',type:'brl',w:74},
    {key:'v',label:'Vendas',type:'int',w:62},{key:'roas',label:'ROAS',type:'roas',heat:'roas',w:74},{key:'vl',label:'Valor do lead',type:'brl',w:92}],rows:setRows});
}
/* linhas da tabela de criativos (L22 ∪ L23 no período) + ação sugerida */
function l22CreativeRows(X,rows){
  const L={}; rows.forEach(r=>{ const nm=nameA(r.a), k=ckey(nm); if(!k) return; const o=L[k]||(L[k]={sp:0,ld:0,pg:0,pm:0,names:new Set(),pt:{}});
    o.sp+=r.sp; o.ld+=r.ld; if(r.sp>0||r.ld>0){ o[r.p==='g'?'pg':'pm']=1; o.names.add(nm); } const b=o.pt[r.p+r.t]||(o.pt[r.p+r.t]={sp:0,ld:0}); b.sp+=r.sp; b.ld+=r.ld; });
  const keys=new Set(Object.keys(X.cr).filter(k=>X.cr[k].all.inv>=300||X.cr[k].all.v>0).concat(Object.keys(L).filter(k=>L[k].sp>0)));
  const pb=(g,m)=>(g?'<span class="pb g">G</span>':'')+(m?'<span class="pb m">M</span>':'');
  return [...keys].map(k=>{ const c=X.cr[k]||null, l=L[k]||{sp:0,ld:0,pg:0,pm:0,names:new Set(),pt:{}};
    const sel=c?l22Sel(c.all):null;
    /* projeção: valor do lead do criativo no L22, suavizado pela média do canal × temperatura onde roda no L23 */
    let baseF=0; Object.entries(l.pt).forEach(([pt,b])=>baseF+=b.ld*(X.VL[pt]||X.VL.all)); const baseVL=l.ld?baseF/l.ld:X.VL.all;
    const vlc=c?(c.all.fat+L22K*baseVL)/(c.all.ld+L22K):baseVL, fatP=l.ld*vlc, roasP=dv(fatP,l.sp);
    let act='none';
    if(l.sp>0){ if(!c) act='new'; else if(sel.t==='cut') act='cut'; else if(sel.t==='top') act=roasP>=1.2?'scale':roasP>=0.8?'keep':'cplhi'; else act=roasP>=1.2?'keep':'watch'; }
    else if(c){ if(sel.t==='top') act=c.all.v>=2?'test':'luck'; else if(sel.t==='cut') act='noreact'; }
    const ORD={scale:9,test:8,keep:7,luck:6,watch:5,new:4,cplhi:3,cut:2,noreact:1,none:0};
    const det=c?Object.entries(c.pt).filter(([,b])=>b.inv>=100).sort((a,b)=>b[1].inv-a[1].inv).map(([pt,b])=>`${pt[0]==='g'?'G':'M'}${pt[1]==='q'?'🔥':'❄️'} ${FMTT.roas(dv(b.fat,b.inv))}`).join(' · '):'';
    const why=act==='scale'||act==='keep'?'L22 '+FMTT.roas(dv(c.all.fat,c.all.inv))+' · proj. '+FMTT.roas(roasP):act==='test'?FMTT.roas(dv(c.all.fat,c.all.inv))+' · '+intf(c.all.v)+' vendas':act==='cut'?'L22 '+FMTT.roas(dv(c.all.fat,c.all.inv))+' · '+brl0(l.sp)+' no L23':'';
    return {k,c,sel,act,ord:ORD[act],why,name:c?c.name:[...l.names][0]||k,names:[...l.names],badge:sel?l22BadgeHtml(sel,'Criativo '+c.name+' · '+l22Line('Total L22',c.all)):'',
      inv22:c?c.all.inv:0,fat22:c?c.all.fat:0,sp23:l.sp,ld23:l.ld,roasP:l.sp?roasP:null,fatP:l.ld?fatP:null,det,
      pl22:c?pb(c.g.inv>0,c.m.inv>0):'',pl22t:c?(c.g.inv>0?'g':'')+(c.m.inv>0?'m':''):'',pl23:pb(l.pg,l.pm),pl23t:(l.pg?'g':'')+(l.pm?'m':'')};
  });
}


/* ---------------- API p/ a Central de KPIs (kpi.js, 28/12) ---------------- */
/* meta de investimento dinâmica por dia num intervalo (mesma conta do topo do Funil): soma das metas diárias de f a t */
function goalRange(f,t){
  const start=DM_L23[0], R={}; Object.keys(GP_LV).forEach(k=>R[k]=0); if(!start) return R;
  const cum={gq:0,gf:0,mq:0,mf:0};
  for(let d=start; d<=t&&d<=TODAY_REAL; d=addDays(d,1)){
    const sp=GP_SPD[d]||{gq:0,gf:0,mq:0,mf:0};
    if(d>=f){ const left=d<=GOAL.date?ndays(d,GOAL.date):0;
      Object.entries(GP_LV).forEach(([k,bs])=>{ const done=bs.reduce((s,b)=>s+cum[b],0); R[k]+=left?Math.max(0,GOAL.total*gpShare(k)-done)/left:0; }); }
    Object.keys(cum).forEach(b=>cum[b]+=sp[b]);
  }
  const m=mf(); return {g:R.g, m:R.m*m, all:R.g+R.m*m};
}
/* células de local do lead (build: UF pelo DDD / país pelo DDI) já com índices de campanha/anúncio do grain */
let GEO_CELLS=null;
function geoCells(){
  if(GEO_CELLS) return GEO_CELLS;
  const G=D.geoLoc||{}, nm=arr(G.names); GEO_CELLS=[];
  arr(G.rows).forEach(s=>{ const p=String(s).split('|'); if(p.length<6) return;
    const o={d:p[0],p:p[1],loc:p[4],n:+p[5]||0,c:-1,a:-1};
    if(p[1]!=='o'){ const cn=nm[+p[2]], an=nm[+p[3]]; o.c=IX.c.has(cn)?IX.c.get(cn):-1; o.a=IX.a.has(an)?IX.a.get(an):-1; }
    GEO_CELLS.push(o); });
  return GEO_CELLS;
}
window.L23_API={
  get TODAY(){return TODAY_REAL;}, get DMIN(){return DM_L23[0];}, get tax(){return STATE.tax;},
  D, SIP, GRAIN:GRAIN_L23, GOAL, TAX, newB, add, derive, aggBy, mf, addDays, ndays, brdate, br5, nameC, nameS, nameA,
  goalRange, geoCells, topBadge:(dim,name,a)=>topBadgeL23(dim,name,a), l22:()=>l22Index(), ckey, tOfName, L22K, DB22,
  fmt:{brl,brl0,pct,pct1,intf,nf2,esc}
};

/* ---------------- navegação ---------------- */
const PAGES={funil:'Funil & Otimização',verba:'Metas de Verba',leads:'Leads & Metas',qualidade:'Qualidade & Perfil',paginas:'Visão das Páginas',grupos:'Pesquisa & Grupos',cbn:'Carboon · CBN & GPN (captação)',l22:'Cruzamento c/ Debriefing L22',kpi:'Central de KPIs'};
const PAGE_PLAT={funil:1,qualidade:1,paginas:1,cbn:1}, PAGE_TEMP={funil:1,qualidade:1,cbn:1};
const RENDER={kpi:()=>{ if(window.KPI_RENDER) window.KPI_RENDER($('kpiRoot')); },l22:renderL22,cbn:renderCbn,funil:renderFunil,verba:renderVerba,leads:renderLeads,qualidade:renderQual,paginas:renderPages,grupos:renderGrupos};
function setPage(p,noRender){
  if(!PAGES[p]) p='funil';
  const wasCbn=STATE.page==='cbn', isCbn=p==='cbn';
  STATE.page=p;
  if(wasCbn!==isCbn){
    GRAIN=isCbn?GRAIN_CBN:GRAIN_L23; [DMIN,DMAX]=isCbn?[DM_CBN[0]||DM_L23[0],DM_CBN[1]||DM_L23[1]]:DM_L23;
    STATE.selC.clear(); STATE.selA.clear(); STATE.selAd.clear(); STATE.selDays.clear();
    if(STATE.preset==='todo'||!STATE.from) applyPreset('todo');
  }
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.toggle('active',n.dataset.page===p));
  document.querySelectorAll('.page').forEach(pg=>pg.classList.toggle('active',pg.id==='page-'+p));
  $('ptitle').textContent=PAGES[p];
  document.body.classList.toggle('no-plat',!PAGE_PLAT[p]); document.body.classList.toggle('no-temp',!PAGE_TEMP[p]);
  document.body.classList.toggle('no-period',p==='verba');
  document.body.classList.toggle('pg-kpi',p==='kpi'); if(p!=='kpi'&&window.KPI_STOP) window.KPI_STOP();
  $('navToggle').checked=false;
  if(location.hash.slice(1)!==p) history.replaceState(null,'','#'+p);
  syncDateInputs();
  if(!noRender){ renderAll(); window.scrollTo(0,0); }
}
const QUICK=[['hoje','Hoje'],['ontem','Ontem'],['3d','3 dias'],['7d','7 dias'],['14d','14 dias'],['todo','Tudo']];
function renderQuick(){
  document.querySelectorAll('.quick-range').forEach(el=>{
    el.innerHTML='<span class="qr-l">Período:</span>'+QUICK.map(q=>`<button class="chip ${STATE.preset===q[0]&&!STATE.selDays.size?'active':''}" data-q="${q[0]}">${q[1]}</button>`).join('');
    el.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{ applyPreset(b.dataset.q); renderAll(); }));
  });
}
/* barra de rolagem horizontal FIXA no rodapé da tela p/ tabelas altas (.tbl-full), enquanto a tabela estiver à vista */
const FS={bar:null,inner:null,wrap:null,lock:false};
function floatScrollInit(){
  if(FS.bar) return;
  FS.bar=document.createElement('div'); FS.bar.className='float-scroll'; FS.bar.hidden=true;
  FS.inner=document.createElement('div'); FS.bar.appendChild(FS.inner); document.body.appendChild(FS.bar);
  FS.bar.addEventListener('scroll',()=>{ if(FS.lock){ FS.lock=false; return; } if(FS.wrap){ FS.lock=true; FS.wrap.scrollLeft=FS.bar.scrollLeft; } });
  const upd=()=>floatScrollUpdate();
  window.addEventListener('scroll',upd,{passive:true}); window.addEventListener('resize',upd);
}
function floatScrollUpdate(){
  if(!FS.bar) return; const vh=window.innerHeight; let pick=null;
  document.querySelectorAll('.page.active .tbl-full').forEach(w=>{
    if(!w.dataset.fs){ w.dataset.fs='1'; w.addEventListener('scroll',()=>{ if(FS.wrap===w){ if(FS.lock){ FS.lock=false; return; } FS.lock=true; FS.bar.scrollLeft=w.scrollLeft; } }); }
    if(pick||w.scrollWidth<=w.clientWidth+2) return;
    const r=w.getBoundingClientRect(); if(r.top<vh-40&&r.bottom>vh) pick=w;   /* topo visível e fim da tabela abaixo da tela */
  });
  FS.wrap=pick;
  if(!pick){ FS.bar.hidden=true; return; }
  const r=pick.getBoundingClientRect();
  FS.bar.hidden=false; FS.bar.style.left=r.left+'px'; FS.bar.style.width=r.width+'px';
  FS.inner.style.width=pick.scrollWidth+'px'; if(Math.abs(FS.bar.scrollLeft-pick.scrollLeft)>1){ FS.lock=true; FS.bar.scrollLeft=pick.scrollLeft; }
}
function renderAll(){
  floatScrollInit();
  renderQuick();
  renderFilterBar();
  try{ RENDER[STATE.page](); setTimeout(floatScrollUpdate,50); }
  catch(e){ console.error(e); const pg=$('page-'+STATE.page); if(pg) pg.insertAdjacentHTML('afterbegin','<div class="banner-info err">Erro ao montar esta aba: '+esc(e.message)+'</div>'); }
}

/* ---------------- tema ---------------- */
function applyTheme(){ if(localStorage.getItem('dm_theme')==='light') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme','dark'); }
applyTheme();
$('themeBtn').addEventListener('click',()=>{ const dark=document.documentElement.getAttribute('data-theme')==='dark';
  localStorage.setItem('dm_theme',dark?'light':'dark'); applyTheme(); renderAll(); });

/* ---------------- eventos ---------------- */
document.querySelectorAll('.nav-item').forEach(n=>n.addEventListener('click',()=>setPage(n.dataset.page)));
$('taxToggle').addEventListener('click',function(){ STATE.tax=!STATE.tax; this.classList.toggle('on',STATE.tax); renderAll(); });
$('periodBtn').addEventListener('click',e=>{ e.stopPropagation(); ppIsOpen()?ppClose():ppOpen(); });
$('ppApply').addEventListener('click',ppApply);
$('ppCancel').addEventListener('click',ppClose);
$('periodPop').addEventListener('click',e=>e.stopPropagation());
document.addEventListener('click',()=>{ if(ppIsOpen()) ppClose(); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&ppIsOpen()) ppClose(); });
$('clearBtn').addEventListener('click',()=>{ STATE.selC.clear(); STATE.selA.clear(); STATE.selAd.clear(); STATE.selDays.clear(); STATE.pgSel=null;
  STATE.plat='all'; STATE.temp='all'; renderSwitches(); applyPreset('todo'); renderAll(); });
$('refreshBtn').addEventListener('click',function(){ this.classList.add('loading'); location.replace(location.pathname+'?t='+Date.now()+location.hash); });
window.addEventListener('hashchange',()=>{ const h=location.hash.slice(1); if(PAGES[h]&&h!==STATE.page) setPage(h); });

/* ---------------- boot ---------------- */
const upd=$('updated'); if(upd) upd.innerHTML='Última atualização:<br>'+esc(SIP.generatedAtBR||'-')+' (BRT)';
const bf=$('buildFoot'); if(bf) bf.innerHTML='atualizado '+esc(SIP.generatedAtBR||'-')+'<br>dados de '+brdate(DMIN)+' a '+brdate(DMAX);
const rb=$('refreshBtn'); if(rb) rb.title='Última atualização: '+(SIP.generatedAtBR||'-')+' (BRT)';
if(!GRAIN.length){ const pc=document.querySelector('.page-content'); if(pc) pc.insertAdjacentHTML('afterbegin','<div class="banner-info err">Sem dados ainda: o data.js não carregou ou o build ainda não rodou.</div>'); }
renderSwitches();
applyPreset('todo');
const h0=location.hash.slice(1);
setPage(PAGES[h0]?h0:'funil');
})();
