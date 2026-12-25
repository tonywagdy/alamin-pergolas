import assert from 'node:assert/strict';
import { finishLeadDeletion } from '../src/utils/leads';
import { readFileSync } from 'node:fs';
import test, { before, after } from 'node:test';
import { initializeTestEnvironment, assertSucceeds, assertFails, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, getDocs, doc, setDoc, getDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';

let environment: RulesTestEnvironment;
before(async () => {
  environment = await initializeTestEnvironment({ projectId: 'demo-alamin-security', firestore: { host: '127.0.0.1', port: Number(process.env.DEMO_FIRESTORE_PORT || 8080), rules: readFileSync('firestore.rules', 'utf8') } });
});
after(async () => { await environment?.cleanup(); });
const payload = () => ({ name: 'عميل اختبار', phone: '01012345678', city: 'التجمع الخامس', service: 'برجولة روف وأسطح', message: '', status: 'new', privacyConsent: true, landingPage: 'roof', createdAt: serverTimestamp() });

test('a public visitor can create a valid request but cannot read, update or delete it', async () => {
  const db = environment.unauthenticatedContext().firestore();
  const request = doc(db, 'leads', 'valid-request');
  await assertSucceeds(setDoc(request, payload()));
  await assertFails(getDoc(request));
  await assertFails(getDocs(collection(db, 'leads')));
  await assertFails(setDoc(request, { status: 'closed' }, { merge: true }));
  await assertFails(deleteDoc(request));
});
test('malformed requests and server-owned fields are rejected', async () => {
  const db = environment.unauthenticatedContext().firestore();
  const invalid = [{ phone: '123' }, { status: 'closed' }, { privacyConsent: false }, { unexpected: 'value' }, { name: '' }, { message: 'x'.repeat(1501) }, { city: '' }, { service: 'forged' }, { landingPage: 'forged' }, { createdAt: new Date(0) }];
  for (let i = 0; i < invalid.length; i++) await assertFails(setDoc(doc(db, 'leads', 'invalid-' + i), { ...payload(), ...invalid[i] }));
});
test('admin email and verified custom claims are required for administrative access', async () => {
  const verified = environment.authenticatedContext('admin', { email: 'twagdy067@gmail.com', email_verified: true }).firestore();
  await assertSucceeds(setDoc(doc(verified, 'gallery', 'admin-project'), { title: 'مشروع' }));
  await assertSucceeds(getDocs(collection(verified, 'leads')));
  for (const granted of [
    { email: 'owner@example.com', email_verified: true, role: 'owner' },
    { email: 'ops@example.com', email_verified: true, role: 'admin' },
    { email: 'flag@example.com', email_verified: true, admin: true }
  ]) {
    const db = environment.authenticatedContext('claim-admin', granted).firestore();
    await assertSucceeds(getDocs(collection(db, 'leads')));
  }
  for (const claims of [
    { email: 'twagdy067@gmail.com', email_verified: false },
    { email: 'other@example.com', email_verified: true },
    { email: 'viewer@example.com', email_verified: true, role: 'viewer' },
    { email: 'unverified@example.com', email_verified: false, admin: true, role: 'owner' }
  ]) {
    const db = environment.authenticatedContext('other', claims).firestore();
    await assertFails(setDoc(doc(db, 'gallery', 'forbidden'), { title: 'forged' }));
    await assertFails(getDocs(collection(db, 'leads')));
  }
});
test('public gallery reads are allowed, all public management writes and unknown collections are denied', async () => {
  const db = environment.unauthenticatedContext().firestore();
  await assertSucceeds(getDocs(collection(db, 'gallery')));
  for (const collectionName of ['gallery', 'gallery_order', 'before_after', 'deleted_static_images', 'activity_log', '_chat_limits', 'unknown']) {
    await assertFails(setDoc(doc(db, collectionName, 'forbidden'), { test: true }));
  }
});
test("delete cleanup follows emulator confirmation", async () => {
  const visitor = environment.unauthenticatedContext().firestore();
  const ref = doc(visitor, "leads", "delete-confirmation");
  await assertSucceeds(setDoc(ref, payload()));
  let cleanup = 0;
  await assertFails(
    finishLeadDeletion(deleteDoc(ref), () => {
      cleanup += 1;
    }),
  );
  assert.equal(cleanup, 0);
  const admin = environment
    .authenticatedContext("admin", {
      email: "twagdy067@gmail.com",
      email_verified: true,
    })
    .firestore();
  assert.equal(
    await finishLeadDeletion(
      deleteDoc(doc(admin, "leads", "delete-confirmation")),
      () => {
        cleanup += 1;
      },
    ),
    true,
  );
  assert.equal(cleanup, 1);
  assert.equal(
    (await getDoc(doc(admin, "leads", "delete-confirmation"))).exists(),
    false,
  );
});
import { deleteActivities } from '../src/utils/activityDeletion';
import { STORAGE_KEYS } from '../src/utils/gallerySync';
import { writeBatch } from 'firebase/firestore';

test('activity cleanup waits for confirmation and preserves concurrent additions', async () => {
  const admin = environment.authenticatedContext('admin', {
    email: 'twagdy067@gmail.com', email_verified: true
  }).firestore();
  const visitor = environment.unauthenticatedContext().firestore();
  const ids = ['act_demo', 'older'];
  const confirmed = new Set(ids);
  for (const id of ids) await setDoc(doc(admin, 'activity_log', id), {type:'test'});
  const data = new Map<string,string>();
  const cache = {
    getItem: (key:string) => data.get(key) ?? null,
    setItem: (key:string, value:string) => data.set(key,value)
  } as unknown as Storage;
  const raw = JSON.stringify(ids.map(id => ({id})));
  data.set(STORAGE_KEYS.ACTIVITY_LOG, raw);
  const remove = (db: typeof admin) => deleteActivities(ids, confirmed, cache, async keys => {
    const batch = writeBatch(db);
    keys.forEach(id => batch.delete(doc(db,'activity_log',id)));
    await batch.commit();
    assert.equal(data.get(STORAGE_KEYS.ACTIVITY_LOG),raw);
    data.set(STORAGE_KEYS.ACTIVITY_LOG,JSON.stringify([...JSON.parse(raw),{id:'new'}]));
  });
  data.set(STORAGE_KEYS.ACTIVITY_QUEUE,raw);
  await assert.rejects(remove(admin),/Pending sync/);
  data.delete(STORAGE_KEYS.ACTIVITY_QUEUE);
  await assert.rejects(remove(visitor), /PERMISSION_DENIED|permission|false for/i);
  assert.equal(data.get(STORAGE_KEYS.ACTIVITY_LOG),raw);
  assert.equal(await remove(admin),true);
  for (const id of ids) assert.equal((await getDoc(doc(admin,'activity_log',id))).exists(),false);
  assert.deepEqual(JSON.parse(data.get(STORAGE_KEYS.ACTIVITY_LOG)!),[{id:'new'}]);
});

import intakeModule from '../functions/intake.js';
import {runTransaction} from 'firebase/firestore';
import {randomUUID} from 'node:crypto';
import {LEAD_SERVICES} from '../src/utils/leads';

test('intake transaction: duplicates, conflicts, quota and one notification per new request',async()=>{
  assert.deepEqual(intakeModule.services,LEAD_SERVICES);
  await environment.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    const options={ip:'192.0.2.1',secret:'demo',doc:(p:string)=>doc(db,p),
      time:serverTimestamp,transaction:(fn:any)=>runTransaction(db,fn),now:1000};
    const input={name:'Demo',city:'Test',phone:'01000000000',message:'',landingPage:'home',service:LEAD_SERVICES[0],privacyConsent:true,requestId:randomUUID()};
    const submit=(changes={})=>intakeModule.intake({...input,...changes},options);
    for(const change of [{name:'   '},{phone:'123'},{status:'new'},{privacyConsent:false},{requestId:'bad'}])
      await assert.rejects(submit(change),/invalid-argument/);
    const results=await Promise.all([submit(),submit(),submit()]);
    assert.ok(results.every(r=>r.id===input.requestId));
    await assert.rejects(submit({message:'changed'}),/already-exists/);
    for(let i=1;i<10;i++)await submit({requestId:randomUUID()});
    await assert.rejects(submit({requestId:randomUUID()}),/resource-exhausted/);
    assert.equal((await submit()).id,input.requestId);
    assert.equal((await getDocs(collection(db,'_lead_outbox'))).size,10);
    assert.equal((await getDoc(doc(db,'leads',input.requestId))).data()?.status,'new');
  });
});

test('demo-only backup round trip preserves IDs, nested CRM values and timestamps',async()=>{
  await environment.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    const {Timestamp}=await import('firebase/firestore');
    const src=doc(db,'demo_backup_source','original');
    await setDoc(src,{name:'Synthetic',message:'demo',createdAt:Timestamp.fromMillis(123456),
      deal:{revision:2,archived:true,stage:'متابعة'},image:'data:image/png;base64,YQ=='});
    const snapshot=await getDoc(src);
    const serialized=JSON.stringify({id:snapshot.id,fields:snapshot.data()});
    const restored=JSON.parse(serialized);
    const {seconds,nanoseconds}=restored.fields.createdAt;
    restored.fields.createdAt=new Timestamp(seconds,nanoseconds);
    const target=doc(db,'demo_backup_restored',restored.id);
    await setDoc(target,restored.fields);
    const result=await getDoc(target);
    assert.equal(result.id,snapshot.id);
    assert.deepEqual(result.data(),snapshot.data());
  });
});
