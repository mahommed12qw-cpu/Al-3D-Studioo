import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@google/model-viewer';
import './style.css';

function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [quality, setQuality] = useState('standard');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [modelUrl, setModelUrl] = useState('');

  function chooseFile(event) {
    const next = event.target.files?.[0];
    if (!next) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(next.type)) {
      setMessage('Please choose a JPG, PNG, or WEBP image.');
      return;
    }
    if (next.size > 20 * 1024 * 1024) {
      setMessage('Image size must be 20 MB or less.');
      return;
    }
    setFile(next);
    setPreview(URL.createObjectURL(next));
    setModelUrl('');
    setMessage('');
    setStatus('idle');
  }

  async function generate() {
    if (!file) return;
    setStatus('working');
    setMessage('Preparing your image…');
    try {
      const body = new FormData();
      body.append('image', file);
      body.append('quality', quality);
      const response = await fetch('/api/generate-3d', { method: 'POST', body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Generation service is not ready.');
      if (data.modelUrl) setModelUrl(data.modelUrl);
      setMessage(data.message || 'Request submitted.');
      setStatus('done');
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
        <div className="panel-head"><span>01 / SOURCE IMAGE</span><span className="muted">JPG · PNG · WEBP</span></div>
        <label className="dropzone" htmlFor="image-input">
          {preview ? <img className="source-preview" src={preview} alt="Selected source" /> : <div className="upload-empty"><div className="upload-icon">↥</div><strong>Drop your image here</strong><span>or tap to browse your device</span><small>Maximum file size: 20 MB</small></div>}
        </label>
        <input id="image-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseFile} hidden />
        {file && <div className="file-row"><span>▧ {file.name}</span><button className="text-button" onClick={() => { setFile(null); setPreview(''); setModelUrl(''); }}>Remove</button></div>}
        <div className="quality-label">GENERATION QUALITY</div>
        <div className="quality-options">
          <button className={quality === 'standard' ? 'quality active' : 'quality'} onClick={() => setQuality('standard')}><b>Standard</b><small>Faster generation</small></button>
          <button className={quality === 'high' ? 'quality active' : 'quality'} onClick={() => setQuality('high')}><b>High detail</b><small>More geometry detail</small></button>
        </div>
        <button className="generate" disabled={!file || status === 'working'} onClick={generate}>{status === 'working' ? 'Preparing…' : '✦  Generate 3D model'}</button>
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