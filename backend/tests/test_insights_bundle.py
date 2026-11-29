import asyncio
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import pytest

from app.core import insights_bundle


class SnapshotQuery:
    def __init__(self, rows):
        self.rows = rows
        self.columns = []
        self.filters = []
        self.single = False

    def select(self, columns):
        self.columns = [column.strip() for column in columns.split(",")]
        return self

    def eq(self, column, value):
        self.filters.append(("eq", column, value))
        return self

    def maybe_single(self):
        self.single = True
        return self

    async def execute(self):
        rows = list(self.rows)
        for _, column, value in self.filters:
            rows = [row for row in rows if row.get(column) == value]
        selected = [{column: row.get(column) for column in self.columns} for row in rows]
        return SimpleNamespace(data=(selected[0] if selected else None) if self.single else selected)


class SnapshotDatabase:
    def __init__(self):
        self.rows = {
            "tasks": [
                {
                    "id": "t1",
                    "project_id": "p1",
                    "status": "in_progress",
                    "assigned_to": "u1",
                    "due_date": "2026-02-01",
                    "priority": "high",
                    "description": "Original description",
                }
            ],
            "conflicts": [
                {"project_id": "p1", "id": "c1", "status": "open", "severity": "serious"}
            ],
            "projects": [{
                "id": "p1",
                "name": "Project",
                "description": "Project scope",
                "deadline": "2026-03-01",
                "project_type": "software",
            }],
            "project_members": [{
                "project_id": "p1",
                "user_id": "u1",
                "role": "member",
                "can_review": False,
            }],
        }

    def table(self, name):
        return SnapshotQuery(self.rows.get(name, []))


@pytest.mark.asyncio
async def test_structure_signature_ignores_task_text_but_tracks_status_changes():
    db = SnapshotDatabase()

    with patch.object(insights_bundle, "_get_db", new=AsyncMock(return_value=db)):
        original = await insights_bundle.get_project_structure_signature("p1")
        db.rows["tasks"][0]["description"] = "Edited description"
        after_text_edit = await insights_bundle.get_project_structure_signature("p1")
        db.rows["tasks"][0]["status"] = "done"
        after_status_change = await insights_bundle.get_project_structure_signature("p1")

    assert after_text_edit == original
    assert after_status_change != original


@pytest.mark.asyncio
def make_cached_bundle(generated_at):
    return {
        "source_signature": "same",
        "generated_at": generated_at.isoformat(),
        "health": {"ai_summary": "Project is on track."},
        "timeline": {"timeline_analysis": {}},
        "summary": {"summary": "Project summary."},
        "bottleneck": {"bottlenecks": []},
        "leader_next_step": "Review the upcoming deliverable.",
    }


@pytest.mark.asyncio
async def test_revalidation_reuses_fresh_complete_bundle_when_structure_is_unchanged():
    cached = make_cached_bundle(datetime.now(timezone.utc))
    build = AsyncMock()

    with (
        patch.object(insights_bundle, "get_project_structure_signature", new=AsyncMock(return_value="same")),
        patch.object(insights_bundle, "get_cached_bundle", new=AsyncMock(return_value=cached)),
        patch.object(insights_bundle, "build_and_store_bundle", new=build),
    ):
        result = await insights_bundle.get_or_build_bundle("p1", force=True)

    assert result is cached
    build.assert_not_awaited()


@pytest.mark.asyncio
async def test_stale_bundle_is_rebuilt():
    cached = make_cached_bundle(datetime.now(timezone.utc) - timedelta(hours=25))
    build = AsyncMock()

    with (
        patch.object(insights_bundle, "get_project_structure_signature", new=AsyncMock(return_value="same")),
        patch.object(insights_bundle, "get_cached_bundle", new=AsyncMock(return_value=cached)),
        patch.object(insights_bundle, "build_and_store_bundle", new=build),
    ):
        await insights_bundle.get_or_build_bundle("p1")

    build.assert_awaited_once_with("p1", notify=False, source_signature="same")


