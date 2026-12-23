import { globSync } from "node:fs"
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const root = resolve(import.meta.dirname, '..')
const out = resolve(root, 'store-listing')
await mkdir(out, {recursive:true})

const logo = `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
  <rect width="300" height="300" rx="66" fill="#172f36"/>
  <rect x="36" y="55" width="228" height="208" rx="30" fill="#09675f" stroke="#f6f9f9" stroke-width="14"/>
  <rect x="87" y="31" width="126" height="48" rx="22" fill="#f6f9f9" stroke="#172f36" stroke-width="8"/>
  <path fill="#f6f9f9" d="M72 222V105H108L150 162L192 105H228V222H194V157L150 214L106 157V222Z"/>
</svg>`
const css = `
*{box-sizing:border-box}
body{margin:0;color:#172f36;font:20px system-ui,sans-serif;--ink:#09675f}
main{height:100vh;overflow:hidden;background:linear-gradient(145deg,#f6f9f9,#e5f4ef 56%,#cce8e3)}
h1{text-align:center;font-size:48px;letter-spacing:-1px;margin:0;font-weight:730}
em{margin-left:6px}em,a{font-style:normal;color:var(--ink)}
.row{display:flex;align-items:center;justify-content:space-between}
.card{background:white;border-radius:19px;overflow:hidden;box-shadow:0 18px 40px -14px #164a4838,0 0 0 1px #164a481c}
::selection,::highlight(selected){background:rgba(39,204,167,.29)}
pre,code{font-family:Menlo,monospace}
.arrow{width:46px;height:46px;border-radius:50%;background:var(--ink);padding:11px;color:white}
`
const arrow = `<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>`
const promo = `<style>
main{padding:37px 30px}header{display:flex;align-items:center;gap:16px}
header svg{width:68px}h1{font-size:54px;letter-spacing:-1.5px}
p{font-size:21px;letter-spacing:-.55px;margin:15px 0 30px;font-weight:500}
code{display:inline-flex;align-items:center;gap:15px;background:white;padding:14px 19px;border-radius:12px;font-size:18px;color:var(--ink)}
.arrow{width:21px;height:21px;padding:0;background:none;color:var(--ink)}
</style><main><header>${logo}<h1>ClipMD</h1></header>
<p>Copy any web selection as Markdown.</p>
<code><b>**bold**</b>${arrow}Markdown</code></main>`
const hero = `<style>
main{padding:93px 56px}h1{margin-bottom:66px}
article{width:580px;height:505px}
nav{display:flex;align-items:center;padding:15px 20px;background:#f3f7f7;border-bottom:1px solid #dfebea}
i{width:11px;height:11px;background:#acc3c1;border-radius:50%;margin-right:7px}
small{background:white;border-radius:8px;padding:6px 16px;margin-left:19px;flex:1;color:#526b70;font-size:15px}
section{padding:34px 38px;color:#354f55;line-height:1.54}
h2{color:#172f36;font-size:34px;letter-spacing:-1px;margin:0}
p{margin:15px 0}a{text-underline-offset:3px}
aside{width:502.5px;height:505px}iframe{border:0;width:402px;height:404px;transform:scale(1.25);transform-origin:0 0}
</style><main><h1>Select only what you need. <em>Copy as Markdown.</em></h1>
<div class="row"><article class="card"><nav><i></i><i></i><i></i><small>example.org / handbook / writing</small></nav>
<section><h2>Writing for the web</h2>
<p>People often scan a page before they read it. Help them find the answers they need.</p>
<div id="source"><p>Lead with the <strong>main idea</strong>. Use short headings to make each section easy to scan.</p>
<p>Choose <strong>descriptive links</strong> so readers know where they lead. See the <a href="https://example.org/style">style guide</a> for examples.</p></div>
<p>Read your draft aloud before publishing.</p></section></article>
${arrow}<aside class="card"><iframe></iframe></aside></div></main>`
const badges = [
  ['M3 4h18v12H3z M8 21h8m-4-5v5','Runs locally'],
  ['M12 2l9 4v6q-1 7-9 10-8-3-9-10V6z M8 12l3 3 5-6','No account or tracking'],
  ['M2 4h20v16H2z M2 9h20 M6 6.5h4','Active-tab access only']
]
const features = `<style>
main{padding:56px 60px}h1{margin-bottom:42px}
article{width:536px;height:486px;padding:30px 34px}
header{font-size:17px;font-weight:700;color:var(--ink);border-bottom:1px solid #dce8e7;padding-bottom:17px}
ul{padding-left:24px;line-height:1.7;margin:19px 0}
li::marker{color:var(--ink)}
pre{font-size:19px;line-height:1.53;margin:18px 0 22px}
#source pre{background:#f1f6f6;border-radius:9px;padding:14px 17px}
table{border-collapse:collapse;width:100%;font-size:18px}
th,td{text-align:left;border:1px solid #d3e3e1;padding:9px 15px}
th{background:#f1f6f6}
.output{background:#172f36;color:#f6f9f9}
.output header{color:#92e8d4;border-color:#395459}
footer,span{display:flex;align-items:center;justify-content:center;gap:12px}
footer{margin-top:49px;font-weight:600;gap:32px}
footer svg{width:26px;color:var(--ink)}
i{height:5px;width:5px;border-radius:50%;background:#75a59e}
</style><main><h1>Lists, code and tables. <em>All in Markdown.</em></h1>
<div class="row"><article class="card"><header>Web selection</header>
<div id="source"><ul><li>Read the image width.</li><li>Calculate the aspect ratio.</li></ul>
<pre><code class="language-js">const ratio = width / height;
console.log(ratio);</code></pre>
<table><tr><th>Size</th><th>Width</th><th>Height</th></tr>
<tr><td>Small</td><td>640</td><td>400</td></tr>
<tr><td>Large</td><td>1280</td><td>800</td></tr></table></div></article>
${arrow}<article class="card output"><header>Markdown</header><pre></pre></article></div>
<footer>${badges.map(([path,label])=>`<span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg>${label}</span>`).join('<i></i>')}</footer></main>`

