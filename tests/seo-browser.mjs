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
 const usageRequests=[]
 await ctx.route('**/*',r=>{
   if(r.request().url()==='https://us.i.posthog.com/i/v0/e/'&&process.env.CHECK_ANALYTICS_SYNC==='true'){
     if(r.request().method()==='POST')usageRequests.push(r.request().postDataJSON())
     return r.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'Content-Type'},body:'{}'})
   }
   return r.request().url().startsWith(origin)||r.request().url().startsWith('data:')?r.continue():r.abort()
 })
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
 // Regression: real calculator UI can accept displayed totals above natural affix caps,
 // and mode switches preserve unrelated stats rather than silently transit between meanings.
 for(const [url,cap,baseline] of [['/rings',41,11],['/amulets',60,20]]){
   await page.goto(origin+url)
   const field=name=>page.getByLabel(name,{exact:true})
   await field('Life').fill('40')
   await field('Fire Res').fill(String(cap))
   assert.equal(await field('Fire Res').inputValue(),String(cap-baseline))
   await page.locator('.resistance-mode .v-field').click()
   await page.getByRole('option',{name:'Displayed tooltip totals'}).click()
   await field('Fire Res').fill(String(cap))
   for(const name of ['Cold Res','Lightning Res','Poison Res'])await field(name).fill(String(baseline))
   assert.equal(await field('Fire Res').inputValue(),String(cap))
   assert.ok((await page.locator('[data-testid$="-preview"]').textContent()).includes('Fire Resist +'+cap+'%'))
   assert.equal(await page.getByTestId('preview-warning').count(),0)
   await field('All Res').fill('0')
   assert.equal(await page.getByTestId('preview-warning').count(),1)
   await field('All Res').fill('')
   assert.equal(await page.getByTestId('preview-warning').count(),0)
   await page.locator('.resistance-mode .v-field').click()
   await page.getByRole('option',{name:'Separate affix rolls'}).click()
   assert.equal(await field('Fire Res').inputValue(),'')
   assert.equal(await field('Life').inputValue(),'40')
 }
 console.log('ring and amulet: displayed totals, explicit zero, preview, resistance-only mode reset passed')
 // Existing retained Caster-only regeneration can be seen and cleared after changing type.
 await page.goto(origin+'/rings?kind=caster')
 await page.getByLabel('Mana Regeneration',{exact:true}).fill('8')
 await page.locator('.ring-type-dropdown .v-field').click()
 await page.getByRole('option',{name:'Rare Ring',exact:true}).click()
 assert.ok(await page.getByText('Mana regeneration is retained from Caster. Clear it or switch back.').isVisible())
 await page.getByLabel('Mana Regeneration',{exact:true}).fill('')
 assert.equal(await page.getByLabel('Mana Regeneration',{exact:true}).count(),0)
 console.log('ring: retained Caster regeneration remains clearable after changing type')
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
 if(process.env.CHECK_ANALYTICS_SYNC==='true'){
   // Requires a test-only build with a synthetic analytics key, never a production key.
   // Capture a validated snapshot through every actual calculator entry point.
   // All requests are intercepted in this test context; no events leave the machine.
   const calcPage=await ctx.newPage()
   const cases=[
     {path:'/rings',kind:'rare',calculator:'ring',fields:{'Life':'40','FCR':'10'},expect:{roll_life:40,roll_fcr:10}},
     {path:'/rings?kind=blood',kind:'blood',calculator:'ring',fields:{'Strength':'5','Life':'20','Life Leech':'3'},expect:{roll_strength:5,roll_life:20,roll_lifeLeech:3}},
     {path:'/rings?kind=caster',kind:'caster',calculator:'ring',fields:{'Energy':'5','Mana':'20','Mana Regeneration':'8'},expect:{roll_energy:5,roll_mana:20,roll_manaRegen:8}},
     {path:'/amulets',kind:'rare',calculator:'amulet',fields:{'Life':'40','Faster Cast Rate':'10'},expect:{roll_life:40,roll_fcr:10}},
     {path:'/amulets',kind:'caster',calculator:'amulet',fields:{'Mana':'20','Mana Regeneration':'8','Faster Cast Rate':'15'},expect:{roll_mana:20,roll_manaRegen:8,roll_fcr:15}},
   ]
   for(const c of cases){
     await calcPage.goto(origin+c.path)
     if(c.calculator==='amulet'&&c.kind==='caster'){
       await calcPage.locator('.amulet-options .v-field').click()
       await calcPage.getByRole('option',{name:'Crafted Caster amulet',exact:true}).click()
     }
     const beforeCalc=usageRequests.filter(p=>p.event==='calculator_calculated').length
     for(const [label,value] of Object.entries(c.fields))await calcPage.getByLabel(label,{exact:true}).fill(value)
     assert.equal(usageRequests.filter(p=>p.event==='calculator_calculated').length,beforeCalc)
     await Promise.all([
       calcPage.waitForResponse(r=>r.url()==='https://us.i.posthog.com/i/v0/e/'&&r.request().method()==='POST'&&r.request().postDataJSON()?.event==='calculator_calculated'),
       calcPage.getByRole('button',{name:c.calculator==='ring'?'Calculate Value':'Calculate amulet',exact:true}).click()
     ])
     const captures=usageRequests.filter(p=>p.event==='calculator_calculated')
     assert.equal(captures.length,beforeCalc+1)
     const props=captures.at(-1).properties
     assert.equal(props.calculator,c.calculator)
     assert.equal(props.item_kind,c.kind)
     assert.equal(props.valid,true)
     assert.equal(props.roll_schema,1)
     assert.equal(props.resistance_mode,'separate')
     for(const [key,value] of Object.entries(c.expect))assert.equal(props[key],value)
     assert.deepEqual(new Set(props.stat_names),new Set(Object.keys(c.expect).map(k=>k.slice(5))))
     assert.equal(props.rolls,undefined)
   }
   await calcPage.goto(origin+'/rings')
   await Promise.all([
     calcPage.waitForResponse(r=>r.url()==='https://us.i.posthog.com/i/v0/e/'&&r.request().method()==='POST'&&r.request().postDataJSON()?.event==='calculator_calculated'),
     calcPage.getByRole('button',{name:'Calculate Value',exact:true}).click()
   ])
   const invalid=usageRequests.filter(p=>p.event==='calculator_calculated').at(-1).properties
   assert.equal(invalid.valid,false)
   assert.equal(invalid.roll_schema,undefined)
   await calcPage.close()
   console.log('analytics: all five calculators emit a single validated numeric snapshot only on explicit calculation')

   const tabB=await ctx.newPage()
   await tabB.goto(origin+'/rings')
   assert.equal(await tabB.getByRole('button',{name:'Turn off usage statistics',exact:true}).count(),0)
   assert.equal(await page.getByRole('button',{name:'Turn off usage statistics',exact:true}).count(),0)
   const before=usageRequests.length
   await Promise.all([
     tabB.waitForResponse(r=>r.url()==='https://us.i.posthog.com/i/v0/e/'&&r.request().method()==='POST'),
     tabB.getByRole('button',{name:'Home',exact:true}).click()
   ])
   await tabB.waitForURL(origin+'/')
   assert.ok(usageRequests.length>before)
   await Promise.all([page.waitForResponse(r=>r.url()==='https://us.i.posthog.com/i/v0/e/'&&r.request().method()==='POST'),page.getByRole('link',{name:'Privacy Policy',exact:true}).click()])
   await page.getByRole('button',{name:'Turn off usage statistics',exact:true}).waitFor()
   await Promise.all([tabB.waitForResponse(r=>r.url()==='https://us.i.posthog.com/i/v0/e/'&&r.request().method()==='POST'),tabB.getByRole('link',{name:'Privacy Policy',exact:true}).click()])
   await tabB.getByRole('button',{name:'Turn off usage statistics',exact:true}).waitFor()
   await page.getByRole('button',{name:'Turn off usage statistics',exact:true}).click()
   await tabB.getByRole('button',{name:'Turn on usage statistics',exact:true}).waitFor()
   const afterOptOut=usageRequests.length
   await tabB.getByRole('button',{name:'Home',exact:true}).click()
   await tabB.waitForURL(origin+'/')
   await tabB.waitForTimeout(200)
   assert.equal(usageRequests.length,afterOptOut)
   assert.equal(await tabB.evaluate(()=>localStorage.getItem('akara-optional-analytics')),'no')
   // Refreshing the policy must preserve the refusal.
   await tabB.goto(origin+'/privacy-policy')
   await tabB.getByRole('button',{name:'Turn on usage statistics',exact:true}).waitFor()
   assert.equal(usageRequests.length,afterOptOut)
   await tabB.getByRole('button',{name:'Turn on usage statistics',exact:true}).click()
   await page.getByRole('button',{name:'Turn off usage statistics',exact:true}).waitFor()
   console.log('two already-open tabs: privacy-page opt-out suppresses events, syncs state and persists across reloads')

   // Browser signals override stored consent and never emit usage events.
   for(const [property,value] of [['doNotTrack','1'],['globalPrivacyControl',true]]){
     const blockedContext=await browser.newContext()
     await blockedContext.addInitScript(({property,value})=>{Object.defineProperty(navigator,property,{value,configurable:true});localStorage.setItem('akara-optional-analytics','yes')},{property,value})
     let blockedRequests=0
     await blockedContext.route('**/*',r=>{
       if(r.request().url()==='https://us.i.posthog.com/i/v0/e/')blockedRequests++
       return r.request().url().startsWith(origin)||r.request().url().startsWith('data:')?r.continue():r.abort()
     })
     const blockedPage=await blockedContext.newPage()
     await blockedPage.goto(origin+'/privacy-policy')
     await blockedPage.getByText('Usage statistics: off (browser privacy setting)',{exact:true}).waitFor()
     assert.equal(await blockedPage.getByRole('button',{name:'Turn on usage statistics',exact:true}).count(),0)
     await blockedPage.getByRole('button',{name:'Home',exact:true}).click()
     await blockedPage.waitForURL(origin+'/')
     await blockedPage.waitForTimeout(200)
     assert.equal(blockedRequests,0)
     await blockedContext.close()
   }
   console.log('browser Do Not Track and Global Privacy Control: stored opt-in overridden; zero analytics requests')

 }
 if(errors.length){console.log('Browser errors:',errors);throw new Error('unexpected browser errors')}
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r))}
