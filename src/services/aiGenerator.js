import { supabase } from "../lib/supabaseClient";

/**
 * Core caller — invokes the ai-resume Supabase Edge Function
 */
async function callAI(type, payload = {}) {
  const { data, error } = await supabase.functions.invoke("ai-resume", {
    body: { type, payload },
  });

  if (error) {
    console.error(`[AI] Error calling '${type}':`, error);
    throw new Error(error.message || "AI generation failed");
  }

  if (!data?.success) {
    throw new Error(data?.error || "AI returned an unsuccessful response");
  }

  return data.data;
}

/** Generate or improve a professional summary. Returns plain text/HTML. */
export async function generateSummary({
  role,
  firstName,
  lastName,
  skills,
  experience,
  currentText,
  userPrompt,
  mode,
}) {
  if (!role) return "Please enter a Job Title / Role first.";
  const payload = { role, firstName, lastName, skills, experience };
  if (currentText !== undefined) payload.currentText = currentText;
  if (userPrompt !== undefined) payload.userPrompt = userPrompt;
  if (mode !== undefined) payload.mode = mode;
  return await callAI("summary", payload);
}

/** Generate experience bullet points. Returns HTML string. */
export async function generateExperienceBullets({
  jobTitle,
  company,
  skills,
  currentText,
  userPrompt,
}) {
  if (!jobTitle && !company) return null;
  const payload = { jobTitle, company, skills, currentText };
  if (userPrompt !== undefined) payload.userPrompt = userPrompt;
  return await callAI("experience", payload);
}

/** Improve existing experience bullets. Returns HTML string. */
export async function improveExperience({ jobTitle, currentText, userPrompt }) {
  if (!currentText) return null;
  const payload = { jobTitle, currentText };
  if (userPrompt !== undefined) payload.userPrompt = userPrompt;
  return await callAI("improve_experience", payload);
}

/** Generate project description bullets. Returns HTML string. */
export async function generateProjectDescription({
  projectTitle,
  projectTech,
  currentText,
  userPrompt,
}) {
  if (!projectTitle) return null;
  const payload = { projectTitle, projectTech, currentText };
  if (userPrompt !== undefined) payload.userPrompt = userPrompt;
  return await callAI("project", payload);
}

/** Suggest skills for a role. Returns string[]. */
export async function suggestSkills({ role, skills, experience }) {
  if (!role && (!skills || skills.length === 0)) return [];
  return await callAI("skills", { role, skills, experience });
}

/** Suggest job titles. Returns string[]. */
export async function suggestJobTitles({ skills, experience }) {
  return await callAI("job_title", { skills, experience });
}

/** Legacy wrapper for backwards compatibility */
export async function generateContent({ type, input = {} }) {
  const {
    role,
    firstName,
    lastName,
    skills,
    experience,
    currentText,
    userPrompt,
    mode,
  } = input;
  if (!role) return "Please enter a Job Title / Role first.";
  if (type === "summary") {
    return await generateSummary({
      role,
      firstName,
      lastName,
      skills,
      experience,
      currentText,
      userPrompt,
      mode,
    });
  }
  if (type === "description") {
    return await generateExperienceBullets({
      jobTitle: role,
      company: input.company || "",
      skills,
      currentText: typeof currentText === "string" ? currentText : "",
      userPrompt,
    });
  }
  throw new Error(`Unknown generation type: ${type}`);
}
