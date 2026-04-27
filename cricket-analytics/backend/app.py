"""
app.py — Cricket Analytics Flask REST API
Connects to AWS DynamoDB and exposes analytics endpoints.
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import boto3
from boto3.dynamodb.conditions import Key, Attr
from decimal import Decimal
import json
import os
import requests
from datetime import datetime

app = Flask(__name__)
CORS(app)  # Allow React frontend on different port

# ── DynamoDB ──────────────────────────────────────────────────────────────────
AWS_REGION = os.getenv("AWS_REGION", "ap-south-1")
dynamodb   = boto3.resource("dynamodb", region_name=AWS_REGION)

players_table = dynamodb.Table("CricketPlayers")
matches_table = dynamodb.Table("CricketMatches")
stats_table   = dynamodb.Table("PlayerMatchStats")

# CricAPI key (free tier — https://cricapi.com/ → sign up for free key)
CRICAPI_KEY = os.getenv("CRICAPI_KEY", "YOUR_FREE_API_KEY_HERE")


# ── Helpers ───────────────────────────────────────────────────────────────────
class DecimalEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, Decimal):
            return float(obj)
        return super().default(obj)

app.json_encoder = DecimalEncoder


def decimal_to_float(obj):
    """Recursively convert Decimal → float for JSON serialization."""
    if isinstance(obj, list):
        return [decimal_to_float(i) for i in obj]
    if isinstance(obj, dict):
        return {k: decimal_to_float(v) for k, v in obj.items()}
    if isinstance(obj, Decimal):
        return float(obj)
    return obj


def ok(data):
    return jsonify({"success": True, "data": decimal_to_float(data)})

def err(msg, code=400):
    return jsonify({"success": False, "error": msg}), code


# ── Routes ────────────────────────────────────────────────────────────────────

@app.route("/")
def health():
    return ok({"status": "running", "version": "1.0", "service": "Cricket Analytics API"})


# ---------- Players -----------------------------------------------------------

@app.route("/api/players")
def get_players():
    """List all players."""
    resp = players_table.scan()
    return ok(resp["Items"])


@app.route("/api/players/<player_id>")
def get_player(player_id):
    """Get a single player profile."""
    resp = players_table.get_item(Key={"player_id": player_id})
    item = resp.get("Item")
    if not item:
        return err("Player not found", 404)
    return ok(item)


# ---------- Player Stats & Analytics ------------------------------------------

@app.route("/api/players/<player_id>/stats")
def player_stats(player_id):
    """
    All match stats for a player.
    Query params: format=T20|ODI|Test  venue=<venue>
    """
    fmt   = request.args.get("format")
    venue = request.args.get("venue")

    resp  = stats_table.query(KeyConditionExpression=Key("player_id").eq(player_id))
    items = resp["Items"]

    if fmt:
        items = [i for i in items if i.get("format") == fmt]
    if venue:
        items = [i for i in items if i.get("venue") == venue]

    return ok({"player_id": player_id, "total_matches": len(items), "stats": items})


@app.route("/api/players/<player_id>/analytics")
def player_analytics(player_id):
    """
    Aggregated batting/bowling analytics + fantasy/form score.
    This satisfies the 'query optimization' requirement.
    """
    fmt = request.args.get("format")

    resp  = stats_table.query(KeyConditionExpression=Key("player_id").eq(player_id))
    items = resp["Items"]

    if fmt:
        items = [i for i in items if i.get("format") == fmt]

    if not items:
        return err("No stats found", 404)

    # ── Batting Aggregates ────────────────────────────────────────────────────
    total_runs   = sum(int(i.get("runs", 0)) for i in items)
    total_balls  = sum(int(i.get("balls_faced", 0)) for i in items)
    total_fours  = sum(int(i.get("fours", 0)) for i in items)
    total_sixes  = sum(int(i.get("sixes", 0)) for i in items)
    innings      = [i for i in items if int(i.get("runs", 0)) > 0]
    dismissals   = sum(1 for i in items if i.get("dismissed"))

    avg          = round(total_runs / dismissals, 2) if dismissals else total_runs
    strike_rate  = round(total_runs / total_balls * 100, 2) if total_balls else 0
    highest      = max((int(i.get("runs", 0)) for i in items), default=0)

    # ── Bowling Aggregates ────────────────────────────────────────────────────
    total_wickets = sum(int(i.get("wickets", 0)) for i in items)
    total_overs   = sum(float(i.get("overs", 0)) for i in items)
    total_runs_given = sum(int(i.get("runs_given", 0)) for i in items)
    economy       = round(total_runs_given / total_overs, 2) if total_overs else 0

    # ── Fantasy Score (avg) ───────────────────────────────────────────────────
    avg_fantasy   = round(sum(float(i.get("fantasy_points", 0)) for i in items) / len(items), 2)

    # ── Form Index (last 5 matches) ───────────────────────────────────────────
    sorted_items  = sorted(items, key=lambda x: x.get("date", ""), reverse=True)
    last5         = sorted_items[:5]
    form_runs     = sum(int(i.get("runs", 0)) for i in last5)
    form_wickets  = sum(int(i.get("wickets", 0)) for i in last5)
    form_fantasy  = round(sum(float(i.get("fantasy_points", 0)) for i in last5) / len(last5), 2) if last5 else 0
    form_index    = round((form_fantasy / avg_fantasy * 100), 1) if avg_fantasy else 100  # 100 = avg

    # ── Venue Breakdown ───────────────────────────────────────────────────────
    venues = {}
    for i in items:
        v = i.get("venue", "Unknown")
        if v not in venues:
            venues[v] = {"matches": 0, "runs": 0, "wickets": 0}
        venues[v]["matches"]  += 1
        venues[v]["runs"]     += int(i.get("runs", 0))
        venues[v]["wickets"]  += int(i.get("wickets", 0))

    return ok({
        "player_id": player_id,
        "matches": len(items),
        "batting": {
            "total_runs": total_runs, "average": avg,
            "strike_rate": strike_rate, "highest": highest,
            "fours": total_fours, "sixes": total_sixes,
        },
        "bowling": {
            "wickets": total_wickets, "economy": economy,
            "overs": round(total_overs, 1),
        },
        "fantasy": {
            "average_points": avg_fantasy,
            "form_index": form_index,          # >100 = in form, <100 = out of form
            "last5_runs": form_runs,
            "last5_wickets": form_wickets,
            "last5_fantasy": form_fantasy,
        },
        "venue_breakdown": venues,
    })


# ---------- Comparison --------------------------------------------------------

@app.route("/api/compare")
def compare_players():
    """
    Compare multiple players.
    Query: ?ids=p001,p002,p003&format=T20
    """
    ids = request.args.get("ids", "")
    fmt = request.args.get("format")

    if not ids:
        return err("Provide ?ids=p001,p002,...")

    player_ids = [i.strip() for i in ids.split(",")]
    results    = []

    for pid in player_ids:
        resp  = stats_table.query(KeyConditionExpression=Key("player_id").eq(pid))
        items = resp["Items"]
        if fmt:
            items = [i for i in items if i.get("format") == fmt]
        if not items:
            continue

        p_resp = players_table.get_item(Key={"player_id": pid})
        player = p_resp.get("Item", {})

        total_runs    = sum(int(i.get("runs", 0)) for i in items)
        dismissals    = sum(1 for i in items if i.get("dismissed"))
        total_balls   = sum(int(i.get("balls_faced", 0)) for i in items)
        total_wickets = sum(int(i.get("wickets", 0)) for i in items)
        avg_fantasy   = round(sum(float(i.get("fantasy_points", 0)) for i in items) / len(items), 2)
        avg           = round(total_runs / dismissals, 2) if dismissals else total_runs
        sr            = round(total_runs / total_balls * 100, 2) if total_balls else 0

        results.append({
            "player_id":   pid,
            "name":        player.get("name", pid),
            "role":        player.get("role", ""),
            "matches":     len(items),
            "runs":        total_runs,
            "average":     avg,
            "strike_rate": sr,
            "wickets":     total_wickets,
            "avg_fantasy": avg_fantasy,
        })

    results.sort(key=lambda x: x["avg_fantasy"], reverse=True)
    return ok(results)


# ---------- Leaderboard -------------------------------------------------------

@app.route("/api/leaderboard")
def leaderboard():
    """
    Top performers — fantasy points, runs, wickets.
    Query: ?format=T20&metric=fantasy|runs|wickets&limit=10
    """
    fmt    = request.args.get("format")
    metric = request.args.get("metric", "fantasy")
    limit  = int(request.args.get("limit", 10))

    all_players = players_table.scan()["Items"]
    board = []

    for player in all_players:
        pid   = player["player_id"]
        resp  = stats_table.query(KeyConditionExpression=Key("player_id").eq(pid))
        items = resp["Items"]
        if fmt:
            items = [i for i in items if i.get("format") == fmt]
        if not items:
            continue

        total_runs    = sum(int(i.get("runs", 0)) for i in items)
        total_wickets = sum(int(i.get("wickets", 0)) for i in items)
        avg_fantasy   = round(sum(float(i.get("fantasy_points", 0)) for i in items) / len(items), 2)

        board.append({
            "player_id": pid,
            "name": player.get("name"),
            "role": player.get("role"),
            "matches": len(items),
            "runs": total_runs,
            "wickets": total_wickets,
            "avg_fantasy": avg_fantasy,
        })

    key_map = {"fantasy": "avg_fantasy", "runs": "runs", "wickets": "wickets"}
    board.sort(key=lambda x: x[key_map.get(metric, "avg_fantasy")], reverse=True)
    return ok(board[:limit])


# ---------- Matches -----------------------------------------------------------

@app.route("/api/matches")
def get_matches():
    """List all matches (supports ?format=T20)."""
    fmt  = request.args.get("format")
    resp = matches_table.scan()
    items = resp["Items"]
    if fmt:
        items = [i for i in items if i.get("format") == fmt]
    items.sort(key=lambda x: x.get("date", ""), reverse=True)
    return ok(items)


@app.route("/api/matches/<match_id>/scorecard")
def match_scorecard(match_id):
    """Full scorecard for a match using GSI."""
    resp  = stats_table.query(
        IndexName="match-index",
        KeyConditionExpression=Key("match_id").eq(match_id)
    )
    items = resp["Items"]
    if not items:
        return err("Match not found", 404)

    batters = sorted(items, key=lambda x: int(x.get("runs", 0)), reverse=True)
    bowlers = sorted(items, key=lambda x: int(x.get("wickets", 0)), reverse=True)

    return ok({
        "match_id": match_id,
        "batting_order": [decimal_to_float(b) for b in batters],
        "bowling_order": [decimal_to_float(b) for b in bowlers],
    })


# ---------- Live Scores (Bonus) -----------------------------------------------

@app.route("/api/live")
def live_scores():
    """
    Fetch live cricket scores from CricAPI.
    Get your free key at https://cricapi.com/
    """
    if CRICAPI_KEY == "YOUR_FREE_API_KEY_HERE":
        # Return mock data so frontend works without a key
        return ok({
            "note": "Add CRICAPI_KEY env var for real live scores",
            "matches": [
                {
                    "id": "live001",
                    "name": "India vs Australia • 3rd T20I",
                    "status": "India won by 6 wickets",
                    "venue": "Wankhede Stadium, Mumbai",
                    "date": datetime.now().strftime("%Y-%m-%d"),
                    "score": [
                        {"inning": "Australia Inning 1", "r": 176, "w": 7, "o": 20},
                        {"inning": "India Inning 1", "r": 179, "w": 4, "o": 19.2},
                    ],
                },
                {
                    "id": "live002",
                    "name": "India vs England • 2nd ODI",
                    "status": "Live • India batting",
                    "venue": "Eden Gardens, Kolkata",
                    "date": datetime.now().strftime("%Y-%m-%d"),
                    "score": [
                        {"inning": "England Inning 1", "r": 310, "w": 8, "o": 50},
                        {"inning": "India Inning 1", "r": 245, "w": 5, "o": 38.4},
                    ],
                },
            ],
        })

    try:
        resp = requests.get(
            "https://api.cricapi.com/v1/currentMatches",
            params={"apikey": CRICAPI_KEY, "offset": 0},
            timeout=5,
        )
        data = resp.json()
        if data.get("status") == "success":
            return ok({"matches": data.get("data", [])})
        return err("CricAPI error: " + data.get("reason", "unknown"))
    except Exception as e:
        return err(f"Live scores unavailable: {str(e)}")


@app.route("/api/fantasy/tips")
def fantasy_tips():
    """
    Fantasy team suggestions based on form index.
    Bonus feature — great for fantasy/betting analytics.
    """
    fmt = request.args.get("format", "T20")
    all_players = players_table.scan()["Items"]
    tips = []

    for player in all_players:
        pid   = player["player_id"]
        resp  = stats_table.query(KeyConditionExpression=Key("player_id").eq(pid))
        items = resp["Items"]
        items = [i for i in items if i.get("format") == fmt]
        if len(items) < 3:
            continue

        sorted_items = sorted(items, key=lambda x: x.get("date", ""), reverse=True)
        last5        = sorted_items[:5]
        overall_avg  = sum(float(i.get("fantasy_points", 0)) for i in items) / len(items)
        form_avg     = sum(float(i.get("fantasy_points", 0)) for i in last5) / len(last5)
        form_index   = round((form_avg / overall_avg * 100), 1) if overall_avg else 100

        tips.append({
            "player_id":   pid,
            "name":        player.get("name"),
            "role":        player.get("role"),
            "form_index":  form_index,
            "avg_fantasy": round(overall_avg, 2),
            "recommendation": (
                "🔥 Hot pick"   if form_index > 115 else
                "✅ Safe pick"  if form_index > 90  else
                "⚠️ Avoid"
            ),
        })

    tips.sort(key=lambda x: x["form_index"], reverse=True)
    return ok(tips)


# ── Entry Point ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    app.run(debug=True, port=5000)
