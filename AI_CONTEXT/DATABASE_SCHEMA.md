# SkillSync AI — Database Schema (Observed & Inferred)

> [!IMPORTANT]
> **Inaccessible Information**: There are no SQL migration files (`supabase/migrations/`) or database introspection outputs in the repository. All table structures, column types, constraints, and RLS expectations below are **inferred solely from Supabase client queries** in `src/`. Exact column types, primary-key generators, foreign keys, indexes, triggers, and live RLS policies in Supabase PostgreSQL could not be inspected.

---

## 1. Tables Identified in Codebase

### 1.1 `resumes`
Queried in `src/context/ResumeInfoContext.jsx`, `src/pages/Dashboard.jsx`, and `src/services/skillGapAnalyzer.js`.

| Column | Inferred Type | Source / Usage |
| --- | --- | --- |
| `id` | `uuid` (or `bigint`) PK | Used in `.eq("id", resumeId)` and returned from `.select("id")` |
| `user_id` | `uuid` FK → `auth.users(id)` | Set on insert/update (`user.id`), filtered on Dashboard & `loadUserResumes` |
| `title` | `text` | Defaults to `"Untitled Resume"` in `buildPayload` |
| `full_name` | `text` (nullable) | Combined `${firstName} ${lastName}`.trim() |
| `role` | `text` (nullable) | Job title / profession |
| `email` | `text` (nullable) | Contact email |
| `template_id` | `text` (nullable) | e.g., `"modern"`, `"sidebar"`, `"elegant"`, `"minimal"`, `"traditional"`, `"impact"`, `"timeline"`, `"helsinki"`, `"academic"` |
| `accent_color` | `text` (nullable) | Hex color string |
| `step_order` | `jsonb` / `integer[]` | Default `[1, 2, 3, 4, 5]` |
| `section_titles` | `jsonb` | Map of `{ [stepId]: string }` |
| `hide_skill_level` | `boolean` | Default `false` |
| `profile_photo` | `text` (nullable) | Base64 data URL from `FileReader.readAsDataURL` (max 2 MB client check) |
| `content` | `jsonb` | Stores remaining flat fields (see below) |
| `updated_at` | `timestamptz` | Set client-side via `new Date().toISOString()` |
| `created_at` | `timestamptz` | Selected in `Dashboard.jsx:399` |

#### `resumes.content` JSONB Shape (Observed)
- Scalars: `phone`, `location`, `city`, `country`, `pinCode`, `summary` (HTML), `linkedin`, `github`, `portfolio`, `website`, `fontFamily`, `fontSize`, `pageMargin`, `compactSpacing`, `showPhoto`, `twoColumnSkills`, `accent` (written by `CustomizePanel.jsx`).
- Arrays:
  - `experience`: `[{ id, title, company, location, startDate, endDate, current, description }]`
  - `education`: `[{ id, degree, school, location, graduationDate, gpa, description }]`
  - `skills`: `[{ id, name, level }]` (`0..3`)
  - `project`: `[{ id, title, url, organization, location, startDate, endDate, current, description, tech }]`
  - `certifications`: `[{ id, name, issuer, date, url }]`
  - `languages`: `[{ id, language, proficiency }]` *(Note: templates/export read `name` instead of `language`)*
  - `volunteer`: `[{ id, role, organization, startDate, endDate, description }]`
  - `awards`: `[{ id, title, issuer, date, description }]`

---

### 1.2 `skill_gap_analyses`
Queried in `src/services/skillGapAnalyzer.js` (`saveSkillGapAnalysis`, `loadSkillGapAnalyses`) and `src/pages/SkillGapDetail.jsx`.

| Column | Inferred Type | Source / Usage |
| --- | --- | --- |
| `id` | `uuid` (or `bigint`) PK | Used in `/skill-gap/:id` route & `.eq("id", id)` |
| `user_id` | `uuid` FK → `auth.users(id)` | Set on insert (`user.id`), filtered in `loadSkillGapAnalyses` |
| `candidate_name` | `text` (nullable) | `resumeData?.name` |
| `candidate_role` | `text` (nullable) | `resumeData?.role` |
| `job_title` | `text` (nullable) | Extracted job title |
| `job_description` | `text` | Raw pasted JD |
| `match_score` | `integer` / `numeric` (nullable) | `0–100` match percentage |
| `matched_skills` | `jsonb` | `string[]` |
| `missing_skills` | `jsonb` | `[{ skill, priority, reason }]` |
| `jd_required_skills` | `jsonb` | `string[]` |
| `strengths` | `jsonb` | `string[]` |
| `weaknesses` | `jsonb` | `string[]` |
| `overall_assessment` | `text` (nullable) | Summary paragraph |
| `roadmap` | `jsonb` | `[{ phase, title, items: [{ action, resource, time, type }] }]` |
| `resume_tips` | `jsonb` | `string[]` |
| `resume_snapshot` | `jsonb` | Parsed `resumeData` object |
| `created_at` | `timestamptz` | Ordered descending in `loadSkillGapAnalyses`, displayed in UI |

---

### 1.3 `profiles` (Referenced by Unused Hook)
Queried only in `src/hooks/useUser.js` (never imported anywhere in the app).

| Column | Inferred Type | Source / Usage |
| --- | --- | --- |
| `id` | `uuid` PK / FK → `auth.users(id)` | `.eq("id", user.id)` and inserted as `user.id` |
| `email` | `text` | `user.email` |
| `full_name` | `text` | `user.user_metadata.full_name \|\| user.user_metadata.name \|\| ""` |
| `role` | `text` | Defaults to `"user"` |

---

## 2. Relationships

```text
auth.users (Supabase Auth)
  ├── 1 : N ──▶ resumes (via resumes.user_id)
  ├── 1 : N ──▶ skill_gap_analyses (via skill_gap_analyses.user_id)
  └── 1 : 1 ──▶ profiles (via profiles.id, currently unused)
```

Note: `skill_gap_analyses` has **no** `resume_id` foreign key; it stores an inline `resume_snapshot` JSONB copy instead.

---

## 3. Row Level Security (RLS) Observations & Uncertainties

- **Cannot inspect live RLS**: Actual `CREATE POLICY` statements are not in the repo.
- **Queries relying solely on RLS** (no `.eq("user_id", ...)` in client code):
  - `ResumeInfoContext.jsx` `loadResumeById` (`select` by `id`)
  - `ResumeInfoContext.jsx` `saveResume` (`update` by `id`)
  - `SkillGapDetail.jsx` (`select` and `delete` by `id`)
- **Recommendation**: Once Express backend endpoints are introduced, retain RLS policies (`auth.uid() = user_id`) on `resumes`, `skill_gap_analyses`, and `profiles`, AND enforce `.eq("user_id", req.user.id)` in backend queries. Also capture DDL + RLS policies in `supabase/migrations/` for version control.
