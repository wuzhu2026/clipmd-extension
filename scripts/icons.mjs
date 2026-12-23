import { writeFileSync, mkdirSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

function uint(value) {
  const bytes = Buffer.alloc(4)
  bytes.writeUInt32BE(value)
  return bytes
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data])
  return Buffer.concat([uint(data.length), body, uint(crc32(body))])
}

// Shapes use a 16-unit grid. The clip and the M share the same center line.
const slate = [15, 23, 42], sky = [56, 189, 248], ice = [103, 232, 249]
function rounded(x, y, w, h, r) {
  return Math.hypot(Math.max(0, Math.abs(x) - w + r), Math.max(0, Math.abs(y) - h + r)) <= r
}

function sample(x, y) {
  if (!rounded(x, y - 8, 8, 8, 3.5)) return null
  if (rounded(x, y - 3, 3, 1, 0.9)) return ice
  if (y >= 5 && y <= 12.5 && x <= 5 &&
      (x >= 3 || Math.abs(y - (10 - 1.25 * x)) <= 1.55)) return ice
  if (rounded(x, y - 8.5, 6.5, 6, 2) && !rounded(x, y - 8.5, 5.6, 5.1, 1.1)) return sky
  return slate
}

mkdirSync('icons', { recursive: true })
for (const size of [16, 32, 48, 128]) {
  const pixels = Buffer.alloc(size * (1 + 4 * size))
  let offset = 0
  for (let y = 0; y < size; y++) {
    offset++ // PNG filter 0
    for (let x = 0; x < size; x++) {
      const rgb = [0, 0, 0]
      let hits = 0
      for (let i = 0; i < 64; i++) {
        const color = sample(Math.abs((x + (i % 8 + .5) / 8) * 16 / size - 8),
          (y + ((i >> 3) + .5) / 8) * 16 / size)
        if (!color) continue
        hits++
        for (let c = 0; c < 3; c++) rgb[c] += color[c]
      }
      for (const sum of rgb) pixels[offset++] = Math.round(sum / (hits || 1))
      pixels[offset++] = Math.round(255 * hits / 64)
    }
  }
  const header = Buffer.concat([uint(size), uint(size), Buffer.from([8, 6, 0, 0, 0])])
  writeFileSync(`icons/icon-${size}.png`, Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))
  ]))
}
