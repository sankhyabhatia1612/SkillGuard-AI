import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from app.main import app


client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    data = res.json()
    assert data["status"] == "healthy"


def test_presets():
    res = client.get("/api/presets")
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    presets = res.json()
    assert len(presets) >= 4
    assert any(p["language"] == "Python" for p in presets)


def test_analyze_fallback_or_llm():
    code = """
def authenticate(username, password):
    query = f"SELECT * FROM users WHERE username = '{username}'"
    return query
"""
    res = client.post("/api/analyze", json={
        "code": code,
        "language": "Python",
        "project_context": "Test app",
        "review_mode": "balanced"
    })
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    data = res.json()
    assert "overall_score" in data
    assert "breakdown" in data
    assert "issues" in data
    assert len(data["issues"]) > 0


def test_fix_code():
    code = """
def authenticate(username):
    query = f"SELECT * FROM users WHERE username = '{username}'"
    return query
"""
    res = client.post("/api/fix", json={
        "code": code,
        "language": "Python",
        "project_context": "Auth module"
    })
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    data = res.json()
    assert "fixed_code" in data
    assert "summary_of_changes" in data


def test_verify():
    res = client.post("/api/verify", json={
        "question": "Why are parameterized queries secure against SQL injection?",
        "answer": "Parameterized queries separate SQL code structure from untrusted user data parameters at runtime, so input is never parsed as executable SQL."
    })
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    data = res.json()
    assert "score" in data
    assert "feedback" in data
    assert data["score"] >= 60


if __name__ == "__main__":
    print("Running test_health...")
    test_health()
    print("Running test_presets...")
    test_presets()
    print("Running test_analyze_fallback_or_llm...")
    test_analyze_fallback_or_llm()
    print("Running test_fix_code...")
    test_fix_code()
    print("Running test_verify...")
    test_verify()
    print("\n>>> ALL BACKEND TESTS PASSED SUCCESSFULLY! <<<")
