export default function health(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' })
    return res.end()
  }
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end('{"status":"ok"}')
}
