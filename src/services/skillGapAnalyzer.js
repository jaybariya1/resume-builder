import { supabase } from "../lib/supabaseClient";
import { extractTextFromPDF as extractPdfText } from "../utils/pdfExtractor";
import { apiPost } from "./apiClient";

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
 * Save skill gap analysis result to Supabase
 */
export async function saveSkillGapAnalysis({ resumeData, jobDescription, result }) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("User not authenticated");

  const { data, error } = await supabase
    .from("skill_gap_analyses")
    .insert({
      user_id: user.id,
      candidate_name: resumeData?.name || null,
      candidate_role: resumeData?.role || null,
      job_title: result?.job_title || null,
      job_description: jobDescription,
      match_score: result?.match_score ?? null,
      matched_skills: result?.matched_skills || [],
      missing_skills: result?.missing_skills || [],
      jd_required_skills: result?.jd_required_skills || [],
      strengths: result?.strengths || [],
      weaknesses: result?.weaknesses || [],
      overall_assessment: result?.overall_assessment || null,
      roadmap: result?.roadmap || [],
      resume_tips: result?.resume_tips || [],
      resume_snapshot: resumeData || {},
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

/**
 * Load all skill gap analyses for the current user
 */
export async function loadSkillGapAnalyses() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("skill_gap_analyses")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) return [];
  return data || [];
}

/**
 * Load a saved resume from Supabase for the current user
 */
export async function loadUserResumes() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("resumes")
    .select("id, title, full_name, role, email, template_id, accent_color, profile_photo, updated_at, content")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  if (error) return [];
  return data || [];
}
