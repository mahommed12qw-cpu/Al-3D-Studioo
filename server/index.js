import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = process.env.PORT || 3001;
const TRIPO_BASE = 'https://openapi.tripo3d.ai/v3';
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png'];
    cb(allowed.includes(file.mimetype) ? null : new Error('Only JPG and PNG images are supported.'), allowed.includes(file.mimetype));
  }
});

app.use(cors());
app.use(express.json());

function tripoHeaders(json = false) {
  return {
    Authorization: `Bearer ${process.env.TRIPO_API_KEY}`,
    ...(json ? { 'Content-Type': 'application/json' } : {})
  };
}

async function readTripoResponse(response) {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || (payload.code !== undefined && payload.code !== 0)) {
    const message = payload.message || payload.error || `Tripo request failed (HTTP ${response.status}).`;
    throw new Error(message);
  }
  return payload.data || {};
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'AI 3D Studio API', providerConfigured: Boolean(process.env.TRIPO_API_KEY) });
});

// Upload the image to Tripo, then start an asynchronous image-to-3D task.
app.post('/api/generate-3d', upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Please upload an image first.' });
  if (!process.env.TRIPO_API_KEY) {
    return res.status(503).json({ error: '3D generation is not connected yet. Add TRIPO_API_KEY to the server environment variables.' });
  }

  try {
    const form = new FormData();
    form.append('file', new Blob([req.file.buffer], { type: req.file.mimetype }), req.file.originalname || 'image-upload');
    const uploadResponse = await fetch(`${TRIPO_BASE}/files`, {
      method: 'POST',
      headers: tripoHeaders(),
      body: form,
      signal: AbortSignal.timeout(60000)
    });
    const uploaded = await readTripoResponse(uploadResponse);
    if (!uploaded.file_token) throw new Error('Tripo did not return an image file token.');

    const quality = req.body.quality === 'high' ? 'detailed' : 'standard';
    const taskResponse = await fetch(`${TRIPO_BASE}/generation/image-to-model`, {
      method: 'POST',
      headers: tripoHeaders(true),
      body: JSON.stringify({
        input: uploaded.file_token,
        model: 'v3.1-20260211',
        enable_image_autofix: true,
        texture: true,
        pbr: true,
        texture_quality: quality,
        geometry_quality: quality
      }),
      signal: AbortSignal.timeout(60000)
    });
    const task = await readTripoResponse(taskResponse);
    if (!task.task_id) throw new Error('Tripo did not return a generation task ID.');
    res.json({ taskId: task.task_id, status: 'queued', message: 'Your 3D model is being generated.' });
  } catch (error) {
    console.error('Tripo generation error:', error.message);
    res.status(502).json({ error: error.message || 'Could not start 3D generation.' });
  }
});

// Check generation progress. The API key remains on the server.
app.get('/api/tasks/:taskId', async (req, res) => {
  if (!process.env.TRIPO_API_KEY) return res.status(503).json({ error: '3D generation is not connected yet.' });
  const taskId = String(req.params.taskId || '');
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(taskId)) return res.status(400).json({ error: 'Invalid task ID.' });

  try {
    const response = await fetch(`${TRIPO_BASE}/tasks/${encodeURIComponent(taskId)}`, {
      headers: tripoHeaders(),
      signal: AbortSignal.timeout(30000)
    });
    const task = await readTripoResponse(response);
    res.json({
      taskId: task.task_id,
      status: task.status,
      progress: task.progress ?? 0,
      modelUrl: task.output?.model_url || null,
      message: task.status === 'success' ? 'Your 3D model is ready.' : 'Generating your 3D model…'
    });
  } catch (error) {
    console.error('Tripo task query error:', error.message);
    res.status(502).json({ error: error.message || 'Could not check generation status.' });
  }
});

app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || 'Upload failed.' });
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(__dirname, '../public');
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(distPath));
  app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
}

// Vercel imports this app as a serverless function; local development starts the listener.
if (process.env.VERCEL !== '1') {
  app.listen(port, () => console.log(`AI 3D Studio API listening on ${port}`));
}

export default app;
