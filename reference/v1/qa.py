from pathlib import Path
s=Path('index.html').read_text().replace("key='aesthetic-v1'","key='aesthetic-qa'")
Path('check.html').write_text(s.replace('render()</script>',"""window.onerror=(m,u,l)=>document.body.innerText=m+' line '+l
function check(b,m){if(!b)throw Error(m)}
async function test(){
if(sessionStorage.qa==='reload'){check(db.history.length===2,'persist');sessionStorage.removeItem('qa');go(0);main.insertAdjacentHTML('afterbegin','<section class=ok>PASS · screens, sessions, rest, overload and reload</section>');return}
db=initial();save()
for(let i=0;i<10;i++){go(i);check(main.innerText.length>10,'screen '+i)}
go(1);$('#q').value='lateral';renderLibrary();$('.tile').click();check(modal.querySelector('[data-motion]'),'demo');modal.close()
edit();addItem();$('#pick').value=1;addItem();draft.items.forEach(x=>{x.count=1;x.kg=5;x.rest=1;x.reps=10});commit()
for(let r of [10,12]){begin(db.plans.length-1);current().sets[0].reps=r;$('.dock button').click();check(done(db.active).length===1&&all(db.active).filter(pending).length===1,'sets');pauseRest();extend(15);pauseRest();db.active.timer.end=Date.now()+300;await new Promise(resolve=>setTimeout(resolve,800));check(db.active.i===1,'rest');complete();finish();check(page===4,'analytics')}
check(performanceText(0).includes('+2 reps'),'record');sessionStorage.qa='reload';location.reload()}
test().catch(e=>document.body.innerText=e.stack)</script>"""))
