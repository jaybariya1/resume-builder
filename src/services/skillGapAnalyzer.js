import { extractTextFromPDF as extractPdfText } from "../utils/pdfExtractor";
import { apiDelete, apiGet, apiPost } from "./apiClient";
import { listResumes } from "./resumeApi";

/**
 * Parse a resume PDF file or plain resume text using the Express backend
 * (`POST /api/ai/parse-resume`, format="skill_gap").
 */
export async function parseResumeWithAI(input) {
  if (typeof Blob !== "undefined" && input instanceof Blob) {
    const formData = new FormData();
    formData.append("file", input, input.name || "resume.pdf");
    formData.append("format", "skill_gap");
    return await apiPost("/api/ai/parse-resume", formData);
  }

  return await apiPost("/api/ai/parse-resume", {
    resumeText: String(input ?? ""),
    format: "skill_gap",
  });
}

/**
 * Analyze skill gaps between resume and job description via Express backend
 * (`POST /api/skill-gap/analyze`).
 */
export async function analyzeSkillGap(resumeData, jobDescription) {
  return await apiPost("/api/skill-gap/analyze", {
    resumeData: resumeData || {},
    jobDescription: String(jobDescription ?? ""),
  });
}

/**
 * Extract text from PDF using shared pdfjs-dist extractor (preserved for compatibility).
 */
export async function extractTextFromPDF(file) {
  return extractPdfText(file);
}

/**
 * Save skill gap analysis result via Express backend (`POST /api/skill-gap`).
 */
export async function saveSkillGapAnalysis({ resumeData, jobDescription, result }) {
  return await apiPost("/api/skill-gap", {
    resumeData: resumeData || {},
    jobDescription: String(jobDescription ?? ""),
    result: result || {},
  });
}

/**
 * Load all skill gap analyses for the current user (`GET /api/skill-gap`).
 */
export async function loadSkillGapAnalyses() {
  try {
    const data = await apiGet("/api/skill-gap");
    return data || [];
  } catch {
    return [];
  }
}

/**
 * Retrieve a single skill gap analysis by ID (`GET /api/skill-gap/:id`).
 */
export async function loadSkillGapAnalysisById(id) {
  return await apiGet(`/api/skill-gap/${encodeURIComponent(id)}`);
}

/**
 * Delete a skill gap analysis by ID (`DELETE /api/skill-gap/:id`).
 */
export async function deleteSkillGapAnalysis(id) {
  return await apiDelete(`/api/skill-gap/${encodeURIComponent(id)}`);
}

/**
 * Load saved resumes for the current user via Resume API (`GET /api/resumes`).
 */
export async function loadUserResumes() {
  try {
    const data = await listResumes();
    return data || [];
  } catch {
    return [];
  }
}
