import React, { useState } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent, waitFor, cleanup } from "@testing-library/react";

const mockInvoke = vi.fn();

vi.mock("../lib/supabaseClient", () => ({
  supabase: {
    functions: {
      invoke: (...args) => mockInvoke(...args),
    },
  },
}));

import {
  generateSummary,
  generateExperienceBullets,
  improveExperience,
  generateProjectDescription,
  suggestSkills,
  suggestJobTitles,
  generateContent,
} from "../services/aiGenerator";
import { ResumeInfoContext } from "../context/ResumeInfoContext";
import EducationStep from "../components/resume/steps/EducationStep";

beforeEach(() => {
  mockInvoke.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("aiGenerator service — argument forwarding & contract preservation", () => {
  it("generateSummary forwards currentText, userPrompt, and mode to ai-resume", async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { success: true, data: "Improved summary text" },
      error: null,
    });

    const result = await generateSummary({
      role: "Senior Backend Engineer",
      firstName: "Jane",
      lastName: "Doe",
      skills: [{ name: "Node.js" }],
      experience: [{ title: "Engineer" }],
      currentText: "Old summary",
      userPrompt: "Highlight distributed systems",
      mode: "improve",
    });

    expect(result).toBe("Improved summary text");
    expect(mockInvoke).toHaveBeenCalledTimes(1);
    expect(mockInvoke).toHaveBeenCalledWith("ai-resume", {
      body: {
        type: "summary",
        payload: {
          role: "Senior Backend Engineer",
          firstName: "Jane",
          lastName: "Doe",
          skills: [{ name: "Node.js" }],
          experience: [{ title: "Engineer" }],
          currentText: "Old summary",
          userPrompt: "Highlight distributed systems",
          mode: "improve",
        },
      },
    });
  });

  it("generateSummary returns prompt message without calling Edge Function when role is missing", async () => {
    const res = await generateSummary({ role: "" });
    expect(res).toBe("Please enter a Job Title / Role first.");
    expect(mockInvoke).not.toHaveBeenCalled();
  });

  it("generateExperienceBullets forwards userPrompt alongside existing fields", async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { success: true, data: "<ul><li>Led migration</li></ul>" },
      error: null,
    });

    const result = await generateExperienceBullets({
      jobTitle: "Tech Lead",
      company: "Acme",
      skills: [{ name: "React" }],
      currentText: "<p>Draft</p>",
      userPrompt: "Add measurable metrics",
    });

    expect(result).toBe("<ul><li>Led migration</li></ul>");
    expect(mockInvoke).toHaveBeenCalledWith("ai-resume", {
      body: {
        type: "experience",
        payload: {
          jobTitle: "Tech Lead",
          company: "Acme",
          skills: [{ name: "React" }],
          currentText: "<p>Draft</p>",
          userPrompt: "Add measurable metrics",
        },
      },
    });
  });

  it("improveExperience forwards userPrompt and skips call when currentText is empty", async () => {
    expect(await improveExperience({ jobTitle: "Dev", currentText: "" })).toBeNull();
    expect(mockInvoke).not.toHaveBeenCalled();

    mockInvoke.mockResolvedValueOnce({
      data: { success: true, data: "<ul><li>Sharper bullet</li></ul>" },
      error: null,
    });

    const result = await improveExperience({
      jobTitle: "Dev",
      currentText: "<ul><li>Worked on app</li></ul>",
      userPrompt: "Make more concise",
    });

    expect(result).toBe("<ul><li>Sharper bullet</li></ul>");
    expect(mockInvoke).toHaveBeenCalledWith("ai-resume", {
      body: {
        type: "improve_experience",
        payload: {
          jobTitle: "Dev",
          currentText: "<ul><li>Worked on app</li></ul>",
          userPrompt: "Make more concise",
        },
      },
    });
  });

  it("generateProjectDescription forwards userPrompt and skips call when projectTitle is empty", async () => {
    expect(await generateProjectDescription({ projectTitle: "" })).toBeNull();
    expect(mockInvoke).not.toHaveBeenCalled();

    mockInvoke.mockResolvedValueOnce({
      data: { success: true, data: "<ul><li>Built SkillSync AI</li></ul>" },
      error: null,
    });

    const result = await generateProjectDescription({
      projectTitle: "SkillSync AI",
      projectTech: "React, Express",
      currentText: "",
      userPrompt: "Emphasize AI architecture",
    });

    expect(result).toBe("<ul><li>Built SkillSync AI</li></ul>");
    expect(mockInvoke).toHaveBeenCalledWith("ai-resume", {
      body: {
        type: "project",
        payload: {
          projectTitle: "SkillSync AI",
          projectTech: "React, Express",
          currentText: "",
          userPrompt: "Emphasize AI architecture",
        },
      },
    });
  });

  it("suggestSkills and suggestJobTitles preserve existing contracts", async () => {
    mockInvoke
      .mockResolvedValueOnce({ data: { success: true, data: ["TypeScript", "Docker"] }, error: null })
      .mockResolvedValueOnce({ data: { success: true, data: ["Full Stack Engineer"] }, error: null });

    const skills = await suggestSkills({ role: "Backend Dev", skills: [], experience: [] });
    const titles = await suggestJobTitles({ skills: [{ name: "React" }], experience: [] });

    expect(skills).toEqual(["TypeScript", "Docker"]);
    expect(titles).toEqual(["Full Stack Engineer"]);
    expect(mockInvoke).toHaveBeenNthCalledWith(1, "ai-resume", {
      body: { type: "skills", payload: { role: "Backend Dev", skills: [], experience: [] } },
    });
    expect(mockInvoke).toHaveBeenNthCalledWith(2, "ai-resume", {
      body: { type: "job_title", payload: { skills: [{ name: "React" }], experience: [] } },
    });
  });

  it("generateContent legacy wrapper never forwards an array as currentText", async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { success: true, data: "<ul><li>Bullet</li></ul>" },
      error: null,
    });

    await generateContent({
      type: "description",
      input: {
        role: "Engineer",
        company: "Acme",
        currentText: [{ degree: "B.S." }],
        userPrompt: "Focus on impact",
      },
    });

    expect(mockInvoke).toHaveBeenCalledWith("ai-resume", {
      body: {
        type: "experience",
        payload: {
          jobTitle: "Engineer",
          company: "Acme",
          skills: undefined,
          currentText: "",
          userPrompt: "Focus on impact",
        },
      },
    });
  });

  it("propagates Edge Function errors cleanly", async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { success: false, error: "Rate limit exceeded" },
      error: null,
    });

    await expect(generateSummary({ role: "Engineer" })).rejects.toThrow("Rate limit exceeded");
  });
});

