/**
 * Allow only known routes, feature events and explicit feedback. No account
 * identifiers, full URLs, queries, referrers, input telemetry or user profiles.
 * A consented random browser identifier and minimal technical metadata remain
 * necessary for PostHog transport; these are not anonymous-to-everyone claims.
 */
export const browserKeyName='akara-analytics-browser'
const browserKeyTtl=90*24*60*60*1000
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export function makeBrowserKey({storage,uuid=()=>crypto.randomUUID(),now=()=>Date.now()}={}){
 let memory
 return {
  get(){
   const t=now()
   try{const saved=JSON.parse(storage?.getItem(browserKeyName)||'null');if(saved&&uuidPattern.test(saved.id)&&Number.isFinite(saved.expires)&&saved.expires>t&&saved.expires<=t+browserKeyTtl){memory=saved;return saved.id}}catch{}
   if(memory?.expires>t)return memory.id
   memory={id:uuid(),expires:t+browserKeyTtl}
   try{storage?.setItem(browserKeyName,JSON.stringify(memory))}catch{}
   return memory.id
  },
  clear(){memory=undefined;try{storage?.removeItem(browserKeyName)}catch{}}
 }
}
const calculatorKinds={ring:new Set(['rare','blood','caster']),amulet:new Set(['rare','caster'])}
const featureEvents=new Set(['calculator_calculated','calculator_type_selected','byte_mascot_opened','byte_mascot_fed','byte_mascot_split','support_link_clicked','roadmap_opened','feedback_opened'])
export const mayCaptureFeature=(choice,event)=>choice==='yes'&&featureEvents.has(event)
const publicRoutes=new Set(['/home','/rings','/amulets','/privacy-policy','/terms-and-conditions'])
export const safePagePath=path=>publicRoutes.has(path)?path:path==='/'?'/home':'/other'
export const mayCapturePage=(choice,path)=>choice==="yes"&&safePagePath(path)!=="/other";
export const feedbackCategories=['Bug Report','Feature Request','Other']
export function scrubEvent(event){
 if(!event||!['$pageview','feedback_submitted'].includes(event.event)&&!featureEvents.has(event.event))return null
 const raw=event.properties||{}
 const properties={}
 for(const key of ['token','distinct_id','$lib','$lib_version'])if(typeof raw[key]==='string')properties[key]=raw[key]
 properties.$process_person_profile=false
 properties.$geoip_disable=true
 if(event.event!=='feedback_submitted'&&typeof raw.browser_key==='string'&&uuidPattern.test(raw.browser_key))properties.distinct_id=raw.browser_key
 if(event.event==='$pageview')properties.path=safePagePath(raw.path)
 else if(featureEvents.has(event.event)){
  if(event.event.startsWith('calculator_')){
   if(!Object.hasOwn(calculatorKinds,raw.calculator)||!calculatorKinds[raw.calculator].has(raw.item_kind))return null
   properties.calculator=raw.calculator;properties.item_kind=raw.item_kind
   if(event.event==='calculator_calculated'){
    if(typeof raw.valid!=='boolean')return null
    properties.valid=raw.valid
   }
  }
  if(event.event==='byte_mascot_fed'){
   if(!Number.isSafeInteger(raw.count)||raw.count<1||raw.count>100)return null
   properties.count=raw.count
  }
 }
 else {
  if(!feedbackCategories.includes(raw.feedback_type)||typeof raw.feedback_message!=='string'||!raw.feedback_message.trim())return null
  properties.feedback_type=raw.feedback_type
  properties.feedback_message=raw.feedback_message.trim().slice(0,3000)
  properties.page_url=safePagePath(raw.page_url)
 }
 const result={event:event.event,properties,uuid:event.uuid}
 if(event.timestamp)result.timestamp=event.timestamp
 return result
}
export const analyticsConfig={
 api_host:'https://us.i.posthog.com',
 person_profiles:'never',
 persistence:'memory',
 disable_persistence:true,
 autocapture:false,
 capture_pageview:false,
 capture_pageleave:false,
 disable_session_recording:true,
 capture_performance:false,
 capture_heatmaps:false,
 capture_dead_clicks:false,
 disable_surveys:true,
 advanced_disable_decide:true,
 disable_external_dependency_loading:true,
 save_referrer:false,
 ip:false,
 respect_dnt:true,
 before_send:scrubEvent,
}
