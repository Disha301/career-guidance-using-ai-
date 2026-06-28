# CareerOS AI

> **AI-powered career discovery platform** — assess users, parse resumes, generate career recommendations, analyze skill gaps, create personalized roadmaps, run mock interviews, track progress, and export everything as a PDF report.

Built with **Node.js**, **Express**, **MongoDB**, **OpenAI**, **PDFKit**, and a vanilla JS frontend with a glassmorphic dark UI.

---

## ✨ Features

- 🔐 **Authentication** — JWT + bcrypt, persistent sessions, role-based admin
- 📄 **Resume Intelligence** — PDF upload, AI-powered extraction of skills, projects, education, experience, certifications. Every upload preserved.
- 🔁 **Resume Comparison** — AI diffs two resumes, returns improvement score
- 🧭 **10-Step Career Assessment** — multi-step form with full history
- 🎯 **AI Career Recommendations** — top role matches with growth/demand/difficulty
- 🧩 **Skill Gap Analysis** — missing skills, technologies, certifications, projects, interview topics
- 🗺️ **6-Month Personalized Roadmap** — topics, projects, resources, trackable milestones
- 🎤 **AI Mock Interviews** — technical, behavioral, scenario, system design, HR — 3 difficulty levels
- 📊 **AI Interview Evaluation** — 5-criteria scoring + strengths/weaknesses/suggestions per answer
- 📈 **Progress Analytics** — Chart.js dashboards for interview scores, skill growth, roadmap %, readiness
- 📑 **PDF Report Export** — multi-section downloadable PDF via PDFKit
- 👑 **Admin Dashboard** — users, resumes, assessments, popular careers, top skill gaps

---

## 📁 Folder Structure

```
careeros-ai/
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── assessment.html
│   ├── career-report.html
│   ├── roadmap.html
│   ├── resume-history.html
│   ├── interview.html
│   ├── progress.html
│   ├── admin.html
│   └── assets/
│       ├── css/   (main.css, dashboard.css, assessment.css, interview.css)
│       └── js/    (auth.js, dashboard.js, assessment.js, resume.js, report.js,
│                   interview.js, roadmap.js, progress.js, admin.js)
├── backend/
│   ├── server.js
│   ├── config/         (db.js, openai.js)
│   ├── middleware/     (authMiddleware.js, errorHandler.js)
│   ├── models/         (User, Resume, Assessment, CareerReport, Roadmap,
│   │                    MockInterview, LearningProgress)
│   ├── controllers/    (auth, resume, assessment, report, roadmap,
│   │                    interview, progress, admin)
│   ├── routes/         (matching route files)
│   ├── services/       (resumeParserService, careerRecommendationService,
│   │                    skillGapService, roadmapService, interviewService,
│   │                    pdfService)
│   └── uploads/        (resumes/, generated-reports/)
├── .env.example
├── package.json
└── README.md
```

---

## ⚙️ Prerequisites

- **Node.js 18+**
- **MongoDB 5+** (local install or MongoDB Atlas)
- An **OpenAI API key** (optional — app works in fallback mode without it)

---

## 🚀 Installation

```bash
# 1. Clone or unzip the project
cd careeros-ai

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env and set MONGODB_URI, JWT_SECRET, OPENAI_API_KEY

# 4. Start MongoDB (if local)
# macOS:    brew services start mongodb-community
# Linux:    sudo systemctl start mongod
# Windows:  net start MongoDB
# Or use MongoDB Atlas and paste the connection string into MONGODB_URI

# 5. Start the dev server
npm run dev

# 6. Open the app
# → http://localhost:5000
```

For production:

```bash
npm start
```

---

## 🔐 Environment Variables

