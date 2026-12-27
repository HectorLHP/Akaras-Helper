import isEmail from 'validator/lib/isEmail.js'
const modes=new Set(['login','register','reset'])
const demoEmail='demo@example.invalid'
export const demoDetails={email:demoEmail,password:'ExampleOnly123!'}
export function validateAccount(mode,fields,{demo=false}={}){
 const errors={}
 const email=typeof fields.email==='string'?fields.email.trim():''
 const password=typeof fields.password==='string'?fields.password:''
 const confirmation=typeof fields.confirmation==='string'?fields.confirmation:''
 if(!modes.has(mode))return {ok:false,errors:{form:'Unknown account action.'}}
 if(!email||email.length>254||!isEmail(email))errors.email='Enter a valid email address.'
 else if(demo&&!email.toLowerCase().endsWith('.invalid'))errors.email='For the preview, use a made-up .invalid address or the Demo details button.'
 if(mode!=='reset'){
  if(!password)errors.password='Enter a password.'
  else if(password.length>4096)errors.password='Password is too long.'
  else if(mode==='register'&&password.length<6)errors.password='Use at least six characters. Firebase may require a stronger password.'
  else if(demo&&password!==demoDetails.password)errors.password='Use the provided demo password, not a real password.'
 }
 if(mode==='register'&&confirmation!==password)errors.confirmation='Passwords do not match.'
 return {ok:!Object.keys(errors).length,errors,email,password}
}
const messages={
 login:'Sign-in could not be completed. Check your details and try again.',
 register:'Registration could not be completed. Check your details or try signing in.',
 reset:'Password reset could not be requested. Please try again later.',
}
export const resetConfirmation='If an account can receive a reset email at that address, check the inbox and spam folder.'
// SDK functions are injected here so validation and failure mapping can be
// exercised using synthetic local mocks with no Firebase contact.
export function createAccountActions({getAuth,register,login,reset,signOut,observe}){
 const run=async(mode,fields,{demo=false}={})=>{
  const valid=validateAccount(mode,fields,{demo})
  if(!valid.ok)return {ok:false,errors:valid.errors}
  if(demo)return {ok:true,demo:true,message:'Demo form validated. No account action or email was sent.'}
  const instance=getAuth()
  if(!instance)return {ok:false,message:'Account service is unavailable. You can still use the calculators as a guest.'}
  try{
   if(mode==='login')await login(instance,valid.email,valid.password)
   if(mode==='register')await register(instance,valid.email,valid.password)
   if(mode==='reset')await reset(instance,valid.email)
   return {ok:true,message:mode==='reset'?resetConfirmation:mode==='register'?'Account created. The calculators remain available without an account.':'Signed in.'}
  }catch(error){
   // Do not expose account existence through our UI: older Firebase projects
   // may return user-not-found; network outages are not a success message.
   if(mode==='reset'&&error?.code==='auth/user-not-found')return {ok:true,message:resetConfirmation}
   return {ok:false,message:messages[mode]}
  }
 }
 return {
  run,
  async logout(){
   const instance=getAuth()
   if(!instance)return {ok:false,message:'Account service unavailable.'}
   try{await signOut(instance);return {ok:true}}catch{return {ok:false,message:'Could not sign out. Please try again.'}}
  },
  observe(callback){
   const instance=getAuth()
   if(!instance){callback(false);return ()=>{}}
   return observe(instance,user=>callback(!!user),()=>callback(false))
  }
 }
}
