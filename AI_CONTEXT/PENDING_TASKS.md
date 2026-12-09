# SkillSync AI — Pending Tasks & Development Roadmap

## Prioritized Roadmap

### Priority 0 (P0) — Security & Critical Bug Fixes

1. **Recover/Audit Missing Edge Functions (`ai-resume`, `analysis-ai`) & Remove Raw Prompt Endpoint**
   - Retrieve or recreate `ai-resume` and `analysis-ai` logic in version control (or migrate directly to Express in P2).
   - Stop accepting raw `{ prompt }` strings from the client in `analysis-ai`; build prompts server-side from structured inputs.
   - **Files**: `supabase/functions/`, `src/services/skillGapAnalyzer.js`, `src/services/aiGenerator.js`
   - **Complexity**: Medium

2. **Sanitize Rendered HTML (Prevent Stored/Reflected XSS)**
   - Sanitize all HTML strings before `dangerouslySetInnerHTML` (and/or server-side before saving) using DOMPurify (`dompurify`) for `summary`, `exp.description`, `edu.description`, `proj.description`, and `AIAssistModal` previews.
   - **Files**: `src/components/resume/AIAssistModal.jsx`, `src/components/resume/templates/Template1`–`Template9`
   - **Complexity**: Low

3. **Fix Skill Gap Analyzer PDF Text Extraction**
   - Replace raw byte-scanning `extractTextFromPDF` in `src/services/skillGapAnalyzer.js` with `pdfjs-dist` (bundled, not unverified CDN script tag) or server-side Express PDF extraction (`pdf-parse`), and share one extractor with `ResumeStartModal.jsx`.
   - **Files**: `src/services/skillGapAnalyzer.js`, `src/components/resume/ResumeStartModal.jsx`
   - **Complexity**: Medium

4. **Fix `aiGenerator.js` Dropped Arguments & `EducationStep` AI Call**
   - Forward `userPrompt`, `currentText`, and `mode` in `generateSummary`, `generateExperienceBullets`, `improveExperience`, and `generateProjectDescription`.
   - Fix `EducationStep.jsx` `"AI Optimize"` to send structured education context rather than passing the `education` array into `generateExperienceBullets`.
   - **Files**: `src/services/aiGenerator.js`, `src/components/resume/steps/EducationStep.jsx`
   - **Complexity**: Low

5. **Fix `ResumeEditor.jsx` `beforeunload` Duplicate Resume Bug & State Mutation**
   - Pass `resumeData?.id || null` instead of `mode === "edit" ? id : null` in `beforeunload`, avoid mutating `currentData.id` directly, and navigate/replace URL from `/resume/new` to `/resume/:id` after first insert.
   - **Files**: `src/components/resume/ResumeEditor.jsx`
   - **Complexity**: Low

---

### Priority 1 (P1) — Incomplete Core Features & Data Consistency

6. **Align Data Schema Across Steps, Templates, and Exporters**
   - Fix `AdditionalStep.jsx` (`language` vs `name`) and `useExport.js` (`p.name`/`p.technologies`/`p.link` vs `p.title`/`p.tech`/`p.url`).
   - Render `certifications`, `languages`, `volunteer`, and `awards` consistently across templates, or explicitly indicate per-template supported sections.
   - **Files**: `src/components/resume/steps/AdditionalStep.jsx`, `src/hooks/useExport.js`, `src/components/resume/templates/Template1`–`Template9`
   - **Complexity**: Medium

7. **Wire `stepOrder` & `CustomizePanel` Layout Flags Into Templates**
   - Update all 9 templates (or a shared section-ordering renderer) to honor `data.stepOrder` for sections 1–5 (`Summary`, `Experience`, `Education`, `Skills`, `Project`).
   - Either implement `compactSpacing`, `showPhoto`, `twoColumnSkills`, and `pageMargin` in templates or remove unimplemented controls; enable `supportsColor` on Templates 6–9 and unify `accent` vs `accentColor`.
   - **Files**: `src/components/resume/CustomizePanel.jsx`, `src/components/resume/ResumePreview.jsx`, `src/components/resume/templates/Template1`–`Template9`
   - **Complexity**: High

