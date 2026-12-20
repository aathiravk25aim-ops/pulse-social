require('express-async-errors'); // lets async route handlers forward errors to the error handler
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const config = require('./src/config');
const { connectDB } = require('./src/db');
const { seedIfEmpty } = require('./src/seed');

const app = express();

// CORS: same-origin needs nothing; a separately hosted frontend (Vercel) must be listed in CLIENT_ORIGIN.
app.use(cors(config.CLIENT_ORIGINS.length ? { origin: config.CLIENT_ORIGINS } : {}));
app.use(express.json({ limit: '3mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/posts', require('./src/routes/posts'));
const social = require('./src/routes/social');
app.use('/api/users', social.users);
app.use('/api/insights', social.insights);
app.use('/api', (_req, res) => res.status(404).json({ message: 'Not found.' }));

// Serve the built React app when present (used by the one-click launcher and single-host deploys).
const dist = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(path.join(dist, 'index.html'))) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'That image is too large. Try a smaller one.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Bad request.' });
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on our side. Please try again.' });
});

connectDB()
  .then(seedIfEmpty)
  .then(() => {
    app.listen(config.PORT, () => {
      const url = `http://localhost:${config.PORT}`;
      console.log(`\n  Pulse is running  ->  ${url}\n`);
      if (process.env.AUTO_OPEN === '1') require('./src/launch')(url);
    });
  })
  .catch((e) => {
    console.error('\n[startup failed]', e.message);
    process.exit(1);
  });
