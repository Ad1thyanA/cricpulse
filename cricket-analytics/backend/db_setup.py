"""
db_setup.py — Creates DynamoDB tables and seeds sample cricket data
Run once: python db_setup.py
"""

import boto3
import json
from decimal import Decimal
from datetime import datetime, timedelta
import random

# ── Config ────────────────────────────────────────────────────────────────────
# Set your region; credentials come from ~/.aws/credentials or env vars
dynamodb = boto3.resource("dynamodb", region_name="ap-south-1")

TABLES = {
    "CricketPlayers": {
        "KeySchema": [{"AttributeName": "player_id", "KeyType": "HASH"}],
        "AttributeDefinitions": [{"AttributeName": "player_id", "AttributeType": "S"}],
    },
    "CricketMatches": {
        "KeySchema": [
            {"AttributeName": "match_id", "KeyType": "HASH"},
            {"AttributeName": "date", "KeyType": "RANGE"},
        ],
        "AttributeDefinitions": [
            {"AttributeName": "match_id", "AttributeType": "S"},
            {"AttributeName": "date", "AttributeType": "S"},
        ],
    },
    "PlayerMatchStats": {
        "KeySchema": [
            {"AttributeName": "player_id", "KeyType": "HASH"},
            {"AttributeName": "match_id", "KeyType": "RANGE"},
        ],
        "AttributeDefinitions": [
            {"AttributeName": "player_id", "AttributeType": "S"},
            {"AttributeName": "match_id", "AttributeType": "S"},
        ],
        # GSI: query all stats for a match
        "GlobalSecondaryIndexes": [
            {
                "IndexName": "match_id-index",
                "KeySchema": [{"AttributeName": "match_id", "KeyType": "HASH"}],
                "AttributeDefinitions": [
                    {"AttributeName": "match_id", "AttributeType": "S"}
                ],
                "Projection": {"ProjectionType": "ALL"},
                "ProvisionedThroughput": {"ReadCapacityUnits": 5, "WriteCapacityUnits": 5},
            }
        ],
    },
}


def create_tables():
    existing = [t.name for t in dynamodb.tables.all()]
    for name, schema in TABLES.items():
        if name in existing:
            print(f"  ✓ {name} already exists")
            continue
        gsi = schema.pop("GlobalSecondaryIndexes", None)
        kwargs = {
            "TableName": name,
            "KeySchema": schema["KeySchema"],
            "AttributeDefinitions": schema["AttributeDefinitions"],
            "ProvisionedThroughput": {"ReadCapacityUnits": 5, "WriteCapacityUnits": 5},
            "BillingMode": "PROVISIONED",
        }
        if gsi:
            kwargs["GlobalSecondaryIndexes"] = gsi
            # merge extra attribute defs
            existing_attrs = {a["AttributeName"] for a in kwargs["AttributeDefinitions"]}
            for g in gsi:
                for ad in g.pop("AttributeDefinitions", []):
                    if ad["AttributeName"] not in existing_attrs:
                        kwargs["AttributeDefinitions"].append(ad)
        table = dynamodb.create_table(**kwargs)
        table.wait_until_exists()
        print(f"  ✓ Created {name}")


# ── Seed Data ─────────────────────────────────────────────────────────────────
PLAYERS = [
    {"player_id": "p001", "name": "Virat Kohli",   "role": "Batsman",     "team": "India",     "country": "India"},
    {"player_id": "p002", "name": "Rohit Sharma",  "role": "Batsman",     "team": "India",     "country": "India"},
    {"player_id": "p003", "name": "Jasprit Bumrah", "role": "Bowler",     "team": "India",     "country": "India"},
    {"player_id": "p004", "name": "MS Dhoni",       "role": "Wicketkeeper","team": "India",    "country": "India"},
    {"player_id": "p005", "name": "Hardik Pandya",  "role": "All-rounder","team": "India",     "country": "India"},
    {"player_id": "p006", "name": "KL Rahul",       "role": "Batsman",    "team": "India",     "country": "India"},
    {"player_id": "p007", "name": "Ravindra Jadeja", "role": "All-rounder","team": "India",    "country": "India"},
    {"player_id": "p008", "name": "Shubman Gill",   "role": "Batsman",    "team": "India",     "country": "India"},
    {"player_id": "p009", "name": "Mohammed Siraj",  "role": "Bowler",    "team": "India",     "country": "India"},
    {"player_id": "p010", "name": "Suryakumar Yadav","role": "Batsman",   "team": "India",     "country": "India"},
]

