// Local preview. Vercel serves static files and the api/ function directly.
import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { extname } from 'node:path'
import handler from './api/reservations.js'

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
}
createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  if (path === '/api/reservations') {
    let raw = ''
    try {
      req.setEncoding('utf8')
      for await (const part of req) {
        raw += part
        if (raw.length > 8192) {
          res.writeHead(413).end()
          return
        }
      }
      req.body = raw ? JSON.parse(raw) : {}
    } catch {
      res.writeHead(400).end()
      return
    }
    await handler(req, res)
    return
  }
  const file = path === '/' ? 'index.html' : path.slice(1)
  const type = mime[extname(file)]
  const allowed = /^(index\.html|style\.css|(images|fonts|js|video)\/[\w.-]+)$/.test(file)
  const stat = type && allowed && statSync(file, { throwIfNoEntry: false })
  if (!stat || !stat.isFile()) return res.writeHead(404).end()
  res.setHeader('Content-Type', type)
  res.setHeader('Accept-Ranges', 'bytes')
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
  const start = range ? Number(range[1]) : 0
  const end = range?.[2] ? Math.min(Number(range[2]), stat.size - 1) : stat.size - 1
  if (start > end) return res.writeHead(416).end()
  if (range) {
    res.statusCode = 206
    res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + stat.size)
  }
  res.setHeader('Content-Length', end - start + 1)
  if (req.method === 'HEAD') return res.end()
  const stream = createReadStream(file, { start, end })
  res.once('close', () => stream.destroy())
  stream.on('error', () => res.destroy()).pipe(res)
}).listen(Number(process.env.PORT || 3000), '0.0.0.0')
