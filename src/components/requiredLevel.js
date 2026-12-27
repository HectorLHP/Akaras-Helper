const resistanceStats=['coldRes','fireRes','lightningRes','poisonRes']
// [roll min, roll max, requirement, affix level] for modeled high-level natural tiers.
// Paired RotW/LoD extraction: blizzhackers/d2data 51e7826e; ring qlvl=1, magic lvl=0.
// https://classic.battle.net/diablo2exp/items/crafteditems.shtml
const ringTiers={
 attackRating:[[10,20,1,1],[21,40,3,4],[41,60,6,8],[61,80,9,12],[81,100,12,17],[101,120,16,22]],
 mana:[[3,5,2,3],[5,10,4,6],[11,20,10,14],[21,30,15,20],[31,40,18,24],[41,60,22,30],[61,90,29,37]],
 allRes:[[3,7,37,45],[8,11,48,56]],
 fcr:[[10,10,3,5]],
 strength:[[1,2,3,5],[3,5,15,21],[6,9,30,38],[10,15,47,55],[16,20,66,74]],
 dexterity:[[1,2,4,6],[3,5,16,22],[6,9,31,39],[10,15,48,56]],
 life:[[1,5,6,8],[6,10,13,17],[11,20,26,34],[21,30,43,51],[31,40,60,68]],
 lifeLeech:[[3,4,10,14],[5,6,35,47],[7,8,65,77]],
 manaLeech:[[2,3,21,25],[4,5,46,58],[6,6,74,86]],
 lifeReplenish:[[3,5,7,10],[6,9,41,55]],
 minDamage:[[2,3,11,15],[4,5,29,37],[6,9,51,59]],maxDamage:[[1,1,1,1],[3,4,34,42]],
 energy:[[1,3,5,7],[4,6,9,13],[7,10,16,21],[11,15,23,31]],manaOnKill:[[1,1,2,3]],
 goldFind:[[25,40,1,1]],physicalDamageReduced:[[1,1,5,7],[2,2,13,18]],magicDamageReduced:[[1,1,5,7],[2,2,12,18]],
 poisonLengthReduced:[[25,25,5,7]],lethargyCharges:[[1,1,24,24]],
}
for(const k of resistanceStats)ringTiers[k]=[[5,10,3,5],[11,20,9,12],[21,30,13,18]]
function minTier(tiers,stat,n){
 const compatible=(tiers[stat]||[]).filter(([a,b])=>n>=a&&n<=b)
 return compatible.length?[Math.min(...compatible.map(t=>t[2])),Math.min(...compatible.map(t=>t[3]))]:[0,0]
}
export function ringRequiredLevel(candidate,crafted=false){
 const levels=Object.entries(candidate.stats).map(([k,v])=>minTier(ringTiers,k,v))
 if(candidate.attack.bonus)levels.push(candidate.attack.bonus===15?[4,6]:[11,15])
 if(candidate.magic.pre)levels.push([3,5])
 if(candidate.magic.suffix)levels.push([9,12])
 // A ring needs ilvl >= highest affix level. Craft recipe must roll at least
 // 1/2/3/4 random affixes at ilvl <=30/31-50/51-70/71+, respectively.
 const level=Math.max(0,...levels.map(([req])=>req))
 const ilvl=Math.max(1,...levels.map(([,alvl])=>alvl))
 const floor=ilvl>=71?4:ilvl>=51?3:ilvl>=31?2:1
 return crafted ? level+10+3*Math.max(floor,candidate.prefixes+candidate.suffixes) : level
}

// Separate amulet rows from the same paired high-level natural data.
const amuletTiers={
 ...ringTiers,
 attackRating:[[10,20,1,1]],
 allRes:[[3,7,6,8],[8,11,15,21],[12,15,25,34],[16,20,31,42]],
 strength:[[1,2,1,1],[3,5,8,10],[6,9,19,26],[10,15,34,42],[16,20,50,58],[21,30,63,71]],
 dexterity:[[1,2,1,1],[3,5,8,11],[6,9,20,27],[10,15,35,43],[16,20,51,59]],
 life:[[1,5,1,1],[6,10,5,7],[11,20,11,15],[21,30,15,20],[31,40,18,25],[41,60,22,30]],
 lifeLeech:[[2,3,20,24],[4,5,45,57],[6,6,73,85]],
 manaLeech:[[3,4,11,15],[5,6,40,58],[7,8,66,78]],
 lifeReplenish:[[3,5,7,10],[6,10,12,17]],
 energy:[[1,3,1,1],[4,6,3,7],[7,10,9,13],[11,15,16,21],[16,20,23,31]],
 goldFind:[[25,40,1,1],[41,80,12,17]], damageToMana:[[7,12,6,9]],
 physicalDamageReduced:[[1,1,5,7],[2,2,13,18],[3,3,19,26],[4,4,26,35]],
 magicDamageReduced:[[1,1,5,7],[2,2,12,18],[3,3,19,26]],
 poisonLengthReduced:[[25,25,5,7],[50,50,13,18],[75,75,18,25]],
}
for(const k of resistanceStats)amuletTiers[k]=[...ringTiers[k],[31,40,18,25]]
export function amuletRequiredLevel(candidate,raw,skill,randomFcr,crafted=false){
 const excluded=new Set(['skillLevels','mana','fcr','manaRegen','allRes',...resistanceStats,'attackRating','magicFind'])
 const stats=Object.fromEntries(Object.entries(raw).filter(([k])=>!excluded.has(k)))
 stats.mana=candidate.mana.random
 stats.fcr=randomFcr
 stats.allRes=candidate.res.base
 stats.attackRating=candidate.ar.base
 resistanceStats.forEach((k,i)=>stats[k]=candidate.res.singles[i])
 const levels=Object.entries(stats).map(([k,v])=>minTier(amuletTiers,k,v))
 if(raw.skillLevels)levels.push(skill.endsWith(':class')?
   (raw.skillLevels===1?[27,36]:[67,90]):(raw.skillLevels===1?[15,20]:[30,40]))
 if(candidate.ar.bonus)levels.push(candidate.ar.bonus===15?[4,6]:[11,15])
 if(candidate.mf.prefix)levels.push([3,5])
 if(candidate.mf.suffix)levels.push(candidate.mf.suffix<=15?[9,12]:[12,16])
 const level=Math.max(0,...levels.map(([req])=>req))
 const ilvl=Math.max(1,...levels.map(([,alvl])=>alvl))
 const floor=ilvl>=71?4:ilvl>=51?3:ilvl>=31?2:1
 return crafted ? level+10+3*Math.max(floor,candidate.prefixes+candidate.suffixes) : level
}
