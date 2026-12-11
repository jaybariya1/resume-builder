import { TEMPLATES } from "../components/resume/templates";

export const RESUME_FILTER_OPTIONS = [
  { id: "all", label: "All Resumes" },
  { id: "recent", label: "Recently Updated" },
  { id: "template", label: "By Template" },
];

function timestampOf(val) {
  if (!val) return 0;
  const ms = Date.parse(val);
  return Number.isFinite(ms) ? ms : 0;
}

function templateSortKey(resume) {
  const id = resume?.template_id || "";
  if (!id) return "zzz";
  return (TEMPLATES[id]?.name || id).toLowerCase();
}

/**
 * Pure, non-mutating filter & sort for Dashboard resumes.
 */
export function filterAndSortResumes(resumes = [], { search = "", filterMode = "all" } = {}) {
  const list = Array.isArray(resumes) ? resumes : [];
  const q = (search || "").trim().toLowerCase();

  const filtered = q
    ? list.filter(
        (r) =>
          (r.title || "").toLowerCase().includes(q) ||
          (r.role || "").toLowerCase().includes(q) ||
          (r.full_name || "").toLowerCase().includes(q)
      )
    : [...list];

  if (filterMode === "recent") {
    return [...filtered].sort((a, b) => timestampOf(b.updated_at) - timestampOf(a.updated_at));
  }

  if (filterMode === "template") {
    return [...filtered].sort((a, b) => {
      const cmp = templateSortKey(a).localeCompare(templateSortKey(b));
      if (cmp !== 0) return cmp;
      return timestampOf(b.updated_at) - timestampOf(a.updated_at);
    });
  }

  return filtered;
}
