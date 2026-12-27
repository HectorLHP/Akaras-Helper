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
    <p>Optional usage analytics are off by default. Visitors can allow or decline them through the footer and withdraw permission there at any time. With permission, the app records pageviews, calculator type and whether a calculation was valid, mascot activity, roadmap and feedback openings, and support-link clicks. A random browser identifier is stored to estimate returning browsers and rotates after 90 days; it is not an account ID, email address or IP-based identifier. Turning analytics off removes that identifier from your browser. Feedback submission is a separate intentional action through PostHog, even when pageview analytics are off (browser privacy signals can still block submission). A generated event identifier and basic transport metadata may be used; network services may receive your IP address. The app disables automatic click/input recording, session replay, person profiles and default PostHog identifier storage, and strips full URLs, query strings and referrers from event properties. No calculator item stats are included in the explicit analytics payload.</p>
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
<style scoped>
.policy-shell{max-width:860px;margin:0 auto;padding:86px 17px 48px!important;min-height:100vh;color:#ece7dd;background:#16130f;}
.policy-card{background:#201d18;color:#ece7dd;border:1px solid #655437;padding:8px;}.policy-card h1{font-size:1.55rem;white-space:normal;color:#f2ddac;}
.kicker{font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;color:#e3c483;margin-bottom:4px;}
.draft{padding:12px;background:#342b1b;color:#ecd19d;border-radius:6px;}
h2{color:#e3c483;font-size:1.08rem;margin:22px 0 8px;}p{line-height:1.6;margin-bottom:12px;}a{color:#ead0a3;overflow-wrap:anywhere;}
</style>
