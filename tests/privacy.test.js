import test from 'node:test'
import assert from 'node:assert/strict'
import {scrubEvent,analyticsConfig,safePagePath,mayCapturePage} from '../src/analytics.js'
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