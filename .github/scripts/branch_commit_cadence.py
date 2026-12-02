#!/usr/bin/env python3
"""Derive an inactivity threshold from recent commit-to-commit intervals."""

from __future__ import annotations

import json
import statistics
import sys
from datetime import datetime


def median_commit_interval(commits: list[dict]) -> dict:
    """Return the median positive gap between recent commit timestamps.

    GitHub returns commits newest-first, but timestamps are sorted explicitly so
    merge/topological ordering cannot create negative intervals. Duplicate
    timestamps are ignored. No fabricated default is returned when cadence
    cannot be inferred.
    """
    timestamps = sorted(
        datetime.fromisoformat(
            item["commit"]["committer"]["date"].replace("Z", "+00:00")
        ).timestamp()
        for item in commits
    )
    gaps = [
        later - earlier
        for earlier, later in zip(timestamps, timestamps[1:])
        if later > earlier
    ]
    if not gaps:
        return {
            "median_seconds": None,
            "interval_count": 0,
            "commit_count": len(timestamps),
        }
    return {
        "median_seconds": max(1, round(statistics.median(gaps))),
        "interval_count": len(gaps),
        "commit_count": len(timestamps),
    }


def main() -> None:
    commits = json.load(sys.stdin)
    if not isinstance(commits, list):
        raise TypeError("GitHub commit response must be a JSON array")
    print(json.dumps(median_commit_interval(commits)))


if __name__ == "__main__":
    main()
