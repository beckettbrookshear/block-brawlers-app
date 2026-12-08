// Block Brawlers as a desktop app (Windows), built with Electron.
//
// The game itself is the website in ./game (copied from the boxing repo's
// public/ folder by scripts/copy-game.js). This file does what server.py and
// play.py do for the Linux app: it serves the game privately on this computer,
// stores saved games as files, and shows the game in its own window.
const { app, BrowserWindow, Menu, shell } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const GAME = path.join(__dirname, 'game');
// A fixed port keeps the game's address the same every time, so settings the
// game keeps in the browser's storage (like custom fighters) are still there
// next time. If something else has it, any free port is used instead.
const PORT = 47821;
// Same save API as server.py: GET /api/save/<slot> reads one (null if there
// isn't one), POST writes it. Files go in %APPDATA%\Block Brawlers\saves.
const SAVE_PATH = /^\/(?:[\w.-]+\/)*api\/save\/([a-z0-9-]{1,32})$/;
const SAVE_MAX = 512 * 1024;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

const saveDir = () => path.join(app.getPath('userData'), 'saves');

function send(res, code, type, body) {
  res.writeHead(code, {
    'Content-Type': type,
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function handleSave(req, res, slot) {
  const file = path.join(saveDir(), `${slot}.json`);
  if (req.method === 'GET') {
    fs.readFile(file, (err, body) => send(res, 200, 'application/json', err ? 'null' : body));
    return;
  }
  if (req.method !== 'POST') return send(res, 405, 'application/json', '{"ok":false}');
  const chunks = [];
  let size = 0;
  let tooBig = false;
  req.on('data', (chunk) => {
    size += chunk.length;
    if (size > SAVE_MAX) tooBig = true;
    else chunks.push(chunk);
  });
  req.on('end', () => {
    const body = Buffer.concat(chunks);
    try {
      if (tooBig || !body.length) throw new Error('bad size');
      JSON.parse(body.toString('utf8'));
    } catch {
      return send(res, 400, 'application/json', '{"ok":false}');
    }
    try {
      fs.mkdirSync(saveDir(), { recursive: true });
      // Write, then swap in: a crash never leaves half a save.
      fs.writeFileSync(`${file}.tmp`, body);
      fs.renameSync(`${file}.tmp`, file);
      send(res, 200, 'application/json', '{"ok":true}');
    } catch {
      send(res, 500, 'application/json', '{"ok":false}');
    }
  });
}

function handleFile(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'text/plain', 'Method not allowed');
  let rel;
  try {
    rel = decodeURIComponent(pathname);
  } catch {
    return send(res, 400, 'text/plain', 'Bad request');
  }
  let file = path.join(GAME, path.normalize(rel));
  if (file !== GAME && !file.startsWith(GAME + path.sep)) return send(res, 403, 'text/plain', 'Forbidden');
  fs.stat(file, (err, st) => {
    if (!err && st.isDirectory()) {
      file = path.join(file, 'index.html');
    }
    fs.readFile(file, (err2, body) => {
      if (err2) return send(res, 404, 'text/plain', 'Not found');
      const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
      if (req.method === 'HEAD') {
        res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length, 'Cache-Control': 'no-cache' });
        return res.end();
      }
      send(res, 200, type, body);
    });
  });
}

function startServer() {
  const server = http.createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/healthz') return send(res, 200, 'text/plain', 'ok');
    const m = SAVE_PATH.exec(pathname);
    if (m) return handleSave(req, res, m[1]);
    handleFile(req, res, pathname);
  });
  return new Promise((resolve, reject) => {
    server.once('error', (err) => {
      if (err.code !== 'EADDRINUSE') return reject(err);
      server.listen(0, '127.0.0.1', () => resolve(server.address().port));
    });
    // 127.0.0.1 only: nothing on the network can reach it, and Windows
    // Firewall doesn't ask about it.
    server.listen(PORT, '127.0.0.1', () => resolve(server.address().port));
  });
}

let win = null;

function createWindow(port) {
  const origin = `http://127.0.0.1:${port}`;
  win = new BrowserWindow({
    width: 1280,
    height: 760,
    show: false,
    title: 'Block Universe',
    backgroundColor: '#05060a',
    icon: path.join(GAME, 'icons', 'icon-512.png'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  win.once('ready-to-show', () => {
    win.maximize();
    win.show();
  });
  // F11 toggles fullscreen. Ctrl+Shift+I opens the developer tools.
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    } else if (input.control && input.shift && input.key.toLowerCase() === 'i') {
      win.webContents.toggleDevTools();
      event.preventDefault();
    }
  });
  // Links to other websites open in the normal browser, never inside the game.
  const openOutside = (url) => {
    if (/^https?:\/\//i.test(url) && !url.startsWith(origin)) shell.openExternal(url);
  };
  win.webContents.setWindowOpenHandler(({ url }) => {
    openOutside(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(origin)) {
      event.preventDefault();
      openOutside(url);
    }
  });
  win.on('closed', () => {
    win = null;
  });
  win.loadURL(`${origin}/`);
}

// Only one copy of the game at a time: opening it again brings the window back.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    const port = await startServer();
    createWindow(port);
  });
  app.on('window-all-closed', () => app.quit());
}
