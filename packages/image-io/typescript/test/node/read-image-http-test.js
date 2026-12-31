import test from 'ava'
import http from 'http'

import readImageHttp from '../../dist/read-image-http.js'

const imageJson = {
  imageType: {
    dimension: 2,
    componentType: 'uint16',
    pixelType: 'Scalar',
    components: 1
  },
  name: 'image',
  origin: [0, 0],
  spacing: [1, 1],
  direction: null,
  size: [2, 2],
  data: null
}
const pixels = new Uint16Array([1, 256, 1000, 65535])
const direction = new Float64Array([1, 0, 0, 1])

const files = {
  '/image/index.json': JSON.stringify(imageJson),
  '/image/data/data.raw': Buffer.from(pixels.buffer),
  '/image/data/direction.raw': Buffer.from(direction.buffer),
  '/no-data/index.json': JSON.stringify(imageJson)
}

let baseUrl
let server

test.before(async () => {
  server = http.createServer((req, res) => {
    const body = files[req.url]
    if (body === undefined) {
      res.writeHead(404, 'Not Found')
      res.end('{}')
      return
    }
    res.end(body)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

test.after.always(() => {
  server.close()
})

test('readImageHttp reads the metadata, pixels and direction', async (t) => {
  const image = await readImageHttp(`${baseUrl}/image`)
  t.deepEqual(image, { ...imageJson, data: pixels, direction })
})

test('readImageHttp rejects when the metadata is missing', async (t) => {
  await t.throwsAsync(readImageHttp(`${baseUrl}/missing`), {
    message: `Failed to download ${baseUrl}/missing/index.json: 404 Not Found`
  })
})

test('readImageHttp rejects when the pixel data is missing', async (t) => {
  await t.throwsAsync(readImageHttp(`${baseUrl}/no-data`), {
    message: `Failed to download ${baseUrl}/no-data/data/data.raw: 404 Not Found`
  })
})
