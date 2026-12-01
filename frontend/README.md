# CineMatch Frontend (React 19 + Vite)

Frontend Single Page Application for **CineMatch**, served in production by the unified Flask + Gunicorn backend at:
- **Live URL:** [https://cinematch-backend-7vwz.onrender.com/](https://cinematch-backend-7vwz.onrender.com/)

## Local Development

```bash
npm install
npm run dev
```

Vite proxies `/api/*` requests to `http://127.0.0.1:5000` (configured in `vite.config.js`).

## Production Build

```bash
npm run build
npm run lint
```
