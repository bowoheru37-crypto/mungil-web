/**
 * Mungil Web local static server — security headers, path containment, shared-kernel map
 * From checkpoint-2, adapted for mungil-web root layout (Itel A70 class)
 */
import http from 'node:http';
import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
};

function securityHeaders() {
  return {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy':
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; font-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
  };
}

export function createWebServer({ root = __dirname } = {}) {
  const webRoot = realpathSync(resolve(root));
  const sharedKernelRoot = existsSync(resolve(webRoot, 'packages/shared-kernel/src'))
    ? resolve(webRoot, 'packages/shared-kernel/src')
    : resolve(webRoot, 'shared-kernel');
  const isWithin = (base, target) => target === base || target.startsWith(base + sep);
  const kernelFiles = new Set([
    'index.mjs',
    'contracts.mjs',
    'event-bus.mjs',
    'job-state.mjs',
    'job-orchestrator.mjs',
  ]);

  return http.createServer((req, res) => {
    const headers = securityHeaders();
    try {
      const pathname = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { ...headers, Allow: 'GET, HEAD' });
        return res.end('Method Not Allowed');
      }
      if (pathname === '/api/health') {
        res.writeHead(200, { ...headers, 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(
          JSON.stringify({
            ok: true,
            service: 'mungil-web',
            target: 'low-entry-android',
            qualityDefault: 'low',
          })
        );
      }

      let filePath;
      const sk = pathname.match(/^\/shared-kernel\/([a-z0-9._-]+\.mjs)$/i);
      if (sk && kernelFiles.has(sk[1])) {
        filePath = resolve(sharedKernelRoot, sk[1]);
      } else {
        const rel = pathname === '/' ? '/index.html' : pathname;
        filePath = resolve(webRoot, '.' + rel);
      }

      const real = realpathSync(filePath);
      if (!isWithin(webRoot, real) && !isWithin(sharedKernelRoot, real)) {
        res.writeHead(403, headers);
        return res.end('Forbidden');
      }
      if (!existsSync(real) || !statSync(real).isFile()) {
        res.writeHead(404, headers);
        return res.end('Not Found');
      }
      const type = MIME[extname(real).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, { ...headers, 'Content-Type': type, 'Cache-Control': 'no-cache' });
      if (req.method === 'HEAD') return res.end();
      createReadStream(real).pipe(res);
    } catch {
      res.writeHead(400, headers);
      res.end('Bad Request');
    }
  });
}

const port = Number(process.env.PORT || 4177);
const isMain =
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(__dirname, 'server.mjs');
if (isMain) {
  createWebServer().listen(port, '0.0.0.0', () => {
    console.log(`Mungil Web → http://127.0.0.1:${port}`);
  });
}
