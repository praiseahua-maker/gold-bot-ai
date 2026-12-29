from fastapi.testclient import TestClient
from main import app
from config import settings

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_demo_market_data_is_labelled():
    data = client.get("/api/v1/market/xauusd").json()
    assert data["symbol"] == "XAUUSD"
    assert "NOT LIVE" in data["feed"]
    assert len(data["candles"]) >= 14


def test_analysis_has_indicators():
    data = client.get("/api/v1/analysis/xauusd").json()
    assert data["classification"] in {"Bullish momentum", "Bearish momentum", "Mixed / neutral"}
    assert set(data["indicators"]) == {"sma_5", "sma_14", "rsi_14"}


def test_paper_account_has_no_broker():
    data = client.get("/api/v1/paper/account").json()
    assert data["mode"] == "PAPER ONLY"
    assert data["cash_balance"] == 10000.0


def test_chart_upload_rejects_non_image():
    response = client.post(
        "/api/v1/chart/inspect",
        files={"file": ("notes.txt", b"not an image", "text/plain")},
    )
    assert response.status_code == 415


def test_chart_upload_requires_ai_configuration():
    if settings.ai_api_key:
        return
    response = client.post(
        "/api/v1/chart/inspect",
        files={"file": ("chart.png", b"fake png bytes", "image/png")},
    )
    assert response.status_code == 503
