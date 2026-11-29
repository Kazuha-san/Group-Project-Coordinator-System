"""gmail.py — shared Gmail API helpers for backend notifications."""

from __future__ import annotations

import base64
import logging
import os
from email.mime.text import MIMEText

import httpx

logger = logging.getLogger(__name__)


def gmail_notifications_enabled() -> bool:
    return os.environ.get("GMAIL_NOTIFICATIONS_ENABLED", "true").strip().lower() in {
        "1",
        "true",
        "yes",
        "on",
    }


def _required_env(*names: str) -> str:
    for name in names:
        value = os.environ.get(name)
        if value:
            return value
    raise KeyError("Missing required environment variable: " + " or ".join(names))


async def _get_gmail_access_token() -> str:
    """Exchange the stored OAuth2 refresh token for a short-lived access token."""
    async with httpx.AsyncClient() as client:
        response = await client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "client_id": _required_env("GMAIL_CLIENT_ID", "GOOGLE_CLIENT_ID"),
                "client_secret": _required_env("GMAIL_CLIENT_SECRET", "GOOGLE_CLIENT_SECRET"),
                "refresh_token": _required_env("GMAIL_REFRESH_TOKEN", "GOOGLE_REFRESH_TOKEN"),
                "grant_type": "refresh_token",
            },
        )

    if response.status_code != 200:
        logger.warning("OAuth token refresh failed: %s", response.text)
        raise RuntimeError(f"OAuth token refresh failed: {response.text}")

    return response.json()["access_token"]


def _build_raw_message(to_email: str, subject: str, body: str) -> str:
    message = MIMEText(body, "plain")
    message["To"] = to_email
    message["Subject"] = subject
    message["From"] = "me"
    return base64.urlsafe_b64encode(message.as_bytes()).decode()


async def _send_email(to_email: str, subject: str, body: str) -> None:
    if not gmail_notifications_enabled():
        logger.info("Gmail notifications disabled by configuration; email skipped.")
        return

    if not (os.environ.get("GMAIL_CLIENT_ID") or os.environ.get("GOOGLE_CLIENT_ID")) or \
       not (os.environ.get("GMAIL_CLIENT_SECRET") or os.environ.get("GOOGLE_CLIENT_SECRET")) or \
       not (os.environ.get("GMAIL_REFRESH_TOKEN") or os.environ.get("GOOGLE_REFRESH_TOKEN")):
        logger.warning("Gmail notifications skipped: missing required environment variables.")
        return

    try:
        access_token = await _get_gmail_access_token()
        raw = _build_raw_message(to_email, subject, body)

        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                headers={"Authorization": f"Bearer {access_token}"},
                json={"raw": raw},
            )

        if response.status_code not in (200, 201):
            logger.warning("Gmail send failed: status=%s", response.status_code)
        else:
            logger.info("Gmail: message sent")

    except Exception as exc:
        logger.warning("Gmail notification skipped: %s", exc)


async def _send_gmail_notification(
    to_email: str,
    name: str,
    title: str,
    description: str,
    due_date: str,
    project_name: str,
) -> None:
    subject = f"[{project_name}] New Task Assigned: {title}"
    body = (
        f"Hi {name},\n\n"
        f"You have been assigned a new task:\n\n"
        f"Task:        {title}\n"
        f"Description: {description or 'N/A'}\n"
        f"Due Date:    {due_date}\n\n"
        f"Log in to the dashboard to view and update your task.\n\n"
        f"— Project Team"
    )

    # Delegate actual send to the shared helper to avoid duplicating token
    # exchange and HTTP send logic.
    try:
        await _send_email(to_email, subject, body)
    except Exception as exc:
        logger.warning("Gmail notification skipped: %s", exc)


async def _send_account_created_email(to_email: str, name: str) -> None:
    subject = "Your Nexus account has been created"
    body = (
        f"Hi {name},\n\n"
        f"Your Nexus account has been created successfully.\n\n"
        f"You can log in any time to start managing your projects.\n\n"
        f"— Nexus Team"
    )
    try:
        await _send_email(to_email, subject, body)
    except Exception as exc:
        logger.warning("Account-created email skipped: %s", exc)


async def _send_account_deleted_email(to_email: str, name: str) -> None:
    subject = "Your Nexus account has been deleted"
    body = (
        f"Hi {name},\n\n"
        f"This confirms your Nexus account has been deleted and your data "
        f"has been removed.\n\n"
        f"If you didn't request this, please contact support immediately.\n\n"
        f"— Nexus Team"
    )
    try:
        await _send_email(to_email, subject, body)
    except Exception as exc:
        logger.warning("Account-deleted email skipped: %s", exc)
