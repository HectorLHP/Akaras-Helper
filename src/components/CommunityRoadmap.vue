<template>
  <v-dialog v-model="open" max-width="610px" scrollable>
    <v-card class="roadmap" data-testid="community-roadmap">
      <v-card-title><p class="kicker">Community roadmap</p><h2>What should we build next?</h2></v-card-title>
      <v-card-text>
        <p>These are candidate improvements informed by community feedback and project ideas. Public voting is not open yet. Feedback is welcome while we prepare the next update.</p>
        <p class="demo-note" role="status">Voting is closed. No public tally is available.</p>
        <ul class="choices">
          <li v-for="option in options" :key="option.id" class="option">
            <span><strong>{{ option.title }}</strong><span class="tag">{{ option.origin }}</span><span class="description">{{ option.description }}</span></span>
          </li>
        </ul>
        <p class="fine-print">These are curated ideas, not a promise of delivery dates or individual feature acceptance. No private feedback is published.</p>
      </v-card-text>
      <v-card-actions><v-spacer/><v-btn color="primary" variant="outlined" @click="open=false">Close</v-btn></v-card-actions>
    </v-card>
  </v-dialog>
</template>
<script setup>
import { ref } from 'vue'
import {pollOptions as options} from '../roadmapPoll.js'
defineProps({localPreview:{type:Boolean,default:false}})
const open=ref(false)
defineExpose({openDialog:()=>{open.value=true}})
</script>
<style scoped>
.roadmap {background:#201d18;color:#ece7dd;border:1px solid #8c713a;}
.kicker {font-size:.72rem;color:#e3c483;font-weight:700;text-transform:uppercase;letter-spacing:.1em;margin:0 0 4px;}
.roadmap h2{font-size:1.35rem;white-space:normal;color:#f2ddac;}
.roadmap p{font-size:.9rem;line-height:1.5;margin-bottom:12px;}
.demo-note {background:#342b1b;color:#ecd19d;border-radius:6px;padding:9px;}
.choices{border:0;padding:0;min-width:0;}
.choices legend{font-weight:700;color:#e3c483;margin-bottom:8px;font-size:.86rem;}
.option{display:flex;align-items:flex-start;gap:10px;padding:10px;margin:0 0 7px;border:1px solid #564936;border-radius:6px;background:#28241f;cursor:pointer;}
.option.selected {border-color:#e3c483;background:#393022;}
.option input {margin-top:5px;accent-color:#e3c483;flex-shrink:0;}
.option strong{font-size:.94rem;display:block;color:#f7e8c6;}
.tag{display:inline-block;color:#d1bb8c;font-size:.67rem;text-transform:uppercase;letter-spacing:.055em;margin:2px 0 4px;}
.description{display:block;font-size:.82rem;color:#d3cab9;line-height:1.45;}
.demo-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:12px;font-size:.8rem}.tally{font-weight:700;color:#e3c483}.count{display:block;color:#e3c483;font-size:.78rem;margin-top:4px}.error{color:#ffb99f}.choices:disabled {opacity:.8;} .choices:disabled .option{cursor:default;}
.choice-note{color:#e3c483;margin-top:10px;}.fine-print{color:#b8af9f;font-size:.79rem!important;margin-top:12px;}
</style>
