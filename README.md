# Krikbuzz Live

Day 1 brings together a React and Vite frontend, Express API and MongoDB account storage. Fans can create accounts, sign in and sign out. The server verifies bearer tokens and account roles.

## Local development

Use Node 24 or 26. From the project root run npm ci and npm run dev. Open http://localhost:5173. The API runs on port 4000.

Copy .env.example to .env for custom settings. Without MONGODB_URI, development starts a local MongoDB replica set with storage under .local/db. The first launch may download MongoDB. Without JWT_SECRET, local sessions expire on restart.

To seed an administrator, set ADMIN_EMAIL and ADMIN_PASSWORD to a new account before starting the server. Remove those settings after provisioning. Public signup always assigns the fan role.

## API

- GET /api/health
- POST /api/auth/signup accepts name, email and password.
- POST /api/auth/login accepts email and password.
- GET /api/auth/me returns the signed-in user with bearer authentication.

## Checks and hosting

Run npm test for the isolated authentication test. Run npm run build followed by npm start to serve the compiled site on port 4000. For production configure MONGODB_URI and a random JWT_SECRET of at least 32 characters. Keep credentials outside Git.
