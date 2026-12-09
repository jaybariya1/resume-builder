import { supabase } from "../lib/supabaseClient";

async function callAI(prompt) {
  const { data, error } = await supabase.functions.invoke("analysis-ai", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ prompt }),
  });

  if (error) {
    console.error(`[AI] Error calling ai:`, error);
    throw new Error(error.message || "AI generation failed");
  }

  if (!data?.success) {
    throw new Error(data?.error || "AI returned an unsuccessful response");
  }

  console.log("[AI] Raw response:", data);

  console.log("[AI] ddd response:", data?.data?.content?.[0]?.text);

  // Edge function returns { success: true, response: "<json string>", ...geminiMeta }
  if (typeof data?.response === "string" && data.response.length > 0) {
    return data.response;
  }

  // Gemini full object format: candidates[0].content.parts[0].text
  const geminiText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (geminiText) return geminiText;

  // Anthropic-style format fallback
  if (data?.content?.[0]?.text) return data.content[0].text;

  throw new Error("Could not extract text from AI response");
}

/**
 * Parse resume text using AI → structured data
 */
export async function parseResumeWithAI(resumeText) {
  const prompt = `Extract structured information from this resume text. Return ONLY a valid JSON object with no markdown, no explanation, no backticks.

Resume text:
${resumeText.slice(0, 4000)}

Return this exact JSON structure:
{
  "name": "full name or empty string",
  "role": "current/target job title or empty string",
  "skills": ["skill1", "skill2", "skill3"],
  "experience_years": 0,
  "experience": [{"title": "", "company": "", "duration": ""}],
  "education": [{"degree": "", "institution": ""}],
  "summary": "brief professional summary"
}`;

  const raw = await callAI(prompt);
  try {
    const clean = raw.replace(/```json|```/g, "").trim();
    return JSON.parse(clean);
  } catch {
    return { skills: [], experience: [], education: [], name: "", role: "", experience_years: 0, summary: "" };
  }
}

/**
 * Analyze skill gaps between resume and job description
 */
export async function analyzeSkillGap(resumeData, jobDescription) {
  const resumeSkills = Array.isArray(resumeData.skills) ? resumeData.skills : [];

  const prompt = `You are a senior technical recruiter and career coach. Analyze the skill gap between this candidate's resume and the job description.

CANDIDATE SKILLS: ${resumeSkills.join(", ") || "Not specified"}
CANDIDATE ROLE: ${resumeData.role || "Not specified"}
CANDIDATE EXPERIENCE: ${resumeData.experience_years || 0} years

JOB DESCRIPTION:
${jobDescription.slice(0, 3000)}

Return ONLY a valid JSON object with no markdown, no backticks, no explanation:
{
  "job_title": "extracted job title from JD",
  "match_score": 72,
  "matched_skills": ["skill1", "skill2"],
  "missing_skills": [
    {"skill": "React", "priority": "high", "reason": "Core requirement mentioned 3 times"},
    {"skill": "Docker", "priority": "medium", "reason": "Nice to have for deployment"}
  ],
  "jd_required_skills": ["skill1", "skill2", "skill3"],
  "strengths": ["strength1", "strength2"],
  "weaknesses": ["weakness1", "weakness2"],
  "overall_assessment": "2-3 sentence overall fit assessment",
  "roadmap": [
    {
      "phase": 1,
      "title": "Quick Wins (0–2 weeks)",
      "items": [
        {"action": "Learn React hooks", "resource": "React official docs", "time": "3 days", "type": "course"},
        {"action": "Build a todo app", "resource": "Build on GitHub", "time": "2 days", "type": "project"}
      ]
    },
    {
      "phase": 2,
      "title": "Core Skills (2–6 weeks)",
      "items": [
        {"action": "Master TypeScript", "resource": "TypeScript Handbook", "time": "2 weeks", "type": "course"}
      ]
    },
    {
      "phase": 3,
      "title": "Advanced Growth (6–12 weeks)",
      "items": [
        {"action": "Contribute to open source", "resource": "GitHub", "time": "Ongoing", "type": "project"}
      ]
    }
  ],
  "resume_tips": [
    "Add quantified achievements to experience bullets",
    "Include specific technologies in your skills section"
  ]
}`;

  const raw = await callAI(prompt);
  console.log("[AI] Extracted text:", raw);
  try {
    const clean = raw.replace(/```json|```/g, "").trim();
    return JSON.parse(clean);
  } catch {
    throw new Error("Failed to parse AI response. Please try again.");
  }
}

/**
 * Extract text from PDF using FileReader + basic text extraction
 */
export async function extractTextFromPDF(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const buffer = e.target.result;
      const bytes = new Uint8Array(buffer);
      let text = "";
      let i = 0;
      while (i < bytes.length) {
        if (bytes[i] === 0x28) {
          i++;
          while (i < bytes.length && bytes[i] !== 0x29) {
            if (bytes[i] >= 32 && bytes[i] < 127) {
              text += String.fromCharCode(bytes[i]);
            } else if (bytes[i] === 13 || bytes[i] === 10) {
              text += " ";
            }
            i++;
          }
          text += " ";
        }
        i++;
      }
      const cleaned = text
        .replace(/[^\x20-\x7E\n]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      resolve(cleaned.length > 100 ? cleaned : "PDF text extraction limited. Skills detected from filename.");
    };
    reader.readAsArrayBuffer(file);
  });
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
