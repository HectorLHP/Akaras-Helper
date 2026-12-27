import test from 'node:test'
import assert from 'node:assert/strict'
import {validateAccount,createAccountActions,demoDetails,resetConfirmation} from '../src/accountLogic.js'
const fields={email:'demo@example.invalid',password:'ExampleOnly123!',confirmation:'ExampleOnly123!'}
test('register validates confirmation and minimum; login accepts legacy password',()=>{
 assert.equal(validateAccount('register',fields).ok,true)
 assert.equal(validateAccount('register',{...fields,confirmation:'other'}).errors.confirmation,'Passwords do not match.')
 assert.equal(validateAccount('register',{...fields,password:'a',confirmation:'a'}).ok,false)
 assert.equal(validateAccount('login',{...fields,password:'a'}).ok,true)
 assert.equal(validateAccount('reset',{email:fields.email}).ok,true)
 assert.equal(validateAccount('login',{email:'no email',password:'a'}).ok,false)
})
test('demo prevents ordinary addresses/passwords and never calls injected SDK',async()=>{
 let calls=0
 const unexpected=()=>{calls++;throw Error('unexpected')}
 const action=createAccountActions({getAuth:unexpected,login:unexpected,register:unexpected,reset:unexpected,signOut:unexpected,observe:unexpected})
 for(const mode of ['login','register','reset'])assert.equal((await action.run(mode,fields,{demo:true})).demo,true)
 assert.equal((await action.run('login',{...fields,email:'example@example.com'},{demo:true})).ok,false)
 assert.equal((await action.run('login',{...fields,password:'not-demo'},{demo:true})).ok,false)
 assert.equal(calls,0)
})
test('supported Firebase actions go through mock adapter only, reset sends only email',async()=>{
 const calls=[], instance={synthetic:true}
 const record=mode=>async(...args)=>{calls.push([mode,...args])}
 const action=createAccountActions({getAuth:()=>instance,login:record('login'),register:record('register'),reset:record('reset'),signOut:record('logout'),observe:(_a,cb)=>{cb({fakeUser:true});return ()=>{}}})
 for(const mode of ['login','register','reset'])assert.equal((await action.run(mode,fields)).ok,true)
 assert.deepEqual(calls,[['login',instance,fields.email,fields.password],['register',instance,fields.email,fields.password],['reset',instance,fields.email]])
 assert.equal((await action.logout()).ok,true)
 action.observe(v=>assert.equal(v,true))
})
test('reset responses do not disclose account existence; network errors do not claim email was sent',async()=>{
 const actionFor=code=>createAccountActions({getAuth:()=>({}),reset:async()=>{throw {code,message:'sensitive backend detail'}}})
 const missing=await actionFor('auth/user-not-found').run('reset',fields)
 assert.deepEqual(missing,{ok:true,message:resetConfirmation})
 const failed=await actionFor('auth/network-request-failed').run('reset',fields)
 assert.equal(failed.ok,false)
 assert.doesNotMatch(failed.message,/sensitive|user-not-found|sent/)
})
test('missing service and SDK errors preserve guest access, do not show raw details',async()=>{
 const unavailable=createAccountActions({getAuth:()=>null})
 assert.match((await unavailable.run('login',fields)).message,/guest/)
 unavailable.observe(v=>assert.equal(v,false))
 const action=createAccountActions({getAuth:()=>({}),login:async()=>{throw Error('credential data')},register:async()=>{throw Error('account exists')}})
 assert.doesNotMatch((await action.run('login',fields)).message,/credential data/)
 assert.doesNotMatch((await action.run('register',fields)).message,/account exists/)
})
