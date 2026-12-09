import { describe, it, expect } from "vitest";
import { buildPayload, rowToResumeData } from "../lib/resumePayload";

describe("resumePayload mappers", () => {
  it("buildPayload separates top-level columns from content blob", () => {
    const input = {
      id: "res-123",
      title: "Frontend Engineer",
      firstName: "Ada",
      lastName: "Lovelace",
      role: "Staff Engineer",
      email: "ada@example.com",
      phone: "123-456-7890",
      location: "London, UK",
      summary: "<p>Builder</p>",
      templateId: "sidebar",
      accentColor: "#f97316",
      stepOrder: [2, 1, 3, 4, 5],
      sectionTitles: { 1: "About" },
      hideSkillLevel: true,
      profilePhoto: "data:image/png;base64,abc",
      experience: [{ id: "e1", title: "Engineer", company: "Analytical" }],
      skills: [{ id: "s1", name: "Math", level: 3 }],
    };

    const payload = buildPayload(input, "user-1");

    expect(payload.user_id).toBe("user-1");
    expect(payload.title).toBe("Frontend Engineer");
    expect(payload.full_name).toBe("Ada Lovelace");
    expect(payload.role).toBe("Staff Engineer");
    expect(payload.email).toBe("ada@example.com");
    expect(payload.template_id).toBe("sidebar");
    expect(payload.accent_color).toBe("#f97316");
    expect(payload.step_order).toEqual([2, 1, 3, 4, 5]);
    expect(payload.section_titles).toEqual({ 1: "About" });
    expect(payload.hide_skill_level).toBe(true);
    expect(payload.profile_photo).toBe("data:image/png;base64,abc");
    expect(payload.content).toEqual({
      phone: "123-456-7890",
      location: "London, UK",
      summary: "<p>Builder</p>",
      experience: [{ id: "e1", title: "Engineer", company: "Analytical" }],
      skills: [{ id: "s1", name: "Math", level: 3 }],
    });
    expect(payload.content.id).toBeUndefined();
    expect(payload.content.firstName).toBeUndefined();
  });

  it("buildPayload applies defaults for empty fields", () => {
    const payload = buildPayload({}, "user-2");

    expect(payload.title).toBe("Untitled Resume");
    expect(payload.full_name).toBeNull();
    expect(payload.step_order).toEqual([1, 2, 3, 4, 5]);
    expect(payload.section_titles).toEqual({});
    expect(payload.hide_skill_level).toBe(false);
  });

  it("rowToResumeData reconstructs flat resume state with top-level precedence", () => {
    const row = {
      id: "res-456",
      title: "Backend Resume",
      full_name: "Grace Brewster Hopper",
      role: "Systems Architect",
      email: "grace@example.com",
      template_id: "modern",
      accent_color: "#1e293b",
      step_order: [1, 2, 3, 4, 5],
      section_titles: { 2: "Work" },
      hide_skill_level: false,
      profile_photo: "",
      content: {
        phone: "555-0100",
        summary: "Compiler pioneer",
        role: "Stale Role",
        experience: [{ id: "1", title: "Admiral" }],
      },
    };

    const data = rowToResumeData(row);

    expect(data.id).toBe("res-456");
    expect(data.firstName).toBe("Grace");
    expect(data.lastName).toBe("Brewster Hopper");
    expect(data.role).toBe("Systems Architect");
    expect(data.phone).toBe("555-0100");
    expect(data.experience).toMatchObject([
      { id: "1", title: "Admiral", company: "", current: false },
    ]);
  });
});
