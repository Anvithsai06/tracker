// Original vector drawings with joint coordinates adapted from the owner's reference/v1/motion.js.
import {groups} from './legacy.ts'
import {source} from './data.ts'
export type ExerciseEntry=typeof source.exercises[number]
export const guidance='Breathe out during effort and in on the return. Stop if the movement hurts.'
export const safetySource='https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/weight-training/art-20045842'
const patterns=['Shoulder abduction','Overhead press','Horizontal press','Horizontal press','Horizontal pull','Reverse fly','Elbow flexion','Elbow flexion','Wrist flexion','Wrist extension','Elbow extension','Elbow extension','Trunk flexion','Leg raise','Hip extension','Hip extension','Squat','Lunge','Hip hinge','Knee flexion','Calf raise','Calf raise']
export function guide(e:ExerciseEntry){
 return {pattern:patterns[e.legacyId],steps:[e.start,e.move,'Return slowly to the starting position'],avoid:e.error,breathing:guidance,related:source.exercises.filter(x=>x.group===e.group&&x.id!==e.id)}
}
export function matching(group:string,query=''){
 return source.exercises.filter(e=>(!group||e.group===group||e.secondary===group)&&e.name.toLowerCase().includes(query.trim().toLowerCase()))
}
type P=[number,number]
function joints(i:number,t:number){
 let h:P=[120,95],s:P=[120,47],k:P=[131,137],f:P=[136,180],e:P=[144,74],w:P=[147,106],other:[P,P]|undefined
 const front=[0,1,5,6,7,10].includes(i),seat=[8,9,21].includes(i)
if(seat){h=[100,124];s=[100,76];k=[150,124];f=[150,180-(i===21?18*t:0)];e=[105,109];w=[148,109]}
if([4,11,18].includes(i)){const r=i===18?t:1;h=[110-16*r,95+8*r];s=[h[0]+48*Math.sin(r),h[1]-48*Math.cos(r)];k=[130,138];f=[126,180];e=[s[0],s[1]+32];w=[s[0],s[1]+64]}
if(i===0){const a=t*1.55;e=[136+31*Math.sin(a),47+31*Math.cos(a)];w=[136+62*Math.sin(a),50+62*Math.cos(a)]}
if(i===1){s=[120,70];h=[120,116];e=[165-22*t,73-36*t];w=[165-22*t,41-36*t]}
if(i===2){s=[144,165];h=[94,165];k=[60,135];f=[37,180];e=[117+27*t,163-30*t];w=[117+27*t,131-30*t]}
if(i===3){f=[23,180];k=[66,154+13*t];h=[106,131+27*t];s=[155,105+45*t];e=[155-31*t,142+20*t];w=[155,180]}
if(i===4){e=[135-27*t,109-38*t];w=[135-17*t,141-38*t]}
if(i===5){s=[120,71];e=[140+28*t,100-26*t];w=[144+55*t,128-51*t]}
if(i===6||i===7){const a=t*2.52;e=[141,81];w=[141+33*Math.sin(a),81+33*Math.cos(a)]}
if(i===10){s=[120,80];h=[120,124];e=[118,46];w=[118-32*Math.sin(t*2.2),46-32*Math.cos(t*2.2)]}
if(i===11){e=[104,72];w=[104-33*Math.sin(t*1.65),72+33*Math.cos(t*1.65)]}
if(i>=12&&i<=14){s=[65,165];h=[116,165];k=[151,128];f=[181,180];e=[95,175];w=[125,175]
if(i===12){s=[65+12*t,165-31*t];e=[s[0]+31,s[1]-6];w=[e[0]+30,e[1]-6]}
if(i===13){const a=t*1.42;k=[116+44*Math.cos(a),165-44*Math.sin(a)];f=[116+88*Math.cos(a),165-88*Math.sin(a)]}
if(i===14){h=[116,165-29*t];k=[154,128-13*t]}}
if(i===15){s=[161,112];h=[109,112];e=[161,146];w=[161,180];other=[[109,174],[54,174]];k=[109-49*t,165-56*t];f=[k[0]-50*Math.cos(t*1.55),k[1]-50*Math.sin(t*1.55)]}
if(i===16||i===17){h=[115-22*t,95+39*t];s=[115-5*t,47+42*t];k=[130+26*t,137-6*t];e=[s[0]+30,s[1]+6];w=[s[0]+60,s[1]+4];if(i===17)other=[[110-32*t,137+31*t],[110-75*t,180]]}
if(i===19){other=[k,f];f=[134-44*Math.sin(t*2),136+44*Math.cos(t*2)]}
if(i===20)for(const p of [h,s,k,f,e,w])p[1]-=13*t
 if(i===8||i===9){const a=(i===8?1:-1)*(1-2*t);w=[148+16*Math.cos(a),109+16*Math.sin(a)];e=[113,109]}
 if(i===5){h=[120,98];s=[120,73]}
 if(i===10){e=[142,48];w=[139-18*Math.sin(t*2.4),48-34*Math.cos(t*2.4)]}
 if(i===16||i===17)f=[141,180]
 if(i===18){k=[130+8*t,138];e=[s[0],s[1]+32];w=[s[0],s[1]+64]}
 if(i===2){s=[144,165];e=[127+17*t,162-29*t];w=[127+17*t,131-29*t]}
 if(i===20||i===19){e=[132,s[1]+32];w=[133,s[1]+61]}
 return {s,h,k,f,e,w,other,front,seat}
}
const skin='#d09a7e',dark='#9f6c59',light='#efbf99',ink='#171827',violet='#ad92ff',mint='#61e7d5'
function shape(d:string,c:string){return '<path d="'+d+'" fill="'+c+'"/>'}
function oval([x,y]:P,rx:number,ry:number,c:string,angle=0){
 return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" transform="rotate('+angle+' '+x+' '+y+')" fill="'+c+'"/>'
}
function link([x,y]:P,[u,v]:P,a:number,b:number,c:string){
 const l=Math.hypot(u-x,v-y),angle=Math.atan2(v-y,u-x)*180/Math.PI
 return '<g transform="translate('+x+' '+y+') rotate('+angle+')">'+
 shape('M0 '+(-a)+' Q '+l*.37+' '+(-a*1.35)+' '+l+' '+(-b)+' A'+b+' '+b+' 0 0 1 '+l+' '+b+' Q'+l*.37+' '+(a*1.25)+' 0 '+a+' A'+a+' '+a+' 0 0 1 0 '+(-a),c)+
 shape('M0 '+(-a*.73)+' Q'+l*.45+' '+(-a)+' '+l+' '+(-b*.68)+' L'+l*.32+' '+(-a*.35)+'Z','#ffffff27')+'</g>'
}
function wrap(view:string,body:string){return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'">'+body+'</svg>'}
export function movement(ex:ExerciseEntry,phase:number){
 const i=ex.legacyId,t=Math.max(0,Math.min(1,phase))
 const {s,h,k,f,e,w,other,front,seat}=joints(i,t)
 const mirror=([x,y]:P):P=>[240-x,y]
 const dir=Math.atan2(s[1]-h[1],s[0]-h[0])
 const head:P=[s[0]+25*Math.cos(dir),s[1]+25*Math.sin(dir)]
 const leg=(knee:P,foot:P,far:boolean)=>{
  const toe:P=[foot[0]+(front&&far?-14:14),[20,21].includes(i)?182:foot[1]+3]
  return link(h,knee,11,7,far?'#393b57':'#626887')+link(knee,foot,7,4,far?'#36384e':'#515778')+link(foot,toe,5,3,far?'#8379b9':violet)
 }
 const arm=(shoulder:P,elbow:P,hand:P,far:boolean)=>{
  const c=far?dark:skin
  const angle=i===7?90:0
  return link(shoulder,elbow,7,5,c)+link(elbow,hand,5.5,3,c)+oval(hand,4,5,c)+
  (ex.gear==='Dumbbells'?'<g transform="translate('+hand+') rotate('+angle+')">'+shape('M-9 -2H9V2H-9Z',light)+shape('M-10 -6H-6V6H-10ZM6 -6H10V6H6Z',mint)+'</g>':'')
 }
 let out=oval([120,188],97,4,'#090b15')
 if(seat)out+=shape('M63 133H128V140H63ZM69 140H75V187H69ZM117 140H123V187H117Z','#747699')
 if(other)out+=leg(other[0],other[1],true)
 else if(front)out+=leg(mirror(k),mirror(f),true)
 if(front)out+=arm([105,s[1]],mirror(e),mirror(w),false)
 out+=leg(k,f,false)+link(s,head,6,5,dark)+link(h,s,front?12:10,front?19:12,'#8868e2')
 out+=oval(h,front?15:12,10,'#575e84')+oval(head,10,12,skin,dir*180/Math.PI+90)
 out+='<g transform="translate('+head+') rotate('+(dir*180/Math.PI+90)+')">'+shape('M-10 3Q-16 -16 2 -13Q14 -12 10 -6L-3 -7L-6 2Z',ink)+oval([5,-1],1,1,ink)+(front?oval([-5,-1],1,1,ink):shape('M8 -3L13 3H8Z',skin))+'</g>'
 out+=arm(front?[135,s[1]]:s,e,w,false)
 const marker=(p:ReturnType<typeof joints>):P=>[3,12,16,17,18].includes(i)?p.s:[13,15,19,20,21].includes(i)?p.f:i===14?p.h:p.w
 const from=marker(joints(i,0)),to=marker(joints(i,1))
 const rotation=Math.atan2(to[1]-from[1],to[0]-from[0])*180/Math.PI
 out+='<g transform="translate(220 98) rotate('+rotation+')">'+shape('M-13 -1.5H5V-6L14 0L5 6V1.5H-13Z',mint)+'</g>'
 return wrap('-10 -18 260 220',out)
}

