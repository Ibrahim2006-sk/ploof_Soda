import express from 'express';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { app } from './app.js';

const dist = path.resolve('dist');
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.use((req, res, next) => (req.method === 'GET' ? res.sendFile(path.join(dist, 'index.html')) : next()));
}
const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`PLOOF running on http://localhost:${port}`));
