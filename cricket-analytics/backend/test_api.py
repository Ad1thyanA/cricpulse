"""
test_api.py — Quick smoke test for all endpoints.
Run after starting Flask: python test_api.py
"""

import requests
import json

BASE = "http://localhost:5000"
PASS = "\033[92m✓\033[0m"
FAIL = "\033[91m✗\033[0m"

def test(label, url, check=None):
    try:
        r = requests.get(url, timeout=5)
        data = r.json()
        if not data.get("success"):
            print(f"  {FAIL} {label}: API returned error — {data.get('error')}")
            return False
        if check:
            result = check(data["data"])
            if not result:
                print(f"  {FAIL} {label}: Check failed")
                return False
        print(f"  {PASS} {label}")
        return True
    except Exception as e:
        print(f"  {FAIL} {label}: {e}")
        return False

print("\n🏏 CricPulse API Smoke Tests\n")

results = [
    test("Health check",        f"{BASE}/"),
    test("Get all players",     f"{BASE}/api/players",        lambda d: len(d) >= 10),
    test("Get player by ID",    f"{BASE}/api/players/p001",   lambda d: d["player_id"] == "p001"),
    test("Player stats",        f"{BASE}/api/players/p001/stats"),
    test("Player analytics",    f"{BASE}/api/players/p001/analytics", lambda d: "batting" in d),
    test("Player analytics T20",f"{BASE}/api/players/p001/analytics?format=T20"),
    test("Compare players",     f"{BASE}/api/compare?ids=p001,p002,p003"),
    test("Leaderboard (runs)",  f"{BASE}/api/leaderboard?metric=runs"),
    test("Leaderboard (T20)",   f"{BASE}/api/leaderboard?format=T20&metric=fantasy"),
    test("All matches",         f"{BASE}/api/matches",        lambda d: len(d) >= 30),
    test("Matches filter T20",  f"{BASE}/api/matches?format=T20"),
    test("Live scores",         f"{BASE}/api/live",           lambda d: "matches" in d),
    test("Fantasy tips",        f"{BASE}/api/fantasy/tips"),
]

passed = sum(results)
total  = len(results)
print(f"\n{'='*40}")
print(f"Results: {passed}/{total} passed")
if passed == total:
    print("🎉 All tests passed! Backend is ready.\n")
else:
    print(f"⚠️  {total-passed} test(s) failed. Check Flask logs.\n")
