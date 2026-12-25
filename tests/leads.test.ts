import { mergeLeadItems } from '../src/utils/leads';
import { finishLeadDeletion, retainPendingLead } from '../src/utils/leads';
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone, validateLead, awaitLeadConfirmation, withLeadDocumentId } from '../src/utils/leads';
import { safeEventParameters, trackEvent, initializeMeasurement, setConsent } from '../src/utils/analytics';

const valid = { name: 'عميل اختبار', phone: '٠١٠١٢٣٤٥٦٧٨', city: 'التجمع الخامس', service: 'برجولة روف وأسطح', message: '' };
test('normalizes Arabic and international Egyptian mobile numbers', () => {
  for (const phone of ['٠١٠١٢٣٤٥٦٧٨', '۰۱۰۱۲۳۴۵۶۷۸', '+20 1012345678', '00201012345678', '010-1234-5678']) assert.equal(normalizePhone(phone), '01012345678');
});
test('rejects invalid data instead of accepting arbitrary phone and service values', () => {
  assert.equal(validateLead(valid).data?.phone, '01012345678');
  for (const input of [{ phone: '123' }, { phone: '011234567890' }, { service: 'forged' }, { name: 'a' }, { city: '' }, { message: 'x'.repeat(1501) }]) assert.ok(validateLead({ ...valid, ...input }).error);
});
test('confirmation requires a successful remote write', async () => {
  await assert.rejects(awaitLeadConfirmation(Promise.reject(new Error('permission-denied'))), /permission-denied/);
  assert.equal(await awaitLeadConfirmation(Promise.resolve('confirmed')), 'confirmed');
});
test('timeout retry awaits the original write without a duplicate or false success', async () => {
  let finish: (value: string) => void;
  let writes = 0;
  const write = new Promise<string>(resolve => { writes++; finish = resolve; });
  await assert.rejects(awaitLeadConfirmation(write, 5), /confirmation-timeout/);
  finish!('saved');
  assert.equal(await awaitLeadConfirmation(write, 100), 'saved');
  assert.equal(writes, 1);
});
test('measurement parameters exclude names, phones, messages and arbitrary URL values', () => {
  assert.deepEqual(safeEventParameters({ name: 'Customer', phone: '01012345678', message: 'Private', page_location: '?phone=123', source: 'contact_section', service: 'برجولة روف وأسطح', lead_id: 'Abc123', extra: true }), { source: 'contact_section', service: 'برجولة روف وأسطح', lead_id: 'Abc123' });
});
test('unconfigured or rejected measurement never loads a Google script or sends an event', () => {
  const values = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (key: string) => values.get(key) || null, setItem: (key: string, value: string) => values.set(key, value) };
  (globalThis as any).window = { location: { pathname: '/' }, dispatchEvent: () => {} };
  (globalThis as any).document = { createElement: () => { throw Error('must not load tracking'); } };
  initializeMeasurement();
  assert.equal(Object.prototype.toString.call((globalThis as any).window.dataLayer[0]), '[object Arguments]');
  assert.equal((globalThis as any).window.dataLayer[0][0], 'consent');
  setConsent('denied');
  trackEvent('generate_lead', { lead_id: 'Abc123' });
  setConsent('granted');
  trackEvent('generate_lead', { lead_id: 'Abc123' });
  assert.equal((globalThis as any).window.dataLayer.some((item: unknown[]) => item[0] === 'event'), false);
});
test('document ID overrides any stored id field', () => { assert.deepEqual(withLeadDocumentId('doc-1', { id: 'wrong', name: 'Sample' }), { id: 'doc-1', name: 'Sample' }); });
test("remote confirmation precedes local removal", async () => {
  let resolve!: () => void;
  let removed = false;
  const remote = new Promise<void>((r) => {
    resolve = r;
  });
  const result = finishLeadDeletion(remote, () => {
    removed = true;
  });
  await Promise.resolve();
  assert.equal(removed, false);
  resolve();
  assert.equal(await result, true);
  assert.equal(removed, true);
});
test("rejected deletion preserves local item", async () => {
  let removed = false;
  await assert.rejects(
    finishLeadDeletion(Promise.reject(new Error("denied")), () => {
      removed = true;
    }),
    /denied/,
  );
  assert.equal(removed, false);
});
test("local cleanup failure is reported after remote success", async () => {
  assert.equal(
    await finishLeadDeletion(Promise.resolve(), () => {
      throw new Error("storage");
    }),
    false,
  );
});
test("pending item is retained by ID without removing similar items", () => {
  const pending = { id: "a", name: "same", phone: "same" };
  const other = { id: "b", name: "same", phone: "same" };
  assert.deepEqual(retainPendingLead([other], pending), [pending, other]);
  assert.deepEqual(retainPendingLead([pending, other], pending), [
    pending,
    other,
  ]);
});
test("merge keeps similar leads with different IDs and prefers the remote match", () => {
  const remote = { id: "a", name: "same", phone: "same" };
  const match = { ...remote, name: "stale" };
  const other = { id: "b", name: "same", phone: "same" };
  const unknown = { id: "", name: "same", phone: "same" };
  assert.deepEqual(mergeLeadItems([remote], [match, other, unknown]), [
    remote,
    other,
    unknown,
  ]);
});
test("pending deletion preserves cloud details when a stale local match appears", () => {
  const pending = { id: "a", message: "cloud" };
  const stale = { id: "a", message: "local" };
  assert.deepEqual(retainPendingLead([stale], pending), [pending]);
});
test('pending deletion renders one cloud row despite repeated stale IDs', () => {
  const pending = { id:'a', message:'confirmed source' };
  const stale = { id:'a', message:'stale' };
  const other = { id:'b', message:'independent' };
  const rows = [stale, other, stale];
  assert.deepEqual(retainPendingLead(rows,pending),[pending,other]);
  assert.equal(rows.length,3);
});

