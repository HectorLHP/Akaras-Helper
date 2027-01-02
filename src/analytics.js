/**
 * Allow only known routes, feature events and explicit feedback. No account
 * identifiers, full URLs, queries, referrers, arbitrary input or user profiles.
 * Every usage event has a fresh random event identifier only; no linking across
 * events, sessions or accounts.
 */
import {calculatorRollProperties} from './calculatorTelemetry.js'
export const previousBrowserKeyName='akara-analytics-browser'
export const analyticsPreferenceKey='akara-optional-analytics'
export function loadUsagePreference(storage){
 // Honor every previously stored refusal. Erase the retired browser ID,
 // without generating or reading any new identifier.
 try{storage?.removeItem(previousBrowserKeyName)}catch{}
 try{return storage?.getItem(analyticsPreferenceKey)==='no'?'no':'yes'}catch{return 'yes'}
}
// Read the saved choice at capture time, so a refusal in another open tab
// takes effect without waiting for that tab's storage event to be delivered.
export function createUsagePreference(storage){
 let choice=loadUsagePreference(storage)
 let localOnly=false
 return {
  get(){
   if(!localOnly&&storage){
    try{choice=storage.getItem(analyticsPreferenceKey)==='no'?'no':'yes'}catch{}
   }
   return choice
  },
  set(next){
   if(!['yes','no'].includes(next))return this.get()
   if(!storage){choice=next;localOnly=true;return choice}
   try{storage.setItem(analyticsPreferenceKey,next);choice=next;localOnly=false}
   catch{
    // Refusal still applies locally if persistence fails. A failed opt-in
    // must not override a stored or local refusal.
    if(next==='no'){choice='no';localOnly=true}
   }
   return this.get()
  },
 }
}
const calculatorKinds={ring:new Set(['rare','blood','caster']),amulet:new Set(['rare','caster'])}
const featureEvents=new Set(['calculator_calculated','calculator_type_selected','byte_mascot_opened','byte_mascot_fed','byte_mascot_split','support_link_clicked','roadmap_opened','feedback_opened'])
export const mayCaptureFeature=(choice,event)=>choice==='yes'&&featureEvents.has(event)
const publicRoutes=new Set(['/home','/rings','/amulets','/guides/crafted-rings','/privacy-policy','/terms-and-conditions'])
export const safePagePath=path=>publicRoutes.has(path)?path:path==='/'?'/home':'/other'
export const mayCapturePage=(choice,path)=>choice==="yes"&&safePagePath(path)!=="/other";
export const feedbackCategories=['Bug Report','Feature Request','Other']
export function scrubEvent(event){
 if(!event||!['$pageview','feedback_submitted'].includes(event.event)&&!featureEvents.has(event.event))return null
 const raw=event.properties||{}
 const properties={}
 for(const key of ['token','$lib','$lib_version'])if(typeof raw[key]==='string')properties[key]=raw[key]
 properties.$process_person_profile=false
 properties.$geoip_disable=true
 if(event.event==='$pageview')properties.path=safePagePath(raw.path)
 else if(featureEvents.has(event.event)){
  if(event.event.startsWith('calculator_')){
   if(!Object.hasOwn(calculatorKinds,raw.calculator)||!calculatorKinds[raw.calculator].has(raw.item_kind))return null
   properties.calculator=raw.calculator;properties.item_kind=raw.item_kind
   if(event.event==='calculator_calculated'){
    if(typeof raw.valid!=='boolean')return null
    properties.valid=raw.valid
    Object.assign(properties,calculatorRollProperties(raw))
   }
  }
  if(event.event==='byte_mascot_fed'){
   if(!Number.isSafeInteger(raw.count)||raw.count<1||raw.count>100)return null
   properties.count=raw.count
  }
 }
 else {
  if(typeof raw.distinct_id==='string')properties.distinct_id=raw.distinct_id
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

// No analytics SDK, user ID, cookie, browser hash, or session recording is needed.
// The capture API requires an ID; a fresh random value per event groups nothing.
export function makeUsageSender({available,choice,privacyBlocked,key,fetchImpl=(...args)=>fetch(...args),uuid=()=>crypto.randomUUID()}){
 return (event,properties={})=>{
  try{
   if(!available()||choice()!=='yes'||privacyBlocked())return false
   if(event==='$pageview'&&!mayCapturePage('yes',properties.path))return false
   if(event!=='$pageview'&&!mayCaptureFeature('yes',event))return false
   const safe=scrubEvent({event,properties})
   if(!safe)return false
   const id=uuid()
   const payload={api_key:key,event,distinct_id:id,uuid:id,properties:{...safe.properties,measurement:'aggregate_v2'}}
   // keepalive handles normal outbound links; never retry uncertain delivery.
   void Promise.resolve(fetchImpl('https://us.i.posthog.com/i/v0/e/',{
    method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',
    redirect:'error',cache:'no-store',keepalive:true,headers:{'Content-Type':'application/json'},
    body:JSON.stringify(payload)
   })).catch(()=>{})
   return true
  }catch{return false}
 }
}
