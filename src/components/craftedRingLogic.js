// Craft recipes: https://classic.battle.net/diablo2exp/items/crafted/blood.shtml
// https://classic.battle.net/diablo2exp/items/crafted/caster.shtml
// Natural pool: paired RotW 3.4 / LoD table as logic.js. Both recipe rows are identical.
import { evaluateRareRing, displayedMax, maxValues, statNames, naturalValid, resistanceStats } from './logic.js'
import { ringRequiredLevel } from './requiredLevel.js'
export const ringRecipes={
 blood:{name:'Blood Ring',fixed:{strength:[1,5],life:[10,20],lifeLeech:[1,3]},recipe:'Magic Ring + Sol + Perfect Ruby + Jewel'},
 caster:{name:'Caster Ring',fixed:{energy:[1,5],mana:[10,20],manaRegen:[4,10]},recipe:'Magic Ring + Amn + Perfect Amethyst + Jewel'}
}
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i)
export function ringDisplayMax(stat,kind='rare',mode='separate'){
 const fixed=ringRecipes[kind]?.fixed[stat]
 return fixed ? ((maxValues[stat]||0)+fixed[1]) : displayedMax(stat,mode)
}
const fail=errors=>({ok:false,errors:[...new Set(errors)],warnings:[],candidates:[],score:null,scoreMax:null,stats:null})
const label=k=>k==='manaRegen'?'Mana regeneration':statNames[k]||k
export function evaluateCraftedRing(input,{kind='blood',resistanceMode='separate',edition='rotw'}={}){
 const recipe=ringRecipes[kind]
 if(!recipe)return fail(['Unsupported crafted-ring recipe.'])
 const raw={},errors=[]
 for(const [k,v] of Object.entries(input)){
  if(v==null||v==='')continue
  const n=typeof v==='number'||typeof v==='string'?Number(v):NaN
  if(!Number.isInteger(n)||n<0){errors.push(label(k)+': enter a non-negative whole number.');continue}
  if(!n)continue
  if(!Object.hasOwn(maxValues,k)&&!Object.hasOwn(recipe.fixed,k)){errors.push(label(k)+': not a modeled affix for this recipe.');continue}
  raw[k]=n
  if(n>ringDisplayMax(k,kind,resistanceMode))errors.push(label(k)+': exceeds the modeled combined maximum of '+ringDisplayMax(k,kind,resistanceMode)+'.')
 }
 const families=[]
 for(const [k,[min,max]] of Object.entries(recipe.fixed)){
  const total=raw[k]||0
  if(total<min){errors.push(label(k)+': enter the total from the item; this recipe always grants at least '+min+'.');continue}
  const splits=range(min,max).flatMap(fixed=>{
   const random=total-fixed
   return random>=0&&(random===0||(Object.hasOwn(maxValues,k)&&naturalValid(k,random)))?[{key:k,fixed,random}]:[]
  })
  if(!splits.length)errors.push(label(k)+': no possible split into the fixed '+min+'–'+max+' plus a natural rare affix.')
  families.push(splits)
 }
 if(errors.length)return fail(errors)
 const allSplits=families.reduce((acc,choices)=>acc.flatMap(a=>choices.map(c=>[...a,c])),[[]])
 const candidates=[],naturalErrors=[]
 for(const split of allSplits){
  const residual={...raw}
  // Explicit zero totals differ from absent inputs; retain them through the fixed/random split.
  if(resistanceMode==='totals')for(const key of resistanceStats){
   if(input[key]!==undefined && input[key]!==null && input[key]!=='' && Number(input[key])===0)residual[key]=0
  }
  split.forEach(({key,random})=>{if(random)residual[key]=random;else delete residual[key]})
  const natural=evaluateRareRing(residual,{resistanceMode,edition,allowEmptyResidual:true})
  if(!natural.ok){naturalErrors.push(...natural.errors);continue}
  for(const candidate of natural.candidates){
   if(candidate.prefixes+candidate.suffixes>4)continue
   const stats={...candidate.stats}
   for(const part of split)stats[part.key]=part.fixed+part.random
   candidates.push({...candidate,stats,naturalStats:candidate.stats,split,minRequiredLevel:ringRequiredLevel(candidate,true)})
  }
 }
 if(!candidates.length)return fail(['No possible fixed + natural split fits at most 4 random affixes (maximum 3 prefixes and 3 suffixes).',...new Set(naturalErrors)].slice(0,5))
 candidates.sort((a,b)=>(a.prefixes+a.suffixes)-(b.prefixes+b.suffixes)||a.minRequiredLevel-b.minRequiredLevel||b.res.base-a.res.base||a.attack.bonus-b.attack.bonus||a.magic.pre-b.magic.pre)
 const chosen=candidates[0]
 const warnings=[]
 if(candidates.length>1)warnings.push('More than one legal fixed/random split is possible. Showing one with the fewest modeled random affixes; the actual item may differ.')
 if(chosen.res.base&&resistanceMode==='totals'&&resistanceStats.some(k=>raw[k]))warnings.push('Resistance overlap: '+chosen.res.base+' all resistances; additional single rolls are counted separately.')
 if(chosen.attack.bonus)warnings.push('AR includes '+chosen.attack.bonus+' from a light-radius suffix; confirm the tooltip.')
 if(raw.lethargyCharges)warnings.push('Sigil: Lethargy is a RotW-only random suffix; presence is counted, not charge count or level.')
 if(raw.magicFind)warnings.push('Magic Find split: '+chosen.magic.pre+' prefix + '+chosen.magic.suffix+' suffix.')
 return {ok:true,errors:[],warnings,candidates,chosen,kind,recipe,raw,stats:chosen.stats,prefixes:chosen.prefixes,suffixes:chosen.suffixes,
  minRequiredLevel:Math.min(...candidates.map(c=>c.minRequiredLevel)),score:null,scoreMax:null}
}
export function evaluateRing(input,{kind='rare',resistanceMode='separate',edition='rotw'}={}){
 return kind==='rare'?evaluateRareRing(input,{resistanceMode,edition}):evaluateCraftedRing(input,{kind,resistanceMode,edition})
}