import {operationId} from '../src/utils/leadTransport';
test('retry ID persists until confirmation without storing the form',async()=>{
 const storage=new Map<string,string>();
 const cache={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)} satisfies Pick<Storage,'getItem'|'setItem'|'removeItem'>;
 const a=await operationId('private demo',cache);
 assert.equal((await operationId('private demo',cache)).id,a.id);
 assert.notEqual((await operationId('other',cache)).id,a.id);
 assert.ok(!JSON.stringify([...storage]).includes('private demo'));
 a.complete();
 assert.notEqual((await operationId('private demo',cache)).id,a.id);
});

import {initialDeal,checkedDeal,csvCell,dealStatus,isFollowUpDue,summarizeCrmPipeline} from '../src/utils/deals';
import {matchesLeadQuery,adminRows} from '../src/utils/leads';
import {deleteActivities} from '../src/utils/activityDeletion';
import {STORAGE_KEYS} from '../src/utils/gallerySync';
import intakeModule from '../functions/intake.js';
import notifyModule from '../functions/notify.js';
test('CRM rejects conflicting revisions, invalid calendar dates and prices',()=>{
 const fresh=initialDeal('new');
 assert.throws(()=>checkedDeal(fresh,2));
 assert.throws(()=>checkedDeal({...fresh,visit:'2026-02-30'},0));
 assert.throws(()=>checkedDeal({...fresh,quote:'-120'},0));
 assert.equal(checkedDeal({...fresh,archived:true},0).revision,1);
 assert.equal(dealStatus('تم التسليم'),'closed');
 assert.equal(csvCell('=SUM(A1)'),'"\'=SUM(A1)"');
 assert.equal(csvCell(' +1+1'),'"\' +1+1"');
 assert.equal(csvCell('@cmd'),'"\'@cmd"');
 assert.equal(csvCell('-10'),'"\'-10"');
});

test('CRM pipeline summary, due follow-ups and expanded lead search work accurately',()=>{
 const rows=adminRows([
  {id:'l1',name:'أحمد',phone:'01011111111',city:'الشيخ زايد',service:'برجولة روف وأسطح',message:'مساحة 30 متر',createdAt:'2026-12-20',status:'contacted',
   deal:{...initialDeal('contacted'),stage:'عرض سعر',quote:'45000',followUp:'2026-12-24',visit:'2026-12-26',owner:'م/ كريم',notes:'يفضل خشب عزيزي'}},
  {id:'l2',name:'منى',phone:'01122222222',city:'التجمع الخامس',service:'برجولة حديقة وفلل',message:'',createdAt:'2026-12-21',status:'closed',
   deal:{...initialDeal('closed'),stage:'تم التعاقد',contract:'85000',followUp:'2026-12-20'}},
  {id:'l3',name:'محمود',phone:'01233333333',city:'المعادي',service:'أعمال خشبية وبوابات مخصصة',message:'',createdAt:'2026-12-22',status:'contacted',
   deal:{...initialDeal('contacted'),stage:'متابعة',archived:true,contract:'999999',followUp:'2026-12-01'}}
 ],[{id:'legacy-1',name:'قديم',phone:'01500000000',city:'أكتوبر',service:'برجولة روف وأسطح',message:'',createdAt:'2025-01-01',status:'new'}]);

 const summary=summarizeCrmPipeline(rows,'2026-12-25');
 assert.equal(summary.totalActive,2);
 assert.equal(summary.scheduledVisits,1);
 assert.equal(summary.quotedCount,1);
 assert.equal(summary.contractedCount,1);
 assert.equal(summary.contractValueEgp,85000);
 assert.equal(summary.dueFollowUps,2);
 assert.equal(summary.conversionRate,50);
 assert.equal(isFollowUpDue(rows[0].deal,'2026-12-25'),true);
 assert.equal(isFollowUpDue(rows[1].deal,'2026-12-25'),true);
 assert.equal(isFollowUpDue({...rows[0].deal!,stage:'تم التسليم'},'2026-12-25'),false);
 assert.equal(matchesLeadQuery(rows[0],'الشيخ زايد'),true);
 assert.equal(matchesLeadQuery(rows[0],'كريم'),true);
 assert.equal(matchesLeadQuery(rows[0],'خشب عزيزي'),true);
 assert.equal(matchesLeadQuery(rows[0],'التجمع'),false);
});

