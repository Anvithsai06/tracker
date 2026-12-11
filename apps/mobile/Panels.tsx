import {useState,useSyncExternalStore} from 'react'
import {preferences,profileSchema,kilograms,days,weight,defaults,modes,report,type Mode,type SettingsProps,type DashboardProps} from '@aesthetic/persistence'
import {catalog} from '@aesthetic/exercise-library'
import {Text,TextInput,View,Alert} from 'react-native'
import {Btn,styles as s} from './Explore'
const day=(at:number)=>{const d=new Date(at);return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)}
export function Dashboard({data,full,start,go,disabled}:DashboardProps){
 const [period,select]=useState(7)
 const p=data.profile??defaults,r=report(data,Date.now(),day,period)
 const date=(at:number)=>new Date(at).toLocaleDateString()
 const kg=(n:number)=>weight(n,p)+' '+p.unit
 const plan=r.plan
 const latest=data.history[0]
return <View style={s.box}>
<Text style={s.title}>{full?'Training progress':data.profile?p.avatar+'  Welcome, '+p.name:'Build your physique. Track your evolution.'}</Text>
{!full&&<>
<Text style={s.text}>{p.goal} · {p.duration} min</Text>
{latest&&<Text style={s.muted}>Latest · {latest.name} · {date(latest.end)}</Text>}
{plan?<Btn disabled={disabled} on text={'Start '+plan.name} run={()=>start(plan.id)}/>:<Text style={s.text}>Rest day</Text>}
<Btn text={data.profile?'Edit schedule':'Set up profile'} run={()=>go('Profile')}/></>}
<Text style={s.text}>This week · {r.days} / {p.target} days</Text>
<View style={s.row}>{r.week.map(({plan:t,done},i)=><Btn key={i} on={i===r.weekday} disabled={disabled||!t||!!data.active} text={days[i]+' '+(t?.name??'Rest')+(done?' ✓':'')} run={()=>t&&start(t.id)}/>)}</View>
{full&&<View style={s.row}>{[7,30].map(n=><Btn key={n} on={period===n} text={n+' days'} run={()=>select(n)}/>)}</View>}
<Text style={s.title}>Last {period} days</Text>
<View style={s.row}>{r.stats.map(([value,label])=><View style={s.box} key={label}><Text style={s.title}>{value}</Text><Text style={s.muted}>{label}</Text></View>)}</View>
{full&&<>
<Text style={s.text}>{r.insight}</Text>
<Text style={s.title}>Daily sets · oldest to today</Text>
<View style={{height:100,alignItems:'flex-end',flexDirection:'row',gap:3}}>{r.bars.map((n,i)=><View key={i} accessible accessibilityLabel={n+' sets'} style={{backgroundColor:'#8f79ec',height:Math.max(2,n*100/Math.max(1,...r.bars)),flex:1}}/>)}</View>
<Text style={s.title}>Primary sets</Text>
{r.byGroup.map(([name,n])=><Text key={name} style={s.text}>{name} · {n}</Text>)}
<Text style={s.title}>Level {r.level} · {r.xp} XP</Text><Text style={s.text}>{r.milestones.join(' · ')||'Start with one workout.'}</Text>
<Text style={s.title}>Personal records</Text>
{!r.gains.length&&<Text style={s.muted}>Repeat an exercise to compare sets.</Text>}
{r.gains.map((g,i)=><Text key={i} style={s.text}>{catalog.exercises.find(e=>e.id===g.exercise)?.name} · {kg(g.kg)} × {g.reps} · +{g.kind==='reps'?g.difference+' reps':kg(g.difference)}</Text>)}
<Text style={s.title}>Heaviest sets by session</Text>
{r.trend.map(([name,series])=><View key={name}><Text style={s.text}>{name}</Text>{series.map(x=><Text style={s.muted} key={x.at}>{date(x.at)} · {kg(x.kg)} × {x.reps}</Text>)}</View>)}
<Btn text="Log measurement" run={()=>go('Profile')}/>
{p.measurements.map(x=><Text style={s.text} key={x.at}>{date(x.at)} · {kg(x.kg)} {x.waistCm?' · '+x.waistCm+' cm waist':''}</Text>)}</>}
</View>}
export function Settings({profile,auth,sync,save,disabled}:SettingsProps){
 const [p,set]=useState(profile),[mass,weigh]=useState(''),[waist,measure]=useState(''),[message,warn]=useState('')
 const state=useSyncExternalStore(auth.subscribe,auth.get,auth.get)
 const cloud=useSyncExternalStore(sync.subscribe,sync.get,sync.get)
 const [mode,select]=useState<Mode>('Sign in'),[email,address]=useState(''),[password,secret]=useState(''),[code,token]=useState('')
 const submit=()=>{
 const result=profileSchema.safeParse({...p,measurements:mass||waist?[{kg:kilograms(Number(mass),p),waistCm:waist?Number(waist):null,at:Date.now()},...p.measurements]:p.measurements})
 if(!result.success)return warn('Check your display name and enter a positive body weight with any waist reading.')
 save(result.data)
 }
 const login=()=>{void auth.run(mode,email,password,code);secret('');token('')}
 const needsCode=mode==='Verify email'||mode==='Reset password'
 const needsPassword=mode!=='Verify email'&&mode!=='Request reset'
 const [expanded,open]=useState('')
 const input=(label:string,value:string,change:(s:string)=>void,hidden=false)=><View><Text style={s.text}>{label}</Text><TextInput style={s.input} accessibilityLabel={label} autoCapitalize="none" autoCorrect={false} value={value} onChangeText={change} secureTextEntry={hidden}/></View>
 return <>
 <View style={s.box}><Text style={s.title}>{state.email||'Guest workspace'}</Text>
 {state.owner?<><Text style={s.text}>{cloud.message}</Text>
 {cloud.conflict?( ['device','cloud'] as const).map(pick=><Btn key={pick} disabled={disabled} text={'Keep '+pick} run={()=>Alert.alert('Keep '+pick+' profile and workout?',undefined,[{text:'Cancel'},{text:'Confirm',onPress:()=>void sync.run(pick)}])}/>):<Btn text="Sync now" disabled={cloud.busy||disabled} run={()=>void sync.run()}/>}
 <Btn text="Sign out" disabled={disabled||state.busy} run={()=>void auth.run('Sign out')}/></>:<>
 <Text style={s.text}>Guest workouts stay on this device. Signing in opens a separate synced workspace.</Text>
 {auth.client?<><View style={s.row}>{modes.map(x=><Btn key={x} on={mode===x} text={x} run={()=>{select(x);secret('');token('')}}/>)}</View>
 {input('Email',email,address)}{needsCode&&input('Email code',code,token)}{needsPassword&&input('Password',password,secret,true)}
 <Btn on disabled={disabled||state.busy} text={'Continue · '+mode} run={login}/></>:<Text style={s.muted}>Cloud accounts unavailable in this build.</Text>}</>}
 <Text accessibilityLiveRegion="polite" style={s.text}>{state.notice}</Text></View>
 <Text style={s.title}>Preferences & weekly plan</Text>{input('Display name',p.name,x=>set({...p,name:x}))}
 {preferences(p).map(({title,options})=><View key={title}><Btn text={title+' · '+options.find(o=>o.selected)?.label} run={()=>open(title===expanded?'':title)}/>
 {title===expanded&&<View style={s.row}>{options.map((o,i)=><Btn key={i} text={o.label} on={o.selected} run={()=>{set(o.apply());open('')}}/>)}</View>}</View>)}
 <Text style={s.title}>New measurement</Text>
 {input('Body weight ('+p.unit+')',mass,weigh)}{input('Waist (cm, optional)',waist,measure)}
 <Text style={s.text}>{message}</Text>
 <Btn on disabled={disabled} text="Save profile" run={submit}/></>}
