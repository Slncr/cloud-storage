import logging

from app.config import get_settings

logger = logging.getLogger(__name__)

INSECURE_SECRET_KEYS = {
    "dev_secret_change_in_production",
    "change_me_generate_with_openssl_rand_hex_32",
}

INSECURE_DB_PASSWORDS = {
    "cloudstorage_secret",
    "postgres",
    "password",
}

INSECURE_ADMIN_PASSWORDS = {
    "Admin123!",
    "admin",
    "password",
}


def validate_production_settings() -> None:
    settings = get_settings()
    if settings.app_env != "production":
        return

    errors: list[str] = []

    if settings.secret_key in INSECURE_SECRET_KEYS or len(settings.secret_key) < 32:
        errors.append("SECRET_KEY must be a unique random string with at least 32 characters")

    if settings.postgres_password in INSECURE_DB_PASSWORDS:
        errors.append("POSTGRES_PASSWORD must be changed from the default value")

    if settings.superadmin_password in INSECURE_ADMIN_PASSWORDS:
        errors.append("SUPERADMIN_PASSWORD must be changed from the default value")

    if not settings.cookie_secure:
        errors.append("COOKIE_SECURE must be true in production (HTTPS required)")

    if errors:
        raise RuntimeError("Unsafe production configuration:\n- " + "\n- ".join(errors))

    logger.info("Production security checks passed")
