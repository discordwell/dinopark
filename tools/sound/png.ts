// A PNG file of an RGB picture (8 bits a channel, no filter), for the sound tool's spectrograms.
import { crc32, deflateSync } from 'node:zlib'
import type { Picture } from '../../src/soundpage/spectrogram.ts'

function chunk(type: string, data: Buffer): Buffer {
  const head = Buffer.alloc(8)
  head.writeUInt32BE(data.length, 0)
  head.write(type, 4, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])) >>> 0, 0)
  return Buffer.concat([head, data, crc])
}

export function png(p: Picture): Buffer {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(p.width, 0)
  ihdr.writeUInt32BE(p.height, 4)
  ihdr.writeUInt8(8, 8)
  ihdr.writeUInt8(2, 9)
  const raw = Buffer.alloc((p.width * 3 + 1) * p.height)
  for (let y = 0; y < p.height; y++) {
    raw[y * (p.width * 3 + 1)] = 0
    Buffer.from(p.rgb.buffer, p.rgb.byteOffset + y * p.width * 3, p.width * 3).copy(raw, y * (p.width * 3 + 1) + 1)
  }
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}
