import { describe, it, expect } from "vitest";
import { htmlToText, buildTxtContent } from "../hooks/useExport";

describe("useExport helpers", () => {
  it("htmlToText converts HTML lists, breaks, and entities to readable plain text", () => {
    const html = "<p>Summary &amp; highlights</p><ul><li>Built API</li><li>Cut latency &lt; 50ms</li></ul>";
    const text = htmlToText(html);

    expect(text).toContain("Summary & highlights");
    expect(text).toContain("• Built API");
    expect(text).toContain("• Cut latency < 50ms");
    expect(text).not.toContain("<p>");
    expect(text).not.toContain("<li>");
  });

  it("buildTxtContent formats header, summary, experience, education, and skills", () => {
    const txt = buildTxtContent({
      firstName: "Jane",
      lastName: "Doe",
      role: "Full-Stack Developer",
      email: "jane@example.com",
      city: "Austin",
      country: "USA",
      summary: "<p>Experienced engineer</p>",
      experience: [
        {
          title: "Senior Dev",
          company: "Acme",
          startDate: "2022-01",
          current: true,
          description: "<ul><li>Shipped features</li></ul>",
        },
      ],
      education: [{ degree: "B.S. CS", school: "UT Austin", graduationDate: "2020" }],
      skills: [{ name: "React" }, { name: "Node.js" }],
      sectionTitles: { 1: "Profile" },
    });

    expect(txt).toContain("JANE DOE");
    expect(txt).toContain("Full-Stack Developer");
    expect(txt).toContain("jane@example.com  |  Austin, USA");
    expect(txt).toContain("PROFILE");
    expect(txt).toContain("Senior Dev  ·  Acme  ·  2022-01 – Present");
    expect(txt).toContain("• Shipped features");
    expect(txt).toContain("B.S. CS  ·  UT Austin  ·  2020");
    expect(txt).toContain("React, Node.js");
  });
});
