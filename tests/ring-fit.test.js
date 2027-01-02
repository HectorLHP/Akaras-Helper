import test from 'node:test'
import assert from 'node:assert/strict'
import { assessRing, breakpointComparison } from '../src/components/ringFit.js'
import { calculateItemValue } from '../src/components/logic.js'
test('empty, invalid and zero stats have no fit',()=>assert.deepEqual(assessRing({life:0,fcr:'',mana:'n/a'}),[]))
test('same six legacy points yield different best fits',()=>{
  const caster={mana:90,allRes:11,lightningRes:30,fcr:10,strength:20,life:40}
  const hybrid={attackRating:120,mana:90,fireRes:30,fcr:10,lifeLeech:8,manaLeech:6}
  assert.equal(calculateItemValue(caster),6)
  assert.equal(calculateItemValue(hybrid),6)
  assert.equal(assessRing(caster)[0].id,'caster')
  assert.equal(assessRing(hybrid)[0].id,'tele')
})
test('three-point FCR/strength/dexterity may find a max-block buyer',()=>{
  const ring={fcr:10,strength:20,dexterity:15}
  assert.equal(calculateItemValue(ring),3)
  assert.equal(assessRing(ring)[0].id,'block')
  assert.match(assessRing(ring)[0].condition,/replace points/)
})
test('dual leech/strength/resist has physical fit, without FCR',()=>{
  const ring={manaLeech:6,lifeLeech:5,strength:19,allRes:10}
  assert.equal(assessRing(ring)[0].id,'physical')
})
test('FCR breakpoint applies only when crossed; special Lightning table separate',()=>{
  assert.equal(breakpointComparison('pala-necro-lock',115,10).to,125)
  assert.equal(breakpointComparison('pala-necro-lock',115,10).crossed,true)
  assert.equal(breakpointComparison('sorc-barb',105,10).crossed,false)
  assert.equal(breakpointComparison('lightning',107,10).to,117)
  assert.equal(breakpointComparison('amazon','',10),null)
  assert.equal(breakpointComparison('amazon',0,10).crossed,true)
})

import { evaluateRareRing, maxValues, displayedMax } from '../src/components/logic.js'
test('verified rare cap and exact roll gaps reject rather than clamp',()=>{
  assert.equal(maxValues.maxDamage,4)
  assert.equal(calculateItemValue({maxDamage:4}),1)
  for (const stats of [{maxDamage:12},{maxDamage:2},{minDamage:1},{fcr:7},{lifeLeech:2},{manaLeech:1},{allRes:2},{manaRegen:10},{life:-1},{life:3.4}]) {
    assert.equal(evaluateRareRing(stats).ok,false,JSON.stringify(stats))
    assert.equal(calculateItemValue(stats),null)
  }
  assert.equal(calculateItemValue({fcr:10,maxDamage:1}),1)
})
test('merged 41 cold and 11 others become two prefixes, score two',()=>{
  const item={coldRes:41,fireRes:11,lightningRes:11,poisonRes:11}
  const result=evaluateRareRing(item,{resistanceMode:'totals'})
  assert.equal(result.ok,true)
  assert.equal(result.prefixes,2)
  assert.deepEqual(result.stats,{allRes:11,coldRes:30})
  assert.equal(result.score,2)
  assert.equal(result.scoreMax,2)
  assert.equal(evaluateRareRing(item).ok,false)
  assert.equal(displayedMax('coldRes','totals'),41)
})
test('four visible equal resistances are one all-res prefix, mixed totals count residual',()=>{
  assert.equal(evaluateRareRing({coldRes:10,fireRes:10,lightningRes:10,poisonRes:10},{resistanceMode:'totals'}).prefixes,1)
  const result=evaluateRareRing({allRes:10,coldRes:30,fireRes:10,lightningRes:10,poisonRes:10},{resistanceMode:'totals'})
  assert.deepEqual(result.stats,{allRes:10,coldRes:20})
  assert.equal(result.score,2)
  assert.equal(result.prefixes,2)
})
test('impossible fourth actual prefix or suffix has no score',()=>{
  assert.equal(evaluateRareRing({mana:70,allRes:10,coldRes:25,fireRes:25}).score,null)
  assert.equal(evaluateRareRing({fcr:10,life:40,strength:20,dexterity:15}).score,null)
  const original={coldRes:41,fireRes:11,lightningRes:11,poisonRes:11,mana:90,attackRating:110}
  assert.equal(evaluateRareRing(original,{resistanceMode:'totals'}).score,null)
})
test('merged AR over 120 consumes separate suffix and does not count bonus twice',()=>{
  const result=evaluateRareRing({attackRating:150,fcr:10,life:40})
  assert.equal(result.ok,true)
  assert.equal(result.stats.attackRating,120)
  assert.equal(result.stats.attackRatingBonus,30)
  assert.equal(result.prefixes,1)
  assert.equal(result.suffixes,3)
  assert.equal(result.score,3)
  assert.equal(evaluateRareRing({attackRating:150,fcr:10,life:40,strength:20}).ok,false)
})
test('possible AR split can yield score range, not false precision',()=>{
  const result=evaluateRareRing({attackRating:90,life:40})
  assert.equal(result.ok,true)
  assert.deepEqual([result.score,result.scoreMax],[1.5,2])
  assert.match(result.warnings.join(' '),/More than one affix split/)
})
test('magic find of 25 uses one prefix plus one suffix; situational stats count slots',()=>{
  const result=evaluateRareRing({magicFind:25,attackRating:110,mana:90,life:40,fcr:10})
  assert.equal(result.ok,true)
  assert.equal(result.prefixes,3)
  assert.equal(result.suffixes,3)
  assert.equal(result.score,4)
  assert.equal(evaluateRareRing({magicFind:25,mana:90,attackRating:110,allRes:10}).ok,false)
})
test('PvM/PvP profile filter excludes irrelevant leech-dependent archetypes',()=>{
  const stats={manaLeech:6,lifeLeech:8,attackRating:110,fcr:10}
  assert.ok(assessRing(stats,'pvm').every(x=>x.id!=='melee-pvp'))
  assert.ok(assessRing(stats,'pvp').every(x=>!['physical','tele'].includes(x.id)))
})
test('FCR context accepts whole percentages and ordinary rare 0/10 only',()=>{
  assert.equal(breakpointComparison('amazon',68.5,10),null)
  assert.equal(breakpointComparison('amazon',68,5),null)
})


