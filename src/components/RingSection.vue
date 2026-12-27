<template>
  <v-app id="ringApp">
    <v-container id="container" class="d-flex flex-column justify-center" fluid>
      <h1 class="ring-sr-title">Ring calculator</h1>
      <!-- Dropdown for Ring Type -->

      <v-row id="ring-type-row">
        <v-col cols="12" class="ring-options d-flex flex-row flex-wrap">
          <v-select :menu-props="{contentClass:'jewelry-field-menu'}"
            v-model="selectedRingType"
            :items="ringTypes" item-title="title" item-value="value"
            label="Select Ring Type"
            variant="solo"
            density="comfortable"
            class="ring-type-dropdown"
            hide-details
          />
          <v-select :menu-props="{contentClass:'jewelry-field-menu'}" v-model="edition" :items="editionOptions" item-title="title" item-value="value" label="Ruleset" variant="solo" density="comfortable" hide-details class="edition-dropdown" />
          <v-select :menu-props="{contentClass:'jewelry-field-menu'}" v-model="resistanceMode" :items="resistanceOptions" item-title="title" item-value="value" label="How resistances are entered" variant="solo" density="comfortable" hide-details class="resist-dropdown" />
        </v-col>
      </v-row>

      <!-- Main Section -->

      <v-row id="main-row" align="start">
        <!-- Inputs Section -->

        <v-col cols="12" class="input-columns">
          <div v-if="recipe" class="recipe-note">
            <strong>{{ recipe.name }} · {{ recipe.recipe }}</strong>
            <p v-if="selectedRingType==='blood'">Enter displayed totals: fixed +1–5 Strength, +10–20 Life and 1–3% Life Leech may overlap natural rolls.</p>
            <p v-else>Enter displayed totals: fixed +1–5 Energy, +10–20 Mana and 4–10% Mana Regeneration. FCR is not guaranteed.</p>
            <p>We separate the fixed bonuses from up to four random affixes.</p>
            <div v-if="selectedRingType==='caster'" class="craft-required">
              <CappedNumberField label="Energy" v-model="itemStats.energy" min="1" :max="fieldCap('energy')" variant="solo" density="compact" hide-details />
              <CappedNumberField label="Mana Regeneration" v-model="itemStats.manaRegen" min="4" max="10" variant="solo" density="compact" hide-details />
            </div>
          </div>
          <div class="affix-columns d-flex flex-row">
          <!-- Suffix Stats -->

          <div class="d-flex flex-column suffix-column mr-4">
            <h3>Suffix Stats</h3>
            <div v-for="stat in suffixStats" :key="stat">
              <CappedNumberField
                :label="statNames[stat] || stat"
                v-model="itemStats[stat]"
                :placeholder="capacity.canEdit(stat)?`Max: ${fieldCap(stat)}`:'No slot'"
                :disabled="!capacity.canEdit(stat)" :title="capacity.reason(stat)"
                :max="fieldCap(stat)" min="0"
                variant="solo"
                density="comfortable"
                class="stat-input"
              />
            </div>
          </div>

          <!-- Prefix Stats -->

          <div class="d-flex flex-column prefix-column">
            <h3>Prefix Stats</h3>
            <div v-for="stat in prefixStats" :key="stat">
              <CappedNumberField
                :label="statNames[stat] || stat"
                v-model="itemStats[stat]"
                :placeholder="capacity.canEdit(stat)?`Max: ${fieldCap(stat)}`:'No slot'"
                :disabled="!capacity.canEdit(stat)" :title="capacity.reason(stat)"
                :max="fieldCap(stat)" min="0"
                variant="solo"
                density="comfortable"
                class="stat-input"
              />
            </div>
          </div>
          </div>
          <div v-if="selectedRingType!=='caster'&&itemStats.manaRegen!=null&&itemStats.manaRegen!==''"><p class="entry-hint">Mana regeneration is retained from Caster. Clear it or switch back.</p><CappedNumberField label="Mana Regeneration" v-model="itemStats.manaRegen" min="0" max="0" variant="solo" hide-details /></div>
          <details class="additional-stats">
            <summary>More situational stats</summary>
            <p>{{ recipe ? 'These count toward the four modeled random slots and may affect build fit.' : 'These affect modeled affix counts and may affect build fit, not the traditional core-points rubric.' }}</p>
            <p v-if="edition==='lod'&&itemStats.lethargyCharges">Lethargy is RotW-only. Clear this entry or switch back.</p>
            <v-checkbox v-if="edition==='rotw'||itemStats.lethargyCharges" :disabled="!capacity.canEdit('lethargyCharges')" label="Has Sigil: Lethargy charges" v-model="itemStats.lethargyCharges" :true-value="1" :false-value="null" hide-details density="compact" /><CappedNumberField v-for="stat in shownOptionalStats" :key="stat" :label="statNames[stat]" v-model="itemStats[stat]"  :disabled="!capacity.canEdit(stat)" :title="capacity.reason(stat)" :placeholder="capacity.canEdit(stat)?'Max: '+fieldCap(stat):'No slot'" min="0" :max="fieldCap(stat)" variant="solo" density="compact" hide-details class="optional-input" />
          </details>
        </v-col>

        <!-- Speedometer and Buttons -->

        <Speedometer
          :totalScore="totalScore" :scoreMax="scoreMax" :has-result="!!evaluation?.ok" :show-gauge="selectedRingType === 'rare'"
          @calculate-value="calculateValue"
          @clear-inputs="clearInputs"
        >
          <template #preview>
            <RingPreview :stats="itemStats" :resistance-mode="resistanceMode" :edition="edition" :ring-kind="selectedRingType" />
          </template>
          <div v-if="evaluation" class="audit-panel" aria-live="polite" data-testid="affix-audit">
            <template v-if="evaluation.ok">
                            <strong>Modeled affixes: {{ evaluation.prefixes }}/3 prefixes, {{ evaluation.suffixes }}/3 suffixes</strong>
              <template v-if="recipe">
                <p><strong>{{ evaluation.prefixes+evaluation.suffixes }}/4</strong> modeled random affixes. Fixed recipe modifiers cost no random slots.</p>
                <div class="craft-split" data-testid="craft-split">
                  <p v-for="part in evaluation.chosen.split" :key="part.key">{{ statNames[part.key] || 'Mana Regeneration' }}: {{ part.fixed+part.random }} total = {{ part.fixed }} fixed + {{ part.random }} random</p>
                </div>
                <p>Partial required-level lower bound: {{ evaluation.minRequiredLevel }}. Includes the minimum random-affix count implied by the modeled roll tiers. Missing or different affixes and actual item level can raise it; this is not an exact item requirement.</p>
                <p>Crafted rings use total-stat fit, not the rare six-point gauge.</p>
              </template>
              <p v-if="edition==='rotw'">RotW 3.4: modeled natural affixes and this recipe checked against current game-table extraction.</p>
              <p v-for="note in evaluation.warnings" :key="note">{{ note }}</p>
              <p>Only the modeled entered stats are checked; unknown affixes and item level may change eligibility.</p>
            </template>
            <template v-else>
              <strong>Check your input before scoring.</strong>
              <p v-if="edition==='rotw'">Check the selected version and modeled affix ranges.</p>
              <p v-for="error in evaluation.errors" :key="error">{{ error }}</p>
            </template>
          </div>
        </Speedometer>

        <v-col cols="12" lg="5" class="d-flex justify-center fit-column">
          <RingFitPanel :stats="evaluatedStats" :edition="edition" :ring-kind="selectedRingType" />
        </v-col>
        <!-- INSTRUCTIONS -->
        <v-col v-if="selectedRingType === 'rare'" cols="12" class="points-info d-flex flex-column justify-center mt-4">
          <details class="points-explanation">
            <summary>About the traditional points</summary>
            <p>The traditional six-point score describes modeled roll quality, not expected sale price. For each included affix, a roll at two-thirds of its modeled maximum or higher earns one point; at one-third or higher earns half a point; below one-third earns zero.</p>
            <p>Optional situational stats do not add to this score. Alternative valid affix splits can produce a range; the gauge distinguishes the lower and possible upper scores. Matching a build's needs still matters more than the point total.</p>
          </details>
        </v-col>
      </v-row>
    </v-container>
  </v-app>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import Speedometer from './vue-speedometer.vue'
