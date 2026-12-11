import {useEffect,useState} from 'react'
import {View,Text,Pressable,TextInput,StyleSheet,AccessibilityInfo,AppState} from 'react-native'
import {SvgXml} from 'react-native-svg'
import {catalog,groups,matching,guide,anatomy,movement,backGroups} from '@aesthetic/exercise-library'
import type {ExerciseEntry} from '@aesthetic/exercise-library'
export const styles=StyleSheet.create({
 box:{padding:16,gap:10,backgroundColor:'#181922',borderRadius:18,marginVertical:6},
 text:{fontSize:16,color:'#e3e3f1',lineHeight:23},title:{fontSize:24,fontWeight:'700',color:'#fafaff'},
 muted:{color:'#bab9d0',fontSize:14},row:{flexDirection:'row',flexWrap:'wrap',gap:6},
 btn:{padding:12,minHeight:46,borderRadius:12,backgroundColor:'#303141',justifyContent:'center'},
 on:{backgroundColor:'#514182'},input:{padding:12,fontSize:16,color:'white',borderWidth:1,borderColor:'#656279',borderRadius:12}
})
const s=styles
export function Btn({text,run,on=false,disabled=false}:{text:string;run:()=>void;on?:boolean;disabled?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityState={{selected:on,disabled}} disabled={disabled} onPress={run} style={[s.btn,on&&s.on,disabled&&{opacity:.45}]}><Text style={s.text}>{text}</Text></Pressable>
}
export function Demo({e,reduce=false}:{e:ExerciseEntry;reduce?:boolean}){
 const [phase,step]=useState(0),[playing,play]=useState(false),[slow,speed]=useState(false),[system,setSystem]=useState(true)
 useEffect(()=>{void AccessibilityInfo.isReduceMotionEnabled().then(setSystem);const watch=AccessibilityInfo.addEventListener('reduceMotionChanged',setSystem);return()=>watch.remove()},[])
 useEffect(()=>{
  if(!playing||reduce||system)return
  const start=Date.now()
  const timer=setInterval(()=>step((1-Math.cos((Date.now()-start)*Math.PI*2/(slow?6400:3200)))/2),60)
  const watch=AppState.addEventListener('change',v=>{if(v!=='active')play(false)})
  return()=>{clearInterval(timer);watch.remove()}
 },[playing,slow,reduce,system])
 return <View style={s.box}><SvgXml xml={movement(e,phase)} width="100%" height={220} fallback={<Text style={s.text}>{e.move}</Text>}/>
 <View style={s.row}><Btn text="Start pose" run={()=>{play(false);step(0)}}/><Btn text="End pose" run={()=>{play(false);step(1)}}/>
 {!system&&!reduce&&<><Btn text={playing?'Pause':'Replay'} run={()=>play(!playing)}/><Btn text="½ speed" run={()=>speed(!slow)} on={slow}/></>}</View></View>
}
export function Explore({id,choose,train,active,disabled,reduce,activity}:{id:string;choose:(id:string)=>void;train:(e:ExerciseEntry)=>void;active:boolean;disabled:boolean;reduce:boolean;activity:Record<string,number>}){
 const e=catalog.exercises.find(x=>x.id===id)
 const [q,search]=useState(''),[group,filter]=useState<string>(''),[yaw,rotate]=useState(0)
 useEffect(()=>{rotate(backGroups.some(g=>g===(e?.group??group))?180:0)},[e,group])
 const figure=<View style={s.box}>
 <SvgXml xml={anatomy(yaw,e?.group??group,e?.secondary,activity)} height={270} width="100%"/>
 <Text style={s.muted}>Violet · selected   Mint · secondary   Blue · trained in 7 days</Text>
 <View style={s.row}><Btn text="Front" run={()=>rotate(0)}/><Btn text="Back" run={()=>rotate(180)}/><Btn text="Rotate 30°" run={()=>rotate((yaw+30)%360)}/></View></View>
 if(e){const info=guide(e);return <>
 <Btn text="← Exercises" run={()=>choose('')}/><Text style={s.title}>{e.name}</Text>
 <Text style={s.muted}>{e.level} · {e.gear} · {info.pattern}</Text>
 <Demo key={id} e={e} reduce={reduce}/>
 {info.steps.map((x,i)=><Text key={x} style={s.text}>{i+1}. {x}.</Text>)}
 <Text style={s.muted}>Avoid {info.avoid.toLowerCase()}. {info.breathing}</Text>
 <Btn on text={active?'Add to workout':'Start exercise'} disabled={disabled} run={()=>train(e)}/>
 <Btn text={'Primary · '+e.group} run={()=>{filter(e.group);search('');choose('')}}/>
 <Text style={s.text}>Secondary · {e.secondary}</Text>{figure}
 {info.related.map(x=><Btn key={x.id} text={'Related · '+x.name} run={()=>choose(x.id)}/>)}</>}
 return <>{figure}<TextInput style={s.input} accessibilityLabel="Search exercises" placeholderTextColor="#aaaaca" placeholder="Search exercises" value={q} onChangeText={search}/>
 <View style={s.row}>{['',...groups].map(g=><Btn key={g} text={g||'All'} on={g===group} run={()=>filter(g)}/>)}</View>
 {group&&<Text style={s.text}>{group} · {activity[group]??0} sets in 7 days</Text>}
 {!matching(group,q).length&&<Text style={s.muted}>No matching movements</Text>}
 {matching(group,q).map(x=><Btn key={x.id} text={x.name+' · '+x.group} run={()=>choose(x.id)}/>)}</>
}
