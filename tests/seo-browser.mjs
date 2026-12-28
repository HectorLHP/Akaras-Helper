import {createServer} from 'node:http'
import {readFile,stat} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const require = createRequire(pathToFileURL(process.env.PLAYWRIGHT_BASE + '/package.json'))
const {chromium}=require('playwright')
const dist=resolve('dist')
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.xml':'application/xml','.txt':'text/plain','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'}
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost'), p=url.pathname
 if(p==='/home'){res.writeHead(301,{Location:'/'});res.end();return}
 let f=resolve(dist,p==='/'?'index.html':decodeURIComponent(p.slice(1)))
 if(!f.startsWith(dist+sep)){res.writeHead(403);res.end();return}
 if(!extname(f))f+='.html'
 try { const data=await readFile(f);res.writeHead(200,{'Content-Type':types[extname(f)]??'application/octet-stream'});res.end(data) }
 catch {res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});res.end(await readFile(resolve(dist,'404.html')))}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const origin='http://127.0.0.1:'+server.address().port
let browser
try {
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu','--no-first-run']})
 const ctx=await browser.newContext({viewport:{width:1365,height:900}})
 await ctx.route('**/*',r=>r.request().url().startsWith(origin)||r.request().url().startsWith('data:')?r.continue():r.abort())
 const page=await ctx.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 const root=await page.goto(origin)
 assert.equal(root.status(),200)
 await page.getByRole('link',{name:'Ring Value Calculator',exact:true}).waitFor()
 await page.getByRole('link',{name:'Ring Value Calculator',exact:true}).click()
 await page.waitForURL('**/rings')
 assert.match(await page.title(),/D2R Rare Ring/)
 await page.getByRole('link',{name:'How to evaluate Blood and Caster rings'}).click()
 await page.waitForURL('**/guides/crafted-rings')
 await page.getByRole('heading',{name:'Blood rings'}).waitFor()
 await page.getByRole('link',{name:'Open Blood ring calculator'}).click()
 await page.waitForURL('**/rings?kind=blood')
 await page.getByText('Blood Ring (Crafted)',{exact:true}).first().waitFor()
 await page.getByRole('link',{name:'Amulet calculator',exact:true}).last().click()
 await page.waitForURL('**/amulets')
 await page.getByRole('heading',{name:'Diablo 2 Resurrected amulet calculator'}).waitFor()
 assert.match(await page.title(),/D2R Rare Amulet/)
 assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://akaras-helper.web.app/amulets')
 console.log('desktop: home, ring, crafted guide, Blood selection, amulet and navigation metadata passed')
 await page.setViewportSize({width:390,height:844})
 await page.goto(origin+'/')
 await page.getByRole('link',{name:'Ring Value Calculator',exact:true}).waitFor()
 assert.ok(await page.getByRole('link',{name:'Ring Value Calculator',exact:true}).isVisible())
 assert.ok(await page.getByRole('link',{name:'Amulet Calculator',exact:true}).first().isVisible())
 console.log('mobile: both calculator cards visible')
 const plain=await browser.newContext({javaScriptEnabled:false})
 const fallback=await plain.newPage()
 for(const [path,heading] of [['/','Akara'],['/rings','ring value calculator'],['/amulets','amulet calculator'],['/guides/crafted-rings','crafted Blood and Caster rings']]){
   assert.equal((await fallback.goto(origin+path)).status(),200)
   assert.ok((await fallback.locator('h1').textContent()).includes(heading))
   assert.ok(await fallback.locator('nav a').count()>=2)
 }
 console.log('without JS: all four indexable paths have readable content and real links')
 assert.equal((await fallback.goto(origin+'/nonexistent-page')).status(),404)
 assert.ok((await (await ctx.request.get(origin+'/robots.txt')).text()).includes('Sitemap:'))
 assert.ok((await (await ctx.request.get(origin+'/sitemap.xml')).text()).includes('<urlset'))
 console.log('local route checks: robots, sitemap and 404 passed')
 if(errors.length){console.log('Browser errors:',errors);throw new Error('unexpected browser errors')}
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r))}
