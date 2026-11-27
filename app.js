const $=s=>document.querySelector(s),KEY='leonida-progresso-v1';
// Contornos esquemáticos e originais (coordenadas relativas 0–1000 × 0–700). Não são cartograficamente exatos.
const REG={
 'Ambrosia County':{d:'M120 110L440 90L480 300L140 320Z',a:[290,205]},
 'Port Gellhorn':{d:'M440 90L800 120L840 300L480 300Z',a:[640,205]},
 'Mariana County':{d:'M140 320L480 300L520 560L220 600L120 480Z',a:[330,455]},
 'Vice City':{d:'M480 300L840 300L820 560L520 560Z',a:[670,430]}};
const CAT={ops:{f:'data/gang-operations.json',total:39,nome:'Operações de gangue'},fla:{f:'data/cocaine-flamingos.json',total:125,nome:'Flamingos'}};
let S={done:{},pos:{}};try{S=Object.assign(S,JSON.parse(localStorage.getItem(KEY)))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
let D=[],tab='ops',flt='all',reg='',sel=null,placing=null,V={x:0,y:0,k:1};
const map=$('#map'),pos=i=>S.pos[i.id]||i.coordenada,done=i=>!!S.done[i.id];

Promise.all(Object.entries(CAT).map(([c,m])=>fetch(m.f).then(r=>r.json()).then(j=>j.itens.map(i=>({...i,cat:c}))))).then(a=>{D=a.flat();drawMap();render()})
.catch(()=>{$('#pbody').innerHTML='<p class="err">Não consegui carregar os dados. Publique no GitHub Pages ou Vercel, ou rode <code>npx serve</code> na pasta — abrir o arquivo direto não funciona.</p>'});

function drawMap(){
 let h='<defs><radialGradient id="g" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="#0f3340"/><stop offset="1" stop-color="#050f14"/></radialGradient></defs><rect width="1000" height="700" fill="url(#g)"/><g id="w">';
 for(const [n,r] of Object.entries(REG))h+=`<path class="reg" data-reg="${n}" d="${r.d}"/><text class="rl" x="${r.a[0]}" y="${r.a[1]-34}">${n}</text>`;
 map.setAttribute('viewBox','0 0 1000 700');map.innerHTML=h+'<g id="m"></g></g>';
}
function drawMk(){
 const k=1/V.k;let h='';
 for(const [n,r] of Object.entries(REG)){
  const cs=['ops','fla'].filter(c=>D.some(i=>i.cat===c&&i.regiao===n&&!pos(i)&&!done(i)));
  cs.forEach((c,j)=>{const q=D.filter(i=>i.cat===c&&i.regiao===n&&!pos(i)&&!done(i)).length;
   h+=`<g class="bd ${c}" data-reg="${n}" data-cat="${c}" transform="translate(${r.a[0]+(j-(cs.length-1)/2)*44*k} ${r.a[1]}) scale(${k})"><circle r="17"/><text y="5">${q}</text></g>`});
 }
 for(const i of D){const p=pos(i);if(!p||done(i))continue;
  h+=`<g class="mk ${i.cat}${sel===i.id?' sel':''}" data-id="${i.id}" transform="translate(${p[0]} ${p[1]}) scale(${k})"><circle r="24" class="hit"/><circle r="12" class="dot"/><path class="ic" d="${i.cat==='ops'?'M-5 3V-2L0-6L5-2V3ZM-1.5 3V0H1.5V3':'M-1 6V1M-1 1Q-6-1-3-5Q0-8 2-4'}"/></g>`}
 $('#m').innerHTML=h;
}
const apply=()=>{$('#w').setAttribute('transform',`translate(${V.x} ${V.y}) scale(${V.k})`);drawMk()};
const zoomAt=(px,py,f)=>{const k=Math.min(8,Math.max(.6,V.k*f));f=k/V.k;V.x=px-(px-V.x)*f;V.y=py-(py-V.y)*f;V.k=k;apply()};
const vb=(cx,cy)=>{const p=map.createSVGPoint();p.x=cx;p.y=cy;return p.matrixTransform(map.getScreenCTM().inverse())};
const flyTo=(x,y,k=2.2)=>{V={x:500-x*k,y:350-y*k,k};apply()};
const fly=n=>flyTo(...REG[n].a);

const P=new Map();let moved=0,tgt=null,pd=1;
const dist=()=>{const [a,b]=[...P.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])||1};
map.addEventListener('pointerdown',e=>{map.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);
 if(P.size===1){moved=0;tgt=e.target.closest('[data-id],[data-reg]')}else{moved=9;pd=dist()}});
