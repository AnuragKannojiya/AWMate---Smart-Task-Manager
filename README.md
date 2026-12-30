# Smart Task Manager

A task management app with individual user accounts: React (Vite) dashboard, Express API, Supabase Postgres + Supabase Auth.

## Structure
- `server/` - Express API: auth (register/login/logout), task CRUD, status + priority management, request validation
- `client/` - React dashboard: task creation, priority/status display, edit/delete, filters
- `server/db/schema.sql` - Users (profiles) + Tasks tables with Row Level Security

## Setup
1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in the Supabase dashboard, paste `server/db/schema.sql`, and run it.
3. For instant signups during development: **Authentication -> Sign In / Providers -> Email** and turn OFF "Confirm email".
4. Copy `server/.env.example` to `server/.env` and fill in your Project URL and secret key (Dashboard -> Project Settings -> API).
5. Install and run:
   ```bash
   cd server && npm install && npm run dev   # API on http://localhost:3001
   cd client && npm install && npm run dev   # App on http://localhost:5173
   ```

## Security
- Passwords and sessions are handled by Supabase Auth; every API request carries a JWT that the server verifies.
- Task queries always filter by `user_id`, so users can only access their own tasks.
- Row Level Security policies protect the data even from direct anon-key access.
- Logout revokes the session server-side and clears the token client-side.
