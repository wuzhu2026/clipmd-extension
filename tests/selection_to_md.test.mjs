import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { JSDOM } from 'jsdom'
import { selectionToMd, snapshot } from '../src/core/selection_to_md.js'

const md = html => selectionToMd(JSDOM.fragment(html), { baseURL: 'https://example.org/chat/1' })
const cases = [
  ['empty', '  <p></p>', ''],
  ['heading levels', [1,2,3,4,5,6].map(i => `<h${i}>Title</h${i}>`).join(''),
    [1,2,3,4,5,6].map(i => '#'.repeat(i) + ' Title').join('\n\n')],
  ['paragraphs', '<p>One   two<br>three</p>  <p>Four</p>', 'One two  \nthree\n\nFour'],
  ['mixed lists', '<ul><li>A<ol><li>B<ul><li>C</li></ul></li><li>D</li></ol></li><li>E</li></ul>',
    '- A\n  1. B\n     - C\n  2. D\n- E'],
  ['numbering', '<ol start="10"><li>A<ul><li>B</li></ul></li><li value="15">C</li><li>D</li></ol>',
    '10. A\n    - B\n15. C\n16. D'],
  ['code whitespace', '<pre><code class="hljs language-c++">  x &lt; y\n\n\n    z\n</code></pre>',
    '```c++\n  x < y\n\n\n    z\n```'],
  ['embedded ticks', '<pre>```</pre><p><code>a`b</code></p>', '````\n```\n````\n\n``a`b``'],
  ['inline formatting', '<p><strong>Run <code>a_b</code></strong> <em>now</em> <del>later</del></p>',
    '**Run `a_b`** *now* ~~later~~'],
  ['quote', '<blockquote><p>A</p><p>B</p></blockquote>', '> A\n>\n> B'],
  ['relative and absolute links', '<a href="../x(a)">X</a> <a href="mailto:a@b.co">Mail</a> <a href="http://a.co">A</a>',
    '[X](https://example.org/x%28a%29) [Mail](mailto:a@b.co) [A](http://a.co/)'],
  ['unsafe URLs', '<a href="JaVa&#x09;script:alert(1)">Bad</a> <a href="data:text/html,test">data</a> <a href="file:///x">file</a>', 'Bad data file'],
  ['table', '<table><thead><tr><th>X</th><th>Y</th></tr></thead><tbody><tr><td>a|b</td><td><code>x|y</code></td></tr><tr><td>Z</td></tr></tbody></table>',
    '| X | Y |\n| --- | --- |\n| a\\|b | `x\\|y` |\n| Z |  |'],
  ['AI response', '<article><h3>Try this</h3><p>Use <b>Node</b>.</p><div><button>Copy</button><pre><code class="language-js"><span>run</span>()</code></pre></div><p>Done.</p></article>',
    '### Try this\n\nUse **Node**.\n\n```js\nrun()\n```\n\nDone.'],
]
for (const [name, html, expected] of cases) test(name, () => assert.equal(md(html), expected))

test('no input', () => assert.equal(selectionToMd(null), ''))

// Run exactly the standalone function that scripting.executeScript receives.
const { window } = new JSDOM(`<p>before</p>
  <ol start="4"><li>one</li><li>two</li><li>three</li></ol>
  <pre><code class="language-js">before\n  x()\nafter</code></pre>
  <ul><li><strong>bold</strong></li></ul><p>after</p>`, { runScripts: 'outside-only' })
const capture = window.eval('(' + snapshot.toString() + ')')
test('collapsed selection', () => assert.equal(capture(), null))
for (const [name, from, start, to, end, expected] of [
  ['partial ordered list', 'ol li:nth-child(2)', 1, 'ol li:last-child', 3, '5. wo\n6. thr'],
  ['partial single item', 'ol li:last-child', 1, 'ol li:last-child', 4, '6. hre'],
  ['list into code', 'ol li:last-child', 2, 'code', 3, '6. ree\n\n```js\nbef\n```'],
  ['partial code', 'code', 7, 'code', 12, '```js\n  x()\n```'],
  ['nested emphasis', 'strong', 1, 'strong', 3, '- **ol**']
]) test(name, () => {
  const node = selector => window.document.querySelector(selector).firstChild
  window.getSelection().setBaseAndExtent(node(from), start, node(to), end)
  const result = JSON.parse(JSON.stringify(capture()))
  assert.equal(selectionToMd(result), expected)
  assert.doesNotMatch(JSON.stringify(result), /before|after/)
})

test('manifest scope and popup', async () => {
  const root = new URL('../', import.meta.url)
  const manifest = JSON.parse(await readFile(new URL('manifest.json', root)))
  assert.equal(manifest.manifest_version, 3)
  assert.deepEqual(manifest.permissions, ['activeTab','scripting','clipboardWrite'])
  for (const key of ['host_permissions','background','content_scripts']) assert.ok(!(key in manifest))
  await readFile(new URL(manifest.action.default_popup, root))
})

test('exclude hidden descendants from Markdown', () => {
  assert.equal(md('A<span class="sr-only">reader</span><span style="display:none">css</span><span aria-hidden="true">aria</span><noscript>fallback</noscript>B'), 'AB')
})

test('computed display and hidden ancestors of a real range', () => {
  const { window } = new JSDOM('<style>.off{display:none}</style><p>A<span class="off">css</span><span class="sr-only"><code>reader</code></span>B</p>', { runScripts: 'outside-only' })
  const capture = window.eval('(' + snapshot.toString() + ')')
  const p = window.document.querySelector('p')
  window.getSelection().setBaseAndExtent(p.firstChild, 0, p.lastChild, 1)
  assert.equal(selectionToMd(capture()), 'AB')
  const text = p.querySelector('code').firstChild
  window.getSelection().setBaseAndExtent(text, 0, text, 3)
  assert.equal(selectionToMd(capture()), '')
})
