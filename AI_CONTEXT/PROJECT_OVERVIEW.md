# SkillSync AI — Project Overview

## 1. Summary

**SkillSync AI** (`skillsync-ai` in `package.json`) is a client-side React single-page application (SPA) built with Vite, Tailwind CSS v4, and shadcn/ui-style Radix primitives. It connects directly from the browser to Supabase (Authentication, PostgreSQL via PostgREST, and Supabase Edge Functions) for persistence and Gemini-powered AI features.

Core product capabilities:
- **AI Resume Builder**: Create, edit, duplicate, customize, and export resumes (PDF via browser print, DOCX via `docx`, TXT via Blob) across 9 templates.
- **Skill Gap Analyzer**: Upload a PDF resume or select a saved resume, paste a job description, and generate a match score, skill gap breakdown, learning roadmap, and resume tips saved to Supabase.

---

## 2. Project Directory Structure

```text
ai-resume-builder/
├── .env.example
├── .env.local                  # Local Vite env vars (values not recorded)
├── .gitignore
├── README.md                   # Default Vite + React README
├── components.json             # shadcn/ui config (new-york style, JSX)
├── eslint.config.js            # ESLint 9 flat config
├── index.html                  # HTML entry point (/src/main.jsx)
├── job_discription.txt         # Sample job description text file in root
├── jsconfig.json               # @/* -> ./src/* path alias
├── package.json
├── package-lock.json
├── postcss.config.cjs
├── tailwind.config.cjs
├── vite.config.js
├── public/
│   ├── google.png
│   ├── logo.svg
│   └── vite.svg
├── supabase/
│   ├── config.toml
│   ├── .temp/cli-latest
│   └── functions/
│       └── generate-resume-text/
│           ├── .npmrc
│           ├── deno.json
│           └── index.js
└── src/
    ├── App.css                 # Unused Vite template CSS
    ├── App.jsx                 # Root layout (<Outlet />)
    ├── index.css               # Tailwind v4 theme variables (Ember theme) & editor list styles
    ├── index.jsx               # Landing page rendered at "/"
    ├── main.jsx                # React root & createBrowserRouter setup
    ├── assets/react.svg
    ├── auth/
    │   └── Auth.jsx            # Sign In / Sign Up / OAuth UI
    ├── components/
    │   ├── TemplateShowcase.jsx
    │   ├── Toolbar.jsx         # Legacy/unused RichTextEditor draft
    │   ├── resume/
    │   │   ├── AIAssistModal.jsx
    │   │   ├── CustomizePanel.jsx
    │   │   ├── GeneratingOverlay.jsx
    │   │   ├── ResumeEditor.jsx
    │   │   ├── ResumePreview.jsx
    │   │   ├── ResumeStartModal.jsx
    │   │   ├── TemplatePicker.jsx
    │   │   ├── TextEditor.jsx
    │   │   ├── components/
    │   │   │   ├── common/     # Empty directory
    │   │   │   └── sections/
    │   │   │       ├── PersonalSection.jsx  # Empty (0 bytes)
    │   │   │       └── SummerySection.jsx   # Empty (0 bytes)
    │   │   ├── steps/
    │   │   │   ├── AdditionalStep.jsx
    │   │   │   ├── EducationStep.jsx
    │   │   │   ├── ExperienceStep.jsx
    │   │   │   ├── PersonalInfoStep.jsx
    │   │   │   ├── ProjectStep.jsx
    │   │   │   ├── SkillsStep.jsx
    │   │   │   └── SummaryStep.jsx
    │   │   └── templates/
    │   │       ├── index.js
    │   │       ├── Template1/ (Template1.jsx, Template1.css [0 bytes])
    │   │       ├── Template2/ (Template2.jsx, Template2.jsx.bak [0 bytes])
    │   │       └── Template3..Template9/ (TemplateN.jsx)
    │   └── ui/                 # shadcn/ui primitives (badge, button, card, dropdown-menu, input, label, progress, select, separator, tabs, textarea)
    ├── context/
    │   ├── AuthContext.jsx
    │   ├── ResumeInfoContext.jsx
    │   └── ScrollContext.jsx
    ├── hooks/
    │   ├── useAutoScroll.js
    │   ├── useDragSort.js
    │   ├── useExport.js
    │   └── useUser.js          # Unused hook querying `profiles` table
    ├── lib/
    │   ├── supabaseClient.js
    │   └── utils.js            # cn() helper
    ├── pages/
    │   ├── CreateResume.jsx
    │   ├── Dashboard.jsx
    │   ├── HomePage.jsx        # Unused alternate landing page
    │   ├── SkillGapAnalyzer.jsx
    │   ├── SkillGapDetail.jsx
    │   └── home/ (CTA.jsx, Features.jsx, Footer.jsx, Header.jsx, Hero.jsx, HowItWorks.jsx)
    ├── routes/
    │   └── ProtectedRoute.jsx
    ├── services/
    │   ├── aiGenerator.js
    │   ├── saveResume.js       # Intentionally empty placeholder (124 bytes)
    │   └── skillGapAnalyzer.js
    └── utils/supabase/
        └── info.js             # Unused Supabase projectId/publicAnonKey exports
```

---

## 3. Application Entry Points & Routing

