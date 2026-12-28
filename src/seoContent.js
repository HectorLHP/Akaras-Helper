// Shared by the browser UI and the static build: no crawler-only text.
export const siteOrigin = 'https://akaras-helper.web.app'
const suffix = " | Akara's Helper"
const link = (href, label) => ({href,label})
export const seoPages = {
  '/': {
    title: 'Diablo 2 Resurrected Ring & Amulet Calculators'+suffix,
    heading: "Akara's Helper – Diablo II Resurrected jewelry calculators",
    description: 'Free Diablo 2 Resurrected rare ring, crafted Blood and Caster ring, and rare or crafted Caster amulet calculators. Check affix quality, build fit and FCR breakpoints.',
    summary: ['Evaluate rare and crafted jewelry in Diablo II: Resurrected (D2R), including Reign of the Warlock. Check modeled rolls and build fit, not just independent stat points. The tools do not quote live trade prices.'],
    links: [link('/rings','Rare and crafted ring calculator'),link('/amulets','Rare and Caster amulet calculator'),link('/guides/crafted-rings','Blood and Caster ring guide')]
  },
  '/rings': {
    title: 'D2R Rare Ring & Crafted Ring Value Calculator'+suffix,
    heading: 'Diablo 2 Resurrected ring value calculator',
    description: 'Check rare, Blood and Caster rings in D2R. Compare modeled affix rolls, Faster Cast Rate, attack rating, resistances, leech, life and build fit. No login required.',
    summary: ['Choose Rare, Blood or Caster, then enter the stats printed on your ring. The rare-ring points gauge measures modeled roll quality; complementary stats and a buyer’s build matter more than points alone. Crafted rings separate fixed recipe bonuses from random affixes. This is not a live price checker or a guarantee of sale value.'],
    links: [link('/guides/crafted-rings','How to evaluate Blood and Caster rings'),link('/amulets','Amulet calculator'),link('/','All calculators')]
  },
  '/amulets': {
    title: 'D2R Rare Amulet & Crafted Caster Amulet Calculator'+suffix,
    heading: 'Diablo 2 Resurrected amulet calculator',
    description: 'Evaluate rare and crafted Caster amulets in D2R, including skill bonuses, Faster Cast Rate, life, mana and resistances. Check potential build fit and FCR breakpoints.',
    summary: ['Check rare or crafted Caster amulet rolls, including class and skill-tree bonuses. Compare Faster Cast Rate with the rest of a build’s gear: an amulet is more useful when it crosses the relevant breakpoint. The calculator models selected affixes and build fit, not a live market price.'],
    links: [link('/rings','Rare and crafted ring calculator'),link('/guides/crafted-rings','Crafted ring guide'),link('/','All calculators')]
  },
  '/guides/crafted-rings': {
    title: 'D2R Crafted Blood & Caster Rings: Rolls and Build Fit'+suffix,
    heading: 'How to evaluate crafted Blood and Caster rings in D2R',
    description: 'A practical Diablo 2 Resurrected crafted ring guide: fixed recipe bonuses, random affixes, FCR breakpoints, attack rating and life leech. Use the free ring calculator.',
    summary: ['Crafted rings can combine recipe bonuses with random affixes. A strong crafted ring is not simply a six-point rare ring: consider which stats work together for a real buyer.'],
    sections: [
      {heading:'Blood rings',text:'A Blood craft includes fixed +1–5 Strength, +10–20 Life and 1–3% Life Leech. Attack rating, Strength or Dexterity, life and resistances can make a melee ring attractive when they fill actual needs. Leech matters primarily for eligible physical attack damage, not spell casting.'},
      {heading:'Caster rings',text:'A Caster craft includes fixed +1–5 Energy, +10–20 Mana and 4–10% Mana Regeneration. Faster Cast Rate is not a guaranteed recipe bonus. A caster already at the same FCR breakpoint may prefer mana, life, useful attributes or resistances over another redundant roll.'},
      {heading:'A ring is more than its point score',text:'Enter the displayed totals in the calculator and select the crafted type. It separates the fixed recipe bonuses from eligible random affixes and lists possible build fits. Compare the resulting stat combination with actual buyer requirements or comparable listings; no rune or forum-gold price is guaranteed.'}
    ],
    links: [link('/rings?kind=blood','Open Blood ring calculator'),link('/rings?kind=caster','Open Caster ring calculator'),link('/amulets','Amulet calculator'),link('/','All calculators')]
  },
}
const utilityTitles = {
  '/login':'Sign in', '/register':'Register', '/reset-password':'Reset password',
  '/privacy-policy':'Privacy policy', '/terms-and-conditions':'Terms of service'
}
export const utilityPaths = Object.keys(utilityTitles)
export const canonicalPath = path => path === '/home' ? '/' : path
export const pageMeta = path => {
  const canonical = canonicalPath(path)
  if(seoPages[canonical])return {...seoPages[canonical],canonical:siteOrigin+canonical,indexable:true}
  return {title:(utilityTitles[canonical]||'Page not found')+suffix, heading:utilityTitles[canonical]||'Page not found',
    description:"Akara's Helper is an independent Diablo II fan project.",canonical:utilityTitles[canonical]?siteOrigin+canonical:null,indexable:false}
}
export function setDocumentMeta(path,doc=document) {
  const meta=pageMeta(path)
  doc.title=meta.title
  const set=(selector,tag,attrs)=>{
    let el=doc.head.querySelector(selector)
    if(!el){el=doc.createElement(tag);doc.head.appendChild(el)}
    Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v))
  }
  set('meta[name="description"]','meta',{name:'description',content:meta.description})
  set('meta[name="robots"]','meta',{name:'robots',content:meta.indexable?'index, follow':'noindex, follow'})
  if(meta.canonical)set('link[rel="canonical"]','link',{rel:'canonical',href:meta.canonical})
  else doc.head.querySelector('link[rel="canonical"]')?.remove()
}
