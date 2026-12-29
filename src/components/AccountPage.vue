<template>
 <main class="account-page">
  <section class="account-card" aria-labelledby="account-title">
   <p class="kicker">Optional account</p>
   <h1 id="account-title">{{ title }}</h1>
   <p class="intro">All current calculators are free to use as a guest. An account is optional and unlocks no additional calculator features today.</p>
   <router-link class="guest" to="/home">Continue as guest</router-link>
   <div class="divider"/>
   <p v-if="localPreview" class="preview-note" role="status">Local preview: this is a form demo only. Use the made-up demo details. No sign-in, account creation or email occurs.</p>
   <p v-else-if="!available" class="preview-note" role="status">Account service is unavailable. Guest calculators are still available.</p>
   <v-btn v-if="localPreview" variant="outlined" color="primary" size="small" class="demo-button" :disabled="busy" @click="fillDemo">Use demo details</v-btn>
   <form @submit.prevent="submit" novalidate>
    <label for="account-email">Email address</label>
    <input id="account-email" ref="emailInput" v-model="email" :disabled="busy" type="email" maxlength="254" :autocomplete="localPreview?'off':'email'" :aria-invalid="!!errors.email" :aria-describedby="errors.email?'email-error':undefined" required />
    <p v-if="errors.email" id="email-error" class="field-error">{{ errors.email }}</p>
    <template v-if="mode!=='reset'">
      <label for="account-password">Password</label>
      <div class="password-field"><input id="account-password" ref="passwordInput" v-model="password" :disabled="busy" :type="showPassword?'text':'password'" :autocomplete="localPreview?'off':mode==='register'?'new-password':'current-password'" maxlength="4096" :aria-invalid="!!errors.password" :aria-describedby="errors.password?'password-error':undefined" required /><button type="button" :disabled="busy" :aria-label="showPassword?'Hide password':'Show password'" :aria-pressed="showPassword" @click="showPassword=!showPassword">{{showPassword?'Hide':'Show'}}</button></div>
      <p v-if="errors.password" id="password-error" class="field-error">{{ errors.password }}</p>
      <p v-if="mode==='register'" class="field-hint">Use a unique password with at least six characters. The service may require a stronger password.</p>
    </template>
    <template v-if="mode==='register'">
      <label for="account-confirmation">Confirm password</label>
      <div class="password-field"><input id="account-confirmation" ref="confirmationInput" v-model="confirmation" :disabled="busy" :type="showConfirmation?'text':'password'" :autocomplete="localPreview?'off':'new-password'" maxlength="4096" :aria-invalid="!!errors.confirmation" :aria-describedby="errors.confirmation?'confirmation-error':undefined" required /><button type="button" :disabled="busy" :aria-label="showConfirmation?'Hide confirmation':'Show confirmation'" :aria-pressed="showConfirmation" @click="showConfirmation=!showConfirmation">{{showConfirmation?'Hide':'Show'}}</button></div>
      <p v-if="errors.confirmation" id="confirmation-error" class="field-error">{{ errors.confirmation }}</p>
      <p class="field-hint">Read the <router-link to="/privacy-policy">privacy notice</router-link> and <router-link to="/terms-and-conditions">terms of use</router-link>.</p>
    </template>
    <p v-if="mode==='reset'" class="field-hint">Request a reset link for the email address you used. We won't confirm whether that account exists.</p>
    <p v-if="message" :class="['status',failed?'failed':'']" :role="failed?'alert':'status'" data-testid="account-status">{{message}}</p>
    <v-btn type="submit" block color="primary" :loading="busy" :disabled="busy||(!localPreview&&!available)" class="submit">{{ submitLabel }}</v-btn>
   </form>
   <nav class="account-links" aria-label="Account options">
    <router-link v-if="mode!=='login'" to="/login">Already have an account? Sign in</router-link>
    <router-link v-if="mode!=='register'" to="/register">Create an optional account</router-link>
    <router-link v-if="mode!=='reset'" to="/reset-password">Forgot password?</router-link>
   </nav>
  </section>
 </main>
