import sanitizeHtml from "sanitize-html";
import { HttpError } from "../middleware/errorHandler.js";

const ALLOWED_TAGS = ["ul", "ol", "li", "p", "br", "strong", "em", "b", "i", "u"];
const NON_TEXT_TAGS = [
  "style",
  "script",
  "textarea",
  "option",
  "noscript",
  "iframe",
  "object",
  "embed",
  "svg",
  "math",
];

const BULLET_SANITIZE_OPTIONS = {
  allowedTags: ALLOWED_TAGS,
  allowedAttributes: {},
  disallowedTagsMode: "discard",
  nonTextTags: NON_TEXT_TAGS,
};

const PLAIN_TEXT_SANITIZE_OPTIONS = {
  allowedTags: [],
  allowedAttributes: {},
  disallowedTagsMode: "discard",
  nonTextTags: NON_TEXT_TAGS,
};

function str(value, max = 2000) {
  if (typeof value === "string") return value.trim().slice(0, max);
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function stripFences(text) {
  return String(text ?? "")
    .trim()
    .replace(/^```(?:html|json|text)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function requireNonEmpty(value, label = "AI response") {
  if (!value) {
    throw new HttpError(502, `${label} was empty`, "AI_EMPTY_RESPONSE");
  }
  return value;
}

/** Plain-text paragraph (summary). */
export function normalizePlainText(raw) {
  const sanitized = sanitizeHtml(stripFences(raw), PLAIN_TEXT_SANITIZE_OPTIONS);
  const text = sanitized
    .replace(/&amp;/g, "&")
    .replace(/^\s*["“”']+|["“”']+\s*$/g, "")
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return requireNonEmpty(text);
}

/** Safe HTML bullet list (<ul><li>…</li></ul>). */
export function normalizeHtmlBullets(raw) {
  let text = stripFences(raw);
  if (!text) requireNonEmpty("");

  if (!/<li[\s>]/i.test(text)) {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.replace(/^\s*(?:[-*•–]|\d+[.)])\s*/, "").trim())
      .filter(Boolean);
    if (lines.length === 0) requireNonEmpty("");
    text = `<ul>${lines.map((l) => `<li>${l}</li>`).join("")}</ul>`;
  }

  // Convert markdown bold BEFORE HTML sanitization so all markup passes through sanitize-html.
  text = text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  text = sanitizeHtml(text, BULLET_SANITIZE_OPTIONS).trim();

  if (!/<li>[\s\S]*?\S[\s\S]*?<\/li>/i.test(text)) {
    throw new HttpError(502, "AI response did not contain usable bullet points", "AI_MALFORMED_RESPONSE");
  }
  return text;
}

/** String list (skills / job titles). Accepts array of strings/objects or an object wrapping an array. */
export function normalizeStringList(raw, { max = 15, maxLen = 80, wrapperKeys = ["skills", "titles", "job_titles", "suggestions"] } = {}) {
  let value = raw;
  if (value && !Array.isArray(value) && typeof value === "object") {
    value = wrapperKeys.map((k) => value[k]).find(Array.isArray);
  }
  if (!Array.isArray(value)) {
    throw new HttpError(502, "AI returned an unexpected list format", "AI_MALFORMED_RESPONSE");
  }

  const seen = new Set();
  const out = [];
  for (const item of value) {
    const label = typeof item === "string" ? item : item && typeof item === "object" ? item.skill || item.name || item.title : "";
    const clean = str(label, maxLen).replace(/^[-*•\s]+/, "");
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= max) break;
  }
  return requireNonEmpty(out.length ? out : null, "AI suggestion list");
}

function asObject(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new HttpError(502, "AI returned an unexpected response shape", "AI_MALFORMED_RESPONSE");
  }
  return raw;
}

function asArray(v) {
  return Array.isArray(v) ? v : [];
}

/** Resume parsing — format "editor" (ResumeStartModal). */
export function normalizeEditorResume(raw) {
  const r = asObject(raw);

  let firstName = str(r.firstName, 80);
  let lastName = str(r.lastName, 80);
  if (!firstName && !lastName && str(r.name)) {
    const parts = str(r.name, 160).split(/\s+/);
    firstName = parts.shift() || "";
    lastName = parts.join(" ");
  }

  return {
    firstName,
    lastName,
    email: str(r.email, 200),
    phone: str(r.phone, 60),
    city: str(r.city, 100),
    country: str(r.country, 100),
    location: str(r.location, 200),
    role: str(r.role || r.jobTitle || r.headline, 150),
    summary: str(r.summary || r.about, 3000),
    linkedin: str(r.linkedin, 300),
    github: str(r.github, 300),
    portfolio: str(r.portfolio || r.website, 300),
    experience: asArray(r.experience)
      .filter((e) => e && typeof e === "object")
      .slice(0, 20)
      .map((e) => ({
        title: str(e.title || e.jobTitle, 150),
        company: str(e.company || e.organization, 150),
        location: str(e.location, 150),
        startDate: str(e.startDate, 40),
        endDate: str(e.endDate, 40),
        current: Boolean(e.current ?? e.currentlyWorking ?? false),
        description: str(e.description || e.responsibilities, 4000),
      })),
    education: asArray(r.education)
      .filter((e) => e && typeof e === "object")
      .slice(0, 10)
      .map((e) => ({
        degree: str(e.degree || e.qualification, 150),
        school: str(e.school || e.institution || e.university, 150),
        location: str(e.location, 150),
        graduationDate: str(e.graduationDate || e.endDate, 40),
        gpa: str(e.gpa, 20),
        description: str(e.description, 2000),
      })),
    skills: asArray(r.skills)
      .map((s) => (typeof s === "string" ? s : s && typeof s === "object" ? s.name || s.skill : ""))
      .map((s) => str(s, 60))
      .filter(Boolean)
      .slice(0, 60),
    project: asArray(r.project ?? r.projects)
      .filter((p) => p && typeof p === "object")
      .slice(0, 15)
      .map((p) => ({
        title: str(p.title || p.name, 150),
        url: str(p.url || p.link || p.github, 300),
        tech: str(p.tech || p.technologies || p.techStack, 300),
        organization: str(p.organization, 150),
        startDate: str(p.startDate, 40),
        endDate: str(p.endDate, 40),
        description: str(p.description, 3000),
      })),
  };
}

/** Resume parsing — format "skill_gap" (SkillGapAnalyzer). */
export function normalizeSkillGapResume(raw) {
  const r = asObject(raw);
  const years = Number(r.experience_years);
  return {
    name: str(r.name, 160),
    role: str(r.role, 150),
    skills: asArray(r.skills)
      .map((s) => (typeof s === "string" ? s : s && typeof s === "object" ? s.name || s.skill : ""))
      .map((s) => str(s, 60))
      .filter(Boolean)
      .slice(0, 80),
    experience_years: Number.isFinite(years) && years >= 0 ? Math.min(Math.round(years * 10) / 10, 60) : 0,
    experience: asArray(r.experience)
      .filter((e) => e && typeof e === "object")
      .slice(0, 20)
      .map((e) => ({ title: str(e.title, 150), company: str(e.company, 150), duration: str(e.duration, 80) })),
    education: asArray(r.education)
      .filter((e) => e && typeof e === "object")
      .slice(0, 10)
      .map((e) => ({ degree: str(e.degree, 150), institution: str(e.institution || e.school, 150) })),
    summary: str(r.summary, 3000),
  };
}

const PRIORITIES = new Set(["high", "medium", "low"]);

/** Skill gap analysis result. */
export function normalizeSkillGapResult(raw) {
  const r = asObject(raw);

  const matched = asArray(r.matched_skills).map((s) => str(typeof s === "string" ? s : s?.skill, 80)).filter(Boolean);
  const missing = asArray(r.missing_skills)
    .map((s) => {
      if (typeof s === "string") return { skill: str(s, 80), priority: "medium", reason: "" };
      if (!s || typeof s !== "object") return null;
      const priority = str(s.priority, 10).toLowerCase();
      return {
        skill: str(s.skill || s.name, 80),
        priority: PRIORITIES.has(priority) ? priority : "medium",
        reason: str(s.reason, 300),
      };
    })
    .filter((s) => s && s.skill);

  const required = asArray(r.jd_required_skills).map((s) => str(s, 80)).filter(Boolean);

  if (!matched.length && !missing.length && !required.length) {
    throw new HttpError(502, "AI analysis did not contain any skill information", "AI_MALFORMED_RESPONSE");
  }

  const rawScore = Number(r.match_score);
  const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 0;

  return {
    job_title: str(r.job_title, 150),
    match_score: score,
    matched_skills: matched,
    missing_skills: missing,
    jd_required_skills: required,
    strengths: asArray(r.strengths).map((s) => str(s, 400)).filter(Boolean).slice(0, 10),
    weaknesses: asArray(r.weaknesses).map((s) => str(s, 400)).filter(Boolean).slice(0, 10),
    overall_assessment: str(r.overall_assessment, 1500),
    roadmap: asArray(r.roadmap)
      .filter((p) => p && typeof p === "object")
      .slice(0, 6)
      .map((p, i) => ({
        phase: Number.isFinite(Number(p.phase)) ? Number(p.phase) : i + 1,
        title: str(p.title, 150),
        items: asArray(p.items)
          .filter((it) => it && typeof it === "object")
          .slice(0, 10)
          .map((it) => ({
            action: str(it.action, 300),
            resource: str(it.resource, 200),
            time: str(it.time, 60),
            type: str(it.type, 20).toLowerCase() === "project" ? "project" : "course",
          }))
          .filter((it) => it.action),
      })),
    resume_tips: asArray(r.resume_tips).map((s) => str(s, 400)).filter(Boolean).slice(0, 10),
  };
}
