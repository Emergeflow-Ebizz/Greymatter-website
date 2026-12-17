# Grey Matter landing page

The public landing page with a waiting list. It stands alone: it shares no code, login or
database with `DoCore-web` and `DoCore-backend`.

## Run it locally

    npm install
    npm run dev

Opens at http://localhost:3002. Addresses go to the `greymatter_waitlist` database in the local
Docker Postgres. Create it once:

    docker exec docore-backend-postgres-1 createdb -U medscribe greymatter_waitlist

## See who has joined

    npm run -s waitlist > waitlist.csv

Set `WAITLIST_DATABASE_URL` first to read the live list.

## Deploy on Vercel

1. New project with the root directory set to `GreyMatter-Landing` (framework: Vite).
2. Add the environment variable `WAITLIST_DATABASE_URL`: a Postgres URL for the waiting list.
   The table is created on the first sign-up.

## Parts

- `src/components/Landing.jsx`: the page. `WaitlistForm.jsx`: the email form.
- `src/components/templates`, `src/lib`: the sample slides, copied from the web app.
- `api/waitlist.js`: saves an address. `tests/`: its tests (`npm test`).
