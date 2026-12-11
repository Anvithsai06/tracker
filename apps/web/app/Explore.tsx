'use client'
import {useEffect,useState} from 'react'
import {catalog,groups,matching,guide,anatomy,movement,backGroups,safetySource} from '@aesthetic/exercise-library'
import type {ExerciseEntry} from '@aesthetic/exercise-library'

function drawing(body:string){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(body)}
export function Demo({e,reduce=false}:{e:ExerciseEntry;reduce?:boolean}){
 const [phase,setPhase]=useState(0),[playing,play]=useState(false),[slow,speed]=useState(false)
 const [failed,fail]=useState(false)
 useEffect(()=>{
  if(!playing)return
  const start=performance.now()
  const length=slow?6400:3200
  const timer=setInterval(()=>setPhase((1-Math.cos((performance.now()-start)*Math.PI*2/length))/2),50)
  const hidden=()=>{if(document.hidden)play(false)}
  document.addEventListener('visibilitychange',hidden)
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',hidden)}
 },[playing,slow,e.id])
 const stop=(n:number)=>{play(false);setPhase(n)}
 return <div className="demo">
 {!failed?<img className="rig" alt={e.name+' · '+e.move} src={drawing(movement(e,phase))} onError={()=>fail(true)}/>:<p>{e.start}. {e.move}.</p>}
 {!failed&&<div className="toolbar">
 <button onClick={()=>stop(0)}>Start pose</button>
 <button onClick={()=>stop(1)}>End pose</button>
 {!reduce&&<><button className="primary" onClick={()=>play(!playing)}>{playing?'Pause':'Replay'}</button>
 <button aria-pressed={slow} onClick={()=>speed(!slow)}>½ speed</button></>}
 </div>}
 </div>
}
export function Explore({mode,id,onChoose,onTrain,active,disabled,reduce,activity}:{mode:string;id:string;onChoose:(id:string)=>void;onTrain:(e:ExerciseEntry)=>void;active:boolean;disabled:boolean;reduce:boolean;activity:Record<string,number>}){
 const e=catalog.exercises.find(x=>x.id===id)
 const [query,search]=useState(''),[group,filter]=useState<string>(e?.group??''),[yaw,rotate]=useState(e&&backGroups.some(g=>g===e.group)?180:0)
 const [system,setSystem]=useState(false)
 useEffect(()=>{const q=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setSystem(q.matches);update();q.addEventListener('change',update);return()=>q.removeEventListener('change',update)},[])
 const map=(primary:string,secondary='')=><div className="map">
 <img className="figure" src={drawing(anatomy(yaw,primary,secondary,activity))} alt={'Muscle group view · '+(primary||'Weekly activity')}/>
 <div className="toolbar"><button onClick={()=>rotate(0)}>Front</button><button onClick={()=>rotate(180)}>Back</button></div>
 <input aria-label="Rotate anatomy" type="range" min="0" max="360" value={yaw} onChange={event=>rotate(+event.target.value)}/>
 <p>Violet · selected<br/>Mint · secondary group<br/>Blue · trained in 7 days</p></div>
 if(e){
 const info=guide(e)
 return <><button onClick={()=>onChoose('')}>← All exercises</button>
 <h1>{e.name}</h1><p>{e.level} · {e.gear} · {info.pattern}</p>
 <div className="split"><article><Demo key={id} e={e} reduce={reduce||system}/>
 <h2>How to move</h2>{info.steps.map((x,i)=><p key={x}>{i+1}. {x}.</p>)}
 <p>Avoid {info.avoid.toLowerCase()}. {info.breathing} <a href={safetySource}>General guidance</a></p>
 <button disabled={disabled} className="primary" onClick={()=>onTrain(e)}>{active?'Add to workout':'Start exercise'} · 3 × {e.reps}</button>
 <h3>Same primary group</h3>{info.related.map(x=><button key={x.id} onClick={()=>onChoose(x.id)}>{x.name}</button>)}
 </article><aside>{map(e.group,e.secondary)}
 <button onClick={()=>{filter(e.group);search('');onChoose('')}}>Primary · {e.group}</button>
 <p>Secondary · {e.secondary}</p><small>Only matching group labels are shaded. Schematic movement.</small></aside></div></>
 }
 const list=matching(group,query)
 return <><h1>{mode==='Anatomy'?'Muscle explorer':'Exercise library'}</h1>
 <p>Choose a group to explore its movements and your recent training.</p>
 <div className="split"><article><input type="search" aria-label="Find an exercise" placeholder="Search movements" value={query} onChange={event=>search(event.target.value)}/>
 <div className="toolbar">{['',...groups].map(g=><button aria-pressed={group===g} key={g} onClick={()=>{filter(g);rotate(backGroups.some(x=>x===g)?180:0)}}>{g||'All'}</button>)}</div>
 {group&&<p>{group} · {activity[group]??0} primary sets in 7 days</p>}
 {!list.length&&<p>No matching exercises. Try another group.</p>}
 <div className="tiles">{list.map(x=><button className="tile" key={x.id} onClick={()=>onChoose(x.id)}><img alt="" loading="lazy" src={drawing(movement(x,.6))}/><b>{x.name}</b><span>{x.gear} · {group===x.secondary?'Secondary':x.group}</span></button>)}</div></article>{map(group)}</div></>
}
