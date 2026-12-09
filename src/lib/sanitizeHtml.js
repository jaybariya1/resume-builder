import DOMPurify from "dompurify";

const SANITIZE_CONFIG = {
  ALLOWED_TAGS: [
    "p", "br", "div", "span", "blockquote",
    "h1", "h2", "h3", "h4", "h5", "h6",
    "b", "strong", "i", "em", "u", "s", "strike", "sub", "sup", "code",
    "ul", "ol", "li",
    "a",
  ],
  ALLOWED_ATTR: ["href", "target", "rel", "title"],
  ALLOW_DATA_ATTR: false,
  // Allow only http(s), mailto, tel, single-slash relative paths, or fragment anchors
  ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel):|\/(?!\/)|#)/i,
};

const HOOK_MARKER = Symbol.for("skillsync.dompurify.linkHookRegistered");

function ensureHooks() {
  if (typeof DOMPurify?.addHook !== "function" || DOMPurify[HOOK_MARKER]) return;
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A" && node.hasAttribute("href")) {
      const href = node.getAttribute("href") || "";
      if (/^https?:/i.test(href)) {
        node.setAttribute("target", "_blank");
        node.setAttribute("rel", "noopener noreferrer");
      }
    }
  });
  DOMPurify[HOOK_MARKER] = true;
}

/**
 * Sanitize untrusted HTML (from TextEditor, AI responses, or saved resume data)
 * while preserving legitimate resume formatting and stripping XSS vectors.
 */
export function sanitizeHtml(dirty) {
  if (typeof dirty !== "string" || dirty.length === 0) return "";
  ensureHooks();
  return DOMPurify.sanitize(dirty, SANITIZE_CONFIG);
}
