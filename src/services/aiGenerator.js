import { apiPost } from "./apiClient";

function omitNullish(obj) {
  const clean = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined && value !== null) {
      clean[key] = value;
    }
  }
  return clean;
}

/** Generate or improve a professional summary. Returns plain text. */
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
  const payload = omitNullish({
    role,
    firstName,
    lastName,
    skills,
    experience,
    currentText,
    userPrompt,
    mode,
  });
  return await apiPost("/api/ai/summary", payload);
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
  const payload = omitNullish({
    jobTitle,
    company,
    skills,
    currentText,
    userPrompt,
  });
  return await apiPost("/api/ai/experience", payload);
}

/** Improve existing experience bullets. Returns HTML string. */
export async function improveExperience({ jobTitle, currentText, userPrompt }) {
  if (!currentText) return null;
  const payload = omitNullish({
    jobTitle,
    currentText,
    userPrompt,
  });
  return await apiPost("/api/ai/improve-experience", payload);
}

/** Generate project description bullets. Returns HTML string. */
export async function generateProjectDescription({
  projectTitle,
  projectTech,
  currentText,
  userPrompt,
}) {
  if (!projectTitle) return null;
  const payload = omitNullish({
    projectTitle,
    projectTech,
    currentText,
    userPrompt,
  });
  return await apiPost("/api/ai/project", payload);
}

/** Suggest skills for a role. Returns string[]. */
export async function suggestSkills({ role, skills, experience }) {
  if (!role && (!skills || skills.length === 0)) return [];
  const payload = omitNullish({ role, skills, experience });
  return await apiPost("/api/ai/skills", payload);
}

/** Suggest job titles. Returns string[]. */
export async function suggestJobTitles({ skills, experience }) {
  const payload = omitNullish({ skills, experience });
  return await apiPost("/api/ai/job-title", payload);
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
