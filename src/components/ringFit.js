import { maxValues, prefixStats, suffixStats } from './logic.js'
import { ringRecipes } from './craftedRingLogic.js'

// Local heuristic, not a market model. Weights are our own qualitative choices.
// Source notes are in the research dossier and the accompanying README.
const profiles = [
  {id:'warlock-echo',rotwOnly:true,modes:['pvm','pvp'],name:'Warlock weapon caster',examples:'Echoing Strike (RotW)',weights:{fcr:3,attackRating:3,minDamage:1.5,maxDamage:.5,life:2,mana:1.6,allRes:1.4,strength:.8,dexterity:1,lightningRes:1,fireRes:.8},anchors:['fcr','attackRating'],synergy:[['fcr','attackRating']],reason:'Echoing Strike is a cast with a weapon hit and attack-rating check; casting speed and accuracy can fit together.',condition:'75/125 FCR targets; exact equipment and skill-specific hit/leech behavior matter.',alternative:'Compare a regular caster ring or weapon-focused ring according to actual chance to hit.'},
  {
    id: 'caster', modes: ['pvm','pvp'], name: 'Spell caster', examples: 'Hammerdin, Sorceress, Necromancer',
    weights: { fcr: 3, mana: 2, life: 2, strength: 1, dexterity: 0.25, lifeReplenish: .5, allRes: 2, fireRes: 1, lightningRes: 1.3, coldRes: .7, poisonRes: .6, manaOnKill: 1.2, magicFind: .8, manaRegen: .6 },
    anchors: ['fcr', 'mana', 'life'], synergy: [['fcr','mana'],['fcr','life']],
    reason: 'Casting speed, mana, life and resistances support spell damage and survival.',
    condition: 'FCR only improves casting speed if it crosses a breakpoint.',
    alternative: 'Compare Stone of Jordan or Bul-Kathos if your FCR breakpoint is already met.'
  },
  {
    id: 'block', modes: ['pvm','pvp'], name: 'Max-block caster', examples: 'Shield-based Hammerdin or PvP caster',
    weights: { fcr: 3, dexterity: 3, strength: 2, life: 2.3, mana: 1.2, allRes: 1.7, fireRes: .9, lightningRes: 1, coldRes: .8, poisonRes: .5, lifeReplenish: .5 },
    anchors: ['fcr','dexterity'], synergy: [['fcr','dexterity'],['dexterity','life']],
    reason: 'Dexterity may help reach block; strength and dexterity may free allocated points for vitality.',
    condition: 'Only counts as a vitality saving if those attributes replace points you would otherwise allocate.',
    alternative: 'Compare against a skill ring once block, gear requirements and FCR are satisfied.'
  },
  {
    id: 'es', modes: ['pvm','pvp'], name: 'Energy Shield caster', examples: 'ES Sorceress',
    weights: { fcr: 3, mana: 3, life: 1.5, strength: 1, lifeReplenish: 1, poisonRes: 1.5, allRes: .7, fireRes: .2, coldRes: .2, lightningRes: .2, energy: 1.1, manaOnKill: .5, magicDamageReduced: .5, poisonLengthReduced: 1, manaRegen: .9 },
    anchors: ['fcr','mana'], synergy: [['fcr','mana']],
    reason: 'Mana supports Energy Shield; FCR can help spell and teleport speed.',
    condition: 'Mana and poison/life defenses depend on Energy Shield allocation and gear.',
    alternative: 'Stone of Jordan offers skills and increased maximum mana.'
  },
  {
    id: 'physical', modes: ['pvm'], name: 'Physical attacker', examples: 'Whirlwind/Frenzy Barbarian, Zeal Paladin',
    weights: { attackRating: 3, minDamage: 2, maxDamage: .5, lifeLeech: 2.5, manaLeech: 2.5, strength: 1.2, dexterity: 1.5, life: 2, allRes: 1.6, fireRes: .8, lightningRes: 1, coldRes: .6, poisonRes: .4, manaOnKill: .8, goldFind: .8, magicFind: .5 },
    anchors: ['attackRating','lifeLeech','manaLeech','minDamage'], synergy: [['attackRating','minDamage'],['lifeLeech','manaLeech']],
    reason: 'Accuracy, physical damage and leech can improve weapon-hit sustain.',
    condition: 'Leech needs physical attack damage and drainable targets; it is weaker in Hell.',
    alternative: 'Compare Raven Frost if Cannot Be Frozen or attack rating is missing.'
  },
  {
    id: 'tele', modes: ['pvm'], name: 'Teleport + weapon attack', examples: 'Enigma Javazon/Bowazon, some Barbarians or Kicksins',
    weights: { fcr: 3, manaLeech: 3, lifeLeech: 1.6, attackRating: 1.5, minDamage: .8, maxDamage: .2, mana: 1.5, life: 1.2, allRes: 1.7, lightningRes: 1.5, coldRes: .6, fireRes: .7, poisonRes: .4, strength: 1.1, dexterity: 1.4, manaOnKill: 1.3, magicFind: .5 },
    anchors: ['fcr','manaLeech'], synergy: [['fcr','manaLeech'],['fcr','lifeLeech']],
    reason: 'FCR supports teleport, while physical hits can recover mana or life.',
    condition: 'FCR does not speed weapon attacks or trap laying; leech and attack rating depend on the actual skill.',
    alternative: 'Compare other sources of mana sustain; RotW Manald Heal has FCR unlike legacy Manald Heal.'
  },
  {
    id: 'melee-pvp', modes: ['pvp'], name: 'Melee dueling', examples: 'Physical PvP, depending on duel rules',
    weights: { attackRating: 3, minDamage: 3, maxDamage: .5, life: 2.5, strength: 2, dexterity: 2, lifeReplenish: 1, allRes: .3, coldRes: .3, lightningRes: .3, fireRes: .3, poisonRes: .2 },
    anchors: ['attackRating','minDamage','life'], synergy: [['attackRating','minDamage'],['dexterity','life']],
    reason: 'Accuracy, physical damage, attributes and life may support melee duels.',
    condition: 'Duel rules and hit mechanics vary; ordinary leech is heavily penalized in PvP.',
    alternative: 'Compare your duel setup, including Raven Frost or Angelic jewelry for attack rating.'
  },
  {
    id: 'tele-pvp', craftedOnly:true, modes:['pvp'], name:'Teleporting PvP attacker',
    examples:'Barbarian vs caster or teleporting physical duelist',
    weights:{fcr:3,attackRating:3.4,strength:2.5,dexterity:2.4,life:2.1,minDamage:1.3,maxDamage:.5,lifeReplenish:.7,mana:.7,allRes:.6},
    anchors:['fcr','attackRating','strength','dexterity'],synergy:[['fcr','attackRating'],['strength','dexterity']],
    reason:'FCR, accuracy and high combined attributes can fit a teleport-dependent attacker. High total attributes can save gear or vitality points.',
    condition:'Specific buyers may require high attack rating and exact FCR, strength and dexterity thresholds. Ordinary PvP leech is heavily penalized.',
    alternative:'Compare Raven Frost or Angelic jewelry; a ring with one low key stat may not satisfy a niche buyer.'
  }
]

