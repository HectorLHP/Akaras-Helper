import { ringRequiredLevel } from './requiredLevel.js'
// Mechanical reference: D2R Lord of Destruction ordinary rare rings, ilvl 99.
// https://planetdiablo.eu/d2dbneu/itemdb/affix_chances_rare.php?ilvl=99&item=Ring&lang=en&mlvl=0&patch=d2r&qlvl=1&type=ring&version=lod
// High-level modeled natural rows match the paired RotW 3.4 / LoD game-data tables; RotW adds Lethargy charges.
export const resistanceStats = ['coldRes', 'fireRes', 'lightningRes', 'poisonRes']
export const hasEnteredValue = value => value !== undefined && value !== null && value !== ''
export function clearResistanceEntries(stats) {
  for (const key of ['allRes', ...resistanceStats]) stats[key] = null
}
export const prefixStats = ['attackRating', 'mana', ...resistanceStats, 'allRes']
export const suffixStats = ['fcr','lifeLeech','manaLeech','strength','dexterity','life','lifeReplenish','minDamage','maxDamage']
export const optionalStats = ['manaOnKill', 'magicFind', 'energy', 'goldFind', 'physicalDamageReduced', 'magicDamageReduced', 'poisonLengthReduced']
export const maxValues = {
  fcr: 10, lifeLeech: 8, manaLeech: 6, strength: 20, dexterity: 15,
  life: 40, mana: 90, lifeReplenish: 9, attackRating: 120, minDamage: 9,
  maxDamage: 4, coldRes: 30, fireRes: 30, lightningRes: 30, poisonRes: 30, allRes: 11,
  manaOnKill: 1, magicFind: 25, energy: 15, goldFind: 40,
  physicalDamageReduced: 2, magicDamageReduced: 2, poisonLengthReduced: 25, lethargyCharges: 1,
}
const minima = {
  fcr:10, lifeLeech:3, manaLeech:2, mana:3, lifeReplenish:3, attackRating:10,
  minDamage:2, maxDamage:1, coldRes:5, fireRes:5, lightningRes:5, poisonRes:5,
  allRes:3, goldFind:25, poisonLengthReduced:25, magicFind:5,
}
export const statNames = {
  fcr:'FCR', strength:'Strength', dexterity:'Dexterity', life:'Life', mana:'Mana',
  lifeReplenish:'Life Replenishment', lifeLeech:'Life Leech', manaLeech:'Mana Leech',
  coldRes:'Cold Res', fireRes:'Fire Res', lightningRes:'Lightning Res', poisonRes:'Poison Res',
  attackRating:'Attack Rating', allRes:'All Res', minDamage:'Min Damage', maxDamage:'Max Damage',
  manaOnKill:'Mana after each kill', magicFind:'Magic Find', energy:'Energy', goldFind:'Gold Find',
  physicalDamageReduced:'Damage reduced by', magicDamageReduced:'Magic damage reduced by', poisonLengthReduced:'Poison length reduced', lethargyCharges:'Sigil: Lethargy charges (present)',
}
const named = (key) => statNames[key] || key
export const naturalValid = (key, value) => value === 0 || (
  value >= (minima[key] || 1) && value <= maxValues[key] &&
  (key !== 'maxDamage' || value !== 2)
)
const fmt = (n) => String(n)
const choices = (start,end) => Array.from({length:end-start+1},(_,i)=>start+i)
const pointStats = [...prefixStats,...suffixStats] // familiar rubric only; situational affixes stay contextual

export function calculatePoints(value,max) {
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0 || value <= 0) return 0
  if (value >= (2/3)*max) return 1
  if (value >= (1/3)*max) return .5
  return 0
}
function points(stats) {
  return pointStats.reduce((sum,key) => sum + calculatePoints(Number(stats[key])||0,maxValues[key]),0)
}
export function displayedMax(stat, mode='separate') {
  if (stat === 'attackRating') return 150
  if (mode === 'totals' && resistanceStats.includes(stat)) return 41
  return maxValues[stat]
}
function invalidResult(errors) {
  return {ok:false,errors,warnings:[],candidates:[],score:null,scoreMax:null,stats:null}
}

/**
 * Split displayed totals into possible natural affixes. No clamping or invented affixes.
 * All-res inference only in totals mode; if the player knows allRes they may enter it.
 * AR and MF can come from two natural groups; report ambiguous explanations.
 */