import { formatRingPreview } from '../src/components/ringPreview.js'
test('live tooltip formats values without requiring evaluation',()=>{
  assert.deepEqual(formatRingPreview({fcr:10,attackRating:110,lifeLeech:8,life:40}),[
    '+10% Faster Cast Rate','+110 to Attack Rating','8% Life Stolen per Hit','+40 to Life'])
  assert.deepEqual(formatRingPreview({}),[])
})
test('matching raised all-res bonus collapses; mixed bonuses display totals',()=>{
  assert.deepEqual(formatRingPreview({allRes:11}),['All Resistances +11'])
  assert.deepEqual(formatRingPreview({allRes:11,coldRes:30}),['Cold Resist +41%','Fire Resist +11%','Lightning Resist +11%','Poison Resist +11%'])
  assert.deepEqual(formatRingPreview({allRes:11,coldRes:41,fireRes:11,lightningRes:11,poisonRes:11},'totals'),['Cold Resist +41%','Fire Resist +11%','Lightning Resist +11%','Poison Resist +11%'])
})
test('damage lines combine only when both are present and maximum exceeds minimum',()=>{
  assert.deepEqual(formatRingPreview({minDamage:3,maxDamage:4}),['Adds 3-4 Damage'])
  assert.deepEqual(formatRingPreview({minDamage:4,maxDamage:4}),['+4 to Minimum Damage','+4 to Maximum Damage'])
  assert.deepEqual(formatRingPreview({maxDamage:4}),['+4 to Maximum Damage'])
})
test('unverified visual retains invalid input without inventing an affix or score',()=>{
  assert.deepEqual(formatRingPreview({maxDamage:12}),['+12 to Maximum Damage'])
  assert.equal(evaluateRareRing({maxDamage:12}).ok,false)
  assert.deepEqual(formatRingPreview({coldRes:41,fireRes:41,lightningRes:41,poisonRes:41},'totals'),['Cold Resist +41%','Fire Resist +41%','Lightning Resist +41%','Poison Resist +41%'])
})


