import type { LeadForm } from './leads';

const inFlightIds = new Map<string,string>();
export async function operationId(key:string, cache?: Pick<Storage,'getItem'|'setItem'|'removeItem'>) {
  const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key));
  const slot = 'pending-lead:' + Array.from(new Uint8Array(hash)).join('.');
  let id = inFlightIds.get(slot);
  try { id ||= cache?.getItem(slot) || undefined; } catch {}
  id ||= crypto.randomUUID();
  inFlightIds.set(slot,id);
  try { cache?.setItem(slot,id); } catch {}
  return {id,complete(){
    inFlightIds.delete(slot);
    try { if(cache?.getItem(slot)===id) cache.removeItem(slot); } catch {}
  }};
}

export async function beginRequest(data: LeadForm, landingPage: string) {
  const payload = {...data, landingPage, privacyConsent:true};
  const {app,db} = await import('../firebase');
  if(import.meta.env.VITE_LEAD_INTAKE === 'callable'){
    const {getFunctions,httpsCallable} = await import('firebase/functions');
    let cache: Storage | undefined;
    try { cache = window.sessionStorage; } catch {}
    const {id,complete}=await operationId(JSON.stringify(payload),cache);
    const submit=httpsCallable<typeof payload & {requestId:string},{id:string}>(getFunctions(app),'createLead');
    const write=submit({...payload,requestId:id}).then(result=>{
      if(result.data.id!==id) throw Error('Unconfirmed request');
      complete();
    });
    return {id,write};
  }
  const {collection,doc,setDoc,serverTimestamp}=await import('firebase/firestore');
  const ref=doc(collection(db,'leads'));
  return {id:ref.id,write:setDoc(ref,{...payload,status:'new',createdAt:serverTimestamp()})};
}

