from __future__ import annotations

from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
import base64

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.ready = True
    yield
    app.state.ready = False


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Educational XAUUSD market dashboard and chart-image learning assistant. No broker execution.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


def sample_candles():
    # Clearly labelled demonstration data; not a live market feed.
    closes = [2632.0, 2635.5, 2631.8, 2638.2, 2641.0, 2639.4, 2644.8,
              2642.1, 2647.3, 2650.0, 2646.5, 2652.8, 2655.1, 2651.2,
              2657.6, 2660.4, 2658.0, 2663.2, 2661.5, 2666.0, 2664.3,
              2668.5, 2665.8, 2671.0, 2669.2, 2674.1, 2672.0, 2677.4,
              2675.6, 2680.0]
    result = []
    for i, close in enumerate(closes):
        previous = closes[i - 1] if i else close - 2
        result.append({
            "time": f"T-{len(closes)-i}",
            "open": round(previous, 2),
            "high": round(max(previous, close) + 1.8, 2),
            "low": round(min(previous, close) - 1.6, 2),
            "close": close,
        })
    return result


def sma(values: list[float], period: int) -> float:
    return round(sum(values[-period:]) / min(period, len(values)), 2)


def rsi(values: list[float], period: int = 14) -> float:
    changes = [values[i] - values[i - 1] for i in range(1, len(values))]
    recent = changes[-period:]
    gains = sum(max(change, 0) for change in recent) / max(1, len(recent))
    losses = sum(max(-change, 0) for change in recent) / max(1, len(recent))
    if losses == 0:
        return 100.0 if gains else 50.0
    return round(100 - (100 / (1 + gains / losses)), 1)


@app.get("/")
async def root():
    return {
        "application": settings.app_name,
        "version": "1.0.0",
        "status": "operational",
        "mode": "educational_demo",
        "broker_execution": False,
    }


@app.get("/health")
async def health():
    return {"status": "healthy", "ready": True}


