function anatomy(){return '<div style="display:flex">'+[false,true].map(back=>`<svg viewBox="0 0 132 300" width="50%"><ellipse cx="66" cy="22" rx="15" ry="19" fill="#555665"/><g stroke="#17181f" stroke-width="1.5">${[1,-1].map(m=>'<g transform="translate(66 0) scale('+m+' 1)">'+[[0,'M16 48Q43 43 39 76L23 65Z'],[back?2:1,'M1 50L17 46Q40 79 3 81Z'],[back?2:6,back?'M1 80L26 73L14 123H1Z':'M1 83L21 80L16 122H1Z'],[back?4:3,'M26 69Q46 69 42 103Q27 105 26 69'],[5,'M33 102Q50 93 54 140L47 145Z'],[back?7:8,'M1 122L19 119Q30 140 5 153Z'],[back?9:8,'M5 154L24 139Q31 182 18 207L10 204Z'],[10,'M10 209Q32 198 19 264H12Z']].map(([i,d])=>{let n=logs(7,groups[i]).length;return `<path tabindex="0" role="button" aria-label="${groups[i]}" onkeydown="if(event.key==='Enter')go(1,groups[${i}])" onclick="go(1,groups[${i}])" fill="${n>=6?'#65e5aa':n?'#ad8aff':'#626373'}" d="${d}"><title>${groups[i]} · ${n} sets</title></path>`}).join('')+'<path fill="#555665" d="M11 263h9l9 10H9ZM47 144l8-4 3 17-8 2ZM0 36h9l8 12H0Z"/></g>').join('')}</g><text x="66" y="294" fill="#aaaaba" text-anchor="middle" font-size="11">${back?'BACK':'FRONT'}</text></svg>`).join('')+'</div>'}
function demo(id,still=false){return `<svg role=img aria-label="${exercises[id].name} movement" viewBox="0 0 240 200" class=demo ${still?'':'data-motion='+id}>${pose(id,.65)}</svg>`}
function pose(i,t){
let h=[120,95],s=[120,47],k=[134,136],f=[136,180],e=[144,74],w=[147,106],other,front=[0,1,5,6,7].includes(i),seat=[8,9,21].includes(i)
if(seat){h=[100,124];s=[100,76];k=[150,124];f=[150,180-(i===21?18*t:0)];e=[105,109];w=[148,109]}
if([4,11,18].includes(i)){let r=i===18?t:1;h=[110-16*r,95+8*r];s=[h[0]+48*Math.sin(r),h[1]-48*Math.cos(r)];k=[130,138];f=[126,180];e=[s[0],s[1]+32];w=[s[0],s[1]+64]}
if(i===0){let a=t*1.55;e=[136+31*Math.sin(a),47+31*Math.cos(a)];w=[136+62*Math.sin(a),50+62*Math.cos(a)]}
if(i===1){s=[120,70];h=[120,116];e=[165-22*t,73-36*t];w=[165-22*t,41-36*t]}
if(i===2){s=[144,165];h=[94,165];k=[60,135];f=[37,180];e=[117+27*t,163-30*t];w=[117+27*t,131-30*t]}
if(i===3){f=[23,180];k=[66,154+13*t];h=[106,131+27*t];s=[155,105+45*t];e=[155-31*t,142+20*t];w=[155,180]}
if(i===4){e=[135-27*t,109-38*t];w=[135-17*t,141-38*t]}
if(i===5){s=[120,71];e=[140+28*t,100-26*t];w=[144+55*t,128-51*t]}
if(i===6||i===7){let a=t*2.52;e=[141,81];w=[141+33*Math.sin(a),81+33*Math.cos(a)]}
if(i===10){s=[120,80];h=[120,124];e=[118,46];w=[118-32*Math.sin(t*2.2),46-32*Math.cos(t*2.2)]}
if(i===11){e=[104,72];w=[104-33*Math.sin(t*1.65),72+33*Math.cos(t*1.65)]}
if(i>=12&&i<=14){s=[65,165];h=[116,165];k=[151,128];f=[181,180];e=[95,175];w=[125,175]
if(i===12){s=[65+12*t,165-31*t];e=[s[0]+31,s[1]-6];w=[e[0]+30,e[1]-6]}
if(i===13){let a=t*1.42;k=[116+44*Math.cos(a),165-44*Math.sin(a)];f=[116+88*Math.cos(a),165-88*Math.sin(a)]}
if(i===14){h=[116,165-29*t];k=[154,128-13*t]}}
if(i===15){s=[161,112];h=[109,112];e=[161,146];w=[161,180];other=[[109,174],[54,174]];k=[109-49*t,165-56*t];f=[k[0]-50*Math.cos(t*1.55),k[1]-50*Math.sin(t*1.55)]}
if(i===16||i===17){h=[115-22*t,95+39*t];s=[115-5*t,47+42*t];k=[130+26*t,137-6*t];e=[s[0]+30,s[1]+6];w=[s[0]+60,s[1]+4];if(i===17)other=[[110-32*t,137+31*t],[110-75*t,180]]}
if(i===19){other=[k,f];f=[134-44*Math.sin(t*2),136+44*Math.cos(t*2)]}
if(i===20)for(let p of [h,s,k,f,e,w])p[1]-=13*t
let out='<path d="M10 187H230" stroke="#565465"/>'
function line(a,b,width,color='#bfc2d2'){out+='<path d="M'+a+'L'+b+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round"/>'}
let accent='#b494ff',mirror=([x,y])=>[240-x,y]
if(seat)line([68,136],[127,136],8,'#74788d')
if(other||front){let [a,b]=other||[mirror(k),mirror(f)];line(h,a,17,'#717588');line(a,b,12,'#717588')}
line(h,k,18,i>=14&&i<20?accent:undefined);line(k,f,13,i>=20?accent:undefined);line(f,[f[0]+13,182],8)
line(h,s,front?35:25,[2,3,4,12,13].includes(i)?accent:'#81859e')
let angle=Math.atan2(s[1]-h[1],s[0]-h[0]),head=[s[0]+24*Math.cos(angle),s[1]+24*Math.sin(angle)]
line(head,[head[0],head[1]+2],24)
for(let flip of front?[mirror,x=>x]:[x=>x]){line(flip(front?[135,s[1]]:s),flip(e),13,[0,1,5,6,7,10,11].includes(i)?accent:'#d4d5e2');line(flip(e),flip(w),10,[8,9].includes(i)?accent:'#afb1c6')
let [x,y]=flip(w);if(i===8||i===9){let a=(i===8?1:-1)*(1-2*t);x+=16*Math.cos(a);y+=16*Math.sin(a);line(w,[x,y],7,accent)}
if(exercises[i].gear==='Dumbbells')line([x-(i===7?0:7),y-(i===7?7:0)],[x+(i===7?0:7),y+(i===7?7:0)],10,'#70dfcb')}
return out}
setInterval(()=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.querySelectorAll('[data-motion]').forEach(el=>el.innerHTML=pose(+el.dataset.motion,(1-Math.cos(Date.now()/550))/2))},50)
