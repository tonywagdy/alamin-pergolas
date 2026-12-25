import {Contact} from '../src/components/Contact'
import {collection,getDocs,deleteDoc} from 'firebase/firestore'
function fill(input,value){
 Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,value)
 input.dispatchEvent(new Event('input',{bubbles:true}))
}
async function contactTest(){
 const before=await getDocs(collection(db,'leads'))
 createRoot(document.querySelector('main')).render(<Contact/>)
 await until(()=>document.querySelector('#customer-name'),'contact')
 for(const [id,value] of [['name','Demo'],['phone','01000000000'],['city','Demo']]){
   fill(document.querySelector('#customer-'+id),value)
   await new Promise(r=>setTimeout(r,30))
 }
 const form=document.querySelector('form')
 form.requestSubmit()
 if(body().includes('تم استلام'))throw Error('missing consent')
 document.querySelector('input[type=checkbox]').click()
 await disableNetwork(db)
 form.requestSubmit();form.requestSubmit()
 await until(()=>form.getAttribute('aria-busy')==='true'&&!body().includes('تم استلام'),'offline wait')
 await enableNetwork(db)
 await until(()=>body().includes('تم استلام طلبك بنجاح'),'confirmed')
 const after=await getDocs(collection(db,'leads'))
 const added=after.docs.filter(d=>!before.docs.some(row=>row.id===d.id))
 if(added.length!==1||added[0].data().name!=='Demo')throw Error('duplicate')
 await deleteDoc(added[0].ref)
 log('PASS')
}
import {prepareMedia} from '../src/utils/galleryMedia'
import {getLocalBlob, saveLocalBlob, enqueueDelete,runSyncQueue,STORAGE_KEYS} from '../src/utils/gallerySync'
async function mediaTest(){
 const canvas=document.createElement('canvas')
 canvas.width=960;canvas.height=540
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 const files=new Map()
 const put=async (path,file)=>{files.set(path,file);return 'https://example.invalid/'+path}
 const count=location.hash==='#media-small'?1:100
 for(let i=0;i<count;i++){
  const result=await prepareMedia('proj_demo_'+i,blob,put)
  if(JSON.stringify(result).includes('data:'))throw Error('inline')
 }
 if(files.size!==count*2)throw Error('paths')
 const small=await createImageBitmap(files.get('gallery/proj_demo_0/thumb.webp'))
 if(small.width!==480||small.height!==270)throw Error('scale')
 small.close()
 log(count+' pairs OK')
 const id='proj_cache'
 const ref=doc(db,'gallery',id)
 await setDoc(ref,{title:'Demo',image:'test'})
 await saveLocalBlob(id,blob)
 localStorage.setItem(STORAGE_KEYS.GALLERY,JSON.stringify([{id,localBlobId:id,syncStatus:'synced'}]))
 await disableNetwork(db)
 await enqueueDelete(id,true)
 if(!await getLocalBlob(id))throw Error('early removal')
 log('blob retained')
 await enableNetwork(db)
 const queue=JSON.parse(localStorage.getItem(STORAGE_KEYS.DELETE_QUEUE))
 queue[0].nextRetryTime=Date.now()+120000
 localStorage.setItem(STORAGE_KEYS.DELETE_QUEUE,JSON.stringify(queue))
 await runSyncQueue(true)
 await until(()=>JSON.parse(localStorage.getItem(STORAGE_KEYS.DELETE_QUEUE)).length===0,'drained')
 if(await getLocalBlob(id)||(await getDocFromServer(ref)).exists())throw Error('not deleted')
 log('PASS')
}
import React from 'react'
import {createRoot} from 'react-dom/client'
import Admin from '../src/components/AdminPortal'
import {db} from './demo-store'
import {doc,setDoc,getDocFromServer,disableNetwork,enableNetwork,serverTimestamp} from 'firebase/firestore'
const log=m=>document.querySelector('pre').textContent+=' | '+m
const body=()=>document.querySelector('main').textContent
const button=text=>[...document.querySelectorAll('button')].find(b=>b.textContent.includes(text))
async function until(fn,msg){
 const end=Date.now()+12000
 while(!fn()){if(Date.now()>end)throw Error(msg);await new Promise(r=>setTimeout(r,60))}
 log(msg+' OK')
}
async function run(){
 const data={name:'DEMO',phone:'01000000000',service:'برجولة حديقة وفلل',status:'new',createdAt:serverTimestamp(),privacyConsent:true,landingPage:'home',city:'demo',message:'REMOTE_ONE'}
 const ref=doc(db,'leads','cloud')
 const mode=location.hash.slice(1)
 if(mode!=='watch')await setDoc(ref,data)
 log('seed')
 const key='alamin_local_leads'
 const raw=JSON.stringify(['cloud','legacy','','',undefined,'legacy'].map((id,i)=>({...data,id,createdAt:'2025-01-01',message:'LOCAL_'+i})))
 if(mode!=='watch')localStorage.setItem(key,mode==='corrupt'?'{bad':raw)
 if(mode==='scale'){
   localStorage.setItem(key,JSON.stringify(Array.from({length:1000},(_,i)=>({...data,id:'d'+i,name:'Row'+i,message:'local',createdAt:'2025-01-01'}))))
   location.hash='scale'
 }

 createRoot(document.querySelector('main')).render(<Admin onBackToPublicSite={()=>{}}/>)
 await until(()=>button('طلبات واستفسارات العملاء'),'admin')
 button('طلبات واستفسارات العملاء').click()
 if(mode==='scale'){
   await until(()=>document.querySelectorAll('h4').length===25&&body().includes('Row0'),'25 rows')
   button('التالي').click()
   await until(()=>body().includes('Row30')&&!body().includes('Row0'),'page 2')
   fill(document.querySelector('input'),'Row999')
   await until(()=>body().includes('Row999')&&document.querySelectorAll('h4').length===1,'search 1000')
   log('PASS');return
 }

 if(mode==='watch'){await until(()=>body().includes('LOCAL_5'),'second tab');return}
 if(mode!=='corrupt')await until(()=>body().includes('REMOTE_ONE')&&body().includes('LOCAL_5')&&!body().includes('LOCAL_0'),'merge')
 const controls=()=>document.querySelectorAll('button[title="حذف هذا الطلب"]:enabled')
 await until(()=>controls().length===1&&document.querySelectorAll('select:disabled').length===(mode==='corrupt'?0:5),'read-only')
 if(mode==='crm'){
   const click=async label=>{await until(()=>button(label),label);button(label).click()}
   await click('تفاصيل المتابعة')
   await click('أرشفة')
   await until(()=>!body().includes('REMOTE_ONE'),'hidden')
   await click('الأرشيف')
   await click('تفاصيل المتابعة')
   await click('استرجاع')
   await until(()=>!body().includes('REMOTE_ONE'),'restored')
   await click('عودة للطلبات النشطة')
   await until(()=>body().includes('REMOTE_ONE'),'active')
   const deal=(await getDocFromServer(ref)).data().deal
   if(deal.revision!==2||deal.archived) throw Error('revision')
   log('PASS');return
 }
 if(!mode)await disableNetwork(db)
 controls()[0].click()
 await until(()=>button('نعم، حذف نهائي'),'confirm')
 button('نعم، حذف نهائي').click()
 if(mode==='deny'){
   await until(()=>body().includes('تعذر تأكيد حذف الطلب')&&body().includes('REMOTE_ONE')&&localStorage.getItem(key)===raw,'rejected')
   if(!(await getDocFromServer(ref)).exists())throw Error('lost')
   log('PASS');return
 }
 if(mode==='corrupt'){
   await until(()=>body().includes('تعذر حذف النسخة المحلية')&&!body().includes('REMOTE_ONE')&&localStorage.getItem(key)==='{bad','corrupt preserved')
   log('PASS');return
 }
 await until(()=>body().includes('بانتظار تأكيد الخادم')&&body().includes('REMOTE_ONE')&&localStorage.getItem(key)===raw,'pending')
 await enableNetwork(db)
 await until(()=>!body().includes('REMOTE_ONE')&&body().includes('LOCAL_5')&&JSON.parse(localStorage.getItem(key)).length===5,'reconnect')
 if((await getDocFromServer(ref)).exists())throw Error('still exists')
 log('PASS')
}
(location.hash==='#contact'?contactTest():location.hash.startsWith('#media')?mediaTest():run()).catch(e=>log('FAIL '+e.message))



