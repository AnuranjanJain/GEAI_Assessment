# Deployment Guide

## Live Vercel

Production deployment:

[https://groweasy-ai-import-studio.vercel.app](https://groweasy-ai-import-studio.vercel.app)

The Vercel deployment serves:

- Static frontend from `dist/`.
- Serverless API routes from `api/`.

Verified production endpoints:

```text
https://groweasy-ai-import-studio.vercel.app
https://groweasy-ai-import-studio.vercel.app/api/health
https://groweasy-ai-import-studio.vercel.app/api/import
```

## Render

This project also includes `render.yaml` for a Docker-based full-stack deployment.

Render health check path:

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

Clone/deploy link:

[Deploy frontend on Vercel](https://vercel.com/new/clone?repository-url=https://github.com/AnuranjanJain/GEAI_Assessment)

Important note: the repo includes Vercel serverless routes under `api/` for production Vercel deployment. It also keeps the Express server for Docker, Render, and local full-stack development.

## Production Build

```bash
npm install
npm run build
npm run server
```

The Express server serves:

- Static frontend from `dist/`.
- API routes under `/api`.
