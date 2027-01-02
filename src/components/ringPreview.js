// Visual formatting of the entered values only. No item names, unknown stats,
// required levels, defense, or values are generated here.
import { resistanceStats, hasEnteredValue } from './logic.js'
const val = (stats,key) => {
  const n=Number(stats[key])
  return Number.isFinite(n) && n!==0 ? n : 0
}
const signed = n => n>0 ? '+'+n : String(n)
export function formatRingPreview(stats, resistanceMode='separate', allResCap=11) {
  const lines=[]
  const n=k=>val(stats,k)
  const add=(key,format)=>{if(n(key)) lines.push(format(n(key)))}
  add('fcr',v=>signed(v)+'% Faster Cast Rate')
  const min=n('minDamage'), max=n('maxDamage')
  if (min>0 && max>min) lines.push('Adds '+min+'-'+max+' Damage')
  else {
    add('minDamage',v=>signed(v)+' to Minimum Damage')
    add('maxDamage',v=>signed(v)+' to Maximum Damage')
  }
  add('attackRating',v=>signed(v)+' to Attack Rating')
  add('manaLeech',v=>v+'% Mana Stolen per Hit')
  add('lifeLeech',v=>v+'% Life Stolen per Hit')
  add('strength',v=>signed(v)+' to Strength')
  add('dexterity',v=>signed(v)+' to Dexterity')
  add('energy',v=>signed(v)+' to Energy')
  add('life',v=>signed(v)+' to Life')
  add('mana',v=>signed(v)+' to Mana')
  add('manaRegen',v=>'Regenerate Mana '+v+'%')
  add('lifeReplenish',v=>'Replenish Life '+signed(v))
  const all=n('allRes'), singles=resistanceStats.map(n)
  const onlyAll=!resistanceStats.some(key=>hasEnteredValue(stats[key]))
  const totals = resistanceMode==='separate' || onlyAll ? singles.map(x=>x+all) : singles
  // The game abbreviates the four equal natural all-res bonuses, and displays
  // effective individual totals when one element differs. Keep impossible
  // equal totals as entered instead of making a fabricated all-res affix.
  if(totals[0]>=3 && totals[0]<=allResCap && totals.every(x=>x===totals[0])) {
    lines.push('All Resistances '+signed(totals[0]))
  } else {
    const names=['Cold Resist','Fire Resist','Lightning Resist','Poison Resist']
    totals.forEach((v,i)=>{if(v) lines.push(names[i]+' '+signed(v)+'%')})
  }
  add('physicalDamageReduced',v=>'Damage Reduced by '+v)
  add('magicDamageReduced',v=>'Magic Damage Reduced by '+v)
  add('poisonLengthReduced',v=>'Poison Length Reduced by '+v+'%')
  add('manaOnKill',v=>signed(v)+' to Mana after each Kill')
  add('goldFind',v=>v+'% Extra Gold from Monsters')
  add('magicFind',v=>v+'% Better Chance of Getting Magic Items')
  add('lethargyCharges',()=> 'Sigil: Lethargy (Charges; count not entered)')
  return lines
}