@app.get("/api/v1/market/xauusd")
async def market_data():
    candles = sample_candles()
    closes = [item["close"] for item in candles]
    latest = closes[-1]
    change = round(latest - closes[-2], 2)
    return {
        "symbol": "XAUUSD",
        "feed": "DEMO DATA — NOT LIVE",
        "currency": "USD",
        "last": latest,
        "change": change,
        "change_percent": round(change / closes[-2] * 100, 3),
        "candles": candles,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/v1/analysis/xauusd")
async def analysis():
    candles = sample_candles()
    closes = [item["close"] for item in candles]
    return {
        "symbol": "XAUUSD",
        "feed": "DEMO DATA — NOT LIVE",
        "summary": "Indicator calculations for the fixed demonstration series.",
        "explanation": (
            f"SMA 5 is {sma(closes, 5):.2f}; SMA 14 is {sma(closes, 14):.2f}; "
            f"RSI 14 is {rsi(closes):.1f}. These calculations describe sample data only. "
            "They are not current market measurements, forecasts, or instructions."
        ),
        "indicators": {"sma_5": sma(closes, 5), "sma_14": sma(closes, 14), "rsi_14": rsi(closes)},
        "educational_note": "No live quote feed is connected.",
    }

@app.post("/api/v1/chart/inspect")
async def inspect_chart(file: UploadFile = File(...)):
    """Explain visible chart features for education; does not issue trading instructions."""
    if file.content_type not in {"image/png", "image/jpeg", "image/webp"}:
        raise HTTPException(status_code=415, detail="Upload a PNG, JPEG, or WebP chart image.")
    image_bytes = await file.read()
    if not image_bytes or len(image_bytes) > 5 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Image must be between 1 byte and 5 MB.")
    if not settings.ai_api_key:
        raise HTTPException(
            status_code=503,
            detail="Chart vision is not configured. Add AI_API_KEY to the server environment to enable screenshot explanations.",
        )
    try:
        from openai import AsyncOpenAI
        client = AsyncOpenAI(api_key=settings.ai_api_key.get_secret_value())
        encoded = base64.b64encode(image_bytes).decode("ascii")
        response = await client.responses.create(
            model="gpt-4.1-mini",
            input=[{
                "role": "user",
                "content": [
                    {
                        "type": "input_text",
                        "text": (
                            "You are an educational chart-reading assistant focused on XAUUSD. "
                            "Describe only what is visibly supported by this screenshot: instrument and timeframe "
                            "if readable, apparent trend/structure, visible support/resistance zones, candle behaviour, "
                            "and indicators only if their labels and values are legible. Clearly mark uncertainty and "
                            "missing information. Do not give buy/sell instructions, entry prices, stop-loss or "
                            "take-profit levels, position sizing, or predictions. Do not invent unreadable values. "
                            "Finish by stating that a screenshot is incomplete historical context and cannot establish "
                            "a reliable market outlook by itself."
                        ),
                    },
                    {
                        "type": "input_image",
                        "image_url": f"data:{file.content_type};base64,{encoded}",
                    },
                ],
            }],
        )
        return {
            "status": "completed",
            "mode": "educational_chart_explanation",
            "analysis": response.output_text,
            "note": "Visual observations can be incomplete or mistaken. This is not a trading signal or financial advice.",
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Chart analysis service failed. Check the server AI configuration and try again.") from exc


@app.post("/api/v1/chart/inspect-multiple")
async def inspect_multiple_charts(files: list[UploadFile] = File(...)):
    """Compare multiple chart screenshots for educational observations only."""
    if not 1 <= len(files) <= 4:
        raise HTTPException(status_code=400, detail="Upload between one and four chart images.")
    allowed = {"image/png", "image/jpeg", "image/webp"}
    content_parts = [{
        "type": "input_text",
        "text": (
            "Review all attached XAUUSD chart screenshots together as one educational chart-reading task. "
            "For each image, identify the visible instrument and timeframe only if legible. Compare visible "
            "trend and market structure across screenshots; describe visible support/resistance areas and "
            "indicators only when readable. Organise under: SCREENSHOT IDENTIFICATION, MULTI-TIMEFRAME "
            "STRUCTURE, VISIBLE LEVELS, INDICATOR OBSERVATIONS, AGREEMENTS AND CONFLICTS, LIMITATIONS. "
            "Clearly mark uncertainty. Never invent prices, timeframes, indicators, or data. Do not issue "
            "buy/sell/wait calls, entry prices, stop-loss or take-profit levels, position sizing, predictions, "
            "or personalised trading advice. State that screenshots are incomplete historical context."
        ),
    }]
    for upload in files:
        if upload.content_type not in allowed:
            raise HTTPException(status_code=415, detail="Use PNG, JPEG, or WebP chart images.")
        raw = await upload.read()
        if not raw or len(raw) > 5 * 1024 * 1024:
            raise HTTPException(status_code=413, detail="Each image must be between 1 byte and 5 MB.")
        encoded = base64.b64encode(raw).decode("ascii")
        content_parts.append({
            "type": "input_image",
            "image_url": f"data:{upload.content_type};base64,{encoded}",
        })
    if not settings.ai_api_key:
        raise HTTPException(status_code=503, detail="Chart vision is not configured. Add AI_API_KEY to the server environment.")
    try:
        from openai import AsyncOpenAI
        client = AsyncOpenAI(
            api_key=settings.ai_api_key.get_secret_value(),
            timeout=settings.request_timeout_seconds,
            max_retries=1,
        )
        response = await client.responses.create(
            model="gpt-4.1-mini",
            input=[{"role": "user", "content": content_parts}],
        )
        return {
            "status": "completed",
            "image_count": len(files),
            "mode": "educational_multi_chart_review",
            "analysis": response.output_text,
            "note": "Visual observations can be incomplete or mistaken. No trading instructions are provided.",
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Multi-chart analysis service failed. Check server AI configuration and try again.") from exc


@app.get("/api/v1/paper/account")
async def paper_account():
    return {
        "mode": "PAPER ONLY",
        "starting_balance": 10000.0,
        "cash_balance": 10000.0,
        "open_positions": [],
        "message": "No real funds or broker account are connected.",
    }


@app.get("/api/v1/meta")
async def metadata():
    return {
        "features": ["demo_market_data", "technical_indicators", "educational_analysis", "chart_image_explanations", "paper_account"],
        "live_market_data": False,
        "broker_connection": False,
        "order_execution": False,
        "chart_vision_configured": bool(settings.ai_api_key),
    }


@app.exception_handler(Exception)
async def internal_error_handler(request, exc):
    from fastapi.responses import JSONResponse
    return JSONResponse(
        status_code=500,
        content={"error": "Internal server error", "message": "An unexpected error occurred."},
    )


frontend = Path(__file__).resolve().parent.parent / "frontend"
if frontend.exists():
    app.mount("/app", StaticFiles(directory=frontend, html=True), name="frontend")
