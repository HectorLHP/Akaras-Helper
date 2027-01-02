import { amuletRequiredLevel } from './requiredLevel.js'
// Selected LoD ordinary rare amulet affixes; high-level table, not complete eligibility.
// https://planetdiablo.eu/d2dbnext/wissen/affix_chances_rare.php?ilvl=99&item=Amulet&lang=en&mlvl=0&patch=d2r&qlvl=1&type=amul&version=lod
// https://classic.battle.net/diablo2exp/items/crafted/caster.shtml
// All skill prefixes share group 125; class and a tab cannot stack naturally.
import { resistanceStats } from './logic.js'
import { breakpointOptions } from './ringFit.js'
import { formatRingPreview } from './ringPreview.js'
const classes={
  Amazon:['Passive & Magic Skills'],
  Assassin:['Traps','Shadow Disciplines','Martial Arts'],
  Barbarian:['Combat Masteries','Warcries'],
  Druid:['Elemental Skills','Shapeshifting Skills','Summoning Skills'],
  Necromancer:['Poison & Bone Skills','Summoning Skills','Curses'],
  Paladin:['Combat Skills','Offensive Auras','Defensive Auras'],
  Sorceress:['Fire Skills','Lightning Skills','Cold Skills'],
}
export const skillOptions=[
  {title:'No skill bonus',value:'none'},
  ...Object.entries(classes).flatMap(([cls,tabs])=>[
    {title:cls+' — all class skills',value:cls+':class'},
    ...tabs.map(tab=>({title:cls+' — '+tab,value:cls+':'+tab})),
  ]),
  {title:'All Skills (not a natural rare/caster affix)',value:'all'},
]
export const rotwSkillOptions=[...skillOptions.slice(0,-1),...['class','Demon Skills','Eldritch Skills','Chaos Skills'].map(tab=>({title:'Warlock - '+(tab==='class'?'all class skills':tab),value:'Warlock:'+tab})),skillOptions.at(-1)
]
export const fieldNames={
  fcr:'Faster Cast Rate',skillLevels:'Skill levels', strength:'Strength',dexterity:'Dexterity',
  life:'Life',mana:'Mana',manaRegen:'Mana Regeneration',allRes:'All Res',
  coldRes:'Cold Res',fireRes:'Fire Res',lightningRes:'Lightning Res',poisonRes:'Poison Res',
  lifeLeech:'Life Leech',manaLeech:'Mana Leech',attackRating:'Attack Rating',magicFind:'Magic Find',
  energy:'Energy',lifeReplenish:'Life Replenishment',goldFind:'Gold Find',damageToMana:'Damage Taken Goes to Mana',
  physicalDamageReduced:'Damage Reduced by',magicDamageReduced:'Magic Damage Reduced by',poisonLengthReduced:'Poison Length Reduced',
  minDamage:'Min Damage',maxDamage:'Max Damage'
}
export const rareCaps={
  skillLevels:2,fcr:10,strength:30,dexterity:20,life:60,mana:90,manaRegen:0,
  allRes:20,coldRes:40,fireRes:40,lightningRes:40,poisonRes:40,
  lifeLeech:6,manaLeech:8,attackRating:20,magicFind:35,energy:20,lifeReplenish:10,goldFind:80,
  damageToMana:12,physicalDamageReduced:4,magicDamageReduced:3,poisonLengthReduced:75,minDamage:9,maxDamage:4
}
export const mainFields=['fcr','strength','dexterity','life','mana','allRes',...resistanceStats]
export const extraFields=['energy','lifeLeech','manaLeech','attackRating','magicFind','lifeReplenish','goldFind','damageToMana','physicalDamageReduced','magicDamageReduced','poisonLengthReduced','minDamage','maxDamage']
const minima={mana:3,allRes:3,coldRes:5,fireRes:5,lightningRes:5,poisonRes:5,
  lifeLeech:2,manaLeech:3,attackRating:10,magicFind:5,lifeReplenish:3,goldFind:25,damageToMana:7,poisonLengthReduced:25,minDamage:2}
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i)
const present=n=>n!==undefined && n!==null && n!==''
export function amuletDisplayMax(stat,kind='rare',mode='separate'){
  if(stat==='fcr' && kind==='caster')return 20
  if(stat==='mana' && kind==='caster')return 110
  if(stat==='manaRegen' && kind==='caster')return 10
  if(stat==='attackRating')return 50 // 20 prefix + 30 light-radius suffix
  if(resistanceStats.includes(stat)&&mode==='totals')return 60
  return rareCaps[stat]
}
function naturalValid(k,n){
  return n===0 || (n>= (minima[k]||1) && n<=rareCaps[k] && (k!=='fcr'||n===10) && (k!=='maxDamage'||n!==2) && (k!=='poisonLengthReduced'||[25,50,75].includes(n)))
}
function fail(errors){return {ok:false,errors:Array.from(new Set(errors)),warnings:[],candidates:[]}}
export function evaluateAmulet(input,{kind='rare',resistanceMode='separate',skill='none',edition='rotw'}={}){
  if(!['rare','caster'].includes(kind))return fail(['Choose an ordinary rare or a Caster crafted amulet.'])
  const raw={},errors=[]
  for(const [k,v] of Object.entries(input)){
    if(!present(v))continue
    const n=Number(v)
    if(!Number.isInteger(n)||n<0){errors.push((fieldNames[k]||k)+': enter a non-negative whole number.');continue}
    if(!n)continue
    if(!Object.hasOwn(rareCaps,k)){errors.push(k+': not modeled.');continue}
    raw[k]=n
    const max=amuletDisplayMax(k,kind,resistanceMode)
    if(n>max){errors.push((fieldNames[k]||k)+': exceeds modeled maximum '+max+'.');continue}
    if(!['attackRating','magicFind','fcr','mana','manaRegen','skillLevels'].includes(k)&&!(resistanceMode==='totals'&&resistanceStats.includes(k))&&!naturalValid(k,n))errors.push((fieldNames[k]||k)+': not a natural high-level rare roll.')
  }
  const skillEntry=(edition==='rotw'?rotwSkillOptions:skillOptions).find(x=>x.value===skill)
  if(skill.startsWith('Warlock:')&&edition!=='rotw')errors.push('Warlock skill prefixes are RotW-only.')
  else if(!skillEntry||skill==='all')errors.push('All Skills is not a natural class/tab skill prefix on these amulets; compare a unique such as Mara.')
  if(raw.skillLevels && skill==='none')errors.push('Choose the class or skill tab printed on the amulet.')
  if(skill!=='none' && skill!=='all' && !raw.skillLevels)errors.push('Enter +1 or +2 for the chosen skill bonus.')
  if(raw.skillLevels && ![1,2].includes(raw.skillLevels))errors.push('Rare/crafted natural class or tab skill bonus must be +1 or +2; +3 tab is magic-only.')
  const fcr=raw.fcr||0,mana=raw.mana||0,regen=raw.manaRegen||0
  let manaSplits=[],fixedFcr=0,randomFcr=0
  if(kind==='rare'){
    if(![0,10].includes(fcr))errors.push('An ordinary rare amulet has either 0 or 10% FCR.')
    if(!naturalValid('mana',mana))errors.push('Natural mana roll must be absent or 3–90.')
    if(regen)errors.push('Mana regeneration is not a natural rare amulet affix in this model.')
    manaSplits=[{fixed:0,random:mana}]
    randomFcr=fcr
  } else{
    if(fcr>=5&&fcr<=10)fixedFcr=fcr
    else if(fcr>=15&&fcr<=20){fixedFcr=fcr-10;randomFcr=10}
    else errors.push('Caster FCR total must be 5–10 or 15–20 (5–10 fixed plus optional +10 random).')
    if(regen<4||regen>10)errors.push('Enter the Caster fixed mana regeneration: 4–10%.')
    manaSplits=range(10,20).flatMap(fixed=>mana>=fixed&&naturalValid('mana',mana-fixed)?[{fixed,random:mana-fixed}]:[])
    if(!manaSplits.length)errors.push('Enter total Caster mana: 10–20 fixed plus optional natural mana roll 3–90.')
  }
  if(errors.length)return fail(errors)
  if(!Object.keys(raw).length)return fail(['Enter at least one modeled stat.'])
  const singles=resistanceStats.map(k=>raw[k]||0)
  const enteredTotals=resistanceStats.some(k=>present(input[k]))
  const resChoices=resistanceMode==='separate'||!enteredTotals?[{base:raw.allRes||0,singles}]:
    (present(input.allRes)?[raw.allRes||0]:[0,...range(3,20)]).flatMap(base=>singles.every(v=>v>=base&&naturalValid('coldRes',v-base))?[{base,singles:singles.map(v=>v-base)}]:[])
  if(!resChoices.length)return fail(['Check all four resistance totals and optional known All Res; no valid natural split.'])
  const ar=raw.attackRating||0,mf=raw.magicFind||0
  const arChoices=[0,15,30].flatMap(bonus=>ar>=bonus&&naturalValid('attackRating',ar-bonus)?[{base:ar-bonus,bonus}]:[])
  const mfChoices=[0,...range(5,10)].flatMap(prefix=>mf-prefix===0||(mf-prefix>=5&&mf-prefix<=25)?[{prefix,suffix:mf-prefix}]:[])
  if(!arChoices.length)return fail(['Flat AR does not match the modeled natural +10–20 prefix or light-radius +15/+30 suffix.'])
  if(!mfChoices.length)return fail(['Magic Find must split into a natural +5–10 prefix and/or +5–25 suffix.'])
  const excluded=new Set(['mana','fcr','manaRegen','allRes',...resistanceStats,'attackRating','magicFind'])
  const fixedKnown=Object.keys(raw).filter(k=>!excluded.has(k))
  const basePre=fixedKnown.filter(k=>k==='skillLevels'||k==='damageToMana').length
  const baseSuf=fixedKnown.length-basePre
  const candidates=[]
  for(const res of resChoices)for(const ms of manaSplits)for(const ar of arChoices)for(const mf of mfChoices){
    const prefixes=basePre+Number(ms.random>0)+Number(res.base>0)+res.singles.filter(x=>x>0).length+Number(ar.base>0)+Number(mf.prefix>0)
    const suffixes=baseSuf+Number(randomFcr>0)+Number(ar.bonus>0)+Number(mf.suffix>0)
    if(prefixes>3||suffixes>3||(kind==='caster'&&prefixes+suffixes>4))continue
    candidates.push({prefixes,suffixes,res,mana:ms,ar,mf})
  }
  if(!candidates.length)return fail([kind==='caster'?'No valid split: Caster crafts allow at most 4 random affixes, with at most 3 on each side. Fixed bonuses use no random slots.':'No valid split within 3 prefixes and 3 suffixes. Check the resistance mode and item type.'])
  candidates.sort((a,b)=>a.prefixes+a.suffixes-b.prefixes-b.suffixes||b.res.base-a.res.base||b.mana.fixed-a.mana.fixed||a.ar.bonus-b.ar.bonus)
  const chosen=candidates[0],warnings=[]
  if(candidates.length>1)warnings.push('Multiple legal splits are possible; showing one with the fewest modeled random affixes. The actual item can differ.')
  if(resistanceMode==='totals'&&chosen.res.base&&singles.some(Boolean))warnings.push('Resistance overlap: '+chosen.res.base+' all resistances'+resistanceStats.map((k,i)=>chosen.res.singles[i]?' + '+chosen.res.singles[i]+' '+fieldNames[k]:'').join('')+'.')
  if(chosen.ar.bonus)warnings.push('AR includes '+chosen.ar.bonus+' from a light-radius suffix; confirm on the tooltip.')
  if(mf)warnings.push('MF split: '+chosen.mf.prefix+' prefix + '+chosen.mf.suffix+' suffix.')
  return {ok:true,errors:[],warnings,candidates,chosen,raw,kind,skill,skillEntry,edition,fcr,mana,regen,fixedFcr,randomFcr,minRequiredLevel:Math.min(...candidates.map(c=>amuletRequiredLevel(c,raw,skill,randomFcr,kind==='caster')))}
}

