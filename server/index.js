const http = require('http');
const express = require('express');
const cors = require('cors');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');
const bcrypt = require('bcryptjs');
const storage = require('./storage');
const relayManager = require('./relayManager');
const { createNMS } = require('./nms');
const { setupWebSocket, broadcast } = require('./wsServer');
const {
  generateSecureKey,
  isValidRtmpUrl,
  sanitizeStreamKey,
  sanitizeIngestKey,
  sanitizeColor,
  sanitizeName,
  pickAllowedDestinationUpdates,
  isAllowedOrigin,
  signSessionToken,
  verifySessionToken,
  parseCookies,
  createRateLimiter
} = require('./security');

// Prevent MacBook from sleeping while TEAstream is running
let caffeinateProcess = null;
if (process.platform === 'darwin') {
  try {
    caffeinateProcess = spawn('caffeinate', ['-dimsu', '-w', String(process.pid)], {
      detached: true,
      stdio: 'ignore'
    });
    caffeinateProcess.unref();
    console.log('[System] macOS Sleep Prevention active (caffeinate enabled).');
  } catch (e) {
    // ignore
  }
}

function getLocalIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

const app = express();
app.disable('x-powered-by');
const server = http.createServer(app);

// Security HTTP Headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // Separate CSP for landing site (/site) vs dashboard
  if (req.path.startsWith('/site')) {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' https://cdn.jsdelivr.net https://unpkg.com 'unsafe-inline'; style-src 'self' https://fonts.googleapis.com 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https:;"
    );
  } else {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' https://cdn.jsdelivr.net 'unsafe-inline'; style-src 'self' https://fonts.googleapis.com 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; media-src 'self' blob: http: https:; connect-src 'self' ws: wss: http: https:;"
    );
  }
  next();
});

// Strict Origin-Aware CORS (blocks cross-origin websites from reading stream keys)
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (origin && !isAllowedOrigin(origin, host)) {
    return res.status(403).json({ success: false, error: 'Cross-origin request blocked by TEAstream security policy.' });
  }
  return cors({
    origin: (reqOrigin, cb) => cb(null, isAllowedOrigin(reqOrigin, host)),
    credentials: true
  })(req, res, next);
});

app.use(express.json({ limit: '64kb' }));

// Global API rate limiter & stricter limiter for sensitive endpoints
const apiLimiter = createRateLimiter({ windowMs: 60000, max: 240 });
const sensitiveLimiter = createRateLimiter({ windowMs: 60000, max: 25, message: 'Too many sensitive attempts. Wait 1 minute.' });
app.use('/api/', apiLimiter);

// CSRF / Origin guard for mutating API requests
app.use('/api/', (req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.headers.origin;
    if (origin && !isAllowedOrigin(origin, req.headers.host)) {
      return res.status(403).json({ success: false, error: 'Cross-site request blocked.' });
    }
  }
  next();
});

// Helper: check if incoming request is authenticated when dashboard password is set
function isAuthenticatedRequest(req) {
  const cfg = storage.getConfig().server;
  if (!cfg.dashboardPasswordHash) return true;
  const cookies = parseCookies(req.headers.cookie || '');
  return verifySessionToken(cookies.teastream_session, cfg.sessionSecret);
}

// Authentication middleware for protected API routes
function requireAuth(req, res, next) {
  if (!isAuthenticatedRequest(req)) {
    return res.status(401).json({ success: false, error: 'Authentication required. Please unlock dashboard.' });
  }
  next();
}

app.use(express.static(path.join(__dirname, '../public')));
app.use('/site', express.static(path.join(__dirname, '../docs')));

// ---------------- AUTH API ----------------

app.get('/api/auth/status', (req, res) => {
  const cfg = storage.getConfig().server;
  const passwordEnabled = Boolean(cfg.dashboardPasswordHash);
  res.json({
    success: true,
    data: {
      passwordEnabled,
      authenticated: isAuthenticatedRequest(req)
    }
  });
});

