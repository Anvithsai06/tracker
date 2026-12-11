/* global self, fetch, caches, URL, Response */
// Only the public app shell. No cross-origin, account, RPC or workout data.
const version='aesthetic-shell-v1'
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 const response=await fetch('/',{cache:'reload'})
 if(!response.ok)throw Error('Shell unavailable')
 const html=await response.clone().text()
 const urls=[...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+\.(?:js|css))"/g)].map(m=>m[1])
 if(!urls.length)throw Error('Missing shell assets')
 await cache.addAll([...new Set(urls)])
 await cache.put('/',response)
})()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url)
 if(req.method!=='GET'||u.origin!==self.location.origin)return
 if(req.mode==='navigate'&&u.pathname==='/'&&!u.search){
 event.respondWith((async()=>{
 const cache=await caches.open(version)
 try{
 const res=await fetch(req)
 if(res.ok){await cache.put('/',res.clone());return res}
 }catch{/* Use the last installed shell offline. */}
 return (await cache.match('/'))||Response.error()
 })())
 }else if(u.pathname.startsWith('/_next/static/')){
 event.respondWith((async()=>{
 const cache=await caches.open(version)
 const hit=await cache.match(req)
 if(hit)return hit
 const res=await fetch(req)
 if(res.ok)await cache.put(req,res.clone())
 return res
 })())
 }
})
