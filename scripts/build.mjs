import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { crc32 } from 'node:zlib'

// Explicit runtime files only. Never traverse a symlink into another directory.
function read(path) {
  const parts = path.split('/')
  for (let i = 1; i <= parts.length; i++) {
    const stat = lstatSync(parts.slice(0, i).join('/'))
    if (i === parts.length ? !stat.isFile() : !stat.isDirectory()) {
      throw new Error('Unexpected package path: ' + path)
    }
  }
  return readFileSync(path)
}

const manifest = JSON.parse(read('manifest.json'))
const assets = [
  'src/core/selection_to_md.js',
  'src/popup/index.html',
  'src/popup/popup.css',
  'src/popup/popup.js',
  ...[16, 32, 48, 128].map(size => `icons/icon-${size}.png`)
].map(path => [path, read(path)])

// ZIP32, stored entries, fixed DOS date (1980-01-01) for reproducible builds.
function u16(...values) {
  const bytes = Buffer.alloc(values.length * 2)
  values.forEach((value, i) => bytes.writeUInt16LE(value, i * 2))
  return bytes
}

function u32(...values) {
  const bytes = Buffer.alloc(values.length * 4)
  values.forEach((value, i) => bytes.writeUInt32LE(value, i * 4))
  return bytes
}

function zip(files) {
  const local = [], directory = []
  let offset = 0
  for (const [path, data] of files) {
    const name = Buffer.from(path)
    const fields = Buffer.concat([
      u16(20, 0x800, 0, 0, 33), u32(crc32(data), data.length, data.length), u16(name.length, 0)
    ])
    const header = Buffer.concat([u32(0x04034b50), fields, name])
    local.push(header, data)
    directory.push(u32(0x02014b50), u16(20), fields, u16(0, 0, 0), u32(0, offset), name)
    offset += header.length + data.length
  }
  const index = Buffer.concat(directory)
  return Buffer.concat([...local, index, u32(0x06054b50), u16(0, 0, files.length, files.length),
    u32(index.length, offset), u16(0)])
}

mkdirSync('dist', { recursive: true })
for (const target of ['chrome', 'firefox']) {
  const config = { ...manifest }
  if (target === 'chrome') delete config.browser_specific_settings
  const files = [['manifest.json', Buffer.from(JSON.stringify(config, null, 2) + '\n')], ...assets]
  const archive = zip(files)
  const output = `dist/clipmd-${target}.zip`
  writeFileSync(output, archive)
  console.log(output, archive.length, 'bytes', files.map(([path]) => path))
}