app.post('/api/auth/login', sensitiveLimiter, async (req, res) => {
  const cfg = storage.getConfig().server;
  if (!cfg.dashboardPasswordHash) {
    return res.json({ success: true, data: { authenticated: true } });
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const ok = await bcrypt.compare(password, cfg.dashboardPasswordHash);
  if (!ok) {
    return res.status(401).json({ success: false, error: 'Incorrect dashboard password.' });
  }

  const token = signSessionToken(cfg.sessionSecret);
  res.setHeader('Set-Cookie', `teastream_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Strict; Max-Age=86400`);
  res.json({ success: true, data: { authenticated: true } });
});

app.post('/api/auth/logout', (req, res) => {
  res.setHeader('Set-Cookie', 'teastream_session=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0');
  res.json({ success: true });
});

app.post('/api/auth/set-password', sensitiveLimiter, requireAuth, async (req, res) => {
  const newPassword = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
  if (newPassword === '') {
    // Disable password lock
    storage.updateServerConfig({ dashboardPasswordHash: null });
    res.setHeader('Set-Cookie', 'teastream_session=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0');
    return res.json({ success: true, data: { passwordEnabled: false } });
  }

  if (newPassword.length < 6 || newPassword.length > 128) {
    return res.status(400).json({ success: false, error: 'Password must be between 6 and 128 characters.' });
  }

  const hash = await bcrypt.hash(newPassword, 10);
  const updated = storage.updateServerConfig({ dashboardPasswordHash: hash });
  const token = signSessionToken(updated.sessionSecret);
  res.setHeader('Set-Cookie', `teastream_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Strict; Max-Age=86400`);

  broadcast({
    type: 'SERVER_CONFIG_UPDATED',
    data: storage.getPublicServerConfig(updated)
  });

  res.json({ success: true, data: { passwordEnabled: true } });
});

// ---------------- REST API ----------------

// Get full configuration & destinations (protected)
app.get('/api/config', requireAuth, (req, res) => {
  res.json({
    success: true,
    data: {
      ...storage.getPublicConfig(),
      localIp: getLocalIp()
    }
  });
});

// Get current live status & metrics (non-secret status)
app.get('/api/status', requireAuth, (req, res) => {
  res.json({
    success: true,
    data: relayManager.getLiveStatus()
  });
});

// Toggle destination enabled/disabled
app.post('/api/destinations/:id/toggle', requireAuth, (req, res) => {
  const id = String(req.params.id || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    return res.status(400).json({ success: false, error: 'Invalid destination ID' });
  }
  const enabled = Boolean(req.body?.enabled);

  const updated = storage.toggleDestination(id, enabled);
  if (!updated) {
    return res.status(404).json({ success: false, error: 'Destination not found' });
  }

  // If we are currently live, dynamically start or stop the relay worker
  if (relayManager.isIngesting) {
    if (enabled) {
      relayManager.startRelayForDestination(id);
    } else {
      relayManager.stopRelayForDestination(id);
    }
  }

  broadcast({
    type: 'DESTINATION_UPDATED',
    data: updated
  });

  res.json({ success: true, data: updated });
});

// Update stream key for a destination
app.post('/api/destinations/:id/key', requireAuth, (req, res) => {
  const id = String(req.params.id || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    return res.status(400).json({ success: false, error: 'Invalid destination ID' });
  }
  const safeKey = sanitizeStreamKey(req.body?.streamKey);
  if (safeKey === null) {
    return res.status(400).json({ success: false, error: 'Invalid stream key format' });
  }

  const updated = storage.setStreamKey(id, safeKey);
  if (!updated) {
    return res.status(404).json({ success: false, error: 'Destination not found' });
  }

  broadcast({
    type: 'DESTINATION_UPDATED',
    data: updated
  });

  res.json({ success: true, data: updated });
});

// Update destination details (URL, name, streamKey, enabled) — strictly allowlisted
app.put('/api/destinations/:id', requireAuth, (req, res) => {
  const id = String(req.params.id || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    return res.status(400).json({ success: false, error: 'Invalid destination ID' });
  }

  const { updates, error } = pickAllowedDestinationUpdates(req.body);
  if (error) {
    return res.status(400).json({ success: false, error });
  }

  const updated = storage.updateDestination(id, updates);
  if (!updated) {
    return res.status(404).json({ success: false, error: 'Destination not found' });
  }

  // If we are currently live and this destination is enabled, hot-reload the relay worker
  if (relayManager.isIngesting && updated.enabled) {
    relayManager.stopRelayForDestination(id);
    setTimeout(() => {
      if (relayManager.isIngesting) {
        relayManager.startRelayForDestination(id);
      }
    }, 1000);
  }

  broadcast({
    type: 'DESTINATION_UPDATED',
    data: updated
  });

  res.json({ success: true, data: updated });
});

// Reset preset destination URL to defaults
app.post('/api/destinations/:id/reset', requireAuth, (req, res) => {
  const id = String(req.params.id || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    return res.status(400).json({ success: false, error: 'Invalid destination ID' });
  }
  const reset = storage.resetDestination(id);
  if (!reset) {
    return res.status(404).json({ success: false, error: 'Preset destination not found' });
  }

  if (relayManager.isIngesting && reset.enabled) {
    relayManager.stopRelayForDestination(id);
    setTimeout(() => {
      if (relayManager.isIngesting) {
        relayManager.startRelayForDestination(id);
      }
    }, 1000);
  }

  broadcast({
    type: 'DESTINATION_UPDATED',
    data: reset
  });

  res.json({ success: true, data: reset });
});

// Add custom RTMP destination
app.post('/api/destinations/custom', requireAuth, (req, res) => {
  const safeName = sanitizeName(req.body?.name);
  const rawUrl = typeof req.body?.serverUrl === 'string' ? req.body.serverUrl.trim() : '';
  const safeKey = sanitizeStreamKey(req.body?.streamKey);
  const safeColor = req.body?.color ? sanitizeColor(req.body.color) : '#888888';

  if (!safeName) {
    return res.status(400).json({ success: false, error: 'Valid destination name (1-64 chars, no HTML) is required.' });
  }
  if (!isValidRtmpUrl(rawUrl)) {
    return res.status(400).json({ success: false, error: 'Invalid RTMP/RTMPS URL. Must start with rtmp:// or rtmps:// and target a public host.' });
  }
  if (safeKey === null) {
    return res.status(400).json({ success: false, error: 'Invalid stream key format.' });
  }
  if (!safeColor) {
    return res.status(400).json({ success: false, error: 'Invalid accent color hex.' });
  }

  const newDest = {
    id: 'custom_' + Date.now(),
    name: safeName,
    icon: 'custom',
    color: safeColor,
    enabled: true,
    serverUrl: rawUrl,
    streamKey: safeKey,
    isCustom: true
  };

  const config = storage.getConfig();
  config.destinations.push(newDest);
  storage.saveConfig(config);

  broadcast({
    type: 'DESTINATION_ADDED',
    data: newDest
  });

  res.json({ success: true, data: newDest });
});

// Delete custom destination
app.delete('/api/destinations/:id', requireAuth, (req, res) => {
  const id = String(req.params.id || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    return res.status(400).json({ success: false, error: 'Invalid destination ID' });
  }
  const config = storage.getConfig();
  const index = config.destinations.findIndex(d => d.id === id);

  if (index === -1) {
    return res.status(404).json({ success: false, error: 'Destination not found' });
  }

  // Stop relay if active
  relayManager.stopRelayForDestination(id);

  config.destinations.splice(index, 1);
  storage.saveConfig(config);

  broadcast({
    type: 'DESTINATION_REMOVED',
    data: { id }
  });

  res.json({ success: true, id });
});

// Update Master Ingest Key
app.post('/api/server/ingest-key', sensitiveLimiter, requireAuth, (req, res) => {
  const requested = req.body?.ingestKey;
  let newKey;
  if (requested !== undefined && requested !== '') {
    newKey = sanitizeIngestKey(requested);
    if (!newKey) {
      return res.status(400).json({ success: false, error: 'Ingest key must be 8-128 alphanumeric/underscore/hyphen characters.' });
    }
  } else {
    newKey = generateSecureKey();
  }

  const updated = storage.updateServerConfig({ ingestKey: newKey });
  const publicCfg = storage.getPublicServerConfig(updated);

  broadcast({
    type: 'SERVER_CONFIG_UPDATED',
    data: publicCfg
  });

  res.json({ success: true, data: publicCfg });
});

// Update server settings (e.g. autoShutdownOnStreamEnd)
app.post('/api/server/settings', requireAuth, (req, res) => {
  const { autoShutdownOnStreamEnd, autoStartRelay } = req.body || {};
  const updates = {};
  if (typeof autoShutdownOnStreamEnd === 'boolean') {
    updates.autoShutdownOnStreamEnd = autoShutdownOnStreamEnd;
  }
  if (typeof autoStartRelay === 'boolean') {
    updates.autoStartRelay = autoStartRelay;
  }

  const updated = storage.updateServerConfig(updates);
  const publicCfg = storage.getPublicServerConfig(updated);

  broadcast({
    type: 'SERVER_CONFIG_UPDATED',
    data: publicCfg
  });

  res.json({ success: true, data: publicCfg });
});

// Manual master controls
app.post('/api/relay/broadcast-all', requireAuth, (req, res) => {
  relayManager.startAllEnabledDestinations();
  res.json({ success: true });
});

app.post('/api/relay/stop-all', requireAuth, (req, res) => {
  relayManager.stopAllRelays();
  res.json({ success: true });
});

// Graceful server shutdown endpoint
app.post(['/api/server/shutdown', '/api/server/stop'], sensitiveLimiter, requireAuth, (req, res) => {
  res.json({
    success: true,
    message: 'TEAstream server is shutting down gracefully. All background processes will stop.'
  });
  setTimeout(() => {
    gracefulShutdown('Web Dashboard shutdown button');
  }, 500);
});

// ---------------- STARTUP & SHUTDOWN ----------------
let isShuttingDown = false;

function gracefulShutdown(reason = 'Signal received') {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`\n[System] Graceful shutdown initiated (${reason})...`);

  // 1. Broadcast shutdown to all WebSocket clients
  try {
    broadcast({
      type: 'SERVER_SHUTDOWN',
      data: { message: 'TEAstream server is shutting down. All background processes stopped.' }
    });
  } catch (e) {}

  // 2. Terminate all active FFmpeg relay processes
  try {
    relayManager.stopAllRelays();
    console.log('[System] All FFmpeg relay processes stopped.');
  } catch (e) {}

  // Force kill only TEAstream-spawned ffmpeg relay processes via shell
  try {
    const isWin = process.platform === 'win32';
    if (isWin) {
      require('child_process').execSync('taskkill /F /IM ffmpeg.exe 2>nul', { stdio: 'ignore' });
    } else {
      require('child_process').execSync('pkill -f "127.0.0.1:1935/live" 2>/dev/null', { stdio: 'ignore' });
    }
  } catch (e) {}

  // 3. Stop RTMP Ingestion Server
  try {
    if (nms && typeof nms.stop === 'function') {
      nms.stop();
      console.log('[System] NodeMediaServer stopped.');
    }
  } catch (e) {}

  // 4. Terminate caffeinate sleep lock
  if (caffeinateProcess) {
    try {
      caffeinateProcess.kill('SIGTERM');
      console.log('[System] macOS Sleep Prevention released.');
    } catch (e) {}
  }

  // 5. Close HTTP web server
  server.close(() => {
    console.log('[System] TEAstream Web Server closed. Goodbye! 🍵');
    process.exit(0);
  });

  // Force exit after 2.5s if anything lingers
  setTimeout(() => {
    process.exit(0);
  }, 2500);
}

