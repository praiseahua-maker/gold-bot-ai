from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="Gold Bot AI Learning API",
    version="0.1.0",
    description="Educational chart-study workspace API. No trading execution.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {
        "name": "Gold Bot AI Learning API",
        "status": "online",
        "purpose": "educational chart study",
    }


@app.get("/api/health")
def health():
    return {"ok": True, "version": app.version}
