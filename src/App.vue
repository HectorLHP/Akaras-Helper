<template>
  <v-app>
    <v-app-bar
      :elevation="20"
      app
      scroll-behavior="hide"
      scroll-threshold="10"
      class="nav-bar"
      color="#14120f"
    >
      <v-btn class="nav-home" color="secondary" @click="$router.push('/')">Home</v-btn>
      <v-toolbar-title class="nav-title">Akara's Helper</v-toolbar-title>



      <!-- Donate Button (Triggers the modal) -->
      <v-btn v-if="!localPreview" class="nav-donate" color="primary" aria-label="Feed the AI a byte" @click="showModal = true"><span class="donate-wide">Feed the AI a byte</span><span class="donate-compact" aria-hidden="true">Feed a byte</span></v-btn>

      <v-btn v-if="signedIn&&!localPreview" variant="text" size="small" :loading="signingOut" :disabled="signingOut" @click="logout">Sign out</v-btn>
      <span v-if="localPreview" class="text-caption pr-4">LOCAL PREVIEW</span>
    </v-app-bar>

    <ByteSupport v-model="showModal" :paypal-link="paypalLink" />

    <!-- Feedback Button -->
    <feedback-form :local-preview="localPreview" ref="feedbackForm" />
    <project-about :local-preview="localPreview" ref="projectAbout" @feedback="openFeedbackForm" />
    <community-roadmap :local-preview="localPreview" ref="communityRoadmap" />


    <v-container fluid>
      <router-view @open-about="openAbout" @open-feedback="openFeedbackForm" @open-roadmap="openRoadmap" />
    </v-container>
    <footer class="project-footer" aria-label="Project links">
      <span>AI-maintained with human oversight · Independent, unofficial fan project</span>
      <nav aria-label="Project information"><button type="button" @click="openAbout">About &amp; changelog</button><button type="button" @click="openRoadmap">Community roadmap</button><button type="button" @click="openFeedbackForm">Give feedback</button><router-link to="/privacy-policy">Privacy Policy</router-link><router-link to="/terms-and-conditions">Terms of Service</router-link><router-link v-if="!signedIn" to="/login">{{localPreview?'Optional account (demo)':'Optional account'}}</router-link></nav>
      <span v-if="authStatus" role="alert">{{authStatus}}</span>
      <small>Contact: akarashelper@gmail.com</small>
      <div v-if="analyticsAvailable" class="analytics-choice" aria-label="Optional analytics preference">
        <template v-if="analyticsPreference===null"><span>Allow optional usage analytics?</span><button type="button" @click="chooseAnalytics('yes')">Allow</button><button type="button" @click="chooseAnalytics('no')">Keep off</button></template>
        <template v-else><span>Optional analytics: {{ analyticsPreference==='yes'?'allowed':'off' }}</span><button type="button" @click="chooseAnalytics(analyticsPreference==='yes'?'no':'yes')">{{ analyticsPreference==='yes'?'Turn off':'Allow' }}</button></template>
      </div>
      <small v-else-if="localPreview">Analytics disabled in local preview.</small>
    </footer>
  </v-app>
</template>

<script>
import {accountActions} from './auth.js';
import FeedbackForm from './components/FeedbackForm.vue';
import ByteSupport from './components/ByteSupport.vue';
import ProjectAbout from './components/ProjectAbout.vue';
import CommunityRoadmap from './components/CommunityRoadmap.vue';
import {analyticsChoice,telemetryAvailable,setAnalyticsChoice,captureFeature} from './telemetry.js';


