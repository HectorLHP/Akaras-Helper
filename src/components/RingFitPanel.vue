<template>
  <section class="fit-panel" aria-label="Build fit" aria-live="polite">
    <header>
      <p class="eyebrow">{{ ringKind === 'rare' ? 'Beyond the points' : 'Crafted ring fit' }}</p>
      <h2>Who might want this ring?</h2>
      <p>Build fit is separate from roll quality. These are possible uses, not sale prices or guaranteed upgrades.</p>
    </header>
    <p v-if="!results.length" class="empty-result">Enter the ring’s stats and calculate to see likely builds and the trade-offs.</p>
    <template v-else>
      <div class="use-context" aria-label="Build context">
        <label for="build-mode">Build context</label>
        <select id="build-mode" v-model="mode"><option value="any">Any use</option><option value="pvm">PvM</option><option value="pvp">PvP</option></select>
      </div>
      <article v-for="(fit,index) in results" v-show="index === 0 || expanded" :key="fit.id" class="fit-card">
        <div class="fit-heading"><h3>{{ fit.name }}</h3><span class="fit-tag" :class="{'fit-best':index===0}">{{ fit.quality }}</span></div>
        <p class="examples">{{ fit.examples }}{{ edition==='rotw' && fit.id==='caster' ? ', Warlock spellcaster' : '' }}</p>
        <p v-if="fit.useful.length"><strong>Useful rolls:</strong> {{ fit.useful.join(', ') }}.</p>
        <p>{{ fit.reason }}</p>
        <p v-if="fit.lessUseful.length" class="muted"><strong>Less useful here:</strong> {{ fit.lessUseful.join(', ') }}.</p>
        <p class="condition"><strong>Depends on:</strong> {{ fit.condition }}</p>
        <p class="muted">{{ fit.alternative }}</p>
      </article>
      <button class="other-uses" type="button" @click="expanded = !expanded" :aria-expanded="expanded">{{ expanded ? 'Hide other possible uses' : 'See other possible uses' }}</button>
      <details v-if="Number(stats.fcr) > 0" class="breakpoints">
        <summary>Will the FCR actually help my build?</summary>
        <p class="muted">Optional: select the casting animation and enter total FCR without this ring. This excludes transformed characters and special animations.</p>
        <v-select label="Class / casting skill" :items="castOptions" item-title="title" item-value="value" v-model="group" variant="outlined" theme="dark" density="compact" hide-details />
        <v-text-field label="FCR without this ring (%)" v-model="existing" type="number" min="0" variant="outlined" theme="dark" density="compact" hide-details />
        <p v-if="comparison" class="condition" data-testid="breakpoint-result">
          {{ comparison.before }}% → {{ comparison.after }}% FCR.
          <template v-if="comparison.crossed">Crosses the {{ comparison.to }}% breakpoint.</template>
          <template v-else>No casting-speed breakpoint crossed.</template>
          <template v-if="comparison.next !== null"> Next breakpoint: {{ comparison.next }}%.</template>
        </p>
      </details>
      <p class="limitations">{{ edition === 'rotw' ? 'RotW 3.4: current modeled affixes; build fit is heuristic.' : ringKind === 'rare' ? 'LoD: ordinary rare ring fit.' : 'LoD: crafted total-stat fit.' }} Does not certify low-level-duel eligibility, unmodeled skill interactions, actual equipment replacement, or current trades. Build fit is not a buyer-specific guarantee; exact gear requirements can differ.</p>
      <details class="sources"><summary>How this works / sources</summary>
                <p>Independent heuristic: strong relevant rolls and useful combinations rank above mismatched stats. This is intentionally not a price formula.</p>
        <p v-if="ringKind !== 'rare'">Recipe sources: <a href="https://classic.battle.net/diablo2exp/items/crafted/blood.shtml" target="_blank" rel="noopener noreferrer">Blood</a> · <a href="https://classic.battle.net/diablo2exp/items/crafted/caster.shtml" target="_blank" rel="noopener noreferrer">Caster</a> · <a href="https://www.theamazonbasin.com/wiki/index.php/Requirements" target="_blank" rel="noopener noreferrer">Required level</a>.</p>
        <a href="https://us.forums.blizzard.com/en/d2r/t/general-guide-to-ring-valuation/162050" target="_blank" rel="noopener noreferrer">Community ring guidance</a> ·
        <a v-if="edition==='rotw'" href="https://d2r.org/data/affixes" target="_blank" rel="noopener noreferrer">RotW 3.4 affixes</a> · <a href="https://www.theamazonbasin.com/wiki/index.php/Class" target="_blank" rel="noopener noreferrer">Cast breakpoints</a> ·
        <a href="https://www.theamazonbasin.com/wiki/index.php/Life_Stolen" target="_blank" rel="noopener noreferrer">Leech mechanics</a>
      </details>
    </template>
  </section>
</template>
<script setup>
import { computed, ref, watch } from 'vue'
import { assessRing, breakpointComparison, breakpointOptions } from './ringFit.js'
const props = defineProps({ stats: { type: Object, default: () => ({}) }, edition: { type:String, default:'rotw' }, ringKind:{type:String,default:'rare'} })
const mode = ref('any')
const results = computed(() => assessRing(props.stats, mode.value, props.ringKind,props.edition))
const castOptions=computed(()=>breakpointOptions.map(p=>props.edition==='lod'&&p.value==='pala-necro-lock'?{...p,title:'Paladin / Necromancer'}:p))
const group = ref(null)
const existing = ref('')
const expanded = ref(false)
watch(() => props.stats, () => { expanded.value = false })
const comparison = computed(() => breakpointComparison(group.value, existing.value, props.stats.fcr))
watch(mode, () => { expanded.value = false })
</script>
<style scoped>
.fit-panel { width:100%; max-width:560px; background:rgba(24,24,24,.96); border:1px solid #655437; border-radius:12px; padding:18px; color:#ece7dd; }
.eyebrow { color:#e3c483; font-size: .75rem; text-transform:uppercase; letter-spacing:.13em; font-weight:bold; }
.fit-panel h2 { font-size:1.35rem; line-height:1.4; margin:4px 0 6px; }
.fit-panel p { margin:4px 0 8px; line-height:1.5; font-size:.9rem; }
.fit-card { background:#272420; border:1px solid #473d30; border-radius:8px; padding:14px; margin-top:12px; }
.fit-heading { display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; }
.fit-heading h3 { font-size:1.05rem; margin:0; }
.fit-tag { background:#393632; color:#ddd1b9; border-radius:20px; padding:3px 9px; font-size:.75rem; }
.fit-best { background:#514329; color:#ffe1a1; }
.examples,.muted,.fit-panel .limitations { color:#bfb7a7; }
.condition { color:#e7c989; }
.fit-panel .limitations { font-size:.78rem; margin-top:14px; }
.other-uses { color:#e3c483; font-size:.88rem; margin-top:12px; text-decoration:underline; text-underline-offset:3px; }
.empty-result { padding:14px 0; color:#bfb7a7; }
.breakpoints,.sources { margin-top:14px; border-top:1px solid #473d30; padding-top:12px; }
summary { cursor:pointer; color:#e3c483; font-weight:600; }
.breakpoints :deep(.v-input) { margin:10px 0; }
.sources { font-size:.8rem; }
.sources a { color:#e3c483; }
.use-context { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:12px; font-size:.85rem; }
.use-context select { border:1px solid #655437; border-radius:5px; color:#ece7dd; background:#272420; padding:6px 10px; }
</style>
