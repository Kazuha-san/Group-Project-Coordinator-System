from copy import deepcopy
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.api.routes import conflicts, tasks


class FakeQuery:
    def __init__(self, rows):
        self.rows = rows
        self.filters = []
        self.update_values = None
        self.single = False

    def select(self, *_columns):
        return self

    def eq(self, column, value):
        self.filters.append(("eq", column, value))
        return self

    def in_(self, column, values):
        self.filters.append(("in", column, set(values)))
        return self

    def maybe_single(self):
        self.single = True
        return self

    def update(self, values):
        self.update_values = values
        return self

    def _filtered(self, copy_rows=True):
        rows = deepcopy(self.rows) if copy_rows else self.rows
        for operation, column, value in self.filters:
            if operation == "eq":
                rows = [row for row in rows if row.get(column) == value]
            else:
                rows = [row for row in rows if row.get(column) in value]
        return rows

    async def execute(self):
        rows = self._filtered(copy_rows=self.update_values is None)
        if self.update_values is not None:
            for row in rows:
                row.update(self.update_values)
            return SimpleNamespace(data=rows)
        if self.single:
            return SimpleNamespace(data=rows[0] if rows else None)
        return SimpleNamespace(data=rows)


class FakeDatabase:
    def __init__(self, **table_rows):
        self.tables = table_rows

    def table(self, name):
        return FakeQuery(self.tables.get(name, []))


@pytest.mark.asyncio
async def test_conflict_task_must_belong_to_same_project():
    db = FakeDatabase(tasks=[{"id": "task-a", "project_id": "project-b"}])

    with pytest.raises(HTTPException) as error:
        await conflicts._ensure_project_task("project-a", "task-a", db)

    assert error.value.status_code == 400


@pytest.mark.asyncio
async def test_conflict_participants_must_be_project_members():
    db = FakeDatabase(
        project_members=[
            {"project_id": "project-a", "user_id": "member-a"},
        ]
    )

    with pytest.raises(HTTPException) as error:
        await conflicts._ensure_project_members(
            "project-a",
            ["member-a", "outsider"],
            db,
        )

    assert error.value.status_code == 400


@pytest.mark.asyncio
async def test_only_project_leader_can_reassign_to_a_project_member():
    db = FakeDatabase(
        project_members=[
            {"project_id": "project-a", "user_id": "member-b"},
        ]
    )
    task = {"project_id": "project-a"}
    project = {"leader_id": "leader"}

    with pytest.raises(HTTPException) as error:
        await tasks._ensure_task_assignee_change(
            task, project, "member-a", "member-b", db
        )
    assert error.value.status_code == 403

    await tasks._ensure_task_assignee_change(
        task, project, "leader", "member-b", db
    )

    with pytest.raises(HTTPException) as error:
        await tasks._ensure_task_assignee_change(
            task, project, "leader", "outsider", db
        )
    assert error.value.status_code == 403


@pytest.mark.asyncio
async def test_task_status_update_uses_compare_and_swap():
    db = FakeDatabase(tasks=[{"id": "task-a", "status": "todo"}])

    updated = await tasks._update_task_status_if_unchanged(
        "task-a", "todo", "in_progress", db
    )
    assert updated["status"] == "in_progress"

    with pytest.raises(HTTPException) as error:
        await tasks._update_task_status_if_unchanged(
            "task-a", "todo", "in_review", db
        )
    assert error.value.status_code == 409
