const crypto = require('crypto');

/**
 * Cryptographically secure random key generator
 */
function generateSecureKey(prefix = 'cstream_live_') {
  return prefix + crypto.randomBytes(12).toString('hex');
}

/**
 * Cryptographically secure HMAC secret generator
 */
function generateSessionSecret() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Constant-time string comparison via SHA-256 digest normalization
 */
function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Reject private/loopback/link-local SSRF targets for outbound FFmpeg RTMP relays
 */
function isBlockedHost(hostname) {
  if (!hostname) return true;
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '::' ||
    host === 'metadata.google.internal' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.startsWith('127.') ||
    host.startsWith('169.254.') ||
    host.startsWith('fe80:') ||
    host.startsWith('fc00:') ||
    host.startsWith('fd00:')
  ) {
    return true;
  }
  return false;
}

/**
 * Strict validation for RTMP/RTMPS relay destination URLs
 */
function isValidRtmpUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 512) return false;
  if (trimmed.startsWith('-')) return false;
  if (/[\x00-\x1F\x7F\s]/.test(trimmed)) return false;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'rtmp:' && parsed.protocol !== 'rtmps:') {
      return false;
    }
    if (!parsed.hostname || isBlockedHost(parsed.hostname)) {
      return false;
    }
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Strict validation for HTTP/HTTPS URLs (used for external guide links & Electron openExternal)
 */
function isValidHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 1024) return false;
  if (/[\x00-\x1F\x7F]/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (e) {
    return false;
  }
}

/**
 * Validate & sanitize RTMP stream key (reject whitespace, control chars, flag injection)
 */
function sanitizeStreamKey(key) {
  if (key === undefined || key === null) return '';
  if (typeof key !== 'string') return null;
  const trimmed = key.trim();
  if (trimmed === '') return '';
  if (trimmed.length > 256) return null;
  if (trimmed.startsWith('-')) return null;
  if (/[\x00-\x1F\x7F\s]/.test(trimmed)) return null;
  return trimmed;
}

/**
 * Validate Master OBS Ingest Key format
 */
function sanitizeIngestKey(key) {
  if (typeof key !== 'string') return null;
  const trimmed = key.trim();
  if (!/^[a-zA-Z0-9_-]{8,128}$/.test(trimmed)) return null;
  return trimmed;
}

/**
 * Validate destination hex accent color
 */
function sanitizeColor(color) {
  if (typeof color !== 'string') return null;
  const trimmed = color.trim();
  if (!/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return null;
  return trimmed;
}

/**
 * Sanitize display name (strips HTML brackets and caps length)
 */
function sanitizeName(name) {
  if (typeof name !== 'string') return null;
  const cleaned = name.replace(/[<>]/g, '').trim();
  if (!cleaned || cleaned.length > 64) return null;
  return cleaned;
}

/**
 * Allowlisted destination fields (prevents mass-assignment & prototype pollution)
 */
function pickAllowedDestinationUpdates(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Invalid request body' };
  }

  const updates = Object.create(null);

  if (Object.prototype.hasOwnProperty.call(body, 'enabled')) {
    updates.enabled = Boolean(body.enabled);
  }

  if (Object.prototype.hasOwnProperty.call(body, 'name')) {
    const safeName = sanitizeName(body.name);
    if (!safeName) return { error: 'Invalid destination name (1-64 chars, no HTML brackets)' };
    updates.name = safeName;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'serverUrl')) {
    const rawUrl = typeof body.serverUrl === 'string' ? body.serverUrl.trim() : '';
    if (!isValidRtmpUrl(rawUrl)) {
      return { error: 'Invalid RTMP/RTMPS Server URL. Must use rtmp:// or rtmps:// pointing to a public host.' };
    }
    updates.serverUrl = rawUrl;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'streamKey')) {
    const safeKey = sanitizeStreamKey(body.streamKey);
    if (safeKey === null) {
      return { error: 'Invalid stream key format (whitespace or control characters not allowed).' };
    }
    updates.streamKey = safeKey;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'color')) {
    const safeColor = sanitizeColor(body.color);
    if (!safeColor) {
      return { error: 'Invalid color format (expected hex e.g. #00FFCC).' };
    }
    updates.color = safeColor;
  }

  return { updates };
}

