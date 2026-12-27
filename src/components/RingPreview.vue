<template>
  <section class="preview-shell" :aria-label="itemKind === 'amulet' ? 'Live amulet preview' : 'Live ring preview'" :data-testid="itemKind + '-preview'">
    <div class="preview-top"><span>Live item preview</span><span class="preview-status">UNVERIFIED</span></div>
    <div class="item-tooltip" :class="{crafted: itemKind === 'amulet' ? amuletKind === 'caster' : ringKind !== 'rare'}">
      <h3>{{ itemKind === 'amulet' ? (amuletKind === 'caster' ? 'Crafted Amulet' : 'Rare Amulet') : (ringKind === 'blood' ? 'Blood Ring' : ringKind === 'caster' ? 'Caster Ring' : 'Rare Ring') }}</h3>
      <p class="item-type">{{ itemKind === 'amulet' ? 'Amulet' : 'Ring' }}</p>
      <p v-if="hasInput && validation.ok && validation.minRequiredLevel > 0" class="item-level" data-testid="preview-required-level" title="Lower bound from entered modeled affixes; other affixes or actual item level may raise it.">Required Level: ≥ {{ validation.minRequiredLevel }}</p>
      <div v-if="lines.length" class="item-affixes">
        <p v-for="(line,index) in lines" :key="index" data-testid="preview-affix">{{ line }}</p>
      </div>
      <p v-else class="preview-empty">Enter stats to see your {{ itemKind }}.</p>
    </div>
    <p v-if="hasInput && validation.ok && validation.minRequiredLevel>=90" class="preview-note buyer-note" data-testid="high-level-warning">Level 90+ limits who can equip this item. Roll quality is unchanged.</p>
    <div class="preview-note" v-if="hasInput && !validation.ok">
      <span class="preview-warning" data-testid="preview-warning">Check values before scoring.</span>
      One or more entered values do not match the selected modeled item rules.
    </div>
    <p v-else class="preview-note">Only entered stats. Required level is a modeled lower bound, not a verified item.</p>
  </section>
</template>
<script setup>
import { computed } from 'vue'
import { formatRingPreview } from './ringPreview.js'
import { evaluateRing } from './craftedRingLogic.js'
import { evaluateAmulet, formatAmuletPreview } from './amuletLogic.js'
const props=defineProps({
  stats:{type:Object,default:()=>({})},
  resistanceMode:{type:String,default:'separate'},
  edition:{type:String,default:'rotw'}, itemKind:{type:String,default:'ring'}, amuletKind:{type:String,default:'rare'}, ringKind:{type:String,default:'rare'}, skill:{type:String,default:'none'}
})
const lines=computed(()=>props.itemKind === 'amulet' ? formatAmuletPreview(props.stats,props.skill,props.resistanceMode) : formatRingPreview(props.stats,props.resistanceMode))
const hasInput=computed(()=>Object.values(props.stats).some(v=>v!==null && v!=='' && Number(v)!==0))
const validation=computed(()=>props.itemKind === 'amulet' ? evaluateAmulet(props.stats,{kind:props.amuletKind,skill:props.skill,resistanceMode:props.resistanceMode,edition:props.edition}) : evaluateRing(props.stats,{kind:props.ringKind,resistanceMode:props.resistanceMode,edition:props.edition}))
</script>
<style scoped>
/* Cinzel is an unmodified SIL OFL font, bundled locally; see public/fonts/cinzel/OFL.txt. */
@font-face {
  font-family: 'Cinzel';
  src: url('/fonts/cinzel/Cinzel-Variable.ttf') format('truetype');
  font-weight: 400 900;
  font-style: normal;
  font-display: swap;
}
.preview-shell { width:100%; max-width:350px; margin:0 auto 14px; text-align:center; min-width:0; }
.preview-top { display:flex; align-items:center; justify-content:space-between; gap:6px; color:#d8c7a8; font-size:.75rem; font-weight:600; padding:4px 7px; margin-bottom:4px; background:rgba(13,12,10,.94); }
.preview-status { font-size:.59rem; letter-spacing:.1em; color:#a99c86; }
.item-tooltip {
  width:100%; color:#e9e4d7; background:#080808; border:1px solid #615644;
  padding:13px 12px 14px; box-shadow:0 2px 10px rgba(0,0,0,.65);
  font-family:'Cinzel',Georgia,'Times New Roman',serif; text-align:center;
  font-weight:600; line-height:1.24;
}
.item-tooltip h3 { color:#ffff74; font-family:inherit; font-size:1.16rem; line-height:1.2; font-weight:700; letter-spacing:.015em; margin:0; text-shadow:0 1px 2px #000; }
.item-type { color:#ffff74; font-size:1rem; margin:2px 0 0; }
.item-level { color:#e9e4d7; font-size:.83rem; margin:5px 0 0; }
.item-affixes { margin-top:8px; color:#919dff; font-size:.87rem; line-height:1.42; word-break:normal; overflow-wrap:anywhere; font-weight:600; text-shadow:0 1px 1px #000; }
.item-affixes p { margin:0; }
.preview-empty { font-family:system-ui,sans-serif; font-weight:400; font-size:.78rem; color:#9b958c; margin:11px 0 1px; }
.preview-note { font-size:.68rem; color:#ccc1ad; line-height:1.4; background:rgba(15,13,10,.92); margin:5px 0 0; padding:4px 6px; }
.buyer-note { color:#efd19c; }
.preview-warning { color:#ffcc80; font-weight:700; }
@media(max-width:600px){ .preview-shell{max-width:100%;} .item-affixes{font-size:.86rem;} }
.item-tooltip.crafted h3,.item-tooltip.crafted .item-type { color:#dc9348; }
</style>
