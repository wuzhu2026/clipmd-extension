import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const cases = [
  ['ordered', '<ol start="8"><li>one</li><li>two</li><li>three</li><li>four</li></ol>',
    'li:nth-child(2)', 0, 'li:nth-child(3)', 5, '9. two\n10. three'],
  ['nested', '<ul><li>skip</li><li>root<ul><li>one</li><li>two</li></ul></li><li>end</li></ul>',
    'li:nth-child(2)', 0, 'ul ul li:last-child', 3, '- root\n  - one\n  - two'],
  ['code', '<pre><code class="language-python">before\nif x:\n  run()\nafter</code></pre>',
    'code', 7, 'code', 21, '```python\nif x:\n  run()\n```'],
  ['table', '<table><tr><th>A</th><th>B</th></tr><tr><td>x|y</td><td>1</td></tr><tr><td>Z</td><td>2</td></tr></table>',
    'th', 0, 'tr:last-child td:last-child', 1, '| A | B |\n| --- | --- |\n| x\\|y | 1 |\n| Z | 2 |'],
  ['quote', '<blockquote><p>one</p><p>two</p><ul><li>A</li><li>B</li></ul></blockquote>',
    'p', 0, 'li:last-child', 1, '> one\n>\n> two\n>\n> - A\n> - B'],
  ['hidden', '<p>A<span class="sr-only">reader</span><span aria-hidden="true">aria</span><span class="off">css</span><span style="display:none">inline</span><noscript>fallback</noscript><span>B</span></p>',
    'p', 0, 'span:last-child', 1, 'AB'],
  ['inline', '<p><b>bold</b> <em>italic</em> <code>x</code> <a href="../doc">link</a> <a href="javascript:void(0)">bad</a> <a href="data:text/plain,x">data</a></p>',
    'b', 0, 'a:last-child', 4, '**bold** *italic* `x` [link](https://example.org/doc) bad data']
]

const context = await chromium.launchPersistentContext('', {
  ignoreDefaultArgs: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  permissions: ['clipboard-read', 'clipboard-write'],
  executablePath: process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: process.env.CHROME_SINGLE_PROCESS ? ['--single-process', '--disable-gpu'] : []
})
try {
  context.setDefaultTimeout(10000)
  console.log(context.browser().version())
  const files = ['/src/popup/index.html', '/src/popup/popup.css', '/src/popup/popup.js', '/src/core/selection_to_md.js']
  await context.route('**/*', route => {
    const path = new URL(route.request().url()).pathname
    if (files.includes(path)) return route.fulfill({ path: import.meta.dirname + '/..' + path })
    if (path === '/chat/1') return route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><style>.off{display:none}.sr-only{position:absolute;clip:rect(0,0,0,0)}</style><main></main>'
    })
    return route.abort()
  })
  const [page] = context.pages()
  await page.goto('https://example.org/chat/1')
  const cdp = await context.newCDPSession(page)
  const { frameTree } = await cdp.send('Page.getFrameTree')
  const { executionContextId } = await cdp.send('Page.createIsolatedWorld', {
    frameId: frameTree.frame.id, worldName: 'ClipMD'
  })

  // Headless Shell has no extension service. Bridge only tab lookup and dispatch,
  // executing the popup's actual serialized function in the selected frame.
  const popup = await context.newPage()
  popup.on('pageerror', console.error)
  await popup.exposeFunction('inject', async source => {
    const { result, exceptionDetails } = await cdp.send('Runtime.evaluate', {
      contextId: executionContextId, expression: '(' + source + ')()', returnByValue: true
    })
    assert.equal(exceptionDetails, undefined)
    return result.value
  })
  await popup.addInitScript(() => {
    window.browser = {
      tabs: { query: async () => [{ id: 1 }] },
      scripting: { executeScript: async ({ target, func }) => {
        if (target.tabId !== 1) throw new Error('Wrong target')
        return [{ result: await window.inject(func.toString()) }]
      } }
    }
  })
  for (const [name, html, from, start, to, end, md] of cases) {
    const plain = await page.evaluate(({ html, from, start, to, end }) => {
      document.querySelector('main').innerHTML = html
      const node = selector => document.querySelector(selector).firstChild
      getSelection().setBaseAndExtent(node(from), start, node(to), end)
      return getSelection().toString()
    }, { html, from, start, to, end })
    await popup.bringToFront()
    await popup.goto('https://popup.test/src/popup/index.html')
    await popup.waitForFunction(() => document.querySelector('p').textContent !== 'Reading selection…')
    assert.equal(await popup.locator('p').textContent(), '', name)
    assert.equal(await popup.locator('textarea').inputValue(), md, name)
    for (const [i, expected] of [md, plain].entries()) {
      await popup.evaluate(async () => {
        await navigator.clipboard.writeText('sentinel')
        document.querySelector('p').textContent = ''
      })
      await popup.locator('button').nth(i).click()
      await popup.waitForFunction(() => document.querySelector('p').textContent)
      assert.equal(await popup.locator('p').textContent(), 'Copied.', name)
      assert.equal(await popup.evaluate(() => navigator.clipboard.readText()), expected, name)
    }
    console.log('PASS', name, 'preview + Markdown + plain')
  }
  const browser = await context.browser().newBrowserCDPSession()
  for (const allowWithoutSanitization of [false, true]) {
    await browser.send('Browser.setPermission', {
      permission: { name: 'clipboard-write', allowWithoutSanitization },
      setting: 'denied', origin: 'https://popup.test'
    })
  }
  await popup.locator('button').first().click()
  await popup.getByText('Clipboard unavailable.', { exact: false }).waitFor()
  assert.equal(await popup.locator('textarea').inputValue(), cases.at(-1).at(-1))
  console.log('PASS clipboard denied + manual preview')
} finally {
  await context.close()
}
