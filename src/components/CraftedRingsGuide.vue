<template>
  <main class="craft-guide">
    <header><p class="eyebrow">Akara's Helper • guide</p><h1>{{ page.heading }}</h1><p v-for="p in page.summary" :key="p">{{p}}</p></header>
    <article v-for="section in page.sections" :key="section.heading">
      <h2>{{section.heading}}</h2><p>{{section.text}}</p>
    </article>
    <nav aria-label="Related calculators">
      <router-link v-for="link in page.links" :key="link.href" :to="link.href">{{link.label}}</router-link>
    </nav>
    <p class="source">Recipe reference: <a href="https://classic.battle.net/diablo2exp/items/crafteditems.shtml" target="_blank" rel="noopener noreferrer">Classic Battle.net crafted items</a>. The calculator uses a modeled current D2R ruleset.</p>
  </main>
</template>
<script setup>
import {seoPages} from '../seoContent.js'
const page=seoPages['/guides/crafted-rings']
</script>
<style scoped>
.craft-guide{max-width:820px;margin:96px auto 40px;padding:24px;background:#1b1815;border:1px solid #6c5637;border-radius:12px;color:#e9dfcd;line-height:1.7}
.craft-guide h1,.craft-guide h2{font-family:Cinzel,Georgia,serif;color:#f4dca7;line-height:1.2;margin:8px 0}
.craft-guide article{margin:24px 0}
.craft-guide nav{display:flex;flex-wrap:wrap;gap:12px;margin:24px 0}
.craft-guide a{color:#e3c483;text-decoration:underline;text-underline-offset:3px}
.craft-guide .source{font-size:.85rem;color:#d4c8b2}
</style>
