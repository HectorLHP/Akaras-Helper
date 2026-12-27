<template>
  <v-app class="amulet-app">
    <v-container fluid class="amulet-container">
      <header class="amulet-header">
        <div><p class="eyebrow">Akara's Helper · Jewelry</p><h1>Amulet calculator</h1><p>Check the rolls, then see which build might want it.</p></div>
        <v-btn variant="outlined" color="primary" @click="$router.push('/rings')">Ring calculator</v-btn>
      </header>
      <div class="amulet-options">
        <v-select :menu-props="{contentClass:'jewelry-field-menu'}" v-model="edition" :items="editionOptions" item-title="title" item-value="value" label="Ruleset" variant="solo" hide-details density="comfortable" />
        <v-select :menu-props="{contentClass:'jewelry-field-menu'}" v-model="kind" :items="kindOptions" item-title="title" item-value="value" label="Amulet type" variant="solo" hide-details density="comfortable" />
        <v-select :menu-props="{contentClass:'jewelry-field-menu'}" v-model="resistanceMode" :items="resistanceOptions" item-title="title" item-value="value" label="Resistance entry" variant="solo" hide-details density="comfortable" />
      </div>
      <div class="amulet-grid">
        <section class="input-panel" aria-label="Amulet stats">
          <h2>1. Enter item stats</h2>
          <v-select :menu-props="{contentClass:'jewelry-field-menu'}" v-model="skill" :items="availableSkills" :disabled="!capacity.canEdit('skillBonus')" item-title="title" item-value="value" label="Skill bonus" variant="solo" density="compact" hide-details />
          <CappedNumberField label="Skill levels" v-model="stats.skillLevels" :disabled="!capacity.canEdit('skillLevels')" :title="capacity.reason('skillLevels')" min="0" max="2" placeholder="+1 or +2" variant="solo" density="compact" hide-details />
          <p class="sub-note">Class skill levels cover that class; a tab covers its tree. +All Skills is different and does not naturally roll here.</p>
          <p class="sub-note craft-hint" v-if="kind==='caster'">Enter the totals printed in-game: FCR 5–10 or 15–20, mana including the fixed +10–20, and regeneration 4–10%. We separate fixed bonuses from random affixes.</p>
          <div class="field-grid">
            <CappedNumberField v-for="key in mainFields" :key="key" :label="fieldNames[key]" v-model="stats[key]" :disabled="!capacity.canEdit(key)" :title="capacity.reason(key)" min="0" :max="maxFor(key)" :placeholder="capacity.canEdit(key)?'Max: '+maxFor(key):'No slot'" variant="solo" density="compact" hide-details />
            <CappedNumberField v-if="kind==='caster'||(stats.manaRegen!=null&&stats.manaRegen!=='')" label="Mana Regeneration" v-model="stats.manaRegen" min="4" :max="kind==='caster'?10:0" variant="solo" density="compact" hide-details />
          </div>
          <p v-if="kind==='rare'&&stats.manaRegen" class="sub-note craft-hint">Mana regeneration is retained from Caster. Clear it or switch back.</p>
          <p v-if="edition==='lod'&&skill.startsWith('Warlock:')" class="sub-note craft-hint">Warlock skills require RotW. Choose another skill or switch back.</p>
          <details class="extra"><summary>More situational stats</summary>
            <div class="field-grid">
              <CappedNumberField v-for="key in extraFields" :key="key" :label="fieldNames[key]" v-model="stats[key]" :disabled="!capacity.canEdit(key)" :title="capacity.reason(key)" min="0" :max="maxFor(key)" :placeholder="capacity.canEdit(key)?'Max: '+maxFor(key):'No slot'" variant="solo" density="compact" hide-details />
            </div>
          </details>
        </section>
        <section class="preview-column">
          <RingPreview :stats="stats" item-kind="amulet" :amulet-kind="kind" :edition="edition" :skill="skill" :resistance-mode="resistanceMode" />
          <div class="actions">
            <v-btn color="primary" @click="calculate">Calculate amulet</v-btn>
            <v-btn variant="outlined" color="secondary" @click="reset">Reset inputs</v-btn>
          </div>
          <div v-if="result" class="audit" aria-live="polite" data-testid="amulet-audit">
            <template v-if="result.ok">
              <h3>Known rolls</h3>
              <p>{{ result.chosen.prefixes }}/3 random prefixes · {{ result.chosen.suffixes }}/3 random suffixes</p>
              <p v-if="kind==='caster'"><strong>{{ result.chosen.prefixes + result.chosen.suffixes }}/4</strong> modeled random affixes. Fixed FCR {{ result.fixedFcr }}% + {{ result.randomFcr }}% random; fixed mana {{ result.chosen.mana.fixed }} + {{ result.chosen.mana.random }} random; fixed regen {{ result.regen }}%.</p>
              <p><strong>FCR:</strong> {{ result.fcr }}% / {{ kind==='caster'?20:10 }}%</p>
              <p><strong>Skill bonus:</strong> {{ result.raw.skillLevels ? '+'+result.raw.skillLevels+' / +2' : 'None entered' }}</p>
              <p v-for="warning in result.warnings" :key="warning" class="gold">{{ warning }}</p>
              <p class="sub-note">Only modeled stats entered here. Missing affixes, item level, and required level are not certified. No currency estimate.</p>
            </template>
            <template v-else><h3 class="gold">Check inputs</h3><p v-for="error in result.errors" :key="error">{{ error }}</p></template>
          </div>
        </section>
        <section class="fit-panel" aria-label="Amulet build fit" aria-live="polite">
          <p class="eyebrow">Beyond the rolls</p><h2>2. Who might use it?</h2>
          <p v-if="!fits.length">Calculate a valid item to see likely builds, the cast-speed target, and alternatives.</p>
          <template v-else>
            <article v-for="fit in fits" :key="fit.name" class="fit-card">
              <header><h3>{{ fit.name }}</h3><span>{{ fit.label }}</span></header>
              <p>{{ fit.reason }}</p>
              <p v-if="fit.relevant.length"><strong>Supporting rolls:</strong> {{ fit.relevant.join(', ') }}.</p>
              <p v-if="fit.lessUseful.length"><strong>Less useful:</strong> {{ fit.lessUseful.join(', ') }}.</p>
              <p class="gold">{{ fit.note }}</p>
              <p v-if="fit.target"><strong>Illustrative setup:</strong> {{ fit.sample }}% other gear + {{ result.fcr }}% amulet = {{ fit.exampleTotal }}%. {{ fit.exampleReached?'Reaches':'Does not reach' }} {{ fit.target }}%.</p>
              <p>{{ fit.alt }}</p>
            </article>
            <details open class="breakpoint">
              <summary>Check your actual FCR</summary>
              <p class="sub-note">Enter total FCR without the amulet being replaced. Cast speed changes only at a breakpoint; it is not attack speed.</p>
              <v-select :menu-props="{contentClass:'jewelry-field-menu'}" v-model="group" :items="castOptions" item-title="title" item-value="value" label="Class / casting skill" variant="outlined" density="compact" theme="dark" hide-details />
              <v-text-field label="FCR without this amulet (%)" v-model="otherFcr" type="number" min="0" variant="outlined" density="compact" theme="dark" hide-details />
              <p v-if="comparison" class="gold" data-testid="amulet-breakpoint">{{ comparison.before }}% → {{ comparison.after }}% FCR. {{ comparison.crossed?'Crosses the '+comparison.to+'% breakpoint.':'No casting-speed breakpoint crossed.' }} <template v-if="comparison.next!==null">Next: {{ comparison.next }}%.</template></p>
            </details>
          </template>
          <details class="extra sources"><summary>Rules &amp; sources</summary>
            <p>Model: selected natural jewelry affixes, not a complete legal-item validator or trade-price model. Build examples are conditional.</p>
            <a href="https://d2r.org/data/affixes" target="_blank" rel="noopener noreferrer">RotW 3.4 affix table</a>
            <a href="https://planetdiablo.eu/d2dbnext/wissen/affix_chances_rare.php?ilvl=99&amp;item=Amulet&amp;lang=en&amp;mlvl=0&amp;patch=d2r&amp;qlvl=1&amp;type=amul&amp;version=lod" target="_blank" rel="noopener noreferrer">LoD rare amulet affix table</a>
            <a href="https://classic.battle.net/diablo2exp/items/crafted/caster.shtml" target="_blank" rel="noopener noreferrer">Caster recipe</a>
            <a href="https://classic.battle.net/diablo2exp/items/crafteditems.shtml" target="_blank" rel="noopener noreferrer">Crafted affix rules</a>
            <a href="https://www.theamazonbasin.com/wiki/index.php/Class" target="_blank" rel="noopener noreferrer">Cast breakpoints</a>
          </details>
        </section>
      </div>
    </v-container>
  </v-app>
