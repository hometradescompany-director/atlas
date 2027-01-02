import copy
import unittest
from observatory import append, verify, report

def sample(stream="atlas"):
    return dict(id=stream,stream=stream,feature="verification",kind="github_pr",
                source="https://github.com/example/repo/pull/1",clock="github_service",
                scope="PR existence only",claimed_at=None,witnessed_at="2026-12-01T00:00:00Z",
                summary="test only",metadata={"created_at":"2026-12-01T00:00:00Z"},limitation="not implementation")

class Tests(unittest.TestCase):
    def test_symmetric(self):
        rows=append([], [sample(),sample("openai")])
        r=report(rows)["streams"]
        self.assertEqual(r["atlas"],r["openai"])
    def test_tamper(self):
        rows=append([], [sample()])
        rows[0]["record"]["summary"]="changed"
        with self.assertRaises(ValueError): verify(rows)
    def test_truncation_with_external_anchor(self):
        rows=append([], [sample(),sample("openai")])
        with self.assertRaises(ValueError): verify(rows[:1],verify(rows))
    def test_weak_clock(self):
        for stream in ("atlas","openai"):
            r=sample(stream); r.update(kind="first_party_doc",clock="author_claim",scope="documented claim only")
            with self.assertRaises(ValueError): append([], [r])
    def test_ci_without_clock(self):
        r=sample(); r.update(kind="github_ci",scope="CI status only",metadata={})
        with self.assertRaises(ValueError): append([], [r])
    def test_wayback_failure(self):
        r=sample(); r.update(kind="wayback_attempt",scope="lookup failure",clock="unavailable",metadata={"status":"unavailable"})
        with self.assertRaises(ValueError): append([], [r])
        r["witnessed_at"]=None
        self.assertEqual(report(append([], [r]))["streams"]["atlas"]["witnessed_dates"],0)
    def test_correction(self):
        r=sample(); e=append([], [r]); r2=copy.deepcopy(r); r2.update(id="corrected",supersedes="atlas")
        n=append(e,[r2]); self.assertEqual(n[0],e[0]);self.assertEqual(report(n)["active_records"],1)
    def test_duplicate(self):
        with self.assertRaises(ValueError): append([], [sample(),sample()])
    def test_false_comparison(self):
        r=report(append([], [sample(),sample("openai")]))
        self.assertIn("no transmission",r["features"]["verification"]["finding"])

if __name__=="__main__": unittest.main()