import { evaluateAmulet, assessAmulet, amuletBreakpointComparison, formatAmuletPreview, amuletDisplayMax, skillOptions } from '../src/components/amuletLogic.js'
test('ordinary rare amulet caps differ from ring and one skill affix is supported',()=>{
  const result=evaluateAmulet({skillLevels:2,fcr:10,life:60,mana:90,strength:30,allRes:20},{skill:'Paladin:class'})
  assert.equal(result.ok,true)
  assert.deepEqual([result.chosen.prefixes,result.chosen.suffixes],[3,3])
  assert.equal(assessAmulet(result)[0].coverage,'class')
  assert.equal(amuletDisplayMax('coldRes','rare','totals'),60)
  assert.equal(evaluateAmulet({skillLevels:2},{skill:'all'}).ok,false)
  assert.equal(evaluateAmulet({skillLevels:3},{skill:'Sorceress:Fire Skills'}).ok,false)
  assert.equal(evaluateAmulet({skillLevels:2},{skill:'Amazon:Javelin and Spear Skills'}).ok,false)
  assert.equal(evaluateAmulet({skillLevels:2},{skill:'Amazon:Passive & Magic Skills'}).ok,true)
})
test('rare FCR accepts absent or 10 only, no crafted regeneration',()=>{
  for(const fcr of [1,5,9,11,20])assert.equal(evaluateAmulet({fcr}).ok,false)
  assert.equal(evaluateAmulet({fcr:10}).ok,true)
  assert.equal(evaluateAmulet({manaRegen:5}).ok,false)
})
test('Caster 18 FCR uses 8 fixed and 10 random, fixed three bonuses not random slots',()=>{
  const result=evaluateAmulet({skillLevels:2,fcr:18,mana:17,manaRegen:8,life:50,allRes:20},{kind:'caster',skill:'Druid:class'})
  assert.equal(result.ok,true)
  assert.equal(result.fixedFcr,8)
  assert.equal(result.randomFcr,10)
  assert.deepEqual([result.chosen.prefixes,result.chosen.suffixes],[2,2])
  assert.equal(result.chosen.mana.fixed,17)
  assert.equal(amuletBreakpointComparison('druid',145,result).to,163)
  assert.equal(amuletBreakpointComparison('druid',145,result).crossed,true)
  const lower=evaluateAmulet({skillLevels:2,fcr:17,mana:17,manaRegen:8,life:50,allRes:20},{kind:'caster',skill:'Druid:class'})
  assert.equal(amuletBreakpointComparison('druid',145,lower).crossed,false)
})
test('invalid craft FCR gap or missing fixed bonuses cannot score',()=>{
  for(const fcr of [0,4,11,12,13,14,21])assert.equal(evaluateAmulet({fcr,mana:15,manaRegen:5},{kind:'caster'}).ok,false)
  assert.equal(evaluateAmulet({fcr:15,mana:15},{kind:'caster'}).ok,false)
  assert.equal(evaluateAmulet({fcr:15,mana:9,manaRegen:4},{kind:'caster'}).ok,false)
  assert.equal(evaluateAmulet({fcr:15,mana:111,manaRegen:4},{kind:'caster'}).ok,false)
})
test('Caster random affixes obey max four, and mana 110 requires 20 fixed +90 random',()=>{
  const ok=evaluateAmulet({skillLevels:2,fcr:20,mana:110,manaRegen:10,life:60},{kind:'caster',skill:'Sorceress:class'})
  assert.equal(ok.ok,true)
  assert.deepEqual(ok.chosen.mana,{fixed:20,random:90})
  assert.equal(evaluateAmulet({skillLevels:2,fcr:20,mana:110,manaRegen:10,life:60,allRes:20},{kind:'caster',skill:'Sorceress:class'}).ok,false)
})
test('Caster 5–10 FCR is fixed only, mana can be ambiguous',()=>{
  const result=evaluateAmulet({fcr:10,mana:20,manaRegen:4},{kind:'caster'})
  assert.equal(result.ok,true)
  assert.equal(result.fixedFcr,10)
  assert.equal(result.randomFcr,0)
  assert.ok(result.candidates.length>1)
  assert.match(result.warnings.join(' '),/Multiple legal splits/)
})
test('amulet 60 lightning +20 other elements is two actual prefix rolls',()=>{
  const result=evaluateAmulet({lightningRes:60,coldRes:20,fireRes:20,poisonRes:20},{resistanceMode:'totals'})
  assert.equal(result.ok,true)
  assert.equal(result.chosen.prefixes,2)
  assert.equal(result.chosen.res.base,20)
  assert.deepEqual(result.chosen.res.singles,[0,0,40,0])
})
test('Paladin only credits actual net FCR and caster AR is less useful',()=>{
  const result=evaluateAmulet({skillLevels:2,fcr:10,attackRating:20,life:50,dexterity:15},{skill:'Paladin:class'})
  assert.equal(result.ok,true)
  assert.equal(amuletBreakpointComparison('pala-necro-lock',115,result).to,125)
  assert.equal(amuletBreakpointComparison('pala-necro-lock',113,result).after,123)
  assert.equal(amuletBreakpointComparison('pala-necro-lock',113,result).crossed,false)
  assert.ok(assessAmulet(result)[0].lessUseful.some(x=>/attack rating/.test(x)))
  assert.ok(assessAmulet(result)[0].relevant.every(x=>!/attack rating/.test(x)))
})
test('amulet tooltip displays class vs skill tab, combines res and fixed caster regen',()=>{
  assert.deepEqual(formatAmuletPreview({skillLevels:2,allRes:20,fcr:20,manaRegen:10},'Paladin:class','separate'),['+2 to Paladin Skill Levels','+20% Faster Cast Rate','All Resistances +20','Regenerate Mana 10%'])
  assert.equal(formatAmuletPreview({skillLevels:1},'Sorceress:Fire Skills','separate')[0],'+1 to Fire Skills (Sorceress Only)')
})

