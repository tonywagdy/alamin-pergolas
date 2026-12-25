export function mediaPaths(id:string) {
  if(!/^proj_[a-z0-9_]+$/i.test(id)) throw Error('Invalid project ID');
  return {full:'gallery/'+id+'/full',thumb:'gallery/'+id+'/thumb.webp'};
}
export async function prepareMedia(id:string, blob:Blob, put:(path:string,blob:Blob)=>Promise<string>) {
  const paths=mediaPaths(id);
  if(!/^image\/(jpeg|png|webp)$/.test(blob.type)||!blob.size||blob.size>5*1024*1024)
    throw Error('Unsupported image');
  const img=await createImageBitmap(blob);
  let thumb:Blob;
  const canvas=document.createElement('canvas');
  try {
    const ratio=Math.min(1,480/Math.max(img.width,img.height));
    canvas.width=Math.max(1,Math.round(img.width*ratio));
    canvas.height=Math.max(1,Math.round(img.height*ratio));
    const ctx=canvas.getContext('2d');
    if(!ctx)throw Error('No canvas');
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    thumb=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(
      b=>b?resolve(b):reject(Error('Thumbnail failed')),'image/webp',0.82));
  } finally { canvas.width=canvas.height=0; img.close(); }
  const image=await put(paths.full,blob);
  const thumbnailUrl=await put(paths.thumb,thumb);
  return {image,thumbnailUrl,firebaseStoragePath:paths.full};
}

export function isGalleryStorageEnabled(mode: string | undefined = import.meta.env?.VITE_GALLERY_STORAGE): boolean {
  return mode === 'enabled';
}

export async function galleryMedia(id:string,blob:Blob|null,legacy:string) {
  if(!isGalleryStorageEnabled()) return {image:legacy};
  if(!blob) throw Error('Missing local file, original upload retained');
  const [{app},{getStorage,ref,uploadBytes,getDownloadURL}]=await Promise.all([
    import('../firebase'),import('firebase/storage')
  ]);
  const store=getStorage(app);
  return prepareMedia(id,blob,async (path,file)=>{
    const result=await uploadBytes(ref(store,path),file,{contentType:file.type});
    return getDownloadURL(result.ref);
  });
}

export async function removeMedia(id:string,path:string) {
  const paths=mediaPaths(id);
  if(paths.full!==path) throw Error('Unrecognized media path');
  const [{app},{getStorage,ref,deleteObject}]=await Promise.all([import('../firebase'),import('firebase/storage')]);
  for(const key of [paths.thumb,paths.full]){
    try { await deleteObject(ref(getStorage(app),key)); }
    catch(err:any){if(err?.code!=='storage/object-not-found')throw err;}
  }
}
