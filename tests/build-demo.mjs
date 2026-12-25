import {build} from 'vite'
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
const email=fs.readFileSync('src/components/AdminPortal.tsx','utf8').match(/AUTHORIZED_ADMIN_EMAIL = '([^']+)'/)[1]
const thumbs=process.argv.includes('--thumbs')
const result=await build({
 configFile:false,envFile:false,publicDir:false,define:{'process.env.NODE_ENV':'"production"',DEMO_EMAIL:JSON.stringify(email)},
 build:{write:false,lib:{entry:thumbs?'tests/thumbs.mjs':'tests/demo.jsx',name:'Demo',formats:['iife']},rollupOptions:{output:{inlineDynamicImports:true}}},
 plugins:[{name:'demo',enforce:'pre',resolveId(id,importer){
 if(id==='firebase/firestore'&&importer?.endsWith('AdminPortal.tsx'))return path.resolve('tests/demo-firestore.js')
 if(id==='../firebase')return path.resolve('tests/demo-store.js')
 if(id==='firebase/auth')return '\0demo-auth'
 if(id==='firebase/storage')return '\0demo-storage'
 },load(id){
 if(id==='\0demo-auth')return 'export const onAuthStateChanged=(_,cb)=>{cb({emailVerified:true,email:DEMO_EMAIL});return ()=>{}},signOut=()=>{},GoogleAuthProvider=class{},signInWithPopup=()=>{}'
 if(id==='\0demo-storage')return 'export const getStorage=()=>{},deleteObject=()=>{},ref=()=>{},uploadBytes=()=>{throw Error("no storage")},getDownloadURL=()=>{}'
 },generateBundle(){
 if([...this.getModuleIds()].some(id=>id.replaceAll('\\','/').endsWith('/src/firebase.ts')))throw Error('production module')
 }}]})
const code=result[0].output.find(o=>o.type==='chunk').code
const html=`<!doctype html><meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline';style-src 'unsafe-inline';connect-src http://127.0.0.1:18187"><title>Local QA</title><pre>starting</pre><output></output><main></main><script>window.onerror=m=>document.querySelector('pre').textContent+=m;${code.replaceAll('</script','<\\/script')}</script>`
if(process.argv.includes('--serve')){
  setTimeout(()=>process.exit(), 600000)
  console.log('QA PID',process.pid)
  http.createServer((req,res)=>{
    if(req.headers.host!=='127.0.0.1:18293'||req.url!=='/'){res.writeHead(404).end();return}
    res.setHeader('Content-Type','text/html;charset=utf-8')
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Frame-Options','DENY')
    res.end(html)
  }).listen(18293,'127.0.0.1',()=>console.log('Local demo on 127.0.0.1:18293'))
}
