# SkillSync AI — Current & Recommended Architecture

## 1. Current System Architecture

SkillSync AI currently uses a **Serverless BaaS (Backend-as-a-Service) SPA** pattern where the React client communicates directly with Supabase services:

```text
[React 19 + Vite SPA]
   ├── Auth & Session       ──▶ Supabase Auth (Email/Password, Google & GitHub OAuth)
   ├── Database CRUD        ──▶ Supabase PostgREST (`resumes`, `skill_gap_analyses`; unused `profiles`)
   ├── AI Resume & Parsing  ──▶ Supabase Edge Function: `ai-resume` (not in local repo) ──▶ Gemini API
   ├── AI Skill Gap         ──▶ Supabase Edge Function: `analysis-ai` (not in local repo) ──▶ Gemini API
   └── File Export          ──▶ Browser (`window.print()`, `docx` Packer, Blob `.txt`)
```

---

## 2. Current Frontend Architecture

### Routing & Auth
- `src/main.jsx` defines routes with `createBrowserRouter`.
- `src/context/AuthContext.jsx` initializes session state via `supabase.auth.getSession()` and subscribes to `onAuthStateChange`.
- `src/routes/ProtectedRoute.jsx` gates `/dashboard`, `/resume/new`, `/resume/:id`, `/skill-gap`, and `/skill-gap/:id`, redirecting unauthenticated users to `/auth`.
- `src/hooks/useUser.js` (profile auto-creation in `profiles`) exists but is unused.

### Resume Builder State & Persistence
- `src/pages/CreateResume.jsx` wraps `ResumeEditor` and `ResumeStartModal` inside `ResumeInfoProvider` (`src/context/ResumeInfoContext.jsx`).
- `ResumeInfoContext` manages flat `resumeData`, transforms it into top-level DB columns + a `content` JSONB blob (`buildPayload` / `rowToResumeData`), and saves directly to Supabase `resumes`.
- `ResumeEditor.jsx` debounces autosave (`lodash.debounce`, 1500ms) using `lodash.isEqual` diffing, manages section collapse/titles/order (`middleOrder`), and scales the `794×1123px` A4 `ResumePreview` via `ResizeObserver`.

### Backend Responsibilities Currently Living in React
1. **Direct Database Queries & Mapping**: `ResumeInfoContext.jsx`, `Dashboard.jsx`, `SkillGapDetail.jsx`, and `skillGapAnalyzer.js` construct Supabase SQL/PostgREST queries, payloads, and duplicate-resume clones directly in browser code.
2. **AI Prompt Engineering & Response Parsing**: `src/services/skillGapAnalyzer.js` builds full LLM prompts, truncates inputs, strips markdown fences, and parses JSON responses on the client.
3. **PDF Text Extraction**: `ResumeStartModal.jsx` loads `pdf.js` from CDN to extract text; `skillGapAnalyzer.js` runs raw byte scanning in the browser.
4. **Input Validation & Normalization**: `normalizeResumeData` (`ResumeStartModal.jsx`) and `Auth.jsx` validation run solely on the client.
5. **Document Export**: `useExport.js` generates DOCX (`docx`), TXT, and print-dialog PDF in the browser.

### Edge Functions Status
- **Local (`supabase/functions/generate-resume-text/index.js`)**: Configured in `supabase/config.toml` (`verify_jwt = true`). Accepts `{ prompt }`, calls `gemini-pro`, returns `{ generatedText }`. **Unused by the frontend.**
- **Invoked by Frontend (`ai-resume`, `analysis-ai`)**: Called by `aiGenerator.js`, `ResumeStartModal.jsx`, and `skillGapAnalyzer.js`, but **source files are not present in `supabase/functions/`**.

---

## 3. Recommended Target Architecture (React + Node.js/Express + Supabase)

### Separation of Responsibilities

