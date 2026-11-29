from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import pytest

from app.core import scheduler


class FakeDatabase:
    def __init__(self, acquired=True):
        self.acquired = acquired
        self.calls = []

    def rpc(self, function_name, params):
        self.calls.append((function_name, params))
        value = self.acquired if function_name == "acquire_scheduler_lock" else True
        return SimpleNamespace(execute=lambda: _result(value))


async def _result(value):
    return SimpleNamespace(data=value)


@pytest.mark.asyncio
async def test_scheduled_job_runs_and_releases_distributed_lock():
    db = FakeDatabase()
    job = AsyncMock()

    with patch.object(scheduler, "_get_db", new=AsyncMock(return_value=db)):
        await scheduler.run_scheduled_job("nightly-test", job)

    job.assert_awaited_once()
    assert [name for name, _ in db.calls] == [
        "acquire_scheduler_lock",
        "release_scheduler_lock",
    ]


@pytest.mark.asyncio
async def test_scheduled_job_skips_when_another_instance_holds_lock():
    db = FakeDatabase(acquired=False)
    job = AsyncMock()

    with patch.object(scheduler, "_get_db", new=AsyncMock(return_value=db)):
        await scheduler.run_scheduled_job("nightly-test", job)

    job.assert_not_awaited()
    assert [name for name, _ in db.calls] == ["acquire_scheduler_lock"]