export function evaluateRareRing(input,{resistanceMode='separate',edition='rotw',allowEmptyResidual=false}={}) {
  const errors=[]
  const raw={}
  for (const [key,value] of Object.entries(input)) {
    if (value == null || value === '') continue
    const n = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN
    if (!Number.isInteger(n) || n < 0) {
      errors.push(named(key)+': enter a non-negative whole number.')
      continue
    }
    if (n === 0) continue
    if (!Object.hasOwn(maxValues,key)) {
      errors.push(named(key)+': not a modeled natural LoD rare-ring affix.')
      continue
    }
    if(key==='lethargyCharges' && edition!=='rotw'){errors.push('Sigil: Lethargy charges are RotW-only.');continue}
    raw[key]=n
    if (n > displayedMax(key,resistanceMode)) errors.push(named(key)+': exceeds the modeled maximum of '+displayedMax(key,resistanceMode)+'.'+(resistanceMode==='separate' && resistanceStats.includes(key) && n<=41 ? ' If this is a displayed total, use the four-total entry mode.' : ''))
    if (!['attackRating','magicFind'].includes(key) && !(resistanceMode === 'totals' && resistanceStats.includes(key)) && !naturalValid(key,n)) {
      errors.push(named(key)+': '+fmt(n)+' is not a natural rare-ring roll in the validated high-level jewelry table.')
    }
  }
  if (errors.length) return invalidResult([...new Set(errors)])
  if (!allowEmptyResidual && !Object.keys(raw).length) return invalidResult(['Enter at least one modeled stat.'])
  const enteredTotals = resistanceStats.some(k=>hasEnteredValue(input[k]))

  const fixedStats = Object.fromEntries(Object.entries(raw).filter(([k])=>!['attackRating','magicFind','allRes',...resistanceStats].includes(k)))
  const fixedPrefixes = fixedStats.mana ? 1 : 0
  const contextualPrefixes = fixedStats.manaOnKill ? 1 : 0
  const fixedSuffixes = Object.keys(fixedStats).filter(k=>k!=='mana'&&k!=='manaOnKill').length

  const singles = resistanceStats.map(k=>raw[k]||0)
  let resChoices=[]
  if (resistanceMode === 'separate' || !enteredTotals) {
    resChoices=[{base:raw.allRes||0, singles}]
  } else {
    const possibleBase = hasEnteredValue(input.allRes) ? [raw.allRes||0] : [0,...choices(3,11)]
    for (const base of possibleBase) {
      if (singles.every(v=>v>=base && naturalValid(resistanceStats[0],v-base))) {
        resChoices.push({base,singles:singles.map(v=>v-base)})
      }
    }
  }
  if (!resChoices.length) return invalidResult(['The displayed resistances cannot be split into a valid all-res bonus and single-res rolls. Check the entry mode and all four totals.'])

  const ar=raw.attackRating||0
  const arChoices=[0,15,30].flatMap(bonus=>{
    const base=ar-bonus
    return base>=0 && naturalValid('attackRating',base) ? [{base,bonus}] : []
  })
  // With no light-radius information, favor a plain prefix if possible; alternate
  // decompositions remain visible rather than silently making extra affixes.
  if (!arChoices.length) return invalidResult(['Attack Rating does not match a modeled flat AR prefix or a light-radius suffix.'])

  const mf=raw.magicFind||0
  const mfChoices=[0,...choices(5,10)].flatMap(pre=>{
    const suffix=mf-pre
    return suffix===0 || (suffix>=5 && suffix<=15) ? [{pre,suffix}] : []
  })
  if (!mfChoices.length) return invalidResult(['Magic Find cannot split into the natural +5–10 prefix and/or +5–15 suffix.'])

  let candidates=[]
  for (const res of resChoices) for (const attack of arChoices) for (const magic of mfChoices) {
    const prefixes=fixedPrefixes+contextualPrefixes+Number(res.base>0)+res.singles.filter(v=>v>0).length+Number(attack.base>0)+Number(magic.pre>0)
    const suffixes=fixedSuffixes+Number(attack.bonus>0)+Number(magic.suffix>0)
    if (prefixes>3 || suffixes>3) continue
    const stats={...fixedStats}
    if (res.base) stats.allRes=res.base
    resistanceStats.forEach((key,i)=>{if(res.singles[i])stats[key]=res.singles[i]})
    // AR assigned to its actual prefix for points. Build-fit gets total benefit separately.
    if (attack.base) stats.attackRating=attack.base
    if (attack.bonus) stats.attackRatingBonus=attack.bonus
    if (mf) stats.magicFind=mf
    candidates.push({stats,prefixes,suffixes,score:points(stats),res,attack,magic})
  }
  if (!candidates.length) return invalidResult(['These known stats require more than three prefixes or three suffixes. Check merged resistances, AR, Magic Find, or item rarity/edition.'])
  candidates.sort((a,b)=> (a.prefixes+a.suffixes)-(b.prefixes+b.suffixes) || b.res.base-a.res.base || a.attack.bonus-b.attack.bonus || a.magic.pre-b.magic.pre)
  const chosen=candidates[0]
  const score=Math.min(...candidates.map(c=>c.score))
  const scoreMax=Math.max(...candidates.map(c=>c.score))
  const warnings=[]
  const descriptions=candidates.map(c=>JSON.stringify([c.res,c.attack,c.magic,c.prefixes,c.suffixes,c.score]))
  if(new Set(descriptions).size>1) warnings.push('More than one affix split is possible. The fit uses the fewest modeled affixes. Points show the possible range; the gauge uses its lower end.')
  if (chosen.res.base && resistanceMode==='totals' && singles.some(v=>v>0)) {
    const extras=resistanceStats.flatMap((k,i)=>chosen.res.singles[i] ? [named(k)+' +'+chosen.res.singles[i]] : [])
    warnings.push('Resistance split: +'+chosen.res.base+' all resistances'+(extras.length?' plus '+extras.join(', '):'')+'.')
  }
  if (chosen.attack.bonus) warnings.push('Flat attack rating split: '+chosen.attack.base+' from the prefix, '+chosen.attack.bonus+' from the light-radius suffix; confirm the tooltip has light radius.')
  if (mf) warnings.push('Magic Find split: '+chosen.magic.pre+' prefix + '+chosen.magic.suffix+' suffix. It is a contextual stat, not traditional points.')
  if(raw.lethargyCharges)warnings.push('Sigil: Lethargy is a RotW-only group-44 suffix. Presence counts as one slot; exact charge count and level are not validated, and no point value is assigned.')
  if(optionalStats.some(k=>raw[k])) warnings.push('Additional situational stats affect build fit only; the traditional point total uses its usual core stats.')
  return {ok:true,errors:[],warnings,candidates,score,scoreMax,minRequiredLevel:Math.min(...candidates.map(c=>ringRequiredLevel(c))),stats:chosen.stats,prefixes:chosen.prefixes,suffixes:chosen.suffixes}
}

export function calculateItemValue(itemStats,options) {
  const result=evaluateRareRing(itemStats,options)
  return result.ok ? result.score : null
}
