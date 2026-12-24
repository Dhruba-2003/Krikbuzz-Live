# Krikbuzz Live

Follow a simulated India vs Australia T20 with fictional players. The public match centre shows the score, legal overs, run rate, batting and bowling figures, over history and a filterable delivery feed. Sign up or sign in for a fan account.

## Local development

Use Node 24 or 26. From the project root run npm ci and npm run dev. Open http://localhost:5173. The API runs on port 4000.

Copy .env.example to .env for custom settings. Without MONGODB_URI, development starts a local MongoDB replica set with storage under .local/db. The first launch may download MongoDB. Without JWT_SECRET, local sessions expire on restart.

To seed an administrator, set ADMIN_EMAIL and ADMIN_PASSWORD to a new account before starting the server. Remove those settings after provisioning. Public signup always assigns the fan role.

## API

- GET /api/health
- POST /api/auth/signup accepts name, email and password.
- POST /api/auth/login accepts email and password.
- GET /api/auth/me returns the signed-in user with bearer authentication.

- GET /api/matches lists the current demo.
- GET /api/matches/demo and /api/matches/demo/scorecard return the current snapshot and cycle deliveries.
- GET /api/matches/demo/balls?since=42 returns every ball after sequence 42 in order.
- POST /api/matches/demo/simulate triggers one extra delivery for an authenticated administrator.
- WebSocket /ws?matchId=demo&since=42 replays later deliveries before switching to live updates.

## Day 2 match engine

The server starts a fresh database with 36 simulated deliveries. It adds one every 2.5 seconds. Each transaction saves the ball and score together before broadcasting. Wides and no-balls count as extras and do not advance the legal delivery count. The next match starts automatically after a result and sequence numbers continue across restarts and match cycles.

The client reconnects with its last applied sequence. The server buffers new deliveries while it streams the stored gap, flushes that buffer and sends sync_complete. The UI only marks the connection live after checking the cursor. Commentary currently describes recorded outcomes using templates.

## Day 3 fan features

Sign in to predict runs for the next over. The first delivery locks that over, even a wide or no-ball. Totals include extras. Exact picks earn 10 points, adjacent picks earn 3 and other picks earn 0. Incomplete overs are void. Each simulated match starts a new leaderboard. The Predict tab shows your recent picks and rankings.

- POST /api/matches/demo/predictions accepts innings, over and bucket (0-5, 6-10 or 11+). Innings and overs start at 1. A cycle can be supplied to reject stale picks. Duplicate or closed picks return HTTP 409.
- GET /api/matches/demo/leaderboard and GET /api/matches/demo/predictions/me return standings and authenticated pick history.
- GET /api/matches/demo/chat returns the latest 60 approved messages. POST to the same URL with text up to 300 characters. Sign-in is required for posting. The limit is five attempts per rolling ten seconds per account (HTTP 429). Abuse returns HTTP 422.
- The match socket sends chat and leaderboard events alongside deliveries. Only ball events advance the delivery cursor.

Set GEMINI_API_KEY and optionally GEMINI_MODEL in the server environment for AI moderation. Message text is sent to Gemini for classification after local screening. Without a key, development uses a limited local filter. Production rejects new chat submissions when moderation is unavailable (HTTP 503). No credentials belong in Git.

## Checks and hosting

Run npm test for scoring, authentication, admin permissions, restart recovery and ordered replay across 50 local sockets. Use one always-on server instance and enable WebSocket upgrades on /ws. Run npm run build followed by npm start to serve the compiled site on port 4000. For production configure MONGODB_URI and a random JWT_SECRET of at least 32 characters. Keep credentials outside Git.
