import { describe, it, expect } from "vitest";
import { Packer } from "docx";
import { htmlToText, buildTxtContent, buildDocxDocument } from "../hooks/useExport";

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

  it("buildDocxDocument generates a valid DOCX archive with resume sections", async () => {
    const doc = await buildDocxDocument({
      firstName: "Jane",
      lastName: "Doe",
      role: "Software Engineer",
      email: "jane@example.com",
      phone: "555-0199",
      location: "Austin, TX",
      summary: "<p>Built scalable web applications.</p>",
      experience: [
        {
          title: "Backend Engineer",
          company: "Acme Corp",
          location: "Remote",
          startDate: "2021-05",
          current: true,
          description: "<ul><li>Designed REST APIs</li><li>Reduced query latency</li></ul>",
        },
      ],
      education: [
        {
          degree: "B.S. Computer Science",
          school: "State University",
          graduationDate: "2021",
          gpa: "3.9",
        },
      ],
      skills: [{ name: "TypeScript" }, { name: "PostgreSQL" }],
      certifications: [{ name: "AWS Developer", issuer: "AWS", date: "2024" }],
      volunteer: [{ role: "Mentor", organization: "Code Club", startDate: "2023", description: "Mentored students" }],
      awards: [{ title: "Hackathon Winner", issuer: "DevConf", date: "2023" }],
      sectionTitles: { 1: "Executive Summary" },
    });

    const buffer = await Packer.toBuffer(doc);
    expect(buffer).toBeTruthy();
    expect(buffer.byteLength).toBeGreaterThan(1000);
    // DOCX files are ZIP archives starting with "PK" (0x50, 0x4b)
    expect(buffer[0]).toBe(0x50);
    expect(buffer[1]).toBe(0x4b);

    // Verify expected OOXML structure entries exist in the generated archive
    const rawArchive = new TextDecoder("latin1").decode(buffer);
    expect(rawArchive).toContain("word/document.xml");
    expect(rawArchive).toContain("[Content_Types].xml");
  });

  it("buildDocxDocument handles minimal empty resume data gracefully", async () => {
    const doc = await buildDocxDocument({});
    const buffer = await Packer.toBuffer(doc);

    expect(buffer[0]).toBe(0x50);
    expect(buffer[1]).toBe(0x4b);
  });
});
