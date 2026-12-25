import { mediaPaths } from './galleryMedia';

export interface LegacyImage {id:string; image:string; firebaseStoragePath?:string}
export type Review = {id:string;reason:'duplicate'|'already-external'|'unsupported'|'invalid-id'|'mixed'};
export type Candidate = {id:string; full:string; thumb:string; bytes:number};

// Inventory only. No client, filesystem or Firebase access, no source data in reports.
export function migrationInventory(rows:readonly LegacyImage[]){
  const counts=new Map<string,number>();
  rows.forEach(row=>counts.set(row.id,(counts.get(row.id)||0)+1));
  const review:Review[]=[], candidates:Candidate[]=[];
  for(const row of rows){
    const {id,image}=row;
    if(counts.get(id)!>1){review.push({id,reason:'duplicate'});continue;}
    if(typeof image==='string' && image.startsWith('https://')){
      review.push({id,reason:'already-external'});continue;
    }
    if(row.firebaseStoragePath){review.push({id,reason:'mixed'});continue;}
    const match=typeof image==='string' && /^data:image\/(?:jpeg|png|webp);base64,([a-zA-Z0-9+/]+={0,2})$/.exec(image);
    if(!match || match[1].length%4!==0){review.push({id,reason:'unsupported'});continue;}
    try {
      const paths=mediaPaths(id);
      const bytes=match[1].length*3/4-(match[1].match(/=+$/)?.[0].length||0);
      candidates.push({id,...paths,bytes});
    }catch{review.push({id,reason:'invalid-id'});}
  }
  return {candidates,review};
}