map.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const o=P.get(e.pointerId),n=[e.clientX,e.clientY];P.set(e.pointerId,n);
 if(P.size===1){moved+=Math.abs(n[0]-o[0])+Math.abs(n[1]-o[1]);if(moved>6){const a=vb(o[0],o[1]),b=vb(n[0],n[1]);V.x+=b.x-a.x;V.y+=b.y-a.y;apply()}}
 else if(P.size===2){const d=dist(),[a,b]=[...P.values()],c=vb((a[0]+b[0])/2,(a[1]+b[1])/2);zoomAt(c.x,c.y,d/pd);pd=d}});
map.addEventListener('pointerup',e=>{if(!P.delete(e.pointerId))return;if(moved<7&&!P.size)tap(e,tgt)});
map.addEventListener('pointercancel',e=>P.delete(e.pointerId));
map.addEventListener('wheel',e=>{e.preventDefault();const c=vb(e.clientX,e.clientY);zoomAt(c.x,c.y,e.deltaY<0?1.2:1/1.2)},{passive:false});
$('#zi').onclick=()=>zoomAt(500,350,1.4);$('#zo').onclick=()=>zoomAt(500,350,1/1.4);
$('#zr').onclick=()=>{V={x:0,y:0,k:1};reg='';render()};
$('#grip').onclick=()=>$('#panel').classList.toggle('low');

function tap(e,t){
 if(placing){const p=vb(e.clientX,e.clientY);S.pos[placing]=[Math.round((p.x-V.x)/V.k),Math.round((p.y-V.y)/V.k)];sel=placing;placing=null;save();return render()}
 if(t&&t.dataset.id)pick(t.dataset.id);
 else if(t&&t.dataset.reg){reg=t.dataset.reg;if(t.dataset.cat)tab=t.dataset.cat;fly(reg);render()}
 else{sel=null;render()}}
function pick(id){sel=id;const i=D.find(x=>x.id===id),p=pos(i);if(p)flyTo(p[0],p[1],Math.max(V.k,3));else if(REG[i.regiao])fly(i.regiao);render()}
function toggle(id){S.done[id]?delete S.done[id]:S.done[id]=1;save();render()}

