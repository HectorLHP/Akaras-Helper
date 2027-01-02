import {createUsagePreference,makeUsageSender} from './analytics.js'
import {feedbackAvailability,makeFeedbackSender} from './feedbackDelivery.js'
const localPreview=import.meta.env.VITE_LOCAL_PREVIEW==='true'
const key=import.meta.env.VITE_POSTHOG_API_KEY
let storage=null
try{storage=localStorage}catch{}
const preference=createUsagePreference(storage)
export function browserPrivacyBlocked(){return typeof navigator!=='undefined'&&(navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true)}
export function analyticsChoice(){return localPreview||browserPrivacyBlocked()?'no':preference.get()}
export function telemetryAvailable(){return !localPreview&&!!key}
const sendUsage=makeUsageSender({available:telemetryAvailable,choice:analyticsChoice,privacyBlocked:browserPrivacyBlocked,key})
export function capturePage(path){return sendUsage('$pageview',{path})}
export function captureFeature(event,properties={}){return sendUsage(event,properties)}
export function setAnalyticsChoice(next){
 if(!telemetryAvailable()||browserPrivacyBlocked())return analyticsChoice()
 return preference.set(next)
}
export function feedbackStatus(){
 return feedbackAvailability({localPreview,key,privacyBlocked:browserPrivacyBlocked()})
}
const feedbackSender=makeFeedbackSender({key,availability:feedbackStatus})
export const submitFeedback=(message,category,path)=>feedbackSender.send(message,category,path)
export const clearFeedbackDraft=()=>feedbackSender.clear()
