(()=>{
'use strict';const STORE='calendario-minimalista-v1',colors=[{
        id:'violet',name:'Violeta',main:'#7775e8',bg:'#f0efff',text:'#4d4bb2'
    }
,{
        id:'blue',name:'Azul',main:'#4c9bd6',bg:'#eaf5fc',text:'#3475a7'
    }
,{
        id:'green',name:'Verde',main:'#47a887',bg:'#e9f7f1',text:'#267b5d'
    }
,{
        id:'orange',name:'Laranja',main:'#e79550',bg:'#fff2e7',text:'#a9672f'
    }
,{
        id:'pink',name:'Rosa',main:'#db76a4',bg:'#fff0f6',text:'#a74f78'
    }
,{
        id:'red',name:'Vermelho',main:'#df6969',bg:'#fff0f0',text:'#a64747'
    }
,{
        id:'slate',name:'Cinza',main:'#8490a0',bg:'#eff1f4',text:'#586270'
    }
],$=id=>document.getElementById(id),today=new Date();today.setHours(0,0,0,0);let view=new Date(today.getFullYear(),today.getMonth(),1),events=load(),currentCover='';function load(){
try{
let a=JSON.parse(localStorage.getItem(STORE)||'[]');return Array.isArray(a)?a.map(e=>({
                ...e,priorityDates:e.priorityDates||(e.priority?[e.start]:[]),description:e.description||e.notes||'',people:e.people||'',creator:e.creator||'',cover:e.cover||'',customColor:e.customColor||''
            }
            )):[]
        }
catch{
            return []
        }
    }
function persist(){
try{
localStorage.setItem(STORE,JSON.stringify(events));const st=document.getElementById('storageStatus');if(st){
st.textContent='REGISTROS LOCAIS - SALVOS '+new Date().toLocaleTimeString('pt-BR',{
                    hour:'2-digit',minute:'2-digit'
                }
                );st.style.color='#426c59'
            }
        }
catch{
            toast('Armazenamento cheio. Remova uma capa grande e tente novamente.')
        }
    }
function iso(d){
        return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
    }
function parse(s){
        const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)
    }
function recurrenceFromForm(){
const mode=$('recurrence').value;
if(mode==='none')return null;
const preset={daily:{unit:'day',interval:1},weekly:{unit:'week',interval:1},fortnightly:{unit:'day',interval:15},monthly:{unit:'month',interval:1},yearly:{unit:'year',interval:1}};
const rule=mode==='custom'?{unit:$('recurrenceUnit').value,interval:Math.max(1,Math.min(365,Number($('recurrenceInterval').value)||1))}:preset[mode];
return {...rule,until:$('recurrenceUntil').value};
}
function dateAtInterval(anchor,unit,amount){
const year=anchor.getFullYear(),month=anchor.getMonth(),day=anchor.getDate();
if(unit==='day')return new Date(year,month,day+amount);
if(unit==='week')return new Date(year,month,day+amount*7);
const target=unit==='year'?new Date(year+amount,month,1):new Date(year,month+amount,1);
const lastDay=new Date(target.getFullYear(),target.getMonth()+1,0).getDate();
return new Date(target.getFullYear(),target.getMonth(),Math.min(day,lastDay));
}
function occurrenceList(event,from,to){
const start=parse(event.start),end=parse(event.end),fromDate=parse(from),toDate=parse(to);
const duration=Math.max(0,Math.round((end-start)/86400000)),rule=event.recurrence;
if(!rule)return end>=fromDate&&start<=toDate?[{...event}]:[];
const until=parse(rule.until||event.end),out=[];
for(let index=0;index<5000;index++){
const occurrenceStart=dateAtInterval(start,rule.unit,rule.interval*index);
if(occurrenceStart>until||occurrenceStart>toDate)break;
const occurrenceEnd=new Date(occurrenceStart);occurrenceEnd.setDate(occurrenceEnd.getDate()+duration);
if(occurrenceEnd>=fromDate)out.push({...event,start:iso(occurrenceStart),end:iso(occurrenceEnd),occurrenceIndex:index});
}
return out;
}
function nextOccurrence(event,from){
if(!event.recurrence)return occurrenceList(event,from,from)[0]||null;
const start=parse(event.start),end=parse(event.end),until=parse(event.recurrence.until||event.end),duration=Math.max(0,Math.round((end-start)/86400000)),fromDate=parse(from);
for(let index=0;index<5000;index++){
const occurrenceStart=dateAtInterval(start,event.recurrence.unit,event.recurrence.interval*index);
if(occurrenceStart>until)return null;
const occurrenceEnd=new Date(occurrenceStart);occurrenceEnd.setDate(occurrenceEnd.getDate()+duration);
if(occurrenceEnd>=fromDate)return {...event,start:iso(occurrenceStart),end:iso(occurrenceEnd),occurrenceIndex:index};
}
return null;
}
function recurrenceLabel(rule){
if(!rule)return '';
const names={day:'dia',week:'semana',month:'mês',year:'ano'};
return rule.interval===1?`A cada ${names[rule.unit]||rule.unit}`:`A cada ${rule.interval} ${names[rule.unit]||rule.unit}(s)`;
}
function syncRecurrenceControls(){
const mode=$('recurrence').value,enabled=mode!=='none';
$('recurrenceOptions').hidden=!enabled;
$('recurrenceCustom').hidden=mode!=='custom';
$('recurrenceUntil').required=enabled;
if(enabled&&!$('recurrenceUntil').value){
const start=$('startDate').value?parse($('startDate').value):today;
$('recurrenceUntil').value=iso(dateAtInterval(start,'year',1));
}
}
function esc(s){
return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}function fmt(d,opt){return new Intl.DateTimeFormat('pt-BR',opt).format(d)}function color(id,custom){if(custom){let bg=custom;return{main:custom,bg:hexTint(custom),text:hexDark(custom)}}return colors.find(c=>c.id===id)||colors[0]}function hexTint(h){return h+'20'}function hexDark(h){return h}function render(){let title=fmt(view,{month:'long',year:'numeric'});$('monthTitle').textContent=title[0].toUpperCase()+title.slice(1);const first=new Date(view.getFullYear(),view.getMonth(),1),offset=first.getDay(),start=new Date(first);start.setDate(first.getDate()-offset);const box=$('days');box.innerHTML='';for(let i=0;i<42;i++){const d=new Date(start);d.setDate(start.getDate()+i);const key=iso(d),cell=document.createElement('div');cell.className='day'+(d.getMonth()!==view.getMonth()?' outside':'')+(key===iso(today)?' today':'');const list=events.flatMap(e=>occurrenceList(e,key,key)).sort((a,b)=>Number((b.priorityDates||[]).includes(key))-Number((a.priorityDates||[]).includes(key))||a.name.localeCompare(b.name));cell.innerHTML=`<div class="day-number"><span>${d.getDate()}</span><span>${list.some(e=>(e.priorityDates||[]).includes(key))?'⚠':''}<button class="add-mini" title="Criar evento">＋</button></span></div>`;cell.querySelector('.add-mini').onclick=ev=>{ev.stopPropagation();openForm(null,key)};list.slice(0,3).forEach(e=>{const c=color(e.color,e.customColor),isStart=e.start===key,isEnd=e.end===key,priority=(e.priorityDates||[]).includes(key),chip=document.createElement('div');chip.className='event-chip'+(priority?' priority-day':'');chip.style.setProperty('--ev-color',c.main);chip.style.setProperty('--ev-bg',c.bg);chip.style.setProperty('--ev-text',c.text);chip.title=`${e.name}${priority?' · prioridade neste dia':''}`;chip.innerHTML=`${priority?'<span class="alert">⚠</span>':''}${isStart&&e.showStart!==false?'↗ ':''}${e.group?`<span style="opacity:.7">${esc(e.group)} · </span>`:''}${esc(e.name)}${isEnd&&e.showEnd!==false?' ↙':''}`;chip.onclick=ev=>{ev.stopPropagation();openForm(e.id)};cell.append(chip)});if(list.length>3){const m=document.createElement('div');m.className='more-events';m.textContent=`+${list.length-3} eventos`;cell.append(m)}cell.onclick=()=>openForm(null,key);box.append(cell)}renderSide()}function renderSide(){const t=iso(today);$('todayLabel').textContent=fmt(today,{weekday:'short'});$('todayDate').textContent=fmt(today,{day:'numeric',month:'long'});$('todayWeek').textContent=fmt(today,{weekday:'long',year:'numeric'});let a=events.flatMap(e=>occurrenceList(e,t,t));$('todayEvents').innerHTML=a.length?a.map(e=>{const c=color(e.color,e.customColor);return `<div class="agenda-item" style="--ev-color:${
            c.main
        }
;--ev-bg:${
            c.bg
        }
" data-id="${
            e.id
        }
"><div class="agenda-name">${(e.priorityDates||[]).includes(t)?'⚠ ':''}${esc(e.name)}</div><div class="agenda-meta">${e.start===t?'↗ início':'Em andamento'}${e.end===t?' · ↙ fim':''}${e.startTime?' · '+e.startTime:''}</div></div>`}).join(''):'<div class="empty">Um espaço livre para o que vier. ✨</div>';document.querySelectorAll('.agenda-item').forEach(el=>el.onclick=()=>openForm(el.dataset.id));a=events.map(e=>nextOccurrence(e,t)).filter(Boolean).sort((x,y)=>x.start.localeCompare(y.start)).slice(0,5);$('upcomingCount').textContent=a.length?`${a.length} próximos`:'';$('upcoming').innerHTML=a.length?a.map(e=>{const d=parse(e.start),c=color(e.color,e.customColor);return `<div class="upcoming-row" data-id="${
            e.id
        }
"><div class="upcoming-date" style="border-top:2px solid ${
            c.main
        }
"><b>${fmt(d,{day:'2-digit'})}</b><span>${fmt(d,{month:'short'}).replace('.','')}</span></div><div class="upcoming-info"><b>${esc(e.name)}${(e.priorityDates||[]).length?' <span style="color:#bb720d">⚠</span>':''}</b><span>${fmt(d,{day:'2-digit',month:'short'})} — ${fmt(parse(e.end),{day:'2-digit',month:'short'})}</span></div></div>`}).join(''):'<div class="empty">Seus próximos planos aparecem aqui.</div>';document.querySelectorAll('.upcoming-row').forEach(el=>el.onclick=()=>openForm(el.dataset.id))}
function setColors(selected){$('colorOptions').innerHTML=colors.map(c=>`<label class="color-radio" title="${
            c.name
        }
"><input type="radio" name="color" value="${
            c.id
        }
" ${c.id===selected?'checked':''}><span style="background:${
            c.main
        }
"></span></label>`).join('')}function datesList(start,end,selected){
let all=[];
if(start&&end){
const rule=recurrenceFromForm();
const until=rule?.until||end;
const series={start,end,recurrence:rule};
const spans=rule?occurrenceList(series,start,until):[{start,end}];
for(const span of spans){
let day=parse(span.start),last=parse(span.end);
for(let n=0;day<=last&&n<366&&all.length<366;n++,day.setDate(day.getDate()+1))all.push(iso(day));
if(all.length>=366)break;
}
}
$('priorityDays').innerHTML=all.map(x=>`<label class="marker-check" style="margin:5px 0"><input type="checkbox" value="${x}" ${selected.includes(x)?'checked':''}> ${fmt(parse(x),{weekday:'short',day:'numeric',month:'short'})}${x===$('startDate').value?' · início':''}${x===$('endDate').value?' · fim':''}</label>`).join('')||'<small>Defina as datas do evento primeiro.</small>';
}
function setTab(which){document.querySelectorAll('#eventBackdrop .tab').forEach(t=>t.classList.toggle('active',t.dataset.tab===which));$('infoPanel').classList.toggle('active',which==='info');$('settingsPanel').classList.toggle('active',which==='settings')}function openForm(id=null,date=iso(today)){const e=id?events.find(x=>x.id===id):null;$('eventForm').reset();$('eventId').value=e?.id||'';$('modalTitle').textContent=e?'Registro institucional':'Novo registro';$('recordId').textContent=e?`A.C.A. · REGISTRO ${String(e.id).slice(-8).toUpperCase()}`:'A.C.A. · NOVO REGISTRO';$('eventName').value=e?.name||'';$('startDate').value=e?.start||date;$('endDate').value=e?.end||date;$('startTime').value=e?.startTime||'';$('endTime').value=e?.endTime||'';$('description').value=e?.description||'';$('people').value=e?.people||'';$('creator').value=e?.creator||'';$('eventNotes').value=e?.extraNotes||'';$('eventGroup').value=e?.group||'';const savedRule=e?.recurrence||null;let recurrenceMode='none';if(savedRule){if(savedRule.unit==='day'&&savedRule.interval===15)recurrenceMode='fortnightly';else if(savedRule.interval===1&&['day','week','month','year'].includes(savedRule.unit))recurrenceMode={day:'daily',week:'weekly',month:'monthly',year:'yearly'}[savedRule.unit];else recurrenceMode='custom'}$('recurrence').value=recurrenceMode;$('recurrenceInterval').value=savedRule?.interval||1;$('recurrenceUnit').value=savedRule?.unit||'day';$('recurrenceUntil').value=savedRule?.until||'';syncRecurrenceControls();$('showStart').checked=e?.showStart!==false;$('showEnd').checked=e?.showEnd!==false;currentCover=e?.cover||'';paintCover();$('priorityEnabled').checked=!!e?.priority;$('priorityDaysWrap').style.display=e?.priority?'block':'none';$('priorityDaysWrap').dataset.selected=JSON.stringify(e?.priorityDates||[]);setColors(e?.color||'violet');$('customColor').value=e?.customColor||(colors.find(c=>c.id===e?.color)||colors[0]).main;$('deleteEvent').style.visibility=e?'visible':'hidden';$('deleteEvent2').style.visibility=e?'visible':'hidden';datesList($('startDate').value,$('endDate').value,e?.priorityDates||[]);setTab('info');if(e){$('modalTitle').textContent=e.name;const detail=$('detailCover');detail.style.display=e.cover?'block':'none';detail.style.backgroundImage=e.cover?`url("${
            e.cover
        }
")`:'';const old=$('detailView');if(old)old.remove();const box=document.createElement('div');box.id='detailView';box.innerHTML=`${e.priorityDates?.length?'<div class="detail-priority">⚠ prioridade em '+e.priorityDates.map(x=>fmt(parse(x),{day:'2-digit',month:'short'})).join(', ')+'</div>':''}<div class="detail-dates"><div class="detail-date start"><small>↗ Quando começou</small><b>${fmt(parse(e.start),{day:'numeric',month:'long',year:'numeric'})}${e.startTime?' · '+e.startTime:''}</b></div><div class="detail-date end"><small>↙ Previsão de término</small><b>${fmt(parse(e.end),{day:'numeric',month:'long',year:'numeric'})}${e.endTime?' · '+e.endTime:''}</b></div></div>${e.recurrence?'<div class="detail-label">Recorrência</div><div class="detail-value">'+esc(recurrenceLabel(e.recurrence))+' até '+fmt(parse(e.recurrence.until),{day:'numeric',month:'long',year:'numeric'})+'</div>':''}<div class="detail-label">Do que se trata</div><div class="detail-value">${esc(e.description||'—')}</div><div class="detail-label">Pessoas envolvidas</div><div class="detail-value">${esc(e.people||'—')}</div><div class="detail-label">Responsável pelo evento</div><div class="detail-value">${esc(e.creator||'—')}</div>`;$('infoPanel').prepend(box);$('eventName').style.display='none';$('startDate').closest('.row').style.display='none';$('startTime').closest('.row').style.display='none';$('description').closest('.field').style.display='none';$('people').closest('.field').style.display='none';$('creator').closest('.field').style.display='none';$('detailCover').style.display=e.cover?'block':'none';$('infoPanel').querySelector('.form-actions').style.display='none';document.querySelector('[data-tab="info"]').textContent='Informações';}else{const d=$('detailView');if(d)d.remove();$('eventName').style.display='';$('startDate').closest('.row').style.display='';$('startTime').closest('.row').style.display='';$('description').closest('.field').style.display='';$('people').closest('.field').style.display='';$('creator').closest('.field').style.display='';$('infoPanel').querySelector('.form-actions').style.display='flex'}showModal('eventBackdrop')}function paintCover(){const s=currentCover?`url("${
            currentCover
        }
        ")`:'linear-gradient(135deg,#ececff,#f8f8fc)';$('coverPreview').style.backgroundImage=s;$('coverPreview').classList.toggle('has-cover',!!currentCover);$('coverPreview').textContent=currentCover?'':'Prévia da capa 16:9'}function showModal(id){const element=$(id);clearTimeout(Number(element.dataset.closeTimer)||0);delete element.dataset.closeTimer;element.classList.remove('closing');element.classList.add('open')}function close(id){const element=$(id);clearTimeout(Number(element.dataset.closeTimer)||0);element.classList.add('closing');element.dataset.closeTimer=String(setTimeout(()=>{element.classList.remove('open','closing');delete element.dataset.closeTimer},180))}function toast(msg){const e=$('toast');e.textContent=msg;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2400)}document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{if(!t.closest('#eventBackdrop'))return;setTab(t.dataset.tab)});document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>close(b.dataset.close));$('eventBackdrop').onclick=e=>{if(e.target===$('eventBackdrop'))close('eventBackdrop')};$('exportBackdrop').onclick=e=>{if(e.target===$('exportBackdrop'))close('exportBackdrop')};document.addEventListener('keydown',e=>{if(e.key==='Escape'){close('eventBackdrop');close('exportBackdrop')}});$('startDate').onchange=()=>{if($('endDate').value<$('startDate').value)$('endDate').value=$('startDate').value;if($('recurrence').value!=='none')$('recurrenceUntil').value=iso(dateAtInterval(parse($('startDate').value),'year',1));datesList($('startDate').value,$('endDate').value,selectedDays())};$('endDate').onchange=()=>datesList($('startDate').value,$('endDate').value,selectedDays());['recurrence','recurrenceInterval','recurrenceUnit','recurrenceUntil'].forEach(id=>$(id).addEventListener('change',()=>{if(id==='recurrence')syncRecurrenceControls();datesList($('startDate').value,$('endDate').value,selectedDays())}));$('recurrence').addEventListener('input',syncRecurrenceControls);function selectedDays(){return [...$('priorityDays').querySelectorAll('input:checked')].map(x=>x.value)}$('priorityEnabled').onchange=()=>{$('priorityDaysWrap').style.display=$('priorityEnabled').checked?'block':'none';datesList($('startDate').value,$('endDate').value,selectedDays())};$('coverFile').onchange=()=>{const f=$('coverFile').files[0];if(!f)return;if(!f.type.startsWith('image/'))return toast('Escolha um arquivo de imagem');const reader=new FileReader();reader.onload=()=>{currentCover=reader.result;paintCover();$('useCoverColors').click()};reader.readAsDataURL(f)};$('removeCover').onclick=()=>{currentCover='';$('coverFile').value='';paintCover()};$('useCoverColors').onclick=()=>{if(!currentCover)return toast('Adicione uma capa primeiro');const im=new Image();im.onload=()=>{const cv=document.createElement('canvas');cv.width=32;cv.height=18;const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0,32,18);const px=cx.getImageData(0,0,32,18).data;let r=0,g=0,b=0,n=0;for(let i=0;i<px.length;i+=4){r+=px[i];g+=px[i+1];b+=px[i+2];n++}const hex='#'+[r/n,g/n,b/n].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');$('customColor').value=hex;document.documentElement.style.setProperty('--accent',hex);toast('Paleta atualizada com uma cor média da capa')};im.src=currentCover};document.addEventListener('change',ev=>{if(ev.target.matches('input[name=color]'))$('customColor').value=(colors.find(c=>c.id===ev.target.value)||colors[0]).main});$('customColor').oninput=()=>{const c=$('customColor').value;document.documentElement.style.setProperty('--accent',c)};
function saveEvent(ev){ev.preventDefault();const id=$('eventId').value||`${Date.now()}-${Math.random().toString(36).slice(2,7)}`,start=$('startDate').value,end=$('endDate').value;if(!start||!end)return toast('Informe as datas de início e término');if(end<start){$('endDate').setCustomValidity('A previsão de término precisa ser após o início.');$('endDate').reportValidity();return}$('endDate').setCustomValidity('');const old=events.find(x=>x.id===id),custom=$('customColor').value,priority=$('priorityEnabled').checked,recurrence=recurrenceFromForm(),chosen=priority?selectedDays():[],item={id,name:$('eventName').value.trim(),start,end,startTime:$('startTime').value,endTime:$('endTime').value,description:$('description').value.trim(),people:$('people').value.trim(),creator:$('creator').value.trim(),extraNotes:$('eventNotes').value.trim(),group:$('eventGroup').value.trim(),color:document.querySelector('input[name=color]:checked')?.value||'violet',customColor:custom===((colors.find(c=>c.id===(document.querySelector('input[name=color]:checked')?.value||'violet'))||colors[0]).main)?'':custom,cover:currentCover,priority:chosen.length>0,priorityDates:chosen,showStart:$('showStart').checked,showEnd:$('showEnd').checked,recurrence};if(recurrence&&(!recurrence.until||recurrence.until<start)){setTab('settings');$('recurrenceUntil').focus();return toast('Informe até quando o evento deve se repetir, após o início.')}if(!item.name||!item.description||!item.creator){setTab('info');return toast('Preencha nome, descrição e responsável pelo evento')}if(old)events=events.map(x=>x.id===id?item:x);else events.push(item);persist();close('eventBackdrop');render();toast(old?'Evento atualizado':'Evento criado')}$('eventForm').onsubmit=saveEvent;function remove(){const id=$('eventId').value;if(!id)return;events=events.filter(e=>e.id!==id);persist();close('eventBackdrop');render();toast('Registro removido')}$('deleteEvent').onclick=remove;$('deleteEvent2').onclick=remove;$('newEvent').onclick=()=>openForm();$('prev').onclick=()=>{view=new Date(view.getFullYear(),view.getMonth()-1,1);render()};$('next').onclick=()=>{view=new Date(view.getFullYear(),view.getMonth()+1,1);render()};const goToday=()=>{view=new Date(today.getFullYear(),today.getMonth(),1);render()};$('todayTop').onclick=goToday;$('todayBtn').onclick=goToday;
function openDetails(id){openForm(id)}$('exportOpen').onclick=()=>{$('exportFrom').value=`${view.getFullYear()}-${String(view.getMonth()+1).padStart(2,'0')}`;$('exportTo').value=$('exportFrom').value;showModal('exportBackdrop')};function monthKey(y,m){return `${y}-${String(m+1).padStart(2,'0')}`}function drawMonth(y,m){const scale=3,w=1800,h=1290,canvas=document.createElement('canvas');canvas.width=w*scale;canvas.height=h*scale;const ctx=canvas.getContext('2d');ctx.scale(scale,scale);const dark=document.body.classList.contains('dark');ctx.fillStyle=dark?'#08090a':'#f4f4f4';ctx.fillRect(0,0,w,h);ctx.fillStyle=dark?'#121416':'#fff';roundRect(ctx,34,30,w-68,h-60,24);ctx.fill();ctx.fillStyle=dark?'#eceeef':'#20242b';ctx.font='700 38px Arial';const mtitle=fmt(new Date(y,m,1),{month:'long',year:'numeric'});ctx.fillText(mtitle[0].toUpperCase()+mtitle.slice(1),72,100);ctx.fillStyle='#7f8590';ctx.font='16px Arial';ctx.fillText('A.C.A.  /  AGENDA INSTITUCIONAL',w-410,95);const left=68,top=150,gridW=w-136,cellW=gridW/7,cellH=174;const labels=['DOM','SEG','TER','QUA','QUI','SEX','SÁB'];ctx.font='bold 14px Arial';ctx.textAlign='center';labels.forEach((l,i)=>{ctx.fillStyle='#8b9099';ctx.fillText(l,left+cellW*(i+.5),top+22)});const first=new Date(y,m,1),off=first.getDay(),base=new Date(y,m,1-off);ctx.textAlign='left';for(let i=0;i<42;i++){const d=new Date(base);d.setDate(base.getDate()+i);const x=left+(i%7)*cellW,yy=top+38+Math.floor(i/7)*cellH;ctx.strokeStyle=dark?'#303336':'#e8eaf0';ctx.lineWidth=1;ctx.strokeRect(x,yy,cellW,cellH);ctx.fillStyle=d.getMonth()===m?(dark?'#e7e9ea':'#353943'):(dark?'#656b70':'#c4c7ce');ctx.font='bold 17px Arial';ctx.fillText(String(d.getDate()),x+12,yy+25);const day=iso(d),list=events.flatMap(e=>occurrenceList(e,day,day));let line=0;for(const e of list.slice(0,4)){const c=color(e.color,e.customColor),priority=(e.priorityDates||[]).includes(day),ey=yy+38+line*34;ctx.fillStyle=c.bg;ctx.fillRect(x+7,ey,cellW-14,30);ctx.fillStyle=c.main;ctx.fillRect(x+7,ey,3,30);ctx.fillStyle=c.text;ctx.font='bold 11px Arial';const pre=priority?'⚠ ':e.start===day&&e.showStart!==false?'↗ ':'';const post=e.end===day&&e.showEnd!==false?' ↙':'';let txt=pre+e.name+post;ctx.fillText(txt.slice(0,28),x+14,ey+12);ctx.fillStyle=dark?'#c1c5c8':'#555b66';ctx.font='9px Arial';const details=[e.description,e.people?'Pessoas: '+e.people:'',e.creator?'Resp.: '+e.creator:'',e.extraNotes].filter(Boolean).join(' · ');if(details)ctx.fillText(details.slice(0,47),x+14,ey+25);line++}if(list.length>4){ctx.fillStyle='#777';ctx.font='11px Arial';ctx.fillText(`+${list.length-4} eventos`,x+12,yy+38+line*34)}}return canvas}function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}$('downloadImages').onclick=async()=>{const from=$('exportFrom').value,to=$('exportTo').value;if(!from||!to)return toast('Selecione os meses');if(to<from)return toast('O último mês deve ser igual ou posterior ao primeiro');const [fy,fm]=from.split('-').map(Number),[ty,tm]=to.split('-').map(Number),count=(ty-fy)*12+tm-fm+1;if(count>24)return toast('Escolha no máximo 24 meses por vez');for(let n=0;n<count;n++){const d=new Date(fy,fm-1+n,1),canvas=drawMonth(d.getFullYear(),d.getMonth()),blob=await new Promise(ok=>canvas.toBlob(ok,'image/png'));if(!blob){toast('Não foi possível gerar a imagem');return}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`ACA-agenda-${monthKey(d.getFullYear(),d.getMonth())}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);await new Promise(ok=>setTimeout(ok,220))}close('exportBackdrop');toast(`${count} imagem${count===1?'':'s'} PNG baixada${count===1?'':'s'} em alta resolução`)};const themeButton=$('themeToggle');themeButton.onclick=()=>{const dark=document.body.classList.toggle('dark');themeButton.setAttribute('aria-pressed',String(dark))};document.body.classList.add('dark');render()})();

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}

