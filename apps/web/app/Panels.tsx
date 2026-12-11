import {useState,useSyncExternalStore} from 'react'
import {preferences,profileSchema,kilograms,days,weight,defaults,modes,report,type Mode,type SettingsProps,type DashboardProps} from '@aesthetic/persistence'
import {catalog} from '@aesthetic/exercise-library'
const day=(at:number)=>{const d=new Date(at);return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)}
export function Dashboard({data,full,start,go,disabled}:DashboardProps){
 const [period,select]=useState(7)
 const p=data.profile??defaults,r=report(data,Date.now(),day,period)
 const date=(at:number)=>new Date(at).toLocaleDateString()
 const kg=(n:number)=>weight(n,p)+' '+p.unit
 const plan=r.plan
 const latest=data.history[0]
return <>
{!full?<div className="hero">
<small>{p.avatar}  {p.goal}  /  {p.duration} MIN</small>
<h1>{data.profile?'Welcome, '+p.name:'Build your physique.'}</h1>
<p>{!data.profile?'Track your evolution. Start locally or set up a profile.':latest?'Last session · '+latest.name+' · '+date(latest.end):'Your first session starts here.'}</p>
{plan?<button disabled={disabled} className="primary" onClick={()=>start(plan.id)}>Start {plan.name} →</button>:<b>Rest day</b>}
<button onClick={()=>go('Profile')}>{data.profile?'Edit schedule':'Set up profile'}</button>
</div>:<><h1>Training progress</h1>{[7,30].map(n=><button key={n} aria-pressed={period===n} onClick={()=>select(n)}>{n} days</button>)}</>}
<h2>This week · {r.days} / {p.target} days</h2>
<div className="week">{r.week.map(({plan:t,done},i)=><button disabled={disabled||!t||!!data.active} className={i===r.weekday?'today':''} key={i} onClick={()=>t&&start(t.id)}><b>{days[i]} {done?'✓':''}</b><span>{t?.name??'Rest'}</span></button>)}</div>
<h3>Last {period} days</h3>
<div className="stats">{r.stats.map(([value,label])=><div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div>
{full&&<>
<h2>Sets per day</h2>
<div className="bars">{r.bars.map((n,i)=><div key={i} title={period-1-i+' days ago · '+n+' sets'} style={{height:Math.max(2,100*n/Math.max(1,...r.bars))+'%'}}><small>{n||''}</small></div>)}</div>
<p>Oldest → today · {r.insight}</p>
<section><article><h2>Primary muscle sets</h2>{r.byGroup.map(([name,n])=><div key={name}>{name} · {n}<progress value={n} max={Math.max(...r.byGroup.map(x=>x[1]))}/></div>)}
<button onClick={()=>go('Anatomy')}>Explore movements</button></article>
<article><h2>Milestones</h2><p>Level {r.level} · {r.xp} XP</p>{r.milestones.join(' · ')||'Start with one workout.'}
<h3>Personal records</h3>{!r.gains.length&&'Repeat an exercise to compare sets.'}
{r.gains.map((g,i)=><p key={i}>{catalog.exercises.find(e=>e.id===g.exercise)?.name} · {kg(g.kg)} × {g.reps} · +{g.kind==='reps'?g.difference+' reps':kg(g.difference)}</p>)}</article></section>
<h2>Heaviest sets by session</h2>
{r.trend.map(([name,series])=><details key={name}><summary>{name}</summary>{series.map(x=><p key={x.at}>{date(x.at)} · {kg(x.kg)} × {x.reps}</p>)}</details>)}
<h2>Body measurements</h2>
<button onClick={()=>go('Profile')}>Log measurement</button>
{p.measurements.map(x=><p key={x.at}>{date(x.at)} · {kg(x.kg)} {x.waistCm?' · '+x.waistCm+' cm waist':''}</p>)}
</>}
</>
}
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
return <>
<h1>Profile</h1>
<article><h2>{state.email||'Guest workspace'}</h2>
{state.owner?<><p>{cloud.message}</p>{cloud.conflict?<>{(['device','cloud'] as const).map(pick=><button disabled={disabled} key={pick} onClick={()=>{if(confirm('Keep '+pick+' profile and active workout?'))void sync.run(pick)}}>Keep {pick}</button>)}</>:<button disabled={cloud.busy||disabled} onClick={()=>void sync.run()}>Sync now</button>}
<button disabled={state.busy||disabled} onClick={()=>void auth.run('Sign out')}>Sign out</button></>:<>
<p>Guest workouts stay on this device. Signing in opens a separate synced workspace.</p>
{!auth.client?<small>Cloud accounts are unavailable in this build.</small>:<form onSubmit={event=>{event.preventDefault();login()}}>
{modes.map(x=><button key={x} type="button" aria-pressed={x===mode} onClick={()=>{select(x);secret('');token('')}}>{x}</button>)}
<label>Email<input required type="email" autoComplete="email" value={email} onChange={e=>address(e.target.value)}/></label>
{needsPassword&&<label>Password<input required type="password" autoComplete={mode==='Sign in'?'current-password':'new-password'} value={password} onChange={e=>secret(e.target.value)}/></label>}
{needsCode&&<label>Email code<input required autoComplete="one-time-code" value={code} onChange={e=>token(e.target.value)}/></label>}
<button className="primary" disabled={state.busy||disabled}>Continue · {mode}</button></form>}</>}
<div role="status">{state.notice}</div></article>
<h2>Preferences & weekly plan</h2>
<section><label>Display name<input value={p.name} maxLength={48} onChange={e=>set({...p,name:e.target.value})}/></label>
{preferences(p).map(({title,options})=><label key={title}>{title}<select value={options.findIndex(o=>o.selected)} onChange={e=>{const item=options[+e.target.value];if(item)set(item.apply())}}>{options.map((o,i)=><option value={i} key={i}>{o.label}</option>)}</select></label>)}</section>
<h2>New measurement</h2>
<section><label>Body weight ({p.unit})<input inputMode="decimal" value={mass} onChange={e=>weigh(e.target.value)}/></label><label>Waist (cm, optional)<input inputMode="decimal" value={waist} onChange={e=>measure(e.target.value)}/></label></section>
<p role="alert">{message}</p>
<button className="primary" disabled={disabled} onClick={submit}>Save profile</button>
</>}
