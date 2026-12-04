
/* Guided onboarding: progress is earned through actual game actions, not a Next button. */
const tutorialSteps46=[
 ['⌂','Inspecciona la casa de govern','Clica la casa de govern marcada al mapa.','És el centre del poble. Seleccionar edificis permet consultar-ne l’estat, les funcions i les millores.','controls'],
 ['◈','Consulta els aliments','Clica Aliments a la barra superior.','El balanç diari mostra si produeixes prou menjar per alimentar els habitants. Sense reserves, el poble no pot créixer.','resources'],
 ['⚒','Tria un habitatge','Obre Poble → Construcció i selecciona Casa.','Els habitatges donen espai a noves famílies. Necessites places lliures per augmentar la població.','build'],
 ['▧','Escull una parcel·la','Clica la parcel·la marcada o qualsevol altra parcel·la vàlida.','Un habitatge necessita terreny lliure. La previsualització permet comprovar la ubicació abans de gastar materials.','build'],
 ['✓','Confirma la construcció','Prem Confirmar construcció al panell de la dreta.','En confirmar es paguen els materials i es crea una obra. L’edifici encara no està acabat.','build'],
 ['♟','Assigna obrers','Prem + per assignar almenys un obrer i després confirma l’equip.','Una obra sense equip no avança. Els obrers de la constructora han d’arribar al lloc durant la jornada laboral.','people'],
 ['◷','Reprèn el temps','Prem ▶ a la barra superior per reprendre la simulació.','La producció i les obres progressen amb el temps. Pots canviar la velocitat amb el botó 1×–4×.','controls'],
 ['♜','Consulta el consell','Obre Govern → Consell.','Les propostes poden tenir costos, beneficis i terminis. Pots acceptar, ajustar o denegar les que ofereixen aquestes opcions.','society'],
 ['▱','Aprèn a consultar la guia','Obre Sistema → Guia, o el botó de guia d’aquest pas. Després tanca-la.','La guia explica recursos, personal, comerç, construcció i altres mecàniques. Sempre la pots consultar sense perdre el progrés.','start'],
 ['✓','Ja pots governar','Prem Finalitzar tutorial.','Prioritza aliments, habitatges i personal. Consulta Govern → Objectius quan no sàpigues què fer després.','start']
];
let tutorialCollapsed46=false,tutorialRendered46=-2,tutorialHint47='',tutorialMark47=null,tutorialSite47=null,tutorialLastScroll47='';
function tutorialIndex46(){
 if(!s)return -1;
 if(s.tutorialVersion47!==1){if(Number.isInteger(s.tutorial46)&&s.tutorial46>=0&&s.tutorial46<7){s.tutorial46=0;s.tutorialVersion47=1;}else return -1;}
 let i=s.tutorial46;return Number.isInteger(i)&&i>=0&&i<tutorialSteps46.length?i:-1;
}
function tutorialActive47(){return activeSlot35!==null&&tutorialIndex46()>=0&&$('story').classList.contains('hide')&&$('guideModal').classList.contains('hide');}
function tutorialHouseKey47(){let p=s.tutorialHouse47;if(!Array.isArray(p))return null;let x=p[0]-worldX,y=p[1]-worldY;return valid(x,y)?ix(x,y):null;}
function tutorialBuilt47(k){if(activeSlot35!==null&&tutorialIndex46()===4&&s.buildings[k]?.type==='house'){s.tutorialHouse47=[k%W+worldX,Math.floor(k/W)+worldY];}}
function tutorialGuideOpened47(){if(activeSlot35!==null&&tutorialIndex46()===8){s.tutorialGuide47=true;save(false);}}
function tutorialDone47(i){
 let k=tutorialHouseKey47(),b=k==null?null:s.buildings[k];
 switch(i){
 case 0:return tab==='detail'&&selected!==null&&s.buildings[selected]?.type==='hall';
 case 1:return tab==='economy'&&resourceFocus==='food';
 case 2:return view==='local'&&tool==='house';
 case 3:return pending?.type==='house';
 case 4:return b?.type==='house'&&!!b.project;
 case 5:return b?.type==='house'&&(!b.project||b.project.crew>=1);
 case 6:return !paused;
 case 7:return tab==='council'&&$('infoPanel').classList.contains('open');
 case 8:return s.tutorialGuide47===true;
 default:return false;
 }
}
function setTutorial46(i){
 if(!Number.isInteger(i)||i<0||i>tutorialSteps46.length)return;
 s.tutorialVersion47=1;s.tutorial46=i;tutorialRendered46=-2;tutorialSite47=null;tutorialLastScroll47='';save(false);
 if(i===tutorialSteps46.length){clearTutorialMark47();$('tutorial46').hidden=true;toast('Tutorial finalitzat. Consulta Sistema → Guia sempre que ho necessitis.');}
}
function advanceTutorial47(){
 let i=tutorialIndex46();
 if(i===4&&!pending&&!s.tutorialHouse47){setTutorial46(3);return;}
 if(i===5){let k=tutorialHouseKey47();if(k==null||s.buildings[k]?.type!=='house'){delete s.tutorialHouse47;setTutorial46(2);return;}}
 if(tutorialDone47(i))setTutorial46(i+1);
}
function clearTutorialMark47(){if(tutorialMark47){tutorialMark47.classList.remove('tutorialTarget47');tutorialMark47=null;}}
function tutorialMenuTarget47(group,id){let p=$('navPanel-'+group);return p&&!p.hidden?$(id):$('navTrigger-'+group);}
function tutorialSuggested47(){if(tutorialSite47!=null&&valid(tutorialSite47%W,Math.floor(tutorialSite47/W))&&!placementIssue(tutorialSite47,'house'))return tutorialSite47;tutorialSite47=freeCell(15,14,'house');return tutorialSite47;}
function tutorialMapKey47(i){if(i===0)return findBuilding('hall');if(i===3&&tool==='house')return tutorialSuggested47();if(i===5&&(selected!==tutorialHouseKey47()||tab!=='detail'||!$('infoPanel').classList.contains('open')))return tutorialHouseKey47();return null;}
function tutorialCenter47(){let k=tutorialMapKey47(tutorialIndex46());if(k==null)return;let n=tutorialIndex46()===3?defaultSize('house'):buildingSize(s.buildings[k]||{type:'house'});if(planning){let g=planGeom();planX+=CW/2-(g.x+(k%W+n/2)*g.u);planY+=CH/2-(g.y+(Math.floor(k/W)+n/2)*g.u);}else{let [x,y]=worldIso(k%W+worldX+(n-1)/2,Math.floor(k/W)+worldY+(n-1)/2);cam.x=-x*cam.z;cam.y=-y*cam.z;}}
function tutorialTarget47(i){
 let k=tutorialHouseKey47(),b=k==null?null:s.buildings[k];
 if(i===1)return $('resources')?.querySelector('[data-resource47="food"]');
 if(i===2||(i===3&&tool!=='house')){
  if(!$('toolbar')?.getClientRects().length)return tutorialMenuTarget47('poble','toggleBuild');
  return $('toolbar').querySelector('[data-build-type="house"]')||$('toolbar').querySelector('[data-category47="homes"]');
 }
 if(i===4)return $('confirmPlacement');
 if(i===5&&selected===k&&tab==='detail'&&$('infoPanel').classList.contains('open')&&b?.project){if(b.project.want<1){if(crewLimit32(k)<1)return $('yard30');return $('moreBuilder');}return $('confirmCrew');}
 if(i===6)return $('pause');
 if(i===7)return tutorialMenuTarget47('govern','council42');
 if(i===8)return tutorialMenuTarget47('sistema','guideBtn');
 if(i===9)return $('tutorialFinish47');
 return null;
}
function tutorialInstruction47(i){
 if(i===3&&tool!=='house')return 'Torna a obrir Construcció i selecciona Casa; després clica una parcel·la.';
 if(i===5){let k=tutorialHouseKey47(),b=k==null?null:s.buildings[k];if(selected!==k||tab!=='detail'||!$('infoPanel').classList.contains('open'))return 'Clica l’obra de la casa marcada al mapa per obrir el seu equip.';if(b?.project&&b.project.want<1&&crewLimit32(k)<1)return 'No hi ha obrers disponibles. Obre la constructora, assigna-hi personal lliure o allibera obrers d’una altra obra; torna a seleccionar la casa.';if(b?.project?.want>=1)return 'Ara prem Confirmar equip perquè l’assignació sigui efectiva.';}
 return tutorialSteps46[i][2];
}
function syncTutorial46(){
 let el=$('tutorial46');if(!el)return;
 let visible=tutorialActive47();el.hidden=!visible;
 if(!visible){clearTutorialMark47();return;}
 advanceTutorial47();let i=tutorialIndex46();if(i<0){el.hidden=true;return;}
 if(tutorialRendered46!==i){tutorialRendered46=i;renderTutorial46();}
 let msg=tutorialInstruction47(i);if(msg!==tutorialHint47){tutorialHint47=msg;let p=$('tutorialInstruction47');if(p)p.textContent=msg;}
 let target=tutorialTarget47(i);
 if(target!==tutorialMark47){clearTutorialMark47();tutorialMark47=target;if(target){target.classList.add('tutorialTarget47');if(target.getClientRects().length&&target.closest('#side,#toolbar,#resources')){let key=i+':'+(target.id||target.dataset.buildType||target.dataset.resource47||target.dataset.category47||'');if(key!==tutorialLastScroll47){tutorialLastScroll47=key;target.scrollIntoView({block:'nearest',inline:'nearest'});}}}}
 let center=$('tutorialCenter47');if(center)center.hidden=tutorialMapKey47(i)==null;
}
function renderTutorial46(){
 const el=$('tutorial46'),i=tutorialIndex46();if(!el||i<0)return;const [icon,title,task,why,guide]=tutorialSteps46[i],n=tutorialSteps46.length;
 tutorialHint47=tutorialInstruction47(i);el.classList.toggle('collapsed46',tutorialCollapsed46);
 el.innerHTML='<header class="tutorialHead46"><div class="tutorialIcon46" aria-hidden="true">'+icon+'</div><div><div class="tutorialKicker46">TUTORIAL GUIAT · '+(i+1)+' / '+n+'</div><h3>'+esc42(title)+'</h3></div><button id="tutorialCollapse46" aria-label="Minimitzar o expandir tutorial">'+(tutorialCollapsed46?'+':'−')+'</button></header><div class="tutorialContent46"><div class="tutorialProgress46" role="progressbar" aria-valuenow="'+(i+1)+'" aria-valuemin="0" aria-valuemax="'+n+'"><i style="width:'+((i+1)/n*100)+'%"></i></div><div class="tutorialTask46"><b>QUÈ HAS DE FER?</b><p id="tutorialInstruction47">'+esc42(tutorialHint47)+'</p><button id="tutorialCenter47" class="wide" hidden>⌖ Centrar l’objectiu al mapa</button></div><div class="tutorialWhy47"><b>PER QUÈ HO FEM?</b><p>'+esc42(why)+'</p></div><p class="tutorialStatus47">'+(i===n-1?'✓ Accions bàsiques completades.':'◉ Completa l’acció marcada per avançar.')+'</p><button id="tutorialGuide46" class="wide tutorialGuide46">▱ Consultar la guia</button>'+(i===n-1?'<button id="tutorialFinish47" class="primary wide">Finalitzar tutorial</button>':'')+'<button id="tutorialSkip46" class="tutorialSkip46">Sortir del tutorial</button></div>';
 $('tutorialCollapse46').onclick=()=>{tutorialCollapsed46=!tutorialCollapsed46;renderTutorial46();};$('tutorialCenter47').onclick=tutorialCenter47;
 $('tutorialGuide46').onclick=()=>{guidePage=guide;$('guideBtn').click();syncTutorial46();};
 if($('tutorialFinish47'))$('tutorialFinish47').onclick=()=>setTutorial46(n);
 $('tutorialSkip46').onclick=()=>realmConfirm('Sortir del tutorial?','Els passos no completats quedaran pendents. Pots reiniciar el tutorial des de Sistema.','Sortir del tutorial',()=>setTutorial46(n));
}
function drawTutorial47(){
 if(!tutorialActive47()||view!=='local')return;let i=tutorialIndex46(),k=tutorialMapKey47(i);if(k==null)return;
 let n=i===3?defaultSize('house'):buildingSize(s.buildings[k]||{type:'house'}),pts;
 if(planning){let g=planGeom(),a=g.x+k%W*g.u,b=g.y+Math.floor(k/W)*g.u,w=n*g.u;pts=[[a,b],[a+w,b],[a+w,b+w],[a,b+w]];}
 else{let x=k%W+worldX,y=Math.floor(k/W)+worldY;pts=[[x-.5,y-.5],[x+n-.5,y-.5],[x+n-.5,y+n-.5],[x-.5,y+n-.5]].map(([a,b])=>{let [px,py]=worldIso(a,b);return [CW/2+cam.x+px*cam.z,CH/2+cam.y+py*cam.z];});}
 let x=pts.reduce((a,p)=>a+p[0],0)/4,y=Math.min(...pts.map(p=>p[1]));ctx.save();ctx.beginPath();pts.forEach(([a,b],j)=>j?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fillStyle='#ffdc6b35';ctx.fill();ctx.strokeStyle='#ffdf86';ctx.lineWidth=2.5;ctx.stroke();ctx.fillStyle='#ffdf86';ctx.beginPath();ctx.moveTo(x-7,y-14);ctx.lineTo(x+7,y-14);ctx.lineTo(x,y-3);ctx.closePath();ctx.fill();ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.strokeStyle='#17251f';ctx.lineWidth=3;let label=i===3?'PARCEL·LA':i===5?'OBRA':'CASA DE GOVERN';ctx.strokeText(label,x,y-19);ctx.fillText(label,x,y-19);ctx.restore();
}
function restartTutorial46(){if(introLocked()){toast('Acaba primer el tutorial inicial.');return;}if(batch.length){toast('Confirma o cancel·la les obres múltiples abans de començar.');return;}delete s.tutorialHouse47;delete s.tutorialGuide47;setTutorial46(0);setView('local');leavePlan();setTool('select');selected=null;pause(true);tutorialCollapsed46=false;syncTutorial46();}
function resetTutorialUI46(){tutorialRendered46=-2;tutorialCollapsed46=false;tutorialSite47=null;tutorialLastScroll47='';clearTutorialMark47();let e=$('tutorial46');if(e)e.hidden=true;}
function initTutorial46(){let b=$('restartTutorial46');if(b)b.onclick=()=>realmConfirm('Repetir el tutorial?','El tutorial practica una construcció real: confirmar l’habitatge gastaràs els materials habituals de la partida.','Començar',restartTutorial46);}
