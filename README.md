# Gold Bot AI — Learning Workspace

A beginner-friendly, educational XAUUSD chart-study workspace. This fresh-start branch intentionally contains no broker connection, order placement, trading signals, account sizing, stop-loss or take-profit instructions.

## Run locally

1. Create and activate a virtual environment.
2. Install dependencies: `pip install -r backend/requirements.txt`
3. Start the API: `uvicorn main:app --app-dir backend --reload`
4. Open `frontend/index.html` in a browser.

The frontend is a static learning journal. The backend exposes a health endpoint for the next development stages.

## Project structure

- `backend/main.py` — FastAPI service
- `backend/requirements.txt` — Python dependencies
- `backend/test_api.py` — API smoke tests
- `frontend/index.html` — responsive chart-study journal

This tool is for education only, not financial advice or a trading service.