See `.env.example`:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/careeros_ai
JWT_SECRET=replace_me_with_a_long_random_string_at_least_32_chars
JWT_EXPIRES_IN=7d
OPENAI_API_KEY=sk-your-openai-key-here
OPENAI_MODEL=gpt-4o-mini
NODE_ENV=development
CLIENT_URL=http://localhost:5000
```

> **Note:** If `OPENAI_API_KEY` is missing or invalid, AI features automatically fall back to deterministic responses so the app stays usable for demos and tests.

---

## 👑 Creating an Admin User

1. Register a normal user through the UI.
2. Open the MongoDB shell:
   ```bash
   mongosh
   use careeros_ai
   db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
   ```
3. Log out and log back in — the Admin link will appear in the navbar.

---

## 🔌 API Documentation (Summary)

All routes are under `/api`. Auth-protected routes require an `Authorization: Bearer <token>` header (the frontend handles this automatically).

### Auth
| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account (name, email, password) |
| POST | `/api/auth/login` | Login (email, password) |
| POST | `/api/auth/logout` | Clear cookie |
| GET  | `/api/auth/me` | Current user |

### Resumes
| Method | Path | Description |
|---|---|---|
| POST | `/api/resumes/upload` | Upload PDF (multipart, field: `resume`) |
| GET  | `/api/resumes?page=&limit=&search=` | List resumes |
| GET  | `/api/resumes/:id` | Get one resume |
| GET  | `/api/resumes/:id/download` | Download PDF |
| POST | `/api/resumes/compare` | Compare two `{ resumeIdA, resumeIdB }` |

### Assessments
| Method | Path | Description |
|---|---|---|
| POST | `/api/assessments` | Submit new assessment |
| GET  | `/api/assessments?page=&limit=` | List |
| GET  | `/api/assessments/:id` | Get one |

### Career Reports
| Method | Path | Description |
|---|---|---|
| POST | `/api/reports/generate` | `{ assessmentId, careerGoal }` |
| POST | `/api/reports/skill-gap` | `{ targetRole }` |
| GET  | `/api/reports?page=&limit=` | List |
| GET  | `/api/reports/:id` | Get one |
| GET  | `/api/reports/:id/pdf` | Download PDF report |

### Roadmaps
| Method | Path | Description |
|---|---|---|
| POST  | `/api/roadmaps/generate` | `{ targetRole }` |
| GET   | `/api/roadmaps` | List |
| GET   | `/api/roadmaps/:id` | Get with progress |
| PATCH | `/api/roadmaps/:id/progress` | `{ milestone, completed }` |

### Mock Interviews
| Method | Path | Description |
|---|---|---|
| POST | `/api/interviews/generate` | `{ targetRole, difficulty }` |
| POST | `/api/interviews/:id/submit` | `{ answers: [{questionIndex, answer}] }` |
| GET  | `/api/interviews?search=&page=&limit=` | List |
| GET  | `/api/interviews/:id` | Get one |

### Progress
| Method | Path | Description |
|---|---|---|
| GET | `/api/progress/overview` | Counts, readiness, latest items |
| GET | `/api/progress/charts` | Chart series for interviews, skills, roadmap, assessments |

### Admin (admin role required)
| Method | Path | Description |
|---|---|---|
| GET | `/api/admin/stats` | System statistics & aggregations |
| GET | `/api/admin/users?page=&search=` | Paginated user list |

---

## 🛠 Troubleshooting

**MongoDB connection error**
→ Ensure MongoDB is running locally (`mongosh` should connect), or that your Atlas `MONGODB_URI` includes the password and database name.

**OpenAI errors / no AI output**
→ The app will fall back to deterministic responses. Set `OPENAI_API_KEY` to a valid `sk-...` value to enable real AI.

**PDF upload fails**
→ Only PDFs are accepted, max 10MB. Make sure you're submitting `multipart/form-data` (the frontend handles this).

**Port already in use**
→ Change `PORT` in `.env`.

**JWT expired / 401 after some time**
→ Token TTL is `JWT_EXPIRES_IN` (default 7d). Log in again.

---

## 📜 License

MIT — do whatever you like, just keep the notice.

---

## 🙏 Credits

- [Express.js](https://expressjs.com)
- [Mongoose](https://mongoosejs.com)
- [OpenAI Node SDK](https://github.com/openai/openai-node)
- [PDFKit](https://pdfkit.org)
- [Chart.js](https://www.chartjs.org)
- [Inter font](https://rsms.me/inter/) by Rasmus Andersson

Built with ❤️ for job-seekers everywhere.
