import { z } from "zod";
import { MAX_USER_PROMPT_CHARS } from "../services/aiPrompts.js";

const trimmed = (max) => z.string().trim().max(max);

const skillItem = z.union([
  trimmed(80),
  z.object({ name: trimmed(80).optional(), skill: trimmed(80).optional() }).passthrough(),
]);
const skillsField = z.array(skillItem).max(100).optional();

const experienceItem = z
  .object({
    title: trimmed(150).optional(),
    jobTitle: trimmed(150).optional(),
    company: trimmed(150).optional(),
    organization: trimmed(150).optional(),
    startDate: trimmed(40).optional(),
    endDate: trimmed(40).optional(),
    current: z.boolean().optional(),
  })
  .passthrough();
const experienceField = z.array(experienceItem).max(30).optional();

const userPrompt = trimmed(MAX_USER_PROMPT_CHARS).optional();

export const summarySchema = z
  .object({
    role: trimmed(120).min(1, "role is required"),
    firstName: trimmed(80).optional(),
    lastName: trimmed(80).optional(),
    skills: skillsField,
    experience: experienceField,
    currentText: trimmed(4000).optional(),
    userPrompt,
    mode: z.enum(["generate", "improve"]).optional(),
  })
  .strict();

export const experienceSchema = z
  .object({
    jobTitle: trimmed(120).optional(),
    company: trimmed(120).optional(),
    skills: skillsField,
    currentText: trimmed(4000).optional(),
    userPrompt,
  })
  .strict()
  .refine((v) => Boolean(v.jobTitle || v.company), {
    message: "jobTitle or company is required",
    path: ["jobTitle"],
  });

export const improveExperienceSchema = z
  .object({
    jobTitle: trimmed(120).optional(),
    currentText: trimmed(5000).min(1, "currentText is required"),
    userPrompt,
  })
  .strict();

export const projectSchema = z
  .object({
    projectTitle: trimmed(150).min(1, "projectTitle is required"),
    projectTech: trimmed(300).optional(),
    currentText: trimmed(4000).optional(),
    userPrompt,
  })
  .strict();

export const skillsSchema = z
  .object({
    role: trimmed(120).optional(),
    skills: skillsField,
    experience: experienceField,
  })
  .strict()
  .refine((v) => Boolean(v.role) || (Array.isArray(v.skills) && v.skills.length > 0), {
    message: "role or at least one skill is required",
    path: ["role"],
  });

export const jobTitleSchema = z
  .object({
    skills: skillsField,
    experience: experienceField,
  })
  .strict();

export const parseResumeJsonSchema = z
  .object({
    resumeText: trimmed(50_000).min(20, "resumeText must contain at least 20 characters"),
    format: z.enum(["editor", "skill_gap"]).default("editor"),
  })
  .strict();

export const parseLinkedinSchema = z
  .object({
    linkedinUrl: trimmed(300).min(1, "linkedinUrl is required"),
  })
  .strict();

export const skillGapAnalyzeSchema = z
  .object({
    resumeData: z
      .object({
        name: trimmed(160).optional(),
        role: trimmed(150).optional(),
        skills: skillsField,
        experience_years: z.coerce.number().min(0).max(60).optional(),
        experience: z.array(z.object({}).passthrough()).max(30).optional(),
        education: z.array(z.object({}).passthrough()).max(20).optional(),
        summary: trimmed(3000).optional(),
      })
      .passthrough(),
    jobDescription: trimmed(15_000).min(50, "jobDescription must contain at least 50 characters"),
  })
  .strict();

/**
 * Strict LinkedIn profile URL validation (SSRF defence): https only, linkedin.com host,
 * /in/<slug> path, no credentials, no custom port. Returns a normalized canonical URL or null.
 */
export function parseLinkedinProfileUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (url.username || url.password || url.port) return null;
  const host = url.hostname.toLowerCase();
  if (host !== "linkedin.com" && host !== "www.linkedin.com") return null;
  const match = url.pathname.match(/^\/in\/([A-Za-z0-9\-_%]{3,100})\/?$/);
  if (!match) return null;
  return `https://www.linkedin.com/in/${match[1]}`;
}