test('deleteActivities enforces confirmed IDs, 450 cap, pending queue check and safe cache cleanup',async()=>{
 const store=new Map<string,string>();
 const storage={
  getItem:(k:string)=>store.get(k)??null,
  setItem:(k:string,v:string)=>store.set(k,v)
 } as unknown as Storage;
 const confirmed=new Set(['a1','a2']);
 await assert.rejects(deleteActivities(['unconfirmed'],confirmed,storage,async()=>{}),/Unconfirmed activity/);
 const tooMany=Array.from({length:451},(_,i)=>'k'+i);
 await assert.rejects(deleteActivities(tooMany,new Set(tooMany),storage,async()=>{}),/Unsupported batch size/);
 store.set(STORAGE_KEYS.ACTIVITY_QUEUE,JSON.stringify([{id:'a1'}]));
 await assert.rejects(deleteActivities(['a1'],confirmed,storage,async()=>{}),/Pending sync/);
 store.set(STORAGE_KEYS.ACTIVITY_QUEUE,'[]');
 store.set(STORAGE_KEYS.ACTIVITY_LOG,JSON.stringify([{id:'a1'},{id:'a2'},{id:'keep'}]));
 let deleted:string[]=[];
 assert.equal(await deleteActivities(['a1','a2'],confirmed,storage,async keys=>{deleted=keys;}),true);
 assert.deepEqual(deleted,['a1','a2']);
 assert.deepEqual(JSON.parse(store.get(STORAGE_KEYS.ACTIVITY_LOG)!),[{id:'keep'}]);
});

test('Cloud Function intake.validate enforces strict schema and rejects bad inputs',()=>{
 const ok={
  name:'  أحمد محمد  ',phone:'01012345678',city:' القاهرة ',service:'برجولة روف وأسطح',
  message:'تفاصيل',landingPage:'roof',privacyConsent:true,requestId:'550e8400-e29b-41d4-a716-446655440000'
 };
 const parsed=intakeModule.validate(ok) as { requestId: string; lead: Record<string, unknown> };
 assert.equal(parsed.lead.name,'أحمد محمد');
 assert.equal(parsed.lead.city,'القاهرة');
 assert.equal(parsed.lead.status,'new');
 assert.throws(()=>intakeModule.validate({...ok,extra:'no'}),/invalid-argument/);
 assert.throws(()=>intakeModule.validate({...ok,requestId:'not-a-uuid'}),/invalid-argument/);
 assert.throws(()=>intakeModule.validate({...ok,privacyConsent:false}),/invalid-argument/);
});

