import test from 'node:test'
import assert from 'node:assert/strict'
import React, { act } from 'react'
import { create } from 'react-test-renderer'
import useFetch from './useFetch.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

test('loads the latest URL and handles HTTP, JSON and network failures', async t => {
  let state, root, firstSignal, resolveFirst
  function Probe({ url }) {
    state = useFetch(url)
    return null
  }
  const render = url => React.createElement(Probe, { url })
  t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
    if (url === '/slow') {
      firstSignal = signal
      return new Promise(resolve => { resolveFirst = resolve })
    }
    if (url === '/missing') return new Response(null, { status: 404 })
    if (url === '/bad') return new Response('{')
    if (url === '/offline') throw new TypeError('offline')
    return Response.json([url])
  })
  await act(() => { root = create(render('/slow')) })
  assert.equal(state.loading, true)
  await act(() => root.update(render('/products')))
  assert.equal(firstSignal.aborted, true)
  await act(() => resolveFirst(Response.json([])))
  assert.deepEqual(state.data, ['/products'])
  assert.equal(state.loading, false)
  for (const [url, pattern] of [['/missing', /404/], ['/bad', /SyntaxError/], ['/offline', /offline/]]) {
    await act(() => root.update(render(url)))
    assert.match(String(state.error), pattern)
    assert.equal(state.loading, false)
    assert.equal(state.data, null)
  }
  fetch.mock.mockImplementationOnce(async () => Response.json({ ok: true }))
  await act(state.retry)
  assert.deepEqual(state.data, { ok: true })
  assert.equal(state.error, null)
  await act(() => root.unmount())
})
