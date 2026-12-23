import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
export function serve(port = 0) {
  const types = {
    'index.html': 'text/html',
    'app.js': 'text/javascript',
    'style.css': 'text/css',
    'mono.woff2': 'font/woff2',
    'sans.woff2': 'font/woff2',
  }
  const server = createServer((req, res) => {
    const file = req.url.slice(1).split('?')[0] || 'index.html'
    if (!Object.hasOwn(types, file)) {
      res.writeHead(404)
      res.end()
      return
    }
    res.writeHead(200, {
      'Content-Type': types[file],
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(readFileSync('dist/' + file))
  })
  return new Promise((resolve) =>
    server.listen(port, '127.0.0.1', () =>
      resolve({ server, url: 'http://127.0.0.1:' + server.address().port }),
    ),
  )
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log((await serve(+process.env.PORT || 4173)).url)
