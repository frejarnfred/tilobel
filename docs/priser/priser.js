// Pristidslinje: én samlet graf, hvor man vælger stoffer i en dropdown.
// Data: data/priser.json, bygget af build/build_priser.py. Ingen eksterne kald.
(async()=>{
const $=id=>document.getElementById(id);
const VER=(document.querySelector('meta[name=version]')||{}).content||'';
const D=await fetch('data/priser.json?v='+VER).then(r=>r.json());

const MAKS=6;               // højst så mange stoffer ad gangen (læsbarhed; paletten har 8 farver)
const STANDARD=['Kokain'];  // valgt ved start, medmindre adressen angiver andet (?stof=Kokain,Ketamin)
// Kategorisk palet i fast rækkefølge (valideret til linjer). Et stof får første ledige farve,
// når det vælges, og beholder den, så længe det er valgt; de andre farves aldrig om.
const FARVER=['#257de0','#f47230','#00b894','#f2a600','#ee7fac','#008a17','#6a4ce2','#ec4647'].slice(0,MAKS);

const MD=['januar','februar','marts','april','maj','juni','juli','august','september','oktober','november','december'];
const mdKort=m=>MD[+m.slice(5)-1].slice(0,3)+'.';
const mdLang=m=>MD[+m.slice(5)-1]+' '+m.slice(0,4);
const kr=v=>Math.round(v).toLocaleString('da-DK')+' kr.';
const ENH={gram:'gram',ark:'ark',piller:'pille','stk.':'stk.'};
const enh=e=>'pr. '+(ENH[e]||e);
const N=D.maaneder.length;
const byStof={};D.stoffer.forEach(s=>{const m={};s.punkter.forEach(p=>m[p.maaned]=p);byStof[s.stof]={...s,m}});
const mk=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};

// ---- Valg (rækkefølge = valgrækkefølge) ----
const q=new URLSearchParams(location.search);
let valgt=(q.get('stof')?q.get('stof').split(','):STANDARD).filter(s=>byStof[s]).slice(0,MAKS);
const farve={};
const giv=s=>{if(!farve[s]){const brugt=new Set(valgt.filter(v=>v!==s).map(v=>farve[v]));farve[s]=FARVER.find(f=>!brugt.has(f))}};
valgt.forEach(giv);

$('intro').textContent=`Medianpris i kroner pr. enhed pr. måned, ${mdLang(D.maaneder[0])} – ${mdLang(D.maaneder.at(-1))}. `+
 `Vælg op til ${MAKS} stoffer. Enheden er forskellig fra stof til stof (fx gram, ark eller pille) og står ved hvert stof. `+
 `Hold musen over grafen for at se medianen og antallet af registrerede priser (n). Stiplede stykker forbinder punkter hen over måneder uden registreringer.`;

// ---- Dropdown med afkrydsning ----
const knap=$('vaelg-knap'),pop=$('vaelg-liste');
D.stoffer.forEach(s=>{const l=mk('label');const i=mk('input');i.type='checkbox';i.value=s.stof;
 l.append(i,mk('span',null,s.stof),mk('small',null,'kr. '+enh(s.enhed)));pop.appendChild(l);
 i.addEventListener('change',()=>{if(i.checked){if(valgt.length>=MAKS){i.checked=false;return}valgt.push(s.stof);giv(s.stof)}
  else{valgt=valgt.filter(v=>v!==s.stof);delete farve[s.stof]}opdater()})});
const gr=mk('p','graense',`Højst ${MAKS} stoffer ad gangen.`);pop.appendChild(gr);
const hd=mk('div','handlinger');const ryd=mk('button',null,'Ryd valg');ryd.type='button';const luk=mk('button',null,'Luk');luk.type='button';hd.append(ryd,luk);pop.appendChild(hd);
ryd.addEventListener('click',()=>{valgt=[];for(const k in farve)delete farve[k];opdater()});
const aabn=v=>{pop.hidden=!v;knap.setAttribute('aria-expanded',v);if(v)(pop.querySelector('input:not(:disabled)')||luk).focus()};
knap.addEventListener('click',()=>aabn(pop.hidden));
luk.addEventListener('click',()=>{aabn(false);knap.focus()});
document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target)&&e.target!==knap)aabn(false)});
pop.addEventListener('keydown',e=>{if(e.key==='Escape'){aabn(false);knap.focus()}});

function opdater(){
 pop.querySelectorAll('label').forEach(l=>{const i=l.querySelector('input');i.checked=valgt.includes(i.value);
  const sp=!i.checked&&valgt.length>=MAKS;i.disabled=sp;l.classList.toggle('spaerret',sp)});
 knap.textContent=valgt.length?`${valgt.length} ${valgt.length===1?'stof':'stoffer'} valgt`:'Vælg stoffer';
 // Valgte stoffer som chips = forklaring (farve + navn + enhed), med fjern-knap
 const ch=$('chips');ch.innerHTML='';
 valgt.forEach(s=>{const li=mk('li');const sw=mk('i');sw.style.background=farve[s];
  const b=mk('button',null,'×');b.type='button';b.setAttribute('aria-label','Fjern '+s);
  b.addEventListener('click',()=>{valgt=valgt.filter(v=>v!==s);delete farve[s];opdater()});
  li.append(sw,mk('span',null,s),mk('small',null,'kr. '+enh(byStof[s].enhed)),b);ch.appendChild(li)});
 // Adressen følger valget, så en bestemt visning kan deles
 const u=new URL(location.href);valgt.length?u.searchParams.set('stof',valgt.join(',')):u.searchParams.delete('stof');history.replaceState(null,'',u);
 tegn();
}

