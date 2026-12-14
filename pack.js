import {build} from 'esbuild'
import fs from 'node:fs'
const {outputFiles:[bundle]}=await build({
 entryPoints:['main.ts'],bundle:true,format:'iife',minify:true,write:false,
 target:'es2019',define:{'import.meta.env.DEV':'false'}
})
const html=fs.readFileSync('index.html','utf8')
fs.writeFileSync('PLAY.html',html.replace('<script type="module" src="./main.ts"></script>',()=>'<script>'+bundle.text.replaceAll('</script','<\\/script')+'</script>'))
const {outputFiles:[online]}=await build({
 entryPoints:['main.ts'],bundle:true,format:'iife',minify:true,write:false,target:'es2019',
 define:{'import.meta.env.DEV':'false'},
 plugins:[{name:'server-only-answers',setup(b){b.onLoad({filter:/bank\.json$/},()=>({contents:'[]',loader:'json'}))}}]
})
fs.writeFileSync('dist/online.html',html.replace('<script type="module" src="./main.ts"></script>',()=>'<script>'+online.text.replaceAll('</script','<\\/script')+'</script>'))
