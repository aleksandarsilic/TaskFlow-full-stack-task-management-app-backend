import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tasksRouter, statsHandler, categoriesHandler, ApiError } from './routes/tasks.js';
import { authRouter, requireAuth } from './routes/auth.js';

const app = express();
const serverDir = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(serverDir, '..', 'dist');
const port = Number(process.env.PORT) || 3002;

app.use(cors());
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
app.use('/api/auth', authRouter);
app.get('/api/stats', requireAuth, statsHandler);
app.get('/api/categories', requireAuth, categoriesHandler);
app.use('/api/tasks', requireAuth, tasksRouter);

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !path.extname(req.path)) {
      return res.sendFile(path.join(distDir, 'index.html'));
    }
    next();
  });
}

app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ error: 'Malformed JSON body.' });
  }
  if (error instanceof ApiError) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error(error);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(port, () => {
  console.log(`TaskFlow API listening on http://localhost:${port}`);
  if (fs.existsSync(distDir)) console.log('Serving production build from dist/');
});
