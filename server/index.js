import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = process.env.PORT || 3001;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    cb(allowed.includes(file.mimetype) ? null : new Error('Only JPG, PNG, and WEBP images are supported.'), allowed.includes(file.mimetype));
  }
});

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'AI 3D Studio API' });
});

app.post('/api/generate-3d', upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Please upload an image first.' });
  if (!process.env.TRIPO_API_KEY) {
    return res.status(503).json({
      error: 'The app is deployed, but 3D generation is not connected yet. Add TRIPO_API_KEY to the server environment variables to enable real generation.'
    });
  }

  // Provider integration is intentionally kept server-side. Add the current Tripo API
  // request flow here after confirming the API account, endpoint version, and response schema.
  return res.status(501).json({
    error: 'Tripo API credentials were found, but the provider request adapter is not configured. No image was sent to an external service.'
  });
});

app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || 'Upload failed.' });
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(__dirname, '../dist');
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(distPath));
  app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
}

app.listen(port, () => console.log(`AI 3D Studio API listening on ${port}`));