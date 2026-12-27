import {evaluateRing,ringRecipes} from './craftedRingLogic.js'
import {evaluateAmulet} from './amuletLogic.js'
import {resistanceStats,prefixStats} from './logic.js'
const entered=v=>v!==null&&v!==undefined&&v!==''
const hasAffix=v=>entered(v)&&Number(v)!==0
const totalsFields=new Set(['allRes',...resistanceStats])
const eitherSide=new Set(['attackRating','magicFind'])
const ringPrefixes=new Set([...prefixStats,'manaOnKill'])
const amuletPrefixes=new Set(['skillLevels','skillBonus','damageToMana','mana','allRes',...resistanceStats])
const casterAmuletFixed={fcr:[5,10],mana:[10,20],manaRegen:[4,10]}
const emptyCandidate={prefixes:0,suffixes:0}
function countRange(values){const min=Math.min(...values),max=Math.max(...values);return min===max?String(min):min+'–'+max}
/**
 * Only lock a blank, independent affix if every currently legal interpretation
 * lacks a suitable slot. A known value stays editable, invalid partial states
 * unlock all fields, and totals-mode resistance entry stays editable if a legal completion exists because
 * several displayed values may describe one affix and must be entered in order.
 * Crafted fixed grants use no random slot. Minimum hypothetical fixed grants
 * let the solver count known random affixes before the user has entered them.
 */
export function affixCapacity(input,{item='ring',kind='rare',resistanceMode='separate',edition='rotw',skill='none'}={}){
 const fixed=item==='ring'?ringRecipes[kind]?.fixed||{}:kind==='caster'?casterAmuletFixed:{}
 const crafted=kind!=='rare',limit=crafted?4:6
 const working={...input}
 let provisional=false
 for(const [key,[min]] of Object.entries(fixed)){
   if(!entered(working[key])){working[key]=min;provisional=true}
 }
 if(item==='amulet'&&skill!=='none'&&skill!=='all'&&!entered(working.skillLevels)){working.skillLevels=1;provisional=true}
 const empty=Object.values(working).every(v=>!entered(v)||Number(v)===0)&&(item!=='amulet'||skill==='none')
 const solve=stats=>item==='ring'?evaluateRing(stats,{kind,resistanceMode,edition}):evaluateAmulet(stats,{kind,resistanceMode,edition,skill})
 const evaluated=empty?{ok:true,candidates:[emptyCandidate]}:solve(working)
 const valid=evaluated.ok&&evaluated.candidates?.length>0
 const candidates=valid?evaluated.candidates:[]
 const hasCapacity=side=>candidates.some(c=>c[side]<3&&c.prefixes+c.suffixes<limit)
 const prefixRoom=!valid||hasCapacity('prefixes'),suffixRoom=!valid||hasCapacity('suffixes')
 const totalCache=new Map()
 function totalCanFit(key){
   if(prefixRoom)return true
   if(totalCache.has(key))return totalCache.get(key)
   const cap=item==='ring'?11:20
   const known=entered(working.allRes)&&Number(working.allRes)>0?Number(working.allRes):null
   const bases=known!==null?[known]:[0,...Array.from({length:cap-2},(_,i)=>i+3)]
   const fit=bases.some(base=>{
     if(key==='allRes'&&base===0)return false
     const probe={...working,allRes:base}
     // Complete only missing displayed totals at the shared baseline. For a
     // non-shared single roll, the minimum 5 uses exactly one extra prefix.
     for(const stat of resistanceStats)if(!entered(working[stat]))probe[stat]=stat===key&&base===0?5:base
     return solve(probe).ok
   })
   totalCache.set(key,fit);return fit
 }
 const canEdit=key=>{
   if(key==='skillBonus'&&(skill!=='none'||hasAffix(input.skillLevels)))return true
   if(key==='skillLevels'&&skill!=='none')return true
   if(hasAffix(input[key])||Object.hasOwn(fixed,key)||!valid)return true
   if(resistanceMode==='totals'&&totalsFields.has(key)&&entered(input[key]))return true
   if(resistanceMode==='totals'&&totalsFields.has(key))return totalCanFit(key)
   if(eitherSide.has(key))return prefixRoom||suffixRoom
   const prefixes=item==='ring'?ringPrefixes:amuletPrefixes
   return prefixes.has(key)?prefixRoom:suffixRoom
 }
 return {
  valid,provisional,crafted,limit,prefixRoom,suffixRoom,canEdit,
  prefixes:valid?countRange(candidates.map(c=>c.prefixes)):'?',
  suffixes:valid?countRange(candidates.map(c=>c.suffixes)):'?',
  total:valid?countRange(candidates.map(c=>c.prefixes+c.suffixes)):'?',
  reason:key=>canEdit(key)?undefined:'No modeled slot available. Clear or edit an entered modifier to make room.',
 }
}