#### Keep in React (Frontend)
- Routing, UI components, shadcn/ui design system, forms, rich-text editor (`TextEditor.jsx`), drag-and-drop UX (`useDragSort`, `useAutoScroll`), live A4 template rendering (`ResumePreview` + `Template1`–`Template9`), and client-side preview/print/DOCX/TXT export (`useExport.js`).
- Supabase Auth client (`signInWithPassword`, `signUp`, `signInWithOAuth`, `resetPasswordForEmail`, `signOut`, `onAuthStateChange`) for obtaining and refreshing user JWTs.

#### Move to Node.js + Express (Backend API)
- **All AI orchestration & prompt engineering**:
  - Resume summary, experience bullets, improve experience, project descriptions, skill suggestions, job title suggestions.
  - Resume PDF/LinkedIn parsing and Skill Gap analysis (`parse-resume`, `analyze`).
  - Prompt templates, structured JSON schema enforcement, output validation, and rate limiting.
- **Server-side PDF text extraction & LinkedIn/URL handling**: Move PDF text extraction (`pdf-parse` or `pdfjs-dist` on Node) and file size/type validation (`multer` memory storage) to Express so client-side raw byte scanning and CDN `pdf.js` hacks are eliminated.
- **Domain APIs (optional/recommended for clean separation)**: REST endpoints `/api/resumes/*`, `/api/skill-gap/*`, `/api/profile/*` handling payload normalization (`buildPayload`/`rowToResumeData`), sanitization (e.g., `sanitize-html`), and server-enforced `user_id` scoping.

#### Keep in Supabase
- **Supabase Authentication**: Primary identity provider (email/password + Google/GitHub OAuth) issuing signed JWTs.
- **Supabase PostgreSQL + RLS**: Primary relational/JSONB store (`resumes`, `skill_gap_analyses`, `profiles`), retaining Row Level Security as defense-in-depth.
- **Supabase Storage (optional future)**: Store uploaded profile photos or source PDFs instead of base64 data URLs inside `resumes.profile_photo`.

### Edge Functions: Migrate vs. Retain
- **Migrate to Express**: `ai-resume`, `analysis-ai`, and `generate-resume-text` (cleanup/remove legacy `generate-resume-text`). Centralizing Gemini calls in Express gives full version control, unified prompt management, request/rate-limit middleware, and straightforward Node PDF parsing.
- **Retain in Supabase Edge Functions**: Only retain/add Edge Functions if future workloads require database-event webhooks (e.g., `auth.users` trigger sync if not done via SQL trigger) or ultra-low-latency edge tasks independent of Express.

---

## 4. Authentication Flow (React ↔ Express ↔ Supabase)

1. User signs in via React (`supabase.auth.signInWithPassword` or `signInWithOAuth`). Supabase JS manages and auto-refreshes the session JWT.
2. When React calls Express (`/api/*`), an API client attaches `Authorization: Bearer <access_token>` from `supabase.auth.getSession()`.
3. Express runs an `requireAuth` middleware on protected routes:
   - Extracts the Bearer token.
   - Verifies it against Supabase (either via `supabaseAdmin.auth.getUser(token)` or local JWT verification using Supabase's JWKS / JWT secret).
   - Attaches `req.user = { id, email, ... }` to the request.
4. For Postgres operations from Express:
   - Either create a per-request Supabase client forwarding the user's JWT (`global: { headers: { Authorization: req.headers.authorization } }`) so **Supabase RLS continues to enforce ownership**, or use the service role key strictly with explicit `.eq("user_id", req.user.id)` checks. (Forwarding the user JWT is strongly preferred for defense-in-depth.)

---

## 5. Secure Gemini API Handling

- Store `GEMINI_API_KEY` exclusively in Express server environment variables (never `VITE_*`, never exposed to browser).
- Use the official `@google/genai` (or `@google/generative-ai`) SDK on Express with a current supported model (replacing deprecated `gemini-pro` in `generate-resume-text`).
- **Eliminate raw prompt endpoints**: Express accepts structured inputs (e.g., `{ role, currentText, userPrompt, mode }` or `{ resumeId / file, jobDescription }`), constructs system/user prompts server-side, uses `responseMimeType: "application/json"` / structured schemas where JSON is expected, and validates outputs before returning to React.
- Apply `express-rate-limit` per authenticated `user.id` and payload length caps to protect Gemini API quota.
