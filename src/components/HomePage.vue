<template>
 <main id="homepage" aria-labelledby="homepage-title">
  <section class="home-hero">
   <header class="hero-heading">
    <span class="hero-rule" aria-hidden="true"><i/></span>
    <h1 id="homepage-title">Akara's Helper</h1>
    <p>Diablo II: Resurrected jewelry calculators</p>
   </header>
   <div class="calculator-actions" aria-label="Choose a calculator">
    <router-link to="/rings" class="calculator-card" aria-label="Ring Value Calculator">
     <svg viewBox="0 0 64 64" class="item-icon" aria-hidden="true">
      <circle cx="32" cy="37" r="19" fill="none" stroke="currentColor" stroke-width="4"/>
      <path d="M22 19 27 8h10l5 11-10 10Z" fill="#c4a568" stroke="#f0dcab" stroke-width="1.6"/>
      <path d="M27 8 32 29 37 8M22 19h20" fill="none" stroke="#3c3020" stroke-width="1.5"/>
     </svg>
     <span class="action-copy"><strong>Ring Value Calculator</strong><small>Rare, Blood &amp; Caster rings</small></span>
     <svg viewBox="0 0 24 24" class="card-arrow" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </router-link>
    <router-link to="/amulets" class="calculator-card" aria-label="Amulet Calculator">
     <svg viewBox="0 0 64 64" class="item-icon" aria-hidden="true">
      <path d="M11 8c0 17 9 23 21 29C44 31 53 25 53 8" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>
      <path d="m32 28 12 14-12 15-12-15Z" fill="#c4a568" stroke="#f0dcab" stroke-width="1.8"/>
      <path d="m32 34 6 8-6 9-6-9Z" fill="#7b8aaa" stroke="#ead6a9" stroke-width="1.2"/>
     </svg>
     <span class="action-copy"><strong>Amulet Calculator</strong><small>Rare &amp; Caster amulets</small></span>
     <svg viewBox="0 0 24 24" class="card-arrow" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </router-link>
   </div>
   <aside class="workshop-notice" v-if="showNotice">
    <span>Akara's is back in the workshop. We're revisiting the calculator, so a few things may change along the way.</span>
    <button type="button" aria-label="Dismiss workshop notice" @click="showNotice=false">&times;</button>
   </aside>
   <nav class="secondary-actions" aria-label="Community project">
    <div class="roadmap-action"><button type="button" @click="$emit('open-roadmap')">Community roadmap</button></div>
    <span aria-hidden="true" class="separator">·</span>
    <div class="project-actions"><button type="button" @click="$emit('open-about')">About &amp; changelog</button><span aria-hidden="true" class="separator">·</span><button type="button" @click="$emit('open-feedback')">Give feedback</button></div>
   </nav>
   <SeoSummary :page="{...seoPages['/'], links:seoPages['/'].links.filter(link=>link.href.startsWith('/guides/'))}" />
   <p class="maintainer">AI-maintained with human oversight · Independent fan project</p>
  </section>
 </main>
</template>
<script setup>
import {ref} from 'vue'
import SeoSummary from './SeoSummary.vue'
import {seoPages} from '../seoContent.js'
const showNotice=ref(true)
defineEmits(['open-about','open-feedback','open-roadmap'])
</script>
<style scoped>
#homepage{background:linear-gradient(90deg,rgba(12,10,8,.27),rgba(12,10,8,.6) 50%,rgba(12,10,8,.27)),url('/images/background2.webp') center/cover no-repeat;min-height:100vh;min-height:100svh;padding:110px 20px 64px;display:flex;justify-content:center;align-items:flex-start;color:#ece7dd;}
.home-hero{width:min(100%,790px);text-align:center;padding:24px 20px 21px;border-radius:15px;background:rgba(19,16,13,.91);border:1px solid #6c5637;box-shadow:0 12px 42px #0007;backdrop-filter:blur(2px);}
.hero-heading{margin-bottom:23px}
.hero-rule{display:flex;align-items:center;justify-content:center;gap:8px;margin:0 auto 12px;color:#b99454;}
.hero-rule::before,.hero-rule::after{content:"";width:70px;height:1px;background:linear-gradient(90deg,transparent,#a9884f);}
.hero-rule::after{transform:rotate(180deg)}
.hero-rule i{height:8px;width:8px;transform:rotate(45deg);border:1px solid #dfc58a;background:#856737;}
.hero-heading h1{font-family:'Cinzel',Georgia,serif;font-size:clamp(2rem,4.4vw,3rem);font-weight:700;line-height:1.18;color:#f4dca7;text-shadow:0 2px 4px #0008;letter-spacing:.01em;}
.hero-heading p{color:#d4c8b2;font-size:1rem;margin-top:6px;line-height:1.4;}
.calculator-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;margin-bottom:18px;}
.calculator-card{text-decoration:none;display:flex;align-items:center;gap:12px;width:100%;min-height:112px;text-align:left;border:1px solid #a88a51;background:linear-gradient(145deg,#493a24,#28231d 60%);border-radius:10px;color:#f1ddb1;padding:18px 15px;box-shadow:0 4px 13px #0005,inset 0 1px 0 #d7b56b33;cursor:pointer;position:relative;transition:background .17s,border-color .17s,box-shadow .17s;}
.calculator-card:hover{background:linear-gradient(145deg,#614b2b,#332a1e 70%);border-color:#e3c483;box-shadow:0 6px 19px #0008;}
.calculator-card:focus-visible{outline:3px solid #f0d69a;outline-offset:3px;}
.item-icon{width:53px;height:53px;color:#d6b97d;flex-shrink:0;filter:drop-shadow(0 1px 2px #0006);}
.action-copy{min-width:0;flex:1;display:flex;flex-direction:column;gap:5px;}
.action-copy strong{font-size:1.08rem;line-height:1.26;letter-spacing:.005em;font-weight:700;}
.action-copy small{font-size:.77rem;line-height:1.35;color:#d3c5aa;}
.card-arrow{width:22px;height:22px;flex-shrink:0;color:#d5b575;margin-left:auto;}
.workshop-notice{display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;background:#2e281e;border:1px solid #5b4b31;border-radius:6px;color:#cbbda1;font-size:.79rem;padding:9px 11px;margin:0 0 15px;line-height:1.45;}
.workshop-notice button{color:#f0d69a;font-size:1.2rem;line-height:1;min-width:28px;min-height:28px;flex-shrink:0;border-radius:4px;}
.secondary-actions{display:flex;flex-wrap:wrap;gap:9px;align-items:center;justify-content:center;font-size:.85rem;margin:3px 0 12px;}
.project-actions{display:flex;gap:9px;align-items:center;flex-wrap:wrap;justify-content:center;}
.secondary-actions button{color:#e3c483;text-decoration:underline;text-underline-offset:3px;min-height:34px;}
.secondary-actions button:focus-visible,.workshop-notice button:focus-visible{outline:2px solid #e3c483;outline-offset:2px;}
.separator{color:#786648;}
.maintainer{color:#b7ac98;font-size:.74rem;line-height:1.4;}
@media(max-width:650px){#homepage{padding:86px 13px 36px;}.home-hero{padding:20px 15px 17px}.hero-heading{margin-bottom:17px}.calculator-actions{grid-template-columns:1fr;gap:10px;margin-bottom:15px}.calculator-card{min-height:90px;padding:13px 12px}.item-icon{width:45px;height:45px}.action-copy strong{font-size:1.05rem}.secondary-actions{gap:5px 9px}.workshop-notice{font-size:.77rem}}
@media(prefers-reduced-motion:reduce){.calculator-card{transition:none}}
</style>
