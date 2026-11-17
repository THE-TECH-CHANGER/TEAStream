const { WebSocketServer } = require('ws');
const relayManager = require('./relayManager');
const storage = require('./storage');
const { isAllowedOrigin, parseCookies, verifySessionToken } = require('./security');

let wss = null;

function setupWebSocket(httpServer) {
  wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
    verifyClient: (info, done) => {
      // 1. Protect against cross-site WebSocket hijacking (CSWSH)
      const origin = info.origin || info.req.headers.origin;
      if (!isAllowedOrigin(origin, info.req.headers.host)) {
        return done(false, 403, 'Forbidden Origin');
      }

      // 2. Enforce session auth if dashboard password protection is enabled
      const serverConfig = storage.getConfig().server;
      if (serverConfig.dashboardPasswordHash) {
        const cookies = parseCookies(info.req.headers.cookie || '');
        const token = cookies.teastream_session;
        if (!verifySessionToken(token, serverConfig.sessionSecret)) {
          return done(false, 401, 'Authentication Required');
        }
      }

      done(true);
    }
  });

  wss.on('connection', (ws) => {
    // Send immediate state snapshot (never expose password hash or session secret)
    ws.send(JSON.stringify({
      type: 'INIT_STATE',
      data: {
        server: storage.getPublicServerConfig(),
        status: relayManager.getLiveStatus()
      }
    }));

    ws.on('message', (message) => {
      try {
        const parsed = JSON.parse(message);
        if (parsed.type === 'PING') {
          ws.send(JSON.stringify({ type: 'PONG' }));
        }
      } catch (e) {
        // ignore
      }
    });
  });

  // Wire up relayManager callbacks
  relayManager.setCallbacks({
    onStatusChange: (status) => {
      broadcast({
        type: 'STATUS_UPDATE',
        data: status
      });
    },
    onLogMessage: (log) => {
      broadcast({
        type: 'LOG_MESSAGE',
        data: log
      });
    }
  });

  // Periodic heartbeat broadcast every 2s
  setInterval(() => {
    if (wss && wss.clients.size > 0) {
      broadcast({
        type: 'HEARTBEAT',
        data: relayManager.getLiveStatus()
      });
    }
  }, 2000);

  return wss;
}

function broadcast(payload) {
  if (!wss) return;
  const msg = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === 1) { // OPEN
      client.send(msg);
    }
  });
}

module.exports = {
  setupWebSocket,
  broadcast
};
