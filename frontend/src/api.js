const API_BASE = import.meta.env.VITE_API_URL !== undefined && import.meta.env.VITE_API_URL !== ""
  ? import.meta.env.VITE_API_URL
  : (import.meta.env.DEV ? "http://127.0.0.1:8000" : "");

export async function checkHealthApi() {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(`Health check failed with status: ${res.status}`);
  return await res.json();
}

export async function fetchPresetsApi() {
  const res = await fetch(`${API_BASE}/api/presets`);
  if (!res.ok) throw new Error(`Failed to load presets: ${res.status}`);
  return await res.json();
}

export async function analyzeCodeApi({ code, language, project_context, review_mode }) {
  const res = await fetch(`${API_BASE}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      code,
      language,
      project_context,
      review_mode,
    }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Code analysis failed with status ${res.status}`);
  }

  return await res.json();
}

export async function generateFixApi({ code, language, project_context, issues }) {
  const res = await fetch(`${API_BASE}/api/fix`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      code,
      language,
      project_context,
      issues: issues || [],
    }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Autofix failed with status ${res.status}`);
  }

  return await res.json();
}

export async function verifyAnswerApi({ question, answer, issue_context }) {
  const res = await fetch(`${API_BASE}/api/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      question,
      answer,
      issue_context,
    }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Verification grading failed with status ${res.status}`);
  }

  return await res.json();
}