import RingFitPanel from './RingFitPanel.vue'
import RingPreview from './RingPreview.vue'
import CappedNumberField from './CappedNumberField.vue'
import {affixCapacity} from './affixCapacity.js'
import { maxValues, prefixStats, suffixStats, optionalStats, statNames } from './logic.js'
import { evaluateRing, ringDisplayMax, ringRecipes } from './craftedRingLogic.js'

const itemStats = reactive(Object.fromEntries([...Object.keys(maxValues),'manaRegen'].map(key=>[key,null])))
const evaluation = ref(null)
const evaluatedStats = ref({})
const totalScore = computed(()=>evaluation.value?.ok ? (evaluation.value.score ?? 0) : 0)
const scoreMax = computed(()=>evaluation.value?.ok ? (evaluation.value.scoreMax ?? 0) : 0)
const ringTypes = [{title:'Rare Ring',value:'rare'},{title:'Blood Ring (Crafted)',value:'blood'},{title:'Caster Ring (Crafted)',value:'caster'}]
const selectedRingType = ref('rare')
const recipe=computed(()=>ringRecipes[selectedRingType.value]||null)
const shownOptionalStats=computed(()=>selectedRingType.value==='caster'?optionalStats.filter(k=>k!=='energy'):optionalStats)
const edition = ref('rotw')
const editionOptions = [
  {title:'Reign of Warlock (3.4)', value:'rotw'},
  {title:'D2R Lord of Destruction', value:'lod'},
]
const resistanceMode = ref('separate')
const resistanceOptions = [
  {title:'All-res + separate bonuses', value:'separate'},
  {title:'Four displayed resistance totals', value:'totals'},
]
const fieldCap = stat => ringDisplayMax(stat,selectedRingType.value,resistanceMode.value)
const capacity=computed(()=>affixCapacity(itemStats,{item:'ring',kind:selectedRingType.value,resistanceMode:resistanceMode.value,edition:edition.value}))

