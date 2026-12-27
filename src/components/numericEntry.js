// Manual input normalization only. Never changes a retained value merely
// because the selected ruleset / item type / resistance mode changes.
export function normalizeNumericEntry(raw,maximum,previous=''){
 const cap=Number(maximum)
 const usableCap=Number.isFinite(cap)&&cap>=0?Math.floor(cap):Infinity
 const normalize=value=>{
  const text=String(value??'').trim()
  if(!text)return ''
  // A pasted thousands-separated integer is still one number; reject
  // decimals, signs, exponent notation and unrelated text rather than
  // accidentally turning them into a different stat.
  if(!/^\d+$/.test(text)&&!/^\d{1,3}(,\d{3})+$/.test(text))return null
  const amount=Number(text.replaceAll(',',''))
  if(!Number.isFinite(amount)&&usableCap===Infinity)return null
  return String(Math.min(amount,usableCap))
 }
 const result=normalize(raw)
 if(result!==null)return result
 return normalize(previous)??''
}
