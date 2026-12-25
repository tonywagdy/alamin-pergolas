import {initializeApp} from 'firebase/app'
import {initializeFirestore,connectFirestoreEmulator} from 'firebase/firestore'
if(location.origin!=='http://127.0.0.1:18293')throw Error('loopback only')
export const app=initializeApp({projectId:'demo-alamin-security',apiKey:'demo-only'})
export const db=initializeFirestore(app,{experimentalForceLongPolling:true})
connectFirestoreEmulator(db,'127.0.0.1',18187,{mockUserToken:{sub:'demo',email:DEMO_EMAIL,email_verified:true}})
export const auth={},storage={}
