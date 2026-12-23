import test from 'ava'
import http from 'http'

import fetchWithParams from '../../../dist/pipeline/internal/fetch-with-params.js'

let baseUrl
let lastRequestUrl
let server

test.before(async () => {
  server = http.createServer((req, res) => {
    lastRequestUrl = req.url
    if (req.url.startsWith('/missing')) {
      res.writeHead(404, 'Not Found')
      res.end()
      return
    }
    res.end(Buffer.from([1, 2, 3]))
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

test.after.always(() => {
  server.close()
})

test.serial('fetchWithParams returns the response body', async (t) => {
  const response = await fetchWithParams(`${baseUrl}/module.wasm.zst`)
  const data = new Uint8Array(await response.arrayBuffer())
  t.deepEqual(Array.from(data), [1, 2, 3])
})

test.serial('fetchWithParams appends query params to the URL', async (t) => {
  await fetchWithParams(`${baseUrl}/module.wasm.zst?existing=1`, {
    key: 'value',
    spaced: 'a b'
  })
  t.is(lastRequestUrl, '/module.wasm.zst?existing=1&key=value&spaced=a+b')
})

test.serial('fetchWithParams rejects on a non-2xx response', async (t) => {
  await t.throwsAsync(
    fetchWithParams(`${baseUrl}/missing.wasm.zst?token=secret`, { key: 'secret' }),
    { message: `Failed to download ${baseUrl}/missing.wasm.zst: 404 Not Found` }
  )
})
