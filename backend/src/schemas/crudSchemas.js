import { z } from "zod";
import { HttpError } from "../middleware/errorHandler.js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const POSITIVE_INT_REGEX = /^[1-9]\d{0,18}$/;

/**
 * Conservative ID validator: accepts either UUID or positive integer strings
 * until the live database PK types are verified via SQL inspection.
 */
export const recordIdSchema = z
  .string()
  .trim()
  .refine((v) => UUID_REGEX.test(v) || POSITIVE_INT_REGEX.test(v), {
    message: "Invalid record identifier format",
  });

export function parseRecordId(rawId) {
  const result = recordIdSchema.safeParse(rawId);
  if (!result.success) {
    throw new HttpError(400, "Invalid record identifier", "VALIDATION_ERROR");
  }
  return result.data;
}

const nullableTrimmed = (max) => z.string().trim().max(max).nullable().optional();

const resumeFields = {
  title: nullableTrimmed(200),
  full_name: nullableTrimmed(200),
  role: nullableTrimmed(150),
  email: nullableTrimmed(254),
  template_id: nullableTrimmed(80),
  accent_color: nullableTrimmed(40),
  step_order: z.array(z.number().int().min(0).max(20)).max(20).nullable().optional(),
  section_titles: z.record(z.string().max(40), z.string().max(120)).nullable().optional(),
  hide_skill_level: z.boolean().nullable().optional(),
  // Up to ~3.2M chars to accommodate base64 data URLs of 2 MB images
  profile_photo: z.string().max(3_200_000).nullable().optional(),
  content: z.record(z.string(), z.unknown()).nullable().optional(),
  // Accepted if sent by existing client mappers, but always overwritten server-side
  updated_at: z.string().max(64).optional(),
};

/**
 * Strict schema for POST /api/resumes.
 * Rejects client-supplied `user_id`, `id`, `created_at`, or unknown columns.
 */
export const resumeCreateSchema = z.object(resumeFields).strict();

/**
 * Strict schema for PATCH /api/resumes/:id.
 * Rejects empty bodies and client-supplied `user_id`, `id`, `created_at`.
 */
export const resumeUpdateSchema = z
  .object(resumeFields)
  .strict()
  .refine((data) => Object.keys(data).some((k) => k !== "updated_at"), {
    message: "At least one updatable resume field is required",
  });

/**
 * Strict schema for POST /api/skill-gap (saving an analysis to history).
 * Matches `saveSkillGapAnalysis({ resumeData, jobDescription, result })`.
 * Rejects client-supplied `user_id`, `id`, or `created_at`.
 */
export const skillGapSaveSchema = z
  .object({
    resumeData: z.record(z.string(), z.unknown()).optional().default({}),
    jobDescription: z.string().trim().min(1, "jobDescription is required").max(20_000),
    result: z
      .object({
        job_title: nullableTrimmed(200),
        match_score: z.coerce.number().min(0).max(100).nullable().optional(),
        matched_skills: z.array(z.unknown()).max(200).optional().default([]),
        missing_skills: z.array(z.unknown()).max(200).optional().default([]),
        jd_required_skills: z.array(z.unknown()).max(200).optional().default([]),
        strengths: z.array(z.unknown()).max(50).optional().default([]),
        weaknesses: z.array(z.unknown()).max(50).optional().default([]),
        overall_assessment: nullableTrimmed(4000),
        roadmap: z.array(z.unknown()).max(20).optional().default([]),
        resume_tips: z.array(z.unknown()).max(50).optional().default([]),
      })
      .passthrough(),
  })
  .strict();
