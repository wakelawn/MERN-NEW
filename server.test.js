import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { server } from './server.js'

test('Laundry site routes', async t => {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port

  // Exercise actual HTTP responses, including error pages and static assets.
  for (const [path, status, type, content] of [
    ['/', 200, 'text/html', 'Neighbourhood laundry'],
    ['/home', 200, 'text/html', 'Your laundry'],
    ['/about', 200, 'text/html', 'About us'],
    ['/services', 200, 'text/html', '₹80'],
    ['/contact', 200, 'text/html', 'Garden Lane'],
    ['/about?source=home', 200, 'text/html', 'About us'],
    ['/style.css', 200, 'text/css', 'body'],
    ['/laundry-hero.webp', 200, 'image/webp', 'RIFF'],
    ['/missing', 404, 'text/html', 'Error 404'],
    ['/server.js', 404, 'text/html', 'Error 404']
  ]) {
    await t.test('GET ' + path + ' → ' + status, async () => {
      const response = await fetch(base + path)
      assert.equal(response.status, status)
      assert.equal(response.headers.get('content-type').split(';')[0], type)
      assert.ok((await response.text()).includes(content))
    })
  }

  await t.test('HEAD /home → 200 without body', async () => {
    const response = await fetch(base + '/home', { method: 'HEAD' })
    assert.equal(response.status, 200)
    assert.equal(await response.text(), '')
  })

  await t.test('POST /contact → 405', async () => {
    const response = await fetch(base + '/contact', { method: 'POST' })
    assert.equal(response.status, 405)
    assert.equal(response.headers.get('allow'), 'GET, HEAD')
  })
})
