import os
import sys

# Ensure project root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def run_all_checks():
    print("=" * 60)
    print("SKILLGUARD AI - COMPREHENSIVE ENDPOINT AUDIT SUITE")
    print("=" * 60)

    # 1. Health Endpoint
    print("\n[1] Testing GET /health...")
    res = client.get("/health")
    assert res.status_code == 200, f"Health status: {res.status_code}"
    health_data = res.json()
    print("Response:", health_data)
    assert health_data["status"] == "healthy"
    assert "engine_mode" in health_data
    assert "message" in health_data
    print("PASS: /health")

    # 2. Presets Endpoint
    print("\n[2] Testing GET /api/presets...")
    res = client.get("/api/presets")
    assert res.status_code == 200, f"Presets status: {res.status_code}"
    presets = res.json()
    print(f"Loaded {len(presets)} presets:")
    for p in presets:
        print(f" - [{p['language']}] {p['title']} (ID: {p['id']})")
        assert "id" in p
        assert "title" in p
        assert "language" in p
        assert "category" in p
        assert "description" in p
        assert "context" in p
        assert "code" in p
    assert len(presets) == 5
    print("PASS: /api/presets (all 5 presets loaded with correct schema)")

    # 3. Analyze Endpoint (Live AI Path)
    print("\n[3] Testing POST /api/analyze (AI Live Path)...")
    sample_code = """
def authenticate(username, password):
    query = f"SELECT * FROM users WHERE username = '{username}'"
    return query
"""
    res = client.post("/api/analyze", json={
        "code": sample_code,
        "language": "Python",
        "project_context": "User Auth Microservice",
        "review_mode": "balanced"
    })
    assert res.status_code == 200, f"Analyze status: {res.status_code}"
    analysis = res.json()
    print(f"Analysis Overall Score: {analysis['overall_score']}")
    print(f"Summary: {analysis['summary']}")
    print(f"Breakdown: {analysis['breakdown']}")
    print(f"Issues Found ({len(analysis['issues'])}):")
    for iss in analysis['issues']:
        print(f" - [{iss['severity'].upper()}] {iss['title']} (Line {iss['line_number']})")
    assert "overall_score" in analysis
    assert "breakdown" in analysis
    assert "issues" in analysis
    assert len(analysis["issues"]) > 0
    print("PASS: /api/analyze (AI Live Path)")

    # 4. Analyze Endpoint (Fallback Path - No API Key)
    print("\n[4] Testing POST /api/analyze (Offline / Fallback Path)...")
    saved_key = os.environ.get("GEMINI_API_KEY")
    try:
        os.environ["GEMINI_API_KEY"] = ""
        res = client.post("/api/analyze", json={
            "code": sample_code,
            "language": "Python",
            "project_context": "User Auth Microservice",
            "review_mode": "balanced"
        })
        assert res.status_code == 200
        fallback_data = res.json()
        print("Fallback Score:", fallback_data["overall_score"])
        print("Fallback Summary:", fallback_data["summary"])
        assert len(fallback_data["issues"]) > 0
        print("PASS: /api/analyze (Fallback Path)")
    finally:
        if saved_key:
            os.environ["GEMINI_API_KEY"] = saved_key

    # 5. Fix Endpoint (Live AI Path)
    print("\n[5] Testing POST /api/fix (AI Live Path)...")
    res = client.post("/api/fix", json={
        "code": sample_code,
        "language": "Python",
        "project_context": "User Auth Microservice",
        "issues": analysis["issues"]
    })
    assert res.status_code == 200, f"Fix status: {res.status_code}"
    fix_data = res.json()
    print(f"Changes Summary ({len(fix_data['summary_of_changes'])}):")
    for ch in fix_data['summary_of_changes']:
        print(f" - {ch}")
    print(f"Security Improvements ({len(fix_data['security_improvements'])}):")
    for sec in fix_data['security_improvements']:
        print(f" - {sec}")
    print(f"Explanation: {fix_data['explanation'][:120]}...")
    assert "fixed_code" in fix_data
    assert len(fix_data["fixed_code"]) > 0
    print("PASS: /api/fix (AI Live Path)")

    # 6. Fix Endpoint (Fallback Path - No API Key)
    print("\n[6] Testing POST /api/fix (Offline / Fallback Path)...")
    try:
        os.environ["GEMINI_API_KEY"] = ""
        res = client.post("/api/fix", json={
            "code": sample_code,
            "language": "Python",
            "project_context": "User Auth Microservice",
            "issues": []
        })
        assert res.status_code == 200
        fb_fix = res.json()
        assert "fixed_code" in fb_fix
        print("Fallback Fixed Code length:", len(fb_fix["fixed_code"]))
        print("PASS: /api/fix (Fallback Path)")
    finally:
        if saved_key:
            os.environ["GEMINI_API_KEY"] = saved_key

    # 7. Verify Endpoint - Four Answer Variations
    print("\n[7] Testing POST /api/verify with 4 Answer Variations...")

    # 7a. Correct answer
    print("\n 7a. Testing Correct Answer...")
    res = client.post("/api/verify", json={
        "question": "Why are parameterized queries secure against SQL injection?",
        "answer": "Parameterized queries keep the SQL command structure separate from untrusted user data parameters at database protocol level, so input values are never parsed or executed as SQL syntax.",
        "issue_context": "SQL Injection in User Authentication"
    })
    assert res.status_code == 200
    corr_data = res.json()
    print(f" - Correct Answer -> Score: {corr_data['score']}, Correct: {corr_data['correct']}, Feedback: {corr_data['feedback']}")
    assert corr_data["correct"] is True
    assert corr_data["score"] >= 60

    # 7b. Partially correct answer
    print("\n 7b. Testing Partially Correct Answer...")
    res = client.post("/api/verify", json={
        "question": "Why are parameterized queries secure against SQL injection?",
        "answer": "It checks the input and cleans it so users can't type bad symbols.",
        "issue_context": "SQL Injection in User Authentication"
    })
    assert res.status_code == 200
    part_data = res.json()
    print(f" - Partially Correct -> Score: {part_data['score']}, Correct: {part_data['correct']}, Feedback: {part_data['feedback']}")

    # 7c. Incorrect answer
    print("\n 7c. Testing Incorrect Answer...")
    res = client.post("/api/verify", json={
        "question": "Why are parameterized queries secure against SQL injection?",
        "answer": "Because it makes the queries run faster in parallel using GPU threads.",
        "issue_context": "SQL Injection in User Authentication"
    })
    assert res.status_code == 200
    inc_data = res.json()
    print(f" - Incorrect Answer -> Score: {inc_data['score']}, Correct: {inc_data['correct']}, Feedback: {inc_data['feedback']}")
    assert inc_data["correct"] is False
    assert inc_data["score"] < 60

    # 7d. Empty answer
    print("\n 7d. Testing Empty Answer...")
    res = client.post("/api/verify", json={
        "question": "Why are parameterized queries secure against SQL injection?",
        "answer": "   ",
        "issue_context": "SQL Injection in User Authentication"
    })
    assert res.status_code == 200
    empty_data = res.json()
    print(f" - Empty Answer -> Score: {empty_data['score']}, Correct: {empty_data['correct']}, Feedback: {empty_data['feedback']}")
    assert empty_data["correct"] is False
    assert empty_data["score"] == 0

    # 7e. Verify Fallback Path (No API key)
    print("\n 7e. Testing Verify Fallback Path (Offline)...")
    try:
        os.environ["GEMINI_API_KEY"] = ""
        res = client.post("/api/verify", json={
            "question": "Why are parameterized queries secure against SQL injection?",
            "answer": "Parameterized queries separate the query code structure from the user data parameters.",
            "issue_context": "SQL Injection in User Authentication"
        })
        assert res.status_code == 200
        fb_verify = res.json()
        print(f" - Fallback Verify -> Score: {fb_verify['score']}, Correct: {fb_verify['correct']}")
        assert fb_verify["correct"] is True
    finally:
        if saved_key:
            os.environ["GEMINI_API_KEY"] = saved_key

    print("\n" + "=" * 60)
    print(">>> ALL SCENARIOS & VARIATIONS PASSED FLAWLESSLY! <<<")
    print("=" * 60)

if __name__ == "__main__":
    run_all_checks()
