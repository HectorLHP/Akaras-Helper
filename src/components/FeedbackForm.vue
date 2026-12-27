<template>
  <v-dialog v-model="dialog" max-width="500px" :persistent="submitting">
    <v-card theme="dark" class="feedback-card">
      <v-card-title class="headline">Share an idea or bug</v-card-title>
      <v-card-text>
        <p class="feedback-context">Feedback may be reviewed with AI assistance to help improve Akara's. Please include game-related details only, not personal information, account credentials, or private conversation text. We cannot promise a particular change or reply.</p>
        <p v-if="!availability.ok" class="demo-note" role="status" data-testid="feedback-unavailable">{{availability.reason}} You can email <a href="mailto:akarashelper@gmail.com">akarashelper@gmail.com</a>.</p>
        <template v-else>
          <p class="feedback-context">Your message, category, limited route and random event identifiers are sent through PostHog. This is separate from optional pageview analytics.</p>
          <v-form ref="feedbackForm" @submit.prevent="submitFeedback">
            <v-textarea v-model="feedback.message" label="Your Feedback" :rules="[rules.required,rules.length]" :disabled="submitting" maxlength="3000" counter variant="outlined" required />
            <v-select v-model="feedback.type" :items="feedbackTypes" label="Type" :rules="[rules.required]" :disabled="submitting" variant="outlined" />
          </v-form>
        </template>
        <p v-if="status" :role="success?'status':'alert'" :class="['demo-note',{'success':success}]" data-testid="feedback-status">{{status}}</p>
      </v-card-text>
      <v-card-actions>
        <v-btn v-if="availability.ok" color="primary" @click="submitFeedback" :loading="submitting" :disabled="!feedback.message.trim() || !feedback.type || submitting">{{retry?'Retry':'Submit'}}</v-btn>
        <v-btn v-if="feedback.message || feedback.type" text :disabled="submitting" @click="resetForm">Discard draft</v-btn>
        <v-btn text :disabled="submitting" @click="closeDialog">Close</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
<script>
import {feedbackCategories} from '../analytics.js'
import {submitFeedback,feedbackStatus,clearFeedbackDraft} from '../telemetry.js'
export default {
 props:{localPreview:{type:Boolean,default:false}},
 data(){return{
  dialog:false,submitting:false,availability:{ok:false,reason:''},
  status:'',success:false,retry:false,
  feedback:{message:'',type:''},feedbackTypes:feedbackCategories,
  rules:{required:v=>!!String(v||'').trim()||'This field is required.',length:v=>String(v||'').length<=3000||'Keep feedback under 3,000 characters.'}
 }},
 methods:{
  openDialog(){this.availability=feedbackStatus();if(this.success){this.status="";this.success=false}this.dialog=true},
  closeDialog(){if(!this.submitting)this.dialog=false},
  resetForm(){
   this.feedback={message:'',type:''};this.status='';this.success=false;this.retry=false;clearFeedbackDraft()
   this.$refs.feedbackForm?.resetValidation()
  },
  async submitFeedback(){
   if(this.submitting||!this.availability.ok)return
   this.submitting=true;this.status='';this.success=false;this.retry=false
   try{
    const validation=await this.$refs.feedbackForm.validate()
    if(!validation.valid){this.status='Please fill in both required fields.';return}
    const result=await submitFeedback(this.feedback.message,this.feedback.type,this.$route.path)
    if(result.state==='acknowledged'){
     this.resetForm();this.status='Thank you. The feedback service acknowledged receipt. Review is not guaranteed.';this.success=true
    }else{
     this.retry=true
     this.status=result.state==='blocked'?'Feedback is blocked or unavailable. Your text is still here.':
      'We could not confirm receipt. Your text is still here; you can retry. The first request may already have arrived.'
    }
   }catch{
    this.retry=true;this.status='We could not confirm receipt. Your text is still here; you can retry.'
   }finally{this.submitting=false}
  }
 }
}
</script>
<style scoped>
.feedback-card {background:#201d18;color:#ece7dd;border:1px solid #8c713a;} .feedback-card .headline {color:#f2ddac;}
.feedback-context {font-size:.86rem;line-height:1.5;margin-bottom:12px;}
.demo-note {font-size:.86rem;line-height:1.5;padding:10px;border-radius:6px;background:#342b1b;color:#ecd19d;margin-bottom:14px;}
.success {color:#d4e7b4;background:#27311e;}
</style>
