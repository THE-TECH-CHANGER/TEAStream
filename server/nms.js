const NodeMediaServer = require('node-media-server');
const os = require('os');
const path = require('path');
const storage = require('./storage');
const relayManager = require('./relayManager');
const { timingSafeEqualStr } = require('./security');

let nmsInstance = null;
let autoShutdownHandler = null;

function createNMS({ onAutoShutdown } = {}) {
  autoShutdownHandler = onAutoShutdown || null;
  const config = storage.getConfig();
  const rtmpPort = config.server.rtmpPort || 1935;
  const httpPort = config.server.httpPort || 8000;

  const nmsConfig = {
    logType: 2, // 1: error, 2: info, 3: debug
    rtmp: {
      port: rtmpPort,
      chunk_size: 4096,
      gop_cache: true,
      ping: 30,
      ping_timeout: 60
    },
    http: {
      port: httpPort,
      allow_origin: '*',
      mediaroot: path.join(os.tmpdir(), 'teastream-media')
    }
  };

  const nms = new NodeMediaServer(nmsConfig);

  // Authentication & Ingest lifecycle
  nms.on('prePublish', (id, StreamPath, args) => {
    const expectedKey = storage.getConfig().server.ingestKey;
    const parts = typeof StreamPath === 'string' ? StreamPath.split('/').filter(Boolean) : [];
    // Format strictly: /live/{streamKey}
    const appName = parts[0];
    const streamKey = parts[1];

    console.log(`[RTMP Ingest] Publish request for app: /${appName || ''}`);

    const validKeyFormat = typeof streamKey === 'string' && /^[a-zA-Z0-9_-]{4,128}$/.test(streamKey);
    const authorized =
      parts.length === 2 &&
      appName === 'live' &&
      validKeyFormat &&
      typeof expectedKey === 'string' &&
      expectedKey.length > 0 &&
      timingSafeEqualStr(streamKey, expectedKey);

    if (!authorized) {
      console.warn('[RTMP Ingest] Unauthorized stream publish attempt rejected.');
      const session = nms.getSession(id);
      if (session) {
        session.reject();
      }
      return;
    }

    console.log(`[RTMP Ingest] Authorized stream session #${id} approved.`);
  });

  nms.on('postPublish', (id, StreamPath, args) => {
    const parts = typeof StreamPath === 'string' ? StreamPath.split('/').filter(Boolean) : [];
    const streamKey = parts[1];
    if (parts.length === 2 && parts[0] === 'live' && streamKey) {
      relayManager.startIngest(streamKey);
    }
  });

  nms.on('donePublish', (id, StreamPath, args) => {
    console.log('[RTMP Ingest] Stream closed.');
    relayManager.stopIngest();

    const currentConfig = storage.getConfig();
    if (currentConfig.server && currentConfig.server.autoShutdownOnStreamEnd) {
      console.log('[RTMP Ingest] Auto-shutdown is enabled. Stream ended. Initiating shutdown in 5 seconds unless reconnected...');
      setTimeout(() => {
        if (!relayManager.isIngesting) {
          console.log('[RTMP Ingest] Stream ended and no new stream. Auto-stopping TEAstream server now.');
          if (typeof autoShutdownHandler === 'function') {
            autoShutdownHandler('Auto-stop on OBS stream end');
          } else {
            process.emit('SIGINT');
          }
        }
      }, 5000);
    }
  });

  nmsInstance = nms;
  return nms;
}

function getNMS() {
  return nmsInstance;
}

module.exports = {
  createNMS,
  getNMS
};
