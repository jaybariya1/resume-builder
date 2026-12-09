import React from "react";
import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { Packer } from "docx";
import { normalizeResumeData } from "../lib/resumeSchema";
import { rowToResumeData } from "../lib/resumePayload";
import { TEMPLATES } from "../components/resume/templates";
import { buildTxtContent, buildDocxDocument } from "../hooks/useExport";

afterEach(() => {
  cleanup();
});

const LEGACY_SUPABASE_ROW = {
  id: "legacy-row-1",
  title: "Legacy Full Stack Resume",
  full_name: "Maya Lin",
  role: "Principal Engineer",
  email: "maya@example.com",
  template_id: "modern",
  accent_color: "#ea580c",
  step_order: null,
  section_titles: { 1: "Career Highlights" },
  hide_skill_level: false,
  profile_photo: null,
  content: {
    phone: "555-0142",
    city: "Austin",
    country: "USA",
    location: "",
    summary: "<p>Built reliable cloud platforms.</p>",
    experience: [
      {
        id: "e1",
        jobTitle: "Staff Engineer",
        organization: "CloudCorp",
        startDate: "2021-01",
        currentlyWorking: true,
        responsibilities: "<ul><li>Scaled API to 10M req/day</li></ul>",
      },
    ],
    education: [
      {
        id: "ed1",
        degree: "B.S. Computer Science",
        institution: "UT Austin",
        graduationDate: "2019",
      },
    ],
    skills: ["Go", { id: "s2", name: "PostgreSQL", level: 3 }],
    project: [
      {
        id: "p1",
        name: "SkillSync Engine",
        technologies: "React, Node.js",
        link: "https://github.com/maya/skillsync",
        description: "<ul><li>Automated resume matching</li></ul>",
      },
    ],
    certifications: [
      { id: "c1", name: "AWS Solutions Architect", issuer: "Amazon", date: "2024" },
    ],
    languages: [
      { id: "l1", language: "Japanese", level: "Fluent" },
    ],
    volunteer: [
      { id: "v1", role: "Code Mentor", organization: "Girls Who Code", startDate: "2022", endDate: "Present", description: "Mentored 20 students" },
    ],
    awards: [
      { id: "a1", name: "Best Engineer 2025", organization: "CloudCorp", date: "2025", description: "Recognized for reliability" },
    ],
  },
};

describe("resumeSchema & backward compatibility", () => {
  it("normalizes legacy Supabase rows without losing any field", () => {
    const normalized = rowToResumeData(LEGACY_SUPABASE_ROW);

    expect(normalized.id).toBe("legacy-row-1");
    expect(normalized.firstName).toBe("Maya");
    expect(normalized.lastName).toBe("Lin");
    expect(normalized.fullLocation).toBe("Austin, USA");
    expect(normalized.stepOrder).toEqual([1, 2, 3, 4, 5]);
    expect(normalized.experience[0]).toMatchObject({
      title: "Staff Engineer",
      company: "CloudCorp",
      current: true,
    });
    expect(normalized.education[0].school).toBe("UT Austin");
    expect(normalized.skills.map((s) => s.name)).toEqual(["Go", "PostgreSQL"]);
    expect(normalized.project[0]).toMatchObject({
      title: "SkillSync Engine",
      tech: "React, Node.js",
      url: "https://github.com/maya/skillsync",
    });
    expect(normalized.languages[0]).toMatchObject({
      name: "Japanese",
      proficiency: "Fluent",
    });
    expect(normalized.awards[0]).toMatchObject({
      title: "Best Engineer 2025",
      issuer: "CloudCorp",
    });
  });

  it("handles null, undefined, and missing arrays safely", () => {
    const empty = normalizeResumeData(null);
    expect(empty.firstName).toBe("");
    expect(empty.fullLocation).toBe("");
    expect(empty.experience).toEqual([]);
    expect(empty.education).toEqual([]);
    expect(empty.skills).toEqual([]);
    expect(empty.project).toEqual([]);
    expect(empty.certifications).toEqual([]);
    expect(empty.languages).toEqual([]);
    expect(empty.volunteer).toEqual([]);
    expect(empty.awards).toEqual([]);
  });
});

describe("Templates 1–9 schema parity", () => {
  const resumeData = rowToResumeData(LEGACY_SUPABASE_ROW);

  for (const [templateKey, meta] of Object.entries(TEMPLATES)) {
    it(`renders all core, project, location, and additional sections in template "${templateKey}"`, () => {
      const Component = meta.component;
      const { container } = render(<Component data={resumeData} />);
      const text = container.textContent || "";

      expect(text).toContain("Maya");
      expect(text).toContain("Lin");
      expect(text).toContain("Austin, USA");
      expect(text).toContain("Career Highlights");
      expect(text).toContain("Built reliable cloud platforms.");
      expect(text).toContain("Staff Engineer");
      expect(text).toContain("UT Austin");
      expect(text).toContain("PostgreSQL");
      expect(text).toContain("SkillSync Engine");
      expect(text).toContain("React, Node.js");
      expect(text).toContain("AWS Solutions Architect");
      expect(text).toContain("Japanese");
      expect(text).toContain("Fluent");
      expect(text).toContain("Code Mentor");
      expect(text).toContain("Girls Who Code");
      expect(text).toContain("Best Engineer 2025");
    });
  }
});

describe("Export consistency (TXT & DOCX) with canonical and legacy fields", () => {
  it("buildTxtContent includes canonical project title/tech/url, legacy languages, location, and all additional sections", () => {
    const resumeData = rowToResumeData(LEGACY_SUPABASE_ROW);
    const txt = buildTxtContent(resumeData);

    expect(txt).toContain("MAYA LIN");
    expect(txt).toContain("Austin, USA");
    expect(txt).toContain("CAREER HIGHLIGHTS");
    expect(txt).toContain("SkillSync Engine  ·  React, Node.js  ·  https://github.com/maya/skillsync");
    expect(txt).toContain("AWS Solutions Architect  ·  Amazon  ·  2024");
    expect(txt).toContain("Japanese (Fluent)");
    expect(txt).toContain("Code Mentor  ·  Girls Who Code  ·  2022 – Present");
    expect(txt).toContain("Best Engineer 2025  ·  CloudCorp  ·  2025");
  });

  it("buildDocxDocument generates a valid DOCX archive from canonical/legacy resume data", async () => {
    const resumeData = rowToResumeData(LEGACY_SUPABASE_ROW);
    const doc = await buildDocxDocument(resumeData);
    const buffer = await Packer.toBuffer(doc);

    expect(buffer[0]).toBe(0x50);
    expect(buffer[1]).toBe(0x4b);
    expect(buffer.byteLength).toBeGreaterThan(2000);
  });
});
