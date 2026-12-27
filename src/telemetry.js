import posthog from 'posthog-js'
import {analyticsConfig,safePagePath,mayCapturePage,mayCaptureFeature,makeBrowserKey} from './analytics.js'
import {feedbackAvailability,makeFeedbackSender} from './feedbackDelivery.js'
const localPreview=import.meta.env.VITE_LOCAL_PREVIEW==='true'
const key=import.meta.env.VITE_POSTHOG_API_KEY
const preferenceKey='akara-optional-analytics'
let initialized=false,choice=null
function loadChoice(){
 if(localPreview)return null
 try{const stored=localStorage.getItem(preferenceKey);return ['yes','no'].includes(stored)?stored:null}catch{return null}
}
choice=loadChoice()
let storage=null
try{storage=localStorage}catch{}
const visitor=makeBrowserKey({storage})
if(choice!=='yes')visitor.clear()
export function analyticsChoice(){return choice}
export function telemetryAvailable(){return !localPreview&&!!key}
function dnt(){return typeof navigator!=='undefined'&&(navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true)}
function init(){
 if(dnt()){visitor.clear();return false}
 if(!telemetryAvailable())return false
 if(!initialized){posthog.init(key,analyticsConfig);initialized=true}
 return !posthog.has_opted_out_capturing()
}
export function capturePage(path){
 if(!mayCapturePage(choice,path)||!init())return false
 return !!posthog.capture('$pageview',{path:safePagePath(path),browser_key:visitor.get()})
}
export function captureFeature(event,properties={}){
 try{
  if(!mayCaptureFeature(choice,event)||!init())return false
  return !!posthog.capture(event,{...properties,browser_key:visitor.get()})
 }catch{return false}
}
export function setAnalyticsChoice(next,path){
 if(!telemetryAvailable()||!['yes','no'].includes(next))return choice
 choice=next
 try{localStorage.setItem(preferenceKey,next)}catch{}
 if(next==='yes')capturePage(path)
 else {visitor.clear();if(initialized)posthog.reset()}
 return choice
}
export function feedbackStatus(){
 return feedbackAvailability({localPreview,key,privacyBlocked:dnt()})
}
const feedbackSender=makeFeedbackSender({key,availability:feedbackStatus})
export const submitFeedback=(message,category,path)=>feedbackSender.send(message,category,path)
export const clearFeedbackDraft=()=>feedbackSender.clear()
