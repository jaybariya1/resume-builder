import React, { useState } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent, cleanup } from "@testing-library/react";

const mockApiPost = vi.fn();

vi.mock("../services/apiClient", () => ({
  apiPost: (...args) => mockApiPost(...args),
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
  mockApiPost.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("aiGenerator service — Express API migration & contract preservation", () => {
  it("generateSummary calls POST /api/ai/summary with currentText, userPrompt, and mode", async () => {
    mockApiPost.mockResolvedValueOnce("Improved summary text");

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
    expect(mockApiPost).toHaveBeenCalledTimes(1);
    expect(mockApiPost).toHaveBeenCalledWith("/api/ai/summary", {
      role: "Senior Backend Engineer",
      firstName: "Jane",
      lastName: "Doe",
      skills: [{ name: "Node.js" }],
      experience: [{ title: "Engineer" }],
      currentText: "Old summary",
      userPrompt: "Highlight distributed systems",
      mode: "improve",
    });
  });

  it("generateSummary returns prompt message without calling API when role is missing", async () => {
    const res = await generateSummary({ role: "" });
    expect(res).toBe("Please enter a Job Title / Role first.");
    expect(mockApiPost).not.toHaveBeenCalled();
  });

  it("generateExperienceBullets calls POST /api/ai/experience with userPrompt", async () => {
    mockApiPost.mockResolvedValueOnce("<ul><li>Led migration</li></ul>");

    const result = await generateExperienceBullets({
      jobTitle: "Tech Lead",
      company: "Acme",
      skills: [{ name: "React" }],
      currentText: "<p>Draft</p>",
      userPrompt: "Add measurable metrics",
    });

    expect(result).toBe("<ul><li>Led migration</li></ul>");
    expect(mockApiPost).toHaveBeenCalledWith("/api/ai/experience", {
      jobTitle: "Tech Lead",
      company: "Acme",
      skills: [{ name: "React" }],
      currentText: "<p>Draft</p>",
      userPrompt: "Add measurable metrics",
    });
  });

  it("improveExperience calls POST /api/ai/improve-experience and skips when currentText is empty", async () => {
    expect(await improveExperience({ jobTitle: "Dev", currentText: "" })).toBeNull();
    expect(mockApiPost).not.toHaveBeenCalled();

    mockApiPost.mockResolvedValueOnce("<ul><li>Sharper bullet</li></ul>");

    const result = await improveExperience({
      jobTitle: "Dev",
      currentText: "<ul><li>Worked on app</li></ul>",
      userPrompt: "Make more concise",
    });

    expect(result).toBe("<ul><li>Sharper bullet</li></ul>");
    expect(mockApiPost).toHaveBeenCalledWith("/api/ai/improve-experience", {
      jobTitle: "Dev",
      currentText: "<ul><li>Worked on app</li></ul>",
      userPrompt: "Make more concise",
    });
  });

  it("generateProjectDescription calls POST /api/ai/project and skips when projectTitle is empty", async () => {
    expect(await generateProjectDescription({ projectTitle: "" })).toBeNull();
    expect(mockApiPost).not.toHaveBeenCalled();

    mockApiPost.mockResolvedValueOnce("<ul><li>Built SkillSync AI</li></ul>");

    const result = await generateProjectDescription({
      projectTitle: "SkillSync AI",
      projectTech: "React, Express",
      currentText: "",
      userPrompt: "Emphasize AI architecture",
    });

    expect(result).toBe("<ul><li>Built SkillSync AI</li></ul>");
    expect(mockApiPost).toHaveBeenCalledWith("/api/ai/project", {
      projectTitle: "SkillSync AI",
      projectTech: "React, Express",
      currentText: "",
      userPrompt: "Emphasize AI architecture",
    });
  });

  it("suggestSkills and suggestJobTitles call /api/ai/skills and /api/ai/job-title", async () => {
    mockApiPost
      .mockResolvedValueOnce(["TypeScript", "Docker"])
      .mockResolvedValueOnce(["Full Stack Engineer"]);

    const skills = await suggestSkills({ role: "Backend Dev", skills: [], experience: [] });
    const titles = await suggestJobTitles({ skills: [{ name: "React" }], experience: [] });

    expect(skills).toEqual(["TypeScript", "Docker"]);
    expect(titles).toEqual(["Full Stack Engineer"]);
    expect(mockApiPost).toHaveBeenNthCalledWith(1, "/api/ai/skills", {
      role: "Backend Dev",
      skills: [],
      experience: [],
    });
    expect(mockApiPost).toHaveBeenNthCalledWith(2, "/api/ai/job-title", {
      skills: [{ name: "React" }],
      experience: [],
    });
  });

  it("generateContent legacy wrapper never forwards an array as currentText", async () => {
    mockApiPost.mockResolvedValueOnce("<ul><li>Bullet</li></ul>");

    await generateContent({
      type: "description",
      input: {
        role: "Engineer",
        company: "Acme",
        currentText: [{ degree: "B.S." }],
        userPrompt: "Focus on impact",
      },
    });

    expect(mockApiPost).toHaveBeenCalledWith("/api/ai/experience", {
      jobTitle: "Engineer",
      company: "Acme",
      currentText: "",
      userPrompt: "Focus on impact",
    });
  });

  it("propagates API errors cleanly", async () => {
    mockApiPost.mockRejectedValueOnce(new Error("Rate limit exceeded"));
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

  it("disables AI Optimize, shows unavailable notice, and never invokes AI API", () => {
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

    expect(mockApiPost).not.toHaveBeenCalled();
    expect(getAllByText(/education ai optimization is temporarily unavailable/i)).toHaveLength(2);

    const editors = container.querySelectorAll("[contenteditable]");
    expect(editors[0].innerHTML).toContain("Existing MIT coursework");
    expect(editors[1].innerHTML).toContain("Existing Stanford thesis");
  });
});