export function formatAmuletPreview(stats,skill,mode){
  const lines=formatRingPreview({...stats,manaRegen:0},mode,20)
  const level=Number(stats.skillLevels)||0
  if(level && skill!=='none'){
    if(skill==='all')lines.unshift('+'+level+' to All Skills')
    else{
      const [cls,tab]=skill.split(':')
      if(cls&&tab)lines.unshift('+'+level+' to '+(tab==='class'?cls+' Skill Levels':tab+' ('+cls+' Only)'))
    }
  }

  if(Number(stats.manaRegen)>0)lines.push('Regenerate Mana '+Number(stats.manaRegen)+'%')
  if(Number(stats.damageToMana)>0)lines.push(Number(stats.damageToMana)+'% Damage Taken Goes to Mana')
  return lines
}

const profiles=[
  {name:'Warlock chaos / demon caster',cls:'Warlock',tabs:['Chaos Skills','Demon Skills'],group:'pala-necro-lock',target:125,sample:105, note:'75/125 FCR are Warlock cast breakpoints. Demon count and several synergies use hard points, not equipment +skills; pure spells do not benefit from ordinary attack rating or hit leech.',alt:'Compare Mara for broader skills and resists, or a 20 FCR craft when other gear provides 105.'},
  {name:'Warlock Eldritch weapon caster',cls:'Warlock',tab:'Eldritch Skills',group:'pala-necro-lock',target:125,sample:115,weaponCast:true,note:'Echoing Strike is a cast-delivered weapon hit: attack rating matters; ordinary leech and on-hit behavior need skill-specific confirmation. 75/125 FCR are cast targets.',alt:'Compare a +2 class skill amulet with relevant weapon and survival rolls; verify exact skill mechanics.'},
  {name:'Hammerdin / caster Paladin',cls:'Paladin',tab:'Combat Skills',group:'pala-necro-lock',target:125,sample:115,
    note:'Combat skills affect Blessed Hammer; class skills also support auras and other Paladin skills. Dexterity helps only if using max block. A 10 FCR amulet can be enough when other gear provides 115.',
    alt:'Mara has +2 All Skills and 20–30 all res; a rare 2/10 can be better only if its FCR or other affixes solve a real need.'},
  {name:'Sorceress (ordinary spell / teleport)',cls:'Sorceress',tabs:['Fire Skills','Lightning Skills','Cold Skills'],group:'sorc-barb',target:105,sample:95,
    note:'FCR, mana, resistances and life can help. Energy Shield especially values mana. For Lightning and Chain Lightning (not Nova), the 117/194 breakpoints are different.',
    alt:'Mara offers +2 All Skills and resistances; a +3 tab magic amulet may win skill damage but is a different quality.'},
  {name:'Wind / elemental Druid',cls:'Druid',tab:'Elemental Skills',group:'druid',target:163,sample:145,
    note:'99 or 163 FCR are common human-cast targets. An 18% craft reaches 163 if the other gear totals 145; a 17% craft does not.',
    alt:'Mara or a lower-FCR +2 amulet can work at 99. Check the entire equipment set.'},
  {name:'Trap / teleport Assassin',cls:'Assassin',tabs:['Traps'],group:'assassin',target:102,sample:85,
    note:'FCR improves teleport and casting, not trap laying (attack speed). Shadow Disciplines supports utility, not trap damage. 17% can reach 102 when the rest totals 85; 65 is another target.',
    alt:'Mara or other skill amulets can win if cast speed is already sufficient.'},
  {name:'Javazon / teleport Amazon',cls:'Amazon',tab:null,group:'amazon',target:99,sample:80,
    note:'Class skills boost lightning javelin skills. Passive & Magic tab alone does not. FCR is for teleport, not throwing; mana leech works only on the physical portion of applicable attacks.',
    alt:'Highlord\'s Wrath for attack speed/deadly strike, or Mara for skills/resists, may be preferable depending on weapon speed and teleport needs.'},
  {name:'Necromancer caster',cls:'Necromancer',tabs:['Poison & Bone Skills','Summoning Skills','Curses'],group:'pala-necro-lock',target:125,sample:105,
    note:'75/125 FCR and skill-tree coverage depend on the build. +2 class covers summons, curses and Bone; a single tab does not.',
    alt:'Mara offers broader skills and resistances. Only actual equipment tells whether 20 FCR is needed.'},
  {name:'Barbarian teleport / warcries',cls:'Barbarian',tab:'Warcries',group:'sorc-barb',target:105,sample:85,
    note:'FCR affects warcries and teleport; physical attacks use their own attack speed rules. Warcries tab can suit a dedicated singer or buff setup.',
    alt:'For physical melee, compare Highlord\'s attack speed and deadly strike; a Warcries amulet serves a different purpose.'}
]
export function assessAmulet(result){
  if(!result?.ok)return []
  const [cls,tab]=result.skill.split(':')
  const s=result.raw
  if(result.skill==='none')return [{
    name:'Utility amulet (no class anchor)',coverage:'none',label:'Build dependent',
    reason:'No class or skill-tree bonus was entered. Other rolls may be useful, but do not establish a specific buyer.',
    relevant:[s.fcr?'FCR':null,s.life?'life':null,s.mana?'mana':null,s.allRes||resistanceStats.some(k=>s[k])?'resistances':null,s.strength?'strength (if needed for gear)':null,s.dexterity?'dexterity (if needed for block/gear)':null].filter(Boolean),
    lessUseful:[],note:'Select the actual class / casting skill below. Attack Rating and hit leech are relevant only to builds and skills that use those mechanics.',
    alt:'Compare Mara for all skills and resistances, or Highlord\'s for weapon attack speed, according to your build.'
  }]
  const selected=profiles.filter(p=>p.cls===cls)
  return selected.sort((a,b)=>Number(b.tab===tab||b.tabs?.includes(tab))-Number(a.tab===tab||a.tabs?.includes(tab))).map(p=>{
    const coverage=result.skill==='none'?'none':tab==='class'?'class':(p.tab===tab||p.tabs?.includes(tab))?'tab':'other'
    const relevant=[s.life?'life':null,s.mana?'mana':null,s.allRes||resistanceStats.some(k=>s[k])?'resistances':null,s.strength?'strength (if needed for gear)':null,s.dexterity?'dexterity (if needed for block/gear)':null].filter(Boolean)
    let reason=coverage==='class'?'Class-wide skill bonus supports this class.':coverage==='tab'?'The selected skill tree can fit this archetype. Its other class skills are not boosted.':coverage==='other'?'Selected skill tree is not the main damage tree for this archetype.': 'No class or skill-tree anchor; this is a contextual utility option.'
    if(result.fcr)reason+=' '+result.fcr+'% FCR matters only if equipment crosses a cast breakpoint.'
    return { ...p, coverage, label:coverage==='other'?'Limited skill match':coverage==='none'?'Possible utility':(s.skillLevels===2&&result.fcr>0?'Promising candidate':'Possible fit'), reason,relevant,exampleTotal:p.sample+result.fcr,exampleReached:p.sample+result.fcr>=p.target, lessUseful: (p.cls!=='Amazon' && p.cls!=='Barbarian' && !p.weaponCast) ? [s.attackRating?'attack rating (ordinary spells do not use it)':null,s.lifeLeech||s.manaLeech?'ordinary hit leech (does not recover from pure spell damage)':null].filter(Boolean):[]}
  }).slice(0,result.skill==='none'?3:cls==='Warlock'&&tab==='class'?2:1)
}

export function amuletBreakpointComparison(group,otherFcr,result){
  if(!result?.ok||otherFcr===''||otherFcr==null||!Number.isInteger(Number(otherFcr))||Number(otherFcr)<0)return null
  const option=breakpointOptions.find(p=>p.value===group)
  if(!option)return null
  const before=Number(otherFcr),after=before+result.fcr
  const threshold=n=>option.thresholds.filter(t=>t<=n).at(-1)
  return {before,after,from:threshold(before),to:threshold(after),crossed:threshold(after)>threshold(before),next:option.thresholds.find(t=>t>after)??null}
}