// ---- Graf ----
const NS='http://www.w3.org/2000/svg';
const el=(n,a,p)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);p&&p.appendChild(e);return e};
function pænTrin(v){const e=10**Math.floor(Math.log10(v)),f=v/e;return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e}
const tip=$('tip');
function visTip(node,x,y){tip.replaceChildren(node);tip.hidden=false;
 const w=tip.offsetWidth,h=tip.offsetHeight;let L=x+16,T=y-h/2;
 if(L+w>innerWidth-8)L=x-w-16; T=Math.max(8,Math.min(T,innerHeight-h-8)); tip.style.left=L+'px';tip.style.top=T+'px'}

let aktivIdx=null;
function tegn(){
 const g=$('graf');g.innerHTML='';tip.hidden=true;
 if(!valgt.length){g.appendChild(mk('p','tom','Vælg et eller flere stoffer i menuen for at se tidslinjen.'));return}
 const smal=g.clientWidth<560;
 const W=Math.max(300,g.clientWidth-12),H=smal?300:400,m={l:52,r:smal?16:130,t:28,b:34};
 const svg=el('svg',{viewBox:`0 0 ${W} ${H}`,height:H,role:'img','aria-label':'Tidslinje over medianpriser for '+valgt.join(', ')},g);
 const iw=W-m.l-m.r,ih=H-m.t-m.b,pad=Math.min(40,iw/(N*2));
 const X=i=>m.l+pad+(N>1?i*(iw-2*pad)/(N-1):iw/2-pad);
 const maxV=Math.max(...valgt.flatMap(s=>byStof[s].punkter.map(p=>p.median)));
 const trin=pænTrin(maxV*1.08/4),top=Math.ceil(maxV*1.08/trin)*trin;
 const Y=v=>m.t+ih-(v/top)*ih;
 for(let v=0;v<=top+1e-9;v+=trin){el('line',{class:v?'gl':'base',x1:m.l,x2:W-m.r,y1:Y(v),y2:Y(v)},svg);
  el('text',{class:'ylbl',x:m.l-8,y:Y(v)+3.5,'text-anchor':'end'},svg).textContent=Math.round(v).toLocaleString('da-DK')}
 el('text',{class:'ytitel',x:m.l-8,y:m.t-14,'text-anchor':'end'},svg).textContent='kr.';
 D.maaneder.forEach((md,i)=>{el('text',{class:'xlbl',x:X(i),y:H-14,'text-anchor':'middle'},svg).textContent=mdKort(md)+(i===0||md.slice(5)==='01'?' '+md.slice(0,4):'')});
 const kors=el('line',{class:'trådkors',x1:0,x2:0,y1:m.t,y2:m.t+ih,visibility:'hidden'},svg);
 // Linjer: punkter forbindes altid med næste punkt; hen over måneder uden registreringer er stykket stiplet
 const pkt={};const ender=[];
 valgt.forEach(s=>{const st=byStof[s],c=farve[s];
  const idx=D.maaneder.map((md,i)=>st.m[md]?i:-1).filter(i=>i>=0);
  for(let k=1;k<idx.length;k++){const a=idx[k-1],b=idx[k];
   el('line',{class:'linje'+(b-a>1?' hul':''),stroke:c,x1:X(a),y1:Y(st.m[D.maaneder[a]].median),x2:X(b),y2:Y(st.m[D.maaneder[b]].median)},svg)}
  pkt[s]={};idx.forEach(i=>{pkt[s][i]=el('circle',{class:'pkt',fill:c,cx:X(i),cy:Y(st.m[D.maaneder[i]].median),r:4.5},svg)});
  if(idx.length){const i=idx.at(-1);ender.push({s,x:X(i),y:Y(st.m[D.maaneder[i]].median)})}});
 // Direkte navne ved linjens sidste punkt (når der er plads), skubbet fra hinanden så de ikke overlapper
 if(!smal&&valgt.length<=4){const grp={};ender.forEach(e=>(grp[e.x]=grp[e.x]||[]).push(e));
  Object.values(grp).forEach(L=>{L.sort((a,b)=>a.y-b.y);for(let k=1;k<L.length;k++)if(L[k].y-L[k-1].y<14)L[k].y=L[k-1].y+14;
   L.forEach(e=>{el('text',{class:'navn',x:e.x+9,y:e.y+4},svg).textContent=e.s})})}
 // Trådkors + én fælles tooltip for alle valgte stoffer i den måned, markøren er nærmest
 const flade=el('rect',{class:'flade',x:m.l,y:0,width:iw,height:H,tabindex:0,'aria-label':'Graf. Brug piletasterne for at gå mellem måneder.'},svg);
 const vis=(i,cx,cy)=>{aktivIdx=i;kors.setAttribute('x1',X(i));kors.setAttribute('x2',X(i));kors.setAttribute('visibility','visible');
  svg.querySelectorAll('.pkt.aktiv').forEach(c=>c.classList.remove('aktiv'));
  const box=mk('div');box.appendChild(mk('b',null,mdLang(D.maaneder[i])));
  valgt.forEach(s=>{const p=byStof[s].m[D.maaneder[i]];if(pkt[s][i])pkt[s][i].classList.add('aktiv');
   const r=mk('div','r');const sw=mk('i');sw.style.background=farve[s];
   r.append(sw,mk('span',null,s),mk('strong',null,p?`${kr(p.median)} ${enh(byStof[s].enhed)}`:'–'),mk('em',null,p?'n '+p.n:'ingen'));box.appendChild(r)});
  visTip(box,cx,cy)};
 const skjul=()=>{aktivIdx=null;kors.setAttribute('visibility','hidden');svg.querySelectorAll('.pkt.aktiv').forEach(c=>c.classList.remove('aktiv'));tip.hidden=true};
 const naermest=px=>{let b=0,d=1e9;for(let i=0;i<N;i++){const dd=Math.abs(X(i)-px);if(dd<d){d=dd;b=i}}return b};
 flade.addEventListener('pointermove',e=>{const r=svg.getBoundingClientRect(),px=(e.clientX-r.left)*W/r.width;vis(naermest(px),e.clientX,e.clientY)});
 flade.addEventListener('pointerleave',skjul);
 const fokusVis=i=>{const r=svg.getBoundingClientRect();vis(i,r.left+X(i)*r.width/W,r.top+r.height/2)};
 flade.addEventListener('focus',()=>fokusVis(aktivIdx??N-1));
 flade.addEventListener('blur',skjul);
 flade.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();
  fokusVis(Math.max(0,Math.min(N-1,(aktivIdx??0)+(e.key==='ArrowRight'?1:-1))))}});
}
let t;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(tegn,120)});

