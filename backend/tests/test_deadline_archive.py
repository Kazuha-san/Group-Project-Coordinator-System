import os
import unittest
from datetime import date, timedelta
from unittest.mock import patch


os.environ.setdefault("ENV", "development")
os.environ.setdefault("SUPABASE_URL", "https://example.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "test-service-role-key")

from app.agents import deadline


class DeadlineArchiveTests(unittest.IsolatedAsyncioTestCase):
    async def test_empty_ai_archive_uses_fallback_records(self):
        project = {"id": "p1", "name": "Test Project"}
        yesterday = (date.today() - timedelta(days=1)).isoformat()
        tasks = [
            {
                "id": "t1",
                "title": "Build login",
                "status": "done",
                "due_date": yesterday,
                "description": "Login flow",
            }
        ]
        events = [
            {
                "id": "m1",
                "date": yesterday,
                "type": "milestone",
                "title": "Auth Ready",
                "description": "Authentication milestone reached.",
            }
        ]

        with patch.object(deadline, "_ask", return_value='{"achieved":[]}'):
            achieved = await deadline.generate_achieved_milestones(project, tasks, events)

        self.assertGreaterEqual(len(achieved), 1)
        self.assertIn("Completed Tasks Recorded", {item["title"] for item in achieved})

    def test_archive_merge_deduplicates_and_orders_newest_first(self):
        older = (date.today() - timedelta(days=2)).isoformat()
        newer = date.today().isoformat()

        merged = deadline._merge_achieved_milestones(
            [{"title": "Old Milestone", "date": older, "summary": "old"}],
            [
                {"title": "New Milestone", "date": newer, "summary": "new"},
                {"title": "old milestone", "date": older, "summary": "duplicate"},
            ],
        )

        self.assertEqual([item["title"] for item in merged], ["New Milestone", "Old Milestone"])


if __name__ == "__main__":
    unittest.main()
