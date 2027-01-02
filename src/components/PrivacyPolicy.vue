<template>
 <v-container class="policy-shell">
  <v-card theme="dark" class="policy-card">
   <v-card-title><p class="kicker">Privacy</p><h1>Privacy notice</h1></v-card-title>
   <v-card-text>
    <h2>Who operates Akara's Helper?</h2>
    <p>Akara's Helper is an independent, unofficial Diablo II fan project. AI assists research and improvement, with human oversight. The project is not affiliated with Blizzard Entertainment.</p>
    <h2>Accounts and service operation</h2>
    <p>Guest users can use the calculators without an account. If you create or sign into an account, Google Firebase Authentication handles email and password authentication and account identifiers. An explicitly requested password reset uses Firebase's reset-email service; account creation and sign-in unlock no additional current calculator features. Firebase and hosting services may process network and device data for operation and security. The app does not send your Firebase account ID or email to the feedback analytics event. Authentication can use browser storage to maintain your login.</p>
    <p><a href="https://firebase.google.com/support/privacy" target="_blank" rel="noopener noreferrer">Firebase privacy and security information</a>.</p>
    <h2>Analytics and feedback</h2>
    <p>We use basic, aggregate usage statistics to improve the site: page views, calculator type and whether a calculation was valid, the selected game-stat names and numeric rolls (including amulet skill bonus and resistance entry mode) from successful calculations, mascot activity, roadmap and feedback openings, and support-link clicks. You can switch usage statistics off below. We honor browser Do Not Track and Global Privacy Control, as well as any previously saved analytics refusal. There are no analytics cookies or persistent visitor identifiers; each event has a new random identifier solely for delivery. We don't track returning individuals, link events to accounts, collect keystrokes, item names or free-form calculation input, record sessions, or use this data for ads. Game-stat data is sent only when you explicitly calculate a valid item, to understand which stats and combinations are useful to players. The provider receives ordinary network metadata when requests are delivered. Our event payloads do not include an IP address and request that geographic enrichment and person profiles be disabled. Provider-side network handling and retention depend on its configuration. Feedback submission is a separate intentional action through PostHog. Your analytics preference is stored locally for this site address when browser storage is available.</p>
    <div v-if="analyticsAvailable" class="usage-choice" aria-label="Usage statistics preference">
     <span role="status">Usage statistics: {{ choice==='yes'?'on':'off' }}<span v-if="privacyBlocked"> (browser privacy setting)</span></span>
     <button v-if="!privacyBlocked" type="button" @click="choose(choice==='yes'?'no':'yes')">{{ choice==='yes'?'Turn off usage statistics':'Turn on usage statistics' }}</button>
    </div>
    <p v-else>Usage statistics are unavailable in this build.</p>
    <p>When you submit feedback, the app sends your chosen category, message and a limited route name through PostHog, with random feedback identifiers and a submission timestamp. The project owner may use AI assistance to review feedback to identify useful fixes and ideas. Do not include personal information, account information, private conversations, credentials or other sensitive material. Feedback is not promised a public reply, publication or delivery deadline. Curated suggestions may be described on the roadmap without publishing raw submissions.</p>
    <p><a href="https://posthog.com/privacy" target="_blank" rel="noopener noreferrer">PostHog privacy information</a>. The client configuration does not establish what historical events contain, service-side settings, or service retention.</p>
    <h2>Community byte counter</h2>
    <p>Feeding the optional mascot adds to a shared anonymous total using Firebase. The counter stores only the aggregate number and its last update time, not account IDs, individual click records or cookies. Firebase may process network metadata to provide the service. The number is best-effort and may not include every feed.</p>
    <h2>External links and donations</h2>
    <p>Links to game resources, software notices, or optional donation services take you to other sites with their own policies. Payments, if chosen, are handled by the destination provider (PayPal), not the calculator. </p>
    <h2>Retention, access and choices</h2>
    <p>Retention and deletion depend on the service and its configuration. For the current retention information, or to request access, correction or deletion, use the contact below. For questions about information associated with your account, feedback, or privacy requests, contact <a href="mailto:akarashelper@gmail.com">akarashelper@gmail.com</a>. </p>
   </v-card-text>
  </v-card>
 </v-container>
</template>
<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue'
import {analyticsPreferenceKey} from '../analytics.js'
import {analyticsChoice,telemetryAvailable,setAnalyticsChoice,browserPrivacyBlocked} from '../telemetry.js'
const analyticsAvailable=telemetryAvailable()
const choice=ref(analyticsChoice())
const privacyBlocked=ref(browserPrivacyBlocked())
function sync(){
 privacyBlocked.value=browserPrivacyBlocked()
 choice.value=analyticsChoice()
}
function onStorage(event){
 if(event.key===analyticsPreferenceKey||event.key===null)sync()
}
function choose(next){
 setAnalyticsChoice(next)
 sync()
}
onMounted(()=>{
 window.addEventListener('storage',onStorage)
 window.addEventListener('focus',sync)
})
onBeforeUnmount(()=>{
 window.removeEventListener('storage',onStorage)
 window.removeEventListener('focus',sync)
})
</script>
<style scoped>
.policy-shell{max-width:860px;margin:0 auto;padding:86px 17px 48px!important;min-height:100vh;color:#ece7dd;background:#16130f;}
.policy-card{background:#201d18;color:#ece7dd;border:1px solid #655437;padding:8px;}.policy-card h1{font-size:1.55rem;white-space:normal;color:#f2ddac;}
.kicker{font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;color:#e3c483;margin-bottom:4px;}
.draft{padding:12px;background:#342b1b;color:#ecd19d;border-radius:6px;}
h2{color:#e3c483;font-size:1.08rem;margin:22px 0 8px;}p{line-height:1.6;margin-bottom:12px;}a{color:#ead0a3;overflow-wrap:anywhere;}
.usage-choice{display:flex;align-items:center;flex-wrap:wrap;gap:6px 16px;border:1px solid #655437;border-radius:6px;padding:10px 12px;margin:0 0 14px;font-size:.85rem;}
.usage-choice button{color:#ead0a3;text-decoration:underline;text-underline-offset:3px;cursor:pointer;}
.usage-choice button:focus-visible{outline:2px solid #e3c483;outline-offset:4px;}
</style>
