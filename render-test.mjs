// Count work submitted by Three.js (including shadow passes). No hardware
// timing assumptions. Use identical cameras and a fixed 60 Hz game clock.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { layout } from './layout.mjs'
import { readFileSync } from 'node:fs'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const harness = `
import {createScene} from './src/scene.js'
import {episodes,phase,setupEpisode} from './src/missions.js'
import binary from './assets/arena.wasm'
import {infantryReady} from './src/infantry.js'
const K=STATE_OFFSETS
const w=new WebAssembly.Instance(new WebAssembly.Module(binary)).exports
const p=w.blood_alloc(K.STATE_SIZE*8,8),s=new Float64Array(w.memory.buffer,p,K.STATE_SIZE)
window.sample=async(id)=>{
 await infantryReady
 s.fill(0)
 s[K.AIM_Z]=-1
 setupEpisode(s,K,phase(episodes[id],0))
 w.step(p,K.STATE_SIZE,1)
 const canvas=document.createElement('canvas')
 const scene=createScene(canvas,s)
 const info=window.stats
 info.autoReset=false
 const result=[]
 for(const indoor of [false,true]){
  if(indoor){s[K.PX]=s[K.ROOMS];s[K.PZ]=s[K.ROOMS+1]}
  const draw=()=>{s[K.ELAPSED]+=1/60;scene.draw(1/60,0,0,{fov:72,motion:true})}
  draw()
  info.reset()
  for(let i=0;i<12;i++)draw()
  result.push({episode:episodes[id].name,indoor,calls:Math.round(info.render.calls/12),triangles:Math.round(info.render.triangles/12),pixels:canvas.width*canvas.height})
 }
 scene.dispose()
 return result
}
`
  const js = (
    await build({
      stdin: { contents: harness, resolveDir: process.cwd() },
      bundle: true,
      write: false,
      plugins: [
        {
          name: 'stats',
          setup(b) {
            b.onLoad({ filter: /\/src\/scene\.js$/ }, ({ path }) => ({
              contents: readFileSync(path, 'utf8').replace(
                'renderer.autoClear = false',
                'window.stats=renderer.info; renderer.autoClear=false',
              ),
            }))
          },
        },
      ],
      loader: { '.webp': 'dataurl', '.woff2': 'dataurl', '.glb': 'binary', '.wasm': 'binary' },
      define: { STATE_OFFSETS: JSON.stringify(layout) },
    })
  ).outputFiles[0].text
  for (const mobile of [true, false]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 844, height: 390 } : { width: 1440, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: mobile ? 3 : 1,
    })
    await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1">')
    await page.addScriptTag({ content: js })
    for (const id of [0, 25])
      console.log(JSON.stringify({ mobile, samples: await page.evaluate((id) => sample(id), id) }))
    await page.close()
  }
} finally {
  await browser.close()
}
