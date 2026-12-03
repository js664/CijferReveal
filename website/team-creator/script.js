const formations = {
 '4-3-3 attack':[['LW','ST','RW'],['CM','CAM','CM'],['LB','CB','CB','RB'],['GK']],
 '4-4-2':[['ST','ST'],['LM','CM','CM','RM'],['LB','CB','CB','RB'],['GK']],
 '4-2-3-1':[['ST'],['LW','CAM','RW'],['CDM','CDM'],['LB','CB','CB','RB'],['GK']],
 '3-5-2':[['ST','ST'],['LM','CM','CAM','CM','RM'],['CB','CB','CB'],['GK']],
 '4-3-3 holding':[['LW','ST','RW'],['CM','CDM','CM'],['LB','CB','CB','RB'],['GK']],
};
const positions=[...new Set(Object.values(formations).flat(2))].sort();
const formationLabels={'4-3-3 attack':'4-3-3 aanvallend','4-3-3 holding':'4-3-3 verdedigend'};
const formationLabel=value=>formationLabels[value]??value;
const positionLabels={
 LW:['LV','Linksvoor'],ST:['SP','Spits'],RW:['RV','Rechtsvoor'],CM:['CM','Centraal middenveld'],
 CAM:['AM','Aanvallend middenveld'],CDM:['VM','Verdedigend middenveld'],LM:['LM','Linkermiddenveld'],
 RM:['RM','Rechtermiddenveld'],LB:['LA','Linksachter'],CB:['CV','Centrale verdediger'],RB:['RA','Rechtsachter'],GK:['K','Keeper'],
};
const groupLabels={substitutes:'Wissel',reserves:'Reserve'};
const translatedPoolTerms={Netherlands:'Nederland',France:'Frankrijk',England:'Engeland','Coastal League':'Kustcompetitie','Continental Cup':'Continentale beker'};
const poolTerm=value=>Object.hasOwn(translatedPoolTerms,value)?translatedPoolTerms[value]:value;
const groups=['starters','substitutes','reserves'];
const counts={starters:11,substitutes:7,reserves:5};
const names=['Lucien Moreau','Kai Voss','Rafael Duarte','Sami Haddad','Matteo Serra','Alex Moreno','Jordan Hale','Ren Ito','Nico Reyes','Theo Byrne','Milan Varga','Idris Ndao','Ari Berg','Elias Costa','Yuri Sato','Jules Marin','Amir Saad','Bram de Wit','Felix Adler','Pablo Esteve','Ivo Petrov','Nils Lund','Moussa Diallo','Dario Conti','Tariq Nasr','Sven Koster','Leon Vidal','Rui Neves','Emil Falk','Samir Noor','Danilo Reis','Kian Roth','Kenji Mori','Arman Kaya','Ciro Riva','Noah Beck'];
const clubs=[['Harbour Athletic','Coastal League','Netherlands'],['Verde United','Coastal League','Portugal'],['Union Montfort','Continental Cup','France'],['Northbank FC','Continental Cup','England']];
const pool=names.map((name,i)=>{
 const [club,league,nation]=clubs[(i+Math.floor(i/positions.length))%clubs.length];
 return {id:'pool-'+i,name,position:positions[i%positions.length],rating:76+(i*7)%20,club,league,nation};
});
const $=id=>document.getElementById(id);
const menu=$('studio-menu');
const playerDialog=$('player-dialog');
const dockedPicker=matchMedia('(min-width: 900px)');
let pickerTrigger=null;
window.addEventListener('keydown',event=>{
 if(event.key!=='Escape'||event.defaultPrevented)return;
 if(playerDialog.open&&dockedPicker.matches){
  event.preventDefault();
  playerDialog.close();
  pickerTrigger?.focus();
  return;
 }
 if(document.querySelector('dialog[open]'))return;
 if(menu.open){event.preventDefault();menu.open=false;menu.querySelector('summary').focus();return;}
 if(window.parent!==window&&location.protocol.endsWith('-extension:')){
  window.parent.postMessage('cijferreveal:close-lineup','https://leerling.somtoday.nl');
 }
});
const storage={
 read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}},
 write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}},
};
const empty=()=>({name:'Mijn opstelling',formation:Object.keys(formations)[0],chemistry:'classic',slots:Object.fromEntries(groups.map(group=>[group,Array(counts[group]).fill(null)]))});
const cleanText=(value,limit)=>typeof value==='string'?value.trim().slice(0,limit):'';
function readPlayer(value){
 if(!value||typeof value!=='object'||!positions.includes(value.position)||!Number.isInteger(value.rating)||value.rating<1||value.rating>99)return null;
 const name=cleanText(value.name,42),id=cleanText(value.id,60);
 if(!name||!id)return null;
 return {id,name,position:value.position,rating:value.rating,club:cleanText(value.club,32),league:cleanText(value.league,32),nation:cleanText(value.nation,32)};
}
function readSquad(value){
 if(!value||typeof value!=='object'||!Object.hasOwn(formations,value.formation)||!value.slots)return null;
 const next=empty(),ids=new Set();
 const name=cleanText(value.name,42);
 if(name&&name!=='My Custom Team')next.name=name;
 next.formation=value.formation;
 next.chemistry=value.chemistry==='position'?'position':'classic';
 for(const group of groups){
  if(!Array.isArray(value.slots[group])||value.slots[group].length!==counts[group])return null;
  for(const [index,entry] of value.slots[group].entries()){
   if(entry===null)continue;
   const player=readPlayer(entry);
   if(!player||ids.has(player.id))return null;
   ids.add(player.id);next.slots[group][index]=player;
  }
 }
 return next;
}
function fromLink(){
 const encoded=new URLSearchParams(location.hash.slice(1)).get('squad');
 if(!encoded||encoded.length>18000)return null;
 try{return readSquad(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded),char=>char.charCodeAt(0)))));}
 catch{return null;}
}
let state=fromLink()??readSquad(storage.read('touchline-draft',null))??empty();
const storedPlayers=storage.read('touchline-players',[]);
let custom=Array.isArray(storedPlayers)?storedPlayers.map(readPlayer).filter(Boolean):[];
let target=null,noticeTimer,dragged=null;
const make=(tag,className,text)=>{
 const node=document.createElement(tag);
 if(className)node.className=className;
 if(text!==undefined)node.textContent=text;
 return node;
};
function announce(text){
 clearTimeout(noticeTimer);
 $('announcement').textContent=text;
 noticeTimer=setTimeout(()=>$('announcement').textContent='',4400);
}
function fillSelect(select,values,label){
 select.replaceChildren(...values.map(value=>new Option(label(value),value)));
}
const positionOption=value=>value?positionLabels[value].join(' · '):'Alle posities';
fillSelect($('formation'),Object.keys(formations),formationLabel);
fillSelect($('player-position'),['',...positions],positionOption);
fillSelect($('custom-position'),positions,positionOption);
function coordinates(){
 return formations[state.formation].flatMap((row,y)=>row.map((label,x)=>({
  label,row:y,wide:row.length>=5,x:row.length===1?50:50+(x-(row.length-1)/2)*Math.min(30,76/(row.length-1)),y:formations[state.formation].length===5?12+y*19:14+y*24,
 })));
}
const pitchX=point=>50+(point.x-50)*(point.wide ? 0.9 : 0.55+point.y*0.005);
function edges(points){
 const links=[];
 for(const [i,p] of points.entries()){
  const same=points[i+1];
  if(same?.row===p.row)links.push([i,i+1]);
  const next=points.map((q,j)=>({j,dist:Math.abs(p.x-q.x),row:q.row})).filter(q=>q.row===p.row+1).sort((a,b)=>a.dist-b.dist);
  for(const q of next.slice(0,next[1]?.dist<=25?2:1))links.push([i,q.j]);
 }
 return links;
}
function affinity(a,b){
 return ['club','league','nation'].filter(k=>a[k]&&a[k].toLocaleLowerCase()===b[k].toLocaleLowerCase()).length;
}
function calculate(points,links){
 const starters=state.slots.starters,neighbors=points.map(()=>0);
 for(const [a,b] of links){
  if(starters[a]&&starters[b]){
   const strength=affinity(starters[a],starters[b]);neighbors[a]+=strength;neighbors[b]+=strength;
  }
 }
 const fit=starters.map((player,index)=>{
  if(!player||player.position!==points[index].label)return 0;
  return state.chemistry==='position'?3:1+Math.min(2,neighbors[index]);
 });
 const filled=starters.filter(Boolean);
 return {fit,chem:fit.reduce((a,b)=>a+b,0),rating:filled.length?Math.round(filled.reduce((a,b)=>a+b.rating,0)/filled.length):'—',filled:filled.length};
}
function paintLinks(){
 const canvas=$('links'),rect=canvas.getBoundingClientRect();
 if(!rect.width||!rect.height)return;
 const ratio=Math.min(devicePixelRatio||1,2);
 canvas.width=Math.round(rect.width*ratio);canvas.height=Math.round(rect.height*ratio);
 const ctx=canvas.getContext('2d');
 ctx.scale(ratio,ratio);
 if(state.chemistry!=='classic')return;
 const points=coordinates(),players=state.slots.starters;
 for(const [a,b] of edges(points)){
  if(!players[a]||!players[b])continue;
  ctx.strokeStyle=['#ffa092','#e8c178','#c8ee9a','#c8ee9a'][affinity(players[a],players[b])];
  ctx.lineWidth=1.6;
  ctx.beginPath();ctx.moveTo(pitchX(points[a])*rect.width/100,points[a].y*rect.height/100);
  ctx.lineTo(pitchX(points[b])*rect.width/100,points[b].y*rect.height/100);ctx.stroke();
 }
}
function slot(group,index,point,fit){
 const player=state.slots[group][index];
 const label=point?positionLabels[point.label][1]:groupLabels[group]+' '+(index+1);
 const button=make('button','slot'+(player?' occupied':''));
 button.type='button';button.dataset.group=group;button.dataset.index=index;
 button.setAttribute('aria-haspopup','dialog');
 button.setAttribute('aria-controls','player-dialog');
 button.setAttribute('aria-label',player?label+' · '+player.name+' · '+player.rating:label+' toevoegen');
 if(point){button.style.setProperty('--x',pitchX(point)+'%');button.style.setProperty('--y',point.y+'%');}
 const card=make('span','card');card.setAttribute('aria-hidden','true');
 if(player){
  const fullName=make('span','full-name',player.name),shortName=make('span','short-name',player.name.split(/\s+/).at(-1));
  const label=make('span','player-name');label.append(fullName,shortName);
  button.title=player.name;
  card.append(make('strong','overall',String(player.rating)),label);
  if(point)card.append(make('span','fit'+(fit?'':' off'),fit+' / 3'));
  button.draggable=true;
 }else card.append(make('span','plus','+'));
 button.append(card,make('span','role',point?positionLabels[point.label][0]:player?positionLabels[player.position][0]:String(index+1)));
 return button;
}
function setScore(id,value){
 const element=$(id);
 element.dataset.value=String(value);
 if(!element.hasAttribute('data-enhanced'))element.textContent=value;
}
function render(){
 $('squad-name').value=state.name;$('formation').value=state.formation;$('chemistry').value=state.chemistry;
 $('pitch-title').textContent=state.name;
 $('pitch').classList.toggle('dense',formations[state.formation].length===5);
 const points=coordinates(),score=calculate(points,edges(points));
 $('filled').textContent=score.filled+' van 11 basisspelers';
 setScore('rating',score.rating);setScore('chemistry-score',score.chem);
 for(const group of groups)$(group).replaceChildren(...state.slots[group].map((_,i)=>slot(group,i,group==='starters'?points[i]:null,score.fit[i])));
 paintLinks();
}
const persist=()=>storage.write('touchline-draft',state);
function update(){persist();render();}
function locationOf(button){return {group:button.dataset.group,index:Number(button.dataset.index)};}
function getPlayer(location){return state.slots[location.group][location.index];}
function setPlayer(location,player){state.slots[location.group][location.index]=player;}
function firstOpen(){for(const group of groups){const index=state.slots[group].indexOf(null);if(index>=0)return {group,index};}return null;}
function focusSlot(location){document.querySelector('.slot[data-group="'+location.group+'"][data-index="'+location.index+'"]')?.focus();}
function showPlayerPicker(){
 if(!playerDialog.open){
  if(dockedPicker.matches)playerDialog.show();
  else playerDialog.showModal();
 }
 $('player-search').focus();
}
dockedPicker.addEventListener('change',()=>{
 if(!playerDialog.open)return;
 playerDialog.close();
 showPlayerPicker();
});
playerDialog.addEventListener('close',()=>{
 if(playerDialog.open)return;
 pickerTrigger?.removeAttribute('aria-expanded');
 pickerTrigger=null;
});
function openPlayers(location,trigger){
 target=location;
 pickerTrigger?.removeAttribute('aria-expanded');
 pickerTrigger=trigger;
 pickerTrigger.setAttribute('aria-expanded','true');
 const current=location&&getPlayer(location);
 const position=location?.group==='starters'?coordinates()[location.index].label:null;
 $('player-title').textContent=current?'Speler vervangen':'Speler kiezen';
 $('player-context').textContent=position?positionLabels[position][1]:location?groupLabels[location.group]+' '+(location.index+1):'De speler gaat naar de eerste vrije plek.';
 $('player-search').value='';$('player-position').value=position??'';
 $('custom-position').value=position??positions[0];$('remove-player').hidden=!current;
 $('custom-player').open=false;
 renderPlayers();showPlayerPicker();
}
function renderPlayers(){
 const search=$('player-search').value.trim().toLowerCase(),position=$('player-position').value;
 const players=[...custom,...pool].filter(p=>(!position||p.position===position)&&[p.name,p.club,p.nation,p.league,poolTerm(p.nation),poolTerm(p.league)].some(field=>field.toLowerCase().includes(search)));
 $('player-list').replaceChildren(...players.map(player=>{
  const button=make('button');button.type='button';button.dataset.player=player.id;
  const label=make('span','',player.name);label.append(make('small','',[positionLabels[player.position][0],player.club,poolTerm(player.nation)].filter(Boolean).join(' · ')));
  button.append(label,make('b','',String(player.rating)));return button;
 }));
 if(!players.length)$('player-list').append(make('p','','Geen spelers gevonden.'));
}
function assign(player){
 const location=target??firstOpen();
 if(!location){announce('Alle plekken zijn bezet. Selecteer een speler om die te vervangen.');return;}
 const previous=getPlayer(location);
 for(const group of groups){
  const index=state.slots[group].findIndex(p=>p?.id===player.id);
  if(index>=0&&!(group===location.group&&index===location.index))state.slots[group][index]=previous;
 }
 setPlayer(location,player);$('player-dialog').close();update();focusSlot(location);announce(player.name+' toegevoegd.');
}
function savedSquads(){
 const value=storage.read('touchline-library',[]);
 return Array.isArray(value)?value.map(readSquad).filter(Boolean):[];
}
function saveSquad(){
 const list=savedSquads().filter(item=>item.name!==state.name);
 const ok=storage.write('touchline-library',[state,...list].slice(0,20));persist();
 announce(ok?'Opstelling opgeslagen.':'Opslaan mislukt. Download een JSON-bestand om je opstelling te bewaren.');
}
function openLibrary(){
 const list=savedSquads();
 $('saved-list').replaceChildren(...list.map((item,index)=>{
  const button=make('button','',item.name);button.dataset.saved=index;
  button.append(make('small','',formationLabel(item.formation)));return button;
 }));
 if(!list.length)$('saved-list').append(make('p','','Je hebt nog geen opstellingen opgeslagen.'));
 $('library-dialog').showModal();
}
function download(blob,extension){
 const link=make('a');const url=URL.createObjectURL(blob);
 link.href=url;link.download=(state.name.replace(/[^\p{L}\p{N} _-]/gu,'').trim()||'opstelling')+'.'+extension;
 link.click();setTimeout(()=>URL.revokeObjectURL(url),500);
}
async function share(){
 const url=new URL(location.protocol.endsWith('-extension:')?
  'https://js664.github.io/CijferReveal/team-creator/':location.href);
 const bytes=new TextEncoder().encode(JSON.stringify(state));
 url.hash=new URLSearchParams({squad:btoa(String.fromCharCode(...bytes))}).toString();
 try{await navigator.clipboard.writeText(url.href);announce('Deellink gekopieerd.');}
 catch{const text=make('textarea');text.value=url.href;document.body.append(text);text.select();
  const copied=document.execCommand('copy');text.remove();
  if(copied)announce('Deellink gekopieerd.');else window.prompt('Kopieer de deellink',url.href);
 }
}
function exportImage(){
 const canvas=make('canvas');canvas.width=1200;canvas.height=1030;
 const ctx=canvas.getContext('2d');const points=coordinates(),links=edges(points),score=calculate(points,links);
 ctx.fillStyle='#0b1418';ctx.fillRect(0,0,1200,1030);
 ctx.fillStyle='#c8ee9a';ctx.font='600 20px sans-serif';ctx.fillText('OPSTELLING',44,47);
 ctx.fillStyle='#f2f3ec';ctx.font='bold 44px sans-serif';ctx.fillText(state.name,44,101,730);
 ctx.font='22px sans-serif';ctx.fillText(formationLabel(state.formation)+'    Beoordeling '+score.rating+'    Chemie '+score.chem+'/33',46,139,1110);
 ctx.fillStyle='#153b2e';ctx.fillRect(44,167,1112,700);
 ctx.strokeStyle='#97b6a1';ctx.lineWidth=2;ctx.strokeRect(79,191,1042,650);
 ctx.beginPath();ctx.moveTo(79,517);ctx.lineTo(1121,517);ctx.stroke();
 const x=p=>44+p.x*11.12,y=p=>167+p.y*7;
 for(const [a,b] of links){
  const pa=state.slots.starters[a],pb=state.slots.starters[b];
  ctx.strokeStyle=pa&&pb?['#ff887e','#f5c575','#77deb0','#77deb0'][affinity(pa,pb)]:'#476a5c';
  ctx.beginPath();ctx.moveTo(x(points[a]),y(points[a]));ctx.lineTo(x(points[b]),y(points[b]));ctx.stroke();
 }
 ctx.textAlign='center';
 for(const [index,p] of points.entries()){
  const player=state.slots.starters[index];
  ctx.fillStyle='#13262c';ctx.fillRect(x(p)-63,y(p)-50,126,105);
  ctx.strokeStyle='#baab83';ctx.strokeRect(x(p)-63,y(p)-50,126,105);
  ctx.fillStyle='#f5c575';ctx.font='bold 28px sans-serif';ctx.fillText(player?.rating??'+',x(p),y(p)-7);
  ctx.fillStyle='#f2f3ec';ctx.font='16px sans-serif';ctx.fillText(player?.name??positionLabels[p.label][1],x(p),y(p)+18,110);
  ctx.fillStyle='#adbdba';ctx.font='13px sans-serif';ctx.fillText(positionLabels[p.label][0],x(p),y(p)+40);
 }
 ctx.textAlign='left';
 for(const [index,group] of ['substitutes','reserves'].entries()){
  const y=914+index*47;
  ctx.fillStyle='#c8ee9a';ctx.font='bold 16px sans-serif';ctx.fillText(group==='substitutes'?'WISSELS':'RESERVES',44,y);
  ctx.fillStyle='#f2f3ec';ctx.font='18px sans-serif';
  ctx.fillText(state.slots[group].filter(Boolean).map(p=>p.name+' ('+p.rating+')').join('  ·  ')||'—',44,y+21,1112);
 }
 canvas.toBlob(blob=>{if(blob)download(blob,'png');else announce('De afbeelding kon niet worden gemaakt.');});
}
$('squad-name').addEventListener('change',event=>{state.name=cleanText(event.target.value,42)||empty().name;update();});
$('squad-name').addEventListener('input',event=>{$('pitch-title').textContent=event.target.value||empty().name;});
$('formation').addEventListener('change',event=>{
 const old=coordinates().map((p,i)=>({role:p.label,player:state.slots.starters[i]})).filter(entry=>entry.player);
 state.formation=event.target.value;
 const slots=coordinates().map(p=>{
  const index=old.findIndex(entry=>entry.role===p.label);
  return index>=0?old.splice(index,1)[0].player:null;
 });
 state.slots.starters=slots.map(player=>player??old.shift()?.player??null);
 update();
});
$('chemistry').addEventListener('change',event=>{state.chemistry=event.target.value;update();});
$('player-search').addEventListener('input',renderPlayers);
$('player-position').addEventListener('change',renderPlayers);
$('player-form').addEventListener('submit',event=>{
 event.preventDefault();
 const value=Object.fromEntries(new FormData(event.target));
 const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');
 const player=readPlayer({...value,id,rating:Number(value.rating)});
 if(!player)return;
 custom=[player,...custom];storage.write('touchline-players',custom);event.target.reset();assign(player);
});
$('file-input').addEventListener('change',async event=>{
 const file=event.target.files[0];event.target.value='';
 if(!file)return;
 try{
  if(file.size>100000)throw new Error('File too large');
  const imported=readSquad(JSON.parse(await file.text()));
  if(!imported)throw new Error('Invalid squad');
  state=imported;$('library-dialog').close();update();announce('Opstelling geïmporteerd.');
 }catch{announce('Dit JSON-bestand bevat geen geldige opstelling.');}
});
document.addEventListener('click',event=>{
 const button=event.target.closest('button');
 if(menu.open&&!menu.contains(event.target))menu.open=false;
 if(!button)return;
 if(menu.contains(button)){menu.open=false;menu.querySelector('summary').focus();}
 if(button.matches('.slot')){openPlayers(locationOf(button),button);return;}
 if(button.dataset.player){const player=[...custom,...pool].find(p=>p.id===button.dataset.player);if(player)assign(player);return;}
 if(button.dataset.saved!==undefined){
  const saved=savedSquads()[Number(button.dataset.saved)];
  if(saved){state=saved;$('library-dialog').close();update();announce('Opstelling geladen.');}
  return;
 }
 switch(button.dataset.action){
  case 'players':openPlayers(null,button);break;
  case 'library':openLibrary();break;
  case 'close':button.closest('dialog')?.close();break;
  case 'reset':$('confirm-dialog').showModal();break;
  case 'confirm-reset':state=empty();$('confirm-dialog').close();update();announce('Opstelling gewist.');break;
  case 'sample':{
   const used=new Set();
   state.slots.starters=coordinates().map(p=>{
    const player=pool.find(candidate=>candidate.position===p.label&&!used.has(candidate.id));
    if(player)used.add(player.id);
    return player??null;
   });
   for(const group of ['substitutes','reserves'])state.slots[group]=Array(counts[group]).fill(null);
   update();announce('Voorbeeldopstelling geladen.');break;
  }
  case 'remove':if(target){setPlayer(target,null);$('player-dialog').close();update();focusSlot(target);announce('Speler verwijderd.');}break;
  case 'save':saveSquad();break;
  case 'import':$('file-input').click();break;
  case 'image':exportImage();break;
  case 'json':download(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),'json');break;
  case 'share':void share();break;
 }
});
document.addEventListener('dragstart',event=>{
 const button=event.target.closest('.slot[draggable="true"]');
 if(!button)return;
 dragged=locationOf(button);event.dataTransfer.setData('text/plain','touchline-slot');event.dataTransfer.effectAllowed='move';
});
document.addEventListener('dragover',event=>{
 if(dragged&&event.target.closest('.slot')){event.preventDefault();event.dataTransfer.dropEffect='move';}
});
document.addEventListener('drop',event=>{
 const button=event.target.closest('.slot');
 if(!button||!dragged)return;
 event.preventDefault();const destination=locationOf(button),a=getPlayer(dragged),b=getPlayer(destination);
 setPlayer(dragged,b);setPlayer(destination,a);dragged=null;update();
});
document.addEventListener('dragend',()=>{dragged=null;});
new ResizeObserver(paintLinks).observe($('pitch'));
render();
void import('./controls.js').catch(()=>{/* Static previews keep native controls. */});
