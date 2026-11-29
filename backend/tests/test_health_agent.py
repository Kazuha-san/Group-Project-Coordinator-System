from types import SimpleNamespace

from app.agents import health_agent


def test_health_prompt_requests_structured_card_metrics():
    context = SimpleNamespace(
        project={"name": "Demo project", "deadline": "2026-12-01"},
        members=[],
        overdue_tasks=[],
        open_conflicts=[],
        workspace={},
        done_count=2,
        total_count=5,
    )
    card_metrics = {
        "actual_progress": 40.0,
        "expected_progress": 35.0,
        "tasks_done": 2,
        "tasks_total": 5,
        "tasks_remaining": 3,
        "active_blockers": 0,
        "days_remaining": 2,
    }

    prompt = health_agent._build_health_prompt(context, 40.0, 35.0, card_metrics)

    for metric, value in card_metrics.items():
        assert f"{metric}: {value}" in prompt
    assert "copy these values exactly" in prompt


def test_health_card_metrics_reject_model_values_that_disagree_with_project_data():
    expected = {
        "actual_progress": 40.0,
        "tasks_done": 2,
        "tasks_total": 5,
        "tasks_remaining": 3,
        "active_blockers": 0,
        "days_remaining": 2,
    }
    ai_result = {**expected, "tasks_done": 4}

    assert health_agent._validated_card_metrics(ai_result, expected) == expected
