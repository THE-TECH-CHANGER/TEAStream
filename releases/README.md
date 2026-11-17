# 🍵 cstream (`TEAstream`) — Official Releases (`v1.2`)

This directory contains pre-built installable desktop applications, portable zip archives, and full source packages for **cstream / TEAstream v1.2** (Security-Hardened Release).

🔗 **GitHub Releases Page**: [https://github.com/THE-TECH-CHANGER/TEAStream/releases/tag/v1.2](https://github.com/THE-TECH-CHANGER/TEAStream/releases/tag/v1.2)

---

## 📦 Available Downloads

### 🚀 Desktop Applications (Direct Installers & Executables)
| Platform | Package | Architecture | Type | Description |
| :--- | :--- | :---: | :--- | :--- |
| **🪟 Windows (Installer)** | [`TEAstream-Setup-1.2.0.exe`](TEAstream-Setup-1.2.0.exe) | **x64 (Intel / AMD)** | NSIS Setup (79 MB) | Windows 10/11 installer with Start Menu & Desktop shortcuts. |
| **🪟 Windows (Portable App)** | [`TEAstream-1.2.0-Portable.exe`](TEAstream-1.2.0-Portable.exe) | **x64 (Intel / AMD)** | Standalone `.exe` (79 MB) | Zero-install desktop executable. Double-click to launch! |
| **🍎 macOS (Installer)** | [`TEAstream-1.2.0-macOS-arm64.dmg`](TEAstream-1.2.0-macOS-arm64.dmg) | **arm64 (Apple Silicon)** | Disk Image `.dmg` (95 MB) | Native M1/M2/M3/M4 installer. Drag into `/Applications`. |

### 🗜️ Portable Zip Archives
| Platform | Package | Architecture | Type | Description |
| :--- | :--- | :---: | :--- | :--- |
| **🍎 macOS (Portable Zip)** | [`TEAstream-1.2.0-macOS-arm64.zip`](TEAstream-1.2.0-macOS-arm64.zip) | **arm64** | Application Zip (92 MB) | Native `TEAstream.app` archive ready to run directly. |
| **🐧 Linux / Universal** | [`TEAstream-1.2.0-portable-source.zip`](TEAstream-1.2.0-portable-source.zip) | **Universal** | Portable Archive (104 KB) | Universal release with start/stop launchers, 3D site & Flutter app. |

### 💻 Source Code Packages
| Format | Package | Description |
| :--- | :--- | :--- |
| **📦 Source Code (.zip)** | [`TEAstream-1.2.0-source-code.zip`](TEAstream-1.2.0-source-code.zip) | Complete v1.2 source code (Server, Security, Dashboard, Desktop, 3D Website, Flutter). |
| **📦 Source Code (.tar.gz)** | [`TEAstream-1.2.0-source-code.tar.gz`](TEAstream-1.2.0-source-code.tar.gz) | Standard Unix tarball containing complete v1.2 source code. |

---

## 🔒 SHA-256 Checksums

```text
8597dd105cbf36d3a6360c8a07f44469cf83a38346da4c3b20e9acfb960eb208  TEAstream-Setup-1.2.0.exe
ba03ea3cae0af40bb3738fce1f48714b6a7a5949849dfe5e833ef18b21742c6e  TEAstream-1.2.0-Portable.exe
a2a172f6dc5158d9f3b93befe1d2624284d7bc09c0f84163ad7386e17dee8feb  TEAstream-1.2.0-macOS-arm64.dmg
5970ec453f2c0f27e7889e6133431731829cdf74522c8786d27747bc5a5305cb  TEAstream-1.2.0-macOS-arm64.zip
1f857dd4f23e869bb0818609a5b32f6f5073b6ceb052331afcf039d3cb16088f  TEAstream-1.2.0-portable-source.zip
1f857dd4f23e869bb0818609a5b32f6f5073b6ceb052331afcf039d3cb16088f  TEAstream-1.2.0-source-code.zip
ee5bfe424440144ee8d606d9e947f4205776d6c3604b6fb37da2dad42e2dfb70  TEAstream-1.2.0-source-code.tar.gz
```

---

## 🛡️ Security Highlights in v1.2
- Patched `ws` High-severity DoS (`GHSA-37g9-w4hg-h9qr` -> 0 production npm audit vulnerabilities).
- Optional **Bcrypt Dashboard Password Lock** + signed `HttpOnly; SameSite=Strict` cookies.
- **CSRF & Origin Firewall** on HTTP APIs and WebSockets.
- **SSRF & FFmpeg Flag-Injection Guard** (`rtmp://` / `rtmps://` public host enforcement).
- **Constant-Time SHA-256 RTMP Key Auth** & `crypto.randomBytes` key generation.
- **Stored XSS Sanitization** + automatic **Stream Key Log Redaction** + **Sandboxed Electron Renderer**.

---

## 🚀 Quick Start

- **Windows**: Run `TEAstream-Setup-1.2.0.exe` or `TEAstream-1.2.0-Portable.exe`.
- **macOS**: Open `TEAstream-1.2.0-macOS-arm64.dmg` and drag **TEAstream** into `/Applications`.
- **Linux / Docker**: Extract `TEAstream-1.2.0-source-code.tar.gz` and run `./start-teastream.sh` or `docker compose up -d`.
- **3D Showcase Website**: Open `http://localhost:3000/site` when running, or enable GitHub Pages from `docs/`.