@pytest.mark.asyncio
async def test_failed_bundle_is_rebuilt_after_retry_delay():
    cached = make_cached_bundle(datetime.now(timezone.utc) - timedelta(minutes=31))
    cached["health"] = {"status": "unavailable", "error": "Provider unavailable"}
    build = AsyncMock()

    with (
        patch.object(insights_bundle, "get_project_structure_signature", new=AsyncMock(return_value="same")),
        patch.object(insights_bundle, "get_cached_bundle", new=AsyncMock(return_value=cached)),
        patch.object(insights_bundle, "build_and_store_bundle", new=build),
    ):
        await insights_bundle.get_or_build_bundle("p1")

    build.assert_awaited_once_with("p1", notify=False, source_signature="same")


@pytest.mark.asyncio
async def test_incomplete_bundle_is_rebuilt_after_retry_delay():
    cached = make_cached_bundle(datetime.now(timezone.utc) - timedelta(minutes=31))
    cached["leader_next_step"] = ""
    build = AsyncMock()

    with (
        patch.object(insights_bundle, "get_project_structure_signature", new=AsyncMock(return_value="same")),
        patch.object(insights_bundle, "get_cached_bundle", new=AsyncMock(return_value=cached)),
        patch.object(insights_bundle, "build_and_store_bundle", new=build),
    ):
        await insights_bundle.get_or_build_bundle("p1")

    build.assert_awaited_once_with("p1", notify=False, source_signature="same")


@pytest.mark.asyncio
async def test_recent_failed_bundle_is_reused_during_retry_delay():
    cached = make_cached_bundle(datetime.now(timezone.utc) - timedelta(minutes=5))
    cached["health"] = {"status": "unavailable", "error": "Provider unavailable"}
    build = AsyncMock()

    with (
        patch.object(insights_bundle, "get_project_structure_signature", new=AsyncMock(return_value="same")),
        patch.object(insights_bundle, "get_cached_bundle", new=AsyncMock(return_value=cached)),
        patch.object(insights_bundle, "build_and_store_bundle", new=build),
    ):
        result = await insights_bundle.get_or_build_bundle("p1")

    assert result is cached
    build.assert_not_awaited()


class BundleStoreQuery:
    def __init__(self):
        self.saved = None

    def upsert(self, payload, on_conflict):
        assert on_conflict == "id"
        self.saved = payload
        return self

    async def execute(self):
        return SimpleNamespace(data=[self.saved])


class BundleStore:
    def __init__(self):
        self.query = BundleStoreQuery()

    def table(self, name):
        assert name == "ai_outputs"
        return self.query


@pytest.mark.asyncio
async def test_bundle_features_run_one_at_a_time():
    order = []
    active = 0
    max_active = 0

    def feature(name, result):
        async def run(*_args, **_kwargs):
            nonlocal active, max_active
            order.append(name)
            active += 1
            max_active = max(max_active, active)
            await asyncio.sleep(0)
            active -= 1
            return result
        return run

    store = BundleStore()
    with (
        patch.object(insights_bundle, "_get_db", new=AsyncMock(return_value=store)),
        patch.object(insights_bundle, "run_health_agent", new=feature("health", {})),
        patch.object(insights_bundle, "run_deadline_agent", new=feature("timeline", {})),
        patch.object(insights_bundle, "run_summary_agent", new=feature("summary", {})),
        patch.object(insights_bundle, "run_bottleneck_agent", new=feature("bottleneck", [])),
        patch.object(insights_bundle, "run_leader_next_step_agent", new=feature("leader_next_step", "next")),
    ):
        await insights_bundle.build_and_store_bundle("p1", source_signature="signature")

    assert order == ["health", "timeline", "summary", "bottleneck", "leader_next_step"]
    assert max_active == 1
