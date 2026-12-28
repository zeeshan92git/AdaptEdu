# AdaptEdu

Adaptive learning dashboard for Human-Computer Interaction (MERN: MongoDB, Express, React + TypeScript, Node).

```
client/   React + TypeScript (Vite) frontend, light/dark theme
server/   Express API, Mongoose models, rule engine, seed data
docs/     research, design and prompts
```

## Run locally

Prerequisites: Node 18+, a MongoDB Atlas cluster (or local MongoDB).

```bash
# 1. API
cd server
cp .env.example .env        # fill MONGODB_URI and JWT_SECRET
npm install
npm run seed                # topics, resources, questions, demo accounts
npm run dev                 # http://localhost:5000
npm test                    # rule engine unit tests

# 2. Frontend (new terminal)
cd client
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

Demo accounts (password `adapted123`): `teacher@adapted.edu`, `adaptive@adapted.edu`,
`static@adapted.edu`, `p01`–`p15@adapted.edu`, `return-a@adapted.edu` / `return-s@adapted.edu` (9 days inactive, shows the recap).
Only questions with status `approved` are served; approve reviewed questions with `node seed/approve.js <T1..T8|all>` then re-run `npm run seed`.

## Adaptation rules (`server/src/config/thresholds.js`)
- Quiz score < 60% → topic is added to Focus topics, which moves above Continue learning, with a banner explaining why (Undo / Keep).
- Quiz score ≥ 80% → topic marked completed and collapsed in Progress overview.
- Quizzes pick 10 approved questions per attempt: unseen first, mixed difficulty, and few whose correct option is the longest. Unanswered questions count as wrong.
- 7+ days inactive → "Welcome back" recap with "Continue where I stopped".
- Lock layout stops changes; Reset returns to default order (with confirmation). Static users never see changes.

## Deploy to Vercel (two projects from this repo)
1. **API**: New Vercel project, root directory `server`. Env vars: `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`,
   `CLIENT_URL=https://<your-frontend>.vercel.app` (comma-separate several origins). `server/vercel.json` routes `/api/*` to `api/index.js`.
   In Atlas → Network Access allow `0.0.0.0/0` (Vercel IPs are dynamic).
2. **Frontend**: New Vercel project, root directory `client`, framework Vite. Env vars:
   `VITE_API_URL=https://<your-api>.vercel.app`, `VITE_FEEDBACK_URL=<Google Form link>`. `client/vercel.json` handles page refreshes.
3. Run `npm run seed` once locally against the Atlas database.
