# SkillSync AI — Project Audit

## 1. Executive Summary

SkillSync AI has a functional core workflow for authentication, resume editing/persistence, template previewing, DOCX/TXT/print-PDF export, and skill-gap analysis storage. However, the codebase exhibits **significant integration drift**, **disconnected UI controls**, **security weaknesses in AI and HTML handling**, **missing local Edge Function source**, and **zero automated tests**.

`npm run lint` fails with **74 problems (62 errors, 12 warnings)** across unused imports/variables, hook dependency issues, and environment globals (`Deno`, `__dirname`).

---

## 2. Critical & High-Severity Bugs

### 2.1 Edge Function Mismatch & Missing Source
- `src/services/aiGenerator.js` and `src/components/resume/ResumeStartModal.jsx` invoke `supabase.functions.invoke("ai-resume", ...)`.
- `src/services/skillGapAnalyzer.js` invokes `supabase.functions.invoke("analysis-ai", ...)`.
- Neither `ai-resume` nor `analysis-ai` exists in `supabase/functions/`. The only local Edge Function is `supabase/functions/generate-resume-text/index.js` (using `gemini-pro`, expecting `{ prompt }`), which is never called by the frontend.

### 2.2 AI Assistant User Prompts & Modes Dropped (`src/services/aiGenerator.js`)
- `SummaryStep.jsx` passes `{ role, firstName, lastName, skills, experience, currentText, userPrompt, mode }` to `generateSummary(...)`, but `aiGenerator.js` only forwards `{ role, firstName, lastName, skills, experience }`. Custom instructions typed into `AIAssistModal` and `"improve"` mode are silently dropped for summaries.
- `ExperienceStep.jsx` and `ProjectStep.jsx` pass `userPrompt` to `generateExperienceBullets`, `improveExperience`, and `generateProjectDescription`, all of which drop `userPrompt`.
- `EducationStep.jsx` calls `generateContent({ type: "description", input: { role: resumeData.role, education: resumeData.education } })`, which forwards the `education` array as `currentText` into `generateExperienceBullets` instead of an education-specific generator.

### 2.3 Broken Client-Side PDF Parsing in Skill Gap Analyzer (`src/services/skillGapAnalyzer.js`)
- `extractTextFromPDF(file)` scans raw PDF binary bytes for `(` and `)` (`0x28` / `0x29`) instead of using a real PDF parser (unlike `ResumeStartModal.jsx`, which dynamically loads `pdf.js` 3.11.174 from CDN). Compressed (`FlateDecode`) PDFs fail extraction and fall back to `"PDF text extraction limited. Skills detected from filename."`.

### 2.4 Data Shape Mismatches Between Editor, Templates, and Exporters
- **Languages**: `AdditionalStep.jsx` stores each language under `item.language`, but `Template6`, `Template7`, `Template8`, `Template9`, and `useExport.js` read `lang.name`. User-entered languages never appear in templates or exports.
- **Projects in Export**: `ProjectStep.jsx` and all 9 templates use `proj.title`, `proj.tech`, and `proj.url`, whereas `useExport.js` (`exportTXT` and `exportDOCX`) reads `p.name`, `p.technologies`, and `p.link`, producing empty project metadata on export.
- **Volunteer / Awards / Certifications**: `AdditionalStep.jsx` supports `certifications`, `languages`, `volunteer`, and `awards`. Templates 1–5 render none of them; Templates 6–9 omit `volunteer` (and Template 6 omits `awards`).

### 2.5 Drag-and-Drop Section Ordering & Customization Flags Not Applied
- `ResumeEditor.jsx` saves `stepOrder` (`[1, 2, 3, 4, 5]`) and `ResumeInfoContext.jsx` persists `step_order`, but **no template** in `src/components/resume/templates/` reads `stepOrder`. Sections always render in hardcoded template order.
- `CustomizePanel.jsx` writes `compactSpacing`, `showPhoto`, `twoColumnSkills`, and `pageMargin` to `resumeData`, none of which are consumed by any template.
- `CustomizePanel.jsx` omits `supportsColor` on Templates 6–9 (defining `supportsPhoto` instead), locking accent color customization even though Templates 6–9 accept `accentColor`.
- `CustomizePanel.jsx` writes `accent` on template selection (`setResumeData(prev => ({ ...prev, accent: tpl.defaultAccent }))`), whereas `ResumeEditor.jsx` and `ResumeInfoContext.jsx` use `accentColor`.

### 2.6 `ResumeEditor.jsx` Save & Lifecycle Bugs
- **Duplicate creation on unload**: `beforeunload` handler (`ResumeEditor.jsx:559-560`) passes `mode === "edit" ? id : null` instead of `resumeData?.id || null`. If a user creates a resume, triggers autosave (which assigns `resumeData.id` while `mode` remains `"create"`), and refreshes/closes, `beforeunload` calls `saveResume("create", null, resumeData)`, inserting a duplicate row. Additionally, browsers do not await async requests in `beforeunload`.
- **Direct state mutation**: `currentData.id = response` mutates `resumeData` in place (`ResumeEditor.jsx:522`).
- **Dead local draft restore**: `ResumeInfoContext.jsx` writes `resume_draft` to `localStorage`, and multiple files clear it, but no file ever reads `resume_draft` to restore unsaved work.
- **Duplicate DOM ID on Dashboard**: Every template renders `id="resume-preview"`, and `Dashboard.jsx` renders multiple `ResumePreview` instances simultaneously, producing duplicate DOM IDs.

