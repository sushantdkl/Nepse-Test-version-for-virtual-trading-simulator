<div align="center">
	<h1>NEPSE Rocket</h1>
</div>

NEPSE Rocket is a multiplayer Nepal Stock Exchange virtual trading simulator. It keeps the original React + Node/Express + MongoDB monorepo shape, but the market experience is now focused on NEPSE symbols, NPR balances, Nepal market hours, competitions, leaderboard return percentage, charts, news, and educational prediction signals.

## Features

- NEPSE-focused dashboard, market table, stock detail pages, watchlist, portfolio, news, leaderboard, and competitions.
- Virtual NPR trading with configurable starting balance, defaulting to Rs. 1,000,000.
- Live-provider market-data architecture with cache, retry, timeout, and mock fallback.
- Configurable provider support for licensed MDP, public relay, or your own REST gateway.
- Nepal timezone market status with open, closed, pre-open, and unknown states.
- Trades are validated against available balance, owned shares, and market status.
- Leaderboard ranks by portfolio return percentage instead of raw account value.
- Educational prediction module with trend, volume, volatility, sector, and news-sentiment factors.

## Live Market Data

The backend integrates the free unofficial NEPSE API at `https://nepseapi.surajrimal.dev` and exposes it through local `/api/nepse/*` routes. React components call the backend only, never the external API directly.

This API is unofficial and intended for educational/non-commercial use only. It has no guaranteed uptime or accuracy, so the backend caches responses for 30 seconds and serves local fallback data when the live API is unavailable.

## Environment

Copy `.env.example` to the files below and fill in real values:

```bash
cp .env.example server/.env
cp app/.env.example app/.env
```

Important backend variables:

- `MONGO_URI`
- `JWT_SECRET`
- `NEPSE_REST_BASE_URL`
- `NEPSE_WS_URL`
- `NEPSE_CACHE_TTL_SECONDS`
- `NEPSE_POLL_INTERVAL_SECONDS`
- `ENABLE_MOCK_NEPSE_DATA`
- `ENABLE_PRACTICE_MODE`
- `STARTING_BALANCE_NPR`

## Running Locally

Install and run the backend:

```bash
cd server
npm install
npm run dev
```

Install and run the frontend:

```bash
cd app
npm install
npm run dev
```

Open the Vite URL shown in the terminal, usually `http://localhost:5173`.

Root monorepo helpers are also available:

```bash
npm install
npm run dev
npm run dev:backend
npm run dev:frontend
```

## API Highlights

- `GET /api/nepse/health`
- `GET /api/nepse/summary`
- `GET /api/nepse/live`
- `GET /api/nepse/price-volume`
- `GET /api/nepse/top-gainers`
- `GET /api/nepse/top-losers`
- `GET /api/nepse/companies`
- `GET /api/nepse/index`
- `GET /api/nepse/validate/:symbol`
- `GET /api/nepse/suggestions/:symbol`
- `GET /api/market/stocks`
- `GET /api/market/stocks/:symbol`
- `GET /api/market/history/:symbol`
- `GET /api/market/status`
- `GET /api/market/insights/:symbol`
- `POST /api/trades/buy`
- `POST /api/trades/sell`
- `GET /api/portfolio`
- `GET /api/leaderboard`
- `GET /api/competitions`
- `GET /api/news`

Legacy `/api/stocks/*` and `/api/user/*` routes remain available so existing auth and older UI calls do not break during migration.

## Real-Time Updates

The backend polls `/LiveMarket` every `NEPSE_POLL_INTERVAL_SECONDS` seconds, refreshes the shared cache, and emits Socket.IO events:

- `nepse-live-update`
- `nepse-api-status`

The dashboard, market table, and market status badge listen for these events and show the latest source state: live, cached, fallback, or API unavailable.

## Manual Setup

- Add a live financial news API to `NEWS_API_URL` if you want live news instead of the fallback module.
- Configure Cloudflare Turnstile values or adapt auth for your deployment flow.
- Seed real competitions in MongoDB if you want multiple scheduled leagues instead of the default paper-trading league.