// Local coordinates: x across shoulders, y down, positive z faces the viewer.
// Project each tapered muscle surface around the vertical axis, then depth-sort.
export function anatomy(yaw:number,primary:string,secondary='',activity:Record<string,number>={}){
 const rad=yaw*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad)
 const surfaces:{z:number;str:string}[]=[]
 function region(group:string,x:number,y:number,z:number,rx:number,ry:number,rz:number,lean=0,base='#494d63'){
  const cx=110+x*c+z*s,depth=z*c-x*s, width=Math.hypot(rx*c,rz*s)
  const shade=group===primary&&group?violet:group===secondary&&group?mint:activity[group]?'#617bb4':group?'#737a95':base
  const a=lean*c
  const path='M0 '+(-ry)+'C'+width*1.45+' '+(-ry)+' '+width+' '+ry*.55+' 0 '+ry+'C'+(-width)+' '+ry*.55+' '+(-width*1.45)+' '+(-ry)+' 0 '+(-ry)+'Z'
  const top=shape(path,shade)+shape('M0 '+(-ry*.92)+' Q'+(-width*1.5)+' '+(-ry*.6)+' 0 '+ry*.8+' Q'+(-width*.46)+' 0 0 '+(-ry*.92),'#ffffff32')
  surfaces.push({z:depth,str:'<g transform="translate('+cx+' '+y+') rotate('+a+')" stroke="#151825" stroke-width=".65">'+top+'</g>'})
 }
 surfaces.push({z:0,str:oval([110,26],Math.hypot(14*c,17*s),19,'#777d94')+oval([110,51],10,16,'#50576d')+oval([110,104],Math.hypot(33*c,19*s),54,'#41475c')+oval([110,158],Math.hypot(26*c,18*s),24,'#444960')})
 for(const side of [-1,1]){
  const r=(g:string,x:number,y:number,z:number,w:number,h:number,d:number,a=0)=>region(g,x*side,y,z,w,h,d,a*side)
  r('',15,59,0,18,11,12,21);r('',15,207,0,13,51,13);r('',16,286,0,9,46,9)
  r('',56,157,2,7,39,7,-9);r('',42,92,0,11,39,11,-11)
  r('Shoulders',36,74,0,14,17,14,-18)
  r('Chest',16,82,16,17,17,7,17)
  r('Back',15,94,-14,17,42,8,16)
  r('Biceps',44,103,8,8,21,6,-12)
  r('Triceps',44,103,-8,8,22,6,-12)
  r('Forearms',54,143,1,8,24,8,-10)
  r('',60,178,4,6,14,6,-7)
  for(let n=0;n<4;n++)r('Core',7,103+n*12,19-n,7,8,4)
  r('Glutes',13,159,-13,14,20,11)
  r('Quadriceps',15,206,10,13,41,9,-2)
  r('Hamstrings',15,209,-10,12,39,8,1)
  r('Calves',16,277,-7,10,31,8)
  r('',16,248,5,8,11,7);r('',16,332,6,9,9,18)
 }
 return wrap('26 0 168 350',surfaces.sort((a,b)=>a.z-b.z).map(x=>x.str).join(''))
}
export const backGroups=groups.filter(g=>['Back','Triceps','Glutes','Hamstrings','Calves'].includes(g))