### 2.7 Synthetic Radar Chart (`SkillGapAnalyzer.jsx` & `SkillGapDetail.jsx`)
- `RadarChart` computes its 6 category axes (`Technical`, `Tools`, `Soft Skills`, `Domain`, `Leadership`, `Communication`) deterministically from `matched / total + Math.sin(i * 1.7) * 0.2` rather than actual AI-scored category data.

---

## 3. Security Vulnerabilities

| Severity | Finding | Location |
| --- | --- | --- |
| **High** | **Client-controlled LLM prompt / prompt injection**: React builds the full system/user prompt string and sends `{ prompt }` directly to `analysis-ai`. Any authenticated caller can invoke `analysis-ai` with arbitrary prompts to abuse Gemini quota or exfiltrate unexpected formats. | `src/services/skillGapAnalyzer.js` |
| **High** | **Unsanitized HTML rendering (XSS risk)**: `dangerouslySetInnerHTML` renders AI outputs, parsed resume fields, and `contentEditable` HTML without DOMPurify or HTML sanitization. | `AIAssistModal.jsx`, `Template1.jsx`–`Template9.jsx` |
| **Medium** | **Missing explicit ownership filters in some queries**: `loadResumeById` (`ResumeInfoContext.jsx`) and `SkillGapDetail.jsx` (`select` and `delete`) filter only by `id` without `.eq("user_id", user.id)`, relying exclusively on Supabase RLS policies (unverified in repo). | `ResumeInfoContext.jsx`, `SkillGapDetail.jsx` |
| **Medium** | **Unverified / missing server-side AI code**: `ai-resume` and `analysis-ai` source code is absent from version control, preventing audit of JWT checks, rate limiting, input validation, and error handling. | `supabase/functions/` |
| **Medium** | **Permissive CORS & deprecated model in local Edge Function**: `generate-resume-text/index.js` uses `Access-Control-Allow-Origin: *` and `gemini-pro`. | `supabase/functions/generate-resume-text/index.js` |
| **Low** | **Stale `localStorage` cleanup & unvalidated CDN script**: `Dashboard.jsx` / `Header.jsx` clear unused `auth_session` / `auth_user` keys rather than Supabase's session keys; `ResumeStartModal.jsx` injects `pdf.js` from `cdnjs.cloudflare.com` without Subresource Integrity (`integrity` attribute). | `Dashboard.jsx`, `Header.jsx`, `ResumeStartModal.jsx` |

---

## 4. Incomplete UI, Dead Stubs, and Responsive Design Issues

### Non-Functional UI Stubs
- `Auth.jsx`: `"Forgot password?"` button has no `onClick`; header branding says `"ResumeAI PRO"` instead of `"SkillSync AI"`.
- `Dashboard.jsx`: `"History"` button (`onClick={() => {}}`), `"All Resumes"` dropdown button (no handler/menu), and `"Download PDF"` action on `ResumeCard` (navigates to edit page instead of downloading PDF). `StatCard` metrics are commented out.
- `Home` (`Hero.jsx`, `HowItWorks.jsx`, `Footer.jsx`, `CTA.jsx`): `"See Examples"`, `"Start Building Now"`, and `"View Sample Resumes"` lack handlers; footer links point to `#` anchors; `HomePage.jsx` routes to nonexistent `/editor`.
- `src/hooks/useUser.js`: `profiles` table integration exists as a hook but is never wired into the app.

### Responsive Design Issues
- **Landing sections (`Features.jsx`, `Footer.jsx`, `HowItWorks.jsx`, `Hero.jsx`)**: Use `px-30` (`120px` horizontal padding) and `px-15` without responsive breakpoints, severely squeezing content on `< 640px` mobile screens.
- **`ResumeEditor.jsx` layout**:
  - `header` uses fixed `w-[260px]` left and right containers plus center view tabs, causing crowding/overflow on narrow viewports.
  - Body container uses `h-[calc(100vh-56px)]` with `overflow-hidden` on the root wrapper and `grid-cols-1 lg:grid-cols-4`. On `< lg` screens in `"edit"` or `"customize"` view, the preview panel is not hidden and competes with the full-height editor panel.
  - Wizard nav has conflicting `sticky bottom-0 fixed` classes.
- **`Dashboard.jsx` cards**: `ResumeCard` uses a fixed `200px` thumbnail alongside an action column inside `flex`, which is tight on very small screens (`< 400px`).
- **`TemplateShowcase.jsx`**: Renders a 5-card horizontal flex strip (`CARD_W = 280` each) relying on `overflow: hidden` instead of responsive mobile sizing.
