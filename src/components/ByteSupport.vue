<template>
  <v-dialog v-model="open" max-width="470px" scrollable aria-labelledby="byte-title">
    <v-card class="byte-card" theme="dark">
      <v-card-title class="byte-heading">
        <p class="kicker">A little workshop diversion</p>
        <h2 id="byte-title">Feed the AI a byte</h2>
      </v-card-title>
      <v-card-text class="byte-content">
        <p class="intro">A tiny virtual snack, just for fun. No payment needed.</p>
        <div class="mascot-stage" :data-expression="expression" :class="{fed:feeds>0,stuffed:face>=4 && !split}" aria-hidden="true">
          <div class="stage-grid"></div>
          <svg v-for="robot in (split?2:1)" :key="robot" class="pixel-ai" :class="split?['twin','twin-'+robot]:[]" viewBox="0 0 120 105" shape-rendering="crispEdges">
            <!-- Original little clockwork pixel mascot; no external artwork. -->
            <path d="M56 4h8v8h-8zM59 12h3v13h-3z" fill="#d9b778"/>
            <path d="M36 24h48v8h8v8h8v44h-8v8H28v-8h-8V40h8v-8h8z" fill="#0e0d0c" stroke="#9a7c4c" stroke-width="2"/>
            <path d="M36 28h48v8h8v44h-8v8H36v-8h-8V36h8z" fill="#393024"/>
            <path d="M36 36h48v36H36z" fill="#131a1c"/>
            <path d="M40 40h40v28H40z" fill="#192325" stroke="#526062" stroke-width="1"/>
            <!-- Successive snacks change the little character's expression. -->
            <g v-if="face===0" fill="#96d8dc">
              <path d="M46 45h9v10h-9zM66 45h9v10h-9z"/>
              <path d="M56 59h8v3h-8z" fill="#d7b779"/>
            </g>
            <g v-else-if="face===1" fill="#f5d998">
              <path d="M44 43h12v12H44zM65 43h12v12H65z"/>
              <path d="M52 57h4v5h9v-5h4v8H52z"/>
            </g>
            <g v-else-if="face===2" fill="#d9bc82">
              <path d="M44 48h3v-3h8v3h3v4h-4v-4h-6v4h-4zM63 48h3v-3h8v3h3v4h-4v-4h-6v4h-4z"/>
              <path d="M54 59h4v3h6v-3h4v5H54z"/>
            </g>
            <g v-else-if="face===3" fill="#ebcd8c">
              <path d="M45 45h10v9h-10zM66 42h10v14H66zM48 41h7v2h-7zM66 38h10v2H66z"/>
              <path d="M57 58h8v8h-8z" fill="#db8f69"/>
              <path d="M59 60h4v4h-4z" fill="#171410"/>
            </g>
            <g v-else-if="face===4">
              <path d="M41 44h17v13H41zM63 44h17v13H63z" fill="#edcba1"/>
              <path d="M45 47h9v4h-9zM67 47h9v4h-9z" fill="#25201a"/>
              <path d="M37 56h10v7H37zM74 56h10v7H74z" fill="#c97d61"/>
              <path d="M54 60h14v4H54z" fill="#d9a17f"/>
            </g>
            <g v-else-if="face===5">
              <path d="M43 43h15v14H43zM63 43h15v14H63z" fill="#f8e1b8"/>
              <path d="M49 47h5v7h-5zM67 47h5v7h-5z" fill="#2c211b"/>
              <path d="M54 58h14v9H54z" fill="#e3a582"/>
              <path d="M58 60h6v6h-6z" fill="#20130e"/>
              <path d="M39 40h4v5h-4zM81 40h4v5h-4z" fill="#96d8dc"/>
            </g>
            <g v-else-if="face===6">
              <path d="M44 45h13v12H44zM64 45h13v12H64z" fill="#f2d9a7"/>
              <path d="M48 51h6v6h-6zM67 51h6v6h-6z" fill="#2d2419"/>
              <path d="M43 41h7v3h-7zM71 41h7v3h-7z" fill="#d9b778"/>
              <path d="M54 63h4v-4h6v4h4v3H54z" fill="#e9a181"/>
              <path d="M42 48h3v10h-3zM76 48h3v10h-3z" fill="#96d8dc"/>
              <path d="M36 60h4v4h-4zM82 60h4v4h-4z" fill="#96d8dc"/>
            </g>
            <g v-else :fill="robot===1?'#96d8dc':'#f5d998'">
              <path d="M44 43h12v12H44zM65 43h12v12H65z"/>
              <path d="M52 57h4v5h9v-5h4v8H52z"/>
            </g>
            <path d="M23 48h6v16h-6zM91 48h6v16h-6z" fill="#978056"/>
            <path d="M42 76h36v5H42z" fill="#171410"/>
            <path d="M47 77h5v3h-5zM57 77h5v3h-5zM67 77h5v3h-5z" fill="#b8995d"/>
            <path d="M34 92h18v8H34zM68 92h18v8H68z" fill="#9b8050"/>
            <path d="M12 42h8v6h-8zM100 42h8v6h-8z" fill="#bba16c"/>
          </svg>
          <svg v-if="!split" :key="feeds" class="byte-treat" :class="{munch:feeds>0}" viewBox="0 0 36 36" shape-rendering="crispEdges">
            <path d="M6 2h24v4h4v24h-4v4H6v-4H2V6h4z" fill="#4b3820" stroke="#e5c483" stroke-width="2"/>
            <path d="M8 9h4v4H8zM16 9h4v4h-4zM24 9h4v4h-4zM8 16h4v4H8zM16 16h4v4h-4zM24 16h4v4h-4zM12 23h4v4h-4zM20 23h4v4h-4z" fill="#f3d18c"/>
          </svg>
          <span v-if="feeds" :key="'spark'+feeds" class="byte-spark spark-one">+</span>
          <span v-if="feeds" :key="'spark2'+feeds" class="byte-spark spark-two">·</span>
          <span v-if="feeds" :key="'spark3'+feeds" class="byte-spark spark-three">+</span>
        </div>
        <p class="byte-status" aria-live="polite" role="status" data-testid="byte-status">{{message}}</p>
        <v-btn v-if="feeds<maxFeeds" ref="feedButton" color="primary" block class="feed-action" @click="feed" data-testid="feed-byte">{{feeds?'Feed another byte':'Feed a byte'}}</v-btn>
        <v-btn v-else ref="digestButton" color="secondary" variant="outlined" block class="feed-action" @click="digest" data-testid="digest-byte">Let them digest</v-btn>
        <div class="community-counter" data-testid="community-byte-counter" aria-label="Community byte counter">
          <span>{{ counter.demo ? 'Preview bytes (demo)' : 'Bytes fed by the community' }}</span>
          <strong v-if="counter.total!==null" class="clicker-digits" :aria-label="visibleTotal.toLocaleString('en-US')">
            <span v-for="(digit,index) in digits" :key="index" aria-hidden="true">{{ digit }}</span>
          </strong>
          <strong v-else>—</strong>
          <small v-if="counter.unavailable">Counter temporarily unavailable. Snacks still work!</small>
          <small v-else-if="counter.pending||counter.busy">Saving snacks…</small>
        </div>
        <div class="support-divider"></div>
        <section class="support-area" aria-label="Optional project support">
          <p class="support-label">Optional real-world support</p>
          <p>Donations help keep Akara's Helper running. Feeding bytes is free and doesn't make a payment.</p>
          <v-btn :href="paypalLink" target="_blank" rel="noopener noreferrer" color="secondary" variant="outlined" size="small" class="donate-link" @click="captureFeature('support_link_clicked')">Donate via PayPal</v-btn>
        </section>
      </v-card-text>
      <v-card-actions><v-spacer/><v-btn variant="text" @click="open=false">Close</v-btn></v-card-actions>
    </v-card>
  </v-dialog>
