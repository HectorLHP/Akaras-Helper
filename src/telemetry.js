import {safePagePath,analyticsPreferenceKey,loadUsagePreference,makeUsageSender} from './analytics.js'
import {feedbackAvailability,makeFeedbackSender} from './feedbackDelivery.js'
const localPreview=import.meta.env.VITE_LOCAL_PREVIEW==='true'
const key=import.meta.env.VITE_POSTHOG_API_KEY
let storage=null
try{storage=localStorage}catch{}
let choice=localPreview?'no':loadUsagePreference(storage)
function dnt(){return typeof navigator!=='undefined'&&(navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true)}
export function analyticsChoice(){return dnt()?'no':choice}
export function telemetryAvailable(){return !localPreview&&!!key}
const sendUsage=makeUsageSender({available:telemetryAvailable,choice:()=>choice,privacyBlocked:dnt,key})
export function capturePage(path){return sendUsage('$pageview',{path})}
export function captureFeature(event,properties={}){return sendUsage(event,properties)}
export function setAnalyticsChoice(next,path){
 if(!telemetryAvailable()||!['yes','no'].includes(next))return analyticsChoice()
 if(dnt())return 'no'
 choice=next
 try{storage?.setItem(analyticsPreferenceKey,next)}catch{}
 return choice
}
export function feedbackStatus(){
 return feedbackAvailability({localPreview,key,privacyBlocked:dnt()})
}
const feedbackSender=makeFeedbackSender({key,availability:feedbackStatus})
export const submitFeedback=(message,category,path)=>feedbackSender.send(message,category,path)
export const clearFeedbackDraft=()=>feedbackSender.clear()
