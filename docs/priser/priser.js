// Pristidslinje: én lille graf pr. stof (egen y-skala fra 0, fælles måneds-akse).
// Data: data/priser.json, bygget af build/build_priser.py. Ingen eksterne kald.
(async()=>{
const $=id=>document.getElementById(id);
const VER=(document.querySelector('meta[name=version]')||{}).content||'';
const D=await fetch('data/priser.json?v='+VER).then(r=>r.json());

const MD=['januar','februar','marts','april','maj','juni','juli','august','september','oktober','november','december'];
const mdKort=m=>MD[+m.slice(5)-1].slice(0,3)+'.';
const mdLang=m=>MD[+m.slice(5)-1]+' '+m.slice(0,4);
const kr=v=>Math.round(v).toLocaleString('da-DK')+' kr.';
const ENH={gram:'gram',ark:'ark',piller:'pille','stk.':'stk.'};
const enh=e=>'pr. '+(ENH[e]||e);

$('intro').textContent=`Medianpris i kroner pr. enhed for hvert stof pr. måned, ${mdLang(D.maaneder[0])} – ${mdLang(D.maaneder.at(-1))}. `+
 `Hver graf har sin egen skala, som starter ved 0. Tallet under hver måned (n) er antallet af registrerede priser bag medianen.`;

// "Pæne" akseværdier
function pænMax(v){const e=10**Math.floor(Math.log10(v)),f=v/e;return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e}

const tip=$('tip');
function visTip(html,x,y){tip.innerHTML=html;tip.hidden=false;
 const w=tip.offsetWidth,h=tip.offsetHeight;let L=x+14,T=y-h-10;
 if(L+w>innerWidth-8)L=x-w-14; if(T<8)T=y+16; tip.style.left=L+'px';tip.style.top=T+'px'}
const skjulTip=()=>{tip.hidden=true};

const NS='http://www.w3.org/2000/svg';
const el=(n,a,p)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);p&&p.appendChild(e);return e};

function tegn(boks,s){
 const svg=boks.querySelector('svg');svg.innerHTML='';
 const W=Math.max(220,boks.clientWidth-24),H=150,m={l:38,r:16,t:16,b:34};
 svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('height',H);
 const iw=W-m.l-m.r,ih=H-m.t-m.b,N=D.maaneder.length;
 const bw=iw/N,X=i=>m.l+bw*(i+.5);
 const maks=pænMax(Math.max(...s.punkter.map(p=>p.median))*1.1);
 const Y=v=>m.t+ih-(v/maks)*ih;
 // Gitter og y-akse (0, halv, max)
 [0,maks/2,maks].forEach(v=>{el('line',{class:v?'gl':'base',x1:m.l,x2:W-m.r,y1:Y(v),y2:Y(v)},svg);
  el('text',{class:'ylbl',x:m.l-6,y:Y(v)+3.5,'text-anchor':'end'},svg).textContent=Math.round(v).toLocaleString('da-DK')});
 const byMd={};s.punkter.forEach(p=>byMd[p.maaned]=p);
 // Månedsetiketter + n
 const xl=[],nl=[];
 D.maaneder.forEach((md,i)=>{const p=byMd[md];
  xl[i]=el('text',{class:'xlbl',x:X(i),y:H-18,'text-anchor':'middle'},svg);xl[i].textContent=mdKort(md);
  nl[i]=el('text',{class:'nlbl',x:X(i),y:H-5,'text-anchor':'middle'},svg);nl[i].textContent=p?'n '+p.n:'–'});
 // Linjestykker kun mellem på hinanden følgende måneder med data (brud ved tomme måneder)
 for(let i=1;i<N;i++){const a=byMd[D.maaneder[i-1]],b=byMd[D.maaneder[i]];
  if(a&&b)el('line',{class:'linje',x1:X(i-1),y1:Y(a.median),x2:X(i),y2:Y(b.median)},svg)}
 // Punkter
 const pk=[];D.maaneder.forEach((md,i)=>{const p=byMd[md];if(p)pk[i]=el('circle',{class:'pkt',cx:X(i),cy:Y(p.median),r:4.5},svg)});
 // Direkte værdietiket kun på seneste punkt
 const sidste=D.maaneder.map((md,i)=>[md,i]).filter(([md])=>byMd[md]).at(-1);
 if(sidste){const [md,i]=sidste;el('text',{class:'vlbl',x:X(i),y:Y(byMd[md].median)-9,'text-anchor':'middle'},svg).textContent=kr(byMd[md].median)}
 // Hover/fokus: hele månedskolonnen er mål (større end punktet)
 const kol=el('rect',{class:'kolonne',x:0,y:m.t,width:bw,height:ih,visibility:'hidden'},svg);
 svg.insertBefore(kol,svg.firstChild);
 D.maaneder.forEach((md,i)=>{const p=byMd[md];
  const txt=p?`<b>${kr(p.median)} ${enh(s.enhed)}</b>${s.stof}, ${mdLang(md)}<br><small>Median af ${p.n} ${p.n===1?'registreret pris':'registrerede priser'}</small>`
             :`<b>Ingen registreringer</b>${s.stof}, ${mdLang(md)}`;
  const label=p?`${s.stof}, ${mdLang(md)}: ${kr(p.median)} ${enh(s.enhed)}, median af ${p.n}`:`${s.stof}, ${mdLang(md)}: ingen registreringer`;
  const h=el('rect',{class:'hit',x:m.l+bw*i,y:0,width:bw,height:H,tabindex:0,role:'img','aria-label':label},svg);
  const til=(x,y)=>{kol.setAttribute('x',m.l+bw*i);kol.setAttribute('visibility','visible');xl[i].classList.add('aktiv');nl[i].classList.add('aktiv');pk[i]&&pk[i].classList.add('aktiv');visTip(txt,x,y)};
  const fra=()=>{kol.setAttribute('visibility','hidden');xl[i].classList.remove('aktiv');nl[i].classList.remove('aktiv');pk[i]&&pk[i].classList.remove('aktiv');skjulTip()};
  h.addEventListener('pointermove',e=>til(e.clientX,e.clientY));
  h.addEventListener('pointerleave',fra);
  h.addEventListener('focus',()=>{const r=h.getBoundingClientRect();til(r.left+r.width/2,r.top+(p?Y(p.median):H/2))});
  h.addEventListener('blur',fra);
 });
}

