import {catalog,groups} from '@aesthetic/exercise-library'
import {records,totals} from '@aesthetic/workout-engine'
import type {Snapshot} from './index.ts'
import {defaults,weight,type Profile} from './profile.ts'
import type {Account,Replication} from './cloud.ts'
export interface SettingsProps{profile:Profile;save:(p:Profile)=>void;disabled:boolean;auth:Account;sync:Replication}
export interface DashboardProps{data:Snapshot;full:boolean;go:(name:string,id?:string)=>void;start:(plan:string)=>void;disabled:boolean}
export function report(data:Snapshot,now:number,day:(at:number)=>number,period=7){
 const p=data.profile??defaults,today=day(now),weekday=((today+3)%7+7)%7
 const history=data.history.filter(h=>h.end<=now)
 const seen=new Set(history.map(h=>day(h.end)))
 let streak=0
 const last=today-(seen.has(today)?0:1)
 while(seen.has(last-streak))streak++
 const week=p.week.map((id,i)=>({plan:catalog.templates.find(t=>t.id===id),done:seen.has(today-weekday+i)}))
 const all=new Set<string>()
 const byGroup=new Map<string,number>()
 const trend=new Map<string,{at:number;kg:number;reps:number}[]>()
 let sets=0,volume=0,reps=0,ms=0,prior=0,sessions=0,total=0
 const bars=Array<number>(period).fill(0)
 for(const h of history){
 const age=today-day(h.end)
 const counts=totals(h.items)
 total+=counts.completed
 if(age>=period&&age<2*period)prior+=counts.completed
 if(age<period){
 sessions++;sets+=counts.completed;volume+=counts.volumeKg;reps+=counts.completedReps;ms+=h.end-h.start-h.pausedMs
 bars[period-1-age]=(bars[period-1-age]??0)+counts.completed
 }
 for(const item of h.items){
 const e=catalog.exercises.find(e=>e.id===item.target.exercise)
 if(!e)continue
 all.add(e.group)
 if(age<period)byGroup.set(e.group,(byGroup.get(e.group)??0)+item.sets.length)
 const series=trend.get(e.name)??[]
 for(const s of item.sets){
 const prev=series.at(-1)
 if(!prev||prev.at!==h.end)series.push({at:h.end,kg:s.kg,reps:s.reps})
 else if(s.kg>prev.kg||(s.kg===prev.kg&&s.reps>prev.reps)){prev.kg=s.kg;prev.reps=s.reps}
 }
 trend.set(e.name,series)
 }
 }
 const gains=records(history).reverse()
 const milestones=[history.length>0&&'First workout',history.length>=10&&'10 workouts',streak>=7&&'7-day streak',total>=100&&'100 sets',groups.every(g=>all.has(g))&&'Full body',!!gains.length&&'Personal record'].filter(Boolean)
 const untrained=groups.filter(g=>!byGroup.has(g))
 const stats=[[String(sessions),'Workouts'],[String(sets),'Sets'],[String(reps),'Reps'],[weight(Math.round(volume*100)/100,p)+' '+p.unit,'Load × reps'],[Math.round(ms/60000)+' min','Training'],[String(streak),'Day streak']]
 const insight=!sessions?'Finish a workout to begin your training log.':sets+' sets vs '+prior+' in the preceding '+period+' days. '+(untrained.length?'No primary sets logged for '+untrained.join(', ')+'.':'All primary groups logged.')
 return {stats,insight,bars,week,weekday,plan:week[weekday]?.plan,byGroup:[...byGroup],trend:[...trend],gains,milestones,days:week.filter(x=>x.done).length,xp:history.length*100,level:1+Math.floor(history.length/5)}
}
