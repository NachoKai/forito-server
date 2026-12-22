---
name: Verify
description: Check a change against the running Forito server (real requests, not only tests) before saying it works
---

# Verify a change against the running server

Use this when a change affects API behavior (auth, posts, comments, likes,
saves, notifications, search, uploads, health). Unit tests are not enough:
confirm it with a real request.

1. Start the server from source if it is not already running.

   - Run `yarn start:dev`; it serves http://localhost:5000 and reads the local
     env configuration. Do not read or print `.env` files.
   - Wait for the terminal to show that Nest started, or until
     http://localhost:5000/api/health responds.

2. Call the affected endpoint with `curl` (or an HTTP client).

   - Health check: `curl http://localhost:5000/api/health` must return
     `{"status":"ok", ...}` with the database `up`.
   - For routes that need a user, sign up or log in through `/api/auth` or
     `/api/user` to get a token, then send `Authorization: Bearer <token>`.
   - Surviving restart or a fresh request confirms the flow, not only the
     service method.

3. Try one case that must fail: missing or bad token, another user's private
   post, invalid input, a missing required field. Confirm the API rejects it
   with the expected status code.

4. Show the evidence: paste the command output or response body, with status
   codes. Do not claim the change works without concrete output.

5. If you cannot verify something (MongoDB or ImageKit unavailable, credentials
   missing), say exactly what blocked you instead of skipping it silently.
