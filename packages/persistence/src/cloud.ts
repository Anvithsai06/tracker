import type {SupabaseClient} from '@supabase/supabase-js'
import type {Active,History} from '@aesthetic/workout-engine'
import type {Profile} from './profile.ts'
export interface Payload {profile:Profile;active:Active|null;history:History[]}
export type Exchange=(cursor:number,operation:string|null,payload:Payload|null)=>Promise<unknown>
export type Choice={cursor:number;pick:'device'|'cloud'}
export function exchange(client:SupabaseClient,owner:string):Exchange{
 return async(cursor,operation,payload)=>{
 const {data,error}=await client.rpc('sync_workouts',{expected_owner:owner,base_version:cursor,operation,payload})
 if(error)throw Error('Sync unavailable')
 return data
 }
}
export const modes=['Sign in','Register','Verify email','Request reset','Reset password'] as const
export type Mode=typeof modes[number]
export async function authenticate(client:SupabaseClient,mode:Mode,address:string,password:string,token:string){
 const email=address.trim()
 const code=token.trim()
 if(!/^\S+@\S+\.\S+$/.test(email))return 'Check the email address.'
 if(['Register','Reset password'].includes(mode)&&password.length<10)return 'Use at least 10 characters.'
 if(mode==='Request reset'){
 const result=await client.auth.resetPasswordForEmail(email)
 if(result.error)throw result.error
 return 'Check your inbox for a reset code.'
 }
 if(mode==='Register'){
 const result=await client.auth.signUp({email,password})
 if(result.error)throw result.error
 return result.data.session?'Signed in':'Check your inbox for a verification code.'
 }
 if(mode==='Sign in'){
 const result=await client.auth.signInWithPassword({email,password})
 if(result.error)throw result.error
 return 'Signed in'
 }
 if(!/^\d{6,10}$/.test(code))return 'Enter your email code.'
 const recovery=mode==='Reset password'
 const result=await client.auth.verifyOtp({email,token:code,type:recovery?'recovery':'email'})
 if(result.error)throw result.error
 if(recovery){
 const update=await client.auth.updateUser({password})
 if(update.error)throw update.error
 }
 return recovery?'Password updated':'Email confirmed'
}

import type {Tracker} from './controller.ts'
export class Account {
 private state={owner:null as string|null,email:'',busy:false,notice:'',ready:false}
 private listeners=new Set<()=>void>()
 constructor(readonly client:SupabaseClient|null){}
 get=()=>this.state
 subscribe=(fn:()=>void)=>{this.listeners.add(fn);return ()=>{this.listeners.delete(fn)}}
 private change(patch:Partial<typeof this.state>){
 this.state={...this.state,...patch}
 for(const fn of this.listeners)fn()
 }
 open=()=>{
 if(!this.client){this.change({ready:true});return}
 const result=this.client.auth.onAuthStateChange((event,session)=>{
 this.change({ready:true,owner:session?.user.id??null,email:session?.user.email??'',...(event==='SIGNED_OUT'?{notice:''}:{})})
 })
 return ()=>result.data.subscription.unsubscribe()
 }
 run=async(mode:Mode|'Sign out',email='',password='',code='')=>{
 if(!this.client||this.state.busy)return
 this.change({busy:true,notice:''})
 try{
 if(mode==='Sign out'){
 const result=await this.client.auth.signOut({scope:'local'})
 if(result.error)throw result.error
 }else this.change({notice:await authenticate(this.client,mode,email,password,code)})
 }catch{this.change({notice:mode==='Sign out'?'Sign out failed. Reconnect and retry.':'Account request failed. Check connection, credentials and email code.'})}
 finally{this.change({busy:false})}
 }
}
export class Replication {
 private state={message:'Local only',conflict:0,busy:false}
 private listeners=new Set<()=>void>()
 get=()=>this.state
 subscribe=(fn:()=>void)=>{this.listeners.add(fn);return ()=>{this.listeners.delete(fn)}}
 constructor(private tracker:Tracker,private remote:Exchange|null){}
 private change(message:string,busy=false,conflict=0){
 this.state={message,busy,conflict}
 for(const fn of this.listeners)fn()
 }
 run=async(pick?:Choice['pick'])=>{
 const {busy,conflict}=this.state
 if(!this.remote||busy||(conflict&&!pick))return
 this.change('Syncing…',true)
 try{
 const result=await this.tracker.sync(this.remote,pick?{cursor:conflict,pick}:undefined)
 if(typeof result==='number')this.change('Choose which profile and active session to keep. Finished sessions are combined. Both versions are archived locally.',false,result)
 else this.change(result==='retry'||this.tracker.get().data?.queue?.pending?'Sync pending':'Synced')
 }catch{this.change('Sync unavailable. Local data retained.')}
 }
}
