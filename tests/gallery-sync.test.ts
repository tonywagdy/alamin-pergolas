import test from 'node:test';
import assert from 'node:assert/strict';
import { preserveNewUploads } from '../src/utils/gallerySync';

test('keeps photos added while an earlier cloud upload is running', () => {
  const old = { id: 'old' }, added = { id: 'new' };
  assert.deepEqual(preserveNewUploads([old], [], [old, added]), [added]);
});
test('keeps failed photos and new photos without duplicating processed tasks', () => {
  const old = { id: 'old' }, retry = { id: 'old', retryCount: 1 }, added = { id: 'new' };
  assert.deepEqual(preserveNewUploads([old], [retry], [old, added]), [retry, added]);
});
test('removes completed tasks while preserving an unrelated pending upload', () => {
  assert.deepEqual(preserveNewUploads([{ id: 'done' }], [], [{ id: 'done' }, { id: 'waiting' }]), [{ id: 'waiting' }]);
});

import { reconcileTasks, sameReorder } from '../src/utils/gallerySync';
test('concurrent deletes and logs retain additions, replacements and retries',()=>{
  const done={id:1,v:1}, failed={id:2,v:1}, extra={id:3,v:1}, retry={id:2,v:2};
  assert.deepEqual(reconcileTasks([done,failed],[retry],[extra,done,failed]),[extra,retry]);
  assert.deepEqual(reconcileTasks([failed],[retry],[]),[]);
  const log={id:'act_a',v:1}, changed={...log,v:2};
  assert.deepEqual(reconcileTasks([log],[],[changed]),[changed]);
});
test('old reorder cannot clear a replacement even in the same millisecond',()=>{
 const first={orderIds:['x','y'],updatedAt:1,retryCount:0,nextRetryTime:0};
 assert.equal(sameReorder(first,{...first}),true);
 assert.equal(sameReorder(first,{...first,orderIds:['y','x']}),false);
 assert.equal(sameReorder(first,null),false);
});

import {reconcileGalleryItems} from '../src/utils/gallerySync';
import {mediaPaths} from '../src/utils/galleryMedia';
test('authoritative snapshot removes deleted synced photos but retains pending uploads',()=>{
 const base={title:'demo',category:'demo',image:'demo'};
 const old={...base,id:'old',syncStatus:'synced' as const};
 const pending={...base,id:'new',syncStatus:'pending' as const};
 assert.deepEqual(reconcileGalleryItems([], [old,pending]),[pending]);
 assert.throws(()=>mediaPaths('../other'));
 assert.equal(mediaPaths('proj_1').full,'gallery/proj_1/full');
});

import {migrationInventory} from '../src/utils/migrationInventory';
test('migration dry run accounts for every record and never mutates or exports images',()=>{
 const image='data:image/png;base64,YQ==';
 const rows=[...Array.from({length:100},(_,n)=>({id:'proj_'+n,image})),
  {id:'proj_1',image},{id:'legacy',image},{id:'proj_external',image:'https://example.invalid/image'},
  {id:'proj_bad',image:'invalid'},{id:'proj_mixed',image,firebaseStoragePath:'old'}];
 const before=JSON.stringify(rows),result=migrationInventory(rows);
 assert.equal(result.candidates.length,99);
 assert.equal(result.review.length,6);
 assert.equal(JSON.stringify(rows),before);
 assert.ok(!JSON.stringify(result).includes('base64'));
 assert.deepEqual(result,migrationInventory(rows));
});

import {initializeGallerySync, sanitizeProjectForLocalCache} from '../src/utils/gallerySync';
import {isGalleryStorageEnabled} from '../src/utils/galleryMedia';
import {dataUrlToBlob, buildMigrationBackup, migrateLegacyGalleryItems} from '../src/utils/galleryMigration';

test('legacy gallery migration validates data URLs, builds clean backup, updates verified items, and preserves failed ones', async () => {
  const validImg = 'data:image/png;base64,iVBORw0KGgo=';
  const blob = dataUrlToBlob(validImg);
  assert.equal(blob.type, 'image/png');
  assert.ok(blob.size > 0);
  assert.throws(() => dataUrlToBlob('data:image/svg+xml;base64,PHN2Zz4='));

  const backup = buildMigrationBackup([
    { id: 'proj_1', title: 'A', category: 'برجولات روف', image: validImg, order: 0 },
    { id: 'proj_2', title: 'B', category: 'برجولات حدائق', image: 'https://example.invalid/already.webp', order: 1 }
  ]);
  assert.equal(backup.count, 1);
  assert.equal(backup.items[0].id, 'proj_1');

  const updated: string[] = [];
  const res = await migrateLegacyGalleryItems(
    [
      { id: 'proj_ok', image: validImg },
      { id: 'proj_bad_url', image: validImg },
      { id: '../escape', image: validImg }
    ],
    {
      uploadPair: async (id) =>
        id === 'proj_ok'
          ? { image: 'https://storage.example/full', thumbnailUrl: 'https://storage.example/thumb.webp', firebaseStoragePath: `gallery/${id}/full` }
          : { image: 'data:image/png;base64,abc', thumbnailUrl: 'https://storage.example/thumb.webp', firebaseStoragePath: `gallery/${id}/full` },
      updateDoc: async (id) => { updated.push(id); }
    }
  );
  assert.deepEqual(res.migrated, ['proj_ok']);
  assert.deepEqual(updated, ['proj_ok']);
  assert.equal(res.failed.length, 2);
  assert.equal(res.stopped, false);
});

test('storage mode detection and local cache strip transient blob URLs', () => {
  assert.equal(isGalleryStorageEnabled('enabled'), true);
  assert.equal(isGalleryStorageEnabled(undefined), false);
  assert.equal(isGalleryStorageEnabled('disabled'), false);
  const blobItem = { id: 'proj_1', title: 't', category: 'c', image: 'blob:http://127.0.0.1/abc', localBlobId: 'proj_1' };
  const cached = sanitizeProjectForLocalCache(blobItem);
  assert.equal(cached.image, '');
  assert.equal(cached.localBlobId, 'proj_1');
  const remoteItem = { id: 'proj_2', title: 't', category: 'c', image: 'https://example.invalid/full' };
  assert.equal(sanitizeProjectForLocalCache(remoteItem).image, 'https://example.invalid/full');
});
test('unmount cancels initial work, periodic work and storage/network listeners',()=>{
 const callbacks=new Set<number>();
 const signals:AbortSignal[]=[];
 const win={
   addEventListener:(_name:string,_fn:unknown,options:{signal:AbortSignal})=>signals.push(options.signal),
   setTimeout:()=>{callbacks.add(1);return 1;},
   setInterval:()=>{callbacks.add(2);return 2;},
   clearTimeout:(n:number)=>callbacks.delete(n),
   clearInterval:(n:number)=>callbacks.delete(n)
 };
 const old=Object.getOwnPropertyDescriptor(globalThis,'window');
 Object.defineProperty(globalThis,'window',{value:win,configurable:true});
 try {
   const stop=initializeGallerySync();
   assert.equal(callbacks.size,2);
   assert.equal(signals.length,3);
   stop();
   assert.equal(callbacks.size,0);
   assert.ok(signals.every(s=>s.aborted));
 } finally {
   if(old)Object.defineProperty(globalThis,'window',old);
   else Reflect.deleteProperty(globalThis,'window');
 }
});
