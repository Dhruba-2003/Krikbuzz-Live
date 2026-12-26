# Match centre architecture

```mermaid
flowchart LR
  React -->|REST| Express
  React --> IndexedDB
  Express --> Mongo[(MongoDB replica set)]
  Timer --> Simulator
  Express -->|Admin| Simulator
  Simulator -->|Atomic delivery and settlement| Mongo
  Simulator -->|Committed ball| Hub
  Mongo -->|Replay| Hub
  Hub -->|WebSocket| React
  Mongo --> Worker
  Worker --> Gemini
  Worker -->|Verified commentary and highlights| Mongo
  Worker --> Hub
  Express -->|Intent and moderation| Gemini
```

The npm workspaces are client (React and Vite), server (Express and Mongoose), and shared (cricket rules and prediction windows). The root owns the lockfile, test runners and development commands. Production serves client/dist from Express.

## Ordering and replay

Users store normalized unique emails, Argon2id hashes and roles. The demo match holds the current game cycle, sequence and innings frames. Balls use a unique sequence across cycles. A new local database starts with 36 simulated deliveries. A single queue serializes the timer and admin actions. Each MongoDB transaction conditionally advances the snapshot, inserts the delivery, settles predictions and records applicable jobs. Only committed deliveries are broadcast.

A socket buffers live messages before reading through a captured sequence boundary. The hub streams the missing records in ascending order, flushes the buffer and sends sync_complete. Ping/pong detects dead peers. Slow consumers are disconnected to bound memory. React retains the last applied sequence, ignores duplicates, reconnects on gaps and refreshes secondary data. IndexedDB saves the scorecard and cycle deliveries. Cache Storage contains only the compiled shell and public assets.

## Rules and consistency

Six legal balls complete an over. Wides and no-balls are single extras. No-balls trigger a free hit. Dismissals are bowled. A new cycle follows the chase or innings limit. Prediction windows use the number of started overs so a wide locks the over. A submission writes the match inside its transaction to conflict with simultaneous deliveries. The unique match, cycle, innings, over and user index prevents duplicates. Only pending picks settle. Incomplete and unplayed overs are void. The leaderboard aggregates current-cycle points, correct count and earliest entry.

Approved messages are stored per match. A single-process rolling limiter caps submissions per account. AI jobs have a due time, lease and bounded attempts. Recaps keep a sequence and innings identifier. No model output can change scores.

## Scaling

This release runs one replica. Sequence checks guard against stale updates but do not elect a leader. At 100,000 fans socket memory, outbound throughput, reconnect bursts and fan prediction contention on the match document are likely bottlenecks. Separate the simulator with a leader lease, scale hubs behind a load balancer, publish committed events through Redis, retain MongoDB for replay, distribute rate limits and batch rankings. Monitor connection counts, event-loop delay, delivery percentiles, replay lag, failed jobs and database growth. Historical balls require a storage plan.

## Grounding and failure modes

The question handler takes the last committed match snapshot and binds the answer to its sequence. For example, the leading scorer comes from the maximum runs in recorded batting figures. Partnership reads are bounded by the same sequence. Gemini can select a supported question type. The server alone formats the numeric response.

The worker accepts only indexes into recorded commentary fragments and highlight facts. Three distinct highlights are required. A model timeout leaves the score visible with factual fallback text. Production chat returns HTTP 503 if moderation cannot complete.

## Deployment boundary

Use one always-on application process and a MongoDB replica set that supports transactions. The browser uses the same origin for REST and WebSockets in production. Vite proxies both during development. HTTPS enables the offline service worker outside localhost.
