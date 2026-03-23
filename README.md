# Trading 212 Portfolio Manager

Local portfolio dashboard and rebalance planner for a Trading 212 account.

## What this gives you

- Pulls account summary, open positions, and open orders from the official Trading 212 Public API
- Shows a browser dashboard for account value, holdings, and unrealized P&L
- Compares your live positions with your target allocation file and suggests buy or trim amounts
- Uses only built-in Node.js modules, so there is nothing to install beyond Node 20+

## Trading 212 API notes

According to Trading 212's official API docs, the public API is currently in beta, available for `Invest` and `Stocks ISA` accounts, and exposes separate `demo` and `live` environments:

- Demo: `https://demo.trading212.com/api/v0`
- Live: `https://live.trading212.com/api/v0`

Authentication uses HTTP Basic Auth with your API key as the username and your API secret as the password.

## Setup

1. Copy the environment template:

```bash
cp .env.example .env
```

2. Add your Trading 212 API credentials to `.env`.

3. Optionally copy the sample target allocation file:

```bash
cp portfolio-targets.example.json portfolio-targets.json
```

4. Start the app:

```bash
npm start
```

5. Open `http://localhost:3000`

## Configuration

### `.env`

```env
TRADING212_ENV=demo
TRADING212_API_KEY=your_api_key
TRADING212_API_SECRET=your_api_secret
HOST=127.0.0.1
PORT=3000
```

### `portfolio-targets.json`

```json
{
  "cashTargetPct": 5,
  "holdings": [
    { "ticker": "VUAG_GB_EQ", "name": "Vanguard S&P 500 UCITS ETF", "targetPct": 45 },
    { "ticker": "VWRP_GB_EQ", "name": "Vanguard FTSE All-World UCITS ETF", "targetPct": 35 },
    { "ticker": "EIMI_GB_EQ", "name": "iShares Core MSCI EM IMI UCITS ETF", "targetPct": 15 }
  ]
}
```

`cashTargetPct` plus all holding `targetPct` values should usually add up to `100`.

## API routes in this app

- `GET /api/health`
- `GET /api/dashboard`
- `POST /api/targets/preview`

## Next good upgrades

- Persist daily snapshots to SQLite or Postgres for portfolio history
- Add dividend and transaction history views
- Add a dry-run order ticket builder before any real trading automation
- Add alerts for drift, concentration, or excess idle cash
