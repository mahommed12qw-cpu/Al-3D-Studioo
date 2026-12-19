import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@google/model-viewer';
import './style.css';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Keep the upload below Vercel's default 4.5 MB request limit.
async function prepareUploadImage(file) {
  const bitmap = await createImageBitmap(file);
  let scale = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height));
  let quality = 0.88;

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob) throw new Error('Could not prepare this image. Please choose another photo.');
    if (blob.size <= 4 * 1024 * 1024) {
      bitmap.close?.();
      return new File([blob], 'ai-3d-source.jpg', { type: 'image/jpeg' });
    }
    if (quality > 0.68) quality -= 0.08;
    else scale *= 0.82;
  }
  bitmap.close?.();
  throw new Error('This image is too large to prepare. Please choose a smaller photo.');
}

function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [quality, setQuality] = useState('standard');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [progress, setProgress] = useState(0);
  const [modelUrl, setModelUrl] = useState('');

  function chooseFile(event) {
    const next = event.target.files?.[0];
    if (!next) return;
    if (!['image/jpeg', 'image/png'].includes(next.type)) {
      setMessage('Please choose a JPG or PNG image.');
      return;
    }
    if (next.size > 20 * 1024 * 1024) {
      setMessage('Image size must be 20 MB or less.');
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(next);
    setPreview(URL.createObjectURL(next));
    setModelUrl('');
    setProgress(0);
    setMessage('');
    setStatus('idle');
  }

  async function generate() {
    if (!file || status === 'working') return;
    setStatus('working');
    setProgress(2);
    setMessage('Uploading image securely…');
    try {
      const body = new FormData();
      setMessage('Preparing image for secure upload…');
      const uploadImage = await prepareUploadImage(file);
      body.append('image', uploadImage);
      body.append('quality', quality);
      const response = await fetch('/api/generate-3d', { method: 'POST', body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not start generation.');
      if (!data.taskId) throw new Error('The generation service did not return a task ID.');

      setMessage('Image uploaded. Building your 3D model…');
      let completed = false;
      for (let attempt = 0; attempt < 90; attempt += 1) {
        await sleep(2000);
        const taskResponse = await fetch(`/api/tasks/${encodeURIComponent(data.taskId)}`);
        const task = await taskResponse.json();
        if (!taskResponse.ok) throw new Error(task.error || 'Could not check generation progress.');
        setProgress(Math.max(5, Math.min(99, Number(task.progress) || Math.min(95, 8 + attempt))));
        if (task.status === 'success' && task.modelUrl) {
          setModelUrl(task.modelUrl);
          setProgress(100);
          setMessage('Your 3D model is ready. Rotate and zoom to inspect it.');
          setStatus('done');
          completed = true;
          break;
        }
        if (['failed', 'cancelled', 'banned', 'expired'].includes(task.status)) {
          throw new Error('The 3D generation task did not complete. Please try another clear image.');
        }
        setMessage(task.message || 'Generating your 3D model…');
      }
      if (!completed) throw new Error('Generation is taking longer than expected. Please try again later.');
    } catch (error) {
      setMessage(error.message || 'Something went wrong.');
      setStatus('error');
    }
  }

  return <main className="shell">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark">✦</span> AI 3D <b>STUDIO</b></a>
      <span className="top-pill"><i /> IMAGE TO 3D</span>
    </header>
    <section className="hero">
      <div className="eyebrow">CREATE BEYOND THE IMAGE</div>
      <h1>Turn any photo into a<br/><em>3D experience.</em></h1>
      <p>Upload an image, generate a 3D model, rotate it in your browser, and export it.</p>
    </section>
    <section className="workspace">
      <div className="panel upload-panel">
        <div className="panel-head"><span>01 / SOURCE IMAGE</span><span className="muted">JPG · PNG</span></div>
        <label className="dropzone" htmlFor="image-input">
          {preview ? <img className="source-preview" src={preview} alt="Selected source" /> : <div className="upload-empty"><div className="upload-icon">↥</div><strong>Drop your image here</strong><span>or tap to browse your device</span><small>Maximum file size: 20 MB</small></div>}
        </label>
        <input id="image-input" type="file" accept="image/jpeg,image/png" onChange={chooseFile} hidden />
        {file && <div className="file-row"><span>▧ {file.name}</span><button className="text-button" onClick={() => { if (preview) URL.revokeObjectURL(preview); setFile(null); setPreview(''); setModelUrl(''); setProgress(0); setStatus('idle'); setMessage(''); }}>Remove</button></div>}
        <div className="quality-label">GENERATION QUALITY</div>
        <div className="quality-options">
          <button className={quality === 'standard' ? 'quality active' : 'quality'} onClick={() => setQuality('standard')}><b>Standard</b><small>Balanced quality and speed</small></button>
          <button className={quality === 'high' ? 'quality active' : 'quality'} onClick={() => setQuality('high')}><b>High detail</b><small>More geometry and texture detail</small></button>
        </div>
        <a className="free-demo-link" href="https://huggingface.co/spaces/mfurkanyener/hunyuan3d-demo" target="_blank" rel="noreferrer">✦ Try the free Hunyuan3D demo</a>
        <p className="free-demo-note">Free community demo · Opens separately · Daily GPU limits may apply</p>
        <button className="generate" disabled={!file || status === 'working'} onClick={generate}>{status === 'working' ? 'Generating…' : 'Generate with Tripo (credits required)'}</button>
        {status === 'working' && <div className="progress-track"><span style={{ width: progress + '%' }} /></div>}
        {message && <p className={status === 'error' ? 'message error' : 'message'}>{message}</p>}
      </div>
      <div className="panel viewer-panel">
        <div className="panel-head"><span>02 / 3D PREVIEW</span><span className="muted">INTERACTIVE VIEW</span></div>
        <div className="viewer">
          {modelUrl ? <model-viewer src={modelUrl} camera-controls auto-rotate shadow-intensity="1" ar alt="Generated 3D model"></model-viewer> : <div className="viewer-empty"><div className="wire-cube"><span>◇</span></div><strong>Your 3D model will appear here</strong><span>Rotate · Zoom · Inspect</span></div>}
        </div>
        <div className="viewer-footer"><span>360° INTERACTIVE VIEW</span>{modelUrl && <a className="download" href={modelUrl} download="ai-3d-model.glb">↓ Download GLB</a>}</div>
      </div>
    </section>
    <footer><span>AI 3D STUDIO</span><span>From pixels to dimensions.</span></footer>
  </main>;
}

createRoot(document.getElementById('root')).render(<App />);
