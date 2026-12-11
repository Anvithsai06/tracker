import {z} from 'zod'
import {catalog} from '@aesthetic/exercise-library'
export const profileSchema=z.strictObject({
 name:z.string().trim().min(1).max(48),
 avatar:z.enum(['Λ','◈','◎','✦']),
 experience:z.enum(['New','Regular','Advanced']),
 goal:z.enum(['Consistency','Strength','Endurance','Muscle']),
 equipment:z.enum(['Any','Home','Gym']),
 target:z.int().min(1).max(7),
 duration:z.int().min(5).max(240),
 rest:z.int().min(0).max(600).nullable(),
 reduce:z.boolean(),contrast:z.boolean(),alerts:z.boolean(),
 unit:z.enum(['kg','lb']),
 week:z.array(z.string().refine(id=>catalog.templates.some(t=>t.id===id)).nullable()).length(7),
 measurements:z.array(z.strictObject({at:z.int().nonnegative(),kg:z.number().positive().max(999),waistCm:z.number().positive().max(500).nullable()}))
})
export type Profile=z.infer<typeof profileSchema>
export const defaults:Profile=profileSchema.parse({name:'Athlete',avatar:'Λ',experience:'New',goal:'Consistency',equipment:'Any',target:3,duration:45,rest:null,reduce:false,contrast:false,alerts:false,unit:'kg',week:catalog.week,measurements:[]})
export const weight=(kg:number,p:Profile)=>p.unit==='kg'?kg:Math.round(kg*220.462262)/100
export const kilograms=(value:number,p:Profile)=>p.unit==='kg'?value:Math.round(value/2.20462262*100)/100
export const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
export const space=(owner:string|null)=>{
 if(owner!==null&&!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(owner))throw Error('Invalid workspace')
 return 'aesthetic-workouts'+(owner?'-'+owner:'')
}
export function preferences(p:Profile){
 return [
 ['avatar','Avatar',['Λ','◈','◎','✦']],['goal','Goal',['Consistency','Strength','Endurance','Muscle']],['experience','Experience',['New','Regular','Advanced']],['equipment','Training location',['Any','Home','Gym']],['target','Days per week',[1,2,3,4,5,6,7]],['duration','Minutes per session',[15,30,45,60,75,90,120]],['rest','Rest in seconds',[null,0,15,30,45,60,90,120,180]],['unit','Weight unit',['kg','lb']],['alerts','Rest end alert',[false,true]],['reduce','Reduce motion',[false,true]],['contrast','High contrast',[false,true]],
 ...days.map((name,i)=>[i,name,[null,...catalog.templates.map(t=>t.id)]] as const)
 ] .map(row=>{
 const [key,title,options]=row as readonly [keyof Profile|number,string,readonly (string|number|boolean|null)[]]
 const current=typeof key==='number'?p.week[key]:p[key]
 return {title,options:options.map(value=>({label:value===null?(typeof key==='number'?'Rest day':'Routine default'):typeof value==='boolean'?(value?'On':'Off'):catalog.templates.find(t=>t.id===value)?.name??String(value),selected:current===value,apply:()=>typeof key==='number'?{...p,week:p.week.map((id,i)=>i===key?value as string|null:id)}:{...p,[key]:value}}))}
 })
}
