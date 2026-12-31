import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

// Only serve explicitly listed files. Request paths never become file paths.
const routes = new Map([
  ['/', 'pages/home.html'],
  ['/home', 'pages/home.html'],
  ['/about', 'pages/about.html'],
  ['/services', 'pages/services.html'],
  ['/contact', 'pages/contact.html'],
  ['/style.css', 'style.css'],
  ['/laundry-hero.webp', 'laundry-hero.webp']
])

export const server = createServer(async (req, res) => {
  // HEAD returns the same headers as GET without a response body.
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' })
    return res.end('Method not allowed')
  }

  const path = req.url.split('?')[0]
  const file = routes.get(path) ?? 'pages/404.html'
  const type = file.endsWith('.css') ? 'text/css; charset=utf-8'
    : file.endsWith('.webp') ? 'image/webp' : 'text/html; charset=utf-8'

  try {
    // Resolve relative to this module, even if started from another directory.
    const body = await readFile(new URL(file, import.meta.url))
    res.writeHead(routes.has(path) ? 200 : 404, {
      'Content-Type': type,
      'Content-Length': body.length
    })
    res.end(req.method === 'HEAD' ? undefined : body)
  } catch (error) {
    console.error('Unable to read page', error)
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Internal server error')
  }
})

// Tests import the server and listen on an available port.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 3000)
  server.listen(port, () => console.log(`Listening at http://localhost:${server.address().port}`))
}
