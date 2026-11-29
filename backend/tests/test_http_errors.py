import pytest
from starlette.requests import Request

from app.main import app, allow_origins, unhandled_exception_handler


def test_openapi_resolves_task_report_request_schema():
    schema = app.openapi()

    assert "TaskReportRequest" in schema["components"]["schemas"]


def test_review_api_keeps_decisions_human_only():
    schema = app.openapi()
    paths = schema["paths"]

    assert "/api/review/{task_id}/draft-rejection" not in paths
    assert "/api/review/{task_id}/summary" not in paths
    assert "requestBody" not in paths["/api/review/{task_id}/approve"]["post"]

    rejection_request = paths["/api/review/{task_id}/reject"]["post"]["requestBody"]
    schema_ref = rejection_request["content"]["application/json"]["schema"]["$ref"]
    rejection_schema_name = schema_ref.rsplit("/", 1)[-1]
    properties = schema["components"]["schemas"][rejection_schema_name]["properties"]
    assert set(properties) == {"comment", "correction_deadline"}


@pytest.mark.asyncio
async def test_unhandled_error_response_preserves_cors_headers():
    origin = "http://localhost:5173"
    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": "GET",
        "scheme": "http",
        "path": "/test",
        "raw_path": b"/test",
        "query_string": b"",
        "headers": [(b"origin", origin.encode())],
        "client": ("127.0.0.1", 1234),
        "server": ("testserver", 80),
    }

    response = await unhandled_exception_handler(
        Request(scope),
        RuntimeError("test-only"),
    )

    assert origin in allow_origins
    assert response.status_code == 500
    assert response.headers["access-control-allow-origin"] == origin