</template>
<script setup>
import { reactive, ref, computed, watch } from 'vue'
import RingPreview from './RingPreview.vue'
import CappedNumberField from './CappedNumberField.vue'
import {affixCapacity} from './affixCapacity.js'
import { skillOptions, rotwSkillOptions, fieldNames, rareCaps, mainFields, extraFields, amuletDisplayMax, evaluateAmulet, assessAmulet, amuletBreakpointComparison } from './amuletLogic.js'
import { breakpointOptions } from './ringFit.js'
const edition=ref('rotw')
const editionOptions=[{title:'Reign of Warlock (3.4)',value:'rotw'},{title:'D2R Lord of Destruction',value:'lod'}]

const kind=ref('rare'), resistanceMode=ref('separate'), skill=ref('none')
const availableSkills=computed(()=>edition.value==='rotw'?rotwSkillOptions:skill.value.startsWith('Warlock:')?[...skillOptions,{title:'Current Warlock bonus (RotW only)',value:skill.value}]:skillOptions)
const stats=reactive(Object.fromEntries(Object.keys(rareCaps).map(k=>[k,null])))
const result=ref(null), group=ref(null), otherFcr=ref('')
const kindOptions=[{title:'Rare amulet',value:'rare'},{title:'Crafted Caster amulet',value:'caster'}]
const resistanceOptions=[{title:'All Res + separate bonuses',value:'separate'},{title:'Four displayed resistance totals',value:'totals'}]
const castOptions=computed(()=>breakpointOptions.map(p=>edition.value==='lod'&&p.value==='pala-necro-lock'?{...p,title:'Paladin / Necromancer'}:p))
const fits=computed(()=>assessAmulet(result.value))
const comparison=computed(()=>amuletBreakpointComparison(group.value,otherFcr.value,result.value))
const maxFor=k=>amuletDisplayMax(k,kind.value,resistanceMode.value)
const capacity=computed(()=>affixCapacity(stats,{item:'amulet',kind:kind.value,resistanceMode:resistanceMode.value,edition:edition.value,skill:skill.value}))
function invalidate(){result.value=null}
watch(stats,invalidate,{deep:true})
watch([kind,resistanceMode,skill,edition],invalidate)
watch(edition,()=>{group.value=null})
function calculate(){
  result.value=evaluateAmulet(stats,{kind:kind.value,resistanceMode:resistanceMode.value,skill:skill.value,edition:edition.value})
  if(result.value.ok)group.value=fits.value[0]?.group||null
}
function reset(){
  for(const key of Object.keys(stats))stats[key]=null
  skill.value='none'; group.value=null; otherFcr.value=''; invalidate()
}
</script>
<style scoped>
/* Keep disabled field labels legible and visibly distinct over the art. */
:deep(.v-input--disabled .v-field){opacity:1!important;background:#39352e!important;color:#bcb09b!important;}
:deep(.v-input--disabled .v-field .v-label){opacity:1!important;color:#bcb09b!important;}
:deep(.v-input--disabled .v-field input){color:#bcb09b!important;}

.amulet-app { background:linear-gradient(135deg,rgba(16,13,10,.83),rgba(20,18,15,.86)),url('/images/background2.png') center/cover; min-height:100vh; padding:90px 22px 95px; color:#ece7dd; }
.amulet-container { max-width:1450px;margin:auto; }
.amulet-header { display:flex;justify-content:space-between;align-items:center; gap:15px; margin-bottom:20px; }
.amulet-header h1 {font-size:1.9rem;color:#f2ddac;line-height:1.25;}
.amulet-header p {font-size:.9rem;}
.eyebrow { color:#e3c483; font-size:.72rem!important; text-transform:uppercase; letter-spacing:.11em; font-weight:700; margin-bottom:5px;}
.amulet-options {display:grid;grid-template-columns:repeat(3,minmax(0,340px)); gap:12px;}
.amulet-grid {margin-top:16px;display:grid;grid-template-columns:minmax(315px,1fr) minmax(290px,.85fr) minmax(320px,1.1fr);gap:16px;align-items:start;}
.input-panel,.fit-panel,.audit { background:rgba(24,22,19,.97); border:1px solid #655437; border-radius:10px; padding:15px; min-width:0; }
.input-panel h2,.fit-panel h2 {font-size:1.22rem;color:#f1e4cc;margin:0 0 12px;}
.input-panel :deep(.v-input) {margin-bottom:8px;}
.field-grid {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 9px;}
.sub-note {font-size:.78rem;color:#c3b79f;line-height:1.45;margin:8px 0;}
.craft-hint {padding:8px;background:#332b20;border-radius:5px;}
.extra,.breakpoint {border-top:1px solid #574b36;margin-top:12px;padding-top:10px;}
.extra summary,.breakpoint summary{color:#e3c483;font-weight:600;cursor:pointer;margin-bottom:8px;}
.preview-column {min-width:0;}
.actions {display:grid;gap:8px;margin:12px auto;max-width:300px;}.actions :deep(.v-btn){min-height:42px;}
.audit p,.fit-panel p {font-size:.88rem;line-height:1.45;margin:7px 0;}
.audit h3,.fit-panel h3{font-size:1rem;}
.gold {color:#efd091;}
.fit-card {background:#26231f;border:1px solid #473d2f;border-radius:7px;padding:12px;margin-top:12px;}
.fit-card header {display:flex; flex-wrap:wrap; gap:7px; align-items:center; justify-content:space-between;}
.fit-card header span {background:#514329;color:#ffe1a1;border-radius:15px;padding:3px 8px;font-size:.72rem;}
.breakpoint :deep(.v-input){margin:9px 0;}
.sources a {display:block;color:#e3c483;font-size:.78rem;margin-top:4px;}
@media(max-width:1149px){.amulet-grid {grid-template-columns:1fr 1fr}.fit-panel {grid-column:1/-1;}}
@media(max-width:640px){.amulet-app{padding:80px 12px 90px}.amulet-header{align-items:start;flex-direction:column;}.amulet-options,.amulet-grid{grid-template-columns:1fr;}.fit-panel{grid-column:auto;}.input-panel,.fit-panel,.audit{padding:12px;}}

/* Warm, readable controls that leave the artwork visible around them. */
:deep(.v-field) {
  background:rgba(27,24,20,.94)!important;
  color:#f2e4c8!important;
  border:1px solid #76613d!important;
  border-radius:6px;
  box-shadow:0 2px 6px #0005!important;
}
:deep(.v-field__overlay) { opacity:0!important; }
:deep(.v-field .v-label) { color:#dfc99c!important; opacity:1!important; }
:deep(.v-field__input), :deep(.v-field input), :deep(.v-select__selection-text) { color:#f5e9d2!important; }
:deep(.v-field input::placeholder) { color:#b9aa90!important; opacity:1; }
:deep(.v-field .v-icon) { color:#c9b37e!important; }
:deep(.v-field--focused) { border-color:#e3c483!important; box-shadow:0 0 0 2px #c2a36045!important; }
:deep(.v-field--error) { border-color:#e19b85!important; }
:deep(.v-input--disabled .v-field) { background:#38332b!important; border-color:#5b5141!important; color:#b6ac9a!important; opacity:1!important; }
:deep(.v-input--disabled .v-field input), :deep(.v-input--disabled .v-field .v-label) { color:#b6ac9a!important; opacity:1!important; }
:global(.jewelry-field-menu .v-list) { background:#262119!important; color:#f2e4c8!important; border:1px solid #76613d; }
:global(.jewelry-field-menu .v-list-item--active) { color:#f2d591!important; background:#413622!important; }
</style>
