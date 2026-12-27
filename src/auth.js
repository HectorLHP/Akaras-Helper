import {initializeApp,getApps,getApp} from 'firebase/app'
import {getAuth,createUserWithEmailAndPassword,signInWithEmailAndPassword,onAuthStateChanged,sendPasswordResetEmail,signOut} from 'firebase/auth'
import {createAccountActions} from './accountLogic.js'
const localPreview=import.meta.env.VITE_LOCAL_PREVIEW==='true'
const firebaseConfig={
 apiKey:import.meta.env.VITE_FIREBASE_API_KEY,
 authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
 projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID,
 storageBucket:import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
 messagingSenderId:import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
 appId:import.meta.env.VITE_FIREBASE_APP_ID,
 measurementId:import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
}
// Missing or malformed config must not block guest calculators.
let auth=null
if(!localPreview && firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId){
 try{auth=getAuth(getApps().length?getApp():initializeApp(firebaseConfig))}catch{auth=null}
}
export {auth}
export const authAvailable=()=>!!auth
export const accountActions=createAccountActions({
 getAuth:()=>auth,register:createUserWithEmailAndPassword,login:signInWithEmailAndPassword,
 reset:sendPasswordResetEmail,signOut,observe:onAuthStateChanged
})