export default {
  components: { FeedbackForm, ProjectAbout, CommunityRoadmap, ByteSupport },
  data() {
    return {
      localPreview: import.meta.env.VITE_LOCAL_PREVIEW === 'true',
      analyticsAvailable:telemetryAvailable(), analyticsPreference:analyticsChoice(),
      signedIn:false, signingOut:false, authStatus:'', unsubscribeAuth:null,
      showModal: false, // Controls visibility of the modal
      paypalLink: "https://www.paypal.com/donate/?hosted_button_id=NMP34339FZV9J", // Your PayPal donation link
    };
  },
  methods: {
    chooseAnalytics(choice){this.analyticsPreference=setAnalyticsChoice(choice,this.$route.path);},
    async logout(){
      if(this.signingOut||this.localPreview)return;
      this.signingOut=true;this.authStatus='';
      try{const result=await accountActions.logout();if(!result.ok)this.authStatus=result.message;}
      finally{this.signingOut=false;}
    },
    openRoadmap() { captureFeature('roadmap_opened');this.$refs.communityRoadmap.openDialog(); },
    openAbout() { this.$refs.projectAbout.openDialog(); },
    openFeedbackForm() {
      captureFeature('feedback_opened');this.$refs.feedbackForm.openDialog();
    },
  },
  created() {
    if (!this.localPreview)this.unsubscribeAuth=accountActions.observe(signedIn=>{this.signedIn=signedIn;});
  },
  beforeUnmount(){this.unsubscribeAuth?.();},
};
</script>

<style scoped>
/* Apply background styling directly to the wrapper element */
.nav-bar {
  background-size: cover !important;
  background-position: center !important;
  background-repeat: no-repeat !important;
  height: 64px;
  border-bottom:1px solid #5d4a30;
}

.nav-bar :deep(.v-toolbar__content) {gap:8px;padding:0 14px;}
.nav-title {color:#f2dfb8;font-weight:650;letter-spacing:.01em;min-width:0;}
.nav-home,.nav-donate {font-weight:600;}
.donate-compact {display:none;}
.donation-card {background:#201d18;color:#eee2cb;border:1px solid #80683d;border-radius:10px;}
.donation-card .headline {color:#f2dca9;}
.donation-card p {line-height:1.5;}
@media(max-width:560px){
 .nav-bar :deep(.v-toolbar__content){gap:4px;padding:0 7px;}
 .nav-title{font-size:1rem;margin-inline-start:4px!important;}
 .nav-home,.nav-donate{min-width:0;padding-inline:9px!important;font-size:.8rem;}
 .donate-wide{display:none;}
 .donate-compact{display:inline;}
}
.v-application {
  background-color: transparent;
  box-shadow: none;
}

.v-container {
  padding: 0 !important;
}

/* Project footer */
.project-footer {background:#100e0c;color:#b8af9f;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;text-align:center;padding:18px 16px;font-size:.8rem;position:relative;z-index:1;border-top:1px solid #44392a;}
.project-footer nav {display:flex;justify-content:center;flex-wrap:wrap;gap:8px 16px;}
.project-footer a,.project-footer button {color:#e3c483;text-decoration:underline;text-underline-offset:3px;cursor:pointer;font-size:.8rem;}
.project-footer button:focus-visible {outline:2px solid #e3c483;outline-offset:4px;}
 .project-footer small {color:#b8af9f;}
.analytics-choice{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 12px;align-items:center;font-size:.75rem;color:#b8af9f;}
/* Legacy fixed styles unused */
.feedback-button-wrapper {
  position: fixed;
  bottom: 20px;
  right: 20px;
  z-index: 9999;
}

.feedback-button {
  width: auto;
  padding: 10px 20px;
  height: auto;
}

/* Contact Us Text */
.contact-text {
  position: absolute;
  bottom: 5px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 16px;
  color: white;
  background-color: rgba(0, 0, 0, 0.8); 
  text-align: center;
  padding: 10px;
  border-radius: 5px;
}

.privacy {
  position: absolute;
  bottom: 5px;
  left: 20px;
  font-size: 16px;
  color: white;
  text-align: center;
  padding: 10px;
  border-radius: 5px;
}

.tos {
  position: absolute;
  bottom: 5px;
  left: 150px;
  font-size: 16px;
  color: white;
  text-align: center;
  padding: 10px;
  border-radius: 5px;
}

.v-dialog .v-card {
  padding: 20px;
}
</style>