</template>
<script setup>
import {computed,ref,watch,nextTick,onUnmounted} from 'vue'
import {useRouter} from 'vue-router'
import {accountActions,authAvailable} from '../auth.js'
import {demoDetails,validateAccount} from '../accountLogic.js'
const props=defineProps({mode:{type:String,default:'login'}})
const router=useRouter()
const localPreview=import.meta.env.VITE_LOCAL_PREVIEW==='true', available=authAvailable()
const email=ref(''),password=ref(''),confirmation=ref('')
const showPassword=ref(false),showConfirmation=ref(false),busy=ref(false)
const errors=ref({}),message=ref(''),failed=ref(false)
const emailInput=ref(null),passwordInput=ref(null),confirmationInput=ref(null)
let generation=0
const title=computed(()=>({login:'Sign in',register:'Create an account',reset:'Reset your password'})[props.mode])
const submitLabel=computed(()=>localPreview?'Test '+({login:'sign-in',register:'registration',reset:'reset request'})[props.mode]:({login:'Sign in',register:'Create account',reset:'Send reset link'})[props.mode])
function clearSecrets(){password.value='';confirmation.value='';showPassword.value=false;showConfirmation.value=false}
function fillDemo(){email.value=demoDetails.email;password.value=demoDetails.password;confirmation.value=demoDetails.password;errors.value={};message.value=''}
watch(()=>props.mode,()=>{generation++;busy.value=false;clearSecrets();errors.value={};message.value='';failed.value=false})
onUnmounted(()=>{generation++;clearSecrets();email.value=''})
async function submit(){
 if(busy.value)return
 failed.value=false;message.value=''
 const mode=props.mode,fields={email:email.value,password:password.value,confirmation:confirmation.value}
 const valid=validateAccount(mode,fields,{demo:localPreview})
 errors.value=valid.errors
 if(!valid.ok){await nextTick();(valid.errors.email?emailInput.value:valid.errors.password?passwordInput.value:confirmationInput.value)?.focus();return}
 busy.value=true
 const request=++generation
 try{
  const result=await accountActions.run(mode,fields,{demo:localPreview})
  if(request!==generation)return
  failed.value=!result.ok;message.value=result.message||'Check the form and try again.'
  errors.value=result.errors||{}
  clearSecrets()
  if(result.ok&&!result.demo&&mode!=='reset'){email.value='';await router.push('/home')}
 }catch{
  if(request===generation){failed.value=true;message.value='Account action could not be completed. Please try again.';clearSecrets()}
 }finally{if(request===generation)busy.value=false}
}
</script>
<style scoped>
.account-page {min-height:100vh;padding:90px 18px 50px;display:flex;align-items:flex-start;justify-content:center;background:linear-gradient(135deg,rgba(16,13,10,.85),rgba(20,18,15,.9)),url('/images/d2background1.webp') center/cover;color:#ece7dd}
.account-card{max-width:430px;width:100%;padding:23px;background:#201d18;border:1px solid #796443;border-radius:11px;box-shadow:0 10px 35px rgba(0,0,0,.4)}
.kicker{font-size:.75rem;color:#e3c483;text-transform:uppercase;letter-spacing:.1em;font-weight:700}
h1{font-size:1.7rem;line-height:1.25;color:#f2ddac;margin:5px 0 12px}
.intro,.preview-note,.field-hint,.status{font-size:.88rem;line-height:1.55}
.guest{display:block;text-align:center;background:#393022;border:1px solid #a48348;color:#f2ddac;padding:11px;margin:15px 0;border-radius:6px;text-decoration:none;font-weight:600}
.divider{border-top:1px solid #514432;margin:16px 0}
.preview-note{padding:10px;background:#342b1b;color:#ecd19d;border-radius:5px;margin-bottom:12px}
.demo-button{margin-bottom:12px}
form label{display:block;font-size:.86rem;color:#e1d4ba;font-weight:600;margin:11px 0 5px}
input{width:100%;min-width:0;background:#2d2924;color:#fff;border:1px solid #77684f;border-radius:6px;outline:none;padding:11px 10px;font:inherit;line-height:1.35}
input:focus{border-color:#e3c483;box-shadow:0 0 0 2px #a4834860}
input[aria-invalid="true"]{border-color:#eaa28b}
.password-field{display:flex;align-items:stretch;border:1px solid #77684f;border-radius:6px;overflow:hidden;background:#2d2924}
.password-field:focus-within{border-color:#e3c483;box-shadow:0 0 0 2px #a4834860}
.password-field input{flex:1;border:0}
.password-field button{color:#e3c483;background:#39332b;padding:0 12px;font-size:.8rem;flex-shrink:0}
.field-error{color:#ffb99f;font-size:.8rem;margin:5px 0}
.field-hint{color:#c5b99f;margin:8px 0;font-size:.78rem}
.field-hint a,.account-links a{color:#e3c483;text-underline-offset:3px}
.status{background:#333025;color:#ead6a3;border-radius:6px;padding:10px;margin:10px 0}
.status.failed{background:#39251f;color:#ffb99f}
.submit{margin-top:15px}
.account-links{display:flex;flex-direction:column;gap:9px;margin-top:18px;font-size:.85rem}
@media(max-width:480px){.account-card{padding:17px}.account-page{padding:78px 14px 32px}h1{font-size:1.48rem}}
</style>