function render(){apply();
 map.querySelectorAll('.reg').forEach(p=>p.classList.toggle('on',p.dataset.reg===reg));
 const st=c=>{const t=D.filter(i=>i.cat===c),d=t.filter(done).length,T=CAT[c].total;return{c,d,T,n:t.length,u:t.filter(i=>!pos(i)).length,p:Math.round(d/T*100)}};
 const o=st('ops'),f=st('fla'),G=o.d+f.d,GT=o.T+f.T,cs=tab==='ops'?o:f;
 const bar=s=>`<div class="pc ${s.c}"><b>${s.d}/${s.T}</b><span>${CAT[s.c].nome} · ${s.p}%</span><i style="width:${s.p}%"></i></div>`;
 const list=D.filter(i=>i.cat===tab&&(!reg||i.regiao===reg)&&(flt==='all'||(flt==='done'?done(i):!done(i))));
 const g={};list.forEach(i=>(g[i.grupo||'—']=g[i.grupo||'—']||[]).push(i));
 const li=i=>`<li class="${done(i)?'ok':''}${sel===i.id?' on':''}"><input type="checkbox" data-chk="${i.id}" ${done(i)?'checked':''} aria-label="Concluir ${i.nome}"><button data-sel="${i.id}"><span>${i.nome}</span><small>${i.regiao||'região pendente'}${pos(i)?'':' · sem marcador'}</small></button></li>`;
 const miss=cs.T-cs.n,pb=$('#pbody'),sc=pb.scrollTop;
 pb.innerHTML=`<h1>Leonida</h1><p class="sub">Painel pessoal de conclusão</p>
<div class="prog">${bar(o)}${bar(f)}<div class="pc tot"><b>${G}/${GT}</b><span>Total geral · ${Math.round(G/GT*100)}%</span><i style="width:${G/GT*100}%"></i></div></div>
<div class="seg">${['ops','fla'].map(c=>`<button data-tab="${c}" class="${tab===c?'on':''}">${CAT[c].nome}</button>`).join('')}</div>
<div class="seg sm">${[['all','Todos'],['pend','Pendentes'],['done','Concluídos']].map(([k,n])=>`<button data-flt="${k}" class="${flt===k?'on':''}">${n}</button>`).join('')}</div>
<div class="chips"><button data-reg="" class="${reg?'':'on'}">Todas as regiões</button>${Object.keys(REG).map(n=>`<button data-reg="${n}" class="${reg===n?'on':''}">${n}</button>`).join('')}</div>
<p class="miss">${miss>0?`${miss} de ${cs.T} posições ainda não localizadas. `:''}${cs.u} cadastradas sem marcador, aguardando posição confirmada.</p>
<ul>${Object.entries(g).map(([n,a])=>`<h3>${n}</h3>${a.map(li).join('')}`).join('')||'<p class="miss">Nenhum item neste filtro.</p>'}</ul>
<div class="foot"><button data-act="exp">Exportar progresso</button><label class="btn">Importar<input id="imp" type="file" accept="application/json" hidden></label></div>
<p class="fine">Mapa esquemático original: os contornos não são exatos. Um marcador só aparece com posição confirmada ou marcada por você.</p>`;
 pb.scrollTop=sc;card();
 const b=$('#banner'),pi=D.find(x=>x.id===placing);b.hidden=!pi;if(pi){b.innerHTML=`<span>Toque no mapa onde fica “${pi.nome}”</span><button>Cancelar</button>`}
}
function card(){const c=$('#card'),i=D.find(x=>x.id===sel);if(!i){c.hidden=true;return}
 const dn=done(i),mine=S.pos[i.id];c.hidden=false;
 c.innerHTML=`<h2>${i.nome}</h2><dl><dt>Região</dt><dd>${i.regiao||'pendente'}${i.nota?' · '+i.nota:''}</dd><dt>Categoria</dt><dd>${CAT[i.cat].nome}${i.grupo?' · '+i.grupo:''}</dd><dt>Status</dt><dd>${dn?'Concluído':'Pendente'}</dd><dt>Posição</dt><dd>${mine?'marcada por você':i.coordenada?i.confianca:'sem posição confirmada'}</dd></dl>
<div class="row"><button class="main" data-a="done">${dn?'Desmarcar':'Marcar como concluído'}</button><button data-a="place">${mine?'Reposicionar':'Posicionar no mapa'}</button>${mine?'<button data-a="unplace">Remover posição</button>':''}<button data-a="x" aria-label="Fechar">×</button></div>
${i.fonte?`<a href="${i.fonte}" target="_blank" rel="noopener">Fonte consultada</a>`:''}`}

$('#pbody').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.sel)return pick(d.sel);if(d.act==='exp')return exp();
 if(d.tab)tab=d.tab;else if(d.flt)flt=d.flt;else if(d.reg!==undefined){reg=d.reg;reg?fly(reg):(V={x:0,y:0,k:1})}
 render()});
$('#pbody').addEventListener('change',e=>{if(e.target.dataset.chk)toggle(e.target.dataset.chk);else if(e.target.id==='imp'&&e.target.files[0])imp(e.target.files[0])});
$('#card').addEventListener('click',e=>{const a=e.target.dataset.a;if(!a)return;
 if(a==='done')toggle(sel);else if(a==='place'){placing=sel;render()}else if(a==='unplace'){delete S.pos[sel];save();render()}else{sel=null;render()}});
$('#banner').addEventListener('click',e=>{if(e.target.tagName==='BUTTON'){placing=null;render()}});

function exp(){const b=new Blob([JSON.stringify({app:'leonida-painel',versao:1,exportado:new Date().toISOString(),...S},null,1)],{type:'application/json'}),a=document.createElement('a');
 a.href=URL.createObjectURL(b);a.download='progresso-leonida.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
function imp(f){f.text().then(t=>{const j=JSON.parse(t),ids=new Set(D.map(i=>i.id)),n={done:{},pos:{}};
 for(const k in j.done||{})if(ids.has(k)&&j.done[k])n.done[k]=1;
 for(const k in j.pos||{}){const p=j.pos[k];if(ids.has(k)&&Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))n.pos[k]=p}
 S=n;save();render()}).catch(()=>alert('Arquivo de progresso inválido.'))}