function invalidateResult() {
  evaluatedStats.value={}
  evaluation.value=null
}
watch(itemStats,invalidateResult,{deep:true})
watch([resistanceMode,edition],invalidateResult)
watch(selectedRingType,invalidateResult)
function calculateValue() {
  if(selectedRingType.value==="rare"&&!Object.values(itemStats).some(v=>v!==null&&v!==""&&Number(v)!==0)){evaluation.value={ok:false,errors:["Enter at least one modeled stat before calculating."]};evaluatedStats.value={};return}
  evaluation.value=evaluateRing(itemStats,{kind:selectedRingType.value,resistanceMode:resistanceMode.value,edition:edition.value})
  evaluatedStats.value=evaluation.value.ok ? evaluation.value.stats : {}
}
function clearInputs() {
  Object.keys(itemStats).forEach(stat=>itemStats[stat]=null)
  invalidateResult()
}
</script>

<style scoped>
/* Keep disabled field labels legible and visibly distinct over the art. */
:deep(.v-input--disabled .v-field){opacity:1!important;background:#39352e!important;color:#bcb09b!important;}
:deep(.v-input--disabled .v-field .v-label){opacity:1!important;color:#bcb09b!important;}
:deep(.v-input--disabled .v-field input){color:#bcb09b!important;}

#ringApp {
  /* Anchor the original artwork below the app bar. Its title stays in a
     reserved header region instead of shifting as results grow. */
  background-color:#1b1916;
  background-image:url('/images/background5.png');
  background-size:auto max(100vh,57.143vw);
  background-position:center 64px;
  background-repeat:no-repeat;
  min-height:100vh;
  display:flex;
  flex-direction:column;
  align-items:center;
  overflow:visible;
  padding:calc(64px + max(24vh,13.715vw) + 18px) 30px 100px;
}
#container {
  max-width:1480px;
  background:transparent;
  padding:12px 18px 22px;
}
.ring-sr-title { position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0; }
.title-image {
  max-width: 100%; /* Ensure the image fits within its container */
  height: 100px; /* Maintain aspect ratio */
  margin-bottom: 10px; /* Optional spacing */
}

.ring-type-dropdown { max-width:245px; min-width:220px; }

h3 {
  margin-bottom: 5px;
  color:#f0dfbd;
  text-shadow:0 1px 3px #000,0 0 5px #000;
}

.stat-input { height:48px; margin-bottom:7px; }

.input-columns {
  max-width: 400px;
}
.points-explanation { background:rgba(24,24,24,.94); border:1px solid #655437; border-radius:8px; padding:14px; color:#ece7dd; }
.points-explanation summary { color:#e3c483; font-weight:600; cursor:pointer; }
.points-explanation p { margin-top:10px; }
.points-explanation ul { padding-left:20px; }
.suffix-column,.prefix-column { flex:1; min-width:0; }
@media (min-width:1150px) {
  #main-row { display:grid; grid-template-columns:minmax(300px, 1fr) minmax(340px, 1fr) minmax(340px, 1.25fr); gap:16px; margin:0; align-items:start; }
  #main-row > * { width:100%; max-width:100%; min-width:0; }
  #main-row :deep(.results-block) { margin-top:0 !important; padding:8px; }
  .fit-column { padding:0; }
  .points-info { grid-column:1 / -1; }
}
@media (max-width: 600px) {
  #ringApp { background-size:1200px auto; padding:240px 12px 100px; }
  #container { padding:12px 9px 16px; }
  #main-row { margin:0; }
  .input-columns { padding:4px; }
  .fit-column { padding:4px; }
  #main-row :deep(.results-block) { margin-top:16px !important; padding:4px; }
}
.ring-options { gap:12px; align-items:start; }
.edition-dropdown { max-width:260px; min-width:180px; }
.resist-dropdown { max-width:300px; min-width:220px; }
.entry-hint { width:100%; font-size:.82rem; color:#ebdfc8; background:#252019; padding:6px 10px; border-radius:5px; }
.additional-stats { border:1px solid #655437; border-radius:8px; background:rgba(24,24,24,.94); color:#ece7dd; padding:12px; margin-top:10px; }
.additional-stats summary { cursor:pointer; color:#e3c483; font-weight:600; }
.additional-stats p { font-size:.8rem; padding:8px 0; }
.optional-input { margin-bottom:8px; }
.audit-panel { border:1px solid #655437; border-radius:8px; padding:12px; margin-top:14px; background:rgba(24,24,24,.94); color:#ece7dd; font-size:.8rem; text-align:left; width:100%; }
.audit-panel p { margin:7px 0; }
.audit-panel strong { color:#e3c483; }
@media(max-width:600px){ .ring-options { flex-direction:column !important; flex-wrap:nowrap!important; } .ring-type-dropdown,.edition-dropdown,.resist-dropdown { max-width:100%; width:100%; } }
.recipe-note { border:1px solid #655437; background:rgba(25,22,18,.95); padding:10px; color:#d9c9aa; font-size:.79rem; border-radius:7px; margin-bottom:12px; }
.recipe-note strong { color:#e3a76b; }
.recipe-note p { margin:6px 0; line-height:1.4; }
.craft-required {display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;}
.craft-split { padding:7px; border:1px solid #594733; background:#292019; border-radius:5px; }
.craft-split p { margin:4px 0; }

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
