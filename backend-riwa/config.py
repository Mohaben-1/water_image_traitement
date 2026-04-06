import os
from dataclasses import dataclass


def _to_bool(value, default=False):
    if value is None:
        return default
    return str(value).strip().lower() in {"1", "true", "yes", "on"}


def _to_float(value, default):
    try:
        return float(value) if value is not None else default
    except (TypeError, ValueError):
        return default


def _to_int(value, default):
    try:
        return int(value) if value is not None else default
    except (TypeError, ValueError):
        return default


@dataclass(frozen=True)
class Settings:
    GROQ_API_KEY: str | None
    MODEL_PATH: str
    UPLOADS_DIR: str
    TEST_IMAGES_DIR: str
    ALERT_THRESHOLD: float
    GROQ_MODEL: str
    GROQ_TEMPERATURE: float
    PREDICT_URL: str
    FLASK_HOST: str
    FLASK_PORT: int
    FLASK_DEBUG: bool


def load_settings():
    # Explicit environment lookup for secrets.
    api_key = os.getenv("GROQ_API_KEY")

    return Settings(
        GROQ_API_KEY=api_key,
        MODEL_PATH=os.getenv("MODEL_PATH", "model_crue_final1.keras"),
        UPLOADS_DIR=os.getenv("UPLOADS_DIR", "uploads"),
        TEST_IMAGES_DIR=os.getenv("TEST_IMAGES_DIR", "test_images"),
        ALERT_THRESHOLD=_to_float(os.getenv("ALERT_THRESHOLD"), 50.0),
        GROQ_MODEL=os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile"),
        GROQ_TEMPERATURE=_to_float(os.getenv("GROQ_TEMPERATURE"), 0.4),
        PREDICT_URL=os.getenv("PREDICT_URL", "http://127.0.0.1:5000/predict"),
        FLASK_HOST=os.getenv("FLASK_HOST", "0.0.0.0"),
        FLASK_PORT=_to_int(os.getenv("FLASK_PORT"), 5000),
        FLASK_DEBUG=_to_bool(os.getenv("FLASK_DEBUG"), True),
    )


settings = load_settings()
