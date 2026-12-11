import { useRef,useMemo, useEffect, useSyncExternalStore, useState } from 'react'
import {
  AppState,
  Alert,
  TextInput,
  ScrollView,
  Pressable,
  View,
  Text,
  StyleSheet,
  StatusBar,
} from 'react-native'
import {catalog, type ExerciseEntry} from '@aesthetic/exercise-library'
import { start, totals } from '@aesthetic/workout-engine'

import { openDatabaseSync } from 'expo-sqlite'
import { openSQLite } from './sqlite'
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

function createTracker(owner:string|null) {
  return new Tracker(
    async () => openSQLite(openDatabaseSync(space(owner)+'.db', { useNewConnection: true })),
    Date.now,
    randomUUID,
  )
}
const routines = catalog.templates.map((plan) => ({
  plan,
  count: totals(start({ id: 'preview-' + plan.id, at: 0, plan }).items),
}))
import {Explore,Demo,Btn} from './Explore'
import {createClient} from '@supabase/supabase-js'
import {space,Account,Replication,exchange,defaults,weight,kilograms} from '@aesthetic/persistence'
import {Dashboard,Settings} from './Panels'
import * as Secure from 'expo-secure-store'
import {randomUUID} from 'expo-crypto'
const secure={
 async getItem(k:string){
 const info=await Secure.getItemAsync(k)
 if(!info)return null
 const {tag,size}=JSON.parse(info)
 let value=''
 for(let i=0;i<size;i++){
 const chunk=await Secure.getItemAsync(k+tag+i)
 if(chunk===null)throw Error('Missing credential')
 value+=chunk
 }
 return decodeURIComponent(value)
 },
 async setItem(k:string,v:string){
 const old=await Secure.getItemAsync(k)
 const text=encodeURIComponent(v),tag=randomUUID(),size=Math.ceil(text.length/1800)
 for(let i=0;i<size;i++)await Secure.setItemAsync(k+tag+i,text.slice(i*1800,i*1800+1800))
 await Secure.setItemAsync(k,JSON.stringify({tag,size}))
 if(old)await clearChunks(k,old)
 },
 async removeItem(k:string){
 const old=await Secure.getItemAsync(k)
 await Secure.deleteItemAsync(k)
 if(old)await clearChunks(k,old)
 }
}
async function clearChunks(k:string,info:string){
 const {tag,size}=JSON.parse(info)
 for(let i=0;i<size;i++)await Secure.deleteItemAsync(k+tag+i)
}
const url=process.env.EXPO_PUBLIC_SUPABASE_URL,key=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
let singleton:Account|undefined
function account(){
 if(!singleton)singleton=new Account(url&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)&&key?.startsWith('sb_publishable_')?createClient(url,key,{auth:{detectSessionInUrl:false,storage:secure,autoRefreshToken:false}}):null)
 return singleton
}
export default function Root(){
 const [auth]=useState(account)
 const state=useSyncExternalStore(auth.subscribe,auth.get,auth.get)
 useEffect(auth.open,[auth])
 useEffect(()=>{
 const refresh=(status:string)=>{if(status==='active')auth.client?.auth.startAutoRefresh();else auth.client?.auth.stopAutoRefresh()}
 refresh(AppState.currentState)
 const sub=AppState.addEventListener('change',refresh)
 return ()=>{sub.remove();auth.client?.auth.stopAutoRefresh()}
 },[auth])
 if(!state.ready)return <View style={s.root}><Text style={s.heading}>Opening AESTHETIC…</Text></View>
 return <Workspace key={state.owner??'guest'} auth={auth} owner={state.owner}/>
}
function Workspace({auth,owner}:{auth:Account;owner:string|null}){
  const scroll=useRef<ScrollView>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [tracker] = useState(()=>createTracker(owner))
  const [clock, setClock] = useState(Date.now)
  const [edit, setEdit] = useState<{ id: string; kg: string; reps: string } | null>(null)
  const v = useSyncExternalStore(tracker.subscribe, tracker.get)
  const a = v.data?.active,
    panel = a ? describe(a, clock) : null
  const history = useMemo(() => (v.data ? summary(v.data) : []), [v.data])
  useEffect(() => {
    void tracker.reload()
    const update = () => {
      if (tracker.get().data?.active) {
        setClock(Date.now())
        void tracker.tick()
      }
    }
    const timer = setInterval(update, 500)
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') update()
    })
    return () => {
      sub.remove()
      clearInterval(timer)
      tracker.close()
    }
  }, [tracker])
  function send(intent: Intent) {
    const prompt = confirmation(intent)
    const expected = tracker.get().data?.revision
    const run = () => {
      if (tracker.get().data?.revision === expected) void tracker.send(intent)
    }
    if (prompt)
      Alert.alert(prompt, undefined, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', onPress: run },
      ])
    else run()
  }
  function control({ label, intent }: Control) {
    return (
      <Pressable
        key={label}
        accessibilityRole="button"
        disabled={!enabled(v)}
        style={s.button}
        onPress={() => send(intent)}
      >
        <Text style={s.action}>{label}</Text>
      </Pressable>
    )
  }

 const [tab,show]=useState('Train'),[detail,choose]=useState('')
 const [showDemo,toggle]=useState(false)
 const exercise=catalog.exercises.find(e=>e.id===a?.items.find(item=>item.id===a.current)?.target.exercise)
 const activity=useMemo(()=>weeklyCoverage(v.data,Date.now()),[v.data])
 const profile=v.data?.profile??defaults,reduce=profile.reduce
 const [sync]=useState(()=>new Replication(tracker,owner&&auth.client?exchange(auth.client,owner):null))
 const cloud=useSyncExternalStore(sync.subscribe,sync.get,sync.get)
 useEffect(()=>{
 if(!owner||!enabled(v))return
 const run=()=>void sync.run()
 const initial=setTimeout(run,1200),timer=setInterval(run,45000)
 const sub=AppState.addEventListener('change',x=>{if(x==='active')run()})
 return ()=>{clearTimeout(initial);clearInterval(timer);sub.remove()}
 },[sync,owner,v])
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
 const previous=history.flatMap(h=>h.items).find(i=>i.target.exercise===exercise?.id)
 const previousLine=previous?'Previous · '+previous.sets.map(s=>load(s.kg)+' × '+s.reps).join(' / '):'First recorded attempt'
 const go=(name:string,id='')=>{show(name);choose(id);scroll.current?.scrollTo({y:0,animated:false})}
 const train=(e:ExerciseEntry)=>{
  send(a?{type:'append',target:{exercise:e.id,reps:e.reps,count:3,kg:0,rest:profile.rest??e.rest}}:{type:'start',plan:e.id})
  go('Train')
 }
 const tabs=['Train','Exercises','Anatomy','Progress','History','Profile']
  return (
    <View style={[s.root,profile.contrast&&{backgroundColor:"black"}]}>
      <StatusBar barStyle="light-content" />
      <ScrollView ref={scroll} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.list}>
        <Text style={s.brand}>Λ AESTHETIC</Text>
        <Text accessibilityLiveRegion="polite" style={s.caption}>
          {statusText(v)} · {owner?cloud.message:'Guest'}
        </Text>
        {['failed', 'unconfirmed'].includes(v.status) ? (
          <Pressable style={s.button} onPress={() => void tracker.retry()}>
            <Text style={s.action}>Retry save</Text>
          </Pressable>
        ) : ['invalid', 'conflict', 'blocked'].includes(v.status) ? (
          <Pressable style={s.button} onPress={() => void tracker.reload()}>
            <Text style={s.action}>Reload local data</Text>
          </Pressable>
        ) : null}
        <View style={s.row}>{tabs.map(name=><Btn key={name} text={name==='Train'&&a?'Resume':name} on={tab===name} run={()=>go(name)}/>)}</View>
        {(tab==='Exercises'||tab==='Anatomy')&&<Explore id={detail} choose={id=>go(tab,id)} train={train} active={!!a} disabled={!enabled(v)||!!a?.pause} reduce={reduce} activity={activity}/>}
        {v.data&&tab==='Profile'&&<Settings key={v.data.revision} auth={auth} sync={sync} profile={profile} disabled={!enabled(v)} save={profile=>send({type:'profile',profile})}/>}
 {v.data&&(tab==='Progress'||(tab==='Train'&&!a))&&<Dashboard data={v.data} full={tab==='Progress'} go={go} start={plan=>send({type:'start',plan})} disabled={!enabled(v)}/>}
 {tab==='Train'&&(a && panel ? (
          <View>
            <Text style={s.heading}>{a.name}</Text>
            <Text style={s.title}>{panel.name}</Text>
 <Text style={s.caption}>{Math.floor(elapsed/60)}m {elapsed%60}s · {previousLine}</Text>
          <Btn text={showDemo?'Hide movement':'Show movement'} run={()=>toggle(!showDemo)}/>
          {showDemo&&exercise&&<Demo key={exercise.id} e={exercise} reduce={reduce}/>}
            <Text style={s.caption}>
              {panel.counts.completed} sets done · {panel.counts.pending} left ·{' '}
              {panel.counts.completedReps} reps done · {panel.counts.remainingReps} reps left
            </Text>
            <Text style={s.action}>{panel.rest||notice}</Text>
            <View style={s.row}>{panel.controls.map(control)}</View>
            {panel.item.sets.map((set, i) => (
              <View key={set.id} style={s.card}>
                <Text style={s.title}>
                  {i + 1} · {load(set.kg)} × {set.reps} · {set.status}
                </Text>
                <View style={s.row}>
                  {!a.pause &&
                    (edit?.id === set.id ? (
                      <View style={s.row}>
                        <TextInput
                          style={s.input}
                          keyboardType="decimal-pad"
                          accessibilityLabel={profile.unit}
                          value={edit.kg}
                          onChangeText={(kg) => setEdit({ ...edit, kg })}
                        />
                        <TextInput
                          style={s.input}
                          keyboardType="number-pad"
                          accessibilityLabel="Reps"
                          value={edit.reps}
                          onChangeText={(reps) => setEdit({ ...edit, reps })}
                        />
                        <Pressable
                          style={s.button}
                          disabled={!enabled(v)}
                          onPress={() => {
                            if (!edit.kg.trim() || !edit.reps.trim()) return
                            send({
                              type: 'edit',
                              set: set.id,
                              value: { kg: kilograms(Number(edit.kg),profile), reps: Number(edit.reps) },
                            })
                            setEdit(null)
                          }}
                        >
                          <Text style={s.action}>Apply</Text>
                        </Pressable>
                      </View>
                    ) : (
                      <Pressable
                        style={s.button}
                        onPress={() =>
                          setEdit({ id: set.id, kg: String(weight(set.kg,profile)), reps: String(set.reps) })
                        }
                      >
                        <Text style={s.action}>Edit</Text>
                      </Pressable>
                    ))}
                  {setControls(a, i).map(control)}
                </View>
              </View>
            ))}
          </View>
        ) : (
          <>
            <Text accessibilityRole="header" style={s.heading}>
              Workout library
            </Text>
            <Text style={s.caption}>Routine preview · {catalog.exercises.length} exercises</Text>
            {routines.map(({ plan, count }) => {
              const expanded = open === plan.id
              return (
                <View key={plan.id} style={s.card}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                    onPress={() => setOpen(expanded ? null : plan.id)}
                    style={s.press}
                  >
                    <Text style={s.title}>
                      {plan.name} {expanded ? '−' : '+'}
                    </Text>
                    <Text style={s.caption}>
                      {count.pending} sets · {count.remainingReps} reps
                    </Text>
                  </Pressable>
                  {expanded &&
                    plan.items.map((p, i) => (
                      <Text accessibilityRole="button" onPress={()=>go('Exercises',p.exercise)} key={i} style={s.line}>
                        {catalog.exercises.find((x) => x.id === p.exercise)?.name} · {p.count} ×{' '}
                        {p.reps}
                      </Text>
                    ))}
                  {expanded &&
                    control({ label: 'Start workout', intent: { type: 'start', plan: plan.id } })}
                </View>
              )
            })}
          </>
        ))}
        {tab==='History'&&!history.length&&<Text style={s.caption}>Finish a workout to see it here.</Text>}
        {tab==='History'&&history.length > 0 && <Text style={s.title}>Workout history</Text>}
        {tab==='History'&&history.map((h) => (
          <View style={s.card} key={h.id}>
            <Text style={s.title}>
              {h.name} · {new Date(h.end).toLocaleDateString()}
            </Text>
            <Text style={s.caption}>
              {h.completed} sets · {h.completedReps} reps · {load(h.volumeKg)} · {h.records.length}{' '}
              records
            </Text>
            {h.items.map((i) => (
              <Text key={i.id} style={s.caption}>
                {catalog.exercises.find((e) => e.id === i.target.exercise)?.name} ·{' '}
                {i.sets.map((s) => load(s.kg) + ' × ' + s.reps).join(', ')}
              </Text>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  )
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 8 },
  button: { backgroundColor: '#352950', padding: 12, borderRadius: 12 },
  input: { backgroundColor: '#302743', color: 'white', minWidth: 60, padding: 10 },
  action: { color: '#69ddd8', fontSize: 16 },
  root: { flex: 1, backgroundColor: '#0c0d11' },
  list: { paddingHorizontal: 20, paddingVertical: 56, gap: 12 },
  brand: { fontSize: 19, fontWeight: '800', color: '#b29aff', letterSpacing: 2 },
  heading: { fontSize: 34, fontWeight: '700', color: 'white', marginTop: 15 },
  caption: { color: '#b2b1c4', fontSize: 15 },
  title: { color: 'white', fontSize: 19, fontWeight: '600' },
  card: {
    padding: 10,
    marginVertical: 5,
    borderRadius: 16,
    backgroundColor: '#181820',
    borderWidth: 1,
    borderColor: '#30303a',
  },
  press: { padding: 18, gap: 6 },
  line: { paddingHorizontal: 18, paddingBottom: 14, color: '#69ddd8', fontSize: 16 },
})
