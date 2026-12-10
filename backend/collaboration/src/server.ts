import './env.js';
import http from 'node:http';
import { Server } from '@hocuspocus/server';
import { config, log } from './env.js';
import { authorizeSession, type NotebookSession } from './authorization/permissions.js';
import { checkAuthAttempt, clientIp, noteSession, releaseSession } from './limits.js';
import { sqliteExtension } from './persistence/sqlite.js';
import { initFirebase } from './authentication/verifyToken.js';

initFirebase();

interface ConnectionContext {
  session: NotebookSession;
  ip: string | null;
}

const server = new Server<ConnectionContext>({
  port: config.port,
  address: config.host,
  debounce: 2000,
  maxDebounce: 10000,
  quiet: true,

  // ws limits apply before authentication, so they cap what an unauthenticated
  // socket can make the process buffer. A normal Yjs message is far smaller.
  websocketOptions: {
    maxPayload: 4 * 1024 * 1024,
    maxFragments: 64,
    maxBufferedChunks: 256,
  },

  async onAuthenticate({ token, documentName, connectionConfig, requestHeaders }) {
    const ip = clientIp(requestHeaders);
    try {
      checkAuthAttempt(ip);
      const session = await authorizeSession(token, documentName);
      noteSession(session.uid, ip);
      // Enforced on the server: a viewer never gets a writable session.
      connectionConfig.readOnly = session.readOnly;
      return { session, ip };
    } catch (error) {
      // Reason only, never the token, so a refused user can be diagnosed.
      log('refused', documentName, error instanceof Error ? error.message : String(error));
      throw error;
    }
  },

  async onConnect({ documentName }) {
    log('client connected to', documentName);
  },

  async onDisconnect({ context }) {
    releaseSession(context.session.uid, context.ip);
    log('client left');
  },

  extensions: [sqliteExtension],
});

async function main() {
  await server.listen(config.port);
  log(`websocket listening on ws://${config.host}:${config.port}`);

  // A tiny HTTP surface for uptime checks sits beside the WebSocket server.
  const health = http.createServer((req, res) => {
    if (req.url === '/health') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: true, service: 'folio-collaboration' }));
      return;
    }
    res.writeHead(404);
    res.end();
  });
  health.listen(config.port + 1, config.host, () => {
    log(`health on http://${config.host}:${config.port + 1}/health`);
  });

  const shutdown = async () => {
    log('shutting down');
    health.close();
    await server.destroy();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

void main().catch((error) => {
  log('failed to start', error);
  process.exit(1);
});
