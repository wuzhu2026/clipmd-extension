import { snapshot, selectionToMd } from '../core/selection_to_md.js'

const api = globalThis.browser ?? chrome
const status = document.querySelector('p')
const preview = document.querySelector('textarea')
const [markdown, text] = document.querySelectorAll('button')

async function copy(value) {
  try {
    await navigator.clipboard.writeText(value)
    status.textContent = 'Copied.'
  } catch {
    status.textContent = 'Clipboard unavailable. Select and copy the preview manually.'
  }
}

async function openPreview() {
  const [tab] = await api.tabs.query({ active: true, currentWindow: true })
  const [frame] = await api.scripting.executeScript({ target: { tabId: tab.id }, func: snapshot })
  const data = frame.result
  const md = selectionToMd(data)
  if (!md) {
    status.textContent = 'Select text on the page, then click ClipMD.'
    return
  }
  preview.value = md
  preview.hidden = document.querySelector('footer').hidden = false
  status.textContent = ''
  markdown.onclick = () => copy(md)
  text.onclick = () => copy(data.plain)
}

openPreview().catch(() => {
  status.textContent = 'Cannot read this page. Try a regular web page.'
})
