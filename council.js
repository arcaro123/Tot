/* Council: persistent proposals and decisions, no interrupting popups. */
const eventTypes34=[
 {id:'harvest',title:'Collita abundant',body:'Els pagesos ofereixen un excedent. Reserva-lo per a l’hivern o ven-ne una part.',options:[['stock','Emmagatzemar 12 aliments'],['sell','Vendre excedent · +8 or']]},
 {id:'rain',title:'Camins enfangats',body:'Les pluges han complicat el transport. Pots destinar fusta a les reparacions.',options:[['repair','Reparar · 4 fusta'],['wait','Esperar · +1 dia a caravanes']]},
 {id:'shortage',title:'Mala collita',body:'La producció de la vall ha estat inferior a la prevista. Una ajuda d’emergència reduirà la pèrdua.',options:[['aid','Comprar ajuda · 8 or'],['wait','Assumir la pèrdua de 8 aliments']]},
 {id:'artisan',title:'Artesà itinerant',body:'Un artesà ofereix formar els treballadors del poble i compartir tècniques.',options:[['hire','Formació · 12 or'],['wait','Deixar-lo marxar']]},
 {id:'merchant',title:'Oportunitat comercial',body:'Un mercader de pas vol canviar fusta per or.',options:[['trade','Vendre 6 fusta · +15 or'],['wait','Rebutjar l’oferta']]},
 {id:'community',title:'Trobada de veïns',body:'Els habitants proposen una petita celebració comunitària.',options:[['party','Celebrar · 6 or i 3 aliments'],['wait','Ajornar']]},
 {id:'gift',title:'Regal d’un poble veí',body:'Un emissari porta recursos i ofereix reforçar l’amistat entre territoris.',options:[['gift','Acceptar 8 pedra'],['prestige','Prioritzar relacions · +3 prestigi']]}
];
function recordCouncil34(text){let v=state34();v.history.unshift('Dia '+s.day+' · '+text);v.history=v.history.slice(0,20);s.eventHistory.unshift('Dia '+s.day+' · '+text);s.eventHistory=s.eventHistory.slice(0,12);log(text);dirty=true}
function eventDay34(){let v=state34();proposalDay42(v);for(let q of v.events.slice())if(s.day>q.until)resolveEvent34(q.id,'wait',true);if(s.pop<2||s.day%3!==0||v.events.length>=3||v.lastEvent===s.day)return;v.lastEvent=s.day;let options=eventTypes34.filter(e=>!e.policy42&&(e.id!=='rain'||s.caravans.length));let e=options[Math.floor(hash(s.day,s.nextResident||1,3408)*options.length)];v.events.push({id:s.day+'-'+e.id,type:e.id,until:s.day+3});recordCouncil34('Nou esdeveniment: '+e.title+' · Consell de govern')}
function resolveEvent34(id,choice,automatic=false){let v=state34(),q=v.events.find(q=>q.id===id);if(!q)return;let e=eventTypes34.find(e=>e.id===q.type);if(!e)return;if(e.policy42)return resolveProposal42(v,q,e,choice,automatic);let before=resourceSnapshot(),outcome='';if(!automatic&&!e.options.some(([key])=>key===choice))return;
 function cost(c){if(!enough(c)){toast('No hi ha prou recursos per aplicar aquesta decisió.');return false}pay(c);return true}
 if(q.type==='harvest'){if(choice==='sell'){s.gold+=8;outcome='Excedent venut: +8 or'}else{s.food+=12;outcome='Collita reservada: +12 aliments'}}
 else if(q.type==='rain'){if(choice==='repair'){if(!cost({wood:4}))return;outcome='Camins reparats'}else{for(let c of s.caravans)c.left++;outcome='Caravanes retardades un dia'}}
 else if(q.type==='shortage'){if(choice==='aid'){if(!cost({gold:8}))return;s.food=Math.max(0,s.food-2);outcome='Ajuda comprada: pèrdua limitada a 2 aliments'}else{s.food=Math.max(0,s.food-8);outcome='Mala collita: fins a 8 aliments perduts'}}
 else if(q.type==='artisan'&&choice==='hire'){if(!cost({gold:12}))return;let n=0;for(let [id,j] of Object.entries(s.jobsByPerson)){if(!s.residents.includes(+id)||!j.role)continue;let x=v.xp[id]||(v.xp[id]={}),role=profession34(j.role);x[role]=xp34(id,role)+10;n++}outcome='Formació: +10 hores d’experiència per a '+n+' treballadors'}
 else if(q.type==='merchant'&&choice==='trade'){if(!cost({wood:6}))return;s.gold+=15;outcome='Venda comercial: +15 or'}
 else if(q.type==='community'&&choice==='party'){if(!cost({gold:6,food:3}))return;civic().communityUntil=s.day+2;s.rep+=1;outcome='Trobada celebrada: +1 prestigi i benestar temporal'}
 else if(q.type==='gift'){if(choice==='prestige'){s.rep+=3;outcome='Relacions reforçades: +3 prestigi'}else if(choice==='gift'){s.stone+=8;outcome='Regal acceptat: +8 pedra'}else outcome='Regal no reclamat'}
 else outcome='Oportunitat ajornada';
 v.events=v.events.filter(x=>x!==q);recordCouncil34(e.title+' · '+outcome);if(!automatic){limitStorage(before);save(false);update()}
}
function councilSummary34(){let n=state34().events.length;return '<div class="panel"><h3>Consell de govern</h3>'+lineInfo('Esdeveniments pendents',n)+'<button class="wide" data-nav30="council">Obrir consell</button></div>'}
function renderCouncil34(){markTab('council');let v=state34(),st=stat(),r=rateEstimate(),e=$('side'),proposals=[];
 if(s.food<foodReserve()*2)proposals.push(['Proveïments','La reserva alimentària és baixa. Prioritza les granges i els cultius.','economy']);
 if(!hasYard32()||buildBlock33())proposals.push(['Obres','No hi ha constructors operatius. Revisa la plantilla.','staff']);
 if(st.beds<=s.pop+childCount())proposals.push(['Habitatge','No queden places lliures. Planifica nous habitatges.','growth']);
 if((r.plus.gold||0)<(r.minus.gold||0))proposals.push(['Tresoreria','Les despeses previstes superen els ingressos. Revisa el pressupost.','economy']);
 if(civic().requests.length||s.society.requests.length)proposals.push(['Benestar','Hi ha peticions dels habitants pendents de resposta.','municipal']);
 if(s.pop>=16&&!count('school'))proposals.push(['Educació','Una escola accelera la formació dels futurs adults i millora l’experiència laboral.','families']);if(s.pop>=20&&!count('nursery')&&count('wood'))proposals.push(['Boscos','Construeix un viver forestal per repoblar les zones talades.','forest36']);if(s.pop>=25&&!staffed('townhall'))proposals.push(['Ocupació','Un Ajuntament operatiu permet consultar vacants i gestionar les sol·licituds de feina.','employment36']);if(s.pop>=30&&!staffed('theatre'))proposals.push(['Cultura','Un teatre amb artistes augmenta el benestar i genera ingressos per les entrades.','catalog']);if(s.pop>=45&&!staffed('hospital'))proposals.push(['Salut','L’hospital atén més pacients i cobreix una zona més àmplia que la infermeria.','catalog']);if(!proposals.length)proposals.push(['Tresoreria','El poble està estable. Revisa oportunitats comercials o nous desbloquejos.','growth']);
 e.innerHTML='<div class="heading">Consell de govern</div>'+forecastLink36()+'<p class="small">Els consellers revisen la situació actual. Les decisions tenen efectes reals; no apareixen avisos enmig del mapa.</p>'+proposals.map(([n,t,tab])=>'<div class="panel council34"><div class="tag">Conselleria · '+n+'</div><p>'+t+'</p><button class="wide" data-nav30="'+tab+'">Revisar proposta</button></div>').join('')+'<div class="heading">Decisions pendents · '+v.events.length+'</div>'+(v.events.length?v.events.map(q=>{let ev=eventTypes34.find(x=>x.id===q.type);if(!ev)return '';return '<div class="panel council34"><h3>'+ev.title+'</h3><p>'+ev.body+'</p><p class="small">Termini: dia '+q.until+'</p>'+ev.options.map(([key,label])=>'<button class="wide '+(key==='accept'?'primary':key==='reject'?'proposalReject42':'')+'" data-event34="'+q.id+'" data-choice34="'+key+'">'+label+'</button>').join('')+'</div>'}).join(''):'<p class="small">Cap esdeveniment pendent.</p>')+'<div class="heading">Actes del consell</div>'+v.history.map(t=>'<p class="panel small">'+t+'</p>').join('');
 e.querySelectorAll('[data-event34]').forEach(b=>b.onclick=()=>resolveEvent34(b.dataset.event34,b.dataset.choice34))
}



