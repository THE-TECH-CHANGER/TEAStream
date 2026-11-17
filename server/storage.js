const fs = require('fs');
const path = require('path');
const os = require('os');
const bcrypt = require('bcryptjs');
const defaultDestinations = require('./defaultDestinations');
const { generateSecureKey, generateSessionSecret } = require('./security');

function resolveDataDirectory() {
  // 1. If running inside Electron:
  if (process.versions && process.versions.electron) {
    try {
      const electron = require('electron');
      const app = electron.app || (electron.remote && electron.remote.app);
      if (app && typeof app.getPath === 'function') {
        const userDir = path.join(app.getPath('userData'), 'data');
        if (!fs.existsSync(userDir)) fs.mkdirSync(userDir, { recursive: true });
        return userDir;
      }
    } catch (e) {}
  }

  // 2. If DATA_DIR environment variable is set:
  if (process.env.DATA_DIR) {
    if (!fs.existsSync(process.env.DATA_DIR)) fs.mkdirSync(process.env.DATA_DIR, { recursive: true });
    return process.env.DATA_DIR;
  }

  // 3. Project data directory:
  const localDir = path.join(__dirname, '../data');
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    const testFile = path.join(localDir, '.write_test');
    fs.writeFileSync(testFile, '1');
    fs.unlinkSync(testFile);
    return localDir;
  } catch (e) {
    // 4. Fallback to user home directory ~/.teastream/data
    const homeDir = path.join(os.homedir(), '.teastream', 'data');
    if (!fs.existsSync(homeDir)) {
      fs.mkdirSync(homeDir, { recursive: true });
    }
    return homeDir;
  }
}

const DATA_DIR = resolveDataDirectory();
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');

const DEFAULT_CONFIG = {
  server: {
    rtmpPort: 1935,
    httpPort: 8000,
    webPort: 3000,
    ingestKey: generateSecureKey(),
    autoStartRelay: true,
    autoShutdownOnStreamEnd: false,
    dashboardPasswordHash: null,
    sessionSecret: generateSessionSecret()
  },
  destinations: defaultDestinations
};

class Storage {
  constructor() {
    this.config = this.loadConfig();
    this.applyEnvSecurityOverrides();
  }

  applyEnvSecurityOverrides() {
    let changed = false;
    if (!this.config.server.sessionSecret) {
      this.config.server.sessionSecret = generateSessionSecret();
      changed = true;
    }
    if (process.env.DASHBOARD_PASSWORD && process.env.DASHBOARD_PASSWORD.trim().length >= 4) {
      this.config.server.dashboardPasswordHash = bcrypt.hashSync(process.env.DASHBOARD_PASSWORD.trim(), 10);
      changed = true;
    }
    if (changed) {
      this.saveConfig(this.config);
    }
  }

  loadConfig() {
    try {
      if (fs.existsSync(CONFIG_FILE)) {
        const raw = fs.readFileSync(CONFIG_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        // Merge with defaults to ensure all 9 platforms exist if config was older
        const mergedDestinations = DEFAULT_CONFIG.destinations.map(def => {
          const existing = parsed.destinations?.find(d => d.id === def.id);
          return existing ? { ...def, ...existing } : def;
        });

        // Add any custom destinations that user might have added
        if (parsed.destinations) {
          const custom = parsed.destinations.filter(d => !DEFAULT_CONFIG.destinations.some(def => def.id === d.id));
          mergedDestinations.push(...custom);
        }

        return {
          ...DEFAULT_CONFIG,
          ...parsed,
          server: {
            ...DEFAULT_CONFIG.server,
            ...(parsed.server || {})
          },
          destinations: mergedDestinations
        };
      } else {
        const exampleFile = path.join(__dirname, '../data/config.example.json');
        if (fs.existsSync(exampleFile)) {
          try {
            const raw = fs.readFileSync(exampleFile, 'utf-8');
            const parsed = JSON.parse(raw);
            const initial = {
              ...DEFAULT_CONFIG,
              ...parsed,
              server: { ...DEFAULT_CONFIG.server, ...(parsed.server || {}) }
            };
            this.saveConfig(initial);
            return initial;
          } catch (e) {}
        }
      }
    } catch (err) {
      console.error('[Storage] Error reading config file, falling back to defaults:', err.message);
    }

    this.saveConfig(DEFAULT_CONFIG);
    return DEFAULT_CONFIG;
  }

  saveConfig(newConfig) {
    try {
      this.config = newConfig;
      fs.writeFileSync(CONFIG_FILE, JSON.stringify(this.config, null, 2), { encoding: 'utf-8', mode: 0o600 });
      try {
        fs.chmodSync(CONFIG_FILE, 0o600);
      } catch (e) {}
      return true;
    } catch (err) {
      console.error('[Storage] Failed to save config file:', err.message);
      return false;
    }
  }

  getConfig() {
    this.config = this.loadConfig();
    return this.config;
  }

  getPublicServerConfig(server = this.getConfig().server) {
    return {
      rtmpPort: server.rtmpPort,
      httpPort: server.httpPort,
      webPort: server.webPort,
      ingestKey: server.ingestKey,
      autoStartRelay: Boolean(server.autoStartRelay),
      autoShutdownOnStreamEnd: Boolean(server.autoShutdownOnStreamEnd),
      passwordEnabled: Boolean(server.dashboardPasswordHash)
    };
  }

  getPublicConfig() {
    const cfg = this.getConfig();
    return {
      server: this.getPublicServerConfig(cfg.server),
      destinations: cfg.destinations
    };
  }

  updateDestination(id, updates) {
    const dest = this.config.destinations.find(d => d.id === id);
    if (!dest) return null;

    for (const [k, v] of Object.entries(updates)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      dest[k] = v;
    }
    this.saveConfig(this.config);
    return dest;
  }

  toggleDestination(id, enabled) {
    return this.updateDestination(id, { enabled });
  }

  setStreamKey(id, streamKey) {
    return this.updateDestination(id, { streamKey });
  }

  resetDestination(id) {
    const defaultDest = defaultDestinations.find(d => d.id === id);
    if (!defaultDest) return null;
    return this.updateDestination(id, {
      serverUrl: defaultDest.serverUrl,
      guideUrl: defaultDest.guideUrl
    });
  }

  updateServerConfig(updates) {
    for (const [k, v] of Object.entries(updates)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      this.config.server[k] = v;
    }
    this.saveConfig(this.config);
    return this.config.server;
  }
}

module.exports = new Storage();
