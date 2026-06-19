import asyncio
import logging

from app.core.supabase import get_supabase_client

logger = logging.getLogger(__name__)


async def send_notification(
    user_id: str,
    type: str,
    title: str,
    message: str | None = None,
    project_id: str | None = None,
    link: str | None = None,
) -> None:
    """Create a notification without ever breaking the caller."""
    db = get_supabase_client()
    try:
        await db.table("notifications").insert(
            {
                "user_id": user_id,
                "project_id": project_id,
                "type": type,
                "title": title,
                "message": message,
                "link": link,
                "read": False,
            }
        ).execute()
    except Exception as exc:
        logger.warning("Failed to send notification to %s: %s", user_id, exc)


async def send_notification_to_team(
    project_id: str,
    exclude_user_id: str | None = None,
    type: str | None = None,
    title: str | None = None,
    message: str | None = None,
    link: str | None = None,
) -> None:
    """Send one notification to every project member, optionally excluding one user."""
    db = get_supabase_client()
    try:
        members = await (
            db.table("project_members")
            .select("user_id")
            .eq("project_id", project_id)
            .execute()
        )

        tasks = [
            send_notification(
                user_id=member["user_id"],
                type=type,
                title=title,
                message=message,
                project_id=project_id,
                link=link,
            )
            for member in (members.data or [])
            if member.get("user_id") and member.get("user_id") != exclude_user_id
        ]
        if tasks:
            await asyncio.gather(*tasks)
    except Exception as exc:
        logger.warning("Failed to send team notification for project %s: %s", project_id, exc)


async def send_notification_to_leader(
    project_id: str,
    type: str,
    title: str,
    message: str | None = None,
    link: str | None = None,
) -> None:
    """Send a notification to the project leader."""
    db = get_supabase_client()
    try:
        project = await (
            db.table("projects")
            .select("leader_id")
            .eq("id", project_id)
            .maybe_single()
            .execute()
        )
        leader_id = (project.data or {}).get("leader_id")
        if leader_id:
            await send_notification(
                user_id=leader_id,
                type=type,
                title=title,
                message=message,
                project_id=project_id,
                link=link,
            )
    except Exception as exc:
        logger.warning("Failed to send leader notification for project %s: %s", project_id, exc)

