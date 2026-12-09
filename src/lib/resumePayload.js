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

  return {
    user_id:          userId,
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
}

export function rowToResumeData(row) {
  return {
    // Spread section arrays and scalar content fields first
    ...row.content,
    // Overlay top-level column values (these win over anything in content)
    id:             row.id,
    title:          row.title || "",
    firstName:      (row.full_name || "").split(" ")[0] || "",
    lastName:       (row.full_name || "").split(" ").slice(1).join(" ") || "",
    role:           row.role || "",
    email:          row.email || "",
    templateId:     row.template_id || "",
    accentColor:    row.accent_color || null,
    stepOrder:      row.step_order || [1, 2, 3, 4, 5],
    sectionTitles:  row.section_titles || {},
    hideSkillLevel: row.hide_skill_level ?? false,
    profilePhoto:   row.profile_photo || "",
  };
}
