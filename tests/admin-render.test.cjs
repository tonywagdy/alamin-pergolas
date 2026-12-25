// Render the real admin tab offline. Inject initial hook values only in memory.
// No effects, browser, auth or Firebase connections run during server rendering.
const {readFileSync}=require('node:fs')
const {createRequire}=require('node:module')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')
const test=require('node:test')
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null}, configurable:true})
const ts=require('typescript')
const React=require('react')
const {renderToStaticMarkup}=require('react-dom/server')
const {adminRows,withLeadDocumentId}=require('../src/utils/leads.ts')
const file=resolve('src/components/AdminPortal.tsx')
const source=readFileSync(file,'utf8')
 .replace('useState<FirebaseUser | null>(null)',"useState({displayName:'Demo'})")
 .replace('setAuthLoading] = useState(true)','setAuthLoading] = useState(false)')
 .replace(">('dashboard')",">('leads')")
 .replace('setLeads] = useState<AdminLead[]>([])','setLeads] = useState(rows)')
const js=ts.transpileModule(source,{compilerOptions:{
 module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,esModuleInterop:true
}}).outputText
const load=createRequire(file)
function render(rows){
 const out={}
 new Function('require','exports','rows',js)(id=>id.includes('firebase')?{}:load(id),out,rows)
 return renderToStaticMarkup(React.createElement(out.AdminPortal,{onBackToPublicSite(){}}))
}
test('render distinct same-contact requests including legacy rows',()=>{
 const data={name:'DEMO',phone:'01000000000',service:'Demo',status:'new',createdAt:'2025-01-01'}
 const remote=[withLeadDocumentId('cloud',{...data,id:'wrong',message:'REMOTE_ONE'})]
 const local=['cloud','legacy','','',undefined,'legacy'].map((id,i)=>({...data,id,message:'LOCAL_'+i}))
 const rows=adminRows(remote,local)
 assert.equal(new Set(rows.map(r=>r.rowKey)).size,6)
 const html=render(rows)
 assert.deepEqual(html.match(/REMOTE_ONE|LOCAL_[0-9]/g),['REMOTE_ONE','LOCAL_1','LOCAL_2','LOCAL_3','LOCAL_4','LOCAL_5'])
 assert.equal((html.match(/<select(?![^>]*disabled)/g)||[]).length,1)
 assert.equal((html.match(/<button(?![^>]*disabled)[^>]*title="حذف هذا الطلب"/g)||[]).length,1)
})
test('legacy-only fallback cannot authorize destructive actions',()=>{
 const local={id:'local',localOnly:false,name:'Demo',phone:'01000000000',message:'demo'}
 const raw=[local,null,{}, {...local,id:'  '}, {...local,id:undefined}]
 const original=JSON.stringify(raw)
 const rows=adminRows([],raw)
 assert.equal(rows.length,3)
 assert.ok(rows.every(row=>row.localOnly))
 assert.equal(JSON.stringify(raw),original)
 const html=render(rows)
 assert.doesNotMatch(html,/<select(?![^>]*disabled)/)
 assert.doesNotMatch(html,/<button(?![^>]*disabled)[^>]*title="حذف هذا الطلب"/)
})
