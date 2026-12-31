import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function loadLocalEnv(rootDir) {
  for (const filename of ['.env.local', '.env']) {
    const filePath = path.join(rootDir, filename);
    if (!fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }
}

function localApiMiddleware() {
  return {
    name: 'local-vercel-api-middleware',
    configureServer(server) {
      loadLocalEnv(server.config.root);

      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          return next();
        }

        const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
        const pathname = parsedUrl.pathname;
        req.query = Object.fromEntries(parsedUrl.searchParams.entries());

        let modulePath = null;
        const authMatch = pathname.match(/^\/api\/auth\/([^/]+)$/);
        const taskIdMatch = pathname.match(/^\/api\/planner\/tasks\/([^/]+)$/);

        if (authMatch) {
          req.query.action = decodeURIComponent(authMatch[1]);
          modulePath = './api/auth/[action].js';
        } else if (pathname === '/api/planner/tasks') {
          modulePath = './api/planner/tasks/index.js';
        } else if (taskIdMatch) {
          req.query.id = decodeURIComponent(taskIdMatch[1]);
          modulePath = './api/planner/tasks/[id].js';
        } else if (pathname === '/api/planner/goals') {
          modulePath = './api/planner/goals.js';
        } else if (pathname === '/api/planner/activity') {
          modulePath = './api/planner/activity.js';
        } else if (pathname === '/api/planner/summary') {
          modulePath = './api/planner/summary.js';
        } else if (pathname === '/api/planner/categories') {
          modulePath = './api/planner/categories.js';
        } else if (pathname === '/api/planner/export') {
          modulePath = './api/planner/export.js';
        }

        if (!modulePath) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'API route not found.' }));
          return;
        }

        try {
          const mod = await server.ssrLoadModule(modulePath);
          await mod.default(req, res);
        } catch (err) {
          console.error('[dev-api-error]', err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Local API handler error.' }));
          }
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiMiddleware()],
});
