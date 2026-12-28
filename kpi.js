/* Central de KPIs do SIP-L23 (28/12, réplica da aba do webinar): globo girando com a origem dos leads + quadros de KPI.
   Usa window.L23_API (l23.js), window.GLOBE_DOTS (globe-dots.js) e SIP.data.l23.geoLoc (build: UF pelo DDD / país pelo DDI).
   Não usa o filtro de datas do topo: o período é escolhido nos botões (globo e tabela) e vale para todos os quadros. */
(function(){
'use strict';
const A=()=>window.L23_API;
/* meta de CPL: adaptável para o L23 fechar com CPL geral de R$ 5 (meta de verba ÷ R$ 5 = leads necessários) */
const CPL_GOAL=5, CPL_SCALE=10;
const ok=v=>v!=null&&isFinite(v);
let F=null;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- locais ---------- */
const UF={SP:['São Paulo',-46.63,-23.55],RJ:['Rio de Janeiro',-43.2,-22.9],MG:['Minas Gerais',-43.94,-19.92],ES:['Espírito Santo',-40.31,-20.32],
  PR:['Paraná',-49.27,-25.43],SC:['Santa Catarina',-48.55,-27.6],RS:['Rio Grande do Sul',-51.23,-30.03],DF:['Distrito Federal',-47.88,-15.79],
  GO:['Goiás',-49.25,-16.68],MT:['Mato Grosso',-56.1,-15.6],MS:['Mato Grosso do Sul',-54.62,-20.45],BA:['Bahia',-38.5,-12.97],SE:['Sergipe',-37.07,-10.91],
  AL:['Alagoas',-35.73,-9.67],PE:['Pernambuco',-34.88,-8.05],PB:['Paraíba',-34.86,-7.12],RN:['Rio Grande do Norte',-35.21,-5.79],CE:['Ceará',-38.54,-3.72],
  PI:['Piauí',-42.8,-5.09],MA:['Maranhão',-44.3,-2.53],PA:['Pará',-48.5,-1.46],AP:['Amapá',-51.07,0.03],AM:['Amazonas',-60.02,-3.12],RR:['Roraima',-60.67,2.82],
  AC:['Acre',-67.81,-9.97],RO:['Rondônia',-63.9,-8.76],TO:['Tocantins',-48.33,-10.18]};
const CC={PT:['Portugal',-9.14,38.72],IE:['Irlanda',-6.26,53.35],PY:['Paraguai',-57.6,-25.3],UY:['Uruguai',-56.16,-34.9],BO:['Bolívia',-68.15,-16.5],
  AO:['Angola',13.23,-8.84],MZ:['Moçambique',32.57,-25.97],US:['Estados Unidos',-81.4,28.5],GB:['Reino Unido',-0.13,51.5],ES:['Espanha',-3.7,40.4],
  DE:['Alemanha',13.4,52.5],FR:['França',2.35,48.86],IT:['Itália',12.5,41.9],CH:['Suíça',7.45,46.95],NL:['Holanda',4.9,52.37],BE:['Bélgica',4.35,50.85],
  JP:['Japão',139.7,35.7],AU:['Austrália',151.2,-33.87],AR:['Argentina',-58.4,-34.6],CL:['Chile',-70.65,-33.45],CO:['Colômbia',-74.07,4.71],
  PE:['Peru',-77.04,-12.05],MX:['México',-99.13,19.43],NO:['Noruega',10.75,59.91],SE:['Suécia',18.07,59.33],DK:['Dinamarca',12.57,55.68],
  AE:['Emirados Árabes',55.27,25.2],IL:['Israel',34.78,32.08]};
function locInfo(loc){ if(loc[0]==='@'){ const c=CC[loc.slice(1)]; return c?{name:c[0],lon:c[1],lat:c[2],br:false}:null; } const u=UF[loc]; return u?{name:u[0],lon:u[1],lat:u[2],br:true}:null; }

/* ---------- períodos ---------- */
const S={per:'hoje', open:null};
function periods(){
  const a=A(), T=a.TODAY;
  return {hoje:{l:'Hoje',f:T,t:T}, ontem:{l:'Ontem',f:a.addDays(T,-1),t:a.addDays(T,-1)}, '3d':{l:'Últimos 3 dias',s:'3 dias',f:a.addDays(T,-2),t:T},
    '7d':{l:'Últimos 7 dias',s:'7 dias',f:a.addDays(T,-6),t:T}, '14d':{l:'Últimos 14 dias',s:'14 dias',f:a.addDays(T,-13),t:T}, geral:{l:'Geral',f:a.DMIN,t:T}};
}
const PER_ORDER=['hoje','ontem','3d','7d','14d','geral'];
function rowsIn(f,t){ return A().GRAIN.filter(r=>r.d&&r.d>=f&&r.d<=t); }
const SUMC={};
function sumP(f,t){ const k=f+'|'+t+'|'+A().tax; if(SUMC[k]) return SUMC[k]; const a=A(), x=a.newB(); rowsIn(f,t).forEach(r=>a.add(x,r)); return SUMC[k]=a.derive(x); }

/* fração do dia já passada (hora da última atualização, em Brasília) */
function dayFrac(){
  const a=A(), g=a.SIP.generatedAt; if(!g) return 1;
  const br=new Date(new Date(g).getTime()-3*3600e3), ds=br.toISOString().slice(0,10);
  if(ds!==a.TODAY) return 1;
  return Math.min(1,Math.max(0.02,(br.getUTCHours()*60+br.getUTCMinutes())/1440));
}

/* ---------- meta de CPL adaptável ----------
   Para o L23 fechar com CPL geral de R$ 5 é preciso meta de verba ÷ R$ 5 leads. No dia d:
   CPL necessário = (meta de verba − investido até d−1) ÷ (leads necessários − leads até d−1). Período = CPL necessário no 1º dia dele. */
function cplNeed(d){
  const a=A(), m=a.mf(); let sp=0, ld=0;
  a.GRAIN.forEach(r=>{ if(r.d<d){ sp+=r.p==='m'?r.sp*m:r.sp; ld+=r.ld; } });
  const goalSp=a.GOAL.total*(0.8+0.2*m), needLd=a.GOAL.total/CPL_GOAL-ld, rem=goalSp-sp;
  if(needLd<=0) return {v:null,done:true,sp,ld};
  return {v:rem>0?rem/needLd:0,sp,ld,needLd,rem};
}
const NEEDC={};
function cplMeta(pk){ const P=periods()[pk]; if(pk==='geral') return {v:CPL_GOAL,fixed:true}; const k=P.f+'|'+A().tax; return NEEDC[k]||(NEEDC[k]=cplNeed(P.f)); }
function cplCls(v,meta){ return !ok(v)?'':(ok(meta)&&v<=meta)?'k-good':v<=CPL_GOAL?'k-warn':'k-bad'; }
const tCls=v=>!ok(v)?'':v<=CPL_GOAL?'k-good':v<=6?'k-warn':'k-bad';   /* tabelas: régua do L23 (≤ R$ 5 bom) */
function gapTxt(v,meta,long){
  if(!ok(v)) return long?'sem leads no período':'-';
  if(!ok(meta.v)) return long?'meta de leads já batida':'✓';
  const g=v-meta.v;
  if(g<=0) return long?`<b class="k-good">${F.brl(-g)} abaixo</b> da meta de ${F.brl(meta.v)} ✓`:'✓ '+F.brl(-g)+' abaixo';
  return long?`<b class="k-bad">${F.brl(g)} acima</b> da meta de ${F.brl(meta.v)} (${F.pct1(g/meta.v)} a mais)`:'▲ '+F.brl(g)+' acima';
}
function paceTxt(r){ return !ok(r)?['','—']:r>1.1?['k-bad','acima do ritmo']:r>=0.9?['k-good','no ritmo']:['k-warn','abaixo do ritmo']; }

/* ---------- meta de investimento ---------- */
const INVC={};
function invState(pk){
  const a=A(), P=periods()[pk], k=pk+'|'+a.tax; if(INVC[k]) return INVC[k];
  const s=sumP(P.f,P.t), T=a.TODAY, fr=dayFrac();
  let goal, expect, top, label='';
  if(pk==='geral'){   /* meta total do L23: barra até a meta inteira, marcador = ritmo linear até agora */
    top=goal=a.GOAL.total*(0.8+0.2*a.mf()); const tot=a.ndays(a.DMIN,a.GOAL.date), el=Math.min(tot,a.ndays(a.DMIN,T)-1+fr);
    expect=goal*el/tot; label=' do L23';
  } else {
    goal=a.goalRange(P.f,P.t).all; expect=goal;
    if(P.t>=T&&P.f<=T){ const gt=a.goalRange(T,T).all; expect=goal-gt+gt*fr; }
    top=goal;
  }
  return INVC[k]={P,real:s.gasto,goal,expect,top,label,s};
}
function panel(cls,title,badge,body){ return `<section class="kq ${cls||''}"><i class="kq-bar"></i><i class="kq-hatch"></i><div class="kq-t">${title}${badge?` <span class="kq-badge">${badge}</span>`:''}</div>${body}</section>`; }

/* ---------- valor do lead do L22 (projeção) ---------- */
let VLC={};
function vlFor(adName,p,t){
  const a=A(), X=a.l22(); if(!X) return null; const k=adName+'|'+p+t; if(k in VLC) return VLC[k];
  const base=X.VL[p+t]||X.VL[p]||X.VL.all, c=X.cr[a.ckey(adName)];
  return VLC[k]=c?(c.all.fat+a.L22K*base)/(c.all.ld+a.L22K):base;
}
function projP(f,t){ let fat=0, sp=0; const a=A(), m=a.mf();
  rowsIn(f,t).forEach(r=>{ sp+=r.p==='m'?r.sp*m:r.sp; if(r.ld){ const v=vlFor(a.nameA(r.a),r.p,r.t); if(v) fat+=r.ld*v; } });
  return sp?fat/sp:null; }

/* ---------- quadros ---------- */
function cardCPL(){
  const P=periods(), cur=P[S.per], s=sumP(cur.f,cur.t), meta=cplMeta(S.per), rp=projP(cur.f,cur.t);
  const rows=PER_ORDER.filter(k=>k!==S.per).map(k=>{ const x=sumP(P[k].f,P[k].t); return `<div class="kr"><span>${P[k].l}</span><b class="${cplCls(x.cpl,cplMeta(k).v)}">${F.brl(x.cpl)}</b></div>`; }).join('');
  const nd=cplMeta('hoje');
  return panel('','CPL',ok(nd.v)?'meta adaptável '+F.brl(nd.v):'meta R$ 5 no geral',`
    <div class="kbig ${cplCls(s.cpl,meta.v)}">${F.brl(s.cpl)}<small>${esc(cur.l)}</small></div>
    <div class="ksub">${gapTxt(s.cpl,meta,true)} · ${F.intf(s.ld)} leads</div>
    <div class="ksub kadapt">🎯 Meta adaptável: para o L23 fechar com <b>CPL geral de ${F.brl(CPL_GOAL)}</b>, o CPL de hoje até ${A().brdate(A().GOAL.date)} precisa ser
      <b class="k-warn">${ok(nd.v)?F.brl(nd.v):'qualquer'}</b>${ok(nd.v)?` (faltam ${F.intf(nd.needLd)} leads com ${F.brl0(nd.rem)} de verba). Ela se ajusta todo dia.`:'.'}
      ${ok(rp)?`<br>ROAS projetado do período (valor do lead do L22): <b class="${rp>=1.2?'k-good':rp>=0.8?'k-warn':'k-bad'}">${F.nf2.format(rp)}x</b>`:''}</div>
    <div class="krows">${rows}</div>`);
}
function cardInv(){
  const st=invState(S.per), P=periods();
  const fill=st.top?st.real/st.top:null, mark=st.top?st.expect/st.top:null, pace=st.expect?st.real/st.expect:null, [pc,pt]=paceTxt(pace);
  const falta=st.top-st.real;
  const bar=st.top?`<div class="kbarw"><div class="kbar"><i style="width:${Math.min(100,(fill||0)*100).toFixed(1)}%"></i><em style="left:${Math.min(100,(mark||0)*100).toFixed(1)}%" title="onde deveria estar agora"></em></div>
      <div class="kbar-l"><span>investido <b>${F.brl0(st.real)}</b> (${F.pct1(fill)})</span><span>${falta>=0?`falta <b>${F.brl0(falta)}</b>`:`passou <b class="k-bad">${F.brl0(-falta)}</b>`}</span><span>meta <b>${F.brl0(st.top)}</b>${st.label}</span></div>
      <div class="kpace ${pc}">● ${pt}${ok(pace)?` · ${F.pct1(pace)} do esperado até agora (${F.brl0(st.expect)})`:''}</div></div>`:'<div class="ksub">sem meta de investimento neste período</div>';
  const rows=PER_ORDER.filter(k=>k!==S.per).map(k=>`<div class="kr"><span>${P[k].l}</span><b>${F.brl(sumP(P[k].f,P[k].t).gasto)}</b></div>`).join('');
  return panel('','Valor investido',A().tax?'c/ imposto':'sem imposto',`
    <div class="kbig">${F.brl(st.real)}<small>${esc(st.P.l)}</small></div>${bar}<div class="krows">${rows}</div>`);
}
function cardMetaCPL(){
  const P=periods(), cur=P[S.per], s=sumP(cur.f,cur.t), meta=cplMeta(S.per), g=ok(s.cpl)&&ok(meta.v)?s.cpl-meta.v:null;
  const pos=v=>Math.min(100,v/CPL_SCALE*100).toFixed(1);
  const line=k=>{ const x=sumP(P[k].f,P[k].t), v=x.cpl, mt=cplMeta(k), w=ok(v)?Math.min(100,v/CPL_SCALE*100):0, c=cplCls(v,mt.v);
    return `<div class="km ${k===S.per?'on':''}"><span class="km-l">${P[k].l}</span><span class="km-b"><i class="${c}" style="width:${w.toFixed(1)}%"></i>${ok(mt.v)?`<em style="left:${pos(mt.v)}%" title="meta ${F.brl(mt.v)}"></em>`:''}<b class="km-5" style="left:${pos(CPL_GOAL)}%" title="R$ 5"></b></span>
      <span class="km-v ${c}">${F.brl(v)}<small>meta ${ok(mt.v)?F.brl(mt.v):'-'}</small></span><span class="km-x ${c}">${gapTxt(v,mt,false)}</span></div>`; };
  return panel('','Meta de CPL',S.per==='geral'?'R$ 5 no geral':'adaptável p/ R$ 5 no geral',`
    <div class="kbig ${cplCls(s.cpl,meta.v)}">${g==null?'-':(g>0?'+':'−')+F.brl(Math.abs(g))}<small>${g==null?esc(cur.l):(g>0?'acima':'abaixo')+' da meta de '+F.brl(meta.v)+' · '+esc(cur.l)}</small></div>
    <div class="ksub">traço amarelo = meta do período (CPL necessário no começo dele para fechar o L23 em ${F.brl(CPL_GOAL)}; no Geral é ${F.brl(CPL_GOAL)}) · traço branco = ${F.brl(CPL_GOAL)} · verde na meta, amarelo até ${F.brl(CPL_GOAL)}, vermelho acima de ${F.brl(CPL_GOAL)}</div>
    <div class="kms">${PER_ORDER.map(line).join('')}</div>`);
}
function cardMetaInv(){
  const P=periods(), st=invState(S.per), r=st.top?st.real/st.top:null;
  const line=k=>{ const x=invState(k), base=x.expect||x.goal, q=base?x.real/base:null, [c,t]=paceTxt(q);
    return `<div class="km ${k===S.per?'on':''}"><span class="km-l">${P[k].l}</span><span class="km-b"><i class="${c}" style="width:${Math.min(100,(q||0)/1.5*100).toFixed(1)}%"></i><em style="left:${(100/1.5).toFixed(1)}%"></em></span>
      <span class="km-v">${F.brl0(x.real)} <small>de ${F.brl0(x.top)}</small></span><span class="km-x ${c}">${base?t:'sem meta'}</span></div>`; };
  const [pc,pt]=paceTxt(st.expect?st.real/st.expect:null);
  return panel('','Meta de investimento',S.per==='geral'?A().brdate(A().GOAL.date):'meta do dia (replaneja sozinha)',`
    <div class="kbig ${pc}">${F.pct1(r)}<small>da meta${st.label} · ${esc(st.P.l)}</small></div>
    <div class="ksub">${st.top?`${F.brl0(st.real)} de ${F.brl0(st.top)} · <b class="${pc}">${pt}</b>`:'sem meta de investimento neste período'} · meta do dia = (meta de cada canal − já investido) ÷ dias até ${A().brdate(A().GOAL.date)}; o traço é onde deveria estar agora</div>
    <div class="kms">${PER_ORDER.map(line).join('')}</div>`);
}

/* ---------- melhores campanhas / criativos (por CPL) ---------- */
/* ROAS do criativo no L22: no(s) mesmo(s) canal(is) em que roda no L23 (igual ao selo TOP); se no L22 rodou só no outro canal, usa o total */
function debAd(name,x){ const a=A(), X=a.l22(); if(!X) return null; const c=X.cr[a.ckey(name)]; if(!c) return null;
  const parts=[]; if(x&&x.pg&&c.g.inv) parts.push(c.g); if(x&&x.pm&&c.m.inv) parts.push(c.m); if(!parts.length) parts.push(c.all);
  const t=parts.reduce((o,b)=>{ o.fat+=b.fat; o.inv+=b.inv; o.v+=b.v; return o; },{fat:0,inv:0,v:0});
  return t.inv?{roas:t.fat/t.inv,fat:t.fat,inv:t.inv,v:t.v}:null; }
function bestTables(){
  const a=A(), P=periods()[S.per], rows=rowsIn(P.f,P.t), G=periods().geral;
  const short=S.per==='hoje'||S.per==='ontem', minC=short?10:30, minA=short?5:15;
  const camp=a.aggBy(rows,'c'), ent=Object.entries(camp).map(([k,x])=>({k:+k,x,d:a.derive(x)})).filter(e=>e.d.ld>=minC&&e.d.gasto>0).sort((p,q)=>p.d.cpl-q.d.cpl).slice(0,6);
  const badge=(dim,name,x)=>{ const b=a.topBadge(dim,name,x); return b?b.html:''; };
  let left='';
  ent.forEach(e=>{ const cn=a.nameC(e.k);
    left+=`<tr class="lv0"><td class="kt-top">${badge('C',cn,e.x)}</td><td class="kt-n"><em>Campanha</em>${esc(cn)}</td><td>${F.brl0(e.d.gasto)}</td><td>${F.intf(e.d.ld)}</td><td class="${tCls(e.d.cpl)}">${F.brl(e.d.cpl)}</td></tr>`;
    const rc=rows.filter(r=>r.c===e.k), sets=Object.entries(a.aggBy(rc,'s')).map(([k,x])=>({k:+k,x,d:a.derive(x)})).filter(s=>s.d.ld>=Math.max(3,minA/2)&&s.d.gasto>0).sort((p,q)=>p.d.cpl-q.d.cpl).slice(0,2);
    sets.forEach(s=>{ left+=`<tr class="lv1"><td></td><td class="kt-n"><em>Conjunto</em>${esc(a.nameS(s.k))}</td><td>${F.brl0(s.d.gasto)}</td><td>${F.intf(s.d.ld)}</td><td class="${tCls(s.d.cpl)}">${F.brl(s.d.cpl)}</td></tr>`;
      const ads=Object.entries(a.aggBy(rc.filter(r=>r.s===s.k),'a')).map(([k,x])=>({k:+k,x,d:a.derive(x)})).filter(z=>z.d.ld>=2&&z.d.gasto>0).sort((p,q)=>p.d.cpl-q.d.cpl).slice(0,1);
      ads.forEach(z=>{ const an=a.nameA(z.k); left+=`<tr class="lv2"><td class="kt-top">${badge('D',an,z.x)}</td><td class="kt-n"><em>Criativo</em>${esc(an)}</td><td>${F.brl0(z.d.gasto)}</td><td>${F.intf(z.d.ld)}</td><td class="${tCls(z.d.cpl)}">${F.brl(z.d.cpl)}</td></tr>`; }); }); });
  /* criativos isolados */
  const allA=a.aggBy(rowsIn(G.f,G.t),'a');
  const ads=Object.entries(a.aggBy(rows,'a')).map(([k,x])=>({k:+k,x,d:a.derive(x)})).filter(e=>e.d.ld>=minA&&e.d.gasto>0&&!/^\(sem/.test(a.nameA(e.k))).sort((p,q)=>p.d.cpl-q.d.cpl).slice(0,10);
  let right='';
  ads.forEach(e=>{ const an=a.nameA(e.k), b=a.topBadge('D',an,e.x);
    const byC=Object.entries(a.aggBy(rows.filter(r=>r.a===e.k),'c')).map(([k,x])=>({k:+k,d:a.derive(x)})).filter(c=>c.d.ld>=2).sort((p,q)=>p.d.cpl-q.d.cpl);
    const bc=byC[0], wa=allA[String(e.k)]?a.derive(allA[String(e.k)]):null;
    const dr=debAd(an,e.x), rc=!dr?'':dr.roas>1.2?'k-good':dr.roas<0.8?'k-bad':'k-warn';
    right+=`<tr><td class="kt-top">${b?b.html:''}</td><td class="kt-n">${esc(an)}${bc?`<small>Melhor campanha: ${esc(a.nameC(bc.k))} · CPL ${F.brl(bc.d.cpl)}${byC.length>1?` · em ${byC.length} campanhas`:''}</small>`:''}</td>
      <td class="${rc}" title="${dr?'Debriefing L22: '+F.brl0(dr.fat)+' de receita com '+F.brl0(dr.inv)+' investidos · '+F.intf(dr.v)+' vendas':'criativo não aparece no debriefing do L22'}">${dr?F.nf2.format(dr.roas)+'x':'-'}</td><td class="${tCls(e.d.cpl)}">${F.brl(e.d.cpl)}</td><td>${F.intf(e.d.ld)}</td><td>${wa?F.brl0(wa.gasto):'-'}</td></tr>`; });
  return `<section class="kq kq-wide"><i class="kq-bar"></i><i class="kq-hatch"></i>
    <div class="kq-t">Melhores campanhas · conjuntos · criativos <span class="kq-badge">por CPL · ${esc(P.l)}</span>${perBtns('kb')}</div>
    <div class="kbest">
      <div><h4>Melhores campanhas e seus conjuntos e criativos</h4><div class="kt-w"><table class="kt"><thead><tr><th>TOP</th><th class="kt-n">Campanha › conjunto › criativo</th><th>Gasto</th><th>Leads</th><th>CPL</th></tr></thead><tbody>${left||'<tr><td colspan="5" class="kt-e">Sem volume suficiente no período</td></tr>'}</tbody></table></div></div>
      <div><h4>Melhores criativos isolados</h4><div class="kt-w"><table class="kt"><thead><tr><th>TOP</th><th class="kt-n">Criativo · melhor campanha</th><th>ROAS deb.</th><th>CPL</th><th>Leads</th><th>Invest. até agora</th></tr></thead><tbody>${right||'<tr><td colspan="6" class="kt-e">Sem volume suficiente no período</td></tr>'}</tbody></table></div></div>
    </div>
    <p class="kfoot">Ordenado pelo menor CPL (mínimo de ${minC} leads por campanha e ${minA} por criativo). TOP = debriefing do L22: 🏆 ROAS acima de 1,2x, foice = R$ 1.500+ investidos e ROAS abaixo de 0,8x; o número embaixo do ícone é o ROAS. Na campanha o TOP vem do tipo (canal · temperatura · página) e no criativo, do mesmo criativo. "Invest. até agora" = total do criativo no L23.</p>
  </section>`;
}
function perBtns(id){ const P=periods(); return `<span class="kper" data-g="${id}">${PER_ORDER.map(k=>`<button class="${k===S.per?'on':''}" data-p="${k}">${esc(P[k].s||P[k].l)}</button>`).join('')}</span>`; }

/* ---------- geo ---------- */
/* leads e investimento estimado por local no período (gasto de cada anúncio/dia rateado pelos leads de cada local) + receita projetada */
function geoAgg(f,t){
  const a=A(), m=a.mf(), spK={}, tot={}, out={};
  rowsIn(f,t).forEach(r=>{ const k=r.d+'|'+r.p+'|'+r.c+'|'+r.a; spK[k]=(spK[k]||0)+(r.p==='m'?r.sp*m:r.sp); });
  const cells=a.geoCells().filter(x=>x.d>=f&&x.d<=t);
  cells.forEach(x=>{ if(x.p!=='o'){ const k=x.d+'|'+x.p+'|'+x.c+'|'+x.a; tot[k]=(tot[k]||0)+x.n; } });
  cells.forEach(x=>{ const o=out[x.loc]||(out[x.loc]={ld:0,org:0,sp:0,fat:0});
    if(x.p==='o'){ o.org+=x.n; return; }
    const k=x.d+'|'+x.p+'|'+x.c+'|'+x.a, sh=tot[k]?x.n/tot[k]:0; o.ld+=x.n; o.sp+=(spK[k]||0)*sh;
    if(x.a>=0){ const cn=a.nameC(x.c), v=vlFor(a.nameA(x.a),x.p,a.tOfName(cn)); if(v) o.fat+=x.n*v; } });
  return out;
}

/* ---------- globo ---------- */
const GL={cv:null,ctx:null,lon0:-48,lat0:-14,zoom:1,auto:true,drag:null,raf:0,pts:[],hit:[],t0:0,resumeAt:0,pinch:null};
function proj(lon,lat,R,cx,cy){
  const l=(lon-GL.lon0)*Math.PI/180, p=lat*Math.PI/180, p0=GL.lat0*Math.PI/180;
  const cosc=Math.sin(p0)*Math.sin(p)+Math.cos(p0)*Math.cos(p)*Math.cos(l);
  return {x:cx+R*Math.cos(p)*Math.sin(l), y:cy-R*(Math.cos(p0)*Math.sin(p)-Math.sin(p0)*Math.cos(p)*Math.cos(l)), v:cosc};
}
function globePoints(){
  const P=periods()[S.per], g=geoAgg(P.f,P.t);
  GL.pts=Object.entries(g).map(([loc,x])=>{ const i=locInfo(loc); return i&&x.ld+x.org>0?Object.assign({loc,ld:x.ld,org:x.org,sp:x.sp,fat:x.fat,all:x.ld+x.org},i):null; }).filter(Boolean).sort((p,q)=>q.all-p.all);
}
function drawGlobe(ts){
  const cv=GL.cv; if(!cv||!cv.isConnected){ GL.raf=0; return; }
  const ctx=GL.ctx, dpr=window.devicePixelRatio||1, W=cv.clientWidth, H=cv.clientHeight;
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){ cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); }
  ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,W,H);
  const dt=GL.t0?Math.min(64,ts-GL.t0):16; GL.t0=ts;
  if(GL.auto&&!GL.drag&&!S.open&&ts>GL.resumeAt) GL.lon0=(GL.lon0-dt*0.006)%360;
  const cx=W/2, cy=H/2, R=Math.min(W,H)*0.42*GL.zoom;
  let gr=ctx.createRadialGradient(cx,cy,R*0.9,cx,cy,R*1.25); gr.addColorStop(0,'rgba(56,140,255,.35)'); gr.addColorStop(1,'rgba(56,140,255,0)');
  ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(cx,cy,R*1.25,0,7); ctx.fill();
  gr=ctx.createRadialGradient(cx-R*.35,cy-R*.4,R*.1,cx,cy,R); gr.addColorStop(0,'#1d4f8f'); gr.addColorStop(.6,'#0f2b55'); gr.addColorStop(1,'#081a36');
  ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(cx,cy,R,0,7); ctx.fill();
  ctx.save(); ctx.strokeStyle='rgba(90,160,255,.22)'; ctx.lineWidth=1;
  [[1.18,.32,-.5],[1.12,.95,.35],[1.25,.18,.1]].forEach(([k,e,rot],i)=>{ ctx.beginPath(); ctx.ellipse(cx,cy,R*k,R*k*e,rot+ts*0.00004*(i%2?1:-1),0,7); ctx.stroke(); });
  ctx.restore();
  ctx.lineWidth=.6; ctx.strokeStyle='rgba(120,180,255,.18)';
  const seg=(pts)=>{ ctx.beginPath(); let on=false; pts.forEach(q=>{ if(q.v>0){ if(on) ctx.lineTo(q.x,q.y); else ctx.moveTo(q.x,q.y); on=true; } else on=false; }); ctx.stroke(); };
  for(let lon=-180;lon<180;lon+=30){ const a=[]; for(let lat=-90;lat<=90;lat+=4) a.push(proj(lon,lat,R,cx,cy)); seg(a); }
  for(let lat=-60;lat<=60;lat+=30){ const a=[]; for(let lon=-180;lon<=180;lon+=4) a.push(proj(lon,lat,R,cx,cy)); seg(a); }
  const DOTS=window.GLOBE_DOTS||[], ds=Math.max(1.6,1.7*Math.sqrt(GL.zoom));
  for(let i=0;i<DOTS.length;i+=2){ const q=proj(DOTS[i],DOTS[i+1],R,cx,cy); if(q.v<=0) continue;
    ctx.fillStyle=`rgba(120,185,255,${(0.35+0.6*q.v).toFixed(3)})`; ctx.fillRect(q.x-ds/2,q.y-ds/2,ds,ds); }
  ctx.strokeStyle='rgba(110,180,255,.75)'; ctx.lineWidth=1.4; ctx.beginPath(); ctx.arc(cx,cy,R,0,7); ctx.stroke();
  const mx=GL.pts.length?GL.pts[0].all:1; GL.hit=[];
  GL.pts.forEach(p=>{ const q=proj(p.lon,p.lat,R,cx,cy); if(q.v<=0.02) return;
    const r=3+9*Math.sqrt(p.all/mx)*Math.sqrt(GL.zoom), pulse=(((ts/1400+p.lon/37)%1)+1)%1;
    ctx.strokeStyle=`rgba(255,196,64,${(0.6*(1-pulse)*q.v).toFixed(3)})`; ctx.lineWidth=1.2; ctx.beginPath(); ctx.arc(q.x,q.y,r+pulse*14,0,7); ctx.stroke();
    const g2=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,r*2.2); g2.addColorStop(0,`rgba(255,210,90,${(0.95*q.v).toFixed(3)})`); g2.addColorStop(.45,`rgba(255,170,40,${(0.45*q.v).toFixed(3)})`); g2.addColorStop(1,'rgba(255,170,40,0)');
    ctx.fillStyle=g2; ctx.beginPath(); ctx.arc(q.x,q.y,r*2.2,0,7); ctx.fill();
    ctx.fillStyle=S.open===p.loc?'#fff':'#ffd25a'; ctx.beginPath(); ctx.arc(q.x,q.y,Math.max(2,r*.45),0,7); ctx.fill();
    if(r>6||S.open===p.loc){ ctx.fillStyle='rgba(220,235,255,.9)'; ctx.font='600 11px system-ui,sans-serif'; ctx.fillText(p.loc[0]==='@'?p.loc.slice(1):p.loc,q.x+r+3,q.y-r); }
    GL.hit.push({p,x:q.x,y:q.y,r:Math.max(9,r+4)}); });
  linkPanel(R,cx,cy);
  GL.raf=requestAnimationFrame(drawGlobe);
}
function linkPanel(R,cx,cy){
  const svg=document.getElementById('kLink'), pn=document.getElementById('kGeoPanel'); if(!svg||!pn) return;
  if(!S.open){ svg.innerHTML=''; pn.hidden=true; return; }
  const p=GL.pts.find(x=>x.loc===S.open); if(!p){ svg.innerHTML=''; return; }
  const q=proj(p.lon,p.lat,R,cx,cy), box=GL.cv.parentElement, bw=box.clientWidth;
  const side=q.x<bw/2?1:-1, px=side>0?Math.min(bw-pn.offsetWidth-8,q.x+70):Math.max(8,q.x-70-pn.offsetWidth), py=Math.max(8,Math.min(box.clientHeight-pn.offsetHeight-8,q.y-pn.offsetHeight/2-30));
  pn.style.left=px+'px'; pn.style.top=py+'px';
  const ex=side>0?px:px+pn.offsetWidth, ey=py+22, kx=q.x+side*26, ky=ey;
  const vis=q.v>0?1:.25;
  svg.innerHTML=`<polyline points="${q.x},${q.y} ${kx},${ky} ${ex},${ey}" fill="none" stroke="rgba(120,190,255,${.9*vis})" stroke-width="1.4" stroke-dasharray="5 3"/>
    <circle cx="${q.x}" cy="${q.y}" r="7" fill="none" stroke="rgba(255,210,90,${vis})" stroke-width="1.4"/><circle cx="${ex}" cy="${ey}" r="3" fill="rgba(120,190,255,${vis})"/>
    <rect x="${kx-3}" y="${ky-3}" width="6" height="6" fill="rgba(120,190,255,${vis})"/>`;
}
function openGeo(loc){
  S.open=loc; const pn=document.getElementById('kGeoPanel'); if(!pn) return;
  const p=GL.pts.find(x=>x.loc===loc); if(!p){ S.open=null; pn.hidden=true; return; }
  const P=periods()[S.per], cpl=p.ld?p.sp/p.ld:null, roas=p.sp?p.fat/p.sp:null, luc=p.sp?p.fat-p.sp:null;
  pn.innerHTML=`<i class="kq-bar"></i><button class="kg-x" title="Fechar">✕</button>
    <div class="kg-t">${esc(p.name)} <small>${p.br?'Brasil':'exterior'} · ${esc(P.l)}</small></div>
    <div class="kg-g"><div><span>Leads pagos</span><b>${F.intf(p.ld)}</b>${p.org?`<small>+ ${F.intf(p.org)} orgânicos</small>`:''}</div><div><span>Investido*</span><b>${F.brl0(p.sp)}</b></div>
      <div><span>CPL*</span><b class="${tCls(cpl)}">${F.brl(cpl)}</b></div>
      <div><span>ROAS proj. (L22)</span><b class="${!ok(roas)?'':roas>=1.2?'k-good':roas>=0.8?'k-warn':'k-bad'}">${ok(roas)?F.nf2.format(roas)+'x':'-'}</b></div>
      <div class="kg-w"><span>Lucro projetado</span><b class="${!ok(luc)?'':luc>=0?'k-good':'k-bad'}">${ok(luc)?F.brl0(luc):'-'}</b>${p.fat?`<small>${F.brl0(p.fat)} de receita projetada</small>`:''}</div></div>
    <p class="kg-n">* Investimento estimado: o gasto de cada anúncio no dia é dividido pelos leads de cada local (Meta e Google não separam gasto por estado). ROAS e lucro projetados: leads do local × valor do lead do L22 (receita ÷ leads de cada criativo no debriefing, puxado para a média do canal × temperatura quando tem pouco volume). O L23 ainda não tem vendas.</p>`;
  pn.hidden=false;
  pn.querySelector('.kg-x').addEventListener('click',()=>{ S.open=null; pn.hidden=true; GL.resumeAt=performance.now()+800; });
}
function bindGlobe(cv){
  GL.cv=cv; GL.ctx=cv.getContext('2d');
  const pos=e=>{ const b=cv.getBoundingClientRect(); return [e.clientX-b.left,e.clientY-b.top]; };
  cv.addEventListener('pointerdown',e=>{ if(e.pointerType==='touch'&&GL.pinch) return; GL.drag={x:e.clientX,y:e.clientY,lon:GL.lon0,lat:GL.lat0,moved:false}; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove',e=>{ const d=GL.drag; if(!d||GL.pinch) { const [x,y]=pos(e); cv.style.cursor=GL.hit.some(h=>Math.hypot(h.x-x,h.y-y)<h.r)?'pointer':'grab'; return; }
    const dx=e.clientX-d.x, dy=e.clientY-d.y; if(Math.abs(dx)+Math.abs(dy)>4) d.moved=true;
    GL.lon0=d.lon-dx*0.35/GL.zoom; GL.lat0=Math.max(-70,Math.min(70,d.lat-dy*0.35/GL.zoom)); });
  cv.addEventListener('pointerup',e=>{ const d=GL.drag; GL.drag=null; GL.resumeAt=performance.now()+2500; if(d&&!d.moved){ const [x,y]=pos(e);
    const h=GL.hit.filter(h=>Math.hypot(h.x-x,h.y-y)<h.r).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
    if(h) openGeo(h.p.loc); } });
  /* zoom: Cmd/Ctrl + rolar (Mac), pinça no trackpad (vem como ctrl+wheel), pinça com 2 dedos no iPad */
  cv.addEventListener('wheel',e=>{ if(!(e.metaKey||e.ctrlKey)) return; e.preventDefault(); GL.zoom=Math.max(.6,Math.min(4,GL.zoom*Math.exp(-e.deltaY*0.0025))); },{passive:false});
  cv.addEventListener('touchstart',e=>{ if(e.touches.length===2){ const [a,b]=e.touches; GL.pinch={d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),z:GL.zoom}; GL.drag=null; } },{passive:true});
  cv.addEventListener('touchmove',e=>{ if(GL.pinch&&e.touches.length===2){ e.preventDefault(); const [a,b]=e.touches; GL.zoom=Math.max(.6,Math.min(4,GL.pinch.z*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/GL.pinch.d)); } },{passive:false});
  cv.addEventListener('touchend',e=>{ if(e.touches.length<2) GL.pinch=null; });
  cv.addEventListener('gesturestart',e=>{ e.preventDefault(); GL.pinch={d:1,z:GL.zoom}; });
  cv.addEventListener('gesturechange',e=>{ e.preventDefault(); if(GL.pinch) GL.zoom=Math.max(.6,Math.min(4,GL.pinch.z*e.scale)); });
  cv.addEventListener('gestureend',()=>{ GL.pinch=null; });
  cv.addEventListener('dblclick',()=>{ GL.zoom=1; });
  if(!GL.raf) GL.raf=requestAnimationFrame(drawGlobe);
}
function globeLegend(){
  const br=GL.pts.filter(p=>p.br), ex=GL.pts.filter(p=>!p.br), tot=GL.pts.reduce((s,p)=>s+p.all,0);
  return br.slice(0,6).map(p=>`<span><i></i>${p.loc} <b>${F.intf(p.all)}</b></span>`).join('')+
    `<span class="kl-s">Brasil <b>${F.intf(br.reduce((s,p)=>s+p.all,0))}</b> · Exterior <b>${F.intf(ex.reduce((s,p)=>s+p.all,0))}</b> · pagos + orgânicos${tot?'':' · sem leads com WhatsApp no período'}</span>`;
}