import {isAuthorizedAdmin, verifyAdminAccess} from '../src/utils/adminAuth';
import claimsCli from '../functions/set-admin-claim.js';
test('admin authorization supports verified Custom Claims and legacy fallback while rejecting unverified/viewer accounts', async () => {
 assert.equal(isAuthorizedAdmin({ emailVerified: true, email: 'twagdy067@gmail.com' }), true);
 assert.equal(isAuthorizedAdmin({ emailVerified: false, email: 'twagdy067@gmail.com' }), false);
 assert.equal(isAuthorizedAdmin({ emailVerified: true, email: 'ops@example.com' }, { role: 'admin' }), true);
 assert.equal(isAuthorizedAdmin({ emailVerified: true, email: 'owner@example.com' }, { role: 'owner' }), true);
 assert.equal(isAuthorizedAdmin({ emailVerified: true, email: 'flag@example.com' }, { admin: true }), true);
 assert.equal(isAuthorizedAdmin({ emailVerified: true, email: 'viewer@example.com' }, { role: 'viewer' }), false);
 assert.equal(isAuthorizedAdmin({ emailVerified: false, email: 'owner@example.com' }, { admin: true, role: 'owner' }), false);
 assert.equal(await verifyAdminAccess({
  emailVerified: true,
  email: 'ops@example.com',
  getIdTokenResult: async () => ({ claims: { role: 'admin' } })
 }), true);
 assert.equal(await verifyAdminAccess({
  emailVerified: true,
  email: 'other@example.com',
  getIdTokenResult: async () => ({ claims: { role: 'viewer' } })
 }), false);
 assert.deepEqual(claimsCli.parseArgs(['--email', 'ops@example.com', '--role', 'admin']), { email: 'ops@example.com', role: 'admin' });
 assert.throws(() => claimsCli.parseArgs(['--email', 'bad', '--role', 'admin']));
 assert.throws(() => claimsCli.parseArgs(['--email', 'ops@example.com', '--role', 'superuser']));
});

test('lead outbox notification worker handles skip, Telegram+HMAC webhook delivery, idempotency, and retryable failure', async () => {
 const docs = new Map<string, Record<string, unknown>>();
 const makeDeps = (config: Record<string, unknown>, fetchImpl?: any) => ({
  doc: (path: string) => path,
  time: () => 'SERVER_TIME',
  config,
  fetchImpl,
  transaction: async (fn: any) => fn({
   get: async (path: string) => ({ data: () => docs.get(path) }),
   set: (path: string, data: Record<string, unknown>, opts?: { merge?: boolean }) => {
    docs.set(path, opts?.merge ? { ...(docs.get(path) || {}), ...data } : data);
   }
  })
 });

 const sampleLead = { name: 'سارة', phone: '01012345678', service: 'برجولة روف وأسطح', city: 'المعادي', landingPage: 'roof', message: 'مساحة 20 متر' };
 const alert = notifyModule.formatLeadAlert('req-1', sampleLead);
 assert.ok(alert.includes('سارة') && alert.includes('https://wa.me/201012345678') && alert.includes('برجولات روف'));

 // 1. No channels configured -> cleanly marks skipped
 docs.set('leads/req-skip', sampleLead);
 docs.set('_lead_outbox/req-skip', { state: 'pending' });
 const skipRes = await notifyModule.processLeadOutbox('req-skip', makeDeps({}));
 assert.equal(skipRes.status, 'skipped');
 assert.equal(docs.get('_lead_outbox/req-skip')?.state, 'skipped');

 // 2. Telegram + signed webhook -> marks sent and stays idempotent on replay
 docs.set('leads/req-ok', sampleLead);
 docs.set('_lead_outbox/req-ok', { state: 'pending' });
 const calls: Array<{ url: string; init: any }> = [];
 const okFetch = async (url: string, init: any) => { calls.push({ url, init }); return { ok: true, status: 200 }; };
 const cfg = { telegramBotToken: 'BOT123', telegramChatId: '999', webhookUrl: 'https://hooks.example.invalid/lead', webhookSecret: 'sec-key' };
 const sendRes = await notifyModule.processLeadOutbox('req-ok', makeDeps(cfg, okFetch));
 assert.equal(sendRes.status, 'sent');
 assert.deepEqual(sendRes.channels, ['telegram', 'webhook']);
 assert.equal(calls.length, 2);
 assert.equal(calls[1].init.headers['X-Alamin-Signature'], notifyModule.signWebhookBody(calls[1].init.body, 'sec-key'));
 // Replay must be an idempotent no-op with zero extra network calls
 const replayRes = await notifyModule.processLeadOutbox('req-ok', makeDeps(cfg, okFetch));
 assert.equal(replayRes.status, 'already-handled');
 assert.equal(calls.length, 2);

 // 3. Delivery failure -> marks failed without leaking PII or secrets and throws for retry
 docs.set('leads/req-fail', sampleLead);
 docs.set('_lead_outbox/req-fail', { state: 'pending' });
 const failFetch = async () => ({ ok: false, status: 500 });
 await assert.rejects(
  notifyModule.processLeadOutbox('req-fail', makeDeps({ webhookUrl: 'https://hooks.example.invalid/fail' }, failFetch)),
  /notification-delivery-failed:webhook/
 );
 const failDoc = docs.get('_lead_outbox/req-fail');
 assert.equal(failDoc?.state, 'failed');
 assert.equal(failDoc?.attempts, 1);
 assert.ok(!JSON.stringify(failDoc).includes('01012345678'));
});
