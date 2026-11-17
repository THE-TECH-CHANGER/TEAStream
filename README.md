<div align="center">

# 🍵 cstream (`TEAstream`) — Zero-CPU Multistream Relay Hub

**Broadcast simultaneously to 9+ platforms from ONE single OBS upload — with 0% extra gaming lag and $0/month cloud fees.**

[![Release v1.2](https://img.shields.io/badge/Release-v1.2-00FFCC?style=for-the-badge&logo=github)](https://github.com/THE-TECH-CHANGER/TEAStream/releases/tag/v1.2)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)
[![Security: Hardened](https://img.shields.io/badge/Security-Hardened%20v1.2-10B981?style=for-the-badge&logo=shield)](#-security-architecture--hardening)
[![Node.js](https://img.shields.io/badge/Node.js-20.x%20LTS-339933?style=for-the-badge&logo=node.js)](https://nodejs.org/)
[![FFmpeg](https://img.shields.io/badge/FFmpeg-Zero--CPU%20Passthrough-FF0000?style=for-the-badge&logo=ffmpeg)](https://ffmpeg.org/)
[![Platforms](https://img.shields.io/badge/Desktop-Windows%20%7C%20macOS%20%7C%20Linux-8B5CF6?style=for-the-badge)](#-complete-installation--usage-guide)
[![Flutter](https://img.shields.io/badge/Mobile-Flutter%20App-02569B?style=for-the-badge&logo=flutter)](teastream_flutter/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker)](docker-compose.yml)

[Why cstream](#-why-cstream--teastream) • [Key Features](#-key-features) • [3D Website](#-interactive-3d-showcase-website) • [Downloads (v1.2)](#-downloads--github-releases) • [Architecture](#-system-architecture) • [Security](#-security-architecture--hardening) • [User Guide](#-complete-installation--usage-guide) • [OBS Setup](#-obs-studio-configuration-60-seconds) • [Stop Guide](#-stopping-cstream--background-processes)

</div>

---

## 💡 Why cstream / TEAstream?

Creators who stream to multiple platforms face two bad options:
1. **Expensive SaaS relays** (Restream, etc.) charging **$40–$100/month** for 1080p60, slot limits, and branding locks.
2. **OBS Multi-RTMP plugins** on your gaming rig that duplicate upload bandwidth (`6 × 8 Mbps = 48 Mbps`) and trigger Wi-Fi bufferbloat, in-game ping spikes, and NVENC bottlenecks.

**cstream (TEAstream) fixes both:**
- Your gaming PC encodes and uploads **only ONE 1080p60 stream (8,000 kbps)** over local LAN/Wi-Fi to a second laptop, spare PC, or $3/mo cloud VPS.
- TEAstream uses **Zero-CPU Bitstream Passthrough (`-c:v copy -c:a copy`)** to clone raw H.264/AAC FLV packets across all enabled platforms simultaneously with **< 2% relay CPU usage** and zero transcoding latency.

| Feature | Cloud SaaS ($49+/mo) | OBS Multi-RTMP Plugin | **cstream (TEAstream)** |
| :--- | :---: | :---: | :---: |
| **Monthly Cost** | $40 – $100 / mo | Free | **$0 (MIT Open Source)** |
| **Gaming PC Upload Load** | 1x Stream | 5x – 9x Streams | **1x Stream Only** |
| **Local GPU / NVENC Overhead** | Minimal | Heavy | **0% Extra Load** |
| **Custom RTMP / Editable URLs** | Paywalled | Manual | **Built-in + 1-Click Reset** |
| **AWS IVS RTMPS (Kick / Loco)** | Managed | Frequent Drops | **Native TLS 1.3 + 8s Auto-Retry** |
| **3D Showcase + Web + Mobile** | Web Only | OBS Dock Only | **Desktop + Web + Flutter + 3D Site** |

---

## ✨ Key Features

- **⚡ Zero-CPU Passthrough Engine**: Copies raw H.264 video & AAC audio streams (`-fflags +nobuffer+genpts -c:v copy -c:a copy`) directly to CDNs without re-encoding.
- **🌐 9 Preconfigured Platforms + Unlimited Custom RTMP**: YouTube Live, Kick, Twitch, Loco, Rooter, Nimo TV, Rumble, Steam TV, X (Twitter) Live, plus an interactive **Add Custom RTMP** modal with brand accent color picker.
- **✏️ Editable RTMP URLs & Hot-Reload**: Customize any platform's ingest URL right in the dashboard, reset to official presets in 1 click, or save changes live without interrupting other streams.
- **📺 Zero-Lag Live Ingest Monitor**: Built-in HTTP-FLV (`flv.js`) preview player on port `8000` with live bitrate, FPS, outbound bandwidth, uptime, and real-time WebSocket event logs.
- **🔋 macOS Sleep & Wi-Fi Prevention**: Runs native `caffeinate -dimsu` assertions while active so MacBooks never drop Wi-Fi mid-broadcast, then releases power locks cleanly on Stop.
- **🛑 Clean Shutdown Everywhere**: Stop via **Auto-Stop on OBS Stream End**, the dashboard **Stop Hub** button, closing the Desktop App, OS 1-click stop launchers (`.command` / `.bat` / `.sh`), or `npm run stop`.
- **🛡️ Enterprise-Grade Self-Hosting Security**: Bcrypt dashboard password lock, CSRF/Origin firewall, SSRF & FFmpeg flag-injection validation, timing-safe RTMP key check, and automatic secret log redaction.
- **📱 Flutter Companion App**: Control toggles, ingest keys, and live telemetry from Android or iOS while gaming full-screen ([`teastream_flutter/`](teastream_flutter/)).

---

## 🌌 Interactive 3D Showcase Website

The repository includes a full interactive product website in [`docs/`](docs/) powered by:
- **Three.js** — Real-time 3D WebGL constellation visualizing 1 OBS ingest beam fanning out to 9 color-coded orbital platform satellites
- **GSAP + ScrollTrigger** — Scroll-choreographed 3D camera transitions and staggered glassmorphic reveals
- **Lenis** — Ultra-smooth inertia scrolling synchronized with GSAP's render ticker

View it live via **GitHub Pages** (enable Pages from `/docs` on `main`), or locally whenever TEAstream is running at:
```text
http://localhost:3000/site
```

---

## 📦 Downloads & GitHub Releases

Get the official **v1.2** installers, portable executables, zip packages, and source archives:

- 🔗 **GitHub Releases Page**: [**github.com/THE-TECH-CHANGER/TEAStream/releases/tag/v1.2**](https://github.com/THE-TECH-CHANGER/TEAStream/releases/tag/v1.2)
- 📁 **Repository Releases Directory**: [`releases/`](releases/) (with SHA-256 checksums in [`releases/README.md`](releases/README.md))

| Platform | Package | Arch | Type | Direct Download |
| :--- | :--- | :---: | :--- | :--- |
| **🪟 Windows** | `TEAstream-Setup-1.2.0.exe` | **x64** | NSIS Installer (79 MB) | [**Download Setup**](https://github.com/THE-TECH-CHANGER/TEAStream/releases/download/v1.2/TEAstream-Setup-1.2.0.exe) • [Repo Copy](releases/TEAstream-Setup-1.2.0.exe) |
| **🪟 Windows** | `TEAstream-1.2.0-Portable.exe` | **x64** | Single-File Portable App (79 MB) | [**Download Portable**](https://github.com/THE-TECH-CHANGER/TEAStream/releases/download/v1.2/TEAstream-1.2.0-Portable.exe) • [Repo Copy](releases/TEAstream-1.2.0-Portable.exe) |
| **🍎 macOS** | `TEAstream-1.2.0-macOS-arm64.dmg` | **arm64** | Apple Silicon Disk Image (95 MB) | [**Download .dmg**](https://github.com/THE-TECH-CHANGER/TEAStream/releases/download/v1.2/TEAstream-1.2.0-macOS-arm64.dmg) • [Repo Copy](releases/TEAstream-1.2.0-macOS-arm64.dmg) |
| **🍎 macOS** | `TEAstream-1.2.0-macOS-arm64.zip` | **arm64** | Portable `.app` Zip (92 MB) | [**Download .zip**](https://github.com/THE-TECH-CHANGER/TEAStream/releases/download/v1.2/TEAstream-1.2.0-macOS-arm64.zip) • [Repo Copy](releases/TEAstream-1.2.0-macOS-arm64.zip) |
| **🐧 Linux / All** | `TEAstream-1.2.0-portable-source.zip` | Universal | Launchers + Mobile Source (104 KB) | [**Download Archive**](https://github.com/THE-TECH-CHANGER/TEAStream/releases/download/v1.2/TEAstream-1.2.0-portable-source.zip) • [Repo Copy](releases/TEAstream-1.2.0-portable-source.zip) |
| **💻 Source** | `TEAstream-1.2.0-source-code.zip` | Universal | Full Source `.zip` (104 KB) | [**Download Source .zip**](https://github.com/THE-TECH-CHANGER/TEAStream/releases/download/v1.2/TEAstream-1.2.0-source-code.zip) • [Repo Copy](releases/TEAstream-1.2.0-source-code.zip) |
| **💻 Source** | `TEAstream-1.2.0-source-code.tar.gz` | Universal | Full Source `.tar.gz` (97 KB) | [**Download Source .tar.gz**](https://github.com/THE-TECH-CHANGER/TEAStream/releases/download/v1.2/TEAstream-1.2.0-source-code.tar.gz) • [Repo Copy](releases/TEAstream-1.2.0-source-code.tar.gz) |

> **Tip**: All release assets are also included directly inside [`releases/`](releases/) and automatically attached to GitHub Release **`v1.2`** via [`.github/workflows/release.yml`](.github/workflows/release.yml).

---

## 🏗️ System Architecture

```text
 ┌────────────────────────┐
 │   Windows Gaming PC    │
 │      (OBS Studio)      │
 └───────────┬────────────┘
             │ Single 1080p60 Stream (~8 Mbps, NVENC)
             │ rtmp://RELAY-IP:1935/live/{MASTER_INGEST_KEY}
             ▼
 ┌────────────────────────────────────────────────────────────────┐
 │                CSTREAM / TEASTREAM RELAY HUB                   │
 │                                                                │
 │  ┌───────────────────┐          ┌───────────────────────────┐  │
 │  │  NodeMediaServer  │ ───────▶ │  FFmpeg Zero-CPU Relays   │  │
 │  │ (Timing-Safe Auth)│          │  (-c:v copy -c:a copy)    │  │
 │  └────────┬──────────┘          └─────────────┬─────────────┘  │
 │           │                                   │                │
 │           ▼ HTTP-FLV (:8000)                  │                │
 │  ┌───────────────────────────────────────┐    │                │
 │  │ Hardened Express + WS Dashboard (:3000│    │                │
 │  │ (Bcrypt Auth • Origin Guard • Redact) │    │                │
 │  └───────────────────────────────────────┘    │                │
 └───────────────────────────────────────────────┼────────────────┘
                                                 │
         ┌───────────────────┬───────────────────┼───────────────────┐
         ▼                   ▼                   ▼                   ▼
    🔴 YouTube           🟢 Kick             🟣 Twitch           💠 Loco
  (rtmp://live2)     (AWS IVS RTMPS:443)    (rtmp://app)        (AWS IVS RTMPS:443)
         ▼                   ▼                   ▼                   ▼
    🟠 Rooter            🟪 Nimo TV          🟢 Rumble           ➕ Custom RTMP
   (RTMPS :443)       (alpush.rtmp)       (rtmp.rumble)      (Trovo / FB / Private)
```

---

## 🛡️ Security Architecture & Hardening

v1.2 has been audited and hardened for both trusted home LANs and public Cloud VPS hosting:

- **🔐 Bcrypt Password Lock & Signed Sessions**: Enable a Dashboard Password in the top **Security** modal (or via `DASHBOARD_PASSWORD` env var). Passwords are hashed with `bcryptjs` and verified into signed `HttpOnly; SameSite=Strict` HMAC-SHA256 cookies.
- **🧱 CSRF & Cross-Origin Firewall**: Strict `Origin` validation on both REST APIs and WebSocket (`verifyClient`) prevents malicious third-party browser tabs from reading stream keys or altering destinations on `localhost:3000`.
- **🚫 SSRF & FFmpeg Flag-Injection Guard**: All RTMP URLs must parse cleanly as `rtmp://` or `rtmps://` targeting public hosts (blocking loopback, link-local `169.254.169.254`, `file://`, whitespace, and `-` CLI flag prefixes).
- **⏱️ Constant-Time Ingest Verification**: Master OBS keys are generated via `crypto.randomBytes(12)` and validated using SHA-256 `crypto.timingSafeEqual`.
- **🧹 Stored XSS Protection & Log Redaction**: All dashboard card inputs/names/colors/URLs are HTML-escaped & protocol-validated, and active stream keys are scrubbed from console and WebSocket logs (`***REDACTED***`).
- **🖥️ Sandboxed Electron Renderer**: `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, strict `will-navigate` bounds, and `http/https`-only `shell.openExternal`.
- **🔒 Secure Secret Storage**: Runtime configuration (`config.json`) is stored in user-writable `userData` (or `~/.teastream/data`) with `0600` file permissions and excluded from Git.
- **🚦 Rate Limiting & Security Headers**: Sliding-window API rate limits + `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, and Content Security Policy headers.

---

## 📖 Complete Installation & Usage Guide

### 1. Windows (x64 Installer or Portable)
1. Download **`TEAstream-Setup-1.2.0.exe`** (installer) or **`TEAstream-1.2.0-Portable.exe`** (standalone).
2. Ensure [FFmpeg](https://ffmpeg.org/download.html) is installed (e.g., `winget install Gyan.FFmpeg` or placed at `C:\ffmpeg\bin\ffmpeg.exe`).
3. Double-click **TEAstream** — it starts the internal relay server automatically and opens the Desktop window.
4. *(Alternative source launch)*: Run `Start-TEAstream.bat` (or `TEAstream.vbs` for silent launch).

### 2. macOS (Apple Silicon / Intel)
1. Download **`TEAstream-1.2.0-macOS-arm64.dmg`** and drag **TEAstream** into `/Applications`, OR extract `TEAstream-1.2.0-macOS-arm64.zip`.
2. Ensure FFmpeg is installed: `brew install ffmpeg`.
3. Launch **TEAstream** (or double-click `Start-TEAstream.command`). `caffeinate -dimsu` automatically locks sleep/Wi-Fi while active.

### 3. Linux (Desktop or Dedicated Box)
```bash
unzip TEAstream-1.2.0-portable-source.zip -d teastream
cd teastream
chmod +x start-teastream.sh stop-teastream.sh
./start-teastream.sh
```

### 4. Cloud VPS / Docker (24/7 Relay)
Deploy to Ubuntu/Debian with 1 command:
```bash
git clone https://github.com/THE-TECH-CHANGER/TEAStream.git teastream
cd teastream
chmod +x deploy.sh
sudo ./deploy.sh
```
Or via **Docker Compose** (recommended with password lock enabled):
```bash
DASHBOARD_PASSWORD="ChooseAStrongPassword" docker compose up -d
```
Access your hub at `http://<YOUR-SERVER-IP>:3000` (and showcase at `/site`).

---

## 📡 Platform-by-Platform Setup Guide

| Platform | Default RTMP Server URL | Where to Get Stream Key | Notes |
| :--- | :--- | :--- | :--- |
| 🔴 **YouTube Live** | `rtmp://a.rtmp.youtube.com/live2` | [YouTube Studio](https://studio.youtube.com/channel/UC/livestreaming/dashboard) | Supports Default or Ultra-Low Latency keys. |
| 🟢 **Kick** | `rtmps://fa723fc1b171.global-contribute.live-video.net:443/app` | [Kick Stream Settings](https://kick.com/dashboard/settings/stream) | AWS IVS RTMPS on `:443` with 8s auto-retry. |
| 🟣 **Twitch** | `rtmp://live.twitch.tv/app` | [Twitch Dashboard](https://dashboard.twitch.tv/settings/stream) | Primary stream key (`live_...`). |
| 💠 **Loco** | `rtmps://a005fc16e50c.global-contribute.live-video.net:443/app` | [Loco Studio](https://studio.loco.gg) | AWS IVS endpoint (`sk_...`). |
| 🟠 **Rooter** | `rtmps://rtmp-mumbai-in.rooter.io:443/show` | [Rooter Creator](https://creator.rooter.gg) | Uses fresh per-session stream keys. |
| 🟪 **Nimo TV** | `rtmp://alpush.rtmp.nimo.tv/live` | [Nimo Creator](https://creator.nimo.tv) | Full stream key token. |
| 🟢 **Rumble** | `rtmp://rtmp.rumble.com/live` | [Rumble Live Setup](https://rumble.com/live-stream-setup) | Copy active stream key from broadcast setup. |
| 🔵 **Steam TV** | `rtmp://broadcast.steamcontent.com/broadcast` | [Steam Broadcast](https://steamcommunity.com/broadcast/upload) | Enable Steam Broadcast in Settings. |
| ⚪ **X (Twitter)** | `rtmp://va.pscp.tv:80/x` | [X Media Studio](https://studio.twitter.com/producer) | Create a producer RTMP source. |
| ➕ **Custom RTMP** | *Any `rtmp://` or `rtmps://` endpoint* | Click **`+ Add Custom RTMP`** | Trovo, Facebook Live, Restream, custom CDNs. |

---

## 🖥️ OBS Studio Configuration (60 Seconds)

1. Open **OBS Studio** → **Settings → Stream**:
   - **Service**: `Custom...`
   - **Server**: `rtmp://<RELAY-IP>:1935/live` (shown in your TEAstream dashboard)
   - **Stream Key**: Copy your **Master Stream Key** from TEAstream
2. **Settings → Output** (`Advanced`):
   - **Encoder**: `NVIDIA NVENC H.264` (or `AMD HW H.264`)
   - **Rate Control**: `CBR` • **Bitrate**: `6,000–8,000 kbps` • **Keyframe Interval**: `2s`
3. **Settings → Video**: `1920x1080` at `60 fps`.
4. Click **Start Streaming** — TEAstream detects the feed and lights up every active platform!

---

## 📱 Mobile Companion App (Flutter)

Control streams from your phone on the same Wi-Fi/LAN:
```bash
cd teastream_flutter
flutter pub get
flutter run          # Connected phone / emulator
flutter build apk --release
```

---

## 🛑 Stopping cstream & Background Processes

When your stream finishes, stop all Node/FFmpeg/caffeinate processes cleanly via any option:
1. **Auto-Stop Toggle**: Enable **"Auto-Stop Hub when OBS stream ends"** in the dashboard.
2. **Web Dashboard**: Click **`🛑 Stop Hub`** in the top navigation bar.
3. **Desktop App**: Close the window or click **"Stop Hub & Quit"** in the tray menu.
4. **OS Launchers / CLI**:
   - macOS: Double-click `Stop-TEAstream.command`
   - Windows: Double-click `Stop-TEAstream.bat`
   - Linux: `./stop-teastream.sh`
   - Terminal: `npm run stop`

---

## 🔧 Troubleshooting & FAQ

- **OBS says "Couldn't connect to server"**: Verify both machines are on the same LAN/Wi-Fi and ports `1935` (RTMP), `3000` (Web), and `8000` (HTTP-FLV) are open in firewall.
- **MacBook sleeps during stream**: Keep your MacBook plugged into AC power; TEAstream automatically runs `caffeinate -dimsu`.
- **Kick / Loco takes 5–8s to reconnect**: AWS IVS holds closed stream sockets briefly; TEAstream automatically retries after 8s.
- **Rooter returns I/O error**: Rooter rotates stream keys per session — grab a fresh key from `creator.rooter.gg` and click **Save**.

---

## 🛠️ Tech Stack

- **Backend & RTMP Engine**: Node.js, Express, NodeMediaServer, WebSockets (`ws`), `bcryptjs`, FFmpeg
- **Dashboard Frontend**: Vanilla ES6+, Glassmorphic CSS Grid, `flv.js`
- **3D Showcase Site (`docs/`)**: Three.js, GSAP + ScrollTrigger, Lenis Smooth Scroll
- **Desktop & Mobile**: Electron (`desktop/main.js`), Flutter (`teastream_flutter/`)
- **DevOps**: Docker, Docker Compose, GitHub Actions Release Pipeline

## 🛡️ License

Licensed under the [MIT License](https://opensource.org/licenses/MIT).
