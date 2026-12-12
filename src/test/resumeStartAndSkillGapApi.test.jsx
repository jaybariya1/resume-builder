import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent, waitFor, cleanup } from "@testing-library/react";

const mockApiPost = vi.fn();

vi.mock("../services/apiClient", () => ({
  apiPost: (...args) => mockApiPost(...args),
}));

vi.mock("../lib/supabaseClient", () => ({
  supabase: {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: { id: "user-1" } } }),
    },
    from: vi.fn(),
  },
}));

import ResumeStartModal from "../components/resume/ResumeStartModal";
import { ResumeInfoContext } from "../context/ResumeInfoContext";
import { parseResumeWithAI, analyzeSkillGap } from "../services/skillGapAnalyzer";

beforeEach(() => {
  mockApiPost.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("ResumeStartModal — Express API PDF & LinkedIn migration", () => {
  it("uploads PDF via FormData with format=editor to /api/ai/parse-resume and applies parsed data", async () => {
    const setResumeData = vi.fn();
    const onSelect = vi.fn();
    mockApiPost.mockResolvedValueOnce({
      firstName: "Grace",
      lastName: "Hopper",
      email: "grace@navy.mil",
      role: "Compiler Engineer",
      skills: ["COBOL", "Compilers"],
      experience: [{ title: "Rear Admiral", company: "US Navy", startDate: "1943", endDate: "1986", current: false, description: "Built COBOL" }],
      education: [{ degree: "Ph.D. Mathematics", school: "Yale", graduationDate: "1934" }],
      project: [{ title: "A-0 System", tech: "Assembly", description: "First compiler" }],
    });

    const { getByText, container } = render(
      <ResumeInfoContext.Provider value={{ setResumeData }}>
        <ResumeStartModal onSelect={onSelect} onClose={vi.fn()} />
      </ResumeInfoContext.Provider>
    );

    fireEvent.click(getByText("Upload existing resume"));

    const input = container.querySelector('input[type="file"]');
    const file = new File(["%PDF-1.4 sample"], "grace.pdf", { type: "application/pdf" });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => expect(getByText("Resume parsed successfully!")).toBeTruthy());

    expect(mockApiPost).toHaveBeenCalledTimes(1);
    const [path, body] = mockApiPost.mock.calls[0];
    expect(path).toBe("/api/ai/parse-resume");
    expect(body).toBeInstanceOf(FormData);
    expect(body.get("format")).toBe("editor");
    expect(body.get("file")).toBeInstanceOf(File);

    fireEvent.click(getByText(/fill my resume with this data/i));
    expect(setResumeData).toHaveBeenCalledTimes(1);
    const applied = setResumeData.mock.calls[0][0];
    expect(applied.firstName).toBe("Grace");
    expect(applied.lastName).toBe("Hopper");
    expect(applied.skills.map((s) => s.name)).toEqual(["COBOL", "Compilers"]);
    expect(onSelect).toHaveBeenCalledWith("prefilled");
  });

  it("handles LinkedIn 422 LINKEDIN_UNAVAILABLE with actionable guidance and PDF fallback button", async () => {
    const err = new Error(
      "LinkedIn blocks automated profile fetching. Please export your LinkedIn profile as a PDF (More → Save to PDF) and upload it instead."
    );
    err.status = 422;
    err.code = "LINKEDIN_UNAVAILABLE";
    mockApiPost.mockRejectedValueOnce(err);

    const { getByText, getByPlaceholderText } = render(
      <ResumeInfoContext.Provider value={{ setResumeData: vi.fn() }}>
        <ResumeStartModal onSelect={vi.fn()} onClose={vi.fn()} />
      </ResumeInfoContext.Provider>
    );

    fireEvent.click(getByText("Import from LinkedIn"));
    fireEvent.change(getByPlaceholderText("https://linkedin.com/in/your-name"), {
      target: { value: "https://www.linkedin.com/in/jane-doe" },
    });
    fireEvent.click(getByText("Import my LinkedIn profile"));

    await waitFor(() => expect(getByText(/LinkedIn blocks automated profile fetching/i)).toBeTruthy());
    expect(mockApiPost).toHaveBeenCalledWith("/api/ai/parse-linkedin", {
      linkedinUrl: "https://www.linkedin.com/in/jane-doe",
    });

    // Clicking "Upload PDF instead" switches cleanly to the PDF upload view
    fireEvent.click(getByText("Upload PDF instead"));
    expect(getByText("Click to upload your PDF")).toBeTruthy();
  });
});

describe("skillGapAnalyzer service — Express API migration", () => {
  it("parseResumeWithAI sends FormData with format=skill_gap for PDF File inputs", async () => {
    mockApiPost.mockResolvedValueOnce({
      name: "Ada Lovelace",
      role: "Mathematician",
      skills: ["Algorithms"],
      experience_years: 5,
      experience: [],
      education: [],
      summary: "Pioneer",
    });

    const file = new File(["%PDF-1.4 content"], "ada.pdf", { type: "application/pdf" });
    const parsed = await parseResumeWithAI(file);

    expect(parsed.name).toBe("Ada Lovelace");
    const [path, body] = mockApiPost.mock.calls[0];
    expect(path).toBe("/api/ai/parse-resume");
    expect(body).toBeInstanceOf(FormData);
    expect(body.get("format")).toBe("skill_gap");
    expect(body.get("file")).toBeInstanceOf(File);
  });

  it("parseResumeWithAI sends JSON with format=skill_gap for plain text inputs", async () => {
    mockApiPost.mockResolvedValueOnce({
      name: "Alan Turing",
      role: "Computer Scientist",
      skills: ["Cryptography"],
      experience_years: 10,
      experience: [],
      education: [],
      summary: "",
    });

    const parsed = await parseResumeWithAI("Alan Turing — Computer Scientist specializing in cryptography.");
    expect(parsed.name).toBe("Alan Turing");
    expect(mockApiPost).toHaveBeenCalledWith("/api/ai/parse-resume", {
      resumeText: "Alan Turing — Computer Scientist specializing in cryptography.",
      format: "skill_gap",
    });
  });

  it("analyzeSkillGap sends structured JSON to /api/skill-gap/analyze and returns analysis result", async () => {
    const expected = {
      job_title: "Full Stack Engineer",
      match_score: 78,
      matched_skills: ["React", "Node.js"],
      missing_skills: [{ skill: "Docker", priority: "high", reason: "Required for deployments" }],
      jd_required_skills: ["React", "Node.js", "Docker"],
      strengths: ["Strong JavaScript foundation"],
      weaknesses: ["No container experience"],
      overall_assessment: "Strong candidate with minor DevOps gap.",
      roadmap: [{ phase: 1, title: "Containers", items: [{ action: "Learn Docker", resource: "Docker Docs", time: "1 week", type: "course" }] }],
      resume_tips: ["Quantify API latency improvements"],
    };
    mockApiPost.mockResolvedValueOnce(expected);

    const resumeData = { name: "Jane", role: "Engineer", skills: ["React", "Node.js"], experience_years: 3 };
    const jd = "We are hiring a Full Stack Engineer proficient in React, Node.js, and Docker for cloud deployments.";
    const result = await analyzeSkillGap(resumeData, jd);

    expect(result).toEqual(expected);
    expect(mockApiPost).toHaveBeenCalledWith("/api/skill-gap/analyze", {
      resumeData,
      jobDescription: jd,
    });
  });
});