/**
 * Redact stream keys & ingest key from log strings before console/WebSocket output
 */
function redactSecrets(text, config) {
  if (typeof text !== 'string' || !text) return text;
  let safe = text;

  const secrets = [];
  if (config?.server?.ingestKey && config.server.ingestKey.length >= 4) {
    secrets.push(config.server.ingestKey);
  }
  if (Array.isArray(config?.destinations)) {
    for (const d of config.destinations) {
      if (d?.streamKey && d.streamKey.length >= 4) {
        secrets.push(d.streamKey);
      }
    }
  }

  for (const secret of secrets) {
    if (safe.includes(secret)) {
      safe = safe.split(secret).join('***REDACTED***');
    }
  }
  return safe;
}

function isPrivateLanHost(hostname) {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h === '127.0.0.1' || h === '::1') return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
  const m172 = h.match(/^172\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/);
  if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) return true;
  return false;
}

/**
 * Origin verification to protect against cross-origin CSRF & browser-based exfiltration
 */
function isAllowedOrigin(origin, reqHostHeader) {
  // Same-origin non-CORS requests, curl, OBS, Electron initial load, Flutter native requests
  if (!origin) return true;
  if (origin === 'null') return false;

  let parsedOrigin;
  try {
    parsedOrigin = new URL(origin);
  } catch (e) {
    return false;
  }

  if (parsedOrigin.protocol !== 'http:' && parsedOrigin.protocol !== 'https:') {
    return false;
  }

  // Match explicit CORS_ORIGINS allowlist from env if provided
  if (process.env.CORS_ORIGINS) {
    const allowed = process.env.CORS_ORIGINS.split(',').map(s => s.trim()).filter(Boolean);
    if (allowed.includes(origin)) return true;
  }

  // Match same host as Host header
  if (reqHostHeader) {
    const hostWithoutPort = reqHostHeader.split(':')[0].toLowerCase();
    if (parsedOrigin.hostname.toLowerCase() === hostWithoutPort) {
      return true;
    }
  }

  // Allow localhost / LAN origins on same server
  if (isPrivateLanHost(parsedOrigin.hostname)) {
    return true;
  }

  return false;
}

/**
 * Sign a session token with HMAC-SHA256
 */
function signSessionToken(secret, ttlMs = 24 * 60 * 60 * 1000) {
  const exp = Date.now() + ttlMs;
  const nonce = crypto.randomBytes(16).toString('hex');
  const payload = `${exp}.${nonce}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

/**
 * Verify HMAC-SHA256 session token
 */
function verifySessionToken(token, secret) {
  if (typeof token !== 'string' || !secret) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const expectedSig = crypto.createHmac('sha256', secret).update(`${expStr}.${nonce}`).digest('hex');
  return timingSafeEqualStr(sig, expectedSig);
}

/**
 * Parse Cookie header into map
 */
function parseCookies(cookieHeader) {
  const out = Object.create(null);
  if (typeof cookieHeader !== 'string') return out;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch (e) {
        out[key] = val;
      }
    }
  }
  return out;
}

/**
 * Lightweight sliding-window rate limiter middleware
 */
function createRateLimiter({ windowMs = 60000, max = 120, message = 'Too many requests, please try again shortly.' } = {}) {
  const hits = new Map();

  // Periodic cleanup of expired buckets
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now > entry.resetAt) hits.delete(key);
    }
  }, windowMs);
  if (typeof timer.unref === 'function') timer.unref();

  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    let entry = hits.get(ip);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(ip, entry);
    }
    entry.count++;
    if (entry.count > max) {
      return res.status(429).json({ success: false, error: message });
    }
    next();
  };
}

module.exports = {
  generateSecureKey,
  generateSessionSecret,
  timingSafeEqualStr,
  isValidRtmpUrl,
  isValidHttpUrl,
  sanitizeStreamKey,
  sanitizeIngestKey,
  sanitizeColor,
  sanitizeName,
  pickAllowedDestinationUpdates,
  redactSecrets,
  isAllowedOrigin,
  signSessionToken,
  verifySessionToken,
  parseCookies,
  createRateLimiter
};