// ---- Tabelvisning (alle stoffer, samme tal som grafen) ----
const tv=$('tabel-vis');
tv.innerHTML=`<table><caption>Medianpris pr. enhed (kr.) og antal registrerede priser (n)</caption><thead><tr><th>Stof</th><th>Enhed</th>${D.maaneder.map(m=>`<th style="text-align:right">${mdLang(m)}</th>`).join('')}</tr></thead><tbody></tbody></table>`+
 `<p class="fod">Medianer er afrundet til hele kroner. – = ingen registreringer i måneden.</p>`;
const tb=tv.querySelector('tbody');
D.stoffer.forEach(s=>{const tr=document.createElement('tr');
 tr.innerHTML=`<td></td><td>${enh(s.enhed)}</td>`+D.maaneder.map(m=>{const p=byStof[s.stof].m[m];return `<td class="n">${p?`${kr(p.median)}<small>n ${p.n}</small>`:'–'}</td>`}).join('');
 tr.firstChild.textContent=s.stof;tb.appendChild(tr)});

// ---- Faner ----
const faner={graf:[$('fane-graf'),$('graf-vis')],tabel:[$('fane-tabel'),tv]};
Object.entries(faner).forEach(([k,[btn]])=>btn.addEventListener('click',()=>{
 Object.entries(faner).forEach(([k2,[b,p]])=>{b.setAttribute('aria-selected',k2===k);p.hidden=k2!==k});
 if(k==='graf')tegn()}));

// ---- Om data (tal hentes fra datafilen, så teksten følger med, når data opdateres) ----
$('om-tekst').innerHTML=`
<p>Priserne er indsamlet netnografisk af Det Kriminologiske Observatorium fra menuer på Snapchat i perioden ${mdLang(D.maaneder[0])} – ${mdLang(D.maaneder.at(-1))}. Datasættet rummer ${D.antal_registreringer} registrerede priser fra ${D.antal_menuer} menuer.</p>
<p>Hver pris er registreret med stof, mængde, enhed og pris i kroner. Enhedsprisen er prisen divideret med mængden.</p>
<p>Grafen viser medianen af enhedspriserne for hvert stof i hver kalendermåned. Alle registrerede priser indgår, også når der kun er én pris i en måned. Antallet af priser bag hver median (n) vises, når man holder musen over grafen, og i tabellen. Mangler der registreringer for et stof i en måned, forbindes punkterne før og efter med et stiplet stykke; det stiplede stykke er ikke en måling.</p>
<p>Stofferne har forskellige enheder (gram, ark, pille eller stk.), så prisniveauerne kan kun sammenlignes direkte mellem stoffer med samme enhed.</p>
<p>Priserne er udbudspriser fra menuer, ikke priser fra gennemførte handler. Alle mængder indgår; da enhedsprisen ofte er lavere ved større mængder, påvirker fordelingen af mængder medianen.</p>
<p>Siden viser ingen profiler, billeder, citater eller geografi.</p>`;
$('om-knap').addEventListener('click',()=>$('om').showModal());

opdater();
})();
