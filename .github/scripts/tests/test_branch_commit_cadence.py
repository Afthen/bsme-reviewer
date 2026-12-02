import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from branch_commit_cadence import median_commit_interval


def commit(timestamp):
    return {"commit": {"committer": {"date": timestamp}}}


class MedianCommitIntervalTests(unittest.TestCase):
    def test_uses_median_of_consecutive_commit_gaps(self):
        result = median_commit_interval([
            commit("2026-01-01T00:00:30Z"),
            commit("2026-01-01T00:00:20Z"),
            commit("2026-01-01T00:00:00Z"),
            commit("2026-01-01T00:00:10Z"),
        ])
        self.assertEqual(result, {
            "median_seconds": 10,
            "interval_count": 3,
            "commit_count": 4,
        })

    def test_median_resists_a_single_long_idle_gap(self):
        result = median_commit_interval([
            commit("2026-01-01T03:00:00Z"),
            commit("2026-01-01T02:59:50Z"),
            commit("2026-01-01T02:59:40Z"),
            commit("2026-01-01T00:00:00Z"),
        ])
        self.assertEqual(result["median_seconds"], 10)

    def test_duplicate_timestamps_do_not_create_zero_intervals(self):
        result = median_commit_interval([
            commit("2026-01-01T00:00:10Z"),
            commit("2026-01-01T00:00:10Z"),
            commit("2026-01-01T00:00:00Z"),
        ])
        self.assertEqual(result["median_seconds"], 10)
        self.assertEqual(result["interval_count"], 1)

    def test_insufficient_history_has_no_fabricated_threshold(self):
        self.assertEqual(median_commit_interval([]), {
            "median_seconds": None,
            "interval_count": 0,
            "commit_count": 0,
        })
        self.assertIsNone(
            median_commit_interval([commit("2026-01-01T00:00:00Z")])["median_seconds"]
        )

    def test_malformed_commit_timestamp_fails_explicitly(self):
        with self.assertRaises(ValueError):
            median_commit_interval([commit("not-a-date")])


if __name__ == "__main__":
    unittest.main()
