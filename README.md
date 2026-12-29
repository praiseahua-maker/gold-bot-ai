# Gold Bot AI

A responsive XAUUSD educational market dashboard with transparent technical indicators and a paper-account demonstration.

## Current scope

- FastAPI backend with health and metadata endpoints.
- Responsive mobile-friendly dashboard at `/app/`.
- Demonstration XAUUSD candles, clearly labelled as non-live data.
- SMA 5, SMA 14 and RSI 14 calculations.
- Rule-based explanation of indicator context.
- Illustrative paper account with no real funds.
- Automated API smoke tests.

## Important limitations

This repository does **not** connect to a broker, fetch live quotes, execute orders, or provide personalized investment recommendations. Demonstration prices are fictional sample data and must not be used to make financial decisions. No trading system can guarantee accuracy or profits.

## Run locally

Use Python 3.11 or newer.

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Open:

- Dashboard: http://127.0.0.1:8000/app/
- API documentation: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/health

On Windows, activate the environment with `.venv\\Scripts\\activate`.

## Run tests

From the `backend` directory:

```bash
pytest -q
```

## Configuration

Optional environment settings are defined in `backend/config.py`. Do not commit API keys, passwords, broker credentials, or other secrets.
