# World Cup Simulator API

A what-if simulator for World Cup tournaments built with Node.js, Express, Prisma, and SQLite.

## Features

- **Group Stage**: Add teams, generate round-robin schedules, input match results
- **Knockout Phase**: Auto-advance top teams to knockout bracket
- **Standings**: Real-time group standings with points, goal difference, etc.
- **JWT Authentication**: Single admin token for write operations
- **REST API**: Public read endpoints, protected write endpoints

## How to Run

### 1. Clone and Install

```bash
npm install
```

### 2. Setup Environment

Copy `.env.example` to `.env` and adjust if needed:

```bash
cp .env.example .env
```

Default values work out of the box:
- `ADMIN_PASSWORD=rahasia123`
- `JWT_SECRET=super-secret-jwt-key-2026`
- `DATABASE_URL="file:./dev.db"`
- `PORT=3000`

### 3. Run Database Migration

```bash
npx prisma migrate dev --name init
```

### 4. Start Server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/login | No | Login with admin password, get JWT |
| GET | /api/teams | No | List all teams |
| POST | /api/teams | Yes | Add new team |
| GET | /api/groups | No | List groups with teams |
| GET | /api/matches | No | List matches (filter by ?phase=, ?status=) |
| PUT | /api/matches/:id/result | Yes | Input match result |
| GET | /api/groups/:id/standings | No | Standings for one group |
| GET | /api/standings | No | Standings for all groups |
| POST | /api/tournament/setup | Yes | Generate group stage schedule |
| POST | /api/tournament/advance | Yes | Generate knockout bracket |
| GET | /api/bracket | No | View knockout bracket |
| DELETE | /api/tournament/reset | Yes | Reset all match results |
| GET | /api/teams/:id/stats | No | Team aggregate statistics |

## Tech Stack

- **Backend**: Node.js + Express
- **ORM**: Prisma with SQLite
- **Auth**: JSON Web Token (JWT)
- **Frontend**: HTML, CSS, JavaScript (vanilla)
