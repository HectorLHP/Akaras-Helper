<template>
 <v-col class="results-block d-flex justify-center align-center flex-column">
  <slot name="preview" />
  <div class="result-actions d-flex flex-column align-center">
   <v-btn color="primary" large class="mb-2" @click="$emit('calculate-value')">Calculate Value</v-btn>
   <v-btn variant="outlined" color="secondary" large @click="$emit('clear-inputs')">Reset Inputs</v-btn>
  </div>
  <section v-if="showGauge && segments.length===12" class="roll-gauge" data-testid="roll-gauge" aria-label="Traditional rare ring roll quality">
   <header class="gauge-heading"><span class="gauge-kicker">Roll quality</span><span class="gauge-tag">Rare ring</span></header>
   <p class="gauge-score" aria-live="polite" data-testid="gauge-score">
    <span class="score-label">Ring Rating:</span>
    <strong>{{totalScore}}<template v-if="scoreMax>totalScore">–{{scoreMax}}</template></strong>
    <span class="score-unit">{{ totalScore===1&&scoreMax===1?'point':'points' }} / 6</span>
   </p>
   <div class="gauge-track" aria-hidden="true">
    <div class="gauge-segments"><span v-for="(state,i) in segments" :key="i" :class="['gauge-segment',state]" :data-state="state" /></div>
    <div class="gauge-ticks"><span v-for="point in 7" :key="point">{{point-1}}</span></div>
   </div>
   <p v-if="scoreMax>totalScore" class="range-note"><span aria-hidden="true" class="range-key"/> Possible upper score from an alternative affix split.</p>
   <p class="gauge-caption">Traditional roll quality, not market value.</p>
  </section>
  <slot />
 </v-col>
</template>
<script setup>
import {computed} from 'vue'
import {gaugeSegments} from './rollGauge.js'
const props=defineProps({hasResult:Boolean,showGauge:{type:Boolean,default:true},scoreMax:{type:Number,default:0},totalScore:{type:Number,required:true}})
defineEmits(['calculate-value','clear-inputs'])
const segments=computed(()=>gaugeSegments(props.totalScore,props.scoreMax,props.hasResult))
</script>
<style scoped>
.results-block{background:transparent;border-radius:10px;padding:16px;width:100%;min-width:0;max-width:500px;text-align:center;}
.result-actions{margin:0 0 14px;gap:4px;width:min(100%,300px);}.result-actions :deep(.v-btn){width:100%;min-height:42px;}
.roll-gauge{background:linear-gradient(155deg,#242019,#181714);border:1px solid #78613b;box-shadow:inset 0 1px 0 #bd9b5824,0 4px 14px #0004;border-radius:9px;width:100%;max-width:350px;padding:15px 17px 12px;margin-bottom:12px;text-align:left;}
.gauge-heading{display:flex;justify-content:space-between;align-items:center;gap:8px;}
.gauge-kicker{font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:#e3c483;}
.gauge-tag{font-size:.66rem;text-transform:uppercase;letter-spacing:.07em;color:#ada28e;border:1px solid #544835;border-radius:12px;padding:2px 7px;}
.gauge-score{margin:13px 0 15px;display:flex;align-items:baseline;justify-content:center;gap:8px;flex-wrap:wrap;color:#f2ddac;}
.score-label{font-size:.79rem;color:#c3b69b;}
.gauge-score strong{font-family:'Cinzel',Georgia,serif;font-weight:700;font-size:2.3rem;line-height:1.15;color:#f4dd9c;font-variant-numeric:tabular-nums;text-shadow:0 1px 2px #0008;}
.score-unit{font-size:.78rem;color:#c3b69b;}
.gauge-track{padding-bottom:6px;}
.gauge-segments{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:3px;align-items:center;}
.gauge-segment{height:15px;border:1px solid #514638;border-radius:2px;background:#373128;transition:background .16s,border-color .16s;}
.gauge-segment.confirmed{background:linear-gradient(180deg,#f0d899,#c39b4f);border-color:#d2b573;}
.gauge-segment.possible{background:repeating-linear-gradient(135deg,#3c4772 0 3px,#6576ac 3px 5px);border-color:#889ad2;}
.gauge-ticks{display:flex;justify-content:space-between;color:#b5a78d;font-size:.67rem;font-variant-numeric:tabular-nums;margin-top:5px;line-height:1.1;}
.gauge-ticks span{text-align:center;min-width:8px;}
.range-note{font-size:.72rem;color:#b9c3e6;line-height:1.35;margin:5px 0 0;display:flex;gap:6px;align-items:center;}
.range-key{width:12px;height:10px;border:1px solid #889ad2;background:repeating-linear-gradient(135deg,#3c4772 0 3px,#6576ac 3px 5px);flex-shrink:0;}
.gauge-caption{font-size:.77rem;color:#c3b69b;text-align:center;line-height:1.4;margin-top:9px;border-top:1px solid #514638;padding-top:9px;}
@media(max-width:420px){.roll-gauge{padding:13px 12px 10px}.gauge-score strong{font-size:2.1rem}.gauge-segments{gap:2px}}
@media(prefers-reduced-motion:reduce){.gauge-segment{transition:none}}
</style>