VENUES = ["Wankhede Stadium", "Eden Gardens", "Chinnaswamy Stadium",
          "Narendra Modi Stadium", "Chepauk Stadium", "Feroz Shah Kotla"]

FORMATS = ["T20", "ODI", "Test"]


def random_batting_stats(role, fmt):
    if role == "Bowler":
        runs = random.randint(0, 25)
    elif role == "All-rounder":
        runs = random.randint(15, 80)
    else:
        runs = random.randint(20, 150)

    balls = max(runs, int(runs / (random.uniform(0.7, 1.8))))
    strike_rate = round((runs / balls * 100), 2) if balls else 0
    fours = random.randint(0, runs // 10)
    sixes = random.randint(0, runs // 20)

    return {
        "runs": runs, "balls_faced": balls, "strike_rate": Decimal(str(strike_rate)),
        "fours": fours, "sixes": sixes,
        "dismissed": random.choice([True, False]),
    }


def random_bowling_stats(role, fmt):
    if role == "Batsman":
        return {"overs": Decimal("0"), "wickets": 0, "runs_given": 0, "economy": Decimal("0")}
    overs = random.choice([2, 3, 4, 4, 4, 10] if fmt == "ODI" else [1, 2, 3, 4])
    runs_given = random.randint(overs * 5, overs * 12)
    wickets = random.randint(0, min(3, overs))
    economy = round(runs_given / overs, 2) if overs else 0
    return {
        "overs": Decimal(str(overs)), "wickets": wickets,
        "runs_given": runs_given, "economy": Decimal(str(economy)),
    }


def seed_data():
    players_table = dynamodb.Table("CricketPlayers")
    matches_table = dynamodb.Table("CricketMatches")
    stats_table   = dynamodb.Table("PlayerMatchStats")

    # Players
    with players_table.batch_writer() as bw:
        for p in PLAYERS:
            bw.put_item(Item=p)
    print(f"  ✓ Seeded {len(PLAYERS)} players")

    # Matches + Stats (last 30 matches)
    match_count = 0
    stat_count  = 0
    base_date   = datetime.now() - timedelta(days=180)

    for i in range(1, 31):
        match_date = (base_date + timedelta(days=i * 6)).strftime("%Y-%m-%d")
        fmt        = random.choice(FORMATS)
        venue      = random.choice(VENUES)
        match_id   = f"m{i:03d}"
        opponent   = random.choice(["Australia", "England", "Pakistan", "South Africa", "New Zealand"])

        matches_table.put_item(Item={
            "match_id": match_id, "date": match_date,
            "format": fmt, "venue": venue,
            "team_a": "India", "team_b": opponent,
            "result": random.choice(["India won", f"{opponent} won", "Draw/No result"]),
        })
        match_count += 1

        for player in PLAYERS:
            batting  = random_batting_stats(player["role"], fmt)
            bowling  = random_bowling_stats(player["role"], fmt)
            # Fantasy score: simple formula
            fantasy  = (batting["runs"] * 1 + batting["fours"] * 1 +
                        batting["sixes"] * 2 + bowling["wickets"] * 25)
            stats_table.put_item(Item={
                "player_id": player["player_id"], "match_id": match_id,
                "date": match_date, "format": fmt, "venue": venue,
                "opponent": opponent,
                **batting, **bowling,
                "fantasy_points": Decimal(str(fantasy)),
            })
            stat_count += 1

    print(f"  ✓ Seeded {match_count} matches, {stat_count} player-match stats")


if __name__ == "__main__":
    print("\n🏏 Setting up Cricket Analytics DynamoDB tables...\n")
    create_tables()
    print("\n📊 Seeding sample data...\n")
    seed_data()
    print("\n✅ Done! Run the Flask API next.\n")
