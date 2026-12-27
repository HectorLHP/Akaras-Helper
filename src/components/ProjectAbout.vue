<template>
  <v-dialog v-model="open" max-width="620px" scrollable>
    <v-card class="about-card" data-testid="project-about">
      <v-card-title><p class="kicker">A community project</p><h2>Akara's workshop</h2></v-card-title>
      <v-card-text>
        <p>Akara's Helper was created by a fellow Diablo II player. AI helps research the game data, test the calculators, and improve the project under human oversight. The project owner remains responsible for deciding what goes live.</p>
        <p>It's an independent, unofficial fan project, not affiliated with Blizzard. We want the tool to make it easier to understand why a piece of jewelry might be useful, not pretend it knows the exact market value of every item.</p>
        <p>The calculations use documented game data where available; build recommendations are estimates. Missing affixes, equipment choices, patches, and actual trades can change the answer.</p>
        <h3 class="changelog-title">What's changed <span>{{ localPreview ? 'Unreleased preview' : 'This version' }}</span></h3>
        <ul class="changelog">
          <li><strong>Ring calculator:</strong> a compact six-point roll-quality meter, separate build fit, explanations and real cast-speed breakpoint checks.</li>
          <li><strong>Live item preview:</strong> modeled required-level estimates, validated stat limits and affix-slot checks.</li>
            <li><strong>Crafted jewelry:</strong> Blood and Caster rings added following community requests, plus rare and Caster amulets. See fixed recipe bonuses and random-affix limits.</li>
          <li><strong>RotW and LoD:</strong> current RotW 3.4 data checked against LoD, including Warlock skill affixes and Lethargy charges.</li>
          <li><strong>Item preview:</strong> live, game-inspired tooltip and clearer warnings for modeled affix limits.</li>
        </ul>
        <p class="feedback-note">Found a mistake or have an idea? Feedback may be reviewed with AI assistance. Please share only game-related details, not personal information or account credentials. Feedback helps guide the work; it doesn't guarantee changes or a reply.</p>
        <p v-if="localPreview" class="preview-note">You're using a local, unreleased preview. Feedback submission, analytics, and account features are disabled here.</p>
      </v-card-text>
      <v-card-actions>
        <v-btn color="primary" variant="outlined" @click="feedback">Give feedback</v-btn>
        <v-spacer/>
        <v-btn variant="text" @click="open=false">Close</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
<script setup>
import { ref } from 'vue'
const props=defineProps({localPreview:{type:Boolean,default:false}})
const emit=defineEmits(['feedback'])
const open=ref(false)
defineExpose({openDialog:()=>{open.value=true}})
function feedback(){open.value=false;emit('feedback')}
</script>
<style scoped>
.about-card {background:#201d18;color:#ece7dd;border:1px solid #8c713a;}
.kicker {font-size:.72rem;color:#e3c483;font-weight:700;text-transform:uppercase;letter-spacing:.1em;}
.about-card h2 {font-size:1.4rem;white-space:normal;color:#f2ddac;}
.about-card p {line-height:1.55;margin-bottom:12px;font-size:.93rem;}
.about-card .kicker {margin-bottom:3px;}
.changelog-title {font-size:1.05rem;margin:20px 0 8px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;color:#e3c483}
.changelog-title span {font-size:.7rem;border:1px solid #8c713a;padding:2px 7px;border-radius:12px;font-weight:500;}
.changelog {padding-left:20px;font-size:.9rem;line-height:1.5;}
.changelog li {margin-bottom:9px;}
.feedback-note,.preview-note {padding:10px;border-radius:6px;background:#2c281f;margin-top:16px;}
.preview-note {color:#e3c483;}
</style>
