import test from 'node:test'
import assert from 'node:assert/strict'
import {scrubEvent,analyticsConfig,safePagePath,mayCapturePage,mayCaptureFeature,makeBrowserKey,browserKeyName} from '../src/analytics.js'
test('analytics captures only purpose-limited allowed events',()=>{
 for(const event of ['$autocapture','$snapshot','$identify','$pageleave','$exception','item_stats'])assert.equal(scrubEvent({event,properties:{}}),null)
 const event={event:'$pageview',uuid:'demo',properties:{token:'example',distinct_id:'random-example',path:'/rings',user_id:'SYNTHETIC',email:'example@example.invalid',$current_url:'https://example.invalid/rings?token=secret',$referrer:'https://example.invalid',item:{life:40},$session_id:'SYNTHETIC'},$set:{email:'example@example.invalid'}}
 const out=scrubEvent(event)
 assert.deepEqual(out.properties,{token:'example',distinct_id:'random-example',$process_person_profile:false,$geoip_disable:true,path:'/rings'})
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
 assert.deepEqual(out.properties,{distinct_id:id,$process_person_profile:false,$geoip_disable:true,calculator:'ring',item_kind:'rare',valid:true})
 assert.equal(scrubEvent({event:'calculator_calculated',properties:{calculator:'__proto__',item_kind:'rare',valid:true}}),null)
 assert.equal(scrubEvent({event:'byte_mascot_fed',properties:{count:101}}),null)
 assert.equal(scrubEvent({event:'byte_mascot_fed',properties:{count:100}}).properties.count,100)
 assert.equal(mayCaptureFeature('no','calculator_calculated'),false)
 assert.equal(mayCaptureFeature('yes','calculator_calculated'),true)
 assert.equal(mayCaptureFeature('yes','session_recording'),false)
})
test('consented random browser ID persists, expires, and clears on opt-out',()=>{
 const values=new Map()
 const storage={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)}
 let now=1000,issued=0
 const uuid=()=>('12345678-1234-1234-1234-'+String(++issued).padStart(12,'0'))
 const a=makeBrowserKey({storage,uuid,now:()=>now})
 assert.equal(values.size,0)
 const id=a.get()
 const b=makeBrowserKey({storage,uuid,now:()=>now})
 assert.equal(b.get(),id)
 now+=90*24*60*60*1000+1
 assert.notEqual(b.get(),id)
 b.clear();assert.equal(values.has(browserKeyName),false)
})
