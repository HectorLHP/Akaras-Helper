import test from 'node:test'
import assert from 'node:assert/strict'
import {feedbackAvailability,makeFeedbackSender} from '../src/feedbackDelivery.js'
const key='synthetic-project-token'
const available=()=>feedbackAvailability({key})
function harness(responses,availability=available){
 const requests=[];let seq=0
 const send=makeFeedbackSender({key,availability,uuid:()=>String(++seq),now:()=>new Date(0).toISOString(),fetchImpl:async(url,options)=>{
  requests.push({url,options,body:JSON.parse(options.body)})
  const r=responses.shift()
  if(r instanceof Error)throw r
  if(typeof r==='function')return r()
  return {status:r.status,json:async()=>r.body}
 }})
 return {send,requests}
}
test('unconfigured, local and privacy-blocked feedback unavailable without any send',async()=>{
 for(const opts of [{},{localPreview:true,key},{key,privacyBlocked:true}]){
  const availability=()=>feedbackAvailability(opts)
  assert.equal(availability().ok,false)
  const {send,requests}=harness([],availability)
  assert.equal((await send.send('game issue','Bug Report','/rings')).state,'blocked')
  assert.equal(requests.length,0)
 }
})
test('only documented receipt counts; 200 quota, malformed body or failures retain retry identity',async()=>{
 const {send,requests}=harness([
  {status:200,body:{status:1,quota_limited:['events']}},{status:200,body:{}},new Error('network'),
  {status:503,body:{}},{status:200,body:{status:'Ok'}},{status:200,body:{status:1}}
 ])
 for(const state of ['failed','uncertain','uncertain','failed','acknowledged','acknowledged'])
  assert.equal((await send.send(' game issue ','Bug Report','/rings?private')).state,state)
 assert.equal(requests.length,6)
 assert.equal(new Set(requests.slice(0,5).map(r=>r.body.uuid)).size,1)
 assert.notEqual(requests[5].body.uuid,requests[0].body.uuid)
 assert.deepEqual(requests[0].body.properties,{feedback_message:'game issue',feedback_type:'Bug Report',page_url:'/other',$process_person_profile:false,$geoip_disable:true})
 assert.equal(requests[0].options.credentials,'omit');assert.equal(requests[0].options.referrerPolicy,'no-referrer')
 assert.equal(requests[0].url,'https://us.i.posthog.com/i/v0/e/')
})
test('duplicate submit guarded during wait, next intentional submission allowed',async()=>{
 let resolve
 const deferred=()=>new Promise(r=>{resolve=r})
 const {send,requests}=harness([deferred,{status:200,body:{status:1}}])
 const first=send.send('one','Other','/home')
 assert.equal((await send.send('one','Other','/home')).state,'busy')
 assert.equal(requests.length,1)
 resolve({status:200,json:async()=>({status:1})})
 assert.equal((await first).state,'acknowledged')
 assert.equal((await send.send('two','Other','/home')).state,'acknowledged')
 assert.equal(requests.length,2)
 assert.notEqual(requests[0].body.uuid,requests[1].body.uuid)
})
test('invalid input blocked and editing a failed draft creates distinct submission',async()=>{
 const {send,requests}=harness([new Error('offline'),{status:200,body:{status:1}}])
 assert.equal((await send.send('','Other','/home')).state,'invalid')
 assert.equal((await send.send('abc','unknown','/home')).state,'invalid')
 assert.equal((await send.send('x'.repeat(3001),'Other','/home')).state,'invalid')
 assert.equal(requests.length,0)
 assert.equal((await send.send('first','Other','/home')).state,'uncertain')
 assert.equal((await send.send('edited','Other','/home')).state,'acknowledged')
 assert.notEqual(requests[0].body.uuid,requests[1].body.uuid)
})
