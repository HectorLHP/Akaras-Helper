// Acknowledge only committed batches; uncertainty is never automatically retried.
// No account, local storage, analytics event, or visitor identity is involved.
export function createByteCounter({adapter,changed=()=>{},schedule=setTimeout,cancel=clearTimeout,delay=5250,maxBatch=100,maxPending=1000}={}){
 let total=null,pending=0,inFlight=0,timer=null,busy=false,retries=0,unavailable=false,disposed=false
 function publish(){changed({total,pending,inFlight,busy,unavailable,demo:!!adapter.demo})}
 function good(n){return Number.isSafeInteger(n)&&n>=0&&n<=1e12}
 async function refresh(force=false){
  if(busy&&!force)return
  try{const n=await adapter.read();if(busy&&!force)return;if(!good(n))throw Error('Invalid total');total=Math.max(total??0,n);unavailable=false}
  catch{unavailable=true}
  publish()
 }
 function queue(){
  if(disposed||timer!==null||busy||!pending)return
  timer=schedule(()=>{timer=null;void flush()},adapter.demo?0:delay)
 }
 function add(){
  if(disposed)return
  if(pending<maxPending)pending++
  queue();publish()
 }
 async function flush(){
  if(disposed||busy||!pending)return
  if(timer!==null){cancel(timer);timer=null}
  busy=true; const n=Math.min(pending,maxBatch);pending-=n;inFlight=n;publish()
  try{
   await adapter.add(n)
   retries=0
   if(total!==null)total+=n
   inFlight=0
   await refresh(true)
  }catch(e){
   unavailable=true;inFlight=0
   // Explicit rejection is safe to retry. A lost response might already
   // have committed, so drop ambiguous failures instead of double counting.
   if(e?.code==='permission-denied'&&retries<2){pending=Math.min(maxPending,pending+n);retries++}
   else retries=0
  }finally{busy=false;publish();queue()}
 }
 function dispose(){disposed=true;if(timer!==null)cancel(timer);timer=null}
 return {add,refresh,flush,dispose}
}
