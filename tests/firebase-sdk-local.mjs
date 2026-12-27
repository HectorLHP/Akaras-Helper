import {initializeApp,deleteApp} from 'firebase/app'
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword,signInWithEmailAndPassword,onAuthStateChanged,sendPasswordResetEmail,signOut} from 'firebase/auth'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
const email='sdktest@example.invalid',password='ExampleOnly123!'
const encode=o=>Buffer.from(JSON.stringify(o)).toString('base64url')
const now=Math.floor(Date.now()/1000)
const token=encode({alg:'none',typ:'JWT'})+'.'+encode({sub:'synthetic-uid',user_id:'synthetic-uid',iat:now,exp:now+3600,email,email_verified:true,aud:'demo-akara',iss:'https://securetoken.google.com/demo-akara'})+'.'
const paths=[]
const server=createServer(async(req,res)=>{
 let raw='';for await(const chunk of req)raw+=chunk
 const data=JSON.parse(raw||'{}');const path=req.url.split('?')[0];paths.push(path)
 res.setHeader('Content-Type','application/json')
 if(path.endsWith('accounts:signUp')||path.endsWith('accounts:signInWithPassword')){
  assert.equal(data.email,email);assert.equal(data.password,password)
  return res.end(JSON.stringify({localId:'synthetic-uid',email,idToken:token,refreshToken:'synthetic-refresh',expiresIn:'3600',registered:true}))
 }
 if(path.endsWith('accounts:lookup'))return res.end(JSON.stringify({users:[{localId:'synthetic-uid',email,emailVerified:true,createdAt:String(now*1000),lastLoginAt:String(now*1000)}]}))
 if(path.endsWith('accounts:sendOobCode')){assert.equal(data.email,email);assert.equal(data.requestType,'PASSWORD_RESET');return res.end(JSON.stringify({email}))}
 res.statusCode=400;res.end(JSON.stringify({error:{message:'UNSUPPORTED_LOCAL_MOCK_REQUEST'}}))
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const app=initializeApp({apiKey:'synthetic-key',authDomain:'localhost',projectId:'demo-akara'},'local-auth-test')
try{
 const auth=getAuth(app)
 connectAuthEmulator(auth,'http://127.0.0.1:'+server.address().port,{disableWarnings:true})
 const observed=[];const stop=onAuthStateChanged(auth,user=>observed.push(user?.uid||null))
 const user=(await createUserWithEmailAndPassword(auth,email,password)).user
 assert.equal(user.uid,'synthetic-uid')
 await signOut(auth);assert.equal(auth.currentUser,null)
 assert.equal((await signInWithEmailAndPassword(auth,email,password)).user.uid,'synthetic-uid')
 await sendPasswordResetEmail(auth,email)
 await signOut(auth)
 stop()
 assert.ok(observed.includes('synthetic-uid'));assert.ok(observed.includes(null))
 for(const route of ['accounts:signUp','accounts:signInWithPassword','accounts:sendOobCode'])assert.ok(paths.some(p=>p.endsWith(route)))
 console.log('Firebase SDK 13.5.1 actual Auth calls passed using localhost-only mocked emulator routes; no email or real account.')
}finally{await deleteApp(app);await new Promise(resolve=>server.close(resolve))}