/* ---------- render ---------- */
function render(root){
  if(!root) return; const a=A(); F=a.fmt;
  Object.keys(SUMC).forEach(k=>delete SUMC[k]); Object.keys(INVC).forEach(k=>delete INVC[k]); Object.keys(NEEDC).forEach(k=>delete NEEDC[k]); VLC={};
  globePoints();
  root.innerHTML=`<div class="kpi">
    <div class="khead"><div><h2>Central de KPIs</h2><p>SIP-L23 · Hoje = ${a.brdate(a.TODAY)} · o período escolhido nos botões do globo vira o número grande dos quadros · não usa o filtro de datas do topo · custos seguem o toggle de imposto · clique num ponto do globo para ver o local · zoom: ⌘ Cmd + rolar o mouse, ou pinça com 2 dedos no iPad (duplo clique volta ao normal)</p></div></div>
    <div class="kgrid">
      <div class="kcol">${cardCPL()}${cardMetaCPL()}</div>
      <div class="kglobe-w"><div class="kglobe-h">Leads por local ${perBtns('kg')}</div>
        <div class="kglobe"><canvas id="kGlobe"></canvas><svg id="kLink"></svg><div class="kq kgeo" id="kGeoPanel" hidden></div></div>
        <div class="klegend">${globeLegend()}</div></div>
      <div class="kcol">${cardInv()}${cardMetaInv()}</div>
    </div>
    ${bestTables()}
  </div>`;
  root.querySelectorAll('.kper [data-p]').forEach(b=>b.addEventListener('click',()=>{ S.per=b.dataset.p; const keep=S.open; render(root); if(keep&&GL.pts.find(x=>x.loc===keep)) openGeo(keep); else S.open=null; }));
  GL.raf&&cancelAnimationFrame(GL.raf); GL.raf=0; GL.t0=0;
  bindGlobe(document.getElementById('kGlobe'));
}
window.KPI_RENDER=render;
window.KPI_GL=GL;
window.KPI_STOP=()=>{ if(GL.raf) cancelAnimationFrame(GL.raf); GL.raf=0; };
})();
/* se a página abriu direto em #kpi, o l23.js renderizou antes deste arquivo carregar */
(function(){ const pg=document.getElementById('page-kpi'); if(pg&&pg.classList.contains('active')&&window.KPI_RENDER) window.KPI_RENDER(document.getElementById('kpiRoot')); })();