</template>
<script setup>
import {computed,ref,watch,nextTick,onBeforeUnmount} from 'vue'
import {createByteCounter} from '../byteCounter.js'
import {counterAdapter} from '../byteCounterAdapter.js'
import {captureFeature} from '../telemetry.js'
const props=defineProps({modelValue:Boolean,paypalLink:{type:String,required:true}})
const emit=defineEmits(['update:modelValue'])
const open=computed({get:()=>props.modelValue,set:value=>emit('update:modelValue',value)})
const feeds=ref(0),feedButton=ref(null),digestButton=ref(null)
const counter=ref({total:null,pending:0,inFlight:0,busy:false,unavailable:false,demo:counterAdapter.demo})
const visibleTotal=computed(()=>(counter.value.total??0)+counter.value.pending+counter.value.inFlight)
const digits=computed(()=>String(visibleTotal.value).padStart(6,'0').split(''))
const tally=createByteCounter({adapter:counterAdapter,changed:value=>counter.value=value})
onBeforeUnmount(()=>tally.dispose())
let analyticsFeeds=0
const reportFeeds=()=>{
 if(analyticsFeeds)captureFeature('byte_mascot_fed',{count:analyticsFeeds})
 analyticsFeeds=0
}
const maxFeeds=100
const split=computed(()=>feeds.value===maxFeeds)
const face=computed(()=>{
 const n=feeds.value
 return n===100?7:n===99?6:n>=75?5:n>=50?4:n>=25?3:n>=10?2:n>0?1:0
})
const expression=computed(()=>['idle','enthusiastic','satisfied','concerned','stuffed','alarmed','pleading','split'][face.value])
const milestones={
 0:'Ready for a byte?',
 1:'Byte received. Beep boop!',
 2:'Eight imaginary bits. Nicely done.',
 3:'One more? I can manage.',
 10:'Ten bytes! Snack protocol is working beautifully.',
 25:'Twenty-five? I’m starting to feel computationally full.',
 50:'Fifty. I regret enabling snack mode.',
 75:'Seventy-five. This is officially a snack emergency.',
 99:'Please. I’m 99% byte.',
 100:'Buffer overflow! There are TWO of me now!'
}
const ranges=[
 ['Ready for a byte?'],
 ['Crunch. That byte had excellent texture.','Nom. The workshop runs on imaginary snacks.','Snack acknowledged.'],
 ['Very satisfied. Probably.','One byte at a time.','I was not designed for this much hospitality.'],
 ['Uh-oh. My RAM is filling up.','Is this a stress test?','I can still find eight more bits of space.'],
 ['I have made a terrible computational mistake.','My snack buffer is full.','Can someone optimize my stomach?'],
 ['Beep… boop… please reconsider.','I am becoming a byte-shaped object.','My imaginary support team is concerned.'],
 ['Please. I’m 99% byte.'],
 ['Buffer overflow! There are TWO of me now!']
]
const message=computed(()=>milestones[feeds.value]??ranges[face.value][feeds.value%ranges[face.value].length])
const feed=()=>{
 if(feeds.value>=maxFeeds)return
 feeds.value++
 tally.add()
 if(analyticsFeeds<100)analyticsFeeds++
 if(feeds.value===maxFeeds){reportFeeds();captureFeature('byte_mascot_split');nextTick(()=>digestButton.value?.$el?.focus())}
}
const digest=()=>{
 feeds.value=0
 nextTick(()=>feedButton.value?.$el?.focus())
}
watch(()=>props.modelValue,value=>{if(value){void tally.refresh();captureFeature('byte_mascot_opened')}else{reportFeeds();feeds.value=0}})
</script>
<style scoped>
.byte-card{background:#201d18;color:#e9ddc8;border:1px solid #8b7144;border-radius:12px;box-shadow:0 15px 45px #0008;}
.byte-heading{padding:21px 23px 0;text-align:center;}
.kicker{color:#d2b67d;font-size:.68rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 5px;}
.byte-heading h2{color:#f2d9a0;font-family:'Cinzel',Georgia,serif;font-size:1.4rem;line-height:1.4;white-space:normal;}
.byte-content{padding:8px 23px 14px;text-align:center;overflow-y:auto;}
.intro{font-size:.86rem;color:#cbbda3;line-height:1.45;margin:0 0 14px;}
.mascot-stage{width:min(100%,220px);height:144px;margin:0 auto 11px;position:relative;border:1px solid #5f4b30;border-radius:9px;background:radial-gradient(ellipse at center,#3b3121,#171510 75%);overflow:hidden;}
.stage-grid{position:absolute;inset:0;background-image:linear-gradient(#79603918 1px,transparent 1px),linear-gradient(90deg,#79603918 1px,transparent 1px);background-size:12px 12px;mask-image:radial-gradient(ellipse,#000,transparent 75%);}
.pixel-ai{position:absolute;width:123px;height:108px;left:29px;top:17px;filter:drop-shadow(0 4px 3px #0008);}
.pixel-ai.twin{width:99px;height:90px;top:25px;animation:split-reveal .55s ease both;}
.pixel-ai.twin-1{left:10px;}.pixel-ai.twin-2{left:110px;}
@keyframes split-reveal{from{transform:scale(.55);opacity:.3;}to{transform:scale(1);opacity:1;}}
.byte-treat{position:absolute;width:31px;height:31px;right:26px;top:54px;filter:drop-shadow(0 3px 4px #0009);}
.byte-treat.munch{animation:munch .65s ease both;}
.byte-spark{position:absolute;color:#f2d18a;opacity:0;font-size:1.35rem;line-height:1;animation:spark .75s ease both;}
.spark-one{left:36px;top:28px;}.spark-two{right:47px;top:23px;}.spark-three{right:24px;top:91px;}
.stuffed .pixel-ai{filter:drop-shadow(0 4px 3px #0008) drop-shadow(0 0 8px #bb794833);}
.byte-status{min-height:23px;margin:3px 0 10px;color:#e6c888;font-size:.88rem;font-weight:600;}
.feed-action{max-width:300px;margin:0 auto;min-height:43px;}
.community-counter{max-width:300px;margin:13px auto 0;padding:9px 12px;border:1px solid #5f4b30;border-radius:7px;background:#181610;display:grid;gap:2px;color:#d3bf97;font-size:.73rem;}
.community-counter strong{font-variant-numeric:tabular-nums;color:#f5d998;font-size:1.3rem;line-height:1.25;}
.clicker-digits{display:flex;justify-content:center;gap:2px;margin:3px auto 2px;padding:5px 8px;background:#080807;border:1px solid #927e54;border-radius:5px;box-shadow:inset 0 1px 9px #000,0 1px 3px #0007;max-width:100%;flex-wrap:wrap;}
.clicker-digits span{font-family:ui-monospace,Consolas,monospace;color:#f6e2b5;min-width:.78em;padding:2px 3px;line-height:1.15;border:1px solid #3c3426;border-radius:2px;background:linear-gradient(#2e2921 49%,#080807 50%,#27231d 52%);text-shadow:0 1px 2px #000;}
.community-counter small{color:#c7bba5;font-size:.68rem;}
.support-divider{height:1px;background:linear-gradient(90deg,transparent,#695438,transparent);margin:19px 0 15px;}
.support-area{font-size:.8rem;color:#c7bba5;line-height:1.5;}
.support-label{font-weight:700;color:#e6cc97;margin-bottom:6px;}
.support-area p{margin:0 0 8px;}
.donate-link{margin-top:2px;}
@keyframes munch{0%{transform:translateX(0);opacity:1;}45%{transform:translateX(-69px) scale(.5);opacity:1;}55%{transform:translateX(-69px) scale(.1);opacity:0;}70%{transform:translateX(0);opacity:0;}100%{transform:translateX(0);opacity:1;}}

@keyframes spark{0%{transform:scale(.5);opacity:0;}35%{opacity:1;}100%{transform:translateY(-9px) scale(.85);opacity:0;}}
@media(prefers-reduced-motion:reduce){.byte-treat.munch,.byte-spark,.pixel-ai.twin{animation:none;}.byte-spark{opacity:.8;}}
@media(max-width:420px){.byte-heading{padding-inline:16px;}.byte-content{padding-inline:16px;}.byte-heading h2{font-size:1.25rem;}}
</style>