// Prefer the workspace's headless Chromium when available on macOS.
const shell = globSync('*/mac-arm64/*/chrome-headless-shell', {
  cwd: resolve(root, '../../tools/video_engine/node_modules/.remotion/chrome-headless-shell')
})[0]
const executablePath = process.env.CHROME_BIN || (shell
  ? resolve(root, '../../tools/video_engine/node_modules/.remotion/chrome-headless-shell', shell)
  : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
const browser = await chromium.launch({
  executablePath,
  args: process.env.CHROME_SINGLE_PROCESS || executablePath.endsWith('chrome-headless-shell') ? ['--single-process','--disable-gpu'] : [],
  ignoreDefaultArgs: ['--no-sandbox']
})
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  const files = ['/src/popup/index.html','/src/popup/popup.css','/src/popup/popup.js','/src/core/selection_to_md.js']
  await page.route('**/*', route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/') return route.fulfill({contentType:'text/html',body:'<!doctype html>'})
    return files.includes(path) ? route.fulfill({path:root + path}) : route.abort()
  })
  await page.addInitScript(() => {
    if (window !== parent) window.browser = {
      tabs:{query:async () => [{id:1}]},
      scripting:{executeScript:async () => [{result:parent.data}]}
    }
  })
  await page.goto('https://example.org/')
  async function render(name,width,height,html) {
    await page.setViewportSize({width,height})
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>${css}</style>${html}`)
    if (await page.locator('#source').count()) {
      const md = await page.evaluate(async () => {
        const {snapshot,selectionToMd} = await import('/src/core/selection_to_md.js')
        const range = document.createRange()
        range.selectNodeContents(document.querySelector('#source'))
        getSelection().removeAllRanges()
        getSelection().addRange(range)
        window.data = snapshot()
        getSelection().removeAllRanges()
        CSS.highlights.set('selected',new Highlight(range))
        const output = selectionToMd(window.data)
        const frame = document.querySelector('iframe')
        if (frame) frame.src = '/src/popup/index.html'
        else document.querySelector('.output pre').textContent = output
        return output
      })
      assert(md)
      if (html === hero) {
        const popup = page.frameLocator('iframe')
        await popup.locator('footer').waitFor()
        assert.equal(await popup.locator('textarea').inputValue(),md)
        assert(await popup.locator('textarea').evaluate(el=>el.scrollHeight<=el.clientHeight))
      }
    }
    const png = await page.screenshot({path:resolve(out,name+'.png'),omitBackground:true})
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height])
    console.log(name,width,height,png.length)
  }
  await render('logo-300x300',300,300,logo)
  await render('promo-tile-440x280',440,280,promo)
  await render('screenshot-1-hero',1280,800,hero)
  await render('screenshot-2-features',1280,800,features)
} finally {
  await browser.close()
}
