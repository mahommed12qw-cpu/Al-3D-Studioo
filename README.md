# AI 3D Studio

A responsive React + Express app for converting a single JPG or PNG photo into a textured 3D model, previewing it in 360 degrees, and downloading the GLB output.

## Included

- Responsive dark studio interface
- JPG and PNG image upload (20 MB selected-file limit), compressed in the browser to fit Vercel's default request-size limit
- Standard and high-detail generation settings
- Server-side Tripo API integration (image upload, image-to-3D task creation, and task polling)
- Live progress feedback
- Interactive GLB preview using Google's `model-viewer`
- GLB download link

## Connect the 3D generation service

1. Create a Tripo API key in the official Tripo developer console.
2. Add it to the backend environment as `TRIPO_API_KEY`.
3. Never place the key in frontend code or commit it to GitHub.
4. The current integration uses Tripo API v3 and the image upload, image-to-model, and task query endpoints.

The integration has been added to the code, but it still needs a real API key and a live test. API usage may consume credits according to the provider's pricing.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173

## Deploy on Vercel

1. Import this GitHub repository into a new Vercel project.
2. Keep the project root at the repository root.
3. The repository includes a Vercel Express entry point and a frontend build command.
4. In Vercel Project Settings → Environment Variables, add `TRIPO_API_KEY` with your private Tripo key.
5. Redeploy after adding the environment variable.

The browser compresses the selected image before upload because Vercel Functions have a 4.5 MB default request-body limit. Do not put the API key in the browser or in GitHub.

## Environment

```env
PORT=3001
TRIPO_API_KEY=your_server_side_key
``

## Build

```bash
npm run build
npm start
```

## Important

Generated model URLs are provided by the 3D service and may expire. Download completed GLB files promptly and keep a backup.
