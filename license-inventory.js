import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
const root=process.cwd()
const readJSON=p=>JSON.parse(readFileSync(p,'utf8'))
const licenseName=/^(license|licence|notice|copying)(\b|[._-])/i
const cleanPath=p=>p.replaceAll('\\','/')
function packageRoot(id){
 const p=cleanPath(id).split('?')[0],idx=p.lastIndexOf('/node_modules/')
 if(idx<0)return null
 const prefix=p.slice(0,idx+14),parts=p.slice(idx+14).split('/')
 return prefix+parts.slice(0,parts[0]?.startsWith('@')?2:1).join('/')
}
export function licenseInventory(){
 return {name:'akara-license-notices',apply:'build',generateBundle(_,bundle){
  const packages=new Map()
  function add(p,scope){
   if(!p)return
   p=cleanPath(p)
   if(packages.has(p)||!existsSync(resolve(p,'package.json')))return
   const meta=readJSON(resolve(p,'package.json'))
   const files=readdirSync(p,{withFileTypes:true}).filter(f=>f.isFile()&&licenseName.test(f.name)).map(f=>f.name)
   let texts=files.map(f=>({source:f,text:readFileSync(resolve(p,f),'utf8')}))
   if(!texts.length&&(meta.name==='firebase'||meta.name.startsWith('@firebase/'))){
    texts=['LICENSE','NOTICE'].flatMap(f=>existsSync(resolve(root,'release-notices/firebase-'+f+'.txt'))?[{source:'Upstream firebase@13.5.1 '+f,text:readFileSync(resolve(root,'release-notices/firebase-'+f+'.txt'),'utf8')}]:[])
   }
   packages.set(p,{name:meta.name,version:meta.version,license:meta.license||'Not declared',scope,texts})
   // These distributables contain prebundled code; conservatively include
   // their declared dependency closure, not merely Rollup module roots.
   if(scope==='prebundle dependency'||meta.name==='posthog-js'){
    for(const dep of Object.keys(meta.dependencies||{})){
      const nested=resolve(p,'node_modules',dep),top=resolve(root,'node_modules',dep)
      add(existsSync(resolve(nested,'package.json'))?nested:top,'prebundle dependency')
    }
   }
  }
  for(const chunk of Object.values(bundle))if(chunk.type==='chunk')for(const id of Object.keys(chunk.modules))add(packageRoot(id),'Rollup module')
  const declared=readJSON(resolve(root,'package.json')).dependencies
  const direct=Object.keys(declared).map(name=>{const meta=readJSON(resolve(root,'node_modules',name,'package.json'));return {name,version:meta.version,license:meta.license||'Not declared'}})
  const rows=[...packages.values()].sort((a,b)=>a.name.localeCompare(b.name))
  const missing=rows.filter(p=>!p.texts.length)
  const headings=rows.map(p=>p.name+' '+p.version+' — '+p.license+' ('+p.scope+')'+(p.texts.length?'':' — license text requires review')).join('\n')
  const full=rows.flatMap(p=>p.texts.map(t=>'\n--- '+p.name+' '+p.version+' ('+t.source+') ---\n'+t.text)).join('\n')
  const inventory=rows.map(({texts,...r})=>({...r,noticeSources:texts.map(t=>t.source),needsReview:!texts.length}))
  const contents='Akara\'s Helper — third-party software notices (release candidate)\n\nPackages detected from Rollup output module IDs plus declared dependencies of selected prebundled packages; not a guarantee of an exhaustive inventory of embedded third-party code. Review all missing notices before deployment. No ownership claimed over third-party code or game data.\n\n'+headings+'\n\nCinzel — SIL OFL 1.1 (see fonts/cinzel/OFL.txt). Source: Google Fonts / Cinzel Project Authors.\n'+full
  this.emitFile({type:'asset',fileName:'third-party-notices.txt',source:contents})
  this.emitFile({type:'asset',fileName:'third-party-inventory.json',source:JSON.stringify({scope:'Rollup module roots + declared dependency closure for selected prebundled packages; additional embedded code may need review',directDependencies:direct,packages:inventory,missing:missing.map(x=>x.name)},null,2)})
 }}
}
