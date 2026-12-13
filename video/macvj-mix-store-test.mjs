// node video/macvj-mix-store-test.mjs — never touch the working copy's mixes.
import assert from 'node:assert/strict'
import {mkdtemp, readFile, realpath, rm, symlink, unlink, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import {createServer} from 'vite'

const root=await mkdtemp(join(await realpath(tmpdir()),'macvj-mix-store-'))
const file=join(root,'mixes.json'), lock=join(root,'.mixes.json.tmp')
const empty='{"version":1,"mixes":[]}\n'
const text=JSON.stringify({version:1,mixes:[
  {id:'preset-0',name:'蛍',clips:[{source:'app:0:0',beats:16}]},
]},null,2)+'\n'
let server,browser
try {
  await writeFile(file,empty)
  await writeFile(join(root,'index.html'),'<script type="module" src="/entry.js"></script>')
  await writeFile(join(root,'entry.js'),"import mixes from './mixes.json?raw'; window.mixFile=mixes")
  server=await createServer({
    root, configFile:fileURLToPath(new URL('../vite.config.ts', import.meta.url)),
    server:{host:'127.0.0.1',port:0,fs:{allow:[root]}},logLevel:'error',optimizeDeps:{noDiscovery:true},
  })
  assert.equal(server.config.root,root)
  await server.listen()
  const origin='http://127.0.0.1:'+server.httpServer.address().port
  const request=(data,from=origin,type='application/json')=>fetch(origin+'/api/macvj/mixes',{
    method:'POST',headers:{origin:from,'content-type':type},body:JSON.stringify(data),
  })
  const save={action:'save',previous:empty,text}
  assert.equal((await fetch(origin+'/api/macvj/mixes')).status,405)
  assert.equal((await request(save,'https://example.org')).status,403)
  assert.equal((await request(save,origin,'text/plain')).status,415)
  assert.equal((await request({...save,text:'{}'})).status,400)
  assert.equal((await request({...save,text:' '.repeat(1024*1024)+empty})).status,413)
  await writeFile(lock,'another writer')
  assert.equal((await request(save)).status,409)
  assert.equal(await readFile(lock,'utf8'),'another writer')
  await unlink(lock)
  assert.equal(await (await request({action:'load'})).text(),empty)

  browser=await chromium.launch()
  const page=await browser.newPage()
  page.setDefaultTimeout(5000)
  await page.goto(origin)
  await page.waitForFunction(()=>window.mixFile!==undefined)
  assert.equal(await page.evaluate(()=>window.mixFile),empty)
  let navigated=false
  page.on('framenavigated',()=>{navigated=true})
  const result=await page.evaluate(async data=>{
    const response=await fetch('/api/macvj/mixes',{
      method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data),
    })
    return [response.status,await response.text()]
  },save)
  assert.deepEqual(result,[200,text])
  assert.equal(await readFile(file,'utf8'),text)
  assert.equal((await request({...save,text:empty})).status,409)
  assert.equal(await (await request({action:'load'})).text(),text)
  await page.waitForTimeout(600) // Let Vite process the atomic rename.
  assert.equal(navigated,false,'Saving a mix must not restart the player')
  await page.reload()
  await page.waitForFunction(()=>window.mixFile!==undefined)
  assert.equal(await page.evaluate(()=>window.mixFile),text)
  await browser.close()

  const writes=await Promise.all([empty,empty+'\n'].map(value=>request({action:'save',previous:text,text:value})))
  assert.deepEqual(writes.map(r=>r.status).sort(),[200,409])
  await unlink(file)
  await writeFile(join(root,'other.json'),empty)
  await symlink('other.json',file)
  assert.equal((await request({action:'load'})).status,500)
  assert.equal((await request(save)).status,500)
  assert.equal(await readFile(join(root,'other.json'),'utf8'),empty)
  await assert.rejects(readFile(lock),{code:'ENOENT'})
  console.log('Mix saves persist without reloading. Origin, schema, size, conflicts and symlinks OK')
} finally {
  if(browser?.isConnected())await browser.close()
  await server?.close()
  await rm(root,{recursive:true,force:true})
}
