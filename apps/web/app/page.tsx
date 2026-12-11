'use client'
import { useEffect, useState, useSyncExternalStore, useMemo } from 'react'
import {catalog, type ExerciseEntry} from '@aesthetic/exercise-library'
import { start, totals } from '@aesthetic/workout-engine'
import {
  Tracker,weeklyCoverage,
  confirmation,
  describe,
  enabled,
  setControls,
  statusText,
  summary,
} from '@aesthetic/persistence'
import type { Control, Intent } from '@aesthetic/persistence'
import { openIndexed } from './indexed'

import {Explore,Demo} from './Explore'
import {createClient} from '@supabase/supabase-js'
import {space,Account,Replication,exchange,defaults,weight,kilograms} from '@aesthetic/persistence'
import {Dashboard,Settings} from './Panels'
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
let singleton:Account|undefined
function account(){
 if(!singleton)singleton=new Account(url&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)&&key?.startsWith('sb_publishable_')?createClient(url,key,{auth:{detectSessionInUrl:false,}}):null)
 return singleton
}
export default function Root(){
 const [auth]=useState(account)
 const state=useSyncExternalStore(auth.subscribe,auth.get,auth.get)
 useEffect(auth.open,[auth])
 useEffect(()=>{if(process.env.NODE_ENV==='production'&&'serviceWorker' in navigator)void navigator.serviceWorker.register('/sw.js').catch(()=>{})},[])
 
 if(!state.ready)return <main>Opening AESTHETIC…</main>
 return <Workspace key={state.owner??'guest'} auth={auth} owner={state.owner}/>
}
function Workspace({auth,owner}:{auth:Account;owner:string|null}){
  const [tracker] = useState(
    () =>
      new Tracker(
        () => openIndexed(indexedDB,space(owner)),
        Date.now,
        () => crypto.randomUUID(),
      ),
  )
  const view = useSyncExternalStore(tracker.subscribe, tracker.get, tracker.get)
  const [clock, setClock] = useState(Date.now)
  const a = view.data?.active
  const logs = useMemo(() => (view.data ? summary(view.data) : []), [view.data])
  useEffect(() => {
    void tracker.reload()
    const wake = () => {
      if (tracker.get().data?.active) {
        setClock(Date.now())
        void tracker.tick()
      }
    }
    const timer = setInterval(wake, 500)
    window.addEventListener('focus', wake)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', wake)
      tracker.close()
    }
  }, [tracker])
  function send(intent: Intent) {
    const prompt = confirmation(intent)
    if (!prompt || window.confirm(prompt)) void tracker.send(intent)
  }
  function control({ label, intent }: Control) {
    return (
      <button key={label} disabled={!enabled(view)} onClick={() => send(intent)}>
        {label}
      </button>
    )
  }

 const [tab,show]=useState('Train'),[detail,choose]=useState('')
 const [showDemo,toggle]=useState(false)
 const exercise=catalog.exercises.find(e=>e.id===a?.items.find(item=>item.id===a.current)?.target.exercise)
 const activity=useMemo(()=>weeklyCoverage(view.data,Date.now()),[view.data])
 const profile=view.data?.profile??defaults,reduce=profile.reduce
 const [sync]=useState(()=>new Replication(tracker,owner&&auth.client?exchange(auth.client,owner):null))
 const cloud=useSyncExternalStore(sync.subscribe,sync.get,sync.get)
 useEffect(()=>{
 if(!owner||!enabled(view))return
 const run=()=>void sync.run()
 const initial=setTimeout(run,1200),timer=setInterval(run,45000)
 window.addEventListener('online',run)
 return ()=>{clearTimeout(initial);clearInterval(timer);window.removeEventListener('online',run)}
 },[sync,owner,view])
 const load=(kg:number)=>weight(kg,profile)+' '+profile.unit
 
 const [notice,notify]=useState('')
 useEffect(()=>{
 const timer=a?.timer
 if(!profile.alerts||timer?.mode!=='running')return
 const timeout=setTimeout(()=>notify('Rest complete'),Math.max(0,timer.deadline-Date.now()))
 return ()=>clearTimeout(timeout)
 },[a,profile.alerts])
 useEffect(()=>{if(a?.timer||!a)notify('')},[a])
 const elapsed=a?Math.max(0,Math.floor(((a.pause?.at??clock)-a.start-a.pausedMs)/1000)):0
 const previous=logs.flatMap(h=>h.items).find(i=>i.target.exercise===exercise?.id)
 const previousLine=previous?'Previous · '+previous.sets.map(s=>load(s.kg)+' × '+s.reps).join(' / '):'First recorded attempt'
 const go=(name:string,id='')=>{show(name);choose(id);window.scrollTo(0,0)}
 const train=(e:ExerciseEntry)=>{
  send(a?{type:'append',target:{exercise:e.id,reps:e.reps,count:3,kg:0,rest:profile.rest??e.rest}}:{type:'start',plan:e.id})
  go('Train')
 }
 const tabs=['Train','Exercises','Anatomy','Progress','History','Profile']
  const panel = a ? describe(a, clock) : null
  return (
    <main className={profile.contrast?'contrast':''}>
      <header>
        <strong>Λ &nbsp; AESTHETIC</strong>
        <span role="status">{statusText(view)} · {owner?cloud.message:'Guest'}</span>
      </header>
      {['failed', 'unconfirmed'].includes(view.status) ? (
        <button onClick={() => void tracker.retry()}>Retry save</button>
      ) : ['invalid', 'blocked', 'conflict'].includes(view.status) ? (
        <button onClick={() => void tracker.reload()}>Reload local data</button>
      ) : null}
      <nav aria-label="Main">{tabs.map(name=><button key={name} aria-pressed={tab===name} onClick={()=>go(name)}>{name==='Train'&&a?'Resume':name}</button>)}</nav>
      {tab==='Exercises'||tab==='Anatomy'?<Explore mode={tab} id={detail} onChoose={id=>go(tab,id)} onTrain={train} active={!!a} disabled={!enabled(view)||!!a?.pause} reduce={reduce} activity={activity}/>:null}
      {view.data&&tab==='Profile'&&<Settings key={view.data.revision} auth={auth} sync={sync} profile={profile} disabled={!enabled(view)} save={profile=>send({type:'profile',profile})}/>}
 {view.data&&(tab==='Progress'||(tab==='Train'&&!a))&&<Dashboard data={view.data} full={tab==='Progress'} go={go} start={plan=>send({type:'start',plan})} disabled={!enabled(view)}/>}
 {tab==='Train'&&(a && panel ? (
        <article>
          <h1>{a.name}</h1>
          <h2>{panel.name}</h2>
 <progress aria-label="Completed sets" max={a.items.reduce((n,i)=>n+i.sets.length,0)} value={panel.counts.completed}/>
 <p>{Math.floor(elapsed/60)}m {elapsed%60}s · {previousLine}</p>
          <button onClick={()=>toggle(!showDemo)}>{showDemo?'Hide movement':'Show movement'}</button>
          {showDemo&&exercise&&<Demo key={exercise.id} e={exercise} reduce={reduce}/>}
          <p>
            {panel.counts.completed} sets done · {panel.counts.pending} left ·{' '}
            {panel.counts.completedReps} reps done · {panel.counts.remainingReps} reps left
          </p>
          <strong>{panel.rest||notice}</strong>
          <div>{panel.controls.map(control)}</div>
          {panel.item.sets.map((s, i) => (
            <div className="set" key={s.id}>
              <b>
                {i + 1} · {load(s.kg)} × {s.reps} · {s.status}
              </b>
              <div>
                {!a.pause && (
                  <button
                    disabled={!enabled(view)}
                    onClick={() => {
                      const kg = window.prompt('Weight ('+profile.unit+')', String(weight(s.kg,profile)))
                      if (!kg?.trim()) return
                      const reps = window.prompt('Reps', String(s.reps))
                      if (!reps?.trim()) return
                      send({
                        type: 'edit',
                        set: s.id,
                        value: { kg: kilograms(Number(kg),profile), reps: Number(reps) },
                      })
                    }}
                  >
                    Edit
                  </button>
                )}
                {setControls(a, i).map(control)}
              </div>
            </div>
          ))}
        </article>
      ) : (
        <>
          <h1>Workout library</h1>
          <p>
            {catalog.templates.length} routines · {catalog.exercises.length} exercises
          </p>
          <section aria-label="Training routines">
            {catalog.templates.map((plan) => {
              const count = totals(start({ id: 'preview-' + plan.id, at: 0, plan }).items)
              return (
                <details key={plan.id}>
                  <summary>
                    <b>{plan.name}</b>
                    <small>
                      {count.pending} sets · {count.remainingReps} reps
                    </small>
                  </summary>
                  <ol>
                    {plan.items.map((p, i) => (
                      <li key={i}>
                        <button className="link" onClick={()=>go('Exercises',p.exercise)}>{catalog.exercises.find((e) => e.id === p.exercise)?.name}</button>
                        <span>
                          {p.count} × {p.reps}
                        </span>
                      </li>
                    ))}
                  </ol>
                  {control({ label: 'Start workout', intent: { type: 'start', plan: plan.id } })}
                </details>
              )
            })}
          </section>
        </>
      ))}
      {tab==='History'&&!logs.length&&<p>Finish a workout to see it here.</p>}
      {tab==='History'&&logs.length > 0 && (
        <>
          <h2>Workout history</h2>
          {logs.map((h) => (
            <details key={h.id}>
              <summary>
                <b>{h.name}</b>
                <small>
                  {new Date(h.end).toLocaleDateString()} · {h.completed} sets · {h.completedReps}{' '}
                  reps · {load(h.volumeKg)} · {h.records.length} records
                </small>
              </summary>
              {h.items.map((i) => (
                <p key={i.id}>
                  {catalog.exercises.find((e) => e.id === i.target.exercise)?.name} ·{' '}
                  {i.sets.map((s) => load(s.kg) + ' × ' + s.reps).join(', ')}
                </p>
              ))}
            </details>
          ))}
        </>
      )}
    </main>
  )
}