- **HTML**: `index.html` loads `/src/main.jsx`.
- **JS Entry**: `src/main.jsx` wraps `<RouterProvider>` in `<AuthProvider>` (`src/context/AuthContext.jsx`).
- **Routes** (`src/main.jsx`):
  - `/` → `src/index.jsx` (`Home`, composed of `Header`, `Hero`, `TemplateShowcase`, `Features`, `HowItWorks`, `Footer`)
  - `/auth` → `src/auth/Auth.jsx`
  - Protected routes (`src/routes/ProtectedRoute.jsx`):
    - `/dashboard` → `src/pages/Dashboard.jsx`
    - `/resume/new` → `src/pages/CreateResume.jsx` (`mode="create"`)
    - `/resume/:id` → `src/pages/CreateResume.jsx` (`mode="edit"`)
    - `/skill-gap` → `src/pages/SkillGapAnalyzer.jsx`
    - `/skill-gap/:id` → `src/pages/SkillGapDetail.jsx`

---

## 4. Configuration & Environment Files

| File | Purpose / Notes |
| --- | --- |
| `package.json` | ESM Vite React 19 project (`dev`, `build`, `lint`, `preview`). |
| `vite.config.js` | React plugin and `@` → `./src` alias (Tailwind Vite plugin commented out; PostCSS used instead). |
| `postcss.config.cjs` | Configures `@tailwindcss/postcss` and `autoprefixer`. |
| `tailwind.config.cjs` | Legacy Tailwind config with `experimental.optimizeUniversalDefaults: false` comment for `html2pdf` `oklch` workaround. |
| `components.json` | shadcn/ui `new-york` style, JSX (`tsx: false`), `lucide` icons, CSS variables in `src/index.css`. |
| `eslint.config.js` | ESLint 9 flat config with `react-hooks` and `react-refresh`. |
| `jsconfig.json` | `@/*` path mapping for IDE resolution. |
| `supabase/config.toml` | Configures `functions.generate-resume-text` (`verify_jwt = true`, Deno entrypoint). |
| `.env.example` | Documents `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`. |
| `.env.local` | Defines `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SUPABASE_PROJECT_ID` (values excluded). |

---

## 5. Dependencies & Usage Audit (`package.json`)

### Active Runtime Dependencies
- **Core / Routing**: `react` (`^19.1.1`), `react-dom` (`^19.1.1`), `react-router-dom` (`^7.9.0`)
- **Backend Client**: `@supabase/supabase-js` (`^2.57.4`)
- **UI & Styling**: `@radix-ui/react-dropdown-menu` (`^2.1.16`), `@radix-ui/react-label` (`^2.1.7`), `@radix-ui/react-progress` (`^1.1.7`), `@radix-ui/react-select` (`^2.2.6`), `@radix-ui/react-separator` (`^1.1.7`), `@radix-ui/react-slot` (`^1.2.3`), `@radix-ui/react-tabs` (`^1.1.13`), `class-variance-authority` (`^0.7.1`), `clsx` (`^2.1.1`), `tailwind-merge` (`^3.3.1`), `lucide-react` (`^0.544.0`), `motion` (`^12.38.0`), `tw-animate-css` (`^1.3.8`)
- **Utilities / Export**: `docx` (`^9.6.1`, dynamically imported in `src/hooks/useExport.js`), `lodash` (`^4.17.23`, `debounce` and `isEqual` in `ResumeEditor.jsx`)

### Installed Dependencies Unused in `src/`
- `html2pdf.js` (`^0.12.1`) — PDF export actually uses `window.print()` in `src/hooks/useExport.js`.
- `html2canvas` (`^1.4.1`), `html2canvas-pro` (`^1.6.3`), `jspdf` (`^4.0.0`), `react-to-print` (`^3.2.0`) — not imported anywhere in `src/`.
- `@tinymce/tinymce-react` (`^6.3.0`) — custom `contentEditable` editor (`src/components/resume/TextEditor.jsx`) is used instead.
- `react-icons` (`^5.5.0`) — icons use `lucide-react` or inline SVGs.
- `@tailwindcss/typography` (`^0.5.19`) in `devDependencies` — not referenced in CSS/configs.

---

## 6. Unused, Empty, and Duplicated Files

| File / Path | Status |
| --- | --- |
| `src/pages/HomePage.jsx` | Unused alternate landing page linking to nonexistent `/editor` route. |
| `src/pages/home/CTA.jsx` | Defined, but commented out in `src/index.jsx`. |
| `src/components/Toolbar.jsx` | Unused legacy rich-text editor superseded by `src/components/resume/TextEditor.jsx`. |
| `src/components/resume/TemplatePicker.jsx` | Rendered in `ResumeEditor.jsx` with hardcoded `isOpen={false}`; superseded by `CustomizePanel.jsx`. |
| `src/hooks/useUser.js` | Unused hook targeting `profiles` table. |
| `src/utils/supabase/info.js` | Unused helper exporting `projectId` and `publicAnonKey`. |
| `src/services/saveResume.js` | Empty placeholder comment file. |
| `src/App.css`, `src/assets/react.svg` | Unused Vite starter artifacts. |
| `src/components/resume/components/common/` | Empty folder. |
| `src/components/resume/components/sections/PersonalSection.jsx`, `SummerySection.jsx` | 0-byte empty files. |
| `src/components/resume/templates/Template1/Template1.css` | 0-byte empty file. |
| `src/components/resume/templates/Template2/Template2.jsx.bak` | 0-byte backup file. |
| `src/pages/SkillGapAnalyzer.jsx` vs `src/pages/SkillGapDetail.jsx` | `ScoreRing`, `SkillBar`, `RadarChart`, `RoadmapPhase`, and `ResultsView` are duplicated verbatim across both files. |
| `job_discription.txt` | Leftover sample job description text in repository root. |
