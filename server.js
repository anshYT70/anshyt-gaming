const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true } });
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const uploadDir = path.join(ROOT, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
app.use(express.json({ limit: '32kb' }));
app.use(express.static(path.join(ROOT, 'public')));
app.get('/', (_req, res) => {
  const indexPath = path.join(ROOT, 'public', 'index.html');

  if (!fs.existsSync(indexPath)) {
    return res.status(404).send('ERROR: public/index.html file not found');
  }

  res.sendFile(indexPath);
});
app.use('/downloads', express.static(uploadDir, { dotfiles: 'deny', index: false }));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safe = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  }
});
const apkUpload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (path.extname(file.originalname).toLowerCase() !== '.apk') return cb(new Error('Only .apk files are allowed'));
    cb(null, true);
  }
});

app.get('/api/apks', (_req, res) => {
  const files = fs.readdirSync(uploadDir).filter(f => f.toLowerCase().endsWith('.apk'));
  res.json(files.map(name => ({ name, url: `/downloads/${encodeURIComponent(name)}` })));
});
app.post('/api/apks', apkUpload.single('apk'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose an APK file.' });
  res.json({ ok: true, name: req.file.originalname, url: `/downloads/${encodeURIComponent(req.file.filename)}` });
});
app.use((err, _req, res, _next) => res.status(400).json({ error: err.message || 'Upload failed' }));

// In-memory rooms: suitable for a small prototype. Use persistent storage and
// authoritative server-side game simulation before a public production launch.
const rooms = new Map();
function makeCode() {
  let code;
  do { code = Math.random().toString(36).slice(2, 7).toUpperCase(); } while (rooms.has(code));
  return code;
}
function publicRoom(room) {
  return { code: room.code, players: room.players.map(p => ({ id: p.id, name: p.name, team: p.team })), maxPlayers: 4 };
}
function broadcastRoom(room) { io.to(room.code).emit('room:update', publicRoom(room)); }

io.on('connection', socket => {
  socket.on('room:create', ({ name } = {}, done = () => {}) => {
    const code = makeCode();
    const room = { code, players: [{ id: socket.id, name: String(name || 'Player 1').slice(0, 18), team: 1 }] };
    rooms.set(code, room); socket.join(code); socket.data.room = code;
    done({ ok: true, room: publicRoom(room) }); broadcastRoom(room);
  });
  socket.on('room:join', ({ code, name } = {}, done = () => {}) => {
    code = String(code || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) return done({ ok: false, error: 'Room not found. Check the code.' });
    if (room.players.length >= 4) return done({ ok: false, error: 'This room is full (4/4).' });
    if (room.players.some(p => p.id === socket.id)) return done({ ok: true, room: publicRoom(room) });
    const team = room.players.length < 2 ? 1 : 2;
    room.players.push({ id: socket.id, name: String(name || `Player ${room.players.length + 1}`).slice(0, 18), team });
    socket.join(code); socket.data.room = code;
    done({ ok: true, room: publicRoom(room) }); broadcastRoom(room);
    if (room.players.length === 4) io.to(code).emit('match:ready', { message: 'All fighters joined. Match ready!' });
  });
  socket.on('game:action', action => {
    const code = socket.data.room; if (!code || !rooms.has(code)) return;
    const safe = { type: String(action?.type || '').slice(0, 16), x: Number(action?.x) || 0, z: Number(action?.z) || 0 };
    socket.to(code).emit('game:action', { playerId: socket.id, action: safe });
  });
  socket.on('room:leave', () => leaveRoom(socket));
  socket.on('disconnect', () => leaveRoom(socket));
});
function leaveRoom(socket) {
  const code = socket.data.room; if (!code) return;
  const room = rooms.get(code);
  if (room) {
    room.players = room.players.filter(p => p.id !== socket.id);
    if (!room.players.length) rooms.delete(code); else broadcastRoom(room);
  }
  socket.leave(code); delete socket.data.room;
}

server.listen(PORT, () => console.log(`ANSHYT Gaming running at http://localhost:${PORT}`));
