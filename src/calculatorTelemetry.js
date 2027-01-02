// Analytics input is limited to the exact game-stat fields the calculators model.
// Reuse the calculators' entry caps so new recipes cannot drift from the schema.
import {maxValues,resistanceStats} from './components/logic.js'
import {ringDisplayMax} from './components/craftedRingLogic.js'
import {rareCaps,amuletDisplayMax,rotwSkillOptions} from './components/amuletLogic.js'

const resistanceFields=new Set(['allRes',...resistanceStats])
const skills=new Set(rotwSkillOptions.map(option=>option.value).filter(value=>value!=='none'&&value!=='all'))
const ringKeys=[...Object.keys(maxValues),'manaRegen']
const amuletKeys=Object.keys(rareCaps)
const parseRoll=value=>{
 if(typeof value==='number')return value
 if(typeof value==='string'&&/^[0-9]{1,3}$/.test(value))return Number(value)
 return NaN
}

// A single snapshot accompanies an explicit successful calculation. No keystrokes,
// text, account/character identifiers, or inferred affixes are collected.
export function calculatorRollProperties({calculator,item_kind,valid,rolls,resistance_mode,skill_bonus}){
 if(valid!==true||!rolls||typeof rolls!=='object'||Array.isArray(rolls))return {}
 if(!['separate','totals'].includes(resistance_mode))return {}
 if(calculator!=='ring'&&calculator!=='amulet')return {}
 const keys=calculator==='ring'?ringKeys:amuletKeys
 const cap=calculator==='ring'?ringDisplayMax:amuletDisplayMax
 const properties={roll_schema:1,resistance_mode,stat_names:[]}
 for(const key of keys){
  if(!Object.hasOwn(rolls,key))continue
  const n=parseRoll(rolls[key])
  const max=cap(key,item_kind,resistance_mode)
  if(!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger(max)||n>max)continue
  // Explicit resistance zeros have meaning in displayed-total mode.
  if(n===0&&!(resistance_mode==='totals'&&resistanceFields.has(key)))continue
  properties['roll_'+key]=n
  if(n>0)properties.stat_names.push(key)
 }
 if(!properties.stat_names.length)return {}
 if(calculator==='amulet'&&properties.roll_skillLevels>0&&skills.has(skill_bonus))properties.skill_bonus=skill_bonus
 return properties
}
