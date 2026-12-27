# ANSHYT Gaming — starter project

A responsive browser-game website starter with:
- Single-player VS Computer prototype
- Online private room lobby for up to 4 players (2v2 team assignment)
- Taj Mahal-inspired arena scene
- Included `model.glb` character asset at `public/assets/rishabhpur.glb`
- APK upload/download center (server-side; max 100 MB per APK)

## Run locally
1. Install Node.js 18 or newer.
2. Open a terminal in this folder.
3. Run `npm install`
4. Run `npm start`
5. Open `http://localhost:3000`

## Play with friends on other devices
Deploy the whole project (including `server.js`, `package.json`, `public/`, and `uploads/`) to a Node.js host that supports persistent WebSocket connections and writable storage. Use HTTPS. Share the public website URL, then Create Room and share the 5-character room code.

## Important prototype limits
This is a functional starter, not a finished commercial fighting game. The room server currently handles room creation, joining, player presence and basic action messages. It does not yet implement authoritative 2v2 combat simulation, synchronized positions/health, matchmaking, accounts, anti-cheat, or persistent cloud APK storage. The included GLB is loaded as a character model, but it is a static model; proper walk/punch/kick animations need animation clips or a rigged animation set. The Taj Mahal scene is a stylized procedural 3D approximation, not a photogrammetric replica. Three.js and Socket.IO client libraries load from public CDNs, so an internet connection is needed.

Before public launch, add authentication/admin-only APK uploads, malware scanning, upload quotas, rate limiting, HTTPS, moderation and server-side validation. Do not distribute APKs you do not own or have permission to share.
