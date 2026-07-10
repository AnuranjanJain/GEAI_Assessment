# Deployment Guide

## Recommended: Render

This project includes `render.yaml` for a Docker-based full-stack deployment.

Why Render is recommended:

- The app has an Express backend.
- The backend serves the production frontend from `dist/`.
- Multipart CSV upload works naturally in the Node server.

Render health check:

```text
/api/health
```

## Docker

Build:

```bash
docker build -t groweasy-ai-import-studio .
```

Run:

```bash
docker run --rm -p 3001:3001 groweasy-ai-import-studio
```

Open:

```text
http://127.0.0.1:3001
```

## Vercel

Vercel frontend deploy link:

[Deploy frontend on Vercel](https://vercel.com/new/clone?repository-url=https://github.com/AnuranjanJain/GEAI_Assessment)

Important note: the current project is full-stack with an Express API. A simple Vercel frontend deployment is useful for UI preview, but the complete app needs the backend API too. For a complete one-service deployment, use Docker on Render or Railway.

## Production Build

```bash
npm install
npm run build
npm run server
```

The Express server serves:

- Static frontend from `dist/`.
- API routes under `/api`.

