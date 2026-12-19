# AI 3D Studio

A responsive React web app interface for turning ordinary images into 3D assets, with an interactive 360-degree preview and GLB export area.

## Included

- Responsive dark studio interface
- JPG, PNG, and WEBP upload validation (20 MB limit)
- Standard and high-detail quality selection UI
- Interactive GLB preview using Google's `model-viewer`
- Express API scaffold and health endpoint
- Server-side image upload validation

## Current limitation

**Real AI image-to-3D generation is not connected yet.** The API currently returns a clear setup message until a verified image-to-3D provider adapter is configured. A Tripo API key alone will not activate conversion yet. No image is sent to an external provider by the current endpoint.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173

## Environment

Set provider credentials only on the backend host after the provider integration has been implemented and tested. Never put API keys in frontend code or commit `.env`.

## Build

```bash
npm run build
npm start
```
