const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog'),key='aesthetic-v1'
let db=JSON.parse(localStorage.getItem(key)||'null')||initial(),page=0,filter='',draft,toast
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const btn=(name,action,c='')=>`<button class="${c}" onclick="${action}">${name}</button>`, bar=(a,b)=>`<div class=bar><div style="width:${100*a/(b||1)}%"></div></div>`
const select=(a,v,change,id='')=>`<select aria-label="Choose option" id="${id}" onchange="${change}">${a.map((x,i)=>`<option value="${i}" ${i==v?'selected':''}>${esc(x)}</option>`).join('')}</select>`
const field=(label,v,action,min=0,max=999,step=1)=>`<label>${label}<input type=number min=${min} max=${max} step=${step} value="${v}" onchange="if(!this.value||!this.checkValidity()){this.value=this.defaultValue;return};this.defaultValue=this.value;${action}"></label>`
function note(t){clearTimeout(toast);$('aside').textContent=t;toast=setTimeout(()=>$('aside').textContent='',3000)}
function save(){try{localStorage.setItem(key,JSON.stringify(db))}catch{alert('Storage full or blocked. Changes are only in memory. Export your data in Settings.')}}
function show(t){modal.innerHTML='<div class=spread><b class=tag>Aesthetic</b>'+btn('Close','modal.close()','link')+'</div>'+t;modal.showModal();modal.scrollTop=0}
const names=['Overview','Exercises','Workout','Planner','Progress','History','Body stats','Achievements','Coach','Settings']
const paths=['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','M4 5h16v15H4zM8 5v15M11 10h6','M3 9v6m3-9v12m0-6h12m0-6v12m3-9v6','M3 5h18v16H3zM3 10h18M8 3v4M16 3v4','M3 19l6-7 4 3 8-11m-6 0h6v6','M3 12a9 9 0 1 0 2-6L3 9m0-6v6h6m3-2v6l4 2','M3 4h18v16H3zM8 9q4-4 8 0l-4 5z','M7 3h10v6a5 5 0 0 1-10 0zM7 5H3q0 6 4 6m10-6h4q0 6-4 6m-5 3v6m-4 0h8','M12 2q0 10 10 10-10 0-10 10 0-10-10-10 10 0 10-10','M3 7h18M3 17h18M8 4v6m8 4v6']
function go(i,g=''){modal.close();filter=g;page=i;render();scrollTo(0,0)}
function render(){
$('nav').innerHTML='<strong><i>Λ</i> AESTHETIC</strong>'+names.map((n,i)=>(i===4?'<small>Insights</small>':i===8?'<small>Personal</small>':'')+btn('<svg viewBox="0 0 24 24"><path d="'+paths[i]+'"/></svg>'+n,'go('+i+')',page===i?'on':'')).join('')+btn('<svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/></svg>More','more()',page>=4?'more on':'more')
main.innerHTML=(page?'<h1>'+names[page]+'</h1>':'')+[home,library,workout,planner,reports,historyView,bodyView,badges,coach,settings][page]()
$('nav button:nth-of-type('+Math.min(page+1,10)+')').setAttribute('aria-current','page')
if(page===1)renderLibrary()
tick()
}
function more(){show(names.slice(4).map((n,i)=>btn(n,'go('+(i+4)+')')).join(' '))}
function day(t=Date.now()){return new Date(t).toDateString()}
function weekday(){return (new Date().getDay()+6)%7}
function calendar(){return '<div class="row week">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((n,i)=>{let d=new Date();d.setDate(d.getDate()+i-weekday());let done=db.history.some(h=>day(h.end)===day(d));return `<div>${n}<b class="${i===weekday()?'today':''}">${d.getDate()}</b>${done?'<span class=ok>Done</span>':db.week[i]<0?'Off':i<weekday()&&db.since&&d>db.since?'Missed':'Plan'}</div>`}).join('')+'</div>'}
function home(){
let index=db.week[weekday()],p=db.active||db.plans[index],sets=p?.items.flatMap(x=>x.sets||Array(x.count).fill({}))||[],n=sets.filter(x=>x.done).length
return `<div class=spread><div><div class=tag>${new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</div><h1>Welcome, ${esc(db.prefs.name)}</h1></div>${btn('＋ Create workout','edit()')}</div>
<div class=grid><div><section class=hero><svg viewBox="0 0 300 300">${Array.from({length:27},(_,i)=>`<path d="M${30+i*8} 340 Q${300-i*5} 130 ${140+i*8} -20" stroke="#b99aff" opacity=".42" stroke-width="3" fill="none"/>`).join('')}</svg><div class=tag>${db.active?'In progress':'Today’s workout'}</div><h1>${esc(p?.name||'Rest day')}</h1><p>${p?p.items.length+' exercises · '+sets.length+' sets · '+(sets.filter(s=>!s.done&&!s.skip).length)+' left':'Your next session is in Planner'}</p><div>${n} sets completed · ${Math.round(n*100/(sets.length||1))}%</div>${bar(n,sets.length)}${btn(db.active?'Resume workout →':p?'Start workout →':'Choose routine',p?'begin('+index+')':'go(3)','primary')}</section>
<section><div class=spread><h2>This week</h2>${btn('Planner →','go(3)','link')}</div>${calendar()}${stats([['Day streak',streak()],['Workouts',db.history.length],['Minutes',Math.round(sum(db.history,h=>h.end-h.start)/60000)]])}</section>
<section><h2>Recent workouts</h2>${historyView(3)}</section></div><div><section><div class=spread><h2>Muscle coverage</h2><small>7 days</small></div>${anatomy()}<small>Grey · untrained　 Violet · 1–5 sets　 Green · 6+</small></section><section><h2>Training tools</h2>${[1,4,8,9].map(i=>btn(names[i]+' ↗','go('+i+')','link')).join('')}</section></div></div>`}
function library(){return `<section><input type=search aria-label="Search exercises" placeholder="Search exercises" id=q oninput=renderLibrary()><div class=row>${select(['All muscles',...groups],groups.indexOf(filter)+1,'renderLibrary()','muscle')}${select(['All equipment','Bodyweight','Dumbbells'],0,'renderLibrary()','gear')}${select(['By muscle','A–Z','Beginner first'],0,'renderLibrary()','sort')}</div><div id=summary></div></section><div class=cards id=results></div>`}
function renderLibrary(){for(let [id,label] of [['muscle','Muscle group'],['gear','Equipment'],['sort','Sort exercises']])$('#'+id).setAttribute('aria-label',label)
let g=groups[$('#muscle').value-1],a=exercises.filter(e=>(!g||e.group===g)&&(!+$('#gear').value||e.gear===$('#gear').selectedOptions[0].text)&&e.name.toLowerCase().includes($('#q').value.toLowerCase()))
let k=['','name','level'][$('#sort').value];if(k)a.sort((x,y)=>x[k].localeCompare(y[k]))
$('#summary').textContent=g?g+' · '+logs(7,g).length+' weekly sets · '+logs(30,g).length+' monthly sets':a.length+' exercises'
$('#results').innerHTML=a.map(e=>btn(demo(e.id,true)+'<span class=tag>'+e.group+'</span><h2>'+e.name+'</h2><small>'+e.gear+' · '+e.level+'</small>','detail('+e.id+')','tile')).join('')||'No matching exercises.'}
function detail(id){let e=exercises[id],p=db.custom[id]||prescription(id)
show(`<h2>${e.name}</h2>${demo(id)}<b>${e.group} · ${e.secondary}</b><p>${e.gear} · ${e.level}</p>1. ${e.start}.<br>2. ${e.move}.<br>3. Return slowly. Exhale on effort and inhale on return.<p>Avoid — ${e.error.toLowerCase()}.</p><div class=row>${controls(p,'db.custom['+id+']')}</div><p>${performanceText(id)}</p>${btn(db.active?'Add to session':'Start workout','single('+id+')','primary')}`);db.custom[id]=p}