describe("EducationStep AI optimization flow", () => {
  function Wrapper({ initialData }) {
    const [resumeData, setResumeData] = useState(initialData);
    const [isGenerating, setIsGenerating] = useState(false);
    return (
      <ResumeInfoContext.Provider value={{ resumeData, setResumeData, isGenerating, setIsGenerating }}>
        <EducationStep />
      </ResumeInfoContext.Provider>
    );
  }

  it("sends single-entry degree/school context (never education array) when generating new description", async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { success: true, data: "<ul><li>Dean's List, Distributed Systems coursework</li></ul>" },
      error: null,
    });

    const { getAllByRole } = render(
      <Wrapper
        initialData={{
          role: "Software Engineer",
          skills: [{ id: "s1", name: "Algorithms" }],
          education: [
            { id: "edu-1", degree: "B.S. Computer Science", school: "MIT", location: "Cambridge", graduationDate: "2024-05", gpa: "", description: "" },
            { id: "edu-2", degree: "M.S. AI", school: "Stanford", location: "CA", graduationDate: "2026-05", gpa: "", description: "" },
          ],
        }}
      />
    );

    const buttons = getAllByRole("button", { name: /ai optimize/i });
    fireEvent.click(buttons[0]);

    await waitFor(() => expect(mockInvoke).toHaveBeenCalledTimes(1));

    const [fnName, opts] = mockInvoke.mock.calls[0];
    expect(fnName).toBe("ai-resume");
    expect(opts.body.type).toBe("experience");
    expect(opts.body.payload.jobTitle).toBe("B.S. Computer Science");
    expect(opts.body.payload.company).toBe("MIT");
    expect(typeof opts.body.payload.currentText).toBe("string");
    expect(Array.isArray(opts.body.payload.currentText)).toBe(false);
    expect(opts.body.payload.userPrompt).toMatch(/education/i);
  });

  it("uses improve_experience when education entry already has description text", async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { success: true, data: "<ul><li>Improved academic highlights</li></ul>" },
      error: null,
    });

    const { getByRole } = render(
      <Wrapper
        initialData={{
          role: "Software Engineer",
          skills: [],
          education: [
            { id: "edu-1", degree: "B.S. CS", school: "State U", location: "", graduationDate: "", gpa: "", description: "<p>Relevant coursework in OS</p>" },
          ],
        }}
      />
    );

    fireEvent.click(getByRole("button", { name: /ai optimize/i }));

    await waitFor(() => expect(mockInvoke).toHaveBeenCalledTimes(1));

    const [fnName, opts] = mockInvoke.mock.calls[0];
    expect(fnName).toBe("ai-resume");
    expect(opts.body.type).toBe("improve_experience");
    expect(opts.body.payload.jobTitle).toBe("B.S. CS at State U");
    expect(opts.body.payload.currentText).toBe("<p>Relevant coursework in OS</p>");
    expect(opts.body.payload.userPrompt).toMatch(/education/i);
  });
});