process.on('SIGINT', () => gracefulShutdown('SIGINT / Ctrl+C'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

const config = storage.getConfig();
const webPort = process.env.PORT || config.server.webPort || 3000;
const localIp = getLocalIp();

// 1. Setup WebSocket server
setupWebSocket(server);

// 2. Start RTMP Ingestion Server (NodeMediaServer)
const nms = createNMS({ onAutoShutdown: gracefulShutdown });
nms.run();

if (!config.server.dashboardPasswordHash && process.env.NODE_ENV === 'production') {
  console.warn('[Security Warning] Dashboard password is NOT set in production! Set DASHBOARD_PASSWORD or configure a lock in the Dashboard UI.');
}

// 3. Start Express Web Server
server.listen(webPort, '0.0.0.0', () => {
  console.log(`
=============================================================
  🍵 TEAstream - Multistream Relay Hub (Active) 🍵
=============================================================
  🖥️  FROM YOUR BROADCAST PC (Windows / Linux / Mac):
  • OBS Server:     rtmp://${localIp}:${config.server.rtmpPort}/live
  • OBS Stream Key: ${config.server.ingestKey}
  • Web Dashboard:  http://${localIp}:${webPort}

  🏠 LOCAL ACCESS:
  • Web Dashboard:  http://localhost:${webPort}
  • Ingest Stream:  rtmp://localhost:${config.server.rtmpPort}/live
=============================================================
  Ready to relay to YouTube, Kick, Twitch, Steam, Nimo,
  Rooter, X Live, Loco, and Rumble simultaneously!
=============================================================
  `);
});
