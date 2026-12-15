# PrepForge

**Practice smarter. Interview better.**

PrepForge is a full-stack, AI-powered interview preparation platform built with React, Tailwind CSS, Google Gemini, Supabase, and Vercel Serverless Functions. It helps students and engineers practice realistic Technical, Behavioral (STAR), and System Design interviews with strict HR-style scoring, resume intelligence, and personal analytics.

---

## Key Features

### Interactive Mock Interview Room (`/setup` → `/interview`)
- **15+ Preset Roles + Custom Roles**: Supports Frontend, Backend, Full Stack, React, Java, Python, Data, ML, DevOps, Cloud, Cybersecurity, QA, Business Analyst, Product Manager, or any custom role.
- **4 Interview Styles & 4 Company Tracks**: Choose `Technical`, `Behavioral (STAR)`, `System Design`, or `Mixed`, calibrated for `Standard`, `FAANG / Big Tech`, `Early-Stage Startup`, or `Campus / Fresher` expectations.
- **Voice, Text & Code Editor Modes**: Answer via Web Speech API (`SpeechRecognition`), listen to questions with Text-to-Speech (`speechSynthesis`), or write code in a monospace editor (`JavaScript`, `TypeScript`, `Python`, `Java`, `SQL`) with `Tab` indentation.
- **Real-Time Assistance & Tracking**: Per-question elapsed stopwatch, optional countdown timers (`Untimed`, `2 min`, `3 min`), AI Hints, dynamic AI Follow-Up probing, and question bookmarking.
- **Resume & JD Context**: Upload `.pdf`, `.txt`, or `.md` resumes (parsed client-side via `pdfjs-dist`) or paste job descriptions to tailor questions to your actual projects.

### Strict AI Evaluation & Study Roadmap (`/result`)
- **Strict HR & Principal Engineer Grading**: Evaluates responses on a `0–100` overall scale plus `Technical Knowledge`, `Communication`, and `Problem Solving` (`0–10`) using Gemini JSON mode—with deterministic zero-score enforcement for empty, placeholder, or gibberish answers.
- **Ideal Sample Answers & Exports**: Side-by-side comparison of your answer vs. an ideal answer, **Copy Report**, **Download Markdown (`.md`)**, and **Export PDF** (`@media print`).
- **7-Day Skill Gap Study Plan**: Generates a personalized 7-day revision roadmap targeting your lowest-scoring areas.

### AI Mentor & ATS Resume Intelligence (`/mentor`)
- **Interactive Mentor Chat**: Upload a resume and ask for bullet-point rewrites, project critiques, or clear first-principles explanations of any technical/behavioral topic.
- **ATS & Job Description Match Analyzer**: Scores your resume (`0–100%`) against a target role or Job Description, highlighting matched skills, missing keywords, recommended fixes, and rewritten bullets.

### Personal Dashboard, History & Virality (`/dashboard`, `/history`, `/questions`, `/share/:id`)
- **Analytics Dashboard**: Circular average score gauge, score progression chart, skill averages, readiness breakdown by interview track, weekly practice goal tracker, and an 18-week GitHub-style practice activity heatmap.
- **Curated Question Bank**: Searchable flashcard-style bank across 15 roles and 3 difficulty tiers with bookmarked question review and one-click **Practice Bookmarked** sessions.
- **Shareable Scorecards & Peer Challenges**: Publish read-only scorecards (`/share/:id`) and share peer challenge links (`/setup?challenge=...`) so friends can take the exact same set of questions.

### Production Reliability & Security
- **Serverless AI Proxy (`/api/gemini`)**: Keeps Gemini API keys server-side on Vercel.
- **Multi-Key Rotation & Caching**: Round-robin rotation across multiple Gemini API keys with automatic cooldowns on rate limits, local response caching, and a curated fallback question bank.
- **Supabase Auth & Postgres RLS**: Supports Google OAuth and Email/Password authentication, with Row-Level Security (`interview_sessions` and `user_preferences`) syncing history, bookmarks, and settings across devices.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, React Router v7 (`React.lazy` code splitting), Tailwind CSS v4 |
| **Browser APIs & Parsing** | Web Speech API (`SpeechRecognition`, `speechSynthesis`), `pdfjs-dist` |
| **Backend & AI** | Vercel Serverless Functions (`api/gemini.js`), Google Gemini (`gemini-2.5-flash-lite`) |
| **Auth & Database** | Supabase Auth (Google OAuth + Email), Supabase PostgreSQL with Row-Level Security (RLS) |
| **Deployment** | Vercel |

---

## Project Structure

```text
├── api/
│   └── gemini.js                 # Vercel serverless Gemini proxy with multi-key rotation
├── public/
│   └── prepforge-icon.svg        # Custom PrepForge brand icon
├── supabase/
│   └── schema.sql                # PostgreSQL schema, grants, and RLS policies
├── src/
│   ├── Components/               # Navbar, Footer, Hero, Features, HowItWorks, BrandLogo
│   ├── Context/
│   │   └── AuthContext.jsx       # Supabase auth state & OAuth/email helpers
│   ├── Data/                     # Roles, Difficulties, QuestionCount, Fallback Questions/Answers
│   ├── Pages/                    # Home, Setup, Interview, Result, Dashboard, History, QuestionBank, Mentor, ShareReport, Auth, Settings
│   └── Services/                 # Gemini.js, Supabase.js, HistoryStorage.js, UserDataStorage.js, ResumeParser.js
├── index.html
├── package.json
└── vercel.json                   # SPA rewrites + /api routing
```

---

## Getting Started

### 1. Clone & Install

```bash
git clone https://github.com/VedanshMahto07/prepforge.git
cd prepforge
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the project root:

```env
# Supabase (public client keys)
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-publishable-key

# Gemini API keys (comma-separated for automatic rotation)
GEMINI_API_KEYS=your-gemini-key-1,your-gemini-key-2
VITE_GEMINI_API_KEYS=your-gemini-key-1,your-gemini-key-2
```

### 3. Set Up Supabase

1. Open your **Supabase Dashboard → SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql).
2. In **Authentication → Providers**, enable **Email** and **Google** (optional).
3. In **Authentication → URL Configuration**, add `http://localhost:5173/**` and your production Vercel URL under **Redirect URLs**.

### 4. Run Locally

```bash
npm run dev
```

### 5. Build for Production

```bash
npm run build
npm run lint
```

---

## Deploying to Vercel

1. Push the repository to GitHub and import it in **Vercel**.
2. In **Vercel → Project Settings → Environment Variables**, add:
   - `GEMINI_API_KEYS` *(Secret — server-side only)*
   - `VITE_SUPABASE_URL` *(Config)*
   - `VITE_SUPABASE_ANON_KEY` *(Config)*
3. Deploy — `vercel.json` automatically routes `/api/*` to serverless functions and handles SPA client routing.

---

## Author

**Vedansh Mahto**  
- GitHub: [@VedanshMahto07](https://github.com/VedanshMahto07)  
- LinkedIn: [Vedansh Mahto](https://www.linkedin.com/in/vedansh-mahto-948658366/)