test('empty amulet does not claim a fit; no-skill utility does not assign arbitrary class',()=>{
  assert.equal(evaluateAmulet({}).ok,false)
  assert.deepEqual(assessAmulet(evaluateAmulet({})),[])
  const fit=assessAmulet(evaluateAmulet({fcr:10}))[0]
  assert.match(fit.name,/no class anchor/)
  assert.equal(fit.target,undefined)
})

import { evaluateCraftedRing, evaluateRing, ringDisplayMax } from '../src/components/craftedRingLogic.js'
test('Blood fixed minima can be the only modeled rolls, with no fabricated random affix',()=>{
 const r=evaluateCraftedRing({strength:1,life:10,lifeLeech:1},{kind:'blood'})
 assert.equal(r.ok,true);assert.equal(r.prefixes+r.suffixes,0)
 assert.equal(r.minRequiredLevel,13);assert.equal(r.score,null)
 assert.equal(evaluateCraftedRing({strength:0,life:10,lifeLeech:1},{kind:'blood'}).ok,false)
 assert.equal(evaluateCraftedRing({strength:1,life:9,lifeLeech:1},{kind:'blood'}).ok,false)
 assert.equal(evaluateCraftedRing({strength:1,life:10,lifeLeech:0},{kind:'blood'}).ok,false)
})
test('Blood combined maxima split into three suffixes plus an optional prefix',()=>{
 const r=evaluateCraftedRing({strength:25,life:60,lifeLeech:11,attackRating:120},{kind:'blood'})
 assert.equal(r.ok,true)
 assert.deepEqual(r.chosen.split,[{key:'strength',fixed:5,random:20},{key:'life',fixed:20,random:40},{key:'lifeLeech',fixed:3,random:8}])
 assert.deepEqual([r.prefixes,r.suffixes],[1,3])
 assert.equal(r.stats.strength,25);assert.equal(r.stats.life,60);assert.equal(r.stats.lifeLeech,11)
 assert.equal(r.minRequiredLevel,88)
 assert.equal(evaluateCraftedRing({strength:25,life:60,lifeLeech:11,fcr:10},{kind:'blood'}).ok,false)
 assert.equal(evaluateRing({strength:25,life:60,lifeLeech:11}).ok,false)
})
test('ambiguous Blood fixed and random overlaps preserve legal minimal split',()=>{
 const r=evaluateCraftedRing({strength:7,life:20,lifeLeech:4},{kind:'blood'})
 assert.equal(r.ok,true);assert.ok(r.candidates.length>1)
 assert.match(r.warnings.join(' '),/More than one legal/)
 assert.deepEqual([r.stats.strength,r.stats.life,r.stats.lifeLeech],[7,20,4])
})
test('d2jsp Blood ISO shape is possible, not a verified trade or inferred missing affix',()=>{
 const high=evaluateCraftedRing({fcr:10,attackRating:100,strength:25,dexterity:15,life:14,lifeLeech:1},{kind:'blood'})
 const low=evaluateCraftedRing({fcr:10,attackRating:75,strength:25,dexterity:15,life:14,lifeLeech:1},{kind:'blood'})
 assert.equal(high.ok,true);assert.equal(low.ok,true)
 assert.equal(high.prefixes+high.suffixes,4)
 assert.equal(high.minRequiredLevel,88)
 const a=assessRing(high.stats,'pvp','blood').find(x=>x.id==='tele-pvp')
 const b=assessRing(low.stats,'pvp','blood').find(x=>x.id==='tele-pvp')
 assert.ok(a&&b&&a.score>b.score)
 assert.match(a.condition,/thresholds/)
})
test('d2jsp marked-sold Blood-like listing is a plausible modeled subset',()=>{
 const r=evaluateCraftedRing({fcr:10,lifeLeech:3,strength:21,life:12,allRes:8},{kind:'blood'})
 assert.equal(r.ok,true);assert.equal(r.stats.strength,21)
 assert.equal(r.score,null)
})
test('Caster max totals and optional FCR respect actual random slots',()=>{
 const r=evaluateCraftedRing({energy:20,mana:110,manaRegen:10,fcr:10,allRes:11},{kind:'caster'})
 assert.equal(r.ok,true);assert.deepEqual([r.prefixes,r.suffixes],[2,2])
 assert.deepEqual(r.chosen.split,[{key:'energy',fixed:5,random:15},{key:'mana',fixed:20,random:90},{key:'manaRegen',fixed:10,random:0}])
 assert.equal(r.minRequiredLevel,70)
 assert.equal(r.stats.energy,20);assert.equal(r.stats.mana,110);assert.equal(r.stats.manaRegen,10)
 assert.equal(r.score,null)
 assert.ok(assessRing(r.stats,'any','caster').some(x=>x.useful.includes('mana regeneration')||x.useful.includes('mana')))
})
test('Caster recipe has no guaranteed FCR; only 0 or 10 natural',()=>{
 const base={energy:1,mana:10,manaRegen:4}
 assert.equal(evaluateCraftedRing(base,{kind:'caster'}).ok,true)
 assert.equal(evaluateCraftedRing({...base,fcr:10},{kind:'caster'}).ok,true)
 for(const fcr of [5,15,20])assert.equal(evaluateCraftedRing({...base,fcr},{kind:'caster'}).ok,false)
 assert.equal(evaluateCraftedRing({...base,manaRegen:0},{kind:'caster'}).ok,false)
 assert.equal(evaluateCraftedRing({...base,energy:21},{kind:'caster'}).ok,false)
})
test('Caster can combine mana, energy and merged resist but rejects >4 random affixes',()=>{
 const r=evaluateCraftedRing({energy:20,mana:110,manaRegen:10,coldRes:41,fireRes:11,lightningRes:11,poisonRes:11},{kind:'caster',resistanceMode:'totals'})
 assert.equal(r.ok,true);assert.deepEqual([r.prefixes,r.suffixes],[3,1])
 assert.equal(r.stats.allRes,11);assert.equal(r.stats.coldRes,30)
 assert.equal(evaluateCraftedRing({energy:20,mana:110,manaRegen:10,coldRes:41,fireRes:11,lightningRes:11,poisonRes:11,fcr:10},{kind:'caster',resistanceMode:'totals'}).ok,false)
 assert.equal(ringDisplayMax('mana','caster'),110)
 assert.equal(ringDisplayMax('strength','blood'),25)
})
test('crafted live tooltip presents totals without pretending FCR is fixed',()=>{
 assert.deepEqual(formatRingPreview({energy:20,mana:110,manaRegen:10}),['+20 to Energy','+110 to Mana','Regenerate Mana 10%'])
 assert.deepEqual(formatRingPreview({strength:25,life:60,lifeLeech:11}),['11% Life Stolen per Hit','+25 to Strength','+60 to Life'])
})

