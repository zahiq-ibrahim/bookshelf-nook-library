# Bookshelf — frontend

Frontend for the Book Library API with email and password sign-in, password recovery, and shareable shelves of colored book spines.

## Setup
1. `bun install`
2. Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` (default `https://d-r4va.onrender.com`, no trailing slash).
3. `bun run dev`, then open the printed URL.

## Notes
- Two HTTP clients (`src/lib/api.ts`): `/api/v1/*` (sends the Bearer token) and the root client for the public `/library/:userId`.
- The backend must allow CORS for this frontend's origin. If it doesn't, the app shows "Cannot reach server".
- The Share button copies a public library link on the same frontend origin you're browsing. A link copied from localhost is available on your computer. In production, set the backend `APP_URL` to the frontend origin for clients that call the share URL endpoint directly.
- The token lives in `localStorage`; logout just deletes it.
