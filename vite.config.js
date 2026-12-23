import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load .env.local into process.env during local `npm run dev` so /api/* routes read GEMINI_API_KEY
function loadLocalEnv() {
  for (const filename of ['.env', '.env.local']) {
    const filePath = path.join(__dirname, filename);
    if (!fs.existsSync(filePath)) continue;
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

// Local dev middleware that runs Vercel-compatible /api/*.js handlers inside `vite dev`
// This lets you test live Gemini agents 100% locally without installing Vercel CLI or pushing to GitHub!
function localApiPlugin() {
  return {
    name: 'local-vercel-api-middleware',
    configureServer(server) {
      loadLocalEnv();
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) return next();

        const cleanPath = req.url.split('?')[0].replace(/^\/api\//, '');
        const handlerPath = path.join(__dirname, 'api', `${cleanPath}.js`);
        if (!fs.existsSync(handlerPath)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: `API route not found: /api/${cleanPath}` }));
          return;
        }

        try {
          // Read JSON body for POST/PUT/PATCH
          let rawBody = '';
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            rawBody = await new Promise((resolve, reject) => {
              let data = '';
              req.on('data', (chunk) => (data += chunk));
              req.on('end', () => resolve(data));
              req.on('error', reject);
            });
          }
          req.body = rawBody ? JSON.parse(rawBody) : {};

          // Express/Vercel-style response helpers
          res.status = (code) => {
            res.statusCode = code;
            return res;
          };
          res.json = (payload) => {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(payload));
            return res;
          };

          const mod = await import(`${pathToFileURL(handlerPath).href}?t=${Date.now()}`);
          const handler = mod.default;
          await handler(req, res);
        } catch (err) {
          console.error('[Local API Error]', err);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err.message || 'Internal API error' }));
        }
      });
    },
  };
}

// Optional Tailwind v4 plugin loader (works seamlessly on Vercel/laptop after `npm install`
// and falls back gracefully in offline sandboxes without @tailwindcss/vite)
async function getTailwindPlugins() {
  try {
    const mod = await import('@tailwindcss/vite');
    return [mod.default()];
  } catch {
    return [];
  }
}

export default defineConfig(async () => {
  const twPlugins = await getTailwindPlugins();
  return {
    plugins: [react(), ...twPlugins, localApiPlugin()],
    build: {
      target: 'es2022',
    },
    server: {
      port: 5173,
      open: false,
    },
  };
});
