# Saim Portfolio Replica

Personal portfolio with a public site and admin panel.

## Stack

- Frontend: React, Vite, Tailwind CSS, Framer Motion
- Backend: Netlify Functions (`/api/*`)
- Database / Auth / Storage: Supabase

## Local development

```bash
npm install
npm run dev:netlify
```

Netlify Dev serves the site and `/api` locally at `http://localhost:8888`.

## Admin

1. Create a user in Supabase Auth.
2. Insert that user's id into `public.admin_users`.
3. Open `/admin` and sign in.

## Environment

Copy `.env.example` to `.env` and set `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
