import http from 'node:http';
import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const webRoot = realpathSync(__dirname);
const PORT = process.env.PORT || 4177;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

function securityHeaders() {
  return {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; font-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
  };
}

const server = http.createServer((req, res) => {
  const headers = securityHeaders();
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  let pathname = decodeURIComponent(url.pathname);

  if (pathname === '/api/health') {
    res.writeHead(200, { ...headers, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ ok: true, service: 'mungil-web', ts: Date.now() }));
  }

  if (pathname === '/') pathname = '/index.html';
  const candidate = resolve(webRoot, '.' + pathname);
  if (!candidate.startsWith(webRoot + sep) && candidate !== resolve(webRoot, 'index.html')) {
    res.writeHead(403, headers);
    return res.end('Forbidden');
  }
  let physical;
  try { physical = realpathSync(candidate); } catch {
    res.writeHead(404, headers);
    return res.end('Not Found');
  }
  if (!physical.startsWith(webRoot) || !statSync(physical).isFile()) {
    res.writeHead(404, headers);
    return res.end('Not Found');
  }
  const ext = extname(physical);
  const type = MIME[ext] || 'application/octet-stream';
  res.writeHead(200, { ...headers, 'Content-Type': type, 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600' });
  if (req.method === 'HEAD') return res.end();
  createReadStream(physical).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Mungil Web → http://localhost:${PORT}`);
});
