import { describe, it, expect } from "vitest";
import { normalizeHtmlBullets, normalizePlainText } from "../src/services/aiNormalizers.js";

describe("aiNormalizers — HTML sanitization security", () => {
  it("preserves allowed resume bullet tags while stripping all attributes", () => {
    const input =
      '<ul class="evil" style="color:red"><li id="x" onclick="alert(1)">Built <strong>REST</strong> and <em>GraphQL</em> APIs</li><li data-x="1">Improved latency by <b>40%</b></li></ul>';
    const out = normalizeHtmlBullets(input);
    expect(out).toBe(
      "<ul><li>Built <strong>REST</strong> and <em>GraphQL</em> APIs</li><li>Improved latency by <b>40%</b></li></ul>"
    );
  });

  it("blocks script, style, iframe, svg, object, embed, and event handlers", () => {
    const input = [
      "<ul>",
      "<li>Delivered feature<script>alert(1)</script></li>",
      '<li><img src="x" onerror="alert(1)">Optimized SQL queries</li>',
      '<li><svg onload="alert(1)"><script>alert(2)</script></svg>Reduced cost by 30%</li>',
      '<style>body{display:none}</style><iframe src="https://evil.test"></iframe>',
      "</ul>",
    ].join("");
    const out = normalizeHtmlBullets(input);
    expect(out).not.toMatch(/script|onerror|onload|iframe|style|svg|alert/i);
    expect(out).toContain("<li>Delivered feature</li>");
    expect(out).toContain("<li>Optimized SQL queries</li>");
    expect(out).toContain("<li>Reduced cost by 30%</li>");
  });

  it("resists classic regex-sanitizer bypasses (nested tags, > inside attributes, unclosed tags, comments)", () => {
    const nested = '<ul><li><scr<script>ipt>alert(1)</scr</script>ipt>Shipped v2</li></ul>';
    const outNested = normalizeHtmlBullets(nested);
    expect(outNested).not.toMatch(/<script/i);
    expect(outNested).toContain("Shipped v2");

    const attrGt = '<ul><li title="a><img src=x onerror=alert(1)>">Built CI pipeline</li></ul>';
    const outAttrGt = normalizeHtmlBullets(attrGt);
    expect(outAttrGt).toBe("<ul><li>Built CI pipeline</li></ul>");

    const unclosed = "<ul><li>Led migration</li><script>alert(1)";
    const outUnclosed = normalizeHtmlBullets(unclosed);
    expect(outUnclosed).toBe("<ul><li>Led migration</li></ul>");

    const comment = "<ul><li><!-- <script>alert(1)</script> -->Mentored 4 engineers</li></ul>";
    const outComment = normalizeHtmlBullets(comment);
    expect(outComment).toBe("<ul><li>Mentored 4 engineers</li></ul>");
  });

  it("strips anchor tags and javascript:/data: URLs", () => {
    const input =
      '<ul><li><a href="javascript:alert(1)">Launched</a> <a href="data:text/html,<script>alert(1)</script>">portal</a></li></ul>';
    const out = normalizeHtmlBullets(input);
    expect(out).not.toMatch(/javascript:|data:|href|<a\b/i);
    expect(out).toBe("<ul><li>Launched portal</li></ul>");
  });

  it("sanitizes markdown bold before HTML sanitization so injected tags inside **...** cannot bypass", () => {
    const input = '- **<img src=x onerror=alert(1)>Built** scalable services';
    const out = normalizeHtmlBullets(input);
    expect(out).toBe("<ul><li><strong>Built</strong> scalable services</li></ul>");
  });

  it("throws 502 AI_MALFORMED_RESPONSE when payload is purely malicious with no usable text", () => {
    expect(() => normalizeHtmlBullets("<script>alert(1)</script>")).toThrowError(
      expect.objectContaining({ statusCode: 502, code: "AI_MALFORMED_RESPONSE" })
    );
  });

  it("normalizePlainText discards script/style contents and HTML tags while preserving ampersands", () => {
    const out = normalizePlainText(
      '<p>Senior R&D Engineer<script>alert("xss")</script><style>body{}</style> specializing in <b>React & Node.js</b>.</p>'
    );
    expect(out).toBe("Senior R&D Engineer specializing in React & Node.js.");
    expect(out).not.toMatch(/script|alert|style|<b>|<p>/i);
  });
});
