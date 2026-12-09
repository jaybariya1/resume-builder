import React, { useState } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent, cleanup } from "@testing-library/react";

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

describe("EducationStep AI optimization temporarily disabled", () => {
  function Wrapper({ initialData }) {
    const [resumeData, setResumeData] = useState(initialData);
    return (
      <ResumeInfoContext.Provider value={{ resumeData, setResumeData }}>
        <EducationStep />
      </ResumeInfoContext.Provider>
    );
  }

  it("disables AI Optimize, shows unavailable notice, and never invokes ai-resume", () => {
    const { getAllByRole, getAllByText, container } = render(
      <Wrapper
        initialData={{
          role: "Software Engineer",
          skills: [{ id: "s1", name: "Algorithms" }],
          education: [
            { id: "edu-1", degree: "B.S. Computer Science", school: "MIT", location: "Cambridge", graduationDate: "2024-05", gpa: "", description: "<p>Existing MIT coursework</p>" },
            { id: "edu-2", degree: "M.S. AI", school: "Stanford", location: "CA", graduationDate: "2026-05", gpa: "", description: "<p>Existing Stanford thesis</p>" },
          ],
        }}
      />
    );

    const buttons = getAllByRole("button", { name: /ai optimize/i });
    expect(buttons).toHaveLength(2);

    for (const btn of buttons) {
      expect(btn.disabled).toBe(true);
      fireEvent.click(btn);
    }

    expect(mockInvoke).not.toHaveBeenCalled();
    expect(getAllByText(/education ai optimization is temporarily unavailable/i)).toHaveLength(2);

    const editors = container.querySelectorAll("[contenteditable]");
    expect(editors[0].innerHTML).toContain("Existing MIT coursework");
    expect(editors[1].innerHTML).toContain("Existing Stanford thesis");
  });
});
