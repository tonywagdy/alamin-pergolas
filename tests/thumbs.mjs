import {prepareMedia} from '../src/utils/galleryMedia'
const status=document.querySelector('output')
async function check(){
 const canvas=document.createElement('canvas')
 canvas.width=960;canvas.height=540
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 canvas.width=canvas.height=0
 const paths=new Set()
 for(let i=0;i<100;i++){
   const result=await prepareMedia('proj_demo_'+i,blob,async(path,file)=>{
     paths.add(path)
     if(path.endsWith('webp')){
       const image=await createImageBitmap(file)
       const valid=image.width===480&&image.height===270
       image.close()
       if(!valid)throw Error('dimensions')
     }
     return 'https://example.invalid/'+path
   })
   if(JSON.stringify(result).includes('data:'))throw Error('base64')
   if((i+1)%5===0){
     status.textContent='Completed '+(i+1)
     await new Promise(resolve=>setTimeout(resolve,80))
   }
 }
 if(paths.size!==200)throw Error('duplicate path')
 status.textContent='PASS 100 thumbnails 480x270, 200 distinct paths'
}
check().catch(e=>status.textContent='FAIL '+e.message)
