from unittest.mock import AsyncMock, MagicMock

import pytest
from fastapi import HTTPException

from app.core.features import require_feature
from app.core import gmail
from app.api.routes.agents import _get_latest_github_snapshot


def test_disabled_demo_feature_returns_service_unavailable():
    with pytest.raises(HTTPException) as error:
        require_feature(False, "GitHub integration")

    assert error.value.status_code == 503
    assert "unavailable for this demo" in error.value.detail


@pytest.mark.asyncio
async def test_gmail_notifications_can_be_disabled_with_credentials_present(monkeypatch):
    monkeypatch.setenv("GMAIL_NOTIFICATIONS_ENABLED", "false")
    monkeypatch.setenv("GMAIL_CLIENT_ID", "configured")
    monkeypatch.setenv("GMAIL_CLIENT_SECRET", "configured")
    monkeypatch.setenv("GMAIL_REFRESH_TOKEN", "configured")
    token_requested = False

    async def get_access_token():
        nonlocal token_requested
        token_requested = True
        return "test-token"

    monkeypatch.setattr(gmail, "_get_gmail_access_token", get_access_token)

    await gmail._send_email("demo@example.test", "Test", "Test message")

    assert not token_requested


@pytest.mark.asyncio
async def test_missing_github_snapshot_returns_empty_context():
    query = MagicMock()
    for method in ("select", "eq", "order", "limit", "maybe_single"):
        getattr(query, method).return_value = query
    query.execute = AsyncMock(return_value=None)
    db = MagicMock()
    db.table.return_value = query

    assert await _get_latest_github_snapshot("project-id", db) == {}
