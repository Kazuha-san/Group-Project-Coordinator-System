import os

from dotenv import load_dotenv
from fastapi import HTTPException

load_dotenv()


def _enabled(name: str) -> bool:
    return os.environ.get(name, "false").strip().lower() in {"1", "true", "yes"}


GITHUB_CONNECTOR_ENABLED = _enabled("GITHUB_CONNECTOR_ENABLED")
GOOGLE_DRIVE_ENABLED = _enabled("GOOGLE_DRIVE_ENABLED")


def require_feature(enabled: bool, feature_name: str) -> None:
    if not enabled:
        raise HTTPException(
            status_code=503,
            detail=f"{feature_name} is currently unavailable for this demo.",
        )
