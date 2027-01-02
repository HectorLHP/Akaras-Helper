import test from 'node:test'
import assert from 'node:assert/strict'
import {scrubEvent,analyticsConfig,safePagePath,mayCapturePage,mayCaptureFeature,loadUsagePreference,previousBrowserKeyName,analyticsPreferenceKey,createUsagePreference,makeUsageSender} from '../src/analytics.js'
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

test('pageviews respect the analytics choice and allow only safe public routes',()=>{
 assert.equal(mayCapturePage(null,'/rings'),false)
 assert.equal(mayCapturePage('no','/rings'),false)
 assert.equal(mayCapturePage('yes','/rings'),true)
 assert.equal(mayCapturePage('yes','/login'),false)
 assert.equal(mayCapturePage('yes','/rings?private=1'),false)
})
test('usage analytics permit only bounded, purpose-specific events without a browser ID',()=>{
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

test('two already open tabs honor a newly saved refusal before their next capture',()=>{
 const values=new Map()
 const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}
 const tabA=createUsagePreference(storage),tabB=createUsagePreference(storage)
 const requests=[]
 const send=makeUsageSender({key:'PUBLIC_TEST',available:()=>true,choice:tabB.get,privacyBlocked:()=>false,uuid:()=> 'synthetic',fetchImpl:async(...args)=>requests.push(args)})
 assert.equal(tabA.get(),'yes')
 assert.equal(tabB.get(),'yes')
 assert.equal(send('roadmap_opened'),true)
 tabA.set('no')
 assert.equal(tabB.get(),'no')
 assert.equal(send('roadmap_opened'),false)
 assert.equal(requests.length,1)
 tabA.set('yes')
 assert.equal(tabB.get(),'yes')
 assert.equal(send('roadmap_opened'),true)
 assert.equal(requests.length,2)
})
test('a saved refusal remains intact; reading consent cannot rewrite it',()=>{
 const values=new Map([[analyticsPreferenceKey,'no']])
 let writes=0
 const storage={getItem:k=>values.get(k),removeItem:k=>values.delete(k),setItem:()=>{writes++}}
 const pref=createUsagePreference(storage)
 assert.equal(pref.get(),'no')
 assert.equal(values.get(analyticsPreferenceKey),'no')
 assert.equal(writes,0)
})
test('temporary read failure preserves the last known refusal',()=>{
 let unavailable=false
 const storage={getItem:()=>{if(unavailable)throw Error('blocked');return 'no'},removeItem:()=>{}}
 const pref=createUsagePreference(storage)
 assert.equal(pref.get(),'no')
 unavailable=true
 assert.equal(pref.get(),'no')
})

test('a storage write failure does not undo a local opt-out',()=>{
 const storage={getItem:()=> 'yes',removeItem:()=>{},setItem:()=>{throw Error('blocked')}}
 const pref=createUsagePreference(storage)
 assert.equal(pref.set('no'),'no')
 assert.equal(pref.get(),'no')
})
test('failed opt-in cannot override a stored refusal',()=>{
 const storage={getItem:()=> 'no',removeItem:()=>{},setItem:()=>{throw Error('blocked')}}
 const pref=createUsagePreference(storage)
 assert.equal(pref.set('yes'),'no')
 assert.equal(pref.get(),'no')
})

test('calculator event includes only modeled submitted game rolls, not raw input or identities',()=>{
 const p=scrubEvent({event:'calculator_calculated',properties:{calculator:'ring',item_kind:'rare',valid:true,resistance_mode:'separate',rolls:{fcr:'10',life:40,mana:null,fireRes:20,allRes:11,attackRating:150,magicFind:'21',email:'test@example.invalid',unknown:999,user_id:'private',strength:'name',dexterity:-1,goldFind:9999,energy:true},email:'test@example.invalid',skill_bonus:'Warlock:class'}}).properties
 assert.equal(p.roll_schema,1)
 assert.equal(p.resistance_mode,'separate')
 assert.deepEqual(new Set(p.stat_names),new Set(['fcr','life','fireRes','allRes','attackRating','magicFind']))
 for(const [name,value] of Object.entries({fcr:10,life:40,fireRes:20,allRes:11,attackRating:150,magicFind:21}))assert.equal(p['roll_'+name],value)
 for(const name of ['email','roll_unknown','roll_mana','roll_user_id','roll_strength','roll_dexterity','roll_goldFind','roll_energy','skill_bonus','rolls'])assert.equal(p[name],undefined)
})
test('crafted ring and amulet caps, optional fields and skill bonus are covered',()=>{
 const calc=(calculator,item_kind,rolls,skill_bonus,resistance_mode='separate')=>scrubEvent({event:'calculator_calculated',properties:{calculator,item_kind,valid:true,rolls,skill_bonus,resistance_mode}}).properties
 const blood=calc('ring','blood',{strength:25,life:60,lifeLeech:11})
 assert.equal(blood.roll_strength,25);assert.equal(blood.roll_life,60);assert.equal(blood.roll_lifeLeech,11)
 const caster=calc('ring','caster',{energy:20,mana:110,manaRegen:10})
 assert.equal(caster.roll_energy,20);assert.equal(caster.roll_mana,110);assert.equal(caster.roll_manaRegen,10)
 const rareAmulet=calc('amulet','rare',{skillLevels:2,life:60,poisonLengthReduced:75},'Warlock:Chaos Skills')
 assert.equal(rareAmulet.skill_bonus,'Warlock:Chaos Skills');assert.equal(rareAmulet.roll_poisonLengthReduced,75)
 const casterAmulet=calc('amulet','caster',{fcr:20,mana:110,manaRegen:10,skillLevels:2},'Sorceress:class')
 assert.equal(casterAmulet.roll_fcr,20);assert.equal(casterAmulet.roll_mana,110);assert.equal(casterAmulet.skill_bonus,'Sorceress:class')
 assert.equal(calc('amulet','rare',{life:40,skillLevels:2},'arbitrary').skill_bonus,undefined)
})
test('resistance totals retain known zeros and distinguish entered from inferred values',()=>{
 const p=scrubEvent({event:'calculator_calculated',properties:{calculator:'ring',item_kind:'rare',valid:true,resistance_mode:'totals',rolls:{allRes:0,fireRes:30,coldRes:'0',lightningRes:null,poisonRes:'',strength:0}}}).properties
 assert.equal(p.roll_allRes,0);assert.equal(p.roll_coldRes,0);assert.equal(p.roll_fireRes,30)
 assert.deepEqual(p.stat_names,['fireRes'])
 for(const k of ['roll_lightningRes','roll_poisonRes','roll_strength'])assert.equal(p[k],undefined)
})
test('invalid calculations and non-submit events never capture game roll snapshots',()=>{
 for(const [event,valid] of [['calculator_calculated',false],['calculator_type_selected',true]]){
  const p=scrubEvent({event,properties:{calculator:'ring',item_kind:'rare',valid,resistance_mode:'separate',rolls:{life:40}}}).properties
  assert.equal(p.roll_schema,undefined);assert.equal(p.roll_life,undefined);assert.equal(p.stat_names,undefined)
 }
})
test('roll capture still honors the optional usage preference and browser privacy signals',()=>{
 let choice='yes',blocked=false,sequence=0
 const requests=[]
 const send=makeUsageSender({available:()=>true,choice:()=>choice,privacyBlocked:()=>blocked,key:'TEST',uuid:()=>String(++sequence),fetchImpl:async(url,opts)=>requests.push(JSON.parse(opts.body))})
 const p={calculator:'ring',item_kind:'rare',valid:true,resistance_mode:'separate',rolls:{life:40}}
 assert.equal(send('calculator_calculated',p),true)
 assert.equal(requests[0].properties.roll_life,40)
 choice='no';assert.equal(send('calculator_calculated',p),false)
 choice='yes';blocked=true;assert.equal(send('calculator_calculated',p),false)
 assert.equal(requests.length,1)
})
