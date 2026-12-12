import { apiDelete, apiGet, apiPatch, apiPost } from "./apiClient";

/** List all resumes owned by the authenticated user (ordered by updated_at DESC). */
export async function listResumes() {
  return await apiGet("/api/resumes");
}

/** Retrieve a single resume by ID for the authenticated user. */
export async function getResumeById(id) {
  return await apiGet(`/api/resumes/${encodeURIComponent(id)}`);
}

/** Create a new resume owned by the authenticated user. */
export async function createResume(payload) {
  return await apiPost("/api/resumes", payload);
}

/** Update an existing resume owned by the authenticated user. */
export async function updateResume(id, payload) {
  return await apiPatch(`/api/resumes/${encodeURIComponent(id)}`, payload);
}

/** Delete an existing resume owned by the authenticated user. */
export async function deleteResume(id) {
  return await apiDelete(`/api/resumes/${encodeURIComponent(id)}`);
}
