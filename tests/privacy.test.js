import test from 'node:test'
import assert from 'node:assert/strict'
import {scrubEvent,analyticsConfig,safePagePath,mayCapturePage,mayCaptureFeature,loadUsagePreference,previousBrowserKeyName,analyticsPreferenceKey,makeUsageSender} from '../src/analytics.js'
test('analytics captures only purpose-limited allowed events',()=>{
 for(const event of ['$autocapture','$snapshot','$identify','$pageleave','$exception','item_stats'])assert.equal(scrubEvent({event,properties:{}}),null)
 const event={event:'$pageview',uuid:'demo',properties:{token:'example',path:'/rings',user_id:'SYNTHETIC',email:'example@example.invalid',$current_url:'https://example.invalid/rings?token=secret',$referrer:'https://example.invalid',item:{life:40},$session_id:'SYNTHETIC'},$set:{email:'example@example.invalid'}}
 const out=scrubEvent(event)
 assert.deepEqual(out.properties,{token:'example',$process_person_profile:false,$geoip_disable:true,path:'/rings'})
 assert.equal(out.$set,undefined)
 assert.equal(safePagePath('/rings?foo=bar'),'/other')
})
test('feedback schema preserves message/type and route, strips extra identifiers',()=>{
 const out=scrubEvent({event:'feedback_submitted',properties:{feedback_message:'  test  ',feedback_type:'Bug Report',page_url:'/amulets',user_id:'demo',timestamp:'fake',$current_url:'https://example.invalid?q=sensitive'}})
 assert.deepEqual(out.properties,{$process_person_profile:false,$geoip_disable:true,feedback_type:'Bug Report',feedback_message:'test',page_url:'/amulets'})
 assert.equal(scrubEvent({event:'feedback_submitted',properties:{feedback_message:' ',feedback_type:'Bug Report'}}),null)
 assert.equal(scrubEvent({event:'feedback_submitted',properties:{feedback_message:'test',feedback_type:'invalid'}}),null)
 assert.equal(scrubEvent({event:'feedback_submitted',properties:{feedback_message:'x'.repeat(4000),feedback_type:'Other',page_url:'/rings'}}).properties.feedback_message.length,3000)
})
test('client explicitly disables invasive SDK defaults',()=>{
 assert.equal(analyticsConfig.autocapture,false)
 assert.equal(analyticsConfig.capture_pageview,false)
 assert.equal(analyticsConfig.capture_pageleave,false)
 assert.equal(analyticsConfig.disable_session_recording,true)
 assert.equal(analyticsConfig.person_profiles,'never')
 assert.equal(analyticsConfig.persistence,'memory')
 assert.equal(analyticsConfig.ip,false)
 assert.equal(analyticsConfig.respect_dnt,true)
})

test('pageviews require explicit opt-in and only safe public routes',()=>{
 assert.equal(mayCapturePage(null,'/rings'),false)
 assert.equal(mayCapturePage('no','/rings'),false)
 assert.equal(mayCapturePage('yes','/rings'),true)
 assert.equal(mayCapturePage('yes','/login'),false)
 assert.equal(mayCapturePage('yes','/rings?private=1'),false)
})
test('usage analytics permit only bounded, purpose-specific events and pseudonymous browser ID',()=>{
 const id='12345678-1234-1234-1234-123456789abc'
 const out=scrubEvent({event:'calculator_calculated',properties:{browser_key:id,calculator:'ring',item_kind:'rare',valid:true,ip:'192.0.2.1',email:'example@example.invalid',stats:{str:20},full_url:'secret'}})
 assert.deepEqual(out.properties,{$process_person_profile:false,$geoip_disable:true,calculator:'ring',item_kind:'rare',valid:true})
 assert.equal(scrubEvent({event:'calculator_calculated',properties:{calculator:'__proto__',item_kind:'rare',valid:true}}),null)
 assert.equal(scrubEvent({event:'byte_mascot_fed',properties:{count:101}}),null)
 assert.equal(scrubEvent({event:'byte_mascot_fed',properties:{count:100}}).properties.count,100)
 assert.equal(mayCaptureFeature('no','calculator_calculated'),false)
 assert.equal(mayCaptureFeature('yes','calculator_calculated'),true)
 assert.equal(mayCaptureFeature('yes','session_recording'),false)
})
test('aggregate mode preserves old refusals and erases retired IDs',()=>{
 const values=new Map([[previousBrowserKeyName,'old-id']])
 const storage={getItem:k=>values.get(k),removeItem:k=>values.delete(k)}
 assert.equal(loadUsagePreference(storage),'yes')
 assert.equal(values.has(previousBrowserKeyName),false)
 values.set(analyticsPreferenceKey,'no')
 assert.equal(loadUsagePreference(storage),'no')
})
test('usage delivery uses a fresh event identifier, never tracks people, respects opt-out and privacy signals',()=>{
 let allowed='yes',blocked=false,available=true,n=0
 const requests=[]
 const send=makeUsageSender({key:'PUBLIC_TEST',available:()=>available,choice:()=>allowed,privacyBlocked:()=>blocked,uuid:()=> 'event-'+(++n),fetchImpl:async(url,options)=>requests.push({url,options,payload:JSON.parse(options.body)})})
 assert.equal(send('calculator_calculated',{calculator:'ring',item_kind:'rare',valid:true,email:'example@example.invalid',browser_key:'old',distinct_id:'old',stats:{life:40}}),true)
 assert.equal(send('$pageview',{path:'/home'}),true)
 assert.notEqual(requests[0].payload.distinct_id,requests[1].payload.distinct_id)
 assert.equal(requests[0].payload.properties.measurement,'aggregate_v2')
 assert.equal(requests[0].payload.properties.$process_person_profile,false)
 assert.equal(requests[0].payload.properties.$geoip_disable,true)
 for(const k of ['email','browser_key','distinct_id','stats'])assert.equal(requests[0].payload.properties[k],undefined)
 assert.equal(requests[0].options.credentials,'omit')
 assert.equal(send('$pageview',{path:'/login'}),false)
 allowed='no';assert.equal(send('roadmap_opened'),false)
 allowed='yes';blocked=true;assert.equal(send('roadmap_opened'),false)
 blocked=false;available=false;assert.equal(send('roadmap_opened'),false)
 assert.equal(requests.length,2)
})