// Kort pr. stof i den rækkefølge, data angiver (rangeringen fra prisregistreringen)
const g=$('gitter');
const bokse=D.stoffer.map(s=>{const b=document.createElement('article');b.className='kort-stof';
 b.innerHTML=`<h3></h3><div class="enhed">Kroner ${enh(s.enhed)}</div><svg aria-hidden="false"></svg>`;
 b.querySelector('h3').textContent=s.stof;g.appendChild(b);return [b,s]});
const tegnAlle=()=>bokse.forEach(([b,s])=>tegn(b,s));
tegnAlle();let t;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(tegnAlle,120)});

// Tabelvisning (samme tal som graferne)
const tv=$('tabel-vis');
tv.innerHTML=`<table><caption>Medianpris pr. enhed (kr.) og antal registrerede priser (n)</caption><thead><tr><th>Stof</th><th>Enhed</th>${D.maaneder.map(m=>`<th style="text-align:right">${mdLang(m)}</th>`).join('')}</tr></thead><tbody></tbody></table>`+
 `<p class="fod">Medianer er afrundet til hele kroner. – = ingen registreringer i måneden.</p>`;
const tb=tv.querySelector('tbody');
D.stoffer.forEach(s=>{const byMd={};s.punkter.forEach(p=>byMd[p.maaned]=p);const tr=document.createElement('tr');
 tr.innerHTML=`<td></td><td>${enh(s.enhed)}</td>`+D.maaneder.map(m=>{const p=byMd[m];return `<td class="n">${p?`${kr(p.median)}<small>n ${p.n}</small>`:'–'}</td>`}).join('');
 tr.firstChild.textContent=s.stof;tb.appendChild(tr)});

// Faner
const faner={graf:[$('fane-graf'),$('graf-vis')],tabel:[$('fane-tabel'),tv]};
Object.entries(faner).forEach(([k,[btn]])=>btn.addEventListener('click',()=>{
 Object.entries(faner).forEach(([k2,[b,p]])=>{b.setAttribute('aria-selected',k2===k);p.hidden=k2!==k});
 if(k==='graf')tegnAlle()}));

// Om data – tal hentes fra datafilen, så teksten følger med, når data opdateres
$('om-tekst').innerHTML=`
<p>Priserne er indsamlet netnografisk af Det Kriminologiske Observatorium fra menuer på Snapchat i perioden ${mdLang(D.maaneder[0])} – ${mdLang(D.maaneder.at(-1))}. Datasættet rummer ${D.antal_registreringer} registrerede priser fra ${D.antal_menuer} menuer.</p>
<p>Hver pris er registreret med stof, mængde, enhed og pris i kroner. Enhedsprisen er prisen divideret med mængden.</p>
<p>Graferne viser medianen af enhedspriserne for hvert stof i hver kalendermåned. Alle registrerede priser indgår, også når der kun er én pris i en måned. Tallet n under hver måned er antallet af priser bag medianen. Måneder uden registreringer står tomme, og linjen er brudt dér.</p>
<p>Priserne er udbudspriser fra menuer, ikke priser fra gennemførte handler. Alle mængder indgår; da enhedsprisen ofte er lavere ved større mængder, påvirker fordelingen af mængder medianen.</p>
<p>Siden viser ingen profiler, billeder, citater eller geografi.</p>`;
$('om-knap').addEventListener('click',()=>$('om').showModal());
})();
