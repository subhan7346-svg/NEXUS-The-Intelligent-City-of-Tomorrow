import dotenv from 'dotenv';
import express from 'express';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';
import { createApiRouter } from './server/routes/api.ts';
import { cityEngine } from './server/simulations/cityEngine.ts';

dotenv.config();

async function startServer(): Promise<void> {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '1mb' }));

  // Mount REST API
  app.use('/api', createApiRouter());

  const server = http.createServer(app);

  // WebSocket server for real-time simulated telemetry broadcast
  const wss = new WebSocketServer({ server, path: '/ws' });
  wss.on('connection', (ws: WebSocket) => {
    ws.send(JSON.stringify({ type: 'state', payload: cityEngine.getState() }));
  });

  cityEngine.subscribe((state) => {
    const serialized = JSON.stringify({ type: 'state', payload: state });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(serialized);
      }
    }
  });

  cityEngine.start();

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(port, '0.0.0.0', () => {
    console.log(`NEXUS Digital Twin Server running at http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NEXUS server:', err);
  process.exit(1);
});
