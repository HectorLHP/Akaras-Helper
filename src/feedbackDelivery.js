// Public PostHog capture endpoint, receipt acknowledgment (not final ingestion).
// https://posthog.com/docs/api/capture and /docs/api#responses
import {feedbackCategories,safePagePath} from './analytics.js'
const endpoint='https://us.i.posthog.com/i/v0/e/'
export function feedbackAvailability({localPreview=false,key,privacyBlocked=false}={}){
 if(localPreview)return {ok:false,reason:'Local preview: feedback is not connected.'}
 if(!key)return {ok:false,reason:'Feedback is unavailable in this build. Nothing can be submitted.'}
 if(privacyBlocked)return {ok:false,reason:'Feedback is blocked by your browser privacy preferences.'}
 return {ok:true,reason:''}
}
const valid=(message,category)=>typeof message==='string'&&message.trim()&&message.length<=3000&&feedbackCategories.includes(category)
const quotaLimited=value=>value!==undefined&&value!==null&&value!==false&&(Array.isArray(value)?value.length>0:typeof value==='object'?Object.keys(value).length>0:Boolean(value))
export function makeFeedbackSender({availability,key,fetchImpl=(...args)=>fetch(...args),uuid=()=>crypto.randomUUID(),now=()=>new Date().toISOString(),timeoutMs=12000}){
 let pending=null,busy=false
 return {
  clear(){if(!busy)pending=null},
  async send(message,category,path){
   if(busy)return {state:'busy'}
   if(!availability().ok)return {state:'blocked'}
   if(!valid(message,category))return {state:'invalid'}
   busy=true
   let timer
   try{
    const content={feedback_message:message.trim(),feedback_type:category,page_url:safePagePath(path)}
    const signature=JSON.stringify(content)
    // Stable UUID, timestamp and anonymous ID for an explicit retry of the same
    // payload; never auto-retry or retain the draft across page reload.
    if(!pending||pending.signature!==signature)pending={
     signature,
     payload:{api_key:key,event:'feedback_submitted',uuid:uuid(),distinct_id:uuid(),timestamp:now(),
      properties:{...content,$process_person_profile:false,$geoip_disable:true}}
    }
    const controller=new AbortController()
    timer=setTimeout(()=>controller.abort(),timeoutMs)
    const response=await fetchImpl(endpoint,{
     method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',
     redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json'},
     body:JSON.stringify(pending.payload),signal:controller.signal
    })
    // 200 alone does not establish ingestion and quota-limited requests can
    // return 200. Require a recognizable receipt with no stated limit/error.
    if(response.status!==200)return {state:'failed'}
    const body=await response.json()
    if(!body||quotaLimited(body.quota_limited)||body.error)return {state:'failed'}
    if(!(body.status===1||body.status==='Ok'||body.status==='ok'))return {state:'uncertain'}
    pending=null
    return {state:'acknowledged'}
   }catch{return {state:'uncertain'}}
   finally{clearTimeout(timer);busy=false}
  }
 }
}
