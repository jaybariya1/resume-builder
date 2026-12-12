import { normalizeResumeData } from "./resumeSchema";

/**
 * Pure mappers between flat client resume state and the Supabase `resumes` table schema.
 */
export function buildPayload(data, userId) {
  const {
    // Identity / top-level columns
    id: _id,
    title,
    firstName,
    lastName,
    role,
    email,
    templateId,
    accentColor,
    stepOrder,
    sectionTitles,
    hideSkillLevel,
    profilePhoto,
    // Everything else → content blob
    ...sectionData
  } = data;

  const payload = {
    title:            title || "Untitled Resume",
    full_name:        `${firstName || ""} ${lastName || ""}`.trim() || null,
    role:             role || null,
    email:            email || null,
    template_id:      templateId || null,
    accent_color:     accentColor || null,
    step_order:       stepOrder || [1, 2, 3, 4, 5],
    section_titles:   sectionTitles || {},
    hide_skill_level: hideSkillLevel ?? false,
    profile_photo:    profilePhoto || null,
    // Content blob: phone, location, summary, links, all section arrays
    content:          sectionData,
    updated_at:       new Date().toISOString(),
  };

  if (userId !== undefined) {
    payload.user_id = userId;
  }

  return payload;
}

export function rowToResumeData(row) {
  const safeRow = row && typeof row === "object" ? row : {};
  const content = safeRow.content && typeof safeRow.content === "object" ? safeRow.content : {};
  const fullName = typeof safeRow.full_name === "string" ? safeRow.full_name.trim() : "";
  const [firstName = "", ...restName] = fullName ? fullName.split(" ") : [""];

  return normalizeResumeData({
    // Spread section arrays and scalar content fields first
    ...content,
    // Overlay top-level column values (these win over anything in content)
    id:             safeRow.id ?? null,
    title:          safeRow.title || "",
    firstName:      firstName || content.firstName || "",
    lastName:       restName.join(" ") || content.lastName || "",
    role:           safeRow.role || "",
    email:          safeRow.email || "",
    templateId:     safeRow.template_id || "",
    accentColor:    safeRow.accent_color || null,
    stepOrder:      safeRow.step_order || [1, 2, 3, 4, 5],
    sectionTitles:  safeRow.section_titles || {},
    hideSkillLevel: safeRow.hide_skill_level ?? false,
    profilePhoto:   safeRow.profile_photo || "",
  });
}
