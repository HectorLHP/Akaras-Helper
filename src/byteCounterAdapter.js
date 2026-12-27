import {initializeApp, getApps} from 'firebase/app'

const env=import.meta.env
const demo=env.DEV || !env.VITE_FIREBASE_API_KEY
const enabled=env.VITE_BYTE_COUNTER_ENABLED==='true' && !demo && env.VITE_LOCAL_PREVIEW!=='true'
let demoTotal=0
let counterDoc
const sdk=()=>import('firebase/firestore/lite')
async function refDoc(){
 if(!enabled || !env.VITE_FIREBASE_PROJECT_ID)throw Error('Counter unavailable')
 // A separate app has no Auth instance or persistent visitor identifier.
 const app=getApps().find(a=>a.name==='byte-counter') || initializeApp({
  apiKey:env.VITE_FIREBASE_API_KEY,projectId:env.VITE_FIREBASE_PROJECT_ID,appId:env.VITE_FIREBASE_APP_ID
 },'byte-counter')
 const {doc,getFirestore}=await sdk()
 return counterDoc ||= doc(getFirestore(app),'publicCounters','byteMascot')
}
export const counterAdapter={
 demo,
 async read(){
  if(demo)return demoTotal
  const {getDoc}=await sdk()
  const snap=await getDoc(await refDoc())
  if(!snap.exists())throw Error('Counter unavailable')
  return snap.data().total
 },
 async add(count){
  if(demo){demoTotal+=count;return}
  const {updateDoc,increment,serverTimestamp}=await sdk()
  await updateDoc(await refDoc(),{total:increment(count),updatedAt:serverTimestamp()})
 }
}
