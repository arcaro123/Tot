
/* UI and statistics — separate from simulation. */
let notices42=[],noticeOpen42=false;
function esc42(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function recordNotice42(t){let msg=String(t);if(notices42[0]?.text===msg&&notices42[0]?.day===s.day)return;notices42.unshift({text:msg,day:s.day});notices42=notices42.slice(0,25);if(noticeOpen42)renderNotices42();}
function renderNotices42(){let e=$('noticeList42');if(e)e.innerHTML=notices42.length?notices42.map(n=>'<article><small>Dia '+n.day+'</small><div>'+esc42(n.text)+'</div></article>').join(''):'<p class="small">Encara no hi ha avisos.</p>';}
function refreshUI42(){syncTutorial46();refreshNav44();let b=$('council42'),z=$('zoomValue42');if(b){let n=state34().events.length,v='Consell'+(n?' · '+n:'');if(b.textContent!==v)b.textContent=v;b.classList.toggle('pending42',n>0);}if(z){let v=view==='world'?'Atles':Math.round((view==='visit'?foreignCamera.z:planning?planZoom:cam.z)*100)+'%';if(z.textContent!==v)z.textContent=v;}}
function initUI42(){initNav44();initTutorial46();
 $('council42').onclick=()=>selectTab('council');
 $('notice42').onclick=()=>{noticeOpen42=!noticeOpen42;$('notices42').hidden=!noticeOpen42;$('notice42').setAttribute('aria-expanded',String(noticeOpen42));if(noticeOpen42)renderNotices42();};
 $('closeNotices42').onclick=()=>{noticeOpen42=false;$('notices42').hidden=true;$('notice42').setAttribute('aria-expanded','false');};
 $('clearNotices42').onclick=()=>{notices42=[];renderNotices42();};
 $('cameraReset42').onclick=()=>{if(view==='world'){atlasPan33.x=atlasPan33.y=0;}else if(view==='visit')centerForeign();else{cam.z=1.48;center();}refreshUI42();};
 $('cameraHelp42').onclick=()=>toast('Clic: seleccionar · Arrossegar: moure · Roda: zoom · WASD o fletxes: desplaçar.');
 refreshUI42();
}
function economicChart42(k){
 let samples=(s.ledger||[]).filter(d=>Number.isFinite(Number(d.balance?.[k]))).slice(-29).map(d=>({day:d.day,v:Number(d.balance[k])}));samples.push({day:s.day,v:Number(s[k])||0});
 let r=rateEstimate(),inc=Number(r.plus[k])||0,out=Number(r.minus[k])||0,net=inc-out,m=Math.max(1,inc,out),hi=Math.max(1,...samples.map(d=>d.v)),lo=Math.min(0,...samples.map(d=>d.v)),px=i=>14+i*232/Math.max(1,samples.length-1),py=v=>78-(v-lo)*62/Math.max(1,hi-lo),last=samples.at(-1),first=samples[0],pts=samples.map((d,i)=>px(i)+','+py(d.v)).join(' ');
 return '<section class="panel metrics42"><div class="tag">OBSERVATORI ECONÒMIC · '+esc42(names[k])+'</div><h3>'+Math.floor(last.v)+' <small>en existències</small></h3><div class="statTiles42"><div><small>Entrades/dia</small><b class="good">+'+fmtRate(inc)+'</b></div><div><small>Sortides/dia</small><b>−'+fmtRate(out)+'</b></div><div><small>Previsió neta</small><b class="'+(net>=0?'good':'bad')+'">'+(net>=0?'+':'')+fmtRate(net)+'</b></div></div><div class="bar42"><i style="width:'+inc/m*100+'%"></i></div><div class="bar42 expense42"><i style="width:'+out/m*100+'%"></i></div><svg viewBox="0 0 260 95" role="img" aria-label="Historial real de '+esc42(names[k])+'"><path d="M14 16H246M14 47H246M14 78H246" stroke="#b9af8b" stroke-opacity=".2" stroke-dasharray="3 4" fill="none"/><polyline points="'+pts+'" fill="none" stroke="#d5b978" stroke-width="2.5"/><circle cx="'+px(samples.length-1)+'" cy="'+py(last.v)+'" r="3" fill="#f1d79b"/></svg><div class="line small"><span>Dia '+first.day+'</span><span>Dia '+last.day+'</span></div><p class="small">'+(samples.length<2?'L’historial es formarà al final de cada dia.':'Canvi: '+(last.v>=first.v?'+':'')+fmtRate(last.v-first.v))+' · Fins a 30 dies.</p></section>';
}
function buildingBrief42(){if(tab!=='detail'||selected===null||pending||movePlan)return '';let b=s.buildings[selected];if(!b)return '';let d=defs[b.type];if(!d)return '';let role=b.ruin?'Ruïna · necessita restauració':b.project?'Obra en curs':'Edifici operatiu',flow=x=>Object.entries(x||{}).map(([k,n])=>esc42(names[k]||k)+' '+n).join(' · ')||'—';return '<section class="panel brief42"><div class="tag">'+role+'</div><h3>'+esc42(d.n)+' · nivell '+(b.level||1)+'</h3><p>'+esc42(d.desc)+'</p><div class="line small"><span>Parcel·la</span><b>'+sizeLabel(buildingSize(b))+'</b></div>'+(d.jobs?'<div class="line small"><span>Personal base</span><b>'+d.jobs+'</b></div>':'')+(d.input?'<p class="small">Consum base/dia: '+flow(d.input)+'</p>':'')+(d.out?'<p class="small">Producció base/dia: '+flow(d.out)+'</p>':'')+'<p class="small">Cost base: '+flow(d.cost)+'</p></section>';}
function enrichSide42(){let e=$('side');if(!e)return;if(tab==='economy'){let k=Object.hasOwn(names,resourceFocus)?resourceFocus:'gold',q=$('resourceSelect30');if(q)q.insertAdjacentHTML('afterend',economicChart42(k));}else if(tab==='detail'){let h=buildingBrief42();if(h)e.insertAdjacentHTML('afterbegin',h);}}

/* Original buttons retain their IDs and handlers; dropdowns only control presentation. */
function initNav44(){
 const root=$('nav44');if(!root)return;
 const groups=[...root.querySelectorAll('.navGroup44')];
 const close=()=>{for(const group of groups){group.querySelector('.navTrigger44').setAttribute('aria-expanded','false');group.querySelector('.navPanel44').hidden=true;}};
 for(const group of groups){
  const trigger=group.querySelector('.navTrigger44'),panel=group.querySelector('.navPanel44');
  trigger.addEventListener('click',()=>{let open=panel.hidden;close();if(open){root.style.setProperty('--navTop44',Math.round(root.getBoundingClientRect().bottom+8)+'px');panel.hidden=false;trigger.setAttribute('aria-expanded','true');}});
  panel.addEventListener('click',ev=>{if(ev.target.closest('button'))close();});
 }
 document.addEventListener('pointerdown',ev=>{if(!root.contains(ev.target))close();});
 window.addEventListener('keydown',ev=>{if(ev.key!=='Escape')return;let open=groups.find(g=>!g.querySelector('.navPanel44').hidden);if(open){ev.preventDefault();ev.stopImmediatePropagation();close();open.querySelector('.navTrigger44').focus();}},true);
}
function refreshNav44(){
 let root=$('nav44');if(!root)return;
 let n=state34().events.length,b=$('navCouncilCount44');if(b){let v=String(n);if(b.textContent!==v)b.textContent=v;b.hidden=!n;}
 let v=view==='world'?'Món':view==='visit'?'Visita':planning?(zenith?'Zenital':'Urbanisme'):'Isomètrica';
 let label=$('navTrigger-vista')?.querySelector('.navName44');if(label&&label.textContent!==v)label.textContent=v;
 $('navTrigger-vista')?.classList.toggle('current44',true);
 $('navTrigger-poble')?.classList.toggle('current44',!!(planning&&!zenith||$('townPanel')?.classList.contains('open')||document.querySelector('.layout')?.classList.contains('build-open')));
 $('navTrigger-govern')?.classList.toggle('current44',!!$('infoPanel')?.classList.contains('open')||noticeOpen42);
}
