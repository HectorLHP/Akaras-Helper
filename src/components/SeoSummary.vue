<template>
  <section class="seo-summary" aria-label="About this calculator">
    <p v-for="paragraph in page.summary" :key="paragraph">{{ paragraph }}</p>
    <nav aria-label="Related tools and guides">
      <router-link v-for="link in page.links" :key="link.href" :to="link.href">{{ link.label }}</router-link>
    </nav>
  </section>
</template>
<script setup>
defineProps({page:{type:Object,required:true}})
</script>
<style scoped>
.seo-summary{max-width:900px;margin:18px auto 0;padding:12px 16px;font-size:.82rem;line-height:1.6;color:#d4c8b2;background:#1b1815;border:1px solid #50422d;border-radius:8px;text-align:left}
.seo-summary nav{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:8px}
.seo-summary a{color:#e3c483;text-decoration:underline;text-underline-offset:3px}
</style>
