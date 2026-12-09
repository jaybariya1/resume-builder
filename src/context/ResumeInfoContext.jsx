import React, { createContext, useState, useEffect, useRef } from "react";
import { supabase } from "../lib/supabaseClient";

export const ResumeInfoContext = createContext();

const LOCAL_DRAFT_KEY = "resume_draft";

// Fields that live as top-level DB columns (not inside the content blob)
const COLUMN_FIELDS = [
  "id", "title", "full_name", "firstName", "lastName",
  "role", "email",
  "templateId", "accentColor",
  "stepOrder", "sectionTitles", "hideSkillLevel",
  "profilePhoto",
];

export const ResumeInfoProvider = ({ children }) => {
  const [resumeData, setResumeData] = useState({
    id: null,
    title: "",
    sectionTitles: {},
    stepOrder: [1, 2, 3, 4, 5],
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    location: "",
    summary: "",
    role: "",
    linkedin: "",
    github: "",
    portfolio: "",
    website: "",
    templateId: "",
    accentColor: null,
    profilePhoto: "",
    hideSkillLevel: false,
    experience: [],
    education: [],
    skills: [],
    project: [],
    certifications: [],
    languages: [],
    volunteer: [],
    awards: [],
  });

  const [inputFields, setInputFields] = useState({
    linkedin: false,
    github: false,
    portfolio: false,
    website: false,
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [loading, setLoading] = useState(false);

  // Persist draft when there's a valid saved resume
  useEffect(() => {
    if (resumeData?.id) {
      localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(resumeData));
    }
  }, [resumeData]);

  const clearDraft = () => {
    localStorage.removeItem(LOCAL_DRAFT_KEY);
    setResumeData((prev) => ({ ...prev, id: null }));
  };

  // ── Build the DB payload from flat resumeData ────────────────────────────
  // Separates top-level columns from the content blob cleanly.
  const buildPayload = (data, userId) => {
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
  };

  // ── Reconstruct flat resumeData from DB row ──────────────────────────────
  const rowToResumeData = (row) => ({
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
  });

  // ── saveResume ───────────────────────────────────────────────────────────
  const saveResume = async (mode, resumeId, currentData) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const payload = buildPayload(currentData, user.id);

    let response;
    if (resumeId !== null) {
      response = await supabase
        .from("resumes")
        .update(payload)
        .eq("id", resumeId)
        .select("id")
        .single();
    } else {
      response = await supabase
        .from("resumes")
        .insert(payload)
        .select("id")
        .single();
    }

    const { data, error } = response;
    if (error) {
      console.error("Save failed:", error);
      return resumeId;
    }

    // On first create, return the new id so the editor can set it
    if (mode === "create" && resumeId === null) {
      return data.id;
    }
    return resumeId;
  };

  // ── loadResumeById ───────────────────────────────────────────────────────
  const loadResumeById = async (resumeId) => {
    setLoading(true);
    const { data, error } = await supabase
      .from("resumes")
      .select("*")
      .eq("id", resumeId)
      .single();

    if (error) {
      console.error("Failed to load resume:", error);
    } else {
      setResumeData(rowToResumeData(data));
    }
    setLoading(false);
  };

  return (
    <ResumeInfoContext.Provider
      value={{
        resumeData, setResumeData,
        inputFields, setInputFields,
        isGenerating, setIsGenerating,
        saveResume, loading,
        loadResumeById, clearDraft,
      }}
    >
      {children}
    </ResumeInfoContext.Provider>
  );
};
