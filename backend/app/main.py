from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from app.config import get_settings
from app.core.middleware import OriginCheckMiddleware
from app.core.rate_limit import limiter
from app.core.startup_checks import validate_production_settings
from app.database import SessionLocal
from app.routers import audit, auth, files, folders, permissions, users
from app.services import auth_service
from app.services.bootstrap import ensure_super_admin, init_database

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    validate_production_settings()
    init_database()
    db = SessionLocal()
    try:
        ensure_super_admin(db)
        auth_service.purge_expired_refresh_tokens(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Legal Document Cloud Storage",
    description="Secure cloud storage for legal documents with role-based access control",
    version="1.0.0",
    lifespan=lifespan,
    docs_url=None if settings.is_production else "/docs",
    redoc_url=None if settings.is_production else "/redoc",
    openapi_url=None if settings.is_production else "/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)
app.add_middleware(OriginCheckMiddleware)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

app.include_router(auth.router, prefix="/api")
app.include_router(users.router, prefix="/api")
app.include_router(folders.router, prefix="/api")
app.include_router(files.router, prefix="/api")
app.include_router(permissions.router, prefix="/api")
app.include_router(audit.router, prefix="/api")


@app.get("/api/health")
def health():
    return {"status": "ok"}
