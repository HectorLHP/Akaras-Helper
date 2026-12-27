/**
 * Allow only known page routes and the explicit feedback event. No account
 * identifiers, full URLs, queries, referrers, input telemetry or user profiles.
 * An SDK-generated anonymous identifier and minimal technical metadata remain
 * necessary for PostHog transport; these are not anonymous-to-everyone claims.
 */
const publicRoutes=new Set(['/home','/rings','/amulets','/privacy-policy','/terms-and-conditions'])
export const safePagePath=path=>publicRoutes.has(path)?path:path==='/'?'/home':'/other'
export const mayCapturePage=(choice,path)=>choice==="yes"&&safePagePath(path)!=="/other";
export const feedbackCategories=['Bug Report','Feature Request','Other']
export function scrubEvent(event){
 if(!event||!['$pageview','feedback_submitted'].includes(event.event))return null
 const raw=event.properties||{}
 const properties={}
 for(const key of ['token','distinct_id','$lib','$lib_version'])if(typeof raw[key]==='string')properties[key]=raw[key]
 properties.$process_person_profile=false
 properties.$geoip_disable=true
 if(event.event==='$pageview')properties.path=safePagePath(raw.path)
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
