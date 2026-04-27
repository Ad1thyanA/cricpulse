# 🏏 CricPulse — Cricket Player Performance Analytics
> Cloud-powered analytics platform built on AWS DynamoDB + Flask + React

---

## 📋 Assignment Requirements Covered

| Requirement | Implementation |
|-------------|---------------|
| ✅ Collect cricket match data | `db_setup.py` seeds runs, wickets, strike rate per player per match |
| ✅ Store in cloud database | AWS DynamoDB — 3 tables with GSI for query optimization |
| ✅ Run queries to compare player trends | `/api/compare`, `/api/players/{id}/analytics` |
| ✅ Cloud storage + query optimization | DynamoDB GSI on `match_id`, aggregated analytics endpoint |

## 🚀 Bonus Features

- 📡 **Live scores** — CricAPI integration (auto-refresh every 60s)
- 🎯 **Fantasy tips** — Form Index algorithm for fantasy/betting
- 🏆 **Leaderboard** — Ranked by runs / wickets / fantasy points
- 📊 **Venue analysis** — Performance breakdown per stadium
- 🌐 **Production-ready** — CORS, env vars, error handling

---

## 🏗️ Architecture

```
┌─────────────────────┐     ┌──────────────────────┐     ┌─────────────────┐
│   React Frontend    │────▶│   Flask REST API      │────▶│  AWS DynamoDB   │
│   (Port 5173)       │     │   (Port 5000)         │     │                 │
│                     │     │                       │     │  CricketPlayers │
│  Dashboard          │     │  /api/players         │     │  CricketMatches │
│  Leaderboard        │     │  /api/compare         │     │  PlayerMatchStat│
│  Compare            │     │  /api/leaderboard     │     │                 │
│  Live Scores        │     │  /api/live            │     └─────────────────┘
│  Fantasy Tips       │     │  /api/fantasy/tips    │
└─────────────────────┘     └──────────────────────┘
                                      │
                                      ▼
                              ┌───────────────┐
                              │  CricAPI      │
                              │  (Live Scores)│
                              └───────────────┘
```

---

## ⚡ Setup — Step by Step

### 1. AWS Credentials
```bash
# Install AWS CLI and configure
aws configure
# Enter: Access Key ID, Secret Access Key, Region (ap-south-1), output (json)
```

### 2. Backend Setup
```bash
cd backend

# Create virtual environment
python -m venv venv
.\venv\Scripts\activate        # Windows
# source venv/bin/activate     # Mac/Linux

# Install dependencies
pip install -r requirements.txt

# Copy env file and add your keys
copy .env.example .env         # Windows
# cp .env.example .env         # Mac/Linux

# Create DynamoDB tables and seed data
python db_setup.py

# Start Flask API
python app.py
# ✓ Running on http://localhost:5000
```

### 3. Frontend Setup
```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
# ✓ Running on http://localhost:5173
```

### 4. Live Scores (Optional bonus)
1. Go to https://cricapi.com/ → Sign up free → Copy API key
2. Open `backend/.env` → set `CRICAPI_KEY=your_key_here`
3. Restart Flask

---

## 🗄️ DynamoDB Schema

### CricketPlayers (Primary Table)
| Key | Type | Description |
|-----|------|-------------|
| `player_id` (PK) | String | e.g., "p001" |
| `name` | String | Player name |
| `role` | String | Batsman / Bowler / All-rounder |
| `team` | String | Team name |

### CricketMatches
| Key | Type | Description |
|-----|------|-------------|
| `match_id` (PK) | String | e.g., "m001" |
| `date` (SK) | String | YYYY-MM-DD |
| `format` | String | T20 / ODI / Test |
| `venue` | String | Stadium name |

### PlayerMatchStats
| Key | Type | Description |
|-----|------|-------------|
| `player_id` (PK) | String | Foreign key |
| `match_id` (SK) | String | Foreign key |
| `runs`, `wickets`, `strike_rate` | Number | Performance data |
| `fantasy_points` | Number | Computed fantasy score |
| **GSI:** `match_id-index` | — | Query all players in a match |

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/players` | All players |
| GET | `/api/players/{id}/analytics` | Aggregated analytics + form index |
| GET | `/api/compare?ids=p001,p002&format=T20` | Head-to-head comparison |
| GET | `/api/leaderboard?format=T20&metric=fantasy` | Rankings |
| GET | `/api/live` | Live cricket scores |
| GET | `/api/fantasy/tips?format=T20` | Fantasy pick recommendations |
| GET | `/api/matches` | All stored matches |

---

## 💡 Fantasy Form Index Formula
```
Form Index = (Last 5 matches avg fantasy pts / Overall avg fantasy pts) × 100

> 115  → 🔥 Hot Pick
90-115 → ✅ Safe Pick  
< 90   → ⚠️ Avoid
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Cloud DB | AWS DynamoDB |
| Backend | Python 3.11 + Flask |
| Frontend | React 18 + Vite |
| Live Data | CricAPI (free tier) |
| Styling | Pure CSS (no UI lib) |

---

*Built for Cloud Computing Assignment — demonstrates cloud storage, query optimization, and real-time data integration.*