test('RotW-only Lethargy charges consume a natural suffix on rare and crafted rings',()=>{
 assert.equal(evaluateRareRing({lethargyCharges:1,fcr:10,strength:20}).suffixes,3)
 assert.equal(evaluateRareRing({lethargyCharges:1,fcr:10,strength:20,life:40}).ok,false)
 assert.equal(evaluateRareRing({lethargyCharges:1},{edition:'lod'}).ok,false)
 const blood={strength:1,life:10,lifeLeech:1,lethargyCharges:1,fcr:10,mana:90}
 assert.equal(evaluateCraftedRing(blood,{edition:'rotw'}).ok,true)
 assert.equal(evaluateCraftedRing(blood,{edition:'lod'}).ok,false)
 assert.match(formatRingPreview({lethargyCharges:1})[0],/Lethargy/)
})
test('RotW rare and caster Warlock class and tab prefixes accept +2, shared group',()=>{
 for(const skill of ['Warlock:class','Warlock:Demon Skills','Warlock:Eldritch Skills','Warlock:Chaos Skills']){
   const input={skillLevels:2,fcr:10,life:60}
   assert.equal(evaluateAmulet(input,{skill,edition:'rotw'}).ok,true)
   assert.equal(evaluateAmulet(input,{skill,edition:'lod'}).ok,false)
   const cast={skillLevels:2,fcr:20,mana:20,manaRegen:10,life:60}
   assert.equal(evaluateAmulet(cast,{skill,kind:'caster',edition:'rotw'}).ok,true)
   assert.equal(evaluateAmulet({...input,skillLevels:3},{skill,edition:'rotw'}).ok,false)
 }
 const r=evaluateAmulet({skillLevels:2,fcr:10,attackRating:20},{skill:'Warlock:Eldritch Skills'})
 assert.equal(assessAmulet(r)[0].name,'Warlock Eldritch weapon caster')
 assert.equal(amuletBreakpointComparison('pala-necro-lock',115,r).crossed,true)
 const p=evaluateAmulet({skillLevels:2,fcr:10,attackRating:20},{skill:'Warlock:Chaos Skills'})
 assert.match(assessAmulet(p)[0].lessUseful.join(' '),/attack rating/)
 assert.equal(assessRing({fcr:10,attackRating:120,life:40},'any','rare','rotw').some(r=>r.id==='warlock-echo'),true)
 assert.equal(assessRing({fcr:10,attackRating:120,life:40},'any','rare','lod').some(r=>r.id==='warlock-echo'),false)
})