const labels = {
  fcr: 'FCR', mana: 'mana', life: 'life', lifeLeech: 'life leech', manaLeech: 'mana leech', attackRating: 'attack rating',
  minDamage: 'minimum damage', maxDamage: 'maximum damage', strength: 'strength', dexterity: 'dexterity',
  lifeReplenish: 'life replenish', allRes: 'all resistances', fireRes: 'fire resistance', coldRes: 'cold resistance',
  lightningRes: 'lightning resistance', poisonRes: 'poison resistance', manaOnKill: 'mana after each kill', magicFind: 'magic find', energy: 'energy', goldFind: 'gold find', physicalDamageReduced: 'physical damage reduction', magicDamageReduced: 'magic damage reduction', poisonLengthReduced: 'poison duration reduction', manaRegen:'mana regeneration'
}

export const breakpointOptions = [
  { title: 'Sorceress / Barbarian (standard)', value: 'sorc-barb', thresholds: [0,9,20,37,63,105,200] },
  { title: 'Sorceress Lightning / Chain Lightning', value: 'lightning', thresholds: [0,7,15,23,35,52,78,117,194] },
  { title: 'Paladin / Necromancer / Warlock', value: 'pala-necro-lock', thresholds: [0,9,18,30,48,75,125] },
  { title: 'Amazon', value: 'amazon', thresholds: [0,7,14,22,32,48,68,99,152] },
  { title: 'Assassin', value: 'assassin', thresholds: [0,8,16,27,42,65,102,174] },
  { title: 'Druid (human)', value: 'druid', thresholds: [0,4,10,19,30,46,68,99,163] },
]

