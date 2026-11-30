
/* Short optional onboarding, saved per slot. Existing saves are not forced to replay it. */
const tutorialSteps46=[
 {icon:'⌂',title:'Benvingut a la vall',body:'Comences amb quatre adults, una casa de govern, una casa, una granja i una constructora. La teva missió és fer prosperar el poble.',task:'Clica un edifici per inspeccionar-lo. Arrossega el mapa i fes zoom amb la roda o els botons + i −.',action:'Veure la casa de govern',run:()=>{let k=findBuilding('hall');if(k!=null)focusStructure(k);},guide:'controls'},
 {icon:'◈',title:'Controla els recursos',body:'L’or paga les obres i els salaris. La fusta i la pedra permeten construir. Els aliments mantenen la població.',task:'Obre Recursos i revisa la producció, el consum i la previsió diària. Evita quedar-te sense aliments.',action:'Obrir Recursos',run:()=>{resourceFocus='food';selectTab('economy');},guide:'resources'},
 {icon:'⚒',title:'Planifica una construcció',body:'Obre Poble → Construcció. Tria un edifici, clica una parcel·la lliure i confirma el plànol si tens prou recursos.',task:'Prova de preparar una casa per acollir més habitants. No es gasten materials fins que confirmes.',action:'Preparar una casa',run:()=>{if(batch.length){toast('Confirma o cancel·la el conjunt pendent.');return;}setView('local');showBuild(true);setTool('house');},guide:'build'},
 {icon:'♟',title:'Assigna els treballadors',body:'Els edificis nous no produeixen amb zero treballadors. Assigna habitants lliures amb + i − al detall de l’edifici o a Personal.',task:'En una obra, fixa el nombre d’obrers i prem Confirmar equip. Els obrers han d’arribar-hi dins l’horari laboral.',action:'Veure personal o obra',run:()=>{let q=Object.entries(s.buildings).find(([k,b])=>b.project);if(q)focusStructure(+q[0]);else selectTab('staff');},guide:'people'},
 {icon:'◷',title:'Fes avançar el temps',body:'El botó ▶ o la barra espaiadora reprèn la simulació. El botó de velocitat alterna entre 1×, 2×, 3× i 4×.',task:'Les obres i la producció necessiten temps de joc. Pots pausar sempre que vulguis planificar; a la nit alguns treballadors descansen.',action:'Reprendre la partida',run:()=>pause(false),guide:'controls'},
 {icon:'♜',title:'Pren decisions com a governador',body:'A Govern → Consell trobaràs propostes i esdeveniments. Algunes decisions permeten acceptar, ajustar o denegar l’acord.',task:'Revisa costos, beneficis i termini abans de decidir. Consulta Objectius per saber què convé fer després.',action:'Obrir el consell',run:()=>selectTab('council'),guide:'society'},
 {icon:'▱',title:'Ja pots governar!',body:'Prioritza aliments, habitatges, treballadors i recursos de construcció. Amplia el poble quan l’economia sigui estable.',task:'Tens la guia sempre disponible a Sistema → Guia, amb controls, comerç, felicitat i gestió avançada. Desa la partida abans de sortir.',action:'Veure objectius',run:()=>selectTab('advisor'),guide:'start'}
];
let tutorialCollapsed46=false,tutorialRendered46=-2;
function tutorialIndex46(){let i=s?.tutorial46;return Number.isInteger(i)&&i>=0&&i<tutorialSteps46.length?i:-1;}
function syncTutorial46(){
 const el=$('tutorial46');if(!el)return;
 let i=tutorialIndex46(),visible=i>=0&&activeSlot35!==null&&$('story').classList.contains('hide')&&$('guideModal').classList.contains('hide');
 el.hidden=!visible;if(!visible)return;
 if(tutorialRendered46!==i){tutorialRendered46=i;renderTutorial46();}
}
function renderTutorial46(){
 const el=$('tutorial46'),i=tutorialIndex46();if(!el||i<0)return;
 const step=tutorialSteps46[i],n=tutorialSteps46.length;
 el.classList.toggle('collapsed46',tutorialCollapsed46);
 el.innerHTML='<header class="tutorialHead46"><div class="tutorialIcon46" aria-hidden="true">'+step.icon+'</div><div><div class="tutorialKicker46">PRIMERS PASSOS · '+(i+1)+' / '+n+'</div><h3>'+esc42(step.title)+'</h3></div><button id="tutorialCollapse46" aria-label="'+(tutorialCollapsed46?'Expandir tutorial':'Minimitzar tutorial')+'">'+(tutorialCollapsed46?'+':'−')+'</button></header><div class="tutorialContent46"><div class="tutorialProgress46" role="progressbar" aria-valuenow="'+(i+1)+'" aria-valuemin="0" aria-valuemax="'+n+'"><i style="width:'+((i+1)/n*100)+'%"></i></div><p>'+esc42(step.body)+'</p><div class="tutorialTask46"><b>PROVA-HO</b><p>'+esc42(step.task)+'</p><button id="tutorialAction46" class="wide">'+esc42(step.action)+'</button></div><button id="tutorialGuide46" class="wide tutorialGuide46">▱ Consultar la guia d’aquest pas</button><div class="tutorialButtons46"><button id="tutorialBack46" '+(i===0?'disabled':'')+'>← Enrere</button><button id="tutorialNext46" class="primary">'+(i===n-1?'Començar a governar':'Següent →')+'</button></div><button id="tutorialSkip46" class="tutorialSkip46">Ometre el tutorial</button></div>';
 $('tutorialCollapse46').onclick=()=>{tutorialCollapsed46=!tutorialCollapsed46;renderTutorial46();};
 $('tutorialAction46').onclick=()=>step.run();
 $('tutorialGuide46').onclick=()=>{guidePage=step.guide;$('guideBtn').click();syncTutorial46();};
 $('tutorialBack46').onclick=()=>setTutorial46(i-1);
 $('tutorialNext46').onclick=()=>setTutorial46(i+1);
 $('tutorialSkip46').onclick=()=>setTutorial46(n);
}
function setTutorial46(i){
 if(!Number.isInteger(i)||i<0||i>tutorialSteps46.length)return;
 s.tutorial46=i;tutorialRendered46=-2;tutorialCollapsed46=false;save(false);syncTutorial46();
 if(i===tutorialSteps46.length)toast('Tutorial tancat. El pots repetir a Sistema → Tutorial, i consultar la guia quan vulguis.');
}
function restartTutorial46(){if(introLocked()){toast('Acaba primer el tutorial inicial.');return;}setTutorial46(0);}
function resetTutorialUI46(){tutorialRendered46=-2;tutorialCollapsed46=false;let e=$('tutorial46');if(e)e.hidden=true;}
function initTutorial46(){let b=$('restartTutorial46');if(b)b.onclick=restartTutorial46;}