test('explicit zero displayed resistances contradict positive All Res in every jewelry mode',()=>{
 const zero={allRes:10,coldRes:0,fireRes:0,lightningRes:0,poisonRes:0}
 const mode={resistanceMode:'totals'}
 assert.equal(evaluateRareRing(zero,mode).ok,false)
 assert.equal(evaluateAmulet(zero,mode).ok,false)
 assert.equal(evaluateCraftedRing({...zero,strength:1,life:10,lifeLeech:1},{...mode,kind:'blood'}).ok,false)
 assert.equal(evaluateAmulet({...zero,fcr:10,mana:20,manaRegen:4},{...mode,kind:'caster'}).ok,false)
 assert.equal(evaluateRareRing({allRes:10},mode).ok,true)
 assert.equal(evaluateAmulet({allRes:10},mode).ok,true)
 assert.equal(evaluateRareRing(zero).ok,true)
 assert.equal(evaluateCraftedRing({allRes:10,strength:1,life:10,lifeLeech:1},{...mode,kind:'blood'}).ok,true)
})
test('empty rare input never scores but a crafted partial with no known natural rolls remains valid',()=>{
 assert.equal(evaluateRareRing({}).ok,false)
 assert.equal(calculateItemValue({life:0}),null)
 assert.equal(evaluateRing({fcr:'',mana:null}).ok,false)
 assert.equal(evaluateCraftedRing({strength:1,life:10,lifeLeech:1},{kind:'blood'}).ok,true)
})
test('crafted level lower bound accounts for minimum random-affix count induced by high tiers',()=>{
 assert.equal(evaluateCraftedRing({strength:25,life:10,lifeLeech:1},{kind:'blood'}).minRequiredLevel,88)
 assert.equal(evaluateCraftedRing({strength:1,life:10,lifeLeech:11},{kind:'blood'}).minRequiredLevel,87)
 assert.equal(evaluateCraftedRing({energy:1,mana:10,manaRegen:4,manaLeech:6},{kind:'caster'}).minRequiredLevel,96)
 assert.equal(evaluateCraftedRing({strength:1,life:60,lifeLeech:1},{kind:'blood'}).minRequiredLevel,79)
})

