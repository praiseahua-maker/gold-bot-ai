# Gold Bot AI

A responsive XAUUSD educational market dashboard with technical-indicator explanations, a paper-account demonstration, and optional AI-assisted chart screenshot descriptions.

## Features

- FastAPI backend with health and metadata endpoints.
- Responsive dashboard at `/app/`.
- Multi-chart screenshot review at `/app/chart-analysis.html` (up to four images in one request).
- USD account-balance display context saved locally until changed; not used for trade sizing.
- Optional vision-based descriptions of visible chart structure and legible indicators.
- Demonstration XAUUSD candles, explicitly labelled as non-live data.
- SMA 5, SMA 14 and RSI 14 calculations over a clearly labelled demonstration series.
- Illustrative paper account with no real funds.
- API smoke tests and GitHub Actions workflow.

## Important limitations

The included market series is fictional demonstration data. It is not a live quote feed. The application does not connect to a broker or execute trades. The screenshot assistant provides educational visual observations only; it does not provide buy/sell instructions, entry prices, stop-loss or take-profit levels, personalised trading advice, or broker actions. The account-balance field is display context only. Image interpretation can be incomplete or incorrect. No accuracy or profit level is guaranteed.

## Run locally

Use Python 3.11 or newer.

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

On Windows, activate with `.venv\\Scripts\\activate`.

Open:

- Dashboard: http://127.0.0.1:8000/app/
- Chart inspector: http://127.0.0.1:8000/app/chart-analysis.html
- API docs: http://127.0.0.1:8000/docs
- Health: http://127.0.0.1:8000/health

## Enable screenshot explanations

The chart inspector uses Google's Gemini API. For the FastAPI deployment, set `GEMINI_API_KEY` in the backend server environment. For Cloudflare Pages, add `GEMINI_API_KEY` under **Workers & Pages → your Pages project → Settings → Variables and Secrets** as an encrypted secret, then redeploy. Both implementations default to `gemini-2.5-flash`; set `GEMINI_MODEL` as a server-side environment variable to change it. Never put the key in frontend JavaScript or commit it to GitHub.

Example for a local shell:

```bash
export GEMINI_API_KEY="your-gemini-key"
```

Then restart the backend. Without this key, chart screenshot analysis returns a clear configuration message. API usage may incur charges; check Google's current Gemini pricing before enabling it.

## Tests

From the `backend` directory:

```bash
pytest -q
```

## Live market data

Live XAUUSD and USD macro data are not connected yet. A licensed market-data provider and its credentials are required. Do not treat the demonstration series as current prices.
