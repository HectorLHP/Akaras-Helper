<template>
  <v-dialog v-model="dialog" max-width="500px">
    <v-card theme="dark" class="feedback-card">
      <v-card-title class="headline">Share an idea or bug</v-card-title>
      <v-card-text>
        <p class="feedback-context">Feedback may be reviewed with AI assistance to help improve Akara's. Please include game-related details only, not personal information, account credentials, or private conversation text. We cannot promise a particular change or reply.</p>
        <p v-if="localPreview" class="demo-note" role="status">Local preview: this form is a demo. Nothing is submitted, saved or sent.</p>
        <p v-else class="feedback-context">When submitted, your message and category are sent through PostHog, along with a route name and minimal SDK-generated event metadata. Email, account ID and full URL are not included by the app. This is separate from optional pageview analytics.</p>
        <v-form ref="feedbackForm" @submit.prevent>
          <v-textarea
            v-model="feedback.message"
            label="Your Feedback"
            :rules="[rules.required, rules.length]"
            maxlength="3000" counter
            outlined
            required
          ></v-textarea>
          <v-select
            v-model="feedback.type"
            :items="feedbackTypes"
            label="Type"
            :rules="[rules.required]"
            outlined
          ></v-select>
        </v-form>
      </v-card-text>
      <v-card-actions>
        <v-btn
          color="primary"
          @click="submitFeedback"
          :disabled="localPreview || !feedback.message.trim() || !feedback.type || submitting"
        >
          {{ localPreview ? 'Demo only' : 'Submit' }}
        </v-btn>
        <v-btn text @click="closeDialog">Cancel</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script>
import {feedbackCategories} from '../analytics.js';
import {submitFeedback} from '../telemetry.js';

export default {
  props:{localPreview:{type:Boolean,default:false}},
  data() {
    return {
      dialog: false,
      submitting:false,
      feedback: {
        message: '',
        type: '',
      },
      rules: {
        required: (v) => !!String(v||'').trim() || 'This field is required.',
        length: (v) => String(v||'').length <= 3000 || 'Keep feedback under 3,000 characters.'
      },
      feedbackTypes: feedbackCategories,
    };
  },
  methods: {
    openDialog() {
      this.dialog = true;
    },
    closeDialog() {
      this.dialog = false;
      this.resetForm();
    },
    resetForm() {
      this.feedback = { message: '', type: '' };
      if (this.$refs.feedbackForm) {
        this.$refs.feedbackForm.resetValidation();
      }
    },
    async submitFeedback() {
      if (this.localPreview || this.submitting) return;
      const result = await this.$refs.feedbackForm.validate();
      if(this.submitting)return;
      if (result.valid) {
        this.submitting=true;
        try {
        // Track feedback submission only here
        if(!submitFeedback(this.feedback.message,this.feedback.type,this.$route.path)){alert('Feedback service is unavailable or blocked by your browser privacy preferences. Your message has not been submitted.'); return;}

        // Notify and reset form after submission
        alert('Thank you for your feedback!');
        this.closeDialog();
        } catch {
          alert('Could not submit feedback. Please try again later.');
        } finally { this.submitting=false; }
      } else {
        alert('Please fill in all required fields.');
      }
    },
  },
};
</script>
<style scoped>
.feedback-card {background:#201d18;color:#ece7dd;border:1px solid #8c713a;} .feedback-card .headline {color:#f2ddac;}
.feedback-context {font-size:.86rem;line-height:1.5;margin-bottom:12px;}
.demo-note {font-size:.86rem;line-height:1.5;padding:10px;border-radius:6px;background:#342b1b;color:#ecd19d;margin-bottom:14px;}
</style>
