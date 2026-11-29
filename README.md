# Strata

Strata is a personal project tracker. You keep a status, labels, and the latest public GitHub activity for the repos you choose, on one shelf.

There is no public project list. Logged-out visitors see the landing page and a sign-in prompt. A signed-in member can open their own projects, or switch the dashboard to Everyone and see what other members track.

![Landing page, with a sample dashboard](docs/images/landing.png)

![A project page, with repos, counts, and the sync button](docs/images/project.png)

## How it works

1. Register with an email, a password, and a GitHub profile link such as `https://github.com/octocat`.
2. Choose which public repos to track. Forks and archived repos stay hidden until you ask for them. You can also paste one repo link.
3. Set a status and labels, then sync commits, pull requests, and issues.

Unlink a repo when you want it off the project. The project itself stays until you delete it from the edit page. Deleting a project also removes its labels, linked repos, and synced activity.

## Run it locally

You need Node.js 20 or newer and a Supabase project.

1. In the Supabase SQL editor, run [`supabase/schema.sql`](supabase/schema.sql). That file creates the tables and the row-level policies. Reads require a signed-in user.
2. If the database was created from an older copy of the schema, also run the files in [`supabase/migrations`](supabase/migrations) in filename order.
3. Copy the env examples and fill them in. Do not commit the real files.

```bash
cp frontend/.env.example frontend/.env.local
cp backend/.env.example backend/.env
```

`GITHUB_WEBHOOK_SECRET` must be at least 16 characters. The backend refuses to boot without it.

4. Install and start both apps, in two terminals:

```bash
cd frontend && npm install && npm run dev
```

```bash
cd backend && npm install && npm run dev
```

The site is at [http://localhost:3000](http://localhost:3000). The backend listens on port 3001 unless `PORT` is set. The frontend proxies `/api/backend/*` to `BACKEND_INTERNAL_URL`.

`npm run lint` in either folder runs the TypeScript check. There is no automated test suite yet.

`npm run build` in `frontend` succeeds before the env files exist. Pages that need the database then show a setup message until `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set.

Next.js is on 14.2.35, the patched release for this major version. Some later security advisories are fixed only in Next 15 or 16.

## Sync

Sync runs on the backend, not in the browser, and only for public repos on your own projects. The first request after the backend has been idle can take about a minute while the service wakes up. The Sync button says so and tries again.

A row marked **unverified** was saved without Sync or a GitHub webhook, so Strata has not checked it against GitHub.

Settings can change the display name, GitHub profile link, and password, or delete the account. Deleting an account removes that profile and the projects on it.

## Layout

- `frontend` is the Next.js app.
- `backend` is the Express service for sync and GitHub webhooks.
- `supabase/schema.sql` is the database.
- `shared/types.ts` is the shared TypeScript shapes.