test('required-level estimates use compatible natural tiers and different ring/amulet rules',()=>{
 assert.equal(evaluateRareRing({fcr:10}).minRequiredLevel,3)
 assert.equal(evaluateRareRing({fcr:10,strength:20}).minRequiredLevel,66)
 assert.equal(evaluateRareRing({manaLeech:6}).minRequiredLevel,74)
 assert.equal(evaluateRareRing({attackRating:30}).minRequiredLevel,3) // plain prefix vs light-radius bonus
 assert.equal(evaluateRareRing({}).minRequiredLevel,undefined)
 assert.equal(evaluateAmulet({strength:20}).minRequiredLevel,50)
 assert.equal(evaluateAmulet({skillLevels:2},{skill:'Sorceress:class'}).minRequiredLevel,67)
 assert.equal(evaluateAmulet({skillLevels:2},{skill:'Sorceress:Fire Skills'}).minRequiredLevel,30)
 assert.equal(evaluateAmulet({skillLevels:2,fcr:20,mana:20,manaRegen:4},{skill:'Sorceress:class',kind:'caster'}).minRequiredLevel,89)
 assert.equal(evaluateAmulet({fcr:10,mana:20,manaRegen:4},{kind:'caster'}).minRequiredLevel,13)
 assert.equal(evaluateAmulet({lifeLeech:6,fcr:10,mana:20,manaRegen:4},{kind:'caster'}).minRequiredLevel,95)
})

test('known zero All Res never infers a hidden shared resistance, but blank does',()=>{
 const totals={coldRes:11,fireRes:11,lightningRes:11,poisonRes:11}
 const mode={resistanceMode:'totals'}
 const recipes=[
  s=>evaluateRareRing(s,mode),
  s=>evaluateAmulet(s,mode),
  s=>evaluateCraftedRing({...s,strength:1,life:10,lifeLeech:1},{...mode,kind:'blood'}),
  s=>evaluateCraftedRing({...s,energy:1,mana:10,manaRegen:4},{...mode,kind:'caster'}),
  s=>evaluateAmulet({...s,fcr:10,mana:20,manaRegen:4},{...mode,kind:'caster'})
 ]
 for(const evaluate of recipes){
  for(const allRes of [0,'0'])assert.equal(evaluate({...totals,allRes}).ok,false)
  for(const allRes of [null,undefined,''])assert.equal(evaluate({...totals,allRes}).ok,true)
 }
 const knownZero=evaluateRareRing({allRes:0,fireRes:11,coldRes:11},mode)
 assert.equal(knownZero.ok,true)
 assert.equal(knownZero.stats.allRes,undefined)
 assert.equal(knownZero.prefixes,2)
})

test('preview distinguishes explicit zero totals from no totals, for both jewelry types',()=>{
 const zero={allRes:11,coldRes:0,fireRes:0,lightningRes:0,poisonRes:0}
 assert.deepEqual(formatRingPreview(zero,'totals'),[])
 assert.deepEqual(formatAmuletPreview(zero,'none','totals'),[])
 assert.deepEqual(formatRingPreview({allRes:11,coldRes:null},'totals'),['All Resistances +11'])
 assert.deepEqual(formatAmuletPreview({allRes:20,coldRes:''},'none','totals'),['All Resistances +20'])
 assert.deepEqual(formatRingPreview({allRes:11,fireRes:41,coldRes:11,lightningRes:11,poisonRes:11},'totals'),['Cold Resist +11%','Fire Resist +41%','Lightning Resist +11%','Poison Resist +11%'])
})

test('mode-switch clearing removes only resistance values',async()=>{
 const {clearResistanceEntries}=await import('../src/components/logic.js')
 const stats={life:40,fcr:10,allRes:11,fireRes:41,coldRes:11,lightningRes:11,poisonRes:11}
 clearResistanceEntries(stats)
 assert.deepEqual(stats,{life:40,fcr:10,allRes:null,fireRes:null,coldRes:null,lightningRes:null,poisonRes:null})
})