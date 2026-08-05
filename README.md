# agriculture-predictive-operations

Agriculture predictive operations platform with a Node.js/Express backend and React frontend.

## Project structure

- `backend/` — REST API (Express, Sequelize, PostgreSQL)
- `frontend/` — React web application

## Backend setup

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

## Frontend setup

```bash
cd frontend
npm install
cp .env.example .env
npm start
```

## Environment

Copy `.env.example` to `.env` in each folder and fill in the required values. Do not commit `.env` files.

## Deploy on Vercel

1. Import the GitHub repo in [Vercel](https://vercel.com/new).
2. Leave the **Root Directory** as `.` (repository root). The included `vercel.json` builds the React app from `frontend/` and serves the Express API from `api/`.
3. Add these environment variables in the Vercel project settings:
   - `JWT_SECRET` — a long random string
   - `ALLOW_ANY_LOGIN` — set to `true` to allow any credentials in demo mode on Vercel
   - `GEMINI_API_KEY` — optional, for AI insights
   - `DATABASE_URL` — optional; omit to use the built-in in-memory demo store
4. Click **Deploy**.

After deployment, the frontend and API run on the same Vercel domain, so login and dashboard buttons work without setting `REACT_APP_API_URL`.
