import React from "react";
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, cleanup } from "@testing-library/react";
import DOMPurify from "dompurify";
import { sanitizeHtml } from "../lib/sanitizeHtml";
import Template1 from "../components/resume/templates/Template1/Template1";
import Template5 from "../components/resume/templates/Template5/Template5";
import RichTextEditor from "../components/resume/TextEditor";

afterEach(() => {
  cleanup();
});

describe("sanitizeHtml utility", () => {
  it("preserves legitimate TextEditor and resume HTML formatting", () => {
    const editorHtml =
      "<h3>Highlights</h3>" +
      "<p>Built <b>high-throughput</b> <i>distributed</i> <u>services</u> with <strong>Node.js</strong> and <em>React</em>.</p>" +
      "<ul><li>Reduced latency by 40%</li><li>Led team of 5</li></ul>" +
      "<ol><li>Phase one</li><li>Phase two</li></ol>" +
      '<p>Portfolio: <a href="https://example.com/work" target="_blank">My Work</a> &amp; <a href="mailto:dev@example.com">Email</a></p>' +
      "<div>Line break<br>Next line</div>";

    const clean = sanitizeHtml(editorHtml);

    expect(clean).toContain("<h3>Highlights</h3>");
    expect(clean).toContain("<b>high-throughput</b>");
    expect(clean).toContain("<i>distributed</i>");
    expect(clean).toContain("<u>services</u>");
    expect(clean).toContain("<strong>Node.js</strong>");
    expect(clean).toContain("<em>React</em>");
    expect(clean).toContain("<ul><li>Reduced latency by 40%</li><li>Led team of 5</li></ul>");
    expect(clean).toContain("<ol><li>Phase one</li><li>Phase two</li></ol>");
    expect(clean).toContain('href="https://example.com/work"');
    expect(clean).toContain('rel="noopener noreferrer"');
    expect(clean).toContain('href="mailto:dev@example.com"');
    expect(clean).toContain("<br>");
  });

  it("strips script tags, event handlers, iframes, and dangerous elements", () => {
    const malicious =
      '<p>Valid text</p>' +
      '<script>window.__xss = true; alert("xss")</script>' +
      '<img src="x" onerror="alert(1)" />' +
      '<svg onload="alert(2)"><circle r="10"/></svg>' +
      '<iframe src="https://evil.example/frame"></iframe>' +
      '<div onclick="steal()" onmouseover="steal()">Interactive text</div>';

    const clean = sanitizeHtml(malicious);

    expect(clean).toContain("<p>Valid text</p>");
    expect(clean).toContain("<div>Interactive text</div>");
    expect(clean).not.toMatch(/<script/i);
    expect(clean).not.toMatch(/onerror/i);
    expect(clean).not.toMatch(/onload/i);
    expect(clean).not.toMatch(/onclick/i);
    expect(clean).not.toMatch(/onmouseover/i);
    expect(clean).not.toMatch(/<iframe/i);
    expect(clean).not.toMatch(/<svg/i);
    expect(clean).not.toMatch(/<img/i);
  });

  it("blocks javascript:, vbscript:, data:, and protocol-relative URLs in links", () => {
    const maliciousLinks =
      '<a href="javascript:alert(1)">JS Link</a>' +
      '<a href="  JaVaScRiPt:alert(2)">Obfuscated JS</a>' +
      '<a href="data:text/html,<script>alert(3)</script>">Data Link</a>' +
      '<a href="//evil.example/phish">Protocol Relative</a>';

    const clean = sanitizeHtml(maliciousLinks);

    expect(clean).toContain("JS Link");
    expect(clean).not.toMatch(/javascript:/i);
    expect(clean).not.toMatch(/data:text\/html/i);
    expect(clean).not.toContain("//evil.example");
  });

  it("handles empty and non-string values safely", () => {
    expect(sanitizeHtml("")).toBe("");
    expect(sanitizeHtml(null)).toBe("");
    expect(sanitizeHtml(undefined)).toBe("");
  });

  it("registers DOMPurify hook once without accumulating duplicates across repeated calls", () => {
    // Prime initial registration
    sanitizeHtml('<a href="https://example.com">first</a>');
    const spy = vi.spyOn(DOMPurify, "addHook");

    for (let i = 0; i < 10; i++) {
      const out = sanitizeHtml('<a href="https://example.com">link</a>');
      expect(out).toContain('target="_blank"');
      expect(out).toContain('rel="noopener noreferrer"');
    }

    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe("HTML sanitization in templates and TextEditor", () => {
  it("sanitizes malicious HTML while preserving bullets in Template1 and Template5", () => {
    const resumeData = {
      firstName: "Alex",
      lastName: "Rivera",
      role: "Engineer",
      summary: '<p><b>Senior</b> engineer</p><script>alert("xss")</script>',
      experience: [
        {
          id: "e1",
          title: "Developer",
          company: "Acme",
          startDate: "2023-01",
          current: true,
          description:
            '<ul><li><b>Shipped</b> <i>v2</i></li></ul><img src="x" onerror="alert(1)" />',
        },
      ],
      education: [],
      skills: [],
      project: [],
    };

    for (const Template of [Template1, Template5]) {
      const { container } = render(<Template data={resumeData} />);
      expect(container.querySelector("script")).toBeNull();
      expect(container.querySelector("img")).toBeNull();
      expect(container.innerHTML).not.toMatch(/onerror/i);
      const boldTexts = Array.from(container.querySelectorAll("b")).map((el) => el.textContent);
      expect(boldTexts).toContain("Shipped");
      expect(container.querySelector("i")?.textContent).toBe("v2");
      expect(container.querySelector("li")?.textContent).toContain("Shipped v2");
      cleanup();
    }
  });

  it("sanitizes external HTML loaded into TextEditor without stripping formatting", () => {
    const { container } = render(
      <RichTextEditor
        value={'<ul><li><b>Clean bullet</b></li></ul><script>alert(1)</script><a href="javascript:evil()">bad</a>'}
        onChange={() => {}}
      />
    );

    const editable = container.querySelector("[contenteditable]");
    expect(editable).not.toBeNull();
    expect(editable.innerHTML).toContain("<b>Clean bullet</b>");
    expect(editable.innerHTML).not.toMatch(/<script/i);
    expect(editable.innerHTML).not.toMatch(/javascript:/i);
  });
});
