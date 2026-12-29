from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.config import get_settings
from app.database import engine
from app.routers import (
    auth,
    dashboard,
    documents,
    favourites,
    folders,
    notes,
    search,
    trash,
)

settings = get_settings()

app = FastAPI(
    title="MY NOTEBOOK API",
    description="MY NOTEBOOK – Your Personal Knowledge Space REST API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(folders.router)
app.include_router(documents.router)
app.include_router(notes.router)
app.include_router(search.router)
app.include_router(favourites.router)
app.include_router(trash.router)


@app.get("/", tags=["Health"])
def root():
    return {
        "app": settings.APP_NAME,
        "status": "running",
        "health": "/api/health",
        "docs": "/docs",
        "redoc": "/redoc",
    }


@app.get("/api/health", tags=["Health"])
def health_check():
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected", "app": settings.APP_NAME}