export function breakpointComparison(group, existing, ringFcr) {
  const option = breakpointOptions.find((p) => p.value === group)
  if (!option || existing === '' || existing == null || !Number.isInteger(Number(existing)) || Number(existing) < 0) return null
  const before = Number(existing)
  const added = Number(ringFcr) || 0
  if (added !== 0 && added !== 10) return null
  const after = before + added
  const current = (v) => option.thresholds.filter((t) => t <= v).at(-1)
  const from = current(before), to = current(after)
  return { before, after, from, to, crossed: to > from, next: option.thresholds.find((t) => t > after) ?? null }
}

function normalized(stats, stat, kind='rare') {
  const n = stat === 'attackRating' ? (Number(stats.attackRating)||0)+(Number(stats.attackRatingBonus)||0) : Number(stats[stat])
  const cap = maxValues[stat] || (stat==='manaRegen' ? 10 : 0)
  const extra=stat!=='manaRegen' ? (ringRecipes[kind]?.fixed[stat]?.[1]||0) : 0
  const limit=cap ? (cap+extra)/cap : 0
  return Number.isFinite(n) && n > 0 ? Math.min(n / cap, limit) : 0
}

export function assessRing(stats, mode = 'any', kind='rare',edition='rotw') {
  const active = Object.keys(labels).filter((s) => normalized(stats,s,kind) > 0)
  if (!active.length) return []
  const results = profiles.filter(profile=>(!profile.rotwOnly||edition==='rotw')&&(!profile.craftedOnly||kind!=='rare')&&(mode === 'any' || profile.modes.includes(mode))).map((profile) => {
    const weighted = active.filter((s) => (profile.weights[s] ?? 0) >= .5)
      .map((s) => ({ stat: s, value: normalized(stats,s,kind) * profile.weights[s] }))
      .sort((a,b) => b.value - a.value)
    const anchors = profile.anchors.filter((s) => normalized(stats,s,kind) >= .33)
    const synergy = Math.min(1.5, profile.synergy.reduce((acc,[a,b]) => acc + .75 * Math.min(normalized(stats,a,kind),normalized(stats,b,kind)),0))
    const lessUseful = active.filter((s) => (profile.weights[s] ?? 0) < .5).map((s) => labels[s])
    // Raw magnitude is not shown; anchors and coherence matter more than minor stats.
    // Normalize by each profile's best legal 3-prefix/3-suffix allocation,
    // avoiding bias toward profiles with simply more or larger weights.
    const ideal = (keys,mfShare) => keys.map(k=>(profile.weights[k]||0)*(k==='magicFind'?mfShare:1)).sort((a,b)=>b-a).slice(0,3).reduce((sum,v)=>sum+v,0)
    const ceiling = ideal([...prefixStats,'manaOnKill','magicFind'],.4) + ideal([...suffixStats,'energy','goldFind','magicFind','physicalDamageReduced','magicDamageReduced','poisonLengthReduced'],.6) + 1.5
    const coherent = weighted.length / active.length
    const has = k=>normalized(stats,k,kind)>=.33
    const applies = profile.id==='warlock-echo' ? has('fcr')&&has('attackRating')
      : profile.id==='tele-pvp' ? has('fcr')&&has('attackRating')
      : profile.id==='tele' ? has('fcr') && (has('manaLeech') || has('lifeLeech') || has('attackRating'))
      : profile.id==='block' ? has('dexterity') && (has('fcr') || has('life'))
      : profile.id==='es' ? has('mana') && (has('fcr') || has('energy') || has('lifeReplenish'))
      : profile.id==='melee-pvp' ? has('attackRating') || has('minDamage')
      : profile.id==='physical' ? has('attackRating') || has('lifeLeech') || has('manaLeech') || has('minDamage')
      : has('fcr') || has('mana') || has('life')
    const score = ((weighted.reduce((acc,s)=>acc+s.value,0)+synergy)/ceiling) * (applies ? 1 : .35) * (.7+.3*coherent)
    return {
      id: profile.id, name: profile.name, examples: profile.examples,
      score, quality: score >= .52 && anchors.length >= 2 && applies ? 'Strong candidate' : score >= .25 && applies ? 'Possible use' : 'Limited fit',
      useful: weighted.slice(0,4).map((s) => labels[s.stat]), lessUseful,
      reason: profile.reason, condition: profile.condition, alternative: profile.alternative
    }
  })
  return results.sort((a,b) => b.score-a.score).slice(0,3)
}
