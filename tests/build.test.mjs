import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';

const read=(file)=>readFileSync('dist/'+file,'utf8');
const origin='https://www.alaminpergolas.com';
test('canonical and social metadata, sitemap, local assets and admin isolation',()=>{
 const titles=new Set();
 for(const slug of ['','garden-pergolas','roof-pergolas']){
   const html=read((slug||'index')+'.html');
   assert.ok(read('sitemap.xml').includes('<loc>'+origin+'/'+slug+'</loc>'));
   assert.ok(html.includes('rel="canonical" href="'+origin+'/'+slug+'"'));
   assert.ok(html.includes('property="og:url" content="'+origin+'/'+slug+'"'));
   assert.ok(html.includes('lang="ar" dir="rtl"'));
   titles.add(html.match(/<title>([^<]+)<\/title>/)[1]);
   for(const m of html.matchAll(/(?:src|href)="(\/[^"]+\.(?:webp|js|css))"/g))
     assert.ok(existsSync('dist'+m[1]),m[1]);
   assert.doesNotMatch(html,/modulepreload[^>]*AdminPortal/);
 }
 assert.equal(titles.size,3);
 assert.ok(read('privacy.html').includes('Vercel Analytics'));
 const assets=readdirSync('dist/assets').filter(x=>x.endsWith('.js'));
 assert.ok(assets.some(x=>x.startsWith('AdminPortal-')));
 for(const file of assets)assert.doesNotMatch(read('assets/'+file),/demo-alamin-security|127\.0\.0\.1:18187|REMOTE_ONE/);
 assert.equal(readdirSync('dist').filter(x=>x.endsWith('.jpg')).length,0);
});

test('vercel.json covers admin subpaths, noindex headers, Functions v2 and Vercel Analytics CSP',()=>{
 const vercel=JSON.parse(readFileSync('vercel.json','utf8'));
 assert.ok(vercel.rewrites.some(r=>r.source==='/admin/:path*'&&r.destination==='/index.html'));
 assert.ok(vercel.headers.some(h=>h.source==='/admin/:path*'&&h.headers.some(x=>x.key==='X-Robots-Tag'&&x.value==='noindex, nofollow')));
 const rootHeaders=vercel.headers.find(h=>h.source==='/(.*)')?.headers||[];
 const csp=rootHeaders.find(x=>x.key==='Content-Security-Policy-Report-Only')?.value||'';
 assert.ok(csp.includes('https://*.run.app'));
 assert.ok(csp.includes('https://vitals.vercel-insights.com'));
});
