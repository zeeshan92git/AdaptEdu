# AdaptEdu client

React 18 + TypeScript + Vite. Light/dark theme (saved in localStorage), routes:
`/login`, `/register`, `/dashboard`, `/topics`, `/topics/:topicId`, `/quizzes`,
`/quizzes/:topicId` (add `?testMode=true` on t3 for the test pack), `/help`, `/teacher` (teacher only).

```bash
cp .env.example .env   # VITE_API_URL empty for local dev, VITE_FEEDBACK_URL = your Google Form
npm install
npm run dev            # http://localhost:5173 (proxies /api to http://localhost:5000)
npm run build
```
