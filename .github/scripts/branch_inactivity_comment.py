#!/usr/bin/env python3
"""Build and reconcile the repository's single persistent inactivity comment."""

from __future__ import annotations

import json
import sys
from typing import Any

BOT_LOGIN = "github-actions[bot]"
DASHBOARD_MARKER = "<!-- branch-inactivity-dashboard:v1 -->"
LEGACY_MARKER = "<!-- branch-inactivity:"


def render_comment(stale_branches: list[dict[str, Any]]) -> str:
    """Render a stable comment; omit elapsed time so unchanged scans do not edit it."""
    branches = sorted(stale_branches, key=lambda item: item["branch"])
    lines = [
        "@Afthen — branch inactivity summary",
        "",
        "This single comment is maintained in place by the scheduled branch scan.",
    ]

    if not branches:
        lines.extend(
            [
                "",
                "No branches currently exceed their inferred inactivity limits.",
            ]
        )
    else:
        lines.extend(
            [
                "",
                "The following latest branch commits have exceeded their inferred inactivity limits:",
                "",
            ]
        )
        for item in branches:
            lines.append(
                "- **{branch}** — `{sha}` (latest commit: {date}); "
                "limit: **{threshold}s**, median of {intervals} positive gaps "
                "across {commits} recent commits.".format(
                    branch=item["branch"],
                    sha=item["head_sha"],
                    date=item["commit_date"],
                    threshold=int(item["threshold_seconds"]),
                    intervals=int(item["interval_count"]),
                    commits=int(item["commit_count"]),
                )
            )

    lines.extend(["", DASHBOARD_MARKER])
    return "\n".join(lines)


def select_persistent_comment(comments: list[dict[str, Any]]) -> dict[str, Any] | None:
    """Prefer the canonical comment, otherwise adopt the newest legacy bot alert."""
    bot_comments = [
        comment
        for comment in comments
        if (comment.get("user") or {}).get("login") == BOT_LOGIN
    ]
    canonical = [
        comment
        for comment in bot_comments
        if DASHBOARD_MARKER in (comment.get("body") or "")
    ]
    legacy = [
        comment
        for comment in bot_comments
        if LEGACY_MARKER in (comment.get("body") or "")
    ]
    candidates = canonical or legacy
    if not candidates:
        return None
    return max(candidates, key=lambda comment: comment.get("created_at") or "")


def build_sync_plan(payload: dict[str, Any]) -> dict[str, Any]:
    comments = payload.get("comments") or []
    stale_branches = payload.get("branches") or []
    existing = select_persistent_comment(comments)
    body = render_comment(stale_branches)

    if existing is None:
        should_write = bool(stale_branches)
        comment_id = None
    else:
        should_write = (existing.get("body") or "") != body
        comment_id = existing["id"]

    return {
        "comment_id": comment_id,
        "should_write": should_write,
        "body": body,
        "stale_branch_count": len(stale_branches),
    }


def main() -> None:
    payload = json.load(sys.stdin)
    if not isinstance(payload, dict):
        raise TypeError("Expected an object containing comments and branches")
    print(json.dumps(build_sync_plan(payload)))


if __name__ == "__main__":
    main()
