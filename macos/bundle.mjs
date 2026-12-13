// Vite's normal multipage build is served over HTTP. Ship the same player
// to WKWebView as one self-contained document without module fetches.
import {build} from 'vite'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
const mixes=await readFile('mixes.json','utf8')
const buildResult=await build({configFile:false,define:{__MACVJ_MIXES__:JSON.stringify(mixes)},build:{
  target:'safari16', write:false,
  lib:{entry:'src/macvj/main.ts',name:'MacVJ',formats:['iife']},
}})
const {output}=Array.isArray(buildResult)?buildResult[0]:buildResult
const script=output.find(i=>i.type==='chunk' && i.isEntry).code
const styles=output.filter(i=>i.type==='asset'&&i.fileName.endsWith('.css')).map(i=>i.source).join('\n')
const html=await readFile('macvj.html','utf8')
const inline=html.replace('<script type="module" src="/src/macvj/main.ts"></script>',
  ()=>'<style>'+styles+'</style><script>'+script.replace(/<\/script/gi,tag=>'<\\/'+tag.slice(2))+'</script>')
if(inline===html) throw Error('MacVJ entry not found')
await mkdir('video/out/macvj',{recursive:true})
await writeFile('video/out/macvj/MacVJ.html',inline)
