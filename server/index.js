const path = require('path');
const fs = require('fs');
const http = require('http');
const express = require('express');
const cors = require('cors');
const { PORT, CORS_ORIGINS, NODE_ENV } = require('./config');
const apiRoutes = require('./routes/api');
const attachSocketServer = require('./socket');

const app = express();
const server = http.createServer(app);

app.use(
  cors({
    origin: CORS_ORIGINS,
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));

// REST API routes
app.use('/api', apiRoutes);

// Serve built React frontend statically when client/dist exists (Production / Single-command mode)
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      return next();
    }
    return res.sendFile(path.join(clientDistPath, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({
      message: 'Zoom Lite API & Signaling Server is running.',
      hint: 'Run "npm run build" to serve the React frontend from this server, or "npm run dev" for local development.',
    });
  });
}

attachSocketServer(server);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 Zoom Lite Server listening on http://localhost:${PORT} (${NODE_ENV})`);
  console.log(`   Serving static client: ${fs.existsSync(clientDistPath) ? 'YES (client/dist)' : 'NO (dev mode)'}\n`);
});
