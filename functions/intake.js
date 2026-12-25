const {createHmac}=require('node:crypto')
const services=['برجولة حديقة وفلل','برجولة روف وأسطح','سقف ديكوري وتجاليد حوائط','أعمال خشبية وبوابات مخصصة','صيانة وتجديد برجولة قديمة']
function fail(code){throw Object.assign(new Error(code),{code})}
function validate(input){
  const fields=['name','phone','service','city','message','landingPage','privacyConsent','requestId']
  if(!input || Object.keys(input).length!==fields.length || input.privacyConsent!==true) fail('invalid-argument')
  const clean={}
  for(const field of fields){
    if(field==='privacyConsent') continue
    if(typeof input[field]!=='string') fail('invalid-argument')
    clean[field]=input[field].trim()
  }
  const {requestId,...lead}=clean
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(requestId)
    || !/^01[0125][0-9]{8}$/.test(lead.phone) || !services.includes(lead.service)
    || !['home','roof','garden'].includes(lead.landingPage)
    || [lead.name,lead.city].some(x=>x.length<2||x.length>80) || lead.message.length>1500) fail('invalid-argument')
  return {requestId,lead:{...lead,privacyConsent:true,status:'new'}}
}

// Transaction adapter permits the identical workflow to run against a local emulator.
async function intake(input,{doc,transaction,time,ip,secret,now=Date.now()}){
  const {requestId,lead}=validate(input)
  if(!secret||!ip)fail('unavailable')
  const tag=value=>createHmac('sha256',secret).update(value).digest('hex')
  const fingerprint=tag(JSON.stringify(lead))
  const receipt=doc('_lead_receipts/'+requestId)
  const target=doc('leads/'+requestId)
  const limit=doc('_lead_limits/'+tag(ip+'|'+Math.floor(now/3600000)))
  return transaction(async tx=>{
    const saved=(await tx.get(receipt)).data()
    if(saved){
      if(saved.fingerprint!==fingerprint)fail('already-exists')
      return {id:requestId}
    }
    if((await tx.get(target)).data())fail('already-exists')
    const count=(await tx.get(limit)).data()?.count||0
    if(count>=10)fail('resource-exhausted')
    tx.set(limit,{count:count+1,expiresAt:new Date(now+7200000)})
    tx.set(receipt,{fingerprint,createdAt:time(),expiresAt:new Date(now+7*86400000)})
    tx.set(target,{...lead,createdAt:time()})
    tx.set(doc('_lead_outbox/'+requestId),{createdAt:time(),state:'pending'})
    return {id:requestId}
  })
}
module.exports={intake,validate,services}
