import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { JSDOM } from 'jsdom'
import { snapshot } from '../src/core/selection_to_md.js'

const html = await readFile(new URL('../src/popup/index.html', import.meta.url), 'utf8')
const selection = { ...snapshot(JSDOM.fragment('<strong>Hello</strong>')), plain: 'Hello' }
for (const mode of ['selection', 'empty', 'restricted']) {
  test('popup ' + mode, async t => {
    const { document } = new JSDOM(html).window
    const writes = []
    const browser = {
      tabs: { query: async () => [{ id: 7 }] },
      scripting: { executeScript: async ({ target, func }) => {
        assert.deepEqual(target, { tabId: 7 })
        assert.equal(func, snapshot)
        if (mode === 'restricted') throw new Error('Restricted page')
        return [{ result: mode === 'empty' ? null : selection }]
      } }
    }
    Object.assign(globalThis, { document, browser })
    navigator.clipboard = { writeText: async value => writes.push(value) }
    t.after(() => {
      delete navigator.clipboard
      delete globalThis.document
      delete globalThis.browser
    })
    await import('../src/popup/popup.js?' + mode)
    await new Promise(resolve => setImmediate(resolve))
    assert.deepEqual(writes, [])
    assert.equal(document.querySelector('footer').hidden, mode !== 'selection')
    if (mode === 'selection') {
      assert.equal(document.querySelector('textarea').value, '**Hello**')
      for (const button of document.querySelectorAll('button')) button.click()
      assert.deepEqual(writes, ['**Hello**', 'Hello'])
    } else {
      assert.equal(document.querySelector('p').textContent, mode === 'empty'
        ? 'Select text on the page, then click ClipMD.'
        : 'Cannot read this page. Try a regular web page.')
    }
  })
}
