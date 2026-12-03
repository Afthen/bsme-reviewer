import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from branch_inactivity_comment import (
    BOT_LOGIN,
    DASHBOARD_MARKER,
    build_sync_plan,
    render_comment,
    select_persistent_comment,
)


def bot_comment(comment_id, body, created_at):
    return {
        "id": comment_id,
        "body": body,
        "created_at": created_at,
        "user": {"login": BOT_LOGIN},
    }


class InactivityCommentTests(unittest.TestCase):
    def test_render_is_sorted_and_has_one_stable_marker(self):
        branches = [
            {
                "branch": "z-feature",
                "head_sha": "z" * 40,
                "commit_date": "2026-12-04T00:00:00Z",
                "threshold_seconds": 600,
                "interval_count": 29,
                "commit_count": 30,
            },
            {
                "branch": "a-feature",
                "head_sha": "a" * 40,
                "commit_date": "2026-12-03T00:00:00Z",
                "threshold_seconds": 300,
                "interval_count": 29,
                "commit_count": 30,
            },
        ]
        body = render_comment(branches)
        self.assertLess(body.index("a-feature"), body.index("z-feature"))
        self.assertEqual(body.count(DASHBOARD_MARKER), 1)
        self.assertNotIn("idle_seconds", body)
        self.assertNotIn("elapsed", body.lower())

    def test_render_does_not_include_a_changing_elapsed_duration(self):
        branch = {
            "branch": "feature",
            "head_sha": "a" * 40,
            "commit_date": "2026-12-03T00:00:00Z",
            "threshold_seconds": 300,
            "interval_count": 29,
            "commit_count": 30,
            "idle_seconds": 900,
        }
        first = render_comment([branch])
        branch["idle_seconds"] = 1200
        self.assertEqual(first, render_comment([branch]))

    def test_empty_stale_set_renders_a_clear_state(self):
        body = render_comment([])
        self.assertIn("No branches currently exceed", body)
        self.assertIn(DASHBOARD_MARKER, body)

    def test_canonical_comment_is_preferred_to_newer_legacy_alert(self):
        canonical = bot_comment(10, f"persistent {DASHBOARD_MARKER}", "2026-12-03T10:00:00Z")
        legacy = bot_comment(11, "<!-- branch-inactivity:main:abc -->", "2026-12-03T11:00:00Z")
        self.assertEqual(select_persistent_comment([legacy, canonical])["id"], 10)

    def test_latest_legacy_bot_alert_is_adopted(self):
        old = bot_comment(10, "<!-- branch-inactivity:main:old -->", "2026-12-03T10:00:00Z")
        latest = bot_comment(11, "<!-- branch-inactivity:main:new -->", "2026-12-03T11:00:00Z")
        user = {"id": 12, "body": old["body"], "created_at": "2026-12-03T12:00:00Z", "user": {"login": "Afthen"}}
        self.assertEqual(select_persistent_comment([old, latest, user])["id"], 11)

    def test_no_comment_is_created_before_any_branch_is_stale(self):
        plan = build_sync_plan({"comments": [], "branches": []})
        self.assertIsNone(plan["comment_id"])
        self.assertFalse(plan["should_write"])

    def test_existing_comment_is_not_edited_when_body_is_unchanged(self):
        branches = [{
            "branch": "main",
            "head_sha": "a" * 40,
            "commit_date": "2026-12-03T00:00:00Z",
            "threshold_seconds": 300,
            "interval_count": 29,
            "commit_count": 30,
        }]
        body = render_comment(branches)
        existing = bot_comment(42, body, "2026-12-03T10:00:00Z")
        plan = build_sync_plan({"comments": [existing], "branches": branches})
        self.assertEqual(plan["comment_id"], 42)
        self.assertFalse(plan["should_write"])

    def test_existing_legacy_comment_is_updated_instead_of_creating_another(self):
        legacy = bot_comment(42, "<!-- branch-inactivity:main:abc -->", "2026-12-03T10:00:00Z")
        plan = build_sync_plan({"comments": [legacy], "branches": []})
        self.assertEqual(plan["comment_id"], 42)
        self.assertTrue(plan["should_write"])
        self.assertIn(DASHBOARD_MARKER, plan["body"])


if __name__ == "__main__":
    unittest.main()
