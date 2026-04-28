# ENSSM LMS — Learning Management System

A modern Learning Management System built for **ENSSM** (École Normale Supérieure pour Enseignants des Sourds-Muets), featuring a teacher dashboard and a student portal with real-time quiz statistics.

---

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite |
| Styling | Vanilla CSS (flat design, no shadows) |
| Icons | Lucide React |
| Routing | React Router v6 |
| Backend | Supabase (PostgreSQL + Storage + Realtime) |
| i18n | Custom bilingual context (English / Arabic RTL) |

---

## ✨ Features

### 👨‍🏫 Teacher Dashboard
- Create & manage specialties, courses, lessons
- Upload PDF and PowerPoint files to Supabase Storage
- Full-screen PPTX viewer (Microsoft Office Online embed)
- Create quizzes with multiple-choice questions (30s timer per question)
- **Live statistics** via Supabase Realtime — circular progress charts per quiz
- Custom delete confirmation modals (no browser `confirm()`)
- Role isolation: each teacher only sees their own specialty

### 👨‍🎓 Student Portal
- Browse specialties with dynamic lucide-react icons
- Select a course → view lessons (PDF/PPTX inline + fullscreen mode)
- Take quizzes with countdown timer and auto-advance
- Results page with per-question correction
- Anonymous identity via `localStorage` UUID (no login required)

### 🌐 Bilingual
- English (default) and Arabic (RTL) with one-click toggle
- Language persisted in `localStorage`

---

## 🛠️ Setup

### 1. Clone & install
```bash
git clone <repo-url>
cd enssm
npm install
```

### 2. Configure environment
Create a `.env` file in the project root:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 3. Run Supabase schema
Execute `supabase_schema.sql` in your Supabase SQL editor to create all tables.

### 4. Start dev server
```bash
npm run dev
```

### 5. Build for production
```bash
npm run build
```

---

## 📁 Project Structure

```
src/
├── components/
│   ├── Navbar.jsx          # Top navigation bar with logo & lang switcher
│   └── UI.jsx              # Shared: CircleProgress, StatChip, LiveDot
├── lib/
│   ├── supabase.js         # Supabase client
│   ├── utils.js            # getStudentId, getFileType
│   ├── i18n.js             # English & Arabic translations
│   └── LanguageContext.jsx # Language provider (default: EN)
├── pages/
│   ├── Home.jsx            # Landing page
│   ├── teacher/
│   │   ├── TeacherLogin.jsx
│   │   ├── TeacherDashboard.jsx
│   │   ├── ManageCourse.jsx    # Lesson & quiz management
│   │   └── ManageQuiz.jsx      # Question editor
│   └── student/
│       ├── StudentPortal.jsx   # Specialty selection grid
│       ├── SpecialtyPage.jsx   # Course list
│       ├── CourseDetail.jsx    # Lesson viewer + quiz list
│       └── QuizPage.jsx        # Quiz with timer & results
public/
└── ennssm.png              # School logo
```

---

## 🗄️ Database Tables

| Table | Description |
|-------|-------------|
| `specialties` | Academic departments (name, description, icon) |
| `courses` | Courses per specialty |
| `lessons` | Files (PDF/PPTX) linked to courses |
| `quizzes` | Quizzes per course |
| `questions` | Multiple-choice questions per quiz |
| `answers` | Student answer submissions (anonymous) |

---

## 📄 License

MIT — Free to use and modify.