/* Persistent proposals with explicit, negotiated alternatives. */
const policies42=[
 ['grainReserve','Reserva alimentària','Els pagesos proposen una reserva contra l’escassetat.',()=>s.food<foodReserve()*3,'18 or per 24 aliments',{gold:18},{food:24},'9 or per 11 aliments',{gold:9},{food:11}],
 ['sawmillOffer','Contracte de fusteria','Els comerciants volen comprar fusta.',()=>s.wood>=6,'12 fusta per 24 or',{wood:12},{gold:24},'6 fusta per 11 or',{wood:6},{gold:11}],
 ['stoneSupply','Subministrament de pedra','Un proveïdor ofereix pedra per a les obres.',()=>s.stone<45,'20 or per 20 pedra',{gold:20},{stone:20},'10 or per 9 pedra',{gold:10},{stone:9}],
 ['neighbourFair','Fira de la vall','Els veïns sol·liciten una celebració comunitària.',()=>s.pop>=4,'14 or i 6 aliments · +3 prestigi',{gold:14,food:6},{rep:3,community:4},'6 or i 3 aliments · +1 prestigi',{gold:6,food:3},{rep:1,community:2}],
 ['workshopTools','Comanda d’artesans','Els tallers demanen mercaderies.',()=>s.pop>=6&&s.goods<25,'24 or per 12 mercaderies',{gold:24},{goods:12},'12 or per 5 mercaderies',{gold:12},{goods:5}],
 ['grainMerchant','Oferta de cereals','Un mercader ofereix gra per als molins.',()=>s.grain<40,'14 or per 24 gra',{gold:14},{grain:24},'7 or per 11 gra',{gold:7},{grain:11}],
 ['relief','Ajuda a les famílies','El consell proposa repartir diners directament entre els residents.',()=>s.pop>=4&&stat().happy<75,'20 or repartits · +2 prestigi',{gold:20},{rep:2,relief:20},'8 or repartits · +1 prestigi',{gold:8},{rep:1,relief:8}],
 ['woodSupply','Proveïment forestal','Un proveïdor exterior ofereix fusta.',()=>s.wood<35,'20 or per 24 fusta',{gold:20},{wood:24},'10 or per 11 fusta',{gold:10},{wood:11}],
 ['breadOffer','Proveïment de pa','Un forn veí ofereix pa per a les famílies.',()=>s.pop>=8&&s.bread<18,'16 or per 18 pa',{gold:16},{bread:18},'8 or per 8 pa',{gold:8},{bread:8}],
 ['stoneTrade','Venda a constructors veïns','Una vila veïna busca pedra.',()=>s.stone>=25,'16 pedra per 30 or',{stone:16},{gold:30},'8 pedra per 14 or',{stone:8},{gold:14}]
].map(([id,title,body,eligible,a,ac,ar,b,bc,br])=>({id,title,body,eligible,policy42:true,choices:[['accept','Acceptar · '+a,ac,ar],['adjust','Ajustar · '+b,bc,br],['reject','Denegar · sense despesa',{},{}]],options:[['accept','Acceptar · '+a],['adjust','Ajustar · '+b],['reject','Denegar · sense despesa']]}));
for(const p of policies42)eventTypes34.push(p);
function proposalDay42(v){
 if(s.pop<2||v.events.length>=4||v.lastPolicy42===s.day)return;
 v.lastPolicy42=s.day;v.policyCooldown42=v.policyCooldown42||{};
 let pool=policies42.filter(p=>p.eligible()&&!v.events.some(q=>q.type===p.id)&&(v.policyCooldown42[p.id]??-10)<=s.day-6);
 if(!pool.length)return;let p=pool[Math.floor(hash(s.day,s.pop,4242)*pool.length)];
 v.policyCooldown42[p.id]=s.day;v.events.push({id:'p42-'+s.day+'-'+p.id,type:p.id,until:s.day+4});recordCouncil34('Nova proposta: '+p.title);
}
function resolveProposal42(v,q,e,choice,automatic){
 const c=e.choices.find(c=>c[0]===(automatic?'reject':choice));if(!c)return;
 const [key,label,cost,reward]=c;if(!enough(cost)){toast('No hi ha prou recursos. Ajusta o denega la proposta.');return;}
 const before=resourceSnapshot();pay(cost);
 for(const [k,n] of Object.entries(reward)){
  if(k==='community')civic().communityUntil=Math.max(civic().communityUntil||0,s.day+n);
  else if(k==='relief'){if(s.residents.length)for(const id of s.residents)s.society.wallets[id]=(Number(s.society.wallets[id])||0)+n/s.residents.length;}
  else s[k]=(Number(s[k])||0)+n;
 }
 limitStorage(before);v.events=v.events.filter(x=>x!==q);recordCouncil34(e.title+' · '+(automatic?'Termini vençut':label));
 if(!automatic){save(false);update();toast('Decisió registrada al consell.');}
}
