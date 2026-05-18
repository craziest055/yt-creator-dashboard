# YouTube Creator Dashboard v2
### Kids · Education · Entertainment · Lifestyle & Fitness

A full-featured YouTube management dashboard you can access from your phone browser.  
Deployed free on Render.com — no terminal needed after first setup.

---

## What It Does

| Feature | Details |
|---|---|
| **OAuth Login** | Connect your YouTube channel securely via Google |
| **Channel Dashboard** | Subscribers, views, video count, recent uploads |
| **Video Manager** | List videos with stats, thumbnails, copy links |
| **Video Upload** | Upload from any device, set title/description/privacy |
| **Analytics** | 7-day, 28-day, monthly, or custom date ranges |
| **Content Planner (AI)** | 4 niche planners — generate titles, descriptions, tags, pinned comments, Shorts captions |

### Content Planner Niches
- 🧒 **Kids & Family** — safe, YouTube Kids compliant, age-targeted metadata
- 📚 **Education & Tutorials** — structured, SEO-focused, with timestamps
- 🎭 **Entertainment & Vlogs** — hook-driven, clickable, trending formats
- 💪 **Lifestyle & Fitness** — motivating, results-focused, community-building

---

## Deployment on Render (Free, Phone-Accessible)

### Step 1 — Put the Code on GitHub

You'll need a computer for this one-time step.

1. Create a free account at [github.com](https://github.com)
2. Create a new repository called `yt-creator-dashboard`
3. Upload all the project files to the repo (drag and drop in the GitHub web UI works)

Or with Git on your computer:
```bash
cd yt-dashboard-v2
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/yt-creator-dashboard.git
git push -u origin main
```

### Step 2 — Deploy on Render

1. Go to [render.com](https://render.com) and sign up (free)
2. Click **New → Web Service**
3. Connect your GitHub account and select the `yt-creator-dashboard` repo
4. Configure:
   - **Name:** `yt-creator-dashboard`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
5. Click **Create Web Service**
6. Wait ~2 minutes for the first deploy
7. You'll get a URL like: `https://yt-creator-dashboard.onrender.com`

> ⚠️ **Important:** Note this URL — you'll need it for the next steps.

---

## Google Cloud Setup

### Step 1 — Create a Project

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project named `yt-creator-dashboard`

### Step 2 — Enable APIs

In your project, go to **APIs & Services → Library** and enable:
- **YouTube Data API v3**
- **YouTube Analytics API**

### Step 3 — Create OAuth Credentials

1. Go to **APIs & Services → Credentials**
2. Configure the **OAuth consent screen** first:
   - User Type: **External**
   - App name: `YouTube Creator Dashboard`
   - Add your email as test user
   - Scopes: add all 4 YouTube scopes
3. Back to **Credentials → Create Credentials → OAuth Client ID**:
   - Application type: **Web application**
   - Authorized redirect URIs — add **both**:
     ```
     http://localhost:8080/oauth2callback
     https://your-app-name.onrender.com/oauth2callback
     ```
     (replace `your-app-name` with your actual Render URL)
4. Copy your **Client ID** and **Client Secret**

> ⚠️ Client ID ends with `.apps.googleusercontent.com`  
> ⚠️ Client Secret starts with `GOCSPX-`  
> Do NOT mix them up — it causes `invalid_client` errors.

---

## Set Environment Variables on Render

1. In Render, open your web service
2. Go to **Environment** tab
3. Add these variables:

| Key | Value |
|---|---|
| `GOOGLE_CLIENT_ID` | `123456...apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | `GOCSPX-...` |
| `GOOGLE_REDIRECT_URI` | `https://your-app-name.onrender.com/oauth2callback` |
| `SESSION_SECRET` | Any long random string |
| `DB_PATH` | `./backend/db/dashboard.sqlite` |

4. Click **Save Changes** — Render will redeploy automatically

---

## Local Development (Optional)

```bash
# Copy env file
cp .env.example .env
# Fill in .env with your credentials (use localhost redirect URI)

# Install and run
npm install
npm run dev

# Open
open http://localhost:8080
```

---

## File Structure

```
yt-dashboard-v2/
├── backend/
│   ├── server.js               ← Express entry point
│   ├── auth/
│   │   └── googleOAuth.js      ← OAuth2 client
│   ├── routes/
│   │   ├── authRoutes.js       ← /api/auth/*
│   │   ├── youtubeRoutes.js    ← /api/youtube/*
│   │   ├── analyticsRoutes.js  ← /api/analytics
│   │   └── uploadRoutes.js     ← /api/upload
│   ├── services/
│   │   ├── youtubeService.js
│   │   ├── analyticsService.js
│   │   └── tokenService.js
│   └── db/
│       └── database.js         ← SQLite (auto-created)
├── frontend/
│   └── public/
│       └── index.html          ← Complete single-page UI
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Error Reference

| Error | Cause | Fix |
|---|---|---|
| `invalid_client` | Wrong CLIENT_ID or CLIENT_SECRET | Check env vars — don't swap them |
| `redirect_uri_mismatch` | Redirect URI not in Google Console | Add your Render URL to authorized URIs |
| `access_denied` | Clicked Deny | Try again, click Allow |
| `quotaExceeded` | Daily API limit reached | Resets at midnight Pacific Time |
| `CHANNEL_NOT_FOUND` | Google account has no YouTube channel | Create a YouTube channel first |
| App crashes on start | Missing env vars | Check all 5 are set in Render |

---

## Important Notes

- **Free Render tier** spins down after 15 min of inactivity — first load after idle takes ~30 seconds
- **SQLite on Render free tier** resets when the service restarts — upgrade to a paid tier or use an external DB for production use
- For persistent token storage on free Render, consider adding a free PostgreSQL database
- YouTube upload from mobile works, but large files need a stable connection

---

## YouTube API Quotas (Free Tier)

| Action | Units |
|---|---|
| Read channel info | 1 |
| List videos | 1/video |
| Upload video | 1,600 |
| Analytics query | 1 |

Daily limit: **10,000 units** — resets midnight Pacific Time.
