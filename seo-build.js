import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'
import {seoPages,siteOrigin,utilityPaths,pageMeta} from './src/seoContent.js'

const h=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
export const indexablePaths=Object.keys(seoPages)
export function renderStaticPage(template,path) {
  const meta=pageMeta(path)
  if(!template.includes('<div id="app"></div>'))throw new Error('Expected empty Vue mount element in built HTML')
  const tags=[
    '<meta name="description" content="'+h(meta.description)+'">',
    '<meta name="robots" content="'+(meta.indexable?'index, follow':'noindex, follow')+'">',
    ...(meta.canonical?['<link rel="canonical" href="'+h(meta.canonical)+'">']:[]),
    '<meta property="og:type" content="website">',
    '<meta property="og:title" content="'+h(meta.title)+'">',
    '<meta property="og:description" content="'+h(meta.description)+'">',
    ...(meta.canonical?['<meta property="og:url" content="'+h(meta.canonical)+'">']:[]),
    '<meta name="twitter:card" content="summary">'
  ].join('\n    ')
  const page=seoPages[path]
  const content=page?'<main id="initial-page" style="max-width:820px;margin:60px auto;padding:24px;color:#efe4cf;background:#1b1815;border:1px solid #6c5637;border-radius:10px;font:16px/1.6 system-ui,sans-serif">'+
    '<h1>'+h(page.heading)+'</h1>'+
    page.summary.map(p=>'<p>'+h(p)+'</p>').join('')+
    (page.sections||[]).map(s=>'<section><h2>'+h(s.heading)+'</h2><p>'+h(s.text)+'</p></section>').join('')+
    '<nav aria-label="Related calculators and guides" style="display:flex;flex-wrap:wrap;gap:16px">'+page.links.map(l=>'<a style="color:#f4dca7" href="'+h(l.href)+'">'+h(l.label)+'</a>').join('')+'</nav>'+
    '<p>Independent Diablo II fan project. '+(path==='/guides/crafted-rings'?'':'The interactive calculator requires JavaScript.')+'</p></main>'
    :'<main id="initial-page"><h1>'+h(meta.heading)+'</h1><p>The interactive page requires JavaScript.</p><a href="/">Return to Akara&#39;s Helper</a></main>'
  return template.replace(/<title>[\s\S]*?<\/title>/i,'<title>'+h(meta.title)+'</title>\n    '+tags)
    .replace('<div id="app"></div>','<div id="app">'+content+'</div>')
}
export function sitemapXml() {
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
    indexablePaths.map(path=>'  <url><loc>'+h(siteOrigin+path)+'</loc></url>').join('\n')+'\n</urlset>\n'
}
export function robotsText() {
  return 'User-agent: *\nAllow: /\nSitemap: '+siteOrigin+'/sitemap.xml\n'
}
export async function writeSeoPages(outDir) {
  const template=await readFile(resolve(outDir,'index.html'),'utf8')
  for(const route of [...indexablePaths,...utilityPaths]){
    const target=resolve(outDir,route==='/'?'index.html':route.slice(1)+'.html')
    await mkdir(dirname(target),{recursive:true})
    await writeFile(target,renderStaticPage(template,route),'utf8')
  }
  await writeFile(resolve(outDir,'sitemap.xml'),sitemapXml(),'utf8')
  await writeFile(resolve(outDir,'robots.txt'),robotsText(),'utf8')
}
export function seoPagesPlugin(){
  let output
  return {name:'akara-static-search-pages',apply:'build',configResolved(config){output=resolve(config.root,config.build.outDir)},async closeBundle(){await writeSeoPages(output)}}
}