8. **Complete Auth & User Profile Flows**
   - Implement `"Forgot password?"` (`supabase.auth.resetPasswordForEmail` + password reset route) and fix `"ResumeAI PRO"` branding in `src/auth/Auth.jsx`.
   - Wire `src/hooks/useUser.js` (or Express `/api/profile`) and add a Profile/Account Settings view, or remove `useUser.js` if `profiles` table is not used.
   - **Files**: `src/auth/Auth.jsx`, `src/hooks/useUser.js`, `src/context/AuthContext.jsx`, `src/main.jsx`
   - **Complexity**: Medium

9. **Fix Dashboard & Skill Gap UI Gaps**
   - Wire or remove `"History"` and `"All Resumes"` stubs in `Dashboard.jsx`; implement direct PDF download (or remove `"Download PDF"` label from `ResumeCard` if it only opens the editor).
   - Remove duplicate `id="resume-preview"` from Dashboard thumbnail renders (pass an optional `previewId` prop or `isExportTarget`).
   - Replace synthetic `Math.sin` `RadarChart` with real AI-returned category scores or remove the misleading chart; extract shared Skill Gap results components into `src/components/skill-gap/`.
   - **Files**: `src/pages/Dashboard.jsx`, `src/pages/SkillGapAnalyzer.jsx`, `src/pages/SkillGapDetail.jsx`, `src/components/resume/ResumePreview.jsx`
   - **Complexity**: Medium

---

### Priority 2 (P2) — Frontend / Backend Separation (Node.js + Express)

10. **Scaffold Express API Server & Supabase JWT Middleware**
    - Create `server/` (or `backend/`) with Express, CORS allowlist, `helmet`, `express-rate-limit`, and `requireAuth` middleware validating Supabase access tokens (`Authorization: Bearer <jwt>`).
    - **Complexity**: Medium

11. **Migrate Gemini AI & PDF Parsing Endpoints to Express**
    - Implement `/api/ai/*` (`summary`, `experience`, `improve-experience`, `project`, `skills`, `job-title`, `parse-resume`, `parse-linkedin`) and `/api/skill-gap/analyze` (including `multer` + `pdf-parse` for PDF uploads).
    - Replace `supabase.functions.invoke("ai-resume" | "analysis-ai")` calls in `src/services/` with authenticated `fetch` calls to Express; decommission `supabase/functions/generate-resume-text`.
    - **Files**: `src/services/aiGenerator.js`, `src/services/skillGapAnalyzer.js`, `src/components/resume/ResumeStartModal.jsx`, new `server/`
    - **Complexity**: High

12. **Move Resume & Skill-Gap CRUD + DB Migrations Under Express & Version Control**
    - Add `/api/resumes` and `/api/skill-gap` endpoints using per-request user-JWT Supabase client (keeping RLS active) + explicit `user_id` filters.
    - Export PostgreSQL schema & RLS policies into `supabase/migrations/`.
    - **Complexity**: High

---

### Priority 3 (P3) — Responsive Design, Cleanup & Testing

13. **Fix Mobile Responsiveness Across Landing & Editor**
    - Replace `px-30` / `px-15` in `Features.jsx`, `Footer.jsx`, `HowItWorks.jsx`, `Hero.jsx` with responsive padding (`px-4 sm:px-8 lg:px-16`).
    - Fix `ResumeEditor.jsx` header widths and `< lg` edit/preview visibility, plus `TemplateShowcase.jsx` mobile responsiveness.
    - **Complexity**: Medium

14. **Dependency, Dead-Code & ESLint Cleanup**
    - Remove unused packages (`html2pdf.js`, `html2canvas`, `html2canvas-pro`, `jspdf`, `react-to-print`, `@tinymce/tinymce-react`, `react-icons`) or adopt `react-to-print` / `html2pdf.js` intentionally.
    - Remove dead files (`HomePage.jsx`, `Toolbar.jsx`, `TemplatePicker.jsx` if superseded, `App.css`, `saveResume.js`, 0-byte files, `job_discription.txt`) and resolve all 74 ESLint issues.
    - Add a `*` 404 fallback route in `src/main.jsx` and wire landing CTAs (`See Examples`, `Start Building Now`, Footer links).
    - **Complexity**: Low

15. **Add Automated Testing & CI Checks**
    - Add unit tests (Vitest) for `buildPayload` / `rowToResumeData`, `normalizeResumeData`, `useExport` field mapping, and Express auth/validation middleware.
    - **Complexity**: Medium
