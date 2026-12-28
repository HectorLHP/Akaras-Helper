import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {seoPages,siteOrigin,pageMeta,utilityPaths} from '../src/seoContent.js'
import {indexablePaths,renderStaticPage,sitemapXml,robotsText} from '../seo-build.js'
const template='<!doctype html><html lang="en"><head><title>Base</title></head><body><div id="app"></div><script src="/assets/index.js"></script></body></html>'
test('every public page gets unique static metadata and crawlable useful content',()=>{
  const titles=new Set(), descriptions=new Set()
  for(const path of indexablePaths){
    const meta=pageMeta(path), html=renderStaticPage(template,path)
    assert.equal(meta.indexable,true)
    assert.equal(meta.canonical,siteOrigin+path)
    assert.match(html,/<h1>[^<]+<\/h1>/)
    assert.ok(html.includes('rel="canonical" href="'+siteOrigin+path+'"'))
    assert.ok(html.includes('name="robots" content="index, follow"'))
    assert.ok(html.includes('<script src="/assets/index.js">'))
    assert.ok(html.includes('href="/rings')||path==='/rings')
    for(const link of seoPages[path].links){
      assert.ok(indexablePaths.includes(link.href.split('?')[0]))
      assert.ok(html.includes('href="'+link.href+'"'))
    }
    titles.add(meta.title); descriptions.add(meta.description)
  }
  assert.equal(titles.size,indexablePaths.length)
  assert.equal(descriptions.size,indexablePaths.length)
})
test('sitemap includes only actual canonical public content',()=>{
  const sitemap=sitemapXml()
  for(const path of indexablePaths)assert.ok(sitemap.includes('<loc>'+siteOrigin+path+'</loc>'))
  assert.equal((sitemap.match(/<url>/g)||[]).length,indexablePaths.length)
  for(const path of utilityPaths)assert.ok(!sitemap.includes(siteOrigin+path))
  assert.ok(!sitemap.includes('/home'))
  assert.ok(robotsText().includes('Sitemap: '+siteOrigin+'/sitemap.xml'))
})
test('utility and nonexistent paths are not indexable; old homepage aliases canonical root',()=>{
  for(const path of utilityPaths)assert.match(renderStaticPage(template,path),/name="robots" content="noindex, follow"/)
  assert.equal(pageMeta('/not-a-route').indexable,false)
  assert.equal(pageMeta('/home').canonical,siteOrigin+'/')
})
test('Firebase has explicit public routes and does not soft-404 arbitrary paths',async()=>{
 const cfg=JSON.parse(await readFile(new URL('../firebase.json',import.meta.url),'utf8')).hosting
 assert.equal(cfg.cleanUrls,true)
 assert.equal(cfg.trailingSlash,false)
 assert.deepEqual(cfg.redirects,[{source:'/home',destination:'/',type:301}])
 assert.ok(!cfg.rewrites.some(r=>r.source==='**'))
 for(const path of [...indexablePaths.filter(p=>p!=='/'),...utilityPaths])assert.ok(cfg.rewrites.some(r=>r.source===path&&r.destination===path+'.html'))
})
