# Hostlytics

Hostlytics is a comprehensive tool to track, compare, and predict domain and hosting prices.

## Project Structure

- `extension/` - Chrome Extension (Manifest V3) codebase.
- `backend/` - Node.js + Express + MongoDB backend.
- `dashboard/` - Next.js Web Dashboard.

## Setup Instructions

### 1. Backend Setup

1. Navigate to `backend/`.
2. Run `npm install` to install dependencies.
3. Configure `.env` file (set `USE_DUMMY_DATA=true` for development).
4. Run `npm start` (or `npm run dev` for nodemon).
5. Server will start on http://localhost:5000.

### 2. Chrome Extension Setup

1. Open Chrome and navigate to `chrome://extensions/`.
2. Enable "Developer mode" (top right).
3. Click "Load unpacked".
4. Select the `hostlytics/extension` folder.
5. Pin the Hostlytics icon.
6. Visit a supported site (e.g., Hostinger, GoDaddy) and click the extension.

### 3. Dashboard Setup

1. Navigate to `dashboard/`.
2. Run `npm install`.
3. Run `npm run dev`.
4. Open http://localhost:3000 to view the dashboard.

## Development Mode vs Production

- **Development:** Set `USE_DUMMY_DATA=true` in `backend/.env`. The backend will serve static JSON data, and the Extension will show a "DEMO DATA" badge.
- **Production:** Set `USE_DUMMY_DATA=false`. Requires a running MongoDB instance. Data will be scraped from real visits and stored.

## Production Readiness Checklist

- [ ] Set up a production MongoDB Cluster (Atlas).
- [ ] Deploy Backend to a cloud provider (Heroku, AWS, Railway).
- [ ] Deploy Dashboard to Vercel.
- [ ] Update Extension `API_URL` in `background.js` to point to production API.
- [ ] Generate real icons (16, 48, 128px) and update `manifest.json`.
- [ ] Submit Extension to Chrome Web Store.
- [ ] Implement Cron Job for daily scraping (currently relying on Extension visits).
- [ ] Add Authentication to Dashboard (optional).

## Supported Providers (mvp)

- Hostinger
- GoDaddy
- Namecheap
- Bluehost
