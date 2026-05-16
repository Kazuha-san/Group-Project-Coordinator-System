"""gmail.py — shared Gmail API helpers for backend notifications."""

from __future__ import annotations

import base64
import os
from email.mime.text import MIMEText

import httpx


async def _get_gmail_access_token() -> str:
    """Exchange the stored OAuth2 refresh token for a short-lived access token."""
    async with httpx.AsyncClient() as client:
        response = await client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "client_id": os.environ["GOOGLE_CLIENT_ID"],
                "client_secret": os.environ["GOOGLE_CLIENT_SECRET"],
                "refresh_token": os.environ["GOOGLE_REFRESH_TOKEN"],
                "grant_type": "refresh_token",
            },
        )

    if response.status_code != 200:
        raise RuntimeError(f"OAuth token refresh failed: {response.text}")

    return response.json()["access_token"]


def _build_raw_message(to_email: str, subject: str, body: str) -> str:
    message = MIMEText(body, "plain")
    message["To"] = to_email
    message["Subject"] = subject
    message["From"] = "me"
    return base64.urlsafe_b64encode(message.as_bytes()).decode()


async def _send_email(to_email: str, subject: str, body: str) -> None:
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
            print(f"[Gmail] Send failed ({response.status_code}): {response.text}")
        else:
            print(f"[Gmail] Email sent to {to_email}")

    except Exception as exc:
        print(f"[Gmail] Notification skipped — {exc}")


async def _send_gmail_notification(
    to_email: str,
    name: str,
    title: str,
    description: str,
    due_date: str,
    project_name: str,
) -> None:
    try:
        access_token = await _get_gmail_access_token()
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
        raw = _build_raw_message(to_email, subject, body)

        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                headers={"Authorization": f"Bearer {access_token}"},
                json={"raw": raw},
            )

        if response.status_code not in (200, 201):
            print(f"[Gmail] Send failed ({response.status_code}): {response.text}")
        else:
            print(f"[Gmail] Email sent to {to_email} for task '{title}'")

    except Exception as exc:
        print(f"[Gmail] Notification skipped — {exc}")