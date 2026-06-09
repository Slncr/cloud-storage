from urllib.parse import urlparse

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse

from app.config import get_settings

settings = get_settings()

MUTATING_METHODS = {"POST", "PUT", "PATCH", "DELETE"}
SAFE_AUTH_PATHS = {"/api/auth/login", "/api/auth/refresh"}


def _normalize_origin(value: str) -> str:
    parsed = urlparse(value)
    if parsed.scheme and parsed.netloc:
        return f"{parsed.scheme}://{parsed.netloc}"
    return value.rstrip("/")


class OriginCheckMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if request.method in MUTATING_METHODS and request.url.path not in SAFE_AUTH_PATHS:
            origin = request.headers.get("origin")
            if origin:
                allowed = {_normalize_origin(o) for o in settings.cors_origins_list}
                if _normalize_origin(origin) not in allowed:
                    return JSONResponse(status_code=403, content={"detail": "Origin not allowed"})
        return await call_next(request)
