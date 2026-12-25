import {getFirestore,deleteDoc,doc,connectFirestoreEmulator} from 'firebase/firestore'
import {initializeApp} from 'firebase/app'
export * from 'firebase/firestore'
const guest=getFirestore(initializeApp({projectId:'demo-alamin-security',apiKey:'demo'},'guest'))
connectFirestoreEmulator(guest,'127.0.0.1',18187)
export {attempt as deleteDoc}
function attempt(ref){
 return deleteDoc(location.hash==='#deny'?doc(guest,ref.path):ref)
}
