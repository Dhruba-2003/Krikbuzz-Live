# Krikbuzz Live

[Open the live match centre](https://krikbuzz-production-4998ef2e.up.railway.app) · [Health check](https://krikbuzz-production-4998ef2e.up.railway.app/api/health) · [Architecture](ARCHITECTURE.md)

Follow a simulated India vs Australia T20 with fictional players. The public match centre shows the score, legal overs, run rate, batting and bowling figures, over history and a filterable delivery feed. Sign up or sign in for a fan account.

## Local development

Use Node 24 or 26. From the project root run npm ci and npm run dev. Open http://localhost:5173. The API runs on port 4000.

Copy [.env.example](.env.example) to the ignored `.env` at the repository root for custom settings. Keep the template blank for credentials. Set `PORT` to change the default 4000 for both the API and Vite's development proxy. Restart both processes after editing it. Without MONGODB_URI, development starts a local MongoDB replica set with storage under .local/db. The first launch may download MongoDB. Without JWT_SECRET, local sessions expire on restart.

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

The client reconnects with its last applied sequence. The server buffers new deliveries while it streams the stored gap, flushes that buffer and sends sync_complete. The UI only marks the connection live after checking the cursor. Commentary starts with the recorded outcome and updates asynchronously when Gemini is configured.

## Day 3 fan features

Sign in to predict runs for the next over. The first delivery locks that over, even a wide or no-ball. Totals include extras. Exact picks earn 10 points, adjacent picks earn 3 and other picks earn 0. Incomplete overs are void. Each simulated match starts a new leaderboard. The Predict tab shows your recent picks and rankings.

- POST /api/matches/demo/predictions accepts innings, over and bucket (0-5, 6-10 or 11+). Innings and overs start at 1. A cycle can be supplied to reject stale picks. Duplicate or closed picks return HTTP 409.
- GET /api/matches/demo/leaderboard and GET /api/matches/demo/predictions/me return standings and authenticated pick history.
- GET /api/matches/demo/chat returns the latest 60 approved messages. POST to the same URL with text up to 300 characters. Sign-in is required for posting. The limit is five attempts per rolling ten seconds per account (HTTP 429). Abuse returns HTTP 422.
- The match socket sends chat and leaderboard events alongside deliveries. Only ball events advance the delivery cursor.

Set GEMINI_API_KEY and optionally GEMINI_MODEL in the server environment for AI moderation. Message text is sent to Gemini for classification after local screening. Without a key, development uses a limited local filter. Production rejects new chat submissions when moderation is unavailable (HTTP 503). No credentials belong in Git.

## Day 4 AI and offline viewing

- POST /api/matches/demo/ask accepts {"question":"Who is the top scorer?"} and returns answer and seq. Try last over, current partnership, boundaries, chase requirements or a player’s full name. Gemini classifies questions. The server computes figures from the saved state or a sequence-bounded database query. Unsupported requests are declined.
- GET /api/matches/demo/summaries returns the two most recent completed innings, each with three highlights. Open the highlights in Match centre after an innings ends.
- When GEMINI_API_KEY is set, each new delivery creates a persistent job alongside the ball. Two background workers compose a one-line call from verified fragments. Gemini selects fragment indexes. Workers reuse validated index pairs for matching outcomes, available endings, innings and sixth-ball status until restart. The reusedPattern flag identifies these calls. Names, scores and overs always come from the individual delivery. Gemini also selects and orders verified recap facts. The socket publishes commentary and innings_summary events separately. Workers lease jobs for 30 seconds and attempt them up to five times. Monitor the jobs collection and provider quotas.
- Without a key, templates, recorded summaries and local question matching remain available. The automated tests simulate provider output and never require a live key.

### Offline scorecard

Run npm run build and npm start. If the development server is already running, use the built app at http://localhost:4000 after building. Vite on port 5173 does not install a service worker. Use HTTPS on a hosted domain.

Visit online first, wait for Live, then install from a supporting browser or reload offline. The service worker caches only public files. IndexedDB saves the public scorecard and current match deliveries. The offline view shows the last delivery time, disables live actions and replays missed balls when the connection returns.

## Checks and hosting

Run npm test for scoring, authentication, admin permissions, restart recovery and ordered replay across 50 local sockets. Use one always-on server instance and enable WebSocket upgrades on /ws. Run npm run build followed by npm start to serve the compiled site on port 4000. For production configure MONGODB_URI and a random JWT_SECRET of at least 32 characters. Keep credentials outside Git.

### Railway deployment

1. Connect the main branch at the repository root. Railway uses the Dockerfile and railway.json. Let the platform supply PORT. The app trusts one ingress proxy when RAILWAY_ENVIRONMENT_ID is present.
2. In the service variables, set MONGODB_URI with the target database name, JWT_SECRET, GEMINI_API_KEY and optionally GEMINI_MODEL. Give the database user read/write access to that database and authorize the service's outbound address in Atlas. Use an isolated database for local development.
3. Stop other simulators using the same database before starting this service. An existing admin account persists in MongoDB. Only supply ADMIN_EMAIL and ADMIN_PASSWORD when creating an administrator.
4. Generate an HTTPS domain. Check that /api/health returns `{"status":"ok"}`. Open a private browser window and verify the score advances, then register a fan and test a prediction, a chat message and a question. Inspect the commentary source and try reloading offline after the first online visit.
5. Run the socket measurement below from a machine close to the hosting region. A successful health check alone does not confirm ongoing database connectivity or provider capacity.

## Evaluation and walkthrough

- [Architecture and trade-offs](ARCHITECTURE.md) covers replay, transaction boundaries, AI grounding and scaling to 100,000 fans.
- **Test login** — Start as a guest. Use Sign in → Create account with a fresh test email and an 8–128 character password. Sign out and back in with that pair. No shared administrator password is published.
- **Feature status** — The simulator, reconnect replay, fan predictions, standings, chat, match questions, innings recaps and offline scorecard are implemented. An isolated live Gemini check generated commentary, accepted a friendly chat message, blocked harassment with HTTP 422 and returned the recorded top scorer. An earlier provider timeout caused HTTP 503 on chat. Redis multi-instance fan-out, push notifications and voice input are outside this release.
- **AI usage log** — Codex assisted with implementation, UI revisions, automated tests and documentation. Gemini receives submitted chat text for moderation, questions for intent selection and recorded match facts for commentary and recaps. Provider tests use controlled responses.

### Reproduce the WebSocket measurement

On 27 December 2026 (IST), the Singapore Railway deployment at commit `12757b6` delivered 122 consecutive balls to each of 50 clients in a 307-second run. All 6,100 events arrived in order, and the replacement socket replayed the gap and resumed live delivery. Corrected latency was 373 ms at p50, 537 ms at p95, 642 ms at p99 and 1,234 ms at maximum. The raw maximum was 1,770 ms. The fastest clock sample had 110 ms round-trip time and a server-minus-client offset of −536 ms. **The run failed the strict maximum of under one second.** The same workload against a local server using Atlas previously reached a maximum of 694 ms.

With the app running, execute npm run test:load from the root in a separate terminal. The default is 50 clients and 122 deliveries per client, roughly five minutes. Set BASE_URL to the authorized deployment origin for a hosted run. Set BALLS to a smaller positive integer for a smoke test. Synchronize server and client clocks before measuring a remote deployment.

The script measures milliseconds from the simulator's event timestamp to client receipt. It estimates server clock offset from the fastest of eight health requests and reports round-trip time, offset, raw maximum and corrected percentiles. Asymmetric network delays can bias the estimate. It fails on sequence gaps, duplicates, early disconnects, timeouts, negative latency or any corrected delivery taking at least one second. Local results do not establish public-link performance.

After the timed deliveries, the test opens a replacement socket up to ten sequences behind. It verifies consecutive replay through the original cursor, waits for sync_complete and checks the next live ball. Replay latency is excluded from the live percentiles.